import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GitMerge,
  HeartPulse,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { FormDialog } from "../workspace/FormDialog";
import { StatusBadge, WorkspaceErrorBanner, WorkspaceStatCard } from "../workspace/WorkspaceUi";
import { api } from "../../lib/api";
import { apiFetch } from "../../lib/apiClient";

export type PatientWorkspaceActionKey =
  | "monitor"
  | "merge"
  | "documents"
  | "vulnerability"
  | "audit"
  | "status"
  | "insurance"
  | "portal"
  | "photo";

export type PatientSummaryLike = {
  id: string;
  regNo?: string;
  name: string;
  gender?: string;
  phone?: string;
  nationalId?: string;
  dateOfBirth?: string;
  email?: string;
  address?: string;
  bloodGroup?: string;
  insuranceProvider?: string;
  insuranceNumber?: string;
  photoUrl?: string;
  vulnerabilityFlags?: string[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
};

type Props = {
  action: PatientWorkspaceActionKey | null;
  onClose: () => void;
  patients: PatientSummaryLike[];
  monitoredQueue: Array<{ patient: PatientSummaryLike; queueModule: string; queuedAt?: string; priority?: string }>;
  vulnerabilityOptions: string[];
  primaryId: string;
  onPrimaryIdChange: (id: string) => void;
  secondaryId: string;
  onSecondaryIdChange: (id: string) => void;
  selectedFlags: string[];
  onFlagsChange: (flags: string[]) => void;
  photoUrl: string;
  onPhotoUrlChange: (url: string) => void;
  statusMessage: string;
  onSubmitLegacyAction: () => Promise<void>;
  onPatientsChanged: () => Promise<void>;
  onNavigate?: (path: string) => void;
};

const ACTION_META: Record<
  PatientWorkspaceActionKey,
  { kicker: string; title: string; subtitle: string; size: "md" | "lg" | "xl" }
> = {
  monitor: {
    kicker: "Patient Flow",
    title: "Monitor Patient Queue",
    subtitle: "Inspect queued patients by department, status, priority, and timestamp.",
    size: "lg",
  },
  merge: {
    kicker: "Identity Governance",
    title: "Patient Record Merge",
    subtitle: "Compare primary and duplicate records field by field before merging with audit preservation.",
    size: "xl",
  },
  documents: {
    kicker: "Document Management",
    title: "Patient Documents",
    subtitle: "View, upload, filter, download, and manage patient identity and clinical records.",
    size: "lg",
  },
  vulnerability: {
    kicker: "Patient Safety",
    title: "Vulnerability & Care Flags",
    subtitle: "Manage special handling alerts with reason, effective date, and review tracking.",
    size: "lg",
  },
  audit: {
    kicker: "Identity Assurance",
    title: "Identity Audit History",
    subtitle: "Review identity verification records, field changes, and audit trail events.",
    size: "lg",
  },
  status: {
    kicker: "Patient Lifecycle",
    title: "Patient Lifecycle Status",
    subtitle: "Update patient registry status (Active, Inactive, Deceased, Archived) with audit reason.",
    size: "md",
  },
  insurance: {
    kicker: "Coverage Check",
    title: "Insurance Eligibility Verification",
    subtitle: "Verify active payer coverage and policy details for the selected patient.",
    size: "md",
  },
  portal: {
    kicker: "Patient Access",
    title: "Patient Portal Access",
    subtitle: "Prepare patient portal credentials and access link.",
    size: "md",
  },
  photo: {
    kicker: "Identity Media",
    title: "Patient Photo Reference",
    subtitle: "Attach or update a verified patient photo reference on the MRN.",
    size: "md",
  },
};

function fmtDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fmtShortDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString();
}

export function PatientWorkspacePopups({
  action,
  onClose,
  patients,
  monitoredQueue,
  vulnerabilityOptions,
  primaryId,
  onPrimaryIdChange,
  secondaryId,
  onSecondaryIdChange,
  selectedFlags,
  onFlagsChange,
  photoUrl,
  onPhotoUrlChange,
  statusMessage,
  onSubmitLegacyAction,
  onPatientsChanged,
  onNavigate,
}: Props) {
  const [search, setSearch] = useState("");
  const [queueDeptFilter, setQueueDeptFilter] = useState("ALL");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const [localSuccess, setLocalSuccess] = useState("");

  // Merge state
  const [mergeReason, setMergeReason] = useState("");
  const [mergeConfirmed, setMergeConfirmed] = useState(false);

  // Documents state
  const [docs, setDocs] = useState<any[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docSearch, setDocSearch] = useState("");
  const [docCategory, setDocCategory] = useState("ALL");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docForm, setDocForm] = useState({
    title: "",
    category: "IDENTITY",
    fileUrl: "",
    notes: "",
  });

  // Vulnerability state
  const [vulnCategory, setVulnCategory] = useState("General Care Alert");
  const [vulnReason, setVulnReason] = useState("");
  const [vulnEffectiveDate, setVulnEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [vulnReviewDate, setVulnReviewDate] = useState("");

  // Identity audit state
  const [auditRows, setAuditRows] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [verifyNote, setVerifyNote] = useState("");

  // Lifecycle status state
  const [lifecycleStatus, setLifecycleStatus] = useState("ACTIVE");
  const [lifecycleReason, setLifecycleReason] = useState("");

  useEffect(() => {
    setLocalError("");
    setLocalSuccess("");
    setMergeConfirmed(false);
    setMergeReason("");
  }, [action, primaryId]);

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients.slice(0, 150);
    return patients
      .filter((p) => {
        const hay = `${p.name} ${p.regNo || ""} ${p.id} ${p.phone || ""} ${p.nationalId || ""}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 150);
  }, [patients, search]);

  const primaryPatient = useMemo(
    () => patients.find((p) => p.id === primaryId) || null,
    [patients, primaryId],
  );
  const secondaryPatient = useMemo(
    () => patients.find((p) => p.id === secondaryId) || null,
    [patients, secondaryId],
  );

  // Sync existing vulnerability flags when primary patient changes
  useEffect(() => {
    if (action === "vulnerability" && primaryPatient) {
      const existing = Array.isArray(primaryPatient.vulnerabilityFlags)
        ? primaryPatient.vulnerabilityFlags
        : [];
      onFlagsChange(existing);
    }
  }, [action, primaryPatient?.id]);

  const loadPatientDocs = async (patientId: string) => {
    const [enterpriseRes, patientRes] = await Promise.allSettled([
      api.get("/documents/documents", { params: { patientId, limit: 100 } }),
      api.get(`/patients/${encodeURIComponent(patientId)}/documents`),
    ]);
    const pickRows = (res: any) =>
      Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.items)
          ? res.data.items
          : Array.isArray(res?.data?.data)
            ? res.data.data
            : [];
    const eRows = enterpriseRes.status === "fulfilled" ? pickRows(enterpriseRes.value) : [];
    const pRows = patientRes.status === "fulfilled" ? pickRows(patientRes.value) : [];
    const seen = new Set<string>();
    const merged: any[] = [];
    for (const row of [...eRows, ...pRows]) {
      const key = String(row?.id || `${row?.title || ""}-${row?.createdAt || row?.uploadedAt || ""}`);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(row);
      }
    }
    return merged;
  };

  // Load patient documents
  useEffect(() => {
    if (action !== "documents" || !primaryId) {
      setDocs([]);
      return;
    }
    let cancelled = false;
    setDocsLoading(true);
    setLocalError("");
    loadPatientDocs(primaryId)
      .then((rows) => {
        if (!cancelled) setDocs(rows);
      })
      .catch((err) => {
        if (cancelled) return;
        setDocs([]);
        const status = err?.response?.status;
        if (status && status !== 404) {
          setLocalError(err?.response?.data?.message || "Unable to load patient documents.");
        }
      })
      .finally(() => {
        if (!cancelled) setDocsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [action, primaryId]);

  const loadPatientAudit = async (patientId: string) => {
    const res = await api.get(`/patients/${encodeURIComponent(patientId)}/audit`);
    return Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.items)
        ? res.data.items
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];
  };

  // Load identity audit history
  useEffect(() => {
    if (action !== "audit" || !primaryId) {
      setAuditRows([]);
      return;
    }
    let cancelled = false;
    setAuditLoading(true);
    setLocalError("");
    loadPatientAudit(primaryId)
      .then((rows) => {
        if (!cancelled) setAuditRows(rows);
      })
      .catch((err) => {
        if (cancelled) return;
        setAuditRows([]);
        const status = err?.response?.status;
        if (status && status !== 404) {
          setLocalError(err?.response?.data?.message || "Unable to load identity audit trail.");
        }
      })
      .finally(() => {
        if (!cancelled) setAuditLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [action, primaryId]);

  const queueDepartments = useMemo(() => {
    const set = new Set<string>();
    monitoredQueue.forEach((row) => set.add(String(row.queueModule || "GENERAL").toUpperCase()));
    return Array.from(set).sort();
  }, [monitoredQueue]);

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monitoredQueue.filter((item) => {
      if (queueDeptFilter !== "ALL" && String(item.queueModule || "").toUpperCase() !== queueDeptFilter) {
        return false;
      }
      if (!q) return true;
      const hay = `${item.patient.name} ${item.patient.regNo || ""} ${item.patient.phone || ""} ${item.queueModule}`.toLowerCase();
      return hay.includes(q);
    });
  }, [monitoredQueue, search, queueDeptFilter]);

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return docs.filter((d) => {
      const cat = String(d.category || d.documentType || "OTHER").toUpperCase();
      if (docCategory !== "ALL" && cat !== docCategory) return false;
      if (!q) return true;
      return `${d.title || d.name || ""} ${d.category || ""} ${d.uploadedByName || d.author || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [docs, docSearch, docCategory]);

  if (!action) return null;
  const meta = ACTION_META[action] || {
    kicker: "Patient Registry",
    title: "Patient Workspace Tool",
    subtitle: "Manage patient registry workflow.",
    size: "md" as const,
  };

  const handleMergeSubmit = async () => {
    setLocalError("");
    setLocalSuccess("");
    if (!primaryPatient || !secondaryPatient || primaryPatient.id === secondaryPatient.id) {
      setLocalError("Select two distinct patient records before merging.");
      return;
    }
    if (!mergeReason.trim()) {
      setLocalError("Provide an explicit merge justification for the audit trail.");
      return;
    }
    if (!mergeConfirmed) {
      setLocalError("Confirm that you have verified both identities match the same person.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/patients/merge", {
        primaryPatientId: primaryPatient.id,
        secondaryPatientId: secondaryPatient.id,
        reason: mergeReason.trim(),
      });
      setLocalSuccess(`Merged ${secondaryPatient.regNo || secondaryPatient.name} into ${primaryPatient.regNo || primaryPatient.name}. Audit trail preserved.`);
      setMergeConfirmed(false);
      await onPatientsChanged();
    } catch (err: any) {
      setLocalError(
        err?.response?.data?.message ||
          "Patient merge could not be completed. Confirm merge permissions and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDoc = async () => {
    setLocalError("");
    setLocalSuccess("");
    if (!primaryPatient) {
      setLocalError("Select a patient before adding a document.");
      return;
    }
    const resolvedTitle = docForm.title.trim() || selectedFile?.name || "";
    if (!resolvedTitle) {
      setLocalError("Document title or file selection is required.");
      return;
    }
    setBusy(true);
    try {
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("patientId", primaryPatient.id);
        formData.append("title", resolvedTitle);
        formData.append("category", docForm.category);
        formData.append("documentType", docForm.category);
        if (docForm.notes.trim()) formData.append("notes", docForm.notes.trim());
        await api.post("/documents/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setLocalSuccess(`Binary file "${selectedFile.name}" uploaded and persisted for ${primaryPatient.name}.`);
      } else {
        if (!docForm.fileUrl.trim()) {
          setLocalError("Select a file to upload or provide an external storage URL.");
          setBusy(false);
          return;
        }
        await api.post(`/patients/${encodeURIComponent(primaryPatient.id)}/documents`, {
          title: resolvedTitle,
          category: docForm.category,
          documentType: docForm.category,
          fileUrl: docForm.fileUrl.trim(),
          notes: docForm.notes.trim() || undefined,
        });
        setLocalSuccess(`Document reference "${resolvedTitle}" saved (metadata only; no binary file uploaded).`);
      }
      setSelectedFile(null);
      setDocForm({ title: "", category: "IDENTITY", fileUrl: "", notes: "" });
      setDocs(await loadPatientDocs(primaryPatient.id));
    } catch (err: any) {
      setLocalError(err?.response?.data?.message || "Failed to persist document.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadDoc = async (doc: any) => {
    setLocalError("");
    try {
      if (doc.id) {
        const res = await apiFetch(`/documents/documents/${encodeURIComponent(doc.id)}/download`);
        if (!res.ok) {
          throw new Error(`Download failed (HTTP ${res.status})`);
        }
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = doc.fileName || doc.title || "document";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        return;
      }
      if (doc.fileUrl) {
        window.open(doc.fileUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err: any) {
      if (doc.fileUrl) {
        window.open(doc.fileUrl, "_blank", "noopener,noreferrer");
      } else {
        setLocalError(err?.response?.data?.message || "Unable to download document.");
      }
    }
  };

  const handleArchiveDoc = async (docId: string) => {
    setLocalError("");
    setBusy(true);
    try {
      await api.delete(`/documents/documents/${encodeURIComponent(docId)}`);
      setDocs((prev) => prev.filter((d) => d.id !== docId));
      setLocalSuccess("Document submitted for retention review / archiving.");
    } catch (err: any) {
      setLocalError(err?.response?.data?.message || "Unable to archive document (check permissions).");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveVulnerability = async () => {
    setLocalError("");
    setLocalSuccess("");
    if (!primaryPatient) {
      setLocalError("Select a patient first.");
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/tenant/patients/${encodeURIComponent(primaryPatient.id)}`, {
        vulnerabilityFlags: selectedFlags,
        vulnerabilityNotes: vulnReason.trim() || undefined,
      }).catch(() =>
        api.patch(`/patients/${encodeURIComponent(primaryPatient.id)}`, {
          vulnerabilityFlags: selectedFlags,
        }),
      );
      setLocalSuccess(
        `Saved ${selectedFlags.length} vulnerability flag(s) for ${primaryPatient.name} (Category: ${vulnCategory}, Effective: ${vulnEffectiveDate}${vulnReviewDate ? `, Review: ${vulnReviewDate}` : ""}).`,
      );
      await onPatientsChanged();
    } catch (err: any) {
      setLocalError(err?.response?.data?.message || "Failed to save vulnerability flags.");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateLifecycleStatus = async () => {
    setLocalError("");
    setLocalSuccess("");
    if (!primaryPatient) {
      setLocalError("Select a patient first.");
      return;
    }
    setBusy(true);
    try {
      await api.post(`/patients/${encodeURIComponent(primaryPatient.id)}/status`, {
        status: lifecycleStatus,
        reason: lifecycleReason.trim() || undefined,
      });
      setLocalSuccess(`Updated lifecycle status for ${primaryPatient.name} to ${lifecycleStatus}.`);
      setLifecycleReason("");
      await onPatientsChanged();
    } catch (err: any) {
      setLocalError(err?.response?.data?.message || "Unable to update patient lifecycle status.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecordIdentityVerification = async () => {
    setLocalError("");
    setLocalSuccess("");
    if (!primaryPatient) {
      setLocalError("Select a patient to verify.");
      return;
    }
    if (!verifyNote.trim()) {
      setLocalError("Provide verification evidence or discrepancy note before recording.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/module-actions", {
        module: "patients",
        action: "Patient Identity Verification",
        data: {
          patientId: primaryPatient.id,
          patientName: primaryPatient.name,
          mrn: primaryPatient.regNo || primaryPatient.id,
          note: verifyNote.trim(),
          verifiedAt: new Date().toISOString(),
        },
        context: { title: "Patient Registry" },
      });
      setLocalSuccess(`Identity verification recorded in audit trail for ${primaryPatient.name}.`);
      setVerifyNote("");
      setAuditRows(await loadPatientAudit(primaryPatient.id));
    } catch (err: any) {
      setLocalError(err?.response?.data?.message || "Unable to record identity verification.");
    } finally {
      setBusy(false);
    }
  };

  const compareFields: Array<{ label: string; key: string; a: string; b: string }> =
    primaryPatient && secondaryPatient
      ? [
          { label: "Full Name", key: "name", a: primaryPatient.name || "—", b: secondaryPatient.name || "—" },
          { label: "MRN / Reg No", key: "regNo", a: primaryPatient.regNo || primaryPatient.id, b: secondaryPatient.regNo || secondaryPatient.id },
          { label: "National ID", key: "nationalId", a: primaryPatient.nationalId || "—", b: secondaryPatient.nationalId || "—" },
          { label: "Date of Birth", key: "dob", a: fmtShortDate(primaryPatient.dateOfBirth), b: fmtShortDate(secondaryPatient.dateOfBirth) },
          { label: "Gender", key: "gender", a: primaryPatient.gender || "—", b: secondaryPatient.gender || "—" },
          { label: "Phone", key: "phone", a: primaryPatient.phone || "—", b: secondaryPatient.phone || "—" },
          { label: "Email", key: "email", a: primaryPatient.email || "—", b: secondaryPatient.email || "—" },
          { label: "Blood Group", key: "bloodGroup", a: primaryPatient.bloodGroup || "—", b: secondaryPatient.bloodGroup || "—" },
          { label: "Insurance", key: "insurance", a: primaryPatient.insuranceProvider || primaryPatient.insuranceNumber || "—", b: secondaryPatient.insuranceProvider || secondaryPatient.insuranceNumber || "—" },
        ]
      : [];

  const matchingCount = compareFields.filter((f) => f.a !== "—" && f.a.toLowerCase() === f.b.toLowerCase()).length;
  const conflictCount = compareFields.filter((f) => f.a !== "—" && f.b !== "—" && f.a.toLowerCase() !== f.b.toLowerCase()).length;

  const iconForAction = () => {
    switch (action) {
      case "monitor": return <Users size={18} />;
      case "merge": return <GitMerge size={18} />;
      case "documents": return <FileText size={18} />;
      case "vulnerability": return <HeartPulse size={18} />;
      case "audit": return <ShieldCheck size={18} />;
      default: return <ClipboardCheck size={18} />;
    }
  };

  return (
    <FormDialog
      open={Boolean(action)}
      onClose={onClose}
      kicker={meta.kicker}
      title={meta.title}
      subtitle={meta.subtitle}
      icon={iconForAction()}
      size={meta.size}
      error={localError || undefined}
      cancelLabel="Close"
      hideFooter={action === "monitor"}
      submitLabel={
        action === "merge"
          ? "Execute Patient Merge"
          : action === "documents"
            ? "Add Document"
            : action === "vulnerability"
              ? "Save Vulnerability Flags"
              : action === "audit"
                ? "Record Verification"
                : action === "status"
                  ? "Update Lifecycle Status"
                  : action === "insurance"
                  ? "Verify Eligibility"
                  : action === "portal"
                    ? "Create Portal Access"
                    : "Save Patient Photo"
      }
      saving={busy}
      onSubmit={
        action === "monitor"
          ? undefined
          : action === "merge"
            ? () => void handleMergeSubmit()
            : action === "documents"
              ? () => void handleUploadDoc()
              : action === "vulnerability"
                ? () => void handleSaveVulnerability()
                : action === "audit"
                  ? () => void handleRecordIdentityVerification()
                  : action === "status"
                    ? () => void handleUpdateLifecycleStatus()
                    : () => {
                      setBusy(true);
                      void onSubmitLegacyAction().finally(() => setBusy(false));
                    }
      }
    >
      {localSuccess || statusMessage ? (
        <div
          className="ml-error-banner"
          style={{
            background: "var(--ml-success-soft)",
            borderColor: "var(--ml-success-border)",
            color: "var(--ml-success-text)",
            marginBottom: "14px",
          }}
          role="status"
        >
          <div className="ml-error-banner-copy">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{localSuccess || statusMessage}</span>
          </div>
        </div>
      ) : null}

      {action === "monitor" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px" }}>
            <WorkspaceStatCard label="Total Queued" value={monitoredQueue.length} tone="brand" icon={<Users size={14} />} />
            <WorkspaceStatCard label="Departments" value={queueDepartments.length} tone="info" icon={<Clock size={14} />} />
            <WorkspaceStatCard
              label="Filtered Matches"
              value={filteredQueue.length}
              tone={filteredQueue.length > 0 ? "success" : "neutral"}
              icon={<CheckCircle2 size={14} />}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 220px", gap: "10px" }}>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--ml-text-muted)" }} />
              <input
                className="ml-form-input"
                style={{ paddingLeft: 32, width: "100%" }}
                placeholder="Search queued patient by name, MRN, phone, or department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="ml-form-input"
              value={queueDeptFilter}
              onChange={(e) => setQueueDeptFilter(e.target.value)}
            >
              <option value="ALL">All Departments</option>
              {queueDepartments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="patient-workspace-empty" style={{ padding: "28px 18px", textAlign: "center" }}>
              No queued patients match the current filter. Queue a patient from Registration or check department queues.
            </div>
          ) : (
            <div style={{ border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", overflow: "auto" }}>
              <table className="pv-table" style={{ width: "100%", margin: 0 }}>
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>MRN</th>
                    <th>Destination</th>
                    <th>Priority</th>
                    <th>Timestamp</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQueue.map((row) => (
                    <tr key={`mon-${row.patient.id}-${row.queueModule}`}>
                      <td>
                        <strong>{row.patient.name}</strong>
                        <div className="pv-muted" style={{ fontSize: "0.72rem" }}>{row.patient.phone || "No phone"}</div>
                      </td>
                      <td className="pv-code">{row.patient.regNo || row.patient.id.slice(0, 8)}</td>
                      <td><StatusBadge label={String(row.queueModule || "GENERAL")} tone="info" /></td>
                      <td><StatusBadge label={String(row.priority || "ROUTINE")} tone={String(row.priority || "").toUpperCase() === "STAT" ? "danger" : "neutral"} /></td>
                      <td style={{ fontSize: "0.76rem", color: "var(--ml-text-muted)" }}>{fmtDate(row.queuedAt)}</td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="ml-btn ml-btn-sm ml-btn-secondary"
                          onClick={() => {
                            onClose();
                            onNavigate?.("/queue");
                          }}
                        >
                          <span>Open Queue</span>
                          <ArrowRight size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="ml-form-stack" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="ml-form-section">
            <div className="ml-form-section-head">
              <h4>Select Patient Record</h4>
              <p>Search by name, MRN, phone number, or national ID.</p>
            </div>
            <div className={action === "merge" ? "ml-form-grid-3" : "ml-form-grid-2"}>
              <label className="ml-form-field">
                <span>Search patients</span>
                <input
                  className="ml-form-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Type name, MRN, ID, or phone..."
                />
              </label>
              <label className="ml-form-field">
                <span>{action === "merge" ? "Primary (Surviving) Patient" : "Patient"} <em className="ml-form-required">*</em></span>
                <select className="ml-form-input" value={primaryId} onChange={(e) => onPrimaryIdChange(e.target.value)}>
                  <option value="">Select patient...</option>
                  {filteredPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.regNo || p.id.slice(0, 8)}
                    </option>
                  ))}
                </select>
              </label>
              {action === "merge" ? (
                <label className="ml-form-field">
                  <span>Duplicate (Retiring) Patient <em className="ml-form-required">*</em></span>
                  <select className="ml-form-input" value={secondaryId} onChange={(e) => onSecondaryIdChange(e.target.value)}>
                    <option value="">Select duplicate...</option>
                    {filteredPatients
                      .filter((p) => p.id !== primaryId)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.regNo || p.id.slice(0, 8)}
                        </option>
                      ))}
                  </select>
                </label>
              ) : null}
            </div>
          </div>

          {action === "merge" && primaryPatient && secondaryPatient ? (
            <div className="ml-form-section">
              <div className="ml-form-section-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div>
                  <h4>Identity Comparison Matrix</h4>
                  <p>Verify every demographic identifier before retiring the duplicate record.</p>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <StatusBadge label={`${matchingCount} matching`} tone="success" />
                  <StatusBadge label={`${conflictCount} differences`} tone={conflictCount > 0 ? "warning" : "neutral"} />
                </div>
              </div>
              <div style={{ border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", overflow: "auto", marginBottom: 12 }}>
                <table className="pv-table" style={{ width: "100%", margin: 0 }}>
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Primary ({primaryPatient.regNo || primaryPatient.id.slice(0, 8)})</th>
                      <th>Duplicate ({secondaryPatient.regNo || secondaryPatient.id.slice(0, 8)})</th>
                      <th>Comparison</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compareFields.map((f) => {
                      const same = f.a !== "—" && f.a.toLowerCase() === f.b.toLowerCase();
                      const diff = f.a !== "—" && f.b !== "—" && !same;
                      return (
                        <tr key={f.key} style={diff ? { background: "var(--ml-warning-soft)" } : undefined}>
                          <td><strong>{f.label}</strong></td>
                          <td>{f.a}</td>
                          <td>{f.b}</td>
                          <td>
                            <StatusBadge
                              label={same ? "Match" : diff ? "Different" : "Partial"}
                              tone={same ? "success" : diff ? "warning" : "neutral"}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="ml-form-grid-2">
                <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
                  <span>Merge Justification (Audit Trail) <em className="ml-form-required">*</em></span>
                  <textarea
                    className="ml-form-input"
                    rows={2}
                    value={mergeReason}
                    onChange={(e) => setMergeReason(e.target.value)}
                    placeholder="Document evidence confirming both MRNs belong to the same patient..."
                  />
                </label>
              </div>
              <label className="ml-form-check-row" style={{ marginTop: 8 }}>
                <input
                  type="checkbox"
                  checked={mergeConfirmed}
                  onChange={(e) => setMergeConfirmed(e.target.checked)}
                />
                <span>
                  I confirm both records represent the same individual. Historical clinical and billing records will be preserved on the primary MRN.
                </span>
              </label>
            </div>
          ) : null}

          {action === "documents" && primaryPatient ? (
            <>
              <div className="ml-form-section">
                <div className="ml-form-section-head">
                  <h4>Attach New Document</h4>
                  <p>Stored via the authoritative Medilink Document Management service.</p>
                </div>
                <div className="ml-form-grid-2">
                  <label className="ml-form-field">
                    <span>Document Title <em className="ml-form-required">*</em></span>
                    <input
                      className="ml-form-input"
                      value={docForm.title}
                      onChange={(e) => setDocForm((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g. National ID Scan, Consent Form"
                    />
                  </label>
                  <label className="ml-form-field">
                    <span>Category</span>
                    <select
                      className="ml-form-input"
                      value={docForm.category}
                      onChange={(e) => setDocForm((prev) => ({ ...prev, category: e.target.value }))}
                    >
                      <option value="IDENTITY">Identity Document</option>
                      <option value="INSURANCE">Insurance Card / Policy</option>
                      <option value="CONSENT">Signed Consent</option>
                      <option value="CLINICAL">Clinical Attachment</option>
                      <option value="REFERRAL">Referral Letter</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </label>
                  <label className="ml-form-field">
                    <span>Binary File (PDF / Image / Doc)</span>
                    <input
                      type="file"
                      className="ml-form-input"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setSelectedFile(file);
                        if (file && !docForm.title.trim()) {
                          setDocForm((prev) => ({ ...prev, title: file.name }));
                        }
                      }}
                    />
                  </label>
                  <label className="ml-form-field">
                    <span>External File URL (only if no file attached)</span>
                    <input
                      className="ml-form-input"
                      value={docForm.fileUrl}
                      onChange={(e) => setDocForm((prev) => ({ ...prev, fileUrl: e.target.value }))}
                      placeholder="https://... (optional if binary file selected)"
                    />
                  </label>
                  <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
                    <span>Notes</span>
                    <input
                      className="ml-form-input"
                      value={docForm.notes}
                      onChange={(e) => setDocForm((prev) => ({ ...prev, notes: e.target.value }))}
                      placeholder="Optional context or expiry note"
                    />
                  </label>
                </div>
              </div>

              <div className="ml-form-section">
                <div className="ml-form-section-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <h4>Stored Documents ({filteredDocs.length})</h4>
                    <p>Filter by category or title.</p>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      className="ml-form-input"
                      style={{ minWidth: 160 }}
                      placeholder="Search docs..."
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                    />
                    <select
                      className="ml-form-input"
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                    >
                      <option value="ALL">All Categories</option>
                      <option value="IDENTITY">Identity</option>
                      <option value="INSURANCE">Insurance</option>
                      <option value="CONSENT">Consent</option>
                      <option value="CLINICAL">Clinical</option>
                      <option value="REFERRAL">Referral</option>
                    </select>
                  </div>
                </div>
                {docsLoading ? (
                  <div className="pv-empty">Loading documents...</div>
                ) : filteredDocs.length === 0 ? (
                  <div className="patient-workspace-empty" style={{ padding: "18px", textAlign: "center" }}>
                    No documents found for {primaryPatient.name}.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {filteredDocs.map((doc) => (
                      <div
                        key={doc.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          padding: "10px 12px",
                          border: "1px solid var(--ml-border)",
                          borderRadius: "var(--ml-radius-md)",
                          background: "var(--ml-surface-2)",
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>{doc.title || doc.name || "Document"}</div>
                          <div style={{ fontSize: "0.73rem", color: "var(--ml-text-muted)" }}>
                            {doc.category || doc.documentType || "OTHER"} · {fmtDate(doc.createdAt || doc.uploadedAt)}
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          {doc.id || doc.fileUrl ? (
                            <button
                              type="button"
                              className="ml-btn ml-btn-sm ml-btn-secondary"
                              onClick={() => void handleDownloadDoc(doc)}
                            >
                              <Download size={13} /> Download
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="ml-btn ml-btn-sm ml-btn-danger"
                            onClick={() => void handleArchiveDoc(doc.id)}
                            disabled={busy}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}

          {action === "vulnerability" ? (
            <div className="ml-form-section">
              <div className="ml-form-section-head">
                <h4>Special Handling & Vulnerability Flags</h4>
                <p>Select applicable flags and document reason and review schedule for authorised staff.</p>
              </div>
              <div className="ml-form-grid-3" style={{ marginBottom: 12 }}>
                <label className="ml-form-field">
                  <span>Category</span>
                  <select className="ml-form-input" value={vulnCategory} onChange={(e) => setVulnCategory(e.target.value)}>
                    <option value="General Care Alert">General Care Alert</option>
                    <option value="Safeguarding">Safeguarding</option>
                    <option value="Accessibility">Accessibility & Communication</option>
                    <option value="Clinical Safety">Clinical Safety</option>
                  </select>
                </label>
                <label className="ml-form-field">
                  <span>Effective Date</span>
                  <input
                    type="date"
                    className="ml-form-input"
                    value={vulnEffectiveDate}
                    onChange={(e) => setVulnEffectiveDate(e.target.value)}
                  />
                </label>
                <label className="ml-form-field">
                  <span>Review Date</span>
                  <input
                    type="date"
                    className="ml-form-input"
                    value={vulnReviewDate}
                    onChange={(e) => setVulnReviewDate(e.target.value)}
                  />
                </label>
              </div>
              <div className="patient-flag-grid" style={{ marginBottom: 12 }}>
                {vulnerabilityOptions.map((flag) => {
                  const checked = selectedFlags.includes(flag);
                  return (
                    <label key={flag} className="ml-form-check-row" style={{ padding: "8px 10px", border: `1px solid ${checked ? "var(--ml-warning-border)" : "var(--ml-border)"}`, borderRadius: "var(--ml-radius-md)", background: checked ? "var(--ml-warning-soft)" : "var(--ml-surface-2)" }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          onFlagsChange(
                            e.target.checked
                              ? [...selectedFlags, flag]
                              : selectedFlags.filter((item) => item !== flag),
                          )
                        }
                      />
                      <span>{flag}</span>
                    </label>
                  );
                })}
              </div>
              <label className="ml-form-field">
                <span>Reason / Supporting Notes</span>
                <textarea
                  className="ml-form-input"
                  rows={2}
                  value={vulnReason}
                  onChange={(e) => setVulnReason(e.target.value)}
                  placeholder="Provide concise clinical or safeguarding context for authorized care teams..."
                />
              </label>
            </div>
          ) : null}

          {action === "audit" && primaryPatient ? (
            <>
              <div className="ml-form-section">
                <div className="ml-form-section-head">
                  <h4>Current Identity Snapshot</h4>
                  <p>Read-only baseline of verified identity fields on file.</p>
                </div>
                <div className="ml-form-grid-3">
                  <div><span className="ml-form-hint">Full Name</span><div style={{ fontWeight: 700 }}>{primaryPatient.name}</div></div>
                  <div><span className="ml-form-hint">MRN</span><div style={{ fontWeight: 700 }}>{primaryPatient.regNo || primaryPatient.id}</div></div>
                  <div><span className="ml-form-hint">National ID</span><div style={{ fontWeight: 700 }}>{primaryPatient.nationalId || "Not captured"}</div></div>
                  <div><span className="ml-form-hint">Date of Birth</span><div style={{ fontWeight: 700 }}>{fmtShortDate(primaryPatient.dateOfBirth)}</div></div>
                  <div><span className="ml-form-hint">Phone</span><div style={{ fontWeight: 700 }}>{primaryPatient.phone || "Not captured"}</div></div>
                  <div><span className="ml-form-hint">Registered</span><div style={{ fontWeight: 700 }}>{fmtDate(primaryPatient.createdAt)}</div></div>
                </div>
              </div>

              <div className="ml-form-section">
                <div className="ml-form-section-head">
                  <h4>Record Identity Verification</h4>
                  <p>Appends an immutable verification entry without overwriting historical records.</p>
                </div>
                <label className="ml-form-field">
                  <span>Verification Note / Evidence</span>
                  <input
                    className="ml-form-input"
                    value={verifyNote}
                    onChange={(e) => setVerifyNote(e.target.value)}
                    placeholder="e.g. Original National ID verified at Registration Desk 2"
                  />
                </label>
              </div>

              <div className="ml-form-section">
                <div className="ml-form-section-head">
                  <h4>Audit Trail Events ({auditRows.length})</h4>
                </div>
                {auditLoading ? (
                  <div className="pv-empty">Loading identity audit records...</div>
                ) : auditRows.length === 0 ? (
                  <div className="patient-workspace-empty" style={{ padding: "16px", textAlign: "center" }}>
                    No historical audit events returned for this patient record yet.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {auditRows.map((evt, idx) => (
                      <div key={evt.id || idx} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 10px", border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", fontSize: "0.78rem" }}>
                        <div>
                          <strong>{evt.action || evt.eventType || "AUDIT_EVENT"}</strong>
                          <div style={{ color: "var(--ml-text-muted)" }}>{evt.details?.note || evt.summary || JSON.stringify(evt.details || {}).slice(0, 120)}</div>
                        </div>
                        <span style={{ color: "var(--ml-text-muted)", whiteSpace: "nowrap" }}>{fmtDate(evt.createdAt || evt.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}

          {action === "status" && primaryPatient ? (
            <div className="ml-form-section">
              <div className="ml-form-section-head">
                <h4>Lifecycle Status Change</h4>
                <p>Current record: {primaryPatient.name} ({primaryPatient.regNo || primaryPatient.id})</p>
              </div>
              <div className="ml-form-grid-2">
                <label className="ml-form-field">
                  <span>New Status <em className="ml-form-required">*</em></span>
                  <select className="ml-form-input" value={lifecycleStatus} onChange={(e) => setLifecycleStatus(e.target.value)}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="DECEASED">DECEASED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </label>
                <label className="ml-form-field">
                  <span>Reason / Governance Note</span>
                  <input
                    className="ml-form-input"
                    value={lifecycleReason}
                    onChange={(e) => setLifecycleReason(e.target.value)}
                    placeholder="Reason for status transition..."
                  />
                </label>
              </div>
            </div>
          ) : null}

          {action === "photo" ? (
            <div className="ml-form-section">
              <label className="ml-form-field">
                <span>Captured Photo URL or File Reference <em className="ml-form-required">*</em></span>
                <input
                  className="ml-form-input"
                  value={photoUrl}
                  onChange={(e) => onPhotoUrlChange(e.target.value)}
                  placeholder="Paste uploaded image URL or file reference..."
                />
              </label>
            </div>
          ) : null}
        </div>
      )}
    </FormDialog>
  );
}
