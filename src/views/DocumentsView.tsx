import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  BarChart3,
  CheckCircle2,
  Clock3,
  Edit3,
  Eye,
  FileClock,
  FilePlus2,
  FileText,
  GitCompare,
  History,
  Link2,
  LockKeyhole,
  Maximize2,
  Minimize2,
  PenTool,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  UploadCloud,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";

const today = new Date().toISOString().slice(0, 10);
const DOCUMENT_TYPES = [
  "Consent Form",
  "Referral Letter",
  "External Investigation Report",
  "Discharge Summary",
  "Operative Record",
  "Scanned Paper Record",
  "Insurance Pre-auth",
  "Research Protocol",
  "Supplier Contract",
  "Accreditation Certificate",
  "Board Minutes",
  "Policy Document",
  "Staff Contract",
  "Insurance Policy",
];
const ACCESS_LEVELS = ["CLINICAL", "INTERNAL", "FINANCE", "HR", "RESTRICTED", "CONFIDENTIAL"];
const RETENTION_CATEGORIES = ["CLINICAL", "PAEDIATRIC_CLINICAL", "FINANCIAL", "EMPLOYEE", "ADMINISTRATIVE", "RESEARCH"];
const LIFECYCLE_STATUSES = [
  "DRAFT",
  "IN_PROGRESS",
  "SUBMITTED",
  "PENDING_REVIEW",
  "REVIEW",
  "APPROVED",
  "FINALIZED",
  "AMENDED",
  "ACTIVE",
  "ARCHIVED",
  "QUARANTINED",
];

const emptyDocument = {
  documentType: "Consent Form",
  title: "",
  fileName: "",
  filePath: "",
  mimeType: "application/pdf",
  fileSizeBytes: "",
  patientId: "",
  staffId: "",
  supplierId: "",
  encounterId: "",
  author: "",
  department: "",
  accessLevel: "CLINICAL",
  documentDate: today,
  effectiveFrom: today,
  retentionCategory: "CLINICAL",
  patientDateOfBirth: "",
  terminationDate: "",
  tags: "",
  ocrText: "",
  fileContentBase64: "",
  idempotencyKey: "",
};

const pretty = (value: unknown) =>
  String(value || "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const fmtDate = (value: unknown) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "-";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const unwrapItems = (value: any) => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export default function DocumentsView() {
  const [dashboard, setDashboard] = useState<any>({});
  const [documents, setDocuments] = useState<any[]>([]);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [versionAt, setVersionAt] = useState(today);
  const [versionAtResult, setVersionAtResult] = useState<any>(null);

  // Search & Filter State
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [accessFilter, setAccessFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [patientFilter, setPatientFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const { inWorkspace } = useWorkspaceShell();
  const [modal, setModal] = useState<
    | ""
    | "upload"
    | "version"
    | "amend"
    | "preview"
    | "compare"
    | "templates"
    | "report"
    | "purge"
    | "share"
    | "hold"
    | "lifecycle"
  >("");

  useWorkspaceSectionSync({
    moduleId: 57,
    onOverview: () => setModal(""),
    onAction: (action) => {
      if (action === "upload" || action === "templates" || action === "report") {
        setModal(action);
        return;
      }
      const needsDoc = ["version", "amend", "preview", "compare", "purge", "share", "hold", "lifecycle"] as const;
      const matched = needsDoc.find((k) => k === action);
      if (matched) {
        if (!selectedDocument) {
          setNotice("Select a document in the repository table first.");
          return;
        }
        setModal(matched);
      }
    },
  });
  const [documentForm, setDocumentForm] = useState(emptyDocument);
  const [versionForm, setVersionForm] = useState({ ...emptyDocument, changeSummary: "" });
  const [amendForm, setAmendForm] = useState({ reason: "", amendmentType: "ADDENDUM", ocrText: "", fileContentBase64: "", fileName: "", mimeType: "application/pdf", fileSizeBytes: "" });
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const [previewPayload, setPreviewPayload] = useState<any>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string>("");
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [previewVersionSelect, setPreviewVersionSelect] = useState<string>("");
  const blobUrlRef = useRef<string>("");

  const [compareData, setCompareData] = useState<any>(null);
  const [reportData, setReportData] = useState<any>(null);
  const [templateForm, setTemplateForm] = useState({
    name: "",
    category: "Clinical Notes",
    department: "OPD",
    bodyTemplate: "Patient: {{patient.fullName}} ({{patient.patientCode}})\nEncounter Date: {{visitDate}}\nSummary:\n",
  });
  const [genPatientId, setGenPatientId] = useState("");

  const [purgeReason, setPurgeReason] = useState("");
  const [shareForm, setShareForm] = useState({
    recipient: "",
    recipientType: "USER",
    purpose: "Authorised document access",
    expiresAt: "",
    oneTime: false,
  });
  const [holdReason, setHoldReason] = useState("");
  const [lifecycleForm, setLifecycleForm] = useState({ status: "REVIEW", reason: "" });
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [expandedTable, setExpandedTable] = useState<"repository" | "retention" | null>(null);

  const selectedDocument = selected || documents.find((row) => row.id === selectedId) || documents[0] || null;
  const totals = dashboard?.totals || {};
  const stats = [
    { label: "Repository", value: totals.documents || documents.length, icon: FileText },
    { label: "Versions", value: totals.versions || 0, icon: History },
    { label: "Review Queue", value: totals.retentionReview || reviewQueue.length, icon: FileClock },
    { label: "Clinical Records", value: totals.clinical || 0, icon: ShieldCheck },
    { label: "Admin Records", value: totals.administrative || 0, icon: Archive },
    { label: "Purged", value: totals.purged || 0, icon: CheckCircle2 },
  ];

  const setToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? "" : current)), 5200);
  };

  const cleanupBlob = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = "";
    }
    setPreviewBlobUrl("");
  };

  useEffect(() => () => cleanupBlob(), []);

  const load = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.q = search.trim();
      if (typeFilter !== "ALL") params.documentType = typeFilter;
      if (accessFilter !== "ALL") params.accessLevel = accessFilter;
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (patientFilter.trim()) params.patientId = patientFilter.trim();
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;

      const [dashRes, docsRes, reviewRes, tplRes] = await Promise.all([
        api.get("/documents/dashboard").catch(() => ({ data: {} })),
        api.get("/documents/documents", { params }).catch(() => ({ data: { items: [] } })),
        api.get("/documents/retention/review-queue").catch(() => ({ data: { items: [] } })),
        api.get("/documents/templates").catch(() => ({ data: { items: [] } })),
      ]);
      const rows = unwrapItems(docsRes.data);
      setDashboard(dashRes.data || {});
      setDocuments(rows);
      setReviewQueue(unwrapItems(reviewRes.data));
      setTemplates(unwrapItems(tplRes.data));
      setSelectedId((current) => current || rows[0]?.id || "");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Document repository could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);
  useLiveRefresh(load, { intervalMs: 60000 });

  useEffect(() => {
    const loadSelected = async () => {
      if (!selectedId) {
        setSelected(null);
        return;
      }
      try {
        const res = await api.get(`/documents/documents/${selectedId}`);
        setSelected(res.data?.data ?? res.data);
      } catch {
        setSelected(documents.find((row) => row.id === selectedId) || null);
      }
    };
    void loadSelected();
  }, [selectedId, documents]);

  const visibleTypes = useMemo(() => {
    const fromRows = documents.map((row) => String(row.documentType || "")).filter(Boolean);
    return Array.from(new Set([...DOCUMENT_TYPES, ...fromRows]));
  }, [documents]);

  const submitDocument = async (event: FormEvent) => {
    event.preventDefault();
    setSaving("upload");
    setUploadProgress(25);
    try {
      const payload = {
        ...documentForm,
        idempotencyKey:
          documentForm.idempotencyKey ||
          `doc-up-${documentForm.title.trim()}-${documentForm.patientId || "admin"}-${Date.now()}`,
      };
      setUploadProgress(65);
      const res = await api.post("/documents/documents", payload);
      setUploadProgress(100);
      const created = res.data?.data ?? res.data;
      setSelectedId(created?.id || "");
      setDocumentForm(emptyDocument);
      setUploadProgress(0);
      setModal("");
      setToast(
        created?.idempotentReplay
          ? "Duplicate retry detected safely — existing document preserved."
          : "Document validated, stored privately, and indexed with retention metadata.",
      );
      await load();
    } catch (error: any) {
      setUploadProgress(0);
      setToast(error?.response?.data?.message || "Document upload validation failed. You can retry safely.");
    } finally {
      setSaving("");
    }
  };

  const submitVersion = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDocument?.id) return setToast("Select a document first.");
    setSaving("version");
    try {
      const payload = { ...versionForm, title: versionForm.title || selectedDocument.title };
      const res = await api.post(`/documents/documents/${selectedDocument.id}/versions`, payload);
      setSelectedId((res.data?.data ?? res.data)?.id || selectedDocument.id);
      setVersionForm({ ...emptyDocument, changeSummary: "" });
      setModal("");
      setToast("New version uploaded under the same document record.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Version could not be uploaded.");
    } finally {
      setSaving("");
    }
  };

  const submitAmend = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDocument?.id) return;
    if (!amendForm.reason.trim()) return setToast("Amendment reason is required.");
    setSaving("amend");
    try {
      const res = await api.post(`/documents/documents/${selectedDocument.id}/amend`, amendForm);
      setSelectedId((res.data?.data ?? res.data)?.id || selectedDocument.id);
      setAmendForm({
        reason: "",
        amendmentType: "ADDENDUM",
        ocrText: "",
        fileContentBase64: "",
        fileName: "",
        mimeType: "application/pdf",
        fileSizeBytes: "",
      });
      setModal("");
      setToast("Document amended cleanly; original signed versions and signatures remain preserved.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Document amendment failed.");
    } finally {
      setSaving("");
    }
  };

  const signSelectedDocument = async () => {
    if (!selectedDocument?.id) return;
    setSaving("sign");
    try {
      await api.post(`/documents/documents/${selectedDocument.id}/sign`, {
        signatureMethod: "AUTHENTICATED_SESSION",
        attestation: "Clinician electronic document sign-off",
      });
      setToast("Authenticated electronic signature recorded for current document version.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Document signature failed.");
    } finally {
      setSaving("");
    }
  };

  const openAuthorizedPreview = async (docRow: any, versionNum?: string) => {
    setSelectedId(docRow.id);
    setSaving("preview");
    cleanupBlob();
    try {
      const res = await api.get(`/documents/documents/${docRow.id}/content`, {
        params: versionNum ? { version: versionNum } : undefined,
      });
      const data = res.data?.data ?? res.data;
      setPreviewPayload(data);
      setPreviewVersionSelect(String(data?.version || docRow.version || ""));
      setPreviewZoom(1);
      if (data?.contentBase64 && data?.mimeType) {
        const binary = atob(data.contentBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: data.mimeType });
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        setPreviewBlobUrl(url);
      }
      setModal("preview");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Document preview is restricted or unavailable.");
    } finally {
      setSaving("");
    }
  };

  const downloadAuthorizedDocument = async (docRow: any, versionNum?: string) => {
    setSelectedId(docRow.id);
    setSaving(`dl-${docRow.id}`);
    try {
      const params: Record<string, string> = { mode: "DOWNLOAD" };
      if (versionNum) params.version = versionNum;
      const res = await api.get(`/documents/documents/${docRow.id}/content`, { params });
      const data = res.data?.data ?? res.data;
      let blob: Blob;
      if (data?.contentBase64) {
        const binary = atob(data.contentBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        blob = new Blob([bytes], { type: data.mimeType || docRow.mimeType || "application/octet-stream" });
      } else {
        blob = new Blob([String(data?.contentText || data?.ocrText || docRow.title || "")], { type: "text/plain" });
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = data?.fileName || docRow.fileName || `${docRow.title || "document"}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setToast("Authorised download completed and audited.");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Document download was denied.");
    } finally {
      setSaving("");
    }
  };

  const printDocumentReference = async () => {
    if (!selectedDocument?.id) return;
    try {
      const res = await api.post(`/documents/documents/${selectedDocument.id}/print`, { mode: "PRINT" });
      setToast(res.data?.disclaimer || "Print access logged. Printed copy is not an electronically signed original.");
      window.print();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Print permission denied.");
    }
  };

  const openVersionComparison = async () => {
    if (!selectedDocument?.id) return;
    setSaving("compare");
    try {
      const res = await api.get(`/documents/documents/${selectedDocument.id}/compare`);
      setCompareData(res.data?.data ?? res.data);
      setModal("compare");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Need at least one version to compare.");
    } finally {
      setSaving("");
    }
  };

  const loadReportModal = async () => {
    setModal("report");
    try {
      const response = await api.get("/documents/reports");
      setReportData(response.data?.data ?? response.data);
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Repository report could not be loaded.");
    }
  };

  const createDocumentTemplate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving("tpl");
    try {
      await api.post("/documents/templates", templateForm);
      setTemplateForm({
        name: "",
        category: "Clinical Notes",
        department: "OPD",
        bodyTemplate: "Patient: {{patient.fullName}} ({{patient.patientCode}})\nSummary:\n",
      });
      setToast("Clinical document template published.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Failed to save template.");
    } finally {
      setSaving("");
    }
  };

  const generateDraftFromTemplate = async (templateId: string) => {
    setSaving(`gen-${templateId}`);
    try {
      const res = await api.post(`/documents/templates/${templateId}/generate`, {
        patientId: genPatientId || selectedDocument?.patientId || undefined,
        variables: { visitDate: today, patient: { fullName: "Patient Record", patientCode: genPatientId || "N/A" } },
      });
      setSelectedId((res.data?.data ?? res.data)?.id || "");
      setModal("");
      setToast("Draft document generated safely from template.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Template generation failed.");
    } finally {
      setSaving("");
    }
  };

  const requestReview = async (row: any) => {
    setSaving(`review-${row.id}`);
    try {
      await api.delete(`/documents/documents/${row.id}`, {
        data: { reason: "Mandatory retention period has expired; queue for officer review." },
      });
      setToast("Document moved to the authorised retention review queue.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Retention policy blocked deletion.");
    } finally {
      setSaving("");
    }
  };

  const approvePurge = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDocument?.id) return setToast("Select an expired document first.");
    setSaving("purge");
    try {
      await api.post(`/documents/retention/${selectedDocument.id}/approve-purge`, {
        reason: purgeReason,
        approvingOfficer: "Authorised Records Officer",
      });
      setPurgeReason("");
      setSelectedId("");
      setSelected(null);
      setModal("");
      setToast("Document versions permanently purged and audit entry recorded.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Purge approval failed.");
    } finally {
      setSaving("");
    }
  };

  const findVersionAt = async () => {
    if (!selectedDocument?.id) return setToast("Select a document first.");
    setSaving("version-at");
    try {
      const res = await api.get(`/documents/documents/${selectedDocument.id}/version-at`, { params: { date: versionAt } });
      setVersionAtResult(res.data?.data ?? res.data);
      setToast("Version in force retrieved for the selected date.");
    } catch (error: any) {
      setVersionAtResult(null);
      setToast(error?.response?.data?.message || "No version was in force on that date.");
    } finally {
      setSaving("");
    }
  };

  const checkDuplicates = async () => {
    if (!selectedDocument?.id) return;
    try {
      const response = await api.post(`/documents/duplicates/${selectedDocument.id}/check`);
      const result = response.data?.data ?? response.data;
      setToast(
        result?.candidates?.length
          ? `${result.candidates.length} possible duplicate document(s) found.`
          : "No duplicate document candidates found.",
      );
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Duplicate check failed.");
    }
  };

  const submitLifecycle = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDocument?.id) return;
    setSaving("lifecycle");
    try {
      await api.post(`/documents/documents/${selectedDocument.id}/lifecycle`, lifecycleForm);
      setModal("");
      setToast(`Document moved to ${lifecycleForm.status}.`);
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Document lifecycle update failed.");
    } finally {
      setSaving("");
    }
  };

  const submitHold = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDocument?.id) return;
    setSaving("hold");
    try {
      const endpoint = selectedDocument.legalHold ? "legal-hold/release" : "legal-hold";
      await api.post(`/documents/documents/${selectedDocument.id}/${endpoint}`, { reason: holdReason });
      setHoldReason("");
      setModal("");
      setToast(selectedDocument.legalHold ? "Legal hold released." : "Legal hold applied; purge is blocked.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Legal hold action failed.");
    } finally {
      setSaving("");
    }
  };

  const submitShare = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDocument?.id) return;
    setSaving("share");
    try {
      await api.post(`/documents/documents/${selectedDocument.id}/share`, shareForm);
      setShareForm({
        recipient: "",
        recipientType: "USER",
        purpose: "Authorised document access",
        expiresAt: "",
        oneTime: false,
      });
      setModal("");
      setToast("Secure document share created and logged.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Document share could not be created.");
    } finally {
      setSaving("");
    }
  };

  const updateForm = (key: string, value: string) => setDocumentForm((current) => ({ ...current, [key]: value }));
  const updateVersion = (key: string, value: string) => setVersionForm((current) => ({ ...current, [key]: value }));

  const handleFileSelection = (event: ChangeEvent<HTMLInputElement>, mode: "upload" | "version" | "amend") => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const fileContentBase64 = typeof reader.result === "string" ? reader.result : "";
      const details = {
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeBytes: String(file.size),
        fileContentBase64,
      };
      if (mode === "upload") {
        setDocumentForm((current) => ({
          ...current,
          ...details,
          idempotencyKey: `doc-up-${file.name}-${file.size}-${Date.now()}`,
        }));
      } else if (mode === "version") {
        setVersionForm((current) => ({ ...current, ...details }));
      } else {
        setAmendForm((current) => ({ ...current, ...details }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <main className="documents-page">
      <header className="documents-header">
        <div>
          <span>Clinical Documentation & Medical Records Repository</span>
          <h1>Universal Repository, Versioning, Signing & Retention</h1>
          <p>
            Private tenant-isolated file persistence, content signature verification, version comparison, electronic signatures, and authorised document preview.
          </p>
        </div>
        <div className="documents-header-actions">
          {!inWorkspace ? (
            <>
              <button className="documents-btn green" style={{ borderRadius: "0px" }} onClick={() => setModal("upload")}>
                <UploadCloud size={17} /> Upload Document
              </button>
              <button
                className="documents-btn blue"
                style={{ borderRadius: "0px" }}
                onClick={() => setModal("version")}
                disabled={!selectedDocument}
              >
                <History size={17} /> New Version
              </button>
              <button
                className="documents-btn ghost"
                style={{ borderRadius: "0px" }}
                onClick={() => setModal("templates")}
              >
                <FilePlus2 size={17} /> Templates ({templates.length})
              </button>
            </>
          ) : null}
          <button className="documents-btn ghost" style={{ borderRadius: "0px" }} onClick={() => void load()} disabled={loading}>
            <RefreshCw size={17} /> Refresh
          </button>
        </div>
      </header>

      {notice ? (
        <div
          className={`documents-toast ${/blocked|failed|could not|No version|denied/i.test(notice) ? "warning" : "success"}`}
          style={{ borderRadius: "0px" }}
          role="status"
        >
          <span className="documents-toast-icon">
            {/blocked|failed|could not|No version|denied/i.test(notice) ? <ShieldCheck size={17} /> : <CheckCircle2 size={17} />}
          </span>
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss notification">
            <X size={15} />
          </button>
        </div>
      ) : null}

      <section className="documents-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.label} style={{ borderRadius: "0px" }}>
              <Icon size={18} />
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </article>
          );
        })}
      </section>

      <ChartRow>
        <DonutChartCard
          title="Document Lifecycle Status"
          subtitle="Distribution across draft, signed, archived & held records"
          centerLabel="Docs"
          data={Object.entries(
            documents.reduce<Record<string, number>>((acc, d: any) => {
              const st = String(d.legalHold ? "LEGAL_HOLD" : d.lifecycleStatus || d.status || "ACTIVE").toUpperCase();
              acc[st] = (acc[st] || 0) + 1;
              return acc;
            }, {}),
          ).map(([label, value]) => ({
            label: label.replace(/_/g, " "),
            value,
            color:
              label === "SIGNED" || label === "FINAL" || label === "ACTIVE"
                ? "#16a34a"
                : label === "LEGAL_HOLD" || label === "PURGED"
                  ? "#dc2626"
                  : label === "ARCHIVED"
                    ? "#64748b"
                    : "#2563eb",
          }))}
          emptyText="No documents stored in the repository yet."
        />
        <BarChartCard
          title="Documents by Type"
          subtitle="Repository volume grouped by clinical record type"
          data={Object.entries(
            documents.reduce<Record<string, number>>((acc, d: any) => {
              const t = String(d.documentType || d.category || "Clinical Note");
              acc[t] = (acc[t] || 0) + 1;
              return acc;
            }, {}),
          )
            .sort((a, b) => b[1] - a[1])
            .map(([label, value], idx) => ({
              label,
              value,
              color: ["#059669", "#2563eb", "#7c3aed", "#0d9488", "#f59e0b", "#ea580c"][idx % 6],
            }))}
          emptyText="No document types recorded yet."
        />
      </ChartRow>

      <section className="documents-toolbar" style={{ flexWrap: "wrap", gap: "8px", borderRadius: "0px" }}>
        <label style={{ minWidth: "220px" }}>
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, doc ID, patient, encounter, OCR text..."
          />
        </label>
        <input
          value={patientFilter}
          onChange={(e) => setPatientFilter(e.target.value)}
          placeholder="Filter Patient ID"
          style={{ padding: "8px", border: "1px solid #cbd5e1", borderRadius: "0px", fontSize: "13px", width: "140px" }}
        />
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} style={{ borderRadius: "0px" }}>
          <option value="ALL">All document types</option>
          {visibleTypes.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        <select value={accessFilter} onChange={(e) => setAccessFilter(e.target.value)} style={{ borderRadius: "0px" }}>
          <option value="ALL">All clearances</option>
          {ACCESS_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>{lvl}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ borderRadius: "0px" }}>
          <option value="ALL">All statuses</option>
          {LIFECYCLE_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="From date" style={{ padding: "6px", border: "1px solid #cbd5e1", borderRadius: "0px" }} />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="To date" style={{ padding: "6px", border: "1px solid #cbd5e1", borderRadius: "0px" }} />
        <button onClick={() => void load()} style={{ borderRadius: "0px" }}><Search size={16} /> Search</button>
        <button className="documents-toolbar-report" style={{ borderRadius: "0px" }} onClick={() => void loadReportModal()}>
          <BarChart3 size={16} /> Compliance Report
        </button>
      </section>

      {expandedTable ? (
        <button
          type="button"
          className="documents-table-backdrop"
          aria-label="Close expanded table"
          onClick={() => setExpandedTable(null)}
        />
      ) : null}

      <section className="documents-grid">
        <div
          className={`documents-panel documents-table-panel${expandedTable === "repository" ? " documents-table-expanded" : ""}`}
          style={{ borderRadius: "0px" }}
        >
          <div className="documents-title">
            <FileText size={18} />
            <div>
              <h2>Indexed Repository</h2>
              <p>{documents.length} authorised documents in view.</p>
            </div>
            <button
              className="documents-expand-btn"
              type="button"
              onClick={() => setExpandedTable((current) => (current === "repository" ? null : "repository"))}
            >
              {expandedTable === "repository" ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>
          <div className="documents-table-wrap">
            <table className="documents-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Owner / Encounter</th>
                  <th>Classification & Author</th>
                  <th>Ver / Status</th>
                  <th>Retention</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {documents.length ? (
                  documents.map((row) => (
                    <tr
                      className={selectedDocument?.id === row.id ? "selected" : ""}
                      key={row.id}
                      onClick={() => setSelectedId(row.id)}
                    >
                      <td>
                        <strong>{row.title}</strong>
                        <span>{row.fileName || row.documentType}</span>
                      </td>
                      <td>
                        <div>{row.patientId || row.staffId || row.supplierId || "Administrative"}</div>
                        {row.encounterId ? <small style={{ color: "#64748b" }}>Enc: {row.encounterId.slice(0, 12)}</small> : null}
                      </td>
                      <td>
                        <div>{row.department || row.author || "-"}</div>
                        <small>{row.accessLevel}</small>
                      </td>
                      <td>
                        <div>v{row.version || row.metadata?.versionNumber || 1}</div>
                        <small>{row.lifecycleStatus || "ACTIVE"}</small>
                      </td>
                      <td>
                        <em className={row.retentionExpired ? "danger" : "safe"}>
                          {row.retentionExpired ? "Review due" : fmtDate(row.retentionUntil)}
                        </em>
                      </td>
                      <td>
                        <div className="documents-row-actions">
                          <button
                            style={{ borderRadius: "0px" }}
                            onClick={(event) => {
                              event.stopPropagation();
                              void openAuthorizedPreview(row);
                            }}
                          >
                            <Eye size={14} /> Preview
                          </button>
                          <button
                            style={{ borderRadius: "0px" }}
                            onClick={(event) => {
                              event.stopPropagation();
                              void downloadAuthorizedDocument(row);
                            }}
                          >
                            <Archive size={14} /> Download
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>{loading ? "Loading documents..." : "No documents found."}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="documents-panel documents-detail" style={{ borderRadius: "0px" }}>
          <div className="documents-title">
            <ShieldCheck size={18} />
            <div>
              <h2>Selected Record</h2>
              <p>{selectedDocument ? selectedDocument.title : "No document selected."}</p>
            </div>
          </div>
          {selectedDocument ? (
            <>
              <dl>
                <div><dt>Type</dt><dd>{selectedDocument.documentType}</dd></div>
                <div><dt>Access & Status</dt><dd>{selectedDocument.accessLevel} · {selectedDocument.lifecycleStatus || "ACTIVE"}</dd></div>
                <div><dt>Department</dt><dd>{selectedDocument.department || "-"}</dd></div>
                <div><dt>Author</dt><dd>{selectedDocument.author || "-"}</dd></div>
                <div><dt>Stored File</dt><dd>{selectedDocument.hasStoredContent ? "Private Encrypted/SHA-256 Verified" : "Metadata Index"}</dd></div>
                <div><dt>Retention</dt><dd>{pretty(selectedDocument.retentionCategory)} until {fmtDate(selectedDocument.retentionUntil)}</dd></div>
              </dl>
              <div className="documents-detail-actions">
                <button style={{ borderRadius: "0px" }} onClick={() => void openAuthorizedPreview(selectedDocument)}><Eye size={15} /> Preview</button>
                <button style={{ borderRadius: "0px" }} onClick={() => void downloadAuthorizedDocument(selectedDocument)}><Archive size={15} /> Download</button>
                <button style={{ borderRadius: "0px" }} onClick={() => void printDocumentReference()}><Printer size={15} /> Print</button>
                <button style={{ borderRadius: "0px", background: "#059669", color: "#fff" }} onClick={() => void signSelectedDocument()} disabled={saving === "sign"}><PenTool size={15} /> Sign</button>
                <button style={{ borderRadius: "0px", background: "#d97706", color: "#fff" }} onClick={() => setModal("amend")}><Edit3 size={15} /> Amend</button>
                <button style={{ borderRadius: "0px" }} onClick={() => void openVersionComparison()}><GitCompare size={15} /> Compare</button>
                <button style={{ borderRadius: "0px" }} onClick={() => setModal("share")}><Send size={15} /> Share</button>
                <button style={{ borderRadius: "0px" }} onClick={() => setModal("lifecycle")}><CheckCircle2 size={15} /> Lifecycle</button>
                <button style={{ borderRadius: "0px" }} onClick={() => setModal("hold")}><LockKeyhole size={15} /> {selectedDocument.legalHold ? "Release hold" : "Legal hold"}</button>
                <button
                  style={{ borderRadius: "0px" }}
                  onClick={() =>
                    void api
                      .post(`/documents/documents/${selectedDocument.id}/verify-integrity`, {})
                      .then((res) =>
                        setToast(res.data?.verified ? "SHA-256 storage integrity verified." : "Integrity mismatch or no hash stored."),
                      )
                      .catch((error) => setToast(error?.response?.data?.message || "Integrity check failed."))
                  }
                >
                  <ShieldCheck size={15} /> Verify SHA-256
                </button>
                <button style={{ borderRadius: "0px" }} onClick={() => void checkDuplicates()}><History size={15} /> Duplicates</button>
              </div>

              {(selectedDocument.signatures || []).length > 0 ? (
                <div style={{ margin: "10px 0", padding: "8px", background: "#f0fdf4", border: "1px solid #86efac", fontSize: "12px" }}>
                  <strong>Electronic Signatures ({selectedDocument.signatures.length})</strong>
                  {selectedDocument.signatures.map((sig: any) => (
                    <div key={sig.signatureId}>
                      v{sig.version} · {sig.signatoryName} ({sig.signatoryRole}) · {fmtDate(sig.signedAt)}
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="documents-version-tool">
                <label>Policy version in force<input type="date" value={versionAt} onChange={(event) => setVersionAt(event.target.value)} /></label>
                <button style={{ borderRadius: "0px" }} onClick={findVersionAt} disabled={saving === "version-at"}><Clock3 size={16} /> Check Date</button>
                {versionAtResult ? <small>Version {versionAtResult.version} was active: {versionAtResult.title}</small> : null}
              </div>

              <div className="documents-versions">
                {(selectedDocument.versions || []).length ? (
                  selectedDocument.versions.map((version: any) => (
                    <article key={version.id} style={{ borderRadius: "0px" }}>
                      <span>
                        <strong>Version {version.version}</strong>
                        <em>{fmtDate(version.uploadedAt)}</em>
                      </span>
                      <small>{version.metadata?.amendmentReason || version.metadata?.changeSummary || version.fileName}</small>
                      <button
                        type="button"
                        onClick={() => void openAuthorizedPreview(selectedDocument, String(version.version))}
                        style={{ marginTop: "4px", fontSize: "11px", padding: "2px 8px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
                      >
                        Open v{version.version}
                      </button>
                    </article>
                  ))
                ) : (
                  <div className="documents-empty">No version history loaded.</div>
                )}
              </div>
            </>
          ) : (
            <div className="documents-empty">Select a document to review metadata, signatures, and versions.</div>
          )}
        </aside>
      </section>

      <section
        className={`documents-panel documents-table-panel${expandedTable === "retention" ? " documents-table-expanded" : ""}`}
        style={{ borderRadius: "0px" }}
      >
        <div className="documents-title">
          <FileClock size={18} />
          <div>
            <h2>Retention Review Queue</h2>
            <p>Expired records require authorised officer approval before permanent purge.</p>
          </div>
          <button
            className="documents-expand-btn"
            type="button"
            onClick={() => setExpandedTable((current) => (current === "retention" ? null : "retention"))}
          >
            {expandedTable === "retention" ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
        <div className="documents-review-list">
          {reviewQueue.length ? (
            reviewQueue.map((row) => (
              <article key={row.id} style={{ borderRadius: "0px" }}>
                <span><strong>{row.title}</strong><em>{row.retentionState || "Review Due"}</em></span>
                <small>{row.retentionPolicy} | protected until {fmtDate(row.retentionUntil)}</small>
                <div>
                  <button style={{ borderRadius: "0px" }} onClick={() => setSelectedId(row.id)}>Inspect</button>
                  <button style={{ borderRadius: "0px" }} onClick={() => void requestReview(row)} disabled={saving === `review-${row.id}`}>Queue Review</button>
                  <button className="danger" style={{ borderRadius: "0px" }} onClick={() => { setSelectedId(row.id); setModal("purge"); }}>Approve Purge</button>
                </div>
              </article>
            ))
          ) : (
            <div className="documents-empty">No records are due for retention review.</div>
          )}
        </div>
      </section>

      {/* AUTHORISED DOCUMENT PREVIEW MODAL (PDF / Image / Text + Zoom + Print + Version Switch) */}
      <StagedFormModal
        open={modal === "preview" && Boolean(previewPayload)}
        onClose={() => { cleanupBlob(); setModal(""); }}
        moduleTitle="Document Viewer"
        moduleSubtitle="Authorised preview, zoom & print"
        stages={[{ key: "preview", title: "Preview", subtitle: previewPayload ? `Version ${previewPayload.version}` : "Authorised copy" }]}
        activeStage="preview"
        heading={previewPayload ? `${previewPayload.title} (${previewPayload.fileName})` : "Document Preview"}
        description={previewPayload ? `Authorised Document Viewer · v${previewPayload.version}` : ""}
        banner={{
          label: "DOCUMENT VIEWER",
          title: previewPayload?.title || "Document",
          line: previewPayload ? `Zoom: ${Math.round(previewZoom * 100)}%` : "Protected file",
          chip: previewPayload?.version ? `V${previewPayload.version}` : "LOCKED",
          chipTone: "ok",
        }}
        cancelLabel="Close"
        hidePrevNext
        footerExtra={
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" className="prf-btn" onClick={() => setPreviewZoom((z) => Math.max(0.5, z - 0.2))} title="Zoom Out"><ZoomOut size={14} /></button>
            <span style={{ fontSize: "12px", fontWeight: 600 }}>{Math.round(previewZoom * 100)}%</span>
            <button type="button" className="prf-btn" onClick={() => setPreviewZoom((z) => Math.min(2.0, z + 0.2))} title="Zoom In"><ZoomIn size={14} /></button>
            <button type="button" className="prf-btn" onClick={() => void printDocumentReference()} title="Print Reference"><Printer size={14} style={{ marginRight: 4 }} /> Print</button>
            <button type="button" className="prf-btn pri" onClick={() => void downloadAuthorizedDocument(selectedDocument, previewVersionSelect)} title="Download"><Archive size={14} style={{ marginRight: 4 }} /> Download</button>
          </div>
        }
      >
        {previewPayload ? (
          <div style={{ display: "grid", gap: "12px" }}>
            <div style={{ padding: "10px 12px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "7px", fontSize: "12px", color: "#92400e", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <span>{previewPayload.printedCopyDisclaimer}</span>
              {(selectedDocument?.versions || []).length > 1 ? (
                <select
                  value={previewVersionSelect}
                  onChange={(e) => void openAuthorizedPreview(selectedDocument, e.target.value)}
                  style={{ padding: "4px 8px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
                >
                  {(selectedDocument.versions || []).map((v: any) => (
                    <option key={v.id} value={v.version}>Version {v.version}</option>
                  ))}
                </select>
              ) : null}
            </div>
            <div style={{ padding: "12px", maxHeight: "62vh", overflow: "auto", background: "#f1f5f9", borderRadius: "7px", textAlign: "center" }}>
              {previewBlobUrl && previewPayload.mimeType === "application/pdf" ? (
                <iframe
                  title={previewPayload.title}
                  src={previewBlobUrl}
                  style={{ width: `${Math.round(100 * previewZoom)}%`, height: "500px", border: "1px solid #cbd5e1", background: "#fff" }}
                />
              ) : previewBlobUrl && String(previewPayload.mimeType || "").startsWith("image/") ? (
                <img
                  src={previewBlobUrl}
                  alt={previewPayload.title}
                  style={{ maxWidth: "100%", transform: `scale(${previewZoom})`, transformOrigin: "top center", border: "1px solid #cbd5e1" }}
                />
              ) : previewPayload.contentText || previewPayload.ocrText ? (
                <pre style={{ textAlign: "left", padding: "16px", background: "#fff", border: "1px solid #cbd5e1", whiteSpace: "pre-wrap", fontSize: `${Math.round(13 * previewZoom)}px` }}>
                  {previewPayload.contentText || previewPayload.ocrText}
                </pre>
              ) : (
                <div style={{ padding: "32px", background: "#fff", border: "1px solid #cbd5e1" }}>
                  <p>Binary file ({previewPayload.mimeType}) stored securely ({previewPayload.fileSizeBytes || 0} bytes).</p>
                  <button type="button" className="prf-btn pri" onClick={() => void downloadAuthorizedDocument(selectedDocument, previewVersionSelect)}>
                    Download File
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </StagedFormModal>

      {/* UPLOAD / NEW VERSION MODAL */}
      <StagedFormModal
        open={modal === "upload" || modal === "version"}
        onClose={() => setModal("")}
        moduleTitle={modal === "upload" ? "Upload & Index Document" : "Upload New Version"}
        moduleSubtitle={modal === "upload" ? "Universal Repository" : "Version Control"}
        stages={[
          { key: "upload", title: "Upload & Index", subtitle: "Register new record" },
          { key: "version", title: "New Version", subtitle: "Update existing record" },
        ]}
        activeStage={modal === "version" ? "version" : "upload"}
        onStageChange={(stage) => {
          if (stage === "upload" || (stage === "version" && selectedDocument)) setModal(stage);
        }}
        banner={selectedDocument && modal === "version" ? { label: "DOCUMENT", title: selectedDocument.title || "Selected document", line: selectedDocument.fileName || selectedDocument.documentType, chip: `v${selectedDocument.version || 1}`, chipTone: "mid" } : undefined}
        heading={modal === "upload" ? "Upload & Index Document" : "Upload New Version"}
        description="Provide document metadata, source file, access classification, and retention category."
        onSubmit={modal === "upload" ? submitDocument : submitVersion}
        submitLabel={saving === modal ? "Uploading..." : modal === "upload" ? "Upload & Index" : "Save Version"}
        saving={saving === modal}
        hidePrevNext
      >
        <div className="documents-modal-form" style={{ padding: 0 }}>
          <label><span>Document Type</span><select value={modal === "upload" ? documentForm.documentType : versionForm.documentType} onChange={(event) => modal === "upload" ? updateForm("documentType", event.target.value) : updateVersion("documentType", event.target.value)}>{DOCUMENT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
          <label><span>Title</span><input value={modal === "upload" ? documentForm.title : versionForm.title} onChange={(event) => modal === "upload" ? updateForm("title", event.target.value) : updateVersion("title", event.target.value)} placeholder="Document title" required={modal === "upload"} /></label>
          <label><span>File Name</span><input value={modal === "upload" ? documentForm.fileName : versionForm.fileName} onChange={(event) => modal === "upload" ? updateForm("fileName", event.target.value) : updateVersion("fileName", event.target.value)} placeholder="document.pdf" /></label>
          <label><span>Select Document File</span><input type="file" accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,.txt,.csv,.docx,.xlsx,.dcm" onChange={(event) => handleFileSelection(event, modal === "version" ? "version" : "upload")} /></label>
          <label><span>Patient ID</span><input value={modal === "upload" ? documentForm.patientId : versionForm.patientId} onChange={(event) => modal === "upload" ? updateForm("patientId", event.target.value) : updateVersion("patientId", event.target.value)} /></label>
          <label><span>Encounter ID (Visit)</span><input value={modal === "upload" ? documentForm.encounterId : versionForm.encounterId} onChange={(event) => modal === "upload" ? updateForm("encounterId", event.target.value) : updateVersion("encounterId", event.target.value)} /></label>
          <label><span>Department</span><input value={modal === "upload" ? documentForm.department : versionForm.department} onChange={(event) => modal === "upload" ? updateForm("department", event.target.value) : updateVersion("department", event.target.value)} /></label>
          <label><span>Author</span><input value={modal === "upload" ? documentForm.author : versionForm.author} onChange={(event) => modal === "upload" ? updateForm("author", event.target.value) : updateVersion("author", event.target.value)} /></label>
          <label><span>Access Level</span><select value={modal === "upload" ? documentForm.accessLevel : versionForm.accessLevel} onChange={(event) => modal === "upload" ? updateForm("accessLevel", event.target.value) : updateVersion("accessLevel", event.target.value)}>{ACCESS_LEVELS.map((level) => <option key={level}>{level}</option>)}</select></label>
          <label><span>Retention Category</span><select value={modal === "upload" ? documentForm.retentionCategory : versionForm.retentionCategory} onChange={(event) => modal === "upload" ? updateForm("retentionCategory", event.target.value) : updateVersion("retentionCategory", event.target.value)}>{RETENTION_CATEGORIES.map((category) => <option key={category} value={category}>{pretty(category)}</option>)}</select></label>
          {modal === "version" ? <label className="wide"><span>Change Summary</span><textarea value={versionForm.changeSummary} onChange={(event) => updateVersion("changeSummary", event.target.value)} placeholder="What changed in this version?" /></label> : null}
          <label className="wide"><span>OCR / Search Text</span><textarea value={modal === "upload" ? documentForm.ocrText : versionForm.ocrText} onChange={(event) => modal === "upload" ? updateForm("ocrText", event.target.value) : updateVersion("ocrText", event.target.value)} placeholder="Extracted text for repository search" /></label>
          {uploadProgress > 0 ? <div className="wide" style={{ fontSize: "12px", fontWeight: 600 }}>Upload Progress: {uploadProgress}%</div> : null}
        </div>
      </StagedFormModal>

      {/* AMEND DOCUMENT MODAL */}
      <StagedFormModal
        open={modal === "amend"}
        onClose={() => setModal("")}
        moduleTitle="Amend Document"
        moduleSubtitle="Clinical Governance"
        stages={[{ key: "amend", title: "Amendment", subtitle: "Addendum or correction" }]}
        activeStage="amend"
        banner={selectedDocument ? { label: "DOCUMENT", title: selectedDocument.title || "Selected document", chip: `v${selectedDocument.version || 1}`, chipTone: "mid" } : undefined}
        heading="Amend Document (New Version)"
        description="Record a mandatory amendment reason to create an auditable new version."
        onSubmit={submitAmend}
        submitLabel="Record Amendment"
        saving={saving === "amend"}
        hidePrevNext
      >
        <div className="documents-modal-form single" style={{ padding: 0 }}>
          <label><span>Amendment Type</span><select value={amendForm.amendmentType} onChange={(e) => setAmendForm({ ...amendForm, amendmentType: e.target.value })}><option value="ADDENDUM">Addendum</option><option value="CORRECTION">Error Correction</option><option value="CLARIFICATION">Clinical Clarification</option></select></label>
          <label className="wide"><span>Mandatory Amendment Reason</span><textarea value={amendForm.reason} onChange={(e) => setAmendForm({ ...amendForm, reason: e.target.value })} required placeholder="Reason why prior signed/active version requires amendment" /></label>
          <label><span>Optional Updated File</span><input type="file" onChange={(e) => handleFileSelection(e, "amend")} /></label>
          <label className="wide"><span>Updated Text / Addendum Content</span><textarea value={amendForm.ocrText} onChange={(e) => setAmendForm({ ...amendForm, ocrText: e.target.value })} /></label>
        </div>
      </StagedFormModal>

      {/* VERSION COMPARISON MODAL */}
      <StagedFormModal
        open={modal === "compare" && Boolean(compareData)}
        onClose={() => setModal("")}
        moduleTitle="Version Comparison"
        moduleSubtitle="Version History Diff"
        stages={[{ key: "compare", title: "Diff View", subtitle: "Side-by-side comparison" }]}
        activeStage="compare"
        heading={compareData?.leftVersion?.title || "Version History Diff"}
        description="Inspect metadata, SHA-256 checksums, and extracted text across versions."
        hideFooter
        hidePrevNext
        maxWidthClass="max-w-4xl"
      >
        {compareData ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "12px" }}>
            {[compareData.leftVersion, compareData.rightVersion].map((ver: any, idx: number) => (
              <div key={idx} style={{ padding: "12px", border: "1px solid var(--border-color, #cbd5e1)", borderRadius: "10px", background: "var(--surface-muted, #f8fafc)" }}>
                <strong>Version {ver?.version}</strong> · {fmtDate(ver?.uploadedAt)}
                <div>Author: {ver?.author || "-"}</div>
                <div>File: {ver?.fileName || "-"}</div>
                <div>SHA-256: <small>{ver?.checksum?.slice(0, 16) || "none"}...</small></div>
                <pre style={{ marginTop: "8px", whiteSpace: "pre-wrap", background: "var(--surface-card, #fff)", padding: "8px", border: "1px solid var(--border-color, #e2e8f0)", borderRadius: "6px" }}>{ver?.ocrText || "(no text content)"}</pre>
              </div>
            ))}
            <div style={{ gridColumn: "1 / -1", fontSize: "12px" }}>
              <strong>Changed Fields:</strong> {compareData.changedFields?.length ? compareData.changedFields.join(", ") : "Identical metadata & checksum"}
            </div>
          </div>
        ) : null}
      </StagedFormModal>

      {/* DOCUMENT TEMPLATES MODAL */}
      <StagedFormModal
        open={modal === "templates"}
        onClose={() => setModal("")}
        moduleTitle="Document Templates"
        moduleSubtitle="Declarative Templates"
        stages={[{ key: "templates", title: "Templates", subtitle: "Publish & generate drafts" }]}
        activeStage="templates"
        heading="Clinical Document Templates"
        description="Publish reusable templates or generate a draft document for a patient."
        onSubmit={createDocumentTemplate}
        submitLabel="Publish Template"
        saving={saving === "tpl"}
        hidePrevNext
        maxWidthClass="max-w-4xl"
      >
        <div className="documents-modal-form" style={{ padding: 0 }}>
          <label><span>Template Name</span><input value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} required placeholder="e.g. Standard Discharge Summary" /></label>
          <label><span>Category</span><select value={templateForm.category} onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}>{DOCUMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label><span>Department</span><input value={templateForm.department} onChange={(e) => setTemplateForm({ ...templateForm, department: e.target.value })} /></label>
          <label className="wide"><span>Declarative Content Placeholders</span><textarea value={templateForm.bodyTemplate} onChange={(e) => setTemplateForm({ ...templateForm, bodyTemplate: e.target.value })} /></label>
        </div>
        <div style={{ marginTop: "16px", borderTop: "1px solid var(--border-color, #e2e8f0)", paddingTop: "12px" }}>
          <div style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <strong style={{ fontSize: "12px" }}>Existing Templates ({templates.length})</strong>
            <input value={genPatientId} onChange={(e) => setGenPatientId(e.target.value)} placeholder="Target Patient ID for generation" style={{ padding: "5px 8px", border: "1px solid var(--border-color, #cbd5e1)", borderRadius: "6px", fontSize: "12px" }} />
          </div>
          {templates.map((tpl) => (
            <div key={tpl.templateId} style={{ padding: "8px 10px", border: "1px solid var(--border-color, #cbd5e1)", borderRadius: "8px", marginBottom: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
              <div>
                <strong>{tpl.name} (v{tpl.version})</strong> · {tpl.category} · [{tpl.status}]
              </div>
              {tpl.status !== "RETIRED" ? (
                <button type="button" onClick={() => void generateDraftFromTemplate(tpl.templateId)} style={{ padding: "4px 10px", background: "#059669", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" }}>
                  Generate Draft
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </StagedFormModal>

      {/* COMPLIANCE & OPERATIONAL REPORT MODAL */}
      <StagedFormModal
        open={modal === "report"}
        onClose={() => setModal("")}
        moduleTitle="Repository Report"
        moduleSubtitle="Audit & Governance"
        stages={[{ key: "report", title: "Compliance Summary", subtitle: "Volume & integrity" }]}
        activeStage="report"
        heading="Medical Records Repository Report"
        description="Operational volume, metadata completeness, legal holds, and purge statistics."
        hideFooter
        hidePrevNext
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "13px" }}>
          <div style={{ padding: "12px", border: "1px solid var(--border-color, #cbd5e1)", borderRadius: "10px", display: "grid", gap: "6px" }}>
            <strong>Volume & Integrity</strong>
            <div>Total Documents: {reportData?.totals?.documents ?? 0}</div>
            <div>Storage Bytes: {reportData?.totals?.storageBytes ?? 0}</div>
            <div>Audit Events: {reportData?.totals?.auditEvents ?? 0}</div>
            <div>Missing Metadata: {reportData?.quality?.missingMetadata ?? 0}</div>
          </div>
          <div style={{ padding: "12px", border: "1px solid var(--border-color, #cbd5e1)", borderRadius: "10px", display: "grid", gap: "6px" }}>
            <strong>Compliance & Governance</strong>
            <div>Signed Documents: {reportData?.compliance?.signedDocuments ?? 0}</div>
            <div>Active Legal Holds: {reportData?.compliance?.legalHolds ?? 0}</div>
            <div>Retention Reviews Due: {reportData?.compliance?.retentionReviews ?? 0}</div>
            <div>Purged Records: {reportData?.compliance?.purgeEvents ?? 0}</div>
          </div>
        </div>
      </StagedFormModal>

      {/* LIFECYCLE STATUS MODAL */}
      <StagedFormModal
        open={modal === "lifecycle"}
        onClose={() => setModal("")}
        moduleTitle="Update Status"
        moduleSubtitle="Controlled Lifecycle"
        stages={[
          { key: "lifecycle", title: "Lifecycle Status", subtitle: "Transition state" },
          { key: "hold", title: "Legal Hold", subtitle: "Retention protection", disabled: !selectedDocument },
          { key: "share", title: "Share", subtitle: "Secure distribution", disabled: !selectedDocument },
          { key: "purge", title: "Purge Approval", subtitle: "Permanent disposal", disabled: !selectedDocument },
        ]}
        activeStage="lifecycle"
        onStageChange={(stage) => {
          if (stage === "lifecycle" || stage === "hold" || stage === "share" || stage === "purge") setModal(stage);
        }}
        banner={selectedDocument ? { label: "DOCUMENT", title: selectedDocument.title || "Selected document", chip: pretty(selectedDocument.status || selectedDocument.lifecycleStatus || "ACTIVE"), chipTone: "mid" } : undefined}
        heading="Update Document Status"
        description="Transition this document through its governed lifecycle with an audit reason."
        onSubmit={submitLifecycle}
        submitLabel="Save Status"
        saving={saving === "lifecycle"}
        hidePrevNext
      >
        <div className="documents-modal-form single" style={{ padding: 0 }}>
          <label><span>New status</span><select value={lifecycleForm.status} onChange={(event) => setLifecycleForm((current) => ({ ...current, status: event.target.value }))}>{LIFECYCLE_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
          <label className="wide"><span>Reason / approval note</span><textarea value={lifecycleForm.reason} onChange={(event) => setLifecycleForm((current) => ({ ...current, reason: event.target.value }))} placeholder="Record why this status changed." required /></label>
        </div>
      </StagedFormModal>

      {/* LEGAL HOLD MODAL */}
      <StagedFormModal
        open={modal === "hold"}
        onClose={() => setModal("")}
        moduleTitle={selectedDocument?.legalHold ? "Release Legal Hold" : "Apply Legal Hold"}
        moduleSubtitle="Retention Protection"
        stages={[
          { key: "lifecycle", title: "Lifecycle Status", subtitle: "Transition state", disabled: !selectedDocument },
          { key: "hold", title: "Legal Hold", subtitle: "Retention protection" },
          { key: "share", title: "Share", subtitle: "Secure distribution", disabled: !selectedDocument },
          { key: "purge", title: "Purge Approval", subtitle: "Permanent disposal", disabled: !selectedDocument },
        ]}
        activeStage="hold"
        onStageChange={(stage) => {
          if (stage === "lifecycle" || stage === "hold" || stage === "share" || stage === "purge") setModal(stage);
        }}
        banner={selectedDocument ? { label: "DOCUMENT", title: selectedDocument.title || "Selected document", chip: selectedDocument.legalHold ? "HOLD ACTIVE" : "NO HOLD", chipTone: selectedDocument.legalHold ? "bad" : "ok" } : undefined}
        heading={selectedDocument?.legalHold ? "Release Legal Hold" : "Apply Legal Hold"}
        description={selectedDocument?.legalHold ? "Releasing the hold allows normal retention review rules to apply." : "Documents under legal hold cannot be purged, even after retention expires."}
        onSubmit={submitHold}
        submitLabel={selectedDocument?.legalHold ? "Release Hold" : "Apply Hold"}
        saving={saving === "hold"}
        hidePrevNext
      >
        <div className="documents-modal-form single" style={{ padding: 0 }}>
          <label className="wide"><span>Reason</span><textarea value={holdReason} onChange={(event) => setHoldReason(event.target.value)} placeholder="Legal or investigation reference" required /></label>
        </div>
      </StagedFormModal>

      {/* SHARE DOCUMENT MODAL */}
      <StagedFormModal
        open={modal === "share"}
        onClose={() => setModal("")}
        moduleTitle="Share Document"
        moduleSubtitle="Secure Distribution"
        stages={[
          { key: "lifecycle", title: "Lifecycle Status", subtitle: "Transition state", disabled: !selectedDocument },
          { key: "hold", title: "Legal Hold", subtitle: "Retention protection", disabled: !selectedDocument },
          { key: "share", title: "Share", subtitle: "Secure distribution" },
          { key: "purge", title: "Purge Approval", subtitle: "Permanent disposal", disabled: !selectedDocument },
        ]}
        activeStage="share"
        onStageChange={(stage) => {
          if (stage === "lifecycle" || stage === "hold" || stage === "share" || stage === "purge") setModal(stage);
        }}
        banner={selectedDocument ? { label: "DOCUMENT", title: selectedDocument.title || "Selected document", chip: pretty(selectedDocument.accessLevel || "CLINICAL"), chipTone: "mid" } : undefined}
        heading="Share Document"
        description="Issue a time-bound or one-time secure distribution link with purpose logging."
        onSubmit={submitShare}
        submitLabel="Create Secure Share"
        saving={saving === "share"}
        hidePrevNext
      >
        <div className="documents-modal-form single" style={{ padding: 0 }}>
          <label><span>Recipient</span><input value={shareForm.recipient} onChange={(event) => setShareForm((current) => ({ ...current, recipient: event.target.value }))} placeholder="User, department, facility, or email" required /></label>
          <label><span>Recipient type</span><select value={shareForm.recipientType} onChange={(event) => setShareForm((current) => ({ ...current, recipientType: event.target.value }))}>{["USER", "DEPARTMENT", "FACILITY", "PATIENT_PORTAL", "EXTERNAL_RECIPIENT"].map((type) => <option key={type}>{type}</option>)}</select></label>
          <label><span>Expiry</span><input type="datetime-local" value={shareForm.expiresAt} onChange={(event) => setShareForm((current) => ({ ...current, expiresAt: event.target.value }))} /></label>
          <label className="wide"><span>Purpose</span><textarea value={shareForm.purpose} onChange={(event) => setShareForm((current) => ({ ...current, purpose: event.target.value }))} required /></label>
          <label className="checkbox-line"><input type="checkbox" checked={shareForm.oneTime} onChange={(event) => setShareForm((current) => ({ ...current, oneTime: event.target.checked }))} /> One-time access</label>
        </div>
      </StagedFormModal>

      {/* PURGE APPROVAL MODAL */}
      <StagedFormModal
        open={modal === "purge"}
        onClose={() => setModal("")}
        moduleTitle="Approve Permanent Purge"
        moduleSubtitle="Retention Approval"
        stages={[
          { key: "lifecycle", title: "Lifecycle Status", subtitle: "Transition state", disabled: !selectedDocument },
          { key: "hold", title: "Legal Hold", subtitle: "Retention protection", disabled: !selectedDocument },
          { key: "share", title: "Share", subtitle: "Secure distribution", disabled: !selectedDocument },
          { key: "purge", title: "Purge Approval", subtitle: "Permanent disposal" },
        ]}
        activeStage="purge"
        onStageChange={(stage) => {
          if (stage === "lifecycle" || stage === "hold" || stage === "share" || stage === "purge") setModal(stage);
        }}
        banner={selectedDocument ? { label: "DOCUMENT", title: selectedDocument.title || "Selected document", chip: "IRREVERSIBLE", chipTone: "bad" } : undefined}
        heading="Approve Permanent Purge"
        description={`${selectedDocument?.title || "Selected document"} will be permanently purged only if every version is outside mandatory retention.`}
        onSubmit={approvePurge}
        submitLabel="Approve Purge"
        saving={saving === "purge"}
        hidePrevNext
      >
        <div className="documents-modal-form single" style={{ padding: 0 }}>
          <label className="wide"><span>Reason</span><textarea value={purgeReason} onChange={(event) => setPurgeReason(event.target.value)} placeholder="Officer approval reason" required /></label>
        </div>
      </StagedFormModal>
    </main>
  );
}
