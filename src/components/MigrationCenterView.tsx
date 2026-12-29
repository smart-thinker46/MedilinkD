
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Bot,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  GitBranch,
  GitMerge,
  LockKeyhole,
  PauseCircle,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { api, API_BASE_URL } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { BarChartCard, ChartRow, DonutChartCard } from "./workspace/ModuleCharts";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";
import { ModuleReferenceForms } from "./ModuleReferenceForms";
import { StagedFormModal } from "./workspace/StagedFormModal";

type MigrationRun = {
  id: string;
  entity: string;
  sourceSystem?: string | null;
  originalFilename?: string | null;
  fileType?: string | null;
  mode?: string;
  status: string;
  totalRecords: number;
  stagedRecords: number;
  processedRecords: number;
  failedRecords: number;
  sourceFields?: string[];
  createdAt: string;
};

type MigrationLog = {
  id: string;
  status: string;
  message: string;
  createdAt: string;
};

type MigrationMapping = {
  id: string;
  sourceField: string;
  targetField: string;
  transformFunction?: string | null;
  createdAt: string;
};

type MigrationError = {
  id: string;
  sourceRow?: number;
  error?: string;
  action?: string;
};

type SourceSchema = {
  id: string;
  sourceTableName: string;
  sourceRecordCount?: string;
  sourceColumns?: Array<{ name: string; dataType: string; format: string; nullableRatio?: number; clinicalCoding?: string | null }>;
  primaryKeyColumn?: string | null;
  mappingStatus?: string;
};

type MappingVersion = {
  id: string;
  createdAt?: string;
  version?: number;
  mappingCount?: number;
};

type DryRunReport = {
  successRate?: number;
  gateStatus?: string;
  threshold?: number;
};

type CutoverStatus = {
  parallelRun?: { startedAt?: string } | null;
  comparisons?: Array<{ integrityScore?: number | string }>;
  signoffs?: Array<Record<string, unknown>>;
  readyForCutover?: boolean;
};

type Reconciliation = {
  sourceCount?: number;
  migratedCount?: number;
  failedCount?: number;
  pendingCount?: number;
  variance?: number;
  reconciled?: boolean;
};

const sourceTypes = [
  { id: "database", label: "Direct Database", icon: Database, detail: "MySQL, PostgreSQL, SQL Server, Oracle, SQLite, MongoDB" },
  { id: "file", label: "Files", icon: FileSpreadsheet, detail: "CSV, Excel, JSON, XML and structured templates" },
  { id: "api", label: "Known HMIS API", icon: GitBranch, detail: "KenyaEMR, OpenMRS, Bahmni, iClinic, HealthIT" },
  { id: "fhir", label: "FHIR R4", icon: ShieldCheck, detail: "FHIR bundles and standards-based exports" },
];

const entities = [
  { value: "PATIENTS", label: "Patients", dependency: "Root entity" },
  { value: "VISITS", label: "Visits", dependency: "Requires migrated patients" },
  { value: "PRESCRIPTIONS", label: "Prescriptions", dependency: "Requires migrated visits or patients" },
];

const phases = [
  {
    key: "connect",
    title: "Connect",
    text: "Ingest source data safely, read-only.",
    fields: ["Source type", "Entity", "Source system", "Upload file"],
    output: "Source schema discovery and a protected staging run.",
  },
  {
    key: "inspect",
    title: "Inspect",
    text: "Profile schema, counts, duplicates, and conflicts.",
    fields: ["Record counts", "Completeness", "Duplicates", "Broken references"],
    output: "Migration readiness report with blocking issues separated from warnings.",
  },
  {
    key: "map",
    title: "Map",
    text: "Resolve field conflicts and transformations.",
    fields: ["Direct matches", "Type conversions", "Semantic lookups", "AI-assisted clinical mappings"],
    output: "Reviewed source-to-target mapping rules with audit trail.",
  },
  {
    key: "validate",
    title: "Validate",
    text: "Dry run against staging before production.",
    fields: ["Required fields", "Business rules", "Foreign keys", "Plausibility ranges"],
    output: "Dry-run validation summary and downloadable error list.",
  },
  {
    key: "migrate",
    title: "Migrate",
    text: "Dual-approved live execution with rollback.",
    fields: ["Dual approval", "Dependency order", "Live progress", "Rollback snapshot"],
    output: "Reconciled migrated records with clinical review flags.",
  },
];

const conflictTypes = [
  { type: 1, title: "Direct match", tone: "ok", description: "Field and value shape align with Medilink." },
  { type: 2, title: "Type mismatch", tone: "warn", description: "Requires date, enum, unit, or string transformation." },
  { type: 3, title: "Source-only field", tone: "info", description: "Discard, custom_attributes JSONB, or semantic remap." },
  { type: 4, title: "Target-required field missing", tone: "danger", description: "Generate, AI-assist, or mark for clinical completion." },
  { type: 5, title: "Semantic mismatch", tone: "warn", description: "Requires lookup table translation." },
];

const dependencyOrder = ["Patients", "Visits", "Diagnoses", "Prescriptions", "Lab Results", "Imaging", "Billing History"];

const statusRank: Record<string, number> = {
  UPLOADED: 1,
  VALIDATED: 3,
  QUEUED: 4,
  RUNNING: 4,
  COMPLETED: 5,
  FAILED: 3,
  ROLLED_BACK: 2,
};

const percent = (value: number, total: number) =>
  total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

type ApiResult = { data?: unknown };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const extractId = (payload: unknown) => {
  if (!isRecord(payload)) return "";
  return String(payload.migrationId || payload.id || "");
};

const errorMessage = (error: unknown, fallback: string) => {
  if (!isRecord(error)) return fallback;
  const response = isRecord(error.response) ? error.response : null;
  const data = response && isRecord(response.data) ? response.data : null;
  return String(data?.message || error.message || fallback);
};

export function MigrationCenterView() {
  const [sourceType, setSourceType] = useState("file");
  const [sourceSystem, setSourceSystem] = useState("Legacy HMIS");
  const [entity, setEntity] = useState("PATIENTS");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [runs, setRuns] = useState<MigrationRun[]>([]);
  const [activeRunId, setActiveRunId] = useState("");
  const [logs, setLogs] = useState<MigrationLog[]>([]);
  const [mappings, setMappings] = useState<MigrationMapping[]>([]);
  const [errors, setErrors] = useState<MigrationError[]>([]);
  const [sourceSchemas, setSourceSchemas] = useState<SourceSchema[]>([]);
  const [mappingVersions, setMappingVersions] = useState<MappingVersion[]>([]);
  const [dryRunReport, setDryRunReport] = useState<DryRunReport | null>(null);
  const [cutover, setCutover] = useState<CutoverStatus | null>(null);
  const [reconciliation, setReconciliation] = useState<Reconciliation | null>(null);
  const [signoffRole, setSignoffRole] = useState("CLINICAL_LEADERSHIP");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [aiBusy, setAiBusy] = useState("");
  const [aiOutput, setAiOutput] = useState("");
  const [diagnosisText, setDiagnosisText] = useState("chest pain, likely cardiac");
  const [drugText, setDrugText] = useState("Panadol 500mg tabs");
  const [activePhaseIndex, setActivePhaseIndex] = useState(0);
  const [wizardOpen, setWizardOpen] = useState(false);

  useWorkspaceSectionSync({
    moduleId: 64,
    onOverview: () => setActivePhaseIndex(0),
    onAction: (action) => {
      const idx = phases.findIndex((p) => p.key === action);
      if (idx >= 0) setActivePhaseIndex(idx);
    },
  });

  const activeRun = useMemo(
    () => runs.find((run) => run.id === activeRunId) || runs[0] || null,
    [activeRunId, runs],
  );

  const currentRank = statusRank[String(activeRun?.status || "").toUpperCase()] || 0;
  const progress = activeRun
    ? percent(activeRun.processedRecords || activeRun.stagedRecords || 0, activeRun.totalRecords || activeRun.stagedRecords || 0)
    : 0;
  const boundedPhaseIndex = Math.max(0, Math.min(activePhaseIndex, phases.length - 1));

  const mappingStats = useMemo(() => {
    const transformed = mappings.filter((mapping) => Boolean(mapping.transformFunction)).length;
    const direct = Math.max(0, mappings.length - transformed);
    const missingTargets = activeRun?.sourceFields
      ? Math.max(0, activeRun.sourceFields.length - mappings.length)
      : 0;
    return { direct, transformed, missingTargets };
  }, [activeRun?.sourceFields, mappings]);

  const loadRuns = useCallback(async () => {
    try {
      const response = await api.get("/api/migration/runs?limit=50");
      const rows = Array.isArray(response.data) ? response.data : [];
      setRuns(rows);
      if (!activeRunId && rows[0]?.id) setActiveRunId(rows[0].id);
    } catch {
      setRuns([]);
    }
  }, [activeRunId]);

  const loadRunDetails = useCallback(async (migrationId: string) => {
    if (!migrationId) return;
    try {
      const [logsRes, mappingsRes, errorsRes] = await Promise.all([
        api.get(`/api/migration/logs?migrationId=${migrationId}&limit=80`),
        api.get(`/api/migration/mappings?migrationId=${migrationId}`),
        api.get(`/api/migration/errors?migrationId=${migrationId}&limit=80`),
      ]);
      setLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
      setMappings(Array.isArray(mappingsRes.data) ? mappingsRes.data : []);
      setErrors(Array.isArray(errorsRes.data) ? errorsRes.data : []);
      const [schemasRes, versionsRes, reportRes, cutoverRes, reconciliationRes] = await Promise.all([
        api.get(`/api/migration/source-schemas?migrationId=${migrationId}`).catch(() => ({ data: [] })),
        api.get(`/api/migration/mappings/versions?migrationId=${migrationId}`).catch(() => ({ data: [] })),
        api.get(`/api/migration/dry-run/report?migrationId=${migrationId}`).catch(() => ({ data: null })),
        api.get(`/api/migration/cutover/status?migrationId=${migrationId}`).catch(() => ({ data: null })),
        api.get(`/api/migration/reconciliation?migrationId=${migrationId}`).catch(() => ({ data: null })),
      ]);
      setSourceSchemas(Array.isArray(schemasRes.data) ? schemasRes.data : []);
      setMappingVersions(Array.isArray(versionsRes.data) ? versionsRes.data : []);
      setDryRunReport(reportRes.data || null);
      setCutover(cutoverRes.data || null);
      setReconciliation(reconciliationRes.data || null);
    } catch {
      setLogs([]);
      setMappings([]);
      setErrors([]);
      setSourceSchemas([]);
      setMappingVersions([]);
      setDryRunReport(null);
      setCutover(null);
      setReconciliation(null);
    }
  }, []);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);
  useLiveRefresh(() => void loadRuns(), { intervalMs: 30000 });

  useEffect(() => {
    if (activeRun?.id) void loadRunDetails(activeRun.id);
  }, [activeRun?.id, loadRunDetails]);

  useEffect(() => {
    if (!activeRun?.id || !["QUEUED", "RUNNING", "PAUSED"].includes(String(activeRun.status).toUpperCase())) return;
    const timer = window.setInterval(() => {
      void loadRuns();
      void loadRunDetails(activeRun.id);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [activeRun?.id, activeRun?.status, loadRuns, loadRunDetails]);

  const setFile = (event: ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(event.target.files?.[0] || null);
  };

  const runAction = async (label: string, action: () => Promise<ApiResult>) => {
    setBusy(label);
    setError("");
    setNotice("");
    try {
      const result = await action();
      const nextId = extractId(result?.data) || activeRun?.id || activeRunId;
      setNotice(`${label} completed successfully.`);
      await loadRuns();
      if (nextId) {
        setActiveRunId(nextId);
        await loadRunDetails(nextId);
      }
    } catch (err: unknown) {
      setError(errorMessage(err, `${label} failed.`));
    } finally {
      setBusy("");
    }
  };

  const uploadSource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile) {
      setError("Choose a source file before connecting.");
      return;
    }
    await runAction("Connect", async () => {
      await api.post("/api/migration/sources/register", {
        sourceType: sourceType.toUpperCase(),
        name: sourceSystem || sourceType,
        readOnly: true,
        capabilities: ["SCHEMA_DISCOVERY", "DRY_RUN", "LINEAGE", "CHECKPOINT_RESUME"],
      });
      const form = new FormData();
      form.append("file", selectedFile);
      form.append("entity", entity);
      form.append("sourceSystem", sourceSystem || sourceType);
      form.append("mode", "IMPORT");
      return api.post("/api/migration/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    });
  };

  const registerSource = () => runAction("Source registration", () => api.post("/api/migration/sources/register", {
    sourceType: sourceType.toUpperCase(),
    name: sourceSystem || sourceType,
    readOnly: true,
    capabilities: ["SCHEMA_DISCOVERY", "DRY_RUN", "LINEAGE", "CHECKPOINT_RESUME"],
  }));

  const suggestMappings = () =>
    runAction("Mapping suggestion", () =>
      api.post("/api/migration/mappings/suggest", {
        migrationId: activeRun?.id,
        entity: activeRun?.entity,
      }),
    );

  const discoverSource = () =>
    runAction("Schema discovery", () =>
      api.post("/api/migration/source-discovery", {
        migrationId: activeRun?.id,
      }),
    );

  const saveMappingVersion = () =>
    runAction("Mapping version", () =>
      api.post("/api/migration/mappings/versioned", {
        migrationId: activeRun?.id,
        entity: activeRun?.entity,
        mappings: mappings.length
          ? mappings
          : (activeRun?.sourceFields || []).map((field) => ({
              sourceField: field,
              targetField: field,
              transformFunction: "",
              conflictType: 1,
              resolution: "DIRECT",
            })),
      }),
    );

  const dryRun = () =>
    runAction("Dry run validation", () =>
      api.post("/api/migration/dry-run", { migrationId: activeRun?.id }),
    );

  const liveRun = () =>
    runAction("Live migration", () =>
      api.post("/api/migration/run", {
        migrationId: activeRun?.id,
        batchSize: 500,
        sync: true,
      }),
    );

  const rollback = () =>
    runAction("Rollback", () =>
      api.post("/api/migration/rollback", {
        migrationId: activeRun?.id,
        batchSize: 500,
      }),
    );

  const pauseRun = () => runAction("Pause migration", () => api.post("/api/migration/pause", { migrationId: activeRun?.id }));
  const resumeRun = () => runAction("Resume migration", () => api.post("/api/migration/resume", { migrationId: activeRun?.id }));
  const cancelRun = () => runAction("Cancel migration", () => api.post("/api/migration/cancel", { migrationId: activeRun?.id }));
  const reconcile = () => runAction("Reconciliation", () => api.get(`/api/migration/reconciliation?migrationId=${activeRun?.id}`));
  const completeCutover = () => runAction("Cutover certification", () => api.post("/api/migration/cutover/complete", { migrationId: activeRun?.id, legacySystemState: "READ_ONLY" }));
  const resolveError = (errorId: string) => runAction("Resolve exception", () => api.post(`/api/migration/exceptions/${errorId}/resolve`, { migrationId: activeRun?.id, resolutionStatus: "CORRECTED", resolutionNotes: "Reviewed in Migration control centre." }));

  const startParallelRun = () =>
    runAction("Parallel run", () =>
      api.post("/api/migration/parallel-run/start", {
        migrationId: activeRun?.id,
        plannedCutoverDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        newPatientsInMedilinkOnly: true,
        notes: "Parallel running period started from migration control centre.",
      }),
    );

  const recordComparison = () =>
    runAction("Parallel comparison", () =>
      api.post("/api/migration/parallel-run/comparison", {
        migrationId: activeRun?.id,
        sourceRecords: activeRun?.totalRecords || 0,
        medilinkRecords: activeRun?.processedRecords || activeRun?.stagedRecords || 0,
        mismatches: activeRun?.failedRecords || 0,
        reviewerRole: "MIGRATION_ENGINEER",
        notes: "Integrity comparison recorded during parallel running.",
      }),
    );

  const recordSignoff = () =>
    runAction(`${signoffRole} sign-off`, () =>
      api.post("/api/migration/cutover/signoff", {
        migrationId: activeRun?.id,
        role: signoffRole,
        decision: "APPROVED",
        notes: "Go-forward sign-off recorded in Migration module.",
      }),
    );

  const runAi = async (label: string, action: () => Promise<ApiResult>) => {
    setAiBusy(label);
    setAiOutput("");
    setError("");
    try {
      const result = await action();
      const data = result.data;
      setAiOutput(
        isRecord(data) && typeof data.reply === "string"
          ? data.reply
          : JSON.stringify(data, null, 2),
      );
    } catch (err: unknown) {
      setError(errorMessage(err, `${label} failed.`));
    } finally {
      setAiBusy("");
    }
  };

  const aiFieldMapping = () =>
    runAi("AI field mapping", () =>
      api.post("/ai/migration/field-mapping", {
        sourceFields: activeRun?.sourceFields || [],
        targetFields: [
          "firstName",
          "lastName",
          "gender",
          "dateOfBirth",
          "phone",
          "nationalId",
          "patientCode",
          "visitDate",
          "diagnosisCode",
          "medication",
          "dosage",
          "frequency",
        ],
      }),
    );

  const aiIcd10 = () =>
    runAi("AI ICD-10 suggestion", () =>
      api.post("/ai/migration/icd10", { diagnosis: diagnosisText }),
    );

  const aiDrug = () =>
    runAi("AI drug resolution", () =>
      api.post("/ai/migration/drug-resolution", { drugName: drugText }),
    );

  const aiStatus = () =>
    runAi("Local AI status", () => api.post("/ai/local-status", {}));

  return (
    <div className="migration-bridge">
      <section className="migration-hero">
        <div className="migration-hero-content">
          <div className="migration-hero-icon"><Bot size={28} /></div>
          <div>
          <p className="migration-kicker">Migration & Interoperability</p>
          <h1>Legacy HMIS Migration</h1>
          <p>
            Safely connect, inspect, map, validate, and migrate clinical data with
            governed staging, reconciliation, approvals, and rollback controls.
          </p>
          </div>
        </div>
        <span className={`migration-status-chip ${activeRun ? "active" : "ready"}`}>
          <span /> {activeRun ? `Migration ${String(activeRun.status || "").toLowerCase().replace(/_/g, " ")}` : "Migration Ready"}
        </span>
      </section>

      <section className="migration-kpi-grid" aria-label="Migration summary">
        <div className="migration-kpi blue"><span>Migration Runs</span><strong>{runs.length}</strong><Database size={20} /></div>
        <div className="migration-kpi green"><span>Records Staged</span><strong>{activeRun?.stagedRecords || 0}</strong><Upload size={20} /></div>
        <div className="migration-kpi orange"><span>Dry-run Success</span><strong>{dryRunReport?.successRate ?? 0}%</strong><ShieldCheck size={20} /></div>
        <div className="migration-kpi red"><span>Exceptions</span><strong>{errors.length}</strong><AlertTriangle size={20} /></div>
        <div className="migration-kpi purple"><span>Cutover Approvals</span><strong>{cutover?.signoffs?.length || 0}/3</strong><CheckCircle2 size={20} /></div>
        <div className="migration-kpi teal"><span>Sources Registered</span><strong>{sourceSchemas.length}</strong><GitBranch size={20} /></div>
        <div className="migration-kpi cyan"><span>Records Migrated</span><strong>{activeRun?.processedRecords || 0}</strong><ArrowRight size={20} /></div>
        <div className="migration-kpi orange"><span>Pending Records</span><strong>{Math.max(0, (activeRun?.totalRecords || 0) - (activeRun?.processedRecords || 0))}</strong><PauseCircle size={20} /></div>
      </section>

      <ChartRow>
        <DonutChartCard
          title="Migration Run Status"
          subtitle="Completed, running, failed & staged runs"
          centerLabel="Runs"
          data={Object.entries(
            runs.reduce((acc: Record<string, number>, r) => {
              const st = String(r.status || "UPLOADED").replace(/_/g, " ");
              acc[st] = (acc[st] || 0) + 1;
              return acc;
            }, {} as Record<string, number>),
          ).map(([label, value], idx) => ({
            label,
            value: Number(value),
            color: /COMPLET/.test(label) ? "#16a34a" : /FAIL|ERROR/.test(label) ? "#dc2626" : ["#2563eb", "#f59e0b", "#7c3aed"][idx % 3],
          }))}
          emptyText="No migration runs started yet."
        />
        <BarChartCard
          title="Active Run Pipeline"
          subtitle="Record counts from staging to completion"
          data={[
            { label: "Total", value: Number(activeRun?.totalRecords || 0), color: "#2563eb" },
            { label: "Staged", value: Number(activeRun?.stagedRecords || 0), color: "#0d9488" },
            { label: "Processed", value: Number(activeRun?.processedRecords || 0), color: "#16a34a" },
            { label: "Failed", value: Number(activeRun?.failedRecords || 0), color: "#dc2626" },
          ]}
          emptyText="Select or upload a migration run."
        />
      </ChartRow>

      <section className="migration-phases">
        <div className="migration-phase-header">
          <div>
            <span className="migration-section-icon"><GitMerge size={16} /> Migration Stages</span>
            <strong>{phases[boundedPhaseIndex].title}</strong>
          </div>
          <div className="migration-phase-controls">
            <small>{boundedPhaseIndex + 1} / {phases.length}</small>
            <button
              type="button"
              onClick={() => setActivePhaseIndex((value) => Math.max(0, value - 1))}
              disabled={boundedPhaseIndex === 0}
              aria-label="Previous migration stage"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setActivePhaseIndex((value) => Math.min(phases.length - 1, value + 1))}
              disabled={boundedPhaseIndex === phases.length - 1}
              aria-label="Next migration stage"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="migration-phase-tabs" role="tablist" aria-label="Migration phases">
          {phases.map((phase, index) => {
            const state =
              currentRank > index ? "done" : currentRank === index ? "active-run" : "pending-run";
            return (
              <button
                key={phase.key}
                type="button"
                role="tab"
                aria-selected={boundedPhaseIndex === index}
                className={`${boundedPhaseIndex === index ? "active" : ""} ${state}`}
                onClick={() => setActivePhaseIndex(index)}
              >
                <span>{index + 1}</span>
                {phase.title}
              </button>
            );
          })}
        </div>
        <div className="migration-phase-slider">
          <div
            className="migration-phase-track"
            style={{ transform: `translateX(-${boundedPhaseIndex * 100}%)` }}
          >
            {phases.map((phase, index) => {
              const state =
                currentRank > index ? "done" : currentRank === index ? "active" : "pending";
              return (
                <article key={phase.key} className={`migration-phase-card ${state}`}>
                  <div className="migration-phase-card-head">
                    <span>{index + 1}</span>
                    <div>
                      <strong>{phase.title}</strong>
                      <p>{phase.text}</p>
                    </div>
                  </div>
                  <div className="migration-phase-form">
                    {phase.fields.map((field) => (
                      <div key={field}>
                        <small>Checkpoint</small>
                        <b>{field}</b>
                      </div>
                    ))}
                  </div>
                  <div className="migration-phase-output">
                    <CheckCircle2 size={16} />
                    <span>{phase.output}</span>
                  </div>
                  <div className="migration-slide-actions">
                    <button
                      type="button"
                      onClick={() => setActivePhaseIndex((value) => Math.max(0, value - 1))}
                      disabled={index === 0}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhaseIndex((value) => Math.min(phases.length - 1, value + 1))}
                      disabled={index === phases.length - 1}
                    >
                      Next Phase <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        <div className="migration-phase-dots" aria-label="Migration stage selector">
          {phases.map((phase, index) => (
            <button
              key={phase.key}
              type="button"
              className={boundedPhaseIndex === index ? "active" : ""}
              onClick={() => setActivePhaseIndex(index)}
              aria-label={`Open ${phase.title} stage`}
            />
          ))}
        </div>
      </section>

      {(notice || error) && (
        <div className={`migration-alert ${error ? "danger" : "ok"}`}>
          {error ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <span>{error || notice}</span>
        </div>
      )}

      <div className="migration-grid">
        <section className="migration-panel">
          <div className="migration-panel-head">
            <div>
              <h2>Phase 1: Connect</h2>
              <p>Choose a source. File ingestion is connected to the live staging pipeline.</p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="migration-primary-btn"
                onClick={() => {
                  setActivePhaseIndex(0);
                  setWizardOpen(true);
                }}
              >
                <Upload size={16} /> Open Migration Wizard
              </button>
              <button
                type="button"
                className="topbar-logout-btn"
                onClick={() => window.open(`${API_BASE_URL}/migration/templates/patients.csv`, "_blank")}
              >
                <FileSpreadsheet size={16} /> Patient Template
              </button>
            </div>
          </div>

          <div className="migration-inline-actions" aria-label="Migration forms">
            <ModuleReferenceForms moduleKey="migration" moduleTitle="Legacy HMIS Migration" onSaved={loadRuns} />
          </div>

          <div className="migration-source-grid">
            {sourceTypes.map((source) => (
              <button
                key={source.id}
                type="button"
                className={`migration-source-card ${sourceType === source.id ? "active" : ""}`}
                onClick={() => setSourceType(source.id)}
              >
                <source.icon size={20} />
                <strong>{source.label}</strong>
                <span>{source.detail}</span>
              </button>
            ))}
          </div>

          <form className="migration-connect-form" onSubmit={uploadSource}>
            <label>
              Source system name
              <input value={sourceSystem} onChange={(event) => setSourceSystem(event.target.value)} />
            </label>
            <label>
              Entity to migrate
              <select value={entity} onChange={(event) => setEntity(event.target.value)}>
                {entities.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label} - {item.dependency}
                  </option>
                ))}
              </select>
            </label>
            <label className="migration-file-picker">
              Upload source export
              <input type="file" accept=".csv,.xlsx,.xls,.json,.xml,.hl7,.txt" onChange={setFile} />
              <span>{selectedFile?.name || "Choose CSV, Excel, JSON, XML, HL7 or template file"}</span>
            </label>
            <button type="submit" className="migration-primary-btn" disabled={Boolean(busy)}>
              {busy === "Connect" ? <RefreshCw className="animate-spin" size={16} /> : <Upload size={16} />}
              Connect and stage source
            </button>
            <button type="button" className="migration-secondary-btn" onClick={registerSource} disabled={Boolean(busy)}>
              <Database size={16} /> Register read-only source
            </button>
          </form>
        </section>

        <section className="migration-panel">
          <div className="migration-panel-head">
            <div>
              <h2>Active Migration Run</h2>
              <p>Tenant-facing control centre for dry runs, live execution and rollback.</p>
            </div>
            <button type="button" className="topbar-logout-btn" onClick={() => void loadRuns()}>
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          <div className="migration-run-list">
            {runs.length > 0 ? (
              runs.slice(0, 6).map((run) => (
                <button
                  key={run.id}
                  type="button"
                  className={`migration-run-row ${activeRun?.id === run.id ? "active" : ""}`}
                  onClick={() => setActiveRunId(run.id)}
                >
                  <span>
                    <strong>{run.entity}</strong>
                    <small>{run.originalFilename || run.sourceSystem || "Source import"}</small>
                  </span>
                  <em>{run.status}</em>
                </button>
              ))
            ) : (
              <p className="migration-empty">No migration runs yet. Upload a source file to begin.</p>
            )}
          </div>

          {activeRun && (
            <>
              <div className="migration-progress">
                <div>
                  <strong>{activeRun.status}</strong>
                  <span>{activeRun.processedRecords || activeRun.stagedRecords} of {activeRun.totalRecords} records</span>
                </div>
                <b>{progress}%</b>
                <div className="migration-progress-track">
                  <span style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="migration-actions">
                <button type="button" onClick={discoverSource} disabled={Boolean(busy)}>
                  <Database size={16} /> Discover schema
                </button>
                <button type="button" onClick={suggestMappings} disabled={Boolean(busy)}>
                  <GitBranch size={16} /> Auto-map
                </button>
                <button type="button" onClick={saveMappingVersion} disabled={Boolean(busy)}>
                  <CheckCircle2 size={16} /> Save mapping version
                </button>
                <button type="button" onClick={dryRun} disabled={Boolean(busy)}>
                  <ShieldCheck size={16} /> Dry run
                </button>
                <button type="button" onClick={liveRun} disabled={Boolean(busy)}>
                  <Play size={16} /> Live migrate
                </button>
                <button type="button" onClick={rollback} disabled={Boolean(busy)}>
                  <RotateCcw size={16} /> Rollback
                </button>
                {activeRun.status === "PAUSED" ? (
                  <button type="button" onClick={resumeRun} disabled={Boolean(busy)}><Play size={16} /> Resume</button>
                ) : (
                  <button type="button" onClick={pauseRun} disabled={Boolean(busy) || ["COMPLETED", "CANCELLED", "ROLLED_BACK"].includes(activeRun.status)}><PauseCircle size={16} /> Pause</button>
                )}
                <button type="button" onClick={reconcile} disabled={Boolean(busy)}><CheckCircle2 size={16} /> Reconcile</button>
                <button type="button" onClick={completeCutover} disabled={Boolean(busy) || !cutover?.readyForCutover || activeRun.status !== "COMPLETED"}><ShieldCheck size={16} /> Certify cutover</button>
                <button type="button" onClick={cancelRun} disabled={Boolean(busy) || ["COMPLETED", "CANCELLED", "ROLLED_BACK"].includes(activeRun.status)}><RotateCcw size={16} /> Cancel</button>
              </div>
              <div className="migration-metric-grid">
                <div><span>Reconciled source</span><strong>{reconciliation?.sourceCount ?? "—"}</strong></div>
                <div><span>Migrated</span><strong>{reconciliation?.migratedCount ?? "—"}</strong></div>
                <div><span>Pending exceptions</span><strong>{reconciliation?.pendingCount ?? errors.length}</strong></div>
                <div><span>Variance</span><strong>{reconciliation?.variance ?? "—"}</strong></div>
              </div>
            </>
          )}
        </section>
      </div>

      <div className="migration-grid three">
        <section className="migration-panel">
          <h2>Phase 2: Inspect</h2>
          <div className="migration-metric-grid">
            <div><span>Total records</span><strong>{activeRun?.totalRecords || 0}</strong></div>
            <div><span>Staged safely</span><strong>{activeRun?.stagedRecords || 0}</strong></div>
            <div><span>Source fields</span><strong>{activeRun?.sourceFields?.length || 0}</strong></div>
            <div><span>Failures</span><strong>{activeRun?.failedRecords || errors.length}</strong></div>
          </div>
          <ul className="migration-check-list">
            <li><CheckCircle2 size={15} /> Source schema discovery stored.</li>
            <li><CheckCircle2 size={15} /> Records staged outside live clinical workflows.</li>
            <li><PauseCircle size={15} /> Duplicate, format and FK checks run during dry validation.</li>
          </ul>
          <div className="migration-discovery-list">
            {sourceSchemas.slice(0, 2).map((schema) => (
              <div key={schema.id}>
                <strong>{schema.sourceTableName}</strong>
                <span>{schema.sourceRecordCount || 0} records · PK {schema.primaryKeyColumn || "not detected"}</span>
                {(Array.isArray(schema.sourceColumns) ? schema.sourceColumns : []).slice(0, 4).map((column) => (
                  <small key={column.name}>{column.name}: {column.dataType} / {column.format}{column.clinicalCoding ? ` / ${column.clinicalCoding}` : ""}</small>
                ))}
              </div>
            ))}
            {sourceSchemas.length === 0 && <p className="migration-empty">Run schema discovery to profile source tables, columns, formats and sample values.</p>}
          </div>
        </section>

        <section className="migration-panel">
          <h2>Phase 3: Map</h2>
          <div className="migration-metric-grid">
            <div><span>Direct</span><strong>{mappingStats.direct}</strong></div>
            <div><span>Transformed</span><strong>{mappingStats.transformed}</strong></div>
            <div><span>Needs review</span><strong>{mappingStats.missingTargets}</strong></div>
          </div>
          <div className="migration-mapping-list">
            {mappings.slice(0, 8).map((mapping) => (
              <div key={mapping.id}>
                <span>{mapping.sourceField}</span>
                <ArrowRight size={14} />
                <strong>{mapping.targetField}</strong>
                <small>{mapping.transformFunction || "direct"}</small>
              </div>
            ))}
            {mappings.length === 0 && <p className="migration-empty">No mappings generated yet.</p>}
          </div>
          <div className="migration-version-strip">
            <strong>{mappingVersions.length}</strong>
            <span>saved mapping version{mappingVersions.length === 1 ? "" : "s"}</span>
            <small>{mappingVersions[0] ? `Latest v${mappingVersions[0].version} with ${mappingVersions[0].mappingCount} fields` : "No version snapshot yet"}</small>
          </div>
        </section>

        <section className="migration-panel">
          <h2>Rollback & Audit</h2>
          <ul className="migration-check-list">
            <li><ShieldCheck size={15} /> Live writes are run through the backend pipeline.</li>
            <li><RotateCcw size={15} /> Rollback uses migration identities and staging rows.</li>
            <li><LockKeyhole size={15} /> Every phase produces immutable migration logs.</li>
          </ul>
          <div className="migration-log-list">
            {logs.slice(0, 5).map((log) => (
              <div key={log.id}>
                <strong>{log.status}</strong>
                <span>{log.message}</span>
              </div>
            ))}
            {logs.length === 0 && <p className="migration-empty">No logs yet.</p>}
          </div>
        </section>
      </div>

      <section className="migration-panel">
        <div className="migration-panel-head">
          <div>
            <h2>Conflict Resolution Framework</h2>
            <p>Every source field is classified before live migration. High-risk clinical mappings require human review.</p>
          </div>
        </div>
        <div className="migration-conflicts">
          {conflictTypes.map((conflict) => (
            <div key={conflict.type} className={`migration-conflict ${conflict.tone}`}>
              <span>Type {conflict.type}</span>
              <strong>{conflict.title}</strong>
              <p>{conflict.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="migration-panel">
        <div className="migration-panel-head">
          <div>
            <h2>Local Ollama AI Assistance</h2>
            <p>
              AI runs on the hospital network through Ollama. It suggests mappings only;
              clinical and pharmacy suggestions require human approval before migration.
            </p>
          </div>
          <button type="button" className="topbar-logout-btn" onClick={aiStatus} disabled={Boolean(aiBusy)}>
            <Bot size={16} /> Check Ollama
          </button>
        </div>

        <div className="migration-ai-grid">
          <div className="migration-ai-card">
            <strong>Schema field mapping</strong>
            <p>Uses source fields from the active migration run and proposes target fields, confidence and conflict type.</p>
            <button type="button" onClick={aiFieldMapping} disabled={Boolean(aiBusy) || !activeRun?.sourceFields?.length}>
              <Bot size={16} /> Suggest mappings
            </button>
          </div>
          <label className="migration-ai-card">
            <strong>Free-text diagnosis to ICD-10</strong>
            <textarea value={diagnosisText} onChange={(event) => setDiagnosisText(event.target.value)} />
            <button type="button" onClick={aiIcd10} disabled={Boolean(aiBusy)}>
              <Bot size={16} /> Suggest ICD-10
            </button>
          </label>
          <label className="migration-ai-card">
            <strong>Drug brand to generic</strong>
            <textarea value={drugText} onChange={(event) => setDrugText(event.target.value)} />
            <button type="button" onClick={aiDrug} disabled={Boolean(aiBusy)}>
              <Bot size={16} /> Resolve drug
            </button>
          </label>
        </div>

        <div className="migration-ai-output">
          <div>
            <strong>{aiBusy || "AI output"}</strong>
            <span>Local-only Ollama response</span>
          </div>
          <pre>{aiOutput || "Run an AI task to see suggestions here. No AI decision is committed automatically."}</pre>
        </div>
      </section>

      <section className="migration-panel">
        <div className="migration-panel-head">
          <div>
            <h2>Validation & Dependency Order</h2>
            <p>Dry runs validate business rules and migrate entities in dependency-safe order.</p>
          </div>
        </div>
        <div className="migration-dependency">
          {dependencyOrder.map((item, index) => (
            <div key={item}>
              <span>{index + 1}</span>
              <strong>{item}</strong>
            </div>
          ))}
        </div>
        {errors.length > 0 && (
          <div className="migration-error-table">
            {errors.slice(0, 8).map((row) => (
              <div key={row.id}>
                <strong>Row {row.sourceRow || "-"}</strong>
                <span>{row.error || row.action || "Validation issue"}</span>
                <button type="button" onClick={() => resolveError(row.id)} disabled={Boolean(busy)}>Resolve</button>
              </div>
            ))}
          </div>
        )}
        <div className={`migration-dryrun-gate ${dryRunReport?.gateStatus === "PASSED" ? "ok" : "blocked"}`}>
          <div>
            <strong>Dry-run live gate</strong>
            <span>{dryRunReport ? `${dryRunReport.successRate}% success · ${dryRunReport.gateStatus}` : "Run dry validation to unlock live migration"}</span>
          </div>
          <b>{dryRunReport?.threshold || 99}% minimum</b>
        </div>
      </section>

      <section className="migration-panel">
        <div className="migration-panel-head">
          <div>
            <h2>Parallel Running & Go-Forward Decision</h2>
            <p>Track dual running, compare legacy and Medilink counts, and capture clinical, IT and finance approvals before retiring the old system.</p>
          </div>
        </div>
        <div className="migration-cutover-grid">
          <div>
            <strong>Parallel run</strong>
            <span>{cutover?.parallelRun ? `Active since ${String(cutover.parallelRun.startedAt || "").slice(0, 10)}` : "Not started"}</span>
            <button type="button" onClick={startParallelRun} disabled={Boolean(busy) || !activeRun}>Start parallel run</button>
          </div>
          <div>
            <strong>Integrity comparison</strong>
            <span>{cutover?.comparisons?.[0] ? `${cutover.comparisons[0].integrityScore}% integrity score` : "No comparison recorded"}</span>
            <button type="button" onClick={recordComparison} disabled={Boolean(busy) || !activeRun}>Record comparison</button>
          </div>
          <div>
            <strong>Cut-over sign-off</strong>
            <span>{cutover?.readyForCutover ? "Ready for go-forward" : `${cutover?.signoffs?.length || 0}/3 approvals`}</span>
            <select value={signoffRole} onChange={(event) => setSignoffRole(event.target.value)}>
              <option>CLINICAL_LEADERSHIP</option>
              <option>IT</option>
              <option>FINANCE</option>
            </select>
            <button type="button" onClick={recordSignoff} disabled={Boolean(busy) || !activeRun}>Record sign-off</button>
          </div>
        </div>
      </section>

      <StagedFormModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        moduleTitle="Legacy HMIS Migration"
        moduleSubtitle="Governed 5-stage migration workflow"
        stages={phases.map((p) => ({
          key: p.key,
          title: p.title,
          subtitle: p.text,
        }))}
        activeStage={phases[boundedPhaseIndex].key}
        onStageChange={(key) => {
          const idx = phases.findIndex((p) => p.key === key);
          if (idx >= 0) setActivePhaseIndex(idx);
        }}
        heading={`Stage ${boundedPhaseIndex + 1}: ${phases[boundedPhaseIndex].title}`}
        description={phases[boundedPhaseIndex].text}
        banner={{
          label: "MIGRATION RUN",
          title: activeRun ? `${activeRun.entity} · ${activeRun.status}` : "New Source Connection",
          line: activeRun
            ? `${activeRun.processedRecords || activeRun.stagedRecords || 0} / ${activeRun.totalRecords || 0} records`
            : `${sourceSystem || sourceType} · ${entity}`,
          chip: activeRun ? String(activeRun.status || "READY").toUpperCase() : "READY",
          chipTone:
            activeRun?.status === "COMPLETED"
              ? "ok"
              : activeRun?.status === "FAILED"
                ? "bad"
                : activeRun
                  ? "mid"
                  : "ok",
        }}
        onSubmit={boundedPhaseIndex === 0 ? uploadSource : undefined}
        submitLabel={busy === "Connect" ? "Staging..." : "Connect & Stage Source"}
        saving={Boolean(busy)}
        error={error || null}
        cancelLabel="Close"
        footerExtra={
          boundedPhaseIndex === 0 ? (
            <button type="button" className="prf-btn" onClick={registerSource} disabled={Boolean(busy)}>
              Register Read-Only Source
            </button>
          ) : null
        }
      >
        {boundedPhaseIndex === 0 ? (
          <div style={{ display: "grid", gap: "14px" }}>
            <div className="migration-source-grid">
              {sourceTypes.map((source) => (
                <button
                  key={source.id}
                  type="button"
                  className={`migration-source-card ${sourceType === source.id ? "active" : ""}`}
                  onClick={() => setSourceType(source.id)}
                >
                  <source.icon size={18} />
                  <strong>{source.label}</strong>
                  <span>{source.detail}</span>
                </button>
              ))}
            </div>
            <div className="module-form-grid">
              <label className="module-form-field">
                <span>Source system name</span>
                <input value={sourceSystem} onChange={(event) => setSourceSystem(event.target.value)} />
              </label>
              <label className="module-form-field">
                <span>Entity to migrate</span>
                <select value={entity} onChange={(event) => setEntity(event.target.value)}>
                  {entities.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label} - {item.dependency}
                    </option>
                  ))}
                </select>
              </label>
              <label className="module-form-field" style={{ gridColumn: "1 / -1" }}>
                <span>Upload source export (CSV, Excel, JSON, XML, HL7)</span>
                <input type="file" accept=".csv,.xlsx,.xls,.json,.xml,.hl7,.txt" onChange={setFile} />
                <small>{selectedFile?.name || "No file chosen yet"}</small>
              </label>
            </div>
          </div>
        ) : boundedPhaseIndex === 1 ? (
          <div style={{ display: "grid", gap: "14px" }}>
            <div className="migration-metric-grid">
              <div><span>Total records</span><strong>{activeRun?.totalRecords || 0}</strong></div>
              <div><span>Staged safely</span><strong>{activeRun?.stagedRecords || 0}</strong></div>
              <div><span>Source fields</span><strong>{activeRun?.sourceFields?.length || 0}</strong></div>
              <div><span>Failures</span><strong>{activeRun?.failedRecords || errors.length}</strong></div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="prf-btn pri" onClick={discoverSource} disabled={Boolean(busy) || !activeRun}>
                Discover Schema
              </button>
            </div>
            <div className="migration-discovery-list">
              {sourceSchemas.length ? sourceSchemas.slice(0, 4).map((schema) => (
                <div key={schema.id}>
                  <strong>{schema.sourceTableName}</strong>
                  <span>{schema.sourceRecordCount || 0} records · PK {schema.primaryKeyColumn || "not detected"}</span>
                </div>
              )) : <p className="migration-empty">Select a run and trigger schema discovery to inspect source columns.</p>}
            </div>
          </div>
        ) : boundedPhaseIndex === 2 ? (
          <div style={{ display: "grid", gap: "14px" }}>
            <div className="migration-metric-grid">
              <div><span>Direct</span><strong>{mappingStats.direct}</strong></div>
              <div><span>Transformed</span><strong>{mappingStats.transformed}</strong></div>
              <div><span>Needs review</span><strong>{mappingStats.missingTargets}</strong></div>
              <div><span>Saved versions</span><strong>{mappingVersions.length}</strong></div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="prf-btn pri" onClick={suggestMappings} disabled={Boolean(busy) || !activeRun}>
                Auto-Map Fields
              </button>
              <button type="button" className="prf-btn" onClick={saveMappingVersion} disabled={Boolean(busy) || !activeRun}>
                Save Mapping Version
              </button>
            </div>
            <div className="migration-mapping-list">
              {mappings.length ? mappings.slice(0, 8).map((mapping) => (
                <div key={mapping.id}>
                  <span>{mapping.sourceField}</span>
                  <ArrowRight size={14} />
                  <strong>{mapping.targetField}</strong>
                  <small>{mapping.transformFunction || "direct"}</small>
                </div>
              )) : <p className="migration-empty">No mappings generated yet.</p>}
            </div>
          </div>
        ) : boundedPhaseIndex === 3 ? (
          <div style={{ display: "grid", gap: "14px" }}>
            <div className={`migration-dryrun-gate ${dryRunReport?.gateStatus === "PASSED" ? "ok" : "blocked"}`}>
              <div>
                <strong>Dry-run live gate</strong>
                <span>{dryRunReport ? `${dryRunReport.successRate}% success · ${dryRunReport.gateStatus}` : "Run dry validation to unlock live migration"}</span>
              </div>
              <b>{dryRunReport?.threshold || 99}% minimum</b>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="prf-btn pri" onClick={dryRun} disabled={Boolean(busy) || !activeRun}>
                Run Dry Validation
              </button>
              <button type="button" className="prf-btn" onClick={reconcile} disabled={Boolean(busy) || !activeRun}>
                Reconcile Counts
              </button>
            </div>
            {errors.length > 0 ? (
              <div className="migration-error-table">
                {errors.slice(0, 6).map((row) => (
                  <div key={row.id}>
                    <strong>Row {row.sourceRow || "-"}</strong>
                    <span>{row.error || row.action || "Validation issue"}</span>
                    <button type="button" onClick={() => resolveError(row.id)} disabled={Boolean(busy)}>Resolve</button>
                  </div>
                ))}
              </div>
            ) : <p className="migration-empty">No blocking validation exceptions.</p>}
          </div>
        ) : (
          <div style={{ display: "grid", gap: "14px" }}>
            <div className="module-form-grid">
              <label className="module-form-field">
                <span>Cutover sign-off role</span>
                <select value={signoffRole} onChange={(event) => setSignoffRole(event.target.value)}>
                  <option>CLINICAL_LEADERSHIP</option>
                  <option>IT</option>
                  <option>FINANCE</option>
                </select>
              </label>
              <div className="module-form-field">
                <span>Approval status</span>
                <strong>{cutover?.readyForCutover ? "Ready for go-forward" : `${cutover?.signoffs?.length || 0}/3 approvals`}</strong>
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="prf-btn pri" onClick={liveRun} disabled={Boolean(busy) || !activeRun}>
                Execute Live Migration
              </button>
              <button type="button" className="prf-btn" onClick={recordSignoff} disabled={Boolean(busy) || !activeRun}>
                Record Sign-Off
              </button>
              <button type="button" className="prf-btn" onClick={startParallelRun} disabled={Boolean(busy) || !activeRun}>
                Start Parallel Run
              </button>
              <button type="button" className="prf-btn" onClick={completeCutover} disabled={Boolean(busy) || !cutover?.readyForCutover || activeRun?.status !== "COMPLETED"}>
                Certify Cutover
              </button>
              <button type="button" className="prf-btn ghost" onClick={rollback} disabled={Boolean(busy) || !activeRun}>
                Rollback
              </button>
            </div>
          </div>
        )}
      </StagedFormModal>
    </div>
  );
}
export default MigrationCenterView;
