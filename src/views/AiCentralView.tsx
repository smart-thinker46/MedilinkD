import { FormEvent, useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  Bot,
  ClipboardPenLine,
  Cpu,
  FlaskConical,
  HeartPulse,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useAppStore } from "../store/appStore";

const ADMIN_ROLES = new Set([
  "super_admin",
  "hospital_admin",
  "admin",
  "administrator",
  "facility_admin",
  "tenant_admin",
  "ict_admin",
]);
const RESEARCH_ROLES = new Set([
  ...ADMIN_ROLES,
  "researcher",
  "clinical_researcher",
  "data_analyst",
  "medical_director",
]);
const CLINICAL_ROLES = new Set([
  ...ADMIN_ROLES,
  "doctor",
  "specialist",
  "clinical_officer",
  "nurse",
  "registered_nurse",
  "pharmacist",
  "lab_tech",
  "lab_technician",
  "lab_technologist",
  "radiologist",
  "medical_director",
]);

type TabKey = "workspace" | "models" | "knowledge" | "settings" | "research" | "audit";
type AiResult = {
  taskId?: string;
  status: string;
  groundingStatus?: string;
  safetyFlags?: string[];
  text?: string;
  message?: string;
  errorCode?: string;
  modelKey?: string;
  deploymentUsed?: string;
  advisoryLabel?: string;
  structuredOutput?: Record<string, unknown>;
  citations?: Array<{
    documentId?: string;
    title: string;
    sourceClass: string;
    version: string;
    sourceRef?: string | null;
    publishingAuthority?: string | null;
    publicationDate?: string | null;
    jurisdiction?: string;
    isNationalPolicy?: boolean;
  }>;
};

export default function AiCentralView() {
  const { user } = useAppStore();
  const normalizedRole = String(user?.role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const isAdmin = ADMIN_ROLES.has(normalizedRole);
  const canResearch = RESEARCH_ROLES.has(normalizedRole);
  const canClinical = CLINICAL_ROLES.has(normalizedRole);

  const [tab, setTab] = useState<TabKey>("workspace");
  const [health, setHealth] = useState<any>(null);
  const [models, setModels] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [audit, setAudit] = useState<{ chain?: any; events?: any[] }>({});
  const [projects, setProjects] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [capacity, setCapacity] = useState<{ hardware?: any; assessments?: any[] } | null>(null);
  const [metrics, setMetrics] = useState<any>(null);
  const [knowledgeDocs, setKnowledgeDocs] = useState<any[]>([]);
  const [evalOutput, setEvalOutput] = useState<any>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  // Assistant workspace
  const [mode, setMode] = useState<"summary" | "draft" | "handover" | "discharge" | "extract" | "knowledge">(
    canClinical ? "summary" : "knowledge",
  );
  const [patientQuery, setPatientQuery] = useState("");
  const [patientId, setPatientId] = useState("");
  const [matches, setMatches] = useState<Array<{ id: string; name: string; mrn?: string }>>([]);
  const [question, setQuestion] = useState("");
  const [dictation, setDictation] = useState("");
  const [result, setResult] = useState<AiResult | null>(null);
  const [editedDraft, setEditedDraft] = useState("");
  const [activeAbort, setActiveAbort] = useState<AbortController | null>(null);

  // Knowledge ingestion form (admin)
  const [kbTitle, setKbTitle] = useState("");
  const [kbSourceClass, setKbSourceClass] = useState("HOSPITAL_PROTOCOL");
  const [kbContent, setKbContent] = useState("");

  // Provider form
  const [providerForm, setProviderForm] = useState({
    code: "LOCAL_VLLM",
    name: "Local Hospital GPU (MedGemma 2)",
    providerType: "OPENAI_COMPATIBLE",
    deploymentTier: "LOCAL",
    baseUrl: "http://127.0.0.1:8000",
    apiKeyEnvRef: "",
    isEnabled: false,
  });

  // CellGemma research project form
  const [projectTitle, setProjectTitle] = useState("");
  const [ethicsRef, setEthicsRef] = useState("");

  const loadAll = async () => {
    setLoading(true);
    try {
      const requests: Array<{ key: string; promise: Promise<any> }> = [
        { key: "health", promise: api.get("/api/v1/ai/models/health") },
        { key: "models", promise: api.get("/api/v1/ai/models") },
        { key: "settings", promise: api.get("/api/v1/ai/settings") },
        { key: "knowledgeDocs", promise: api.get("/api/v1/ai/knowledge/documents") },
      ];
      if (isAdmin) {
        requests.push(
          { key: "providers", promise: api.get("/api/v1/ai/providers") },
          { key: "audit", promise: api.get("/api/v1/ai/audit?limit=40") },
          { key: "capacity", promise: api.get("/api/v1/ai/hardware/capacity") },
          { key: "metrics", promise: api.get("/api/v1/ai/metrics") },
        );
      }
      if (canResearch) {
        requests.push(
          { key: "projects", promise: api.get("/api/v1/ai/research/cellgemma/projects") },
          { key: "jobs", promise: api.get("/api/v1/ai/research/cellgemma/jobs") },
        );
      }

      const settled = await Promise.allSettled(requests.map((r) => r.promise));
      const errors: string[] = [];
      settled.forEach((res, idx) => {
        const key = requests[idx].key;
        if (res.status === "fulfilled") {
          const data = res.value.data;
          if (key === "health") setHealth(data);
          else if (key === "models") setModels(Array.isArray(data) ? data : []);
          else if (key === "settings") setSettings(data);
          else if (key === "providers") setProviders(Array.isArray(data) ? data : []);
          else if (key === "audit") setAudit(data || {});
          else if (key === "projects") setProjects(Array.isArray(data) ? data : []);
          else if (key === "jobs") setJobs(Array.isArray(data) ? data : []);
          else if (key === "capacity") setCapacity(data || null);
          else if (key === "metrics") setMetrics(data || null);
          else if (key === "knowledgeDocs") setKnowledgeDocs(Array.isArray(data) ? data : []);
        } else {
          const status = res.reason?.response?.status;
          if (status !== 403) {
            errors.push(`${key}: ${res.reason?.response?.data?.message || res.reason?.message || "unavailable"}`);
          }
        }
      });
      setNotice(errors.length ? `Some AI endpoints could not be loaded — ${errors.join("; ")}` : "");
    } catch (err: any) {
      setNotice(err?.response?.data?.message || err?.message || "Could not reach /api/v1/ai gateway.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [isAdmin, canResearch]);
  useLiveRefresh(() => void loadAll(), { intervalMs: 30000 });

  useEffect(() => {
    const q = patientQuery.trim();
    if (q.length < 2 || patientId) {
      setMatches([]);
      return;
    }
    const timer = window.setTimeout(() => {
      api
        .get("/patients", { params: { search: q, limit: 8 } })
        .then((res) => {
          const raw = res.data?.data?.items ?? res.data?.items ?? res.data?.data ?? res.data ?? [];
          const list = Array.isArray(raw) ? raw : [];
          setMatches(
            list.map((p: any) => ({
              id: String(p.id),
              name: [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ") || p.name || "Patient",
              mrn: p.patientCode || p.mrn || "",
            })),
          );
        })
        .catch(() => setMatches([]));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [patientQuery, patientId]);

  const runWorkspace = async (e: FormEvent) => {
    e.preventDefault();
    setResult(null);
    setNotice("");
    setLoading(true);
    try {
      let res;
      if (mode === "summary") {
        if (!patientId) throw new Error("Select a patient first.");
        res = await api.post(`/api/v1/ai/patient/${encodeURIComponent(patientId)}/summary`, {
          moduleId: 23,
          moduleName: "AI Central Workbench",
        });
      } else if (mode === "draft") {
        if (!dictation.trim()) throw new Error("Enter clinical dictation or note input.");
        res = await api.post("/api/v1/ai/documentation/draft", {
          patientId: patientId || undefined,
          transcript: dictation.trim(),
          noteType: "SOAP",
          moduleId: 23,
        });
      } else if (mode === "handover") {
        if (!patientId) throw new Error("Select a patient first.");
        res = await api.post("/api/v1/ai/documentation/handover", {
          patientId,
          shiftNotes: dictation.trim() || undefined,
          moduleId: 23,
        });
      } else if (mode === "discharge") {
        if (!patientId) throw new Error("Select a patient first.");
        res = await api.post("/api/v1/ai/documentation/discharge-draft", {
          patientId,
          clinicalCourse: dictation.trim() || undefined,
          moduleId: 23,
        });
      } else if (mode === "extract") {
        if (!dictation.trim()) throw new Error("Enter clinical text to extract.");
        res = await api.post("/api/v1/ai/extract", {
          patientId: patientId || undefined,
          text: dictation.trim(),
          moduleId: 23,
        });
      } else {
        if (!question.trim()) throw new Error("Enter a hospital knowledge question.");
        res = await api.post("/api/v1/ai/chat", {
          question: question.trim(),
          moduleId: 23,
          moduleName: "AI Central Workbench",
        });
      }
      setResult(res.data);
      setEditedDraft(String(res.data?.text || ""));
    } catch (err: any) {
      setNotice(err?.response?.data?.message || err?.message || "AI request failed.");
    } finally {
      setActiveAbort(null);
      setLoading(false);
    }
  };

  const reviewResult = async (decision: "APPROVED" | "EDITED_AND_APPROVED" | "REJECTED") => {
    if (!result?.taskId) return;
    try {
      const payload =
        decision === "EDITED_AND_APPROVED"
          ? { decision, editedContent: editedDraft.trim() || result.text || "" }
          : { decision };
      await api.post(`/api/v1/ai/tasks/${result.taskId}/review`, payload);
      setResult((prev) =>
        prev
          ? {
              ...prev,
              status: decision === "REJECTED" ? "CANCELLED" : "COMPLETED",
              text: decision === "EDITED_AND_APPROVED" ? editedDraft.trim() || prev.text : prev.text,
            }
          : null,
      );
      setNotice(`Human review recorded: ${decision}.`);
      void loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Review update failed.");
    }
  };

  const cancelCurrentTask = async () => {
    activeAbort?.abort();
    if (result?.taskId && ["QUEUED", "VALIDATING", "PROCESSING"].includes(result.status)) {
      await api.post(`/api/v1/ai/tasks/${result.taskId}/cancel`, {}).catch(() => null);
    }
    setLoading(false);
    setNotice("AI request cancellation requested.");
  };

  const saveProvider = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/api/v1/ai/providers", providerForm);
      setNotice(`Provider ${providerForm.code} saved.`);
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to save provider.");
    }
  };

  const saveSettings = async (patch: Record<string, unknown>) => {
    try {
      const res = await api.patch("/api/v1/ai/settings", patch);
      setSettings(res.data);
      setNotice("AI policy settings updated.");
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Could not update AI settings.");
    }
  };

  const createResearchProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projectTitle.trim()) return;
    try {
      await api.post("/api/v1/ai/research/cellgemma/projects", {
        title: projectTitle.trim(),
        ethicsRef: ethicsRef.trim() || undefined,
      });
      setProjectTitle("");
      setEthicsRef("");
      setNotice("Isolated CellGemma research project created.");
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Could not create research project.");
    }
  };

  const verifyModel = async (modelKey: string) => {
    try {
      const res = await api.post(`/api/v1/ai/models/${encodeURIComponent(modelKey)}/verify-identity`, {});
      setNotice(res.data?.detail || (res.data?.verified ? "Model identity verified." : "Identity verification failed."));
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Model identity verification failed.");
    }
  };

  const runEval = async (modelKey: string) => {
    try {
      const res = await api.post("/api/v1/ai/evaluations/run", { modelKey });
      setEvalOutput(res.data);
      setNotice(`Evaluation status: ${res.data?.status || "UNKNOWN"}`);
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Evaluation run failed.");
    }
  };

  const submitKnowledgeDoc = async (e: FormEvent) => {
    e.preventDefault();
    if (!kbTitle.trim() || !kbContent.trim()) return;
    try {
      await api.post("/api/v1/ai/knowledge/documents", {
        title: kbTitle.trim(),
        sourceClass: kbSourceClass,
        content: kbContent.trim(),
      });
      setKbTitle("");
      setKbContent("");
      setNotice("Knowledge document submitted for review (PENDING_REVIEW).");
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Could not ingest document.");
    }
  };

  const approveKb = async (id: string) => {
    try {
      await api.patch(`/api/v1/ai/knowledge/documents/${id}/approve`, {});
      setNotice("Knowledge document approved for RAG retrieval.");
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Approve failed.");
    }
  };

  const rejectKb = async (id: string) => {
    try {
      await api.patch(`/api/v1/ai/knowledge/documents/${id}/reject`, { reason: "Rejected during admin review" });
      setNotice("Knowledge document rejected.");
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Reject failed.");
    }
  };

  const archiveKb = async (id: string) => {
    try {
      await api.patch(`/api/v1/ai/knowledge/documents/${id}/archive`, { reason: "Archived by administrator" });
      setNotice("Knowledge document archived.");
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Archive failed.");
    }
  };

  const withdrawKb = async (id: string) => {
    try {
      await api.delete(`/api/v1/ai/knowledge/documents/${id}`);
      setNotice("Knowledge document withdrawn from RAG retrieval.");
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Withdraw failed.");
    }
  };

  const seedKenyaKb = async () => {
    try {
      const res = await api.post("/api/v1/ai/knowledge/seed-kenya", {});
      setNotice(
        `Seeded ${res.data?.createdCount ?? 0} Kenyan reference document(s) as PENDING_REVIEW (${res.data?.skippedCount ?? 0} already present). Approve each document after review before RAG use.`,
      );
      await loadAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to seed Kenyan knowledge pack.");
    }
  };

  return (
    <main className="ai-central-page">
      <header className="ai-central-header">
        <div className="ai-central-brand">
          <span>
            <Bot size={22} />
          </span>
          <div>
            <p>MEDILINK HYBRID AI PLATFORM · /api/v1/ai</p>
            <h1>Hospital Intelligence &amp; Research Control</h1>
            <small>
              MedGemma 2 clinical support · Policy-gated hybrid routing · Isolated CellGemma biomedical research.
            </small>
          </div>
        </div>
        <button type="button" className="ai-central-refresh" onClick={() => void loadAll()} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </header>

      <section className="ai-central-status">
        <article>
          <Activity size={18} />
          <div>
            <small>Runtime Status</small>
            <strong className={health?.status === "ONLINE" ? "is-online" : "is-offline"}>
              {health?.status || "Checking…"}
            </strong>
          </div>
        </article>
        <article>
          <ShieldCheck size={18} />
          <div>
            <small>Edition / Policy</small>
            <strong>
              {settings?.edition || "ESSENTIAL"} · {settings?.routingPolicy || "LOCAL_ONLY"}
            </strong>
          </div>
        </article>
        <article>
          <Cpu size={18} />
          <div>
            <small>Detected Hardware</small>
            <strong>
              {health?.hardware
                ? `${health.hardware.cpuCores}c · ${health.hardware.totalMemoryGb} GB RAM`
                : "—"}
            </strong>
          </div>
        </article>
        <article>
          <Sparkles size={18} />
          <div>
            <small>Audit Chain</small>
            <strong className={audit?.chain?.intact ? "is-online" : "is-offline"}>
              {audit?.chain?.intact ? `Verified (${audit.chain.checked})` : "Awaiting check"}
            </strong>
          </div>
        </article>
      </section>

      <div className="ai-workspace-tabs" style={{ marginBottom: 16 }}>
        <button className={tab === "workspace" ? "is-active" : ""} onClick={() => setTab("workspace")}>
          <HeartPulse size={15} /> Assistant
        </button>
        <button className={tab === "models" ? "is-active" : ""} onClick={() => setTab("models")}>
          <Cpu size={15} /> Models{isAdmin ? " & Providers" : ""} ({models.length})
        </button>
        <button className={tab === "knowledge" ? "is-active" : ""} onClick={() => setTab("knowledge")}>
          <BookOpen size={15} /> Knowledge ({knowledgeDocs.length})
        </button>
        {isAdmin && (
          <button className={tab === "settings" ? "is-active" : ""} onClick={() => setTab("settings")}>
            <Settings size={15} /> Routing &amp; Editions
          </button>
        )}
        {canResearch && (
          <button className={tab === "research" ? "is-active" : ""} onClick={() => setTab("research")}>
            <FlaskConical size={15} /> CellGemma Research
          </button>
        )}
        {isAdmin && (
          <button className={tab === "audit" ? "is-active" : ""} onClick={() => setTab("audit")}>
            <ShieldCheck size={15} /> Audit Trail
          </button>
        )}
      </div>

      {notice ? (
        <p className="ai-central-notice">
          <X size={15} onClick={() => setNotice("")} style={{ cursor: "pointer" }} /> {notice}
        </p>
      ) : null}

      {tab === "workspace" && (
        <section className="ai-workspace">
          <div className="ai-workspace-tabs">
            <button className={mode === "summary" ? "is-active" : ""} onClick={() => setMode("summary")}>
              <HeartPulse size={15} /> Patient Summary
            </button>
            <button className={mode === "draft" ? "is-active" : ""} onClick={() => setMode("draft")}>
              <ClipboardPenLine size={15} /> Note Draft
            </button>
            <button className={mode === "handover" ? "is-active" : ""} onClick={() => setMode("handover")}>
              <HeartPulse size={15} /> Handover
            </button>
            <button className={mode === "discharge" ? "is-active" : ""} onClick={() => setMode("discharge")}>
              <ClipboardPenLine size={15} /> Discharge Draft
            </button>
            <button className={mode === "extract" ? "is-active" : ""} onClick={() => setMode("extract")}>
              <Sparkles size={15} /> Structured Extract
            </button>
            <button className={mode === "knowledge" ? "is-active" : ""} onClick={() => setMode("knowledge")}>
              <BookOpen size={15} /> Approved Knowledge
            </button>
          </div>

          <form className="ai-workspace-form" onSubmit={runWorkspace}>
            {mode !== "knowledge" && (
              <label className="module-form-field">
                <span>Authorized Patient Search</span>
                <div className="ai-patient-search">
                  <Search size={16} />
                  <input
                    className="module-form-input"
                    value={patientQuery}
                    onChange={(e) => {
                      setPatientQuery(e.target.value);
                      setPatientId("");
                    }}
                    placeholder="Search patient name, MRN, or phone"
                  />
                  {patientId && (
                    <button type="button" onClick={() => { setPatientId(""); setPatientQuery(""); }}>
                      <X size={14} />
                    </button>
                  )}
                </div>
                {matches.length > 0 && (
                  <div className="ai-patient-matches">
                    {matches.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => {
                          setPatientId(m.id);
                          setPatientQuery(`${m.name}${m.mrn ? ` · ${m.mrn}` : ""}`);
                          setMatches([]);
                        }}
                      >
                        <strong>{m.name}</strong>
                        <small>{m.mrn || m.id.slice(0, 8)}</small>
                      </button>
                    ))}
                  </div>
                )}
              </label>
            )}
            {mode === "knowledge" && (
              <label className="module-form-field">
                <span>Policy or Clinical Guideline Question</span>
                <textarea
                  className="module-form-input"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about an approved hospital SOP or protocol…"
                />
              </label>
            )}
            {(mode === "draft" || mode === "handover" || mode === "discharge" || mode === "extract") && (
              <label className="module-form-field">
                <span>
                  {mode === "extract"
                    ? "Clinical Text for Structured Extraction"
                    : mode === "handover"
                      ? "Additional Shift Notes (optional)"
                      : mode === "discharge"
                        ? "Clinical Course Notes (optional)"
                        : "Clinician Dictation / Notes"}
                </span>
                <textarea
                  className="module-form-input"
                  value={dictation}
                  onChange={(e) => setDictation(e.target.value)}
                  placeholder="Draft output requires explicit clinician review before saving into EMR."
                />
              </label>
            )}
            <div className="flex gap-2">
              <button className="ai-central-run form-btn form-btn-primary module-form-submit" disabled={loading}>
                {loading
                  ? "Processing…"
                  : mode === "summary"
                    ? "Generate Summary"
                    : mode === "draft"
                      ? "Create Draft"
                      : mode === "handover"
                        ? "Draft Handover"
                        : mode === "discharge"
                          ? "Draft Discharge Summary"
                          : mode === "extract"
                            ? "Extract JSON Draft"
                            : "Search Knowledge"}
              </button>
              {loading && (
                <button type="button" className="form-btn form-btn-cancel" onClick={() => void cancelCurrentTask()}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          {result && (
            <section className="ai-result">
              <header>
                <div>
                  <span>{result.status}</span>
                  <h3>{result.advisoryLabel || "AI-Generated Advisory Draft — Not Medically Verified"}</h3>
                </div>
                <div>
                  {result.modelKey || "No model"} · {result.deploymentUsed || result.errorCode || "UNAVAILABLE"}
                </div>
              </header>
              <p className="text-xs mb-2 opacity-80">
                <ShieldCheck size={13} style={{ display: "inline", marginRight: 4 }} />
                AI-generated assistance only. Verify all vitals, calculations, medications, and findings before official clinical use.
              </p>
              <pre>
                {result.structuredOutput
                  ? JSON.stringify(result.structuredOutput, null, 2)
                  : result.text || result.message || "No output returned."}
              </pre>
              {result.groundingStatus === "NO_APPROVED_SOURCE_FOUND" && (
                <div className="mt-2 px-3 py-2 rounded text-xs border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
                  <strong>No authoritative approved source found.</strong> Seed and approve official Kenyan MoH, SHA, or Kenya Law references in the Knowledge tab before relying on policy answers.
                </div>
              )}
              {Array.isArray(result.citations) && result.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  {result.citations.map((c, idx) => (
                    <span
                      key={`${c.documentId || c.title}-${idx}`}
                      className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      [{idx + 1}] <strong>{c.title}</strong> ·{" "}
                      {c.isNationalPolicy || c.jurisdiction === "NATIONAL_KENYA" ? "NATIONAL" : c.jurisdiction || "FACILITY"} · v{c.version}
                      {c.publishingAuthority ? ` · ${c.publishingAuthority}` : ""}
                      {c.publicationDate ? ` · ${c.publicationDate}` : ""}
                    </span>
                  ))}
                </div>
              )}
              {result.status === "AWAITING_REVIEW" && canClinical && (
                <div className="space-y-2 mt-3">
                  <label className="module-form-field">
                    <span>Edit Draft Before Approval (optional — records EDITED_AND_APPROVED)</span>
                    <textarea
                      className="module-form-input"
                      rows={4}
                      value={editedDraft}
                      onChange={(e) => setEditedDraft(e.target.value)}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="form-btn form-btn-primary" onClick={() => void reviewResult("APPROVED")}>
                      Approve Draft
                    </button>
                    <button
                      type="button"
                      className="form-btn form-btn-primary"
                      onClick={() => void reviewResult("EDITED_AND_APPROVED")}
                    >
                      Save Edits &amp; Approve
                    </button>
                    <button type="button" className="form-btn form-btn-cancel" onClick={() => void reviewResult("REJECTED")}>
                      Reject Draft
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </section>
      )}

      {tab === "models" && (
        <section className="ai-workspace space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Family</th>
                  <th>License</th>
                  <th>Min / Rec RAM</th>
                  <th>Scope</th>
                  <th>Approval</th>
                  <th>Health</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {models.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.displayName}</strong>
                      <div className="text-xs opacity-70">{m.checkpointRef}</div>
                    </td>
                    <td>{m.family}</td>
                    <td>{m.license}</td>
                    <td>{m.minMemoryGb} / {m.recommendedMemoryGb} GB</td>
                    <td>{m.isResearchOnly ? "RESEARCH ONLY" : m.deploymentLocation}</td>
                    <td>{m.approvalStatus}</td>
                    <td>{m.healthStatus}</td>
                    {isAdmin && (
                      <td className="flex gap-1 py-1">
                        <button type="button" className="form-btn form-btn-cancel text-xs" onClick={() => void verifyModel(m.modelKey)}>
                          Verify
                        </button>
                        <button type="button" className="form-btn form-btn-primary text-xs" onClick={() => void runEval(m.modelKey)}>
                          Eval
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isAdmin && capacity && (
            <div className="p-3 rounded border border-slate-200 dark:border-slate-700 text-xs space-y-2">
              <div className="flex flex-wrap gap-4">
                <span><strong>CPU:</strong> {capacity.hardware?.cpuModel} ({capacity.hardware?.cpuCores} threads)</span>
                <span><strong>RAM:</strong> {capacity.hardware?.freeMemoryGb} / {capacity.hardware?.totalMemoryGb} GB free ({capacity.hardware?.memoryPressure})</span>
                <span><strong>Disk:</strong> {capacity.hardware?.diskFreeGb ?? "—"} / {capacity.hardware?.diskTotalGb ?? "—"} GB free</span>
                <span><strong>GPU:</strong> {capacity.hardware?.gpu?.model || "None"}</span>
                <span><strong>Ollama:</strong> {capacity.hardware?.runtimes?.ollamaBinary ? `installed (${capacity.hardware.runtimes.ollamaVersion || "?"})` : "missing"}</span>
              </div>
              {metrics && (
                <div className="flex flex-wrap gap-4 opacity-85">
                  <span><strong>Requests:</strong> {metrics.totalRequests} ({metrics.succeeded} ok / {metrics.failed} failed / {metrics.retried} retried)</span>
                  <span><strong>Latency:</strong> avg {metrics.avgLatencyMs}ms · p95 {metrics.p95LatencyMs}ms</span>
                  <span><strong>Tokens:</strong> {metrics.totalPromptTokens} in / {metrics.totalCompletionTokens} out</span>
                </div>
              )}
              {Array.isArray(capacity.assessments) && capacity.assessments.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 pt-1">
                  {capacity.assessments.map((a) => (
                    <div key={a.modelKey} className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                      <strong>{a.displayName}</strong> · <span>{a.fit}</span>
                      <div className="opacity-75">{a.reason}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {isAdmin && evalOutput && (
            <pre className="p-3 rounded border text-xs overflow-x-auto">{JSON.stringify(evalOutput, null, 2)}</pre>
          )}

          {isAdmin && (
            <form onSubmit={saveProvider} className="module-form-body">
            <h3>Register / Update Inference Provider ({providers.length} configured)</h3>
            <div className="module-form-grid">
              <label className="module-form-field">
                <span>Provider Code</span>
                <input className="module-form-input" value={providerForm.code} onChange={(e) => setProviderForm((p) => ({ ...p, code: e.target.value }))} required />
              </label>
              <label className="module-form-field">
                <span>Type</span>
                <select className="module-form-input" value={providerForm.providerType} onChange={(e) => setProviderForm((p) => ({ ...p, providerType: e.target.value }))}>
                  <option value="OPENAI_COMPATIBLE">OpenAI-Compatible (vLLM / llama.cpp)</option>
                  <option value="OLLAMA">Ollama</option>
                  <option value="LITERT_LM">LiteRT-LM (Quantized Edge)</option>
                  <option value="CLOUD_OPENAI_COMPATIBLE">Cloud (Policy-Gated)</option>
                  <option value="CELLGEMMA_RUNNER">Isolated CellGemma Runner</option>
                </select>
              </label>
              <label className="module-form-field">
                <span>Tier</span>
                <select className="module-form-input" value={providerForm.deploymentTier} onChange={(e) => setProviderForm((p) => ({ ...p, deploymentTier: e.target.value }))}>
                  <option value="LOCAL">LOCAL</option>
                  <option value="PRIVATE_CLOUD">PRIVATE_CLOUD</option>
                  <option value="CLOUD">CLOUD</option>
                </select>
              </label>
              <label className="module-form-field">
                <span>Base URL</span>
                <input className="module-form-input" value={providerForm.baseUrl} onChange={(e) => setProviderForm((p) => ({ ...p, baseUrl: e.target.value }))} required />
              </label>
              <label className="module-form-field">
                <span>API Key Env Ref (never paste key)</span>
                <input className="module-form-input" value={providerForm.apiKeyEnvRef} onChange={(e) => setProviderForm((p) => ({ ...p, apiKeyEnvRef: e.target.value }))} placeholder="e.g. MEDILINK_CLOUD_AI_KEY" />
              </label>
              <label className="module-form-field">
                <input type="checkbox" checked={providerForm.isEnabled} onChange={(e) => setProviderForm((p) => ({ ...p, isEnabled: e.target.checked }))} /> Enable Provider
              </label>
            </div>
            <div className="module-form-footer">
              <button type="submit" className="form-btn form-btn-primary">Save Provider</button>
            </div>
          </form>
          )}
        </section>
      )}

      {tab === "knowledge" && (
        <section className="ai-workspace space-y-4">
          {isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded border border-slate-200 dark:border-slate-700 text-xs">
              <span>
                <strong>Governance:</strong> Only <code>APPROVED</code> documents are used in RAG. Seeded Kenyan national policy summaries always start as <code>PENDING_REVIEW</code>.
              </span>
              <button type="button" className="form-btn form-btn-primary text-xs" onClick={() => void seedKenyaKb()}>
                Seed Kenya Glossary (Pending Review)
              </button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Authority</th>
                  <th>Scope</th>
                  <th>Source Class</th>
                  <th>Version</th>
                  <th>Published</th>
                  <th>Status</th>
                  <th>Chunks</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {knowledgeDocs.map((doc) => (
                  <tr key={doc.id}>
                    <td>{doc.title}</td>
                    <td className="text-xs">{doc.publishingAuthority || "—"}</td>
                    <td>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          doc.isNationalPolicy || doc.jurisdiction === "NATIONAL_KENYA"
                            ? "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                        }`}
                      >
                        {doc.isNationalPolicy || doc.jurisdiction === "NATIONAL_KENYA"
                          ? "NATIONAL"
                          : doc.jurisdiction || "FACILITY"}
                      </span>
                    </td>
                    <td>{doc.sourceClass}</td>
                    <td>{doc.version}</td>
                    <td className="text-xs">{doc.publicationDate || "—"}</td>
                    <td>{doc.approvalStatus}</td>
                    <td>{doc._count?.chunks ?? 0}</td>
                    {isAdmin && (
                      <td className="flex flex-wrap gap-1 py-1">
                        {(doc.approvalStatus === "PENDING_REVIEW" || doc.approvalStatus === "DRAFT" || doc.approvalStatus === "REJECTED") && (
                          <button type="button" className="form-btn form-btn-primary text-xs" onClick={() => void approveKb(doc.id)}>
                            Approve
                          </button>
                        )}
                        {(doc.approvalStatus === "PENDING_REVIEW" || doc.approvalStatus === "DRAFT") && (
                          <button type="button" className="form-btn form-btn-cancel text-xs" onClick={() => void rejectKb(doc.id)}>
                            Reject
                          </button>
                        )}
                        {doc.approvalStatus === "APPROVED" && (
                          <button type="button" className="form-btn form-btn-cancel text-xs" onClick={() => void withdrawKb(doc.id)}>
                            Withdraw
                          </button>
                        )}
                        {doc.approvalStatus !== "ARCHIVED" && (
                          <button type="button" className="form-btn form-btn-cancel text-xs" onClick={() => void archiveKb(doc.id)}>
                            Archive
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isAdmin && (
            <form onSubmit={submitKnowledgeDoc} className="module-form-body">
              <h3>Ingest Hospital Protocol / Guideline (requires approval before RAG use)</h3>
              <div className="module-form-grid">
                <label className="module-form-field">
                  <span>Title</span>
                  <input className="module-form-input" value={kbTitle} onChange={(e) => setKbTitle(e.target.value)} required />
                </label>
                <label className="module-form-field">
                  <span>Source Class</span>
                  <select className="module-form-input" value={kbSourceClass} onChange={(e) => setKbSourceClass(e.target.value)}>
                    <option value="HOSPITAL_PROTOCOL">HOSPITAL_PROTOCOL</option>
                    <option value="OFFICIAL_GUIDELINE">OFFICIAL_GUIDELINE</option>
                    <option value="FACILITY_POLICY">FACILITY_POLICY</option>
                    <option value="PUBLISHED_RESEARCH">PUBLISHED_RESEARCH</option>
                    <option value="REFERENCE">REFERENCE</option>
                  </select>
                </label>
                <label className="module-form-field is-wide">
                  <span>Text Content (max 512 KB, scanned for prompt injection)</span>
                  <textarea className="module-form-input" rows={4} value={kbContent} onChange={(e) => setKbContent(e.target.value)} required />
                </label>
              </div>
              <div className="module-form-footer">
                <button type="submit" className="form-btn form-btn-primary">Submit for Review</button>
              </div>
            </form>
          )}
        </section>
      )}

      {tab === "settings" && settings && (
        <section className="ai-workspace space-y-4">
          <div className="module-form-grid">
            <label className="module-form-field">
              <span>Deployment Edition</span>
              <select className="module-form-input" value={settings.edition} onChange={(e) => void saveSettings({ edition: e.target.value })}>
                <option value="ESSENTIAL">Medilink AI Essential (Small clinics)</option>
                <option value="PROFESSIONAL">Medilink AI Professional (Local GPU hospital)</option>
                <option value="ENTERPRISE">Medilink AI Enterprise (Groups &amp; research)</option>
              </select>
            </label>
            <label className="module-form-field">
              <span>Routing Policy</span>
              <select className="module-form-input" value={settings.routingPolicy} onChange={(e) => void saveSettings({ routingPolicy: e.target.value })}>
                <option value="LOCAL_ONLY">LOCAL_ONLY (Default — no PHI leaves hospital)</option>
                <option value="HYBRID">HYBRID (Local first, consented cloud optional)</option>
                <option value="OFFLINE">OFFLINE (Local quantized only)</option>
                <option value="CLOUD_ONLY">CLOUD_ONLY (Permitted facilities only)</option>
              </select>
            </label>
            <label className="module-form-field">
              <input type="checkbox" checked={Boolean(settings.cloudEnabled)} onChange={(e) => void saveSettings({ cloudEnabled: e.target.checked })} /> Allow Cloud Inference (Policy-Gated)
            </label>
            <label className="module-form-field">
              <input type="checkbox" checked={Boolean(settings.requireConsentCloud)} onChange={(e) => void saveSettings({ requireConsentCloud: e.target.checked })} /> Require Patient AI Consent for Cloud PHI
            </label>
            <label className="module-form-field">
              <input type="checkbox" checked={Boolean(settings.researchEnabled)} onChange={(e) => void saveSettings({ researchEnabled: e.target.checked })} /> Enable Isolated CellGemma Research Module
            </label>
          </div>
        </section>
      )}

      {tab === "research" && (
        <section className="ai-workspace space-y-4">
          <p className="ai-central-notice">
            <FlaskConical size={15} /> Strict isolation: CellGemma (Apache 2.0) is for de-identified perturbation research only and never writes into patient EMR records.
          </p>
          <form onSubmit={createResearchProject} className="module-form-grid">
            <label className="module-form-field">
              <span>Research Project Title</span>
              <input className="module-form-input" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="e.g. Oncology Perturbation Screening" required />
            </label>
            <label className="module-form-field">
              <span>Ethics / IRB Reference</span>
              <input className="module-form-input" value={ethicsRef} onChange={(e) => setEthicsRef(e.target.value)} placeholder="Optional approval reference" />
            </label>
            <button type="submit" className="form-btn form-btn-primary">Create Project</button>
          </form>
          <div>
            <h3>Projects ({projects.length}) · Jobs ({jobs.length})</h3>
            {jobs.map((j) => (
              <div key={j.id} className="p-2 border-b text-xs">
                <strong>{j.modelKey}</strong> · {j.status} · {j.errorMessage || j.reproducibilityHash?.slice(0, 12)}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "audit" && (
        <section className="ai-workspace">
          <h3>AI Audit Trail ({audit?.events?.length || 0} events)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Event</th>
                  <th>Outcome</th>
                  <th>Hash</th>
                </tr>
              </thead>
              <tbody>
                {(audit?.events || []).map((ev) => (
                  <tr key={ev.id}>
                    <td>{new Date(ev.createdAt).toLocaleString()}</td>
                    <td>{ev.eventType}</td>
                    <td>{ev.outcome}</td>
                    <td className="font-mono">{String(ev.eventHash || "").slice(0, 12)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
