import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, GitMerge, RefreshCw, Search } from "lucide-react";
import { apiFetch } from "../../lib/apiClient";
import { hmisConfirm } from "../workspace/ConfirmDialogProvider";
import { FormDialog } from "../workspace/FormDialog";
import { StatusBadge } from "../workspace/WorkspaceUi";

export interface DuplicateCandidateRecord {
  id: string;
  patientCode?: string;
  mrn?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  phone?: string;
  phonePrimary?: string;
  nationalId?: string;
  dateOfBirth?: string;
  gender?: string;
  status?: string;
  createdAt?: string;
}

export interface DuplicatePairItem {
  id: string;
  patientA: DuplicateCandidateRecord;
  patientB: DuplicateCandidateRecord;
  score: number;
  matchingFields: string[];
  status?: string;
  source: "backend" | "local";
}

interface DuplicateReviewDialogProps {
  open: boolean;
  onClose: () => void;
  patients: Array<{
    id: string;
    name: string;
    regNo?: string;
    phone?: string;
    nationalId?: string;
    gender?: string;
    dateOfBirth?: string;
    status?: string;
  }>;
  onMerged?: () => Promise<void> | void;
  onStatus?: (message: string) => void;
}

function displayName(p: DuplicateCandidateRecord) {
  return p.name || [p.firstName, p.lastName].filter(Boolean).join(" ").trim() || "Unnamed Patient";
}

function displayMrn(p: DuplicateCandidateRecord) {
  return p.patientCode || p.mrn || p.id.slice(0, 8);
}

function displayPhone(p: DuplicateCandidateRecord) {
  return p.phone || p.phonePrimary || "—";
}

function displayDob(p: DuplicateCandidateRecord) {
  if (!p.dateOfBirth) return "—";
  const str = String(p.dateOfBirth).slice(0, 10);
  return str || "—";
}

export function DuplicateReviewDialog({
  open,
  onClose,
  patients,
  onMerged,
  onStatus,
}: DuplicateReviewDialogProps) {
  const [pairs, setPairs] = useState<DuplicatePairItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());
  const [selectedPairId, setSelectedPairId] = useState<string>("");
  const [primaryChoice, setPrimaryChoice] = useState<"A" | "B">("A");
  const [mergeReason, setMergeReason] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sourceNote, setSourceNote] = useState("");

  const buildLocalPairs = (): DuplicatePairItem[] => {
    const out: DuplicatePairItem[] = [];
    const list = patients.slice(0, 200);
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const a = list[i];
        const b = list[j];
        const matches: string[] = [];
        let score = 0;
        if (a.nationalId && b.nationalId && a.nationalId.trim() === b.nationalId.trim()) {
          matches.push("National ID");
          score += 60;
        }
        if (a.phone && b.phone && a.phone.trim() === b.phone.trim()) {
          matches.push("Phone Number");
          score += 30;
        }
        if (a.name && b.name && a.name.trim().toLowerCase() === b.name.trim().toLowerCase()) {
          matches.push("Full Name");
          score += 25;
        }
        if (a.dateOfBirth && b.dateOfBirth && String(a.dateOfBirth).slice(0, 10) === String(b.dateOfBirth).slice(0, 10)) {
          matches.push("Date of Birth");
          score += 15;
        }
        if (score >= 50) {
          out.push({
            id: `LOCAL-${a.id.slice(0, 6)}-${b.id.slice(0, 6)}`,
            patientA: { ...a, patientCode: a.regNo },
            patientB: { ...b, patientCode: b.regNo },
            score: Math.min(score, 100),
            matchingFields: matches,
            status: "PENDING",
            source: "local",
          });
        }
      }
    }
    return out.sort((x, y) => y.score - x.score).slice(0, 40);
  };

  const loadCandidates = async () => {
    setLoading(true);
    setError("");
    setSourceNote("");
    try {
      const res = await apiFetch("/patients/duplicates/queue");
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = String(body?.message || body?.error || `HTTP ${res.status}`);
        const fallback = buildLocalPairs();
        setPairs(fallback);
        setSourceNote(`Backend duplicate queue unavailable (${msg}). Showing local comparison scan.`);
        setSelectedPairId((prev) => prev || fallback[0]?.id || "");
        return;
      }
      const list = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : [];
      const mapped: DuplicatePairItem[] = list.map((item: any) => ({
        id: String(item.id || `${item.patientA?.id}-${item.patientB?.id}`),
        patientA: item.patientA || {},
        patientB: item.patientB || {},
        score: Number(item.score || 0),
        matchingFields: Array.isArray(item.matchingFields) ? item.matchingFields : [],
        status: item.status || "PENDING",
        source: "backend",
      }));
      setPairs(mapped);
      setSourceNote(`Authoritative MPI scan loaded (${mapped.length} candidate pair${mapped.length === 1 ? "" : "s"}).`);
      setSelectedPairId((prev) => (mapped.some((p) => p.id === prev) ? prev : mapped[0]?.id || ""));
    } catch (err: any) {
      const fallback = buildLocalPairs();
      setPairs(fallback);
      setSourceNote(`Showing local comparison scan (${err?.message || "server unreachable"}).`);
      setSelectedPairId((prev) => prev || fallback[0]?.id || "");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setMergeReason("");
      setPrimaryChoice("A");
      void loadCandidates();
    }
  }, [open]);

  const visiblePairs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pairs.filter((pair) => {
      if (dismissedIds.has(pair.id)) return false;
      if (!q) return true;
      return `${displayName(pair.patientA)} ${displayName(pair.patientB)} ${displayMrn(pair.patientA)} ${displayMrn(pair.patientB)} ${pair.matchingFields.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [pairs, dismissedIds, search]);

  const activePair = useMemo(
    () => visiblePairs.find((p) => p.id === selectedPairId) || visiblePairs[0] || null,
    [visiblePairs, selectedPairId],
  );

  const handleDismissNotDuplicate = () => {
    if (!activePair) return;
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(activePair.id);
      return next;
    });
    onStatus?.(`Pair ${activePair.id} marked as reviewed (not duplicate) for this session.`);
  };

  const handleMerge = async () => {
    if (!activePair) return;
    const primary = primaryChoice === "A" ? activePair.patientA : activePair.patientB;
    const secondary = primaryChoice === "A" ? activePair.patientB : activePair.patientA;
    if (!mergeReason.trim()) {
      setError("Enter a clinical/identity governance reason before initiating a patient merge.");
      return;
    }
    const confirmed = await hmisConfirm(
      `Merge duplicate MRN ${displayMrn(secondary)} (${displayName(secondary)}) into surviving primary MRN ${displayMrn(primary)} (${displayName(primary)})? Visits, prescriptions, appointments, and bills will be linked to the primary record and the secondary MRN retired with a reversible audit snapshot.`,
      {
        title: "Confirm Audited Patient Merge",
        confirmLabel: "Merge Records",
        cancelLabel: "Cancel",
        danger: true,
      },
    );
    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    try {
      const res = await apiFetch("/patients/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryPatientId: primary.id,
          secondaryPatientId: secondary.id,
          reason: mergeReason.trim(),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(String(body?.message || body?.error || `Merge failed (HTTP ${res.status}).`));
        return;
      }
      setMergeReason("");
      onStatus?.(`Merged ${displayMrn(secondary)} into ${displayMrn(primary)}. Audit snapshot recorded.`);
      await onMerged?.();
      await loadCandidates();
    } catch (err: any) {
      setError(String(err?.message || "Patient merge request failed."));
    } finally {
      setSubmitting(false);
    }
  };

  const comparisonRows = activePair
    ? [
        { label: "Full Name", a: displayName(activePair.patientA), b: displayName(activePair.patientB) },
        { label: "MRN / Code", a: displayMrn(activePair.patientA), b: displayMrn(activePair.patientB) },
        { label: "National ID", a: activePair.patientA.nationalId || "—", b: activePair.patientB.nationalId || "—" },
        { label: "Phone", a: displayPhone(activePair.patientA), b: displayPhone(activePair.patientB) },
        { label: "Date of Birth", a: displayDob(activePair.patientA), b: displayDob(activePair.patientB) },
        { label: "Gender", a: activePair.patientA.gender || "—", b: activePair.patientB.gender || "—" },
        { label: "Status", a: activePair.patientA.status || "ACTIVE", b: activePair.patientB.status || "ACTIVE" },
        {
          label: "Created",
          a: activePair.patientA.createdAt ? new Date(activePair.patientA.createdAt).toLocaleDateString() : "—",
          b: activePair.patientB.createdAt ? new Date(activePair.patientB.createdAt).toLocaleDateString() : "—",
        },
      ]
    : [];

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Duplicate Patient Review & Merge Comparison"
      subtitle="Compare suspect MPI records side-by-side, dismiss false matches, or execute an audited merge preserving clinical history."
      kicker="Identity Governance"
      icon={<AlertTriangle size={18} />}
      size="xl"
      error={error || null}
      cancelLabel="Close"
      footerExtra={
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="ml-btn ml-btn-secondary"
            disabled={loading || submitting}
            onClick={() => void loadCandidates()}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Rescan Duplicates
          </button>
          {activePair ? (
            <>
              <button
                type="button"
                className="ml-btn ml-btn-secondary"
                disabled={submitting}
                onClick={handleDismissNotDuplicate}
              >
                <CheckCircle2 size={14} />
                Not Duplicate
              </button>
              <button
                type="button"
                className="ml-btn ml-btn-danger"
                disabled={submitting}
                onClick={() => void handleMerge()}
              >
                <GitMerge size={14} />
                {submitting ? "Merging..." : "Initiate Audited Merge"}
              </button>
            </>
          ) : null}
        </div>
      }
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 260px", maxWidth: "420px" }}>
          <Search
            size={14}
            style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--ml-text-muted)",
            }}
          />
          <input
            type="text"
            className="pv-input"
            style={{ width: "100%", paddingLeft: "30px" }}
            placeholder="Filter by name, MRN, or matched field..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {sourceNote ? <span className="ml-form-hint">{sourceNote}</span> : null}
      </div>

      {loading ? (
        <div style={{ padding: "48px 16px", textAlign: "center", color: "var(--ml-text-muted)" }}>
          Scanning Master Patient Index for potential duplicate records...
        </div>
      ) : visiblePairs.length === 0 ? (
        <div className="ml-card" style={{ padding: "36px 20px", textAlign: "center", color: "var(--ml-text-muted)" }}>
          <CheckCircle2 size={28} style={{ color: "var(--ml-success)", margin: "0 auto 8px" }} />
          <strong style={{ display: "block", color: "var(--ml-text)", marginBottom: "4px" }}>
            No unresolved duplicate candidates
          </strong>
          <span style={{ fontSize: "0.82rem" }}>
            No pairs met the review threshold (score ≥ 50). Click Rescan Duplicates to check again.
          </span>
        </div>
      ) : (
        <div className="ml-dup-layout">
          <div className="ml-dup-list" aria-label="Duplicate candidate pairs">
            {visiblePairs.map((pair) => {
              const isSelected = activePair?.id === pair.id;
              return (
                <button
                  key={pair.id}
                  type="button"
                  className={`ml-dup-item ${isSelected ? "is-selected" : ""}`}
                  onClick={() => {
                    setSelectedPairId(pair.id);
                    setPrimaryChoice("A");
                    setError("");
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <strong style={{ fontSize: "0.82rem" }}>{pair.score}% match</strong>
                    <StatusBadge
                      label={pair.score >= 80 ? "High Confidence" : "Review"}
                      tone={pair.score >= 80 ? "danger" : "warning"}
                    />
                  </div>
                  <div style={{ fontSize: "0.79rem", fontWeight: 700, color: "var(--ml-text)" }}>
                    {displayName(pair.patientA)} ↔ {displayName(pair.patientB)}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "var(--ml-text-muted)" }}>
                    {displayMrn(pair.patientA)} / {displayMrn(pair.patientB)} · {pair.matchingFields.join(", ")}
                  </div>
                </button>
              );
            })}
          </div>

          {activePair ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 800 }}>
                    Side-by-Side Record Comparison
                  </h3>
                  <span className="ml-form-hint">
                    Matched on: <strong>{activePair.matchingFields.join(", ") || "—"}</strong>
                  </span>
                </div>
                <StatusBadge label={`Score ${activePair.score}%`} tone={activePair.score >= 80 ? "danger" : "warning"} />
              </div>

              <div style={{ overflow: "auto" }}>
                <table className="ml-dup-compare-table">
                  <thead>
                    <tr>
                      <th style={{ width: "22%" }}>Identifier</th>
                      <th style={{ width: "39%" }}>
                        <label className="ml-form-check-row" style={{ fontSize: "0.76rem" }}>
                          <input
                            type="radio"
                            name="dup-primary-choice"
                            checked={primaryChoice === "A"}
                            onChange={() => setPrimaryChoice("A")}
                          />
                          Record A ({primaryChoice === "A" ? "Keep Primary" : "Retire"})
                        </label>
                      </th>
                      <th style={{ width: "39%" }}>
                        <label className="ml-form-check-row" style={{ fontSize: "0.76rem" }}>
                          <input
                            type="radio"
                            name="dup-primary-choice"
                            checked={primaryChoice === "B"}
                            onChange={() => setPrimaryChoice("B")}
                          />
                          Record B ({primaryChoice === "B" ? "Keep Primary" : "Retire"})
                        </label>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row) => {
                      const same = row.a !== "—" && row.a.trim().toLowerCase() === row.b.trim().toLowerCase();
                      return (
                        <tr key={row.label} className={same ? "is-match" : "is-diff"}>
                          <td style={{ fontWeight: 700, color: "var(--ml-text-muted)" }}>{row.label}</td>
                          <td style={{ fontWeight: same ? 800 : 600 }}>{row.a}</td>
                          <td style={{ fontWeight: same ? 800 : 600 }}>{row.b}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="ml-form-section" style={{ paddingTop: "10px", marginTop: 0 }}>
                <label className="ml-form-field">
                  <span>
                    Merge Justification / Governance Reason <strong className="ml-form-required">*</strong>
                  </span>
                  <input
                    type="text"
                    value={mergeReason}
                    onChange={(e) => setMergeReason(e.target.value)}
                    placeholder="e.g. Verified same National ID and DOB with patient at reception"
                  />
                  <span className="ml-form-hint">
                    Merging creates a reversible analytics snapshot (`patient_merge_snapshot`) and preserves all visits, prescriptions, appointments, and bills on the surviving primary MRN.
                  </span>
                </label>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </FormDialog>
  );
}
