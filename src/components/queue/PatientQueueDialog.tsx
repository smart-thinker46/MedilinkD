import React, { useEffect, useMemo, useState } from "react";
import { Search, Send } from "lucide-react";
import { api } from "../../lib/api";
import { FormDialog } from "../workspace/FormDialog";
import { StatusBadge } from "../workspace/WorkspaceUi";

export interface QueueDestinationOption {
  label: string;
  departmentId: string;
  queueType?: string;
  tokenPrefix?: string;
}

export const CANONICAL_QUEUE_DESTINATIONS: QueueDestinationOption[] = [
  { label: "Outpatient / OPD", departmentId: "OPD", queueType: "OPD", tokenPrefix: "OPD" },
  { label: "Nursing Station", departmentId: "NURSING", queueType: "NURSING", tokenPrefix: "NUR" },
  { label: "Emergency Department", departmentId: "EMERGENCY", queueType: "EMERGENCY", tokenPrefix: "ER" },
  { label: "Inpatient & Ward (IPD)", departmentId: "INPATIENT", queueType: "INPATIENT", tokenPrefix: "IPD" },
  { label: "Maternity", departmentId: "MATERNITY", queueType: "MATERNITY", tokenPrefix: "MAT" },
  { label: "NICU (Neonatal)", departmentId: "NICU", queueType: "NICU", tokenPrefix: "NICU" },
  { label: "ICU / Critical Care", departmentId: "ICU", queueType: "ICU", tokenPrefix: "ICU" },
  { label: "Operating Theatre (OT)", departmentId: "THEATRE", queueType: "THEATRE", tokenPrefix: "OT" },
  { label: "Laboratory", departmentId: "LABORATORY", queueType: "LABORATORY", tokenPrefix: "LAB" },
  { label: "Radiology & Imaging", departmentId: "RADIOLOGY", queueType: "RADIOLOGY", tokenPrefix: "RAD" },
  { label: "Pharmacy", departmentId: "PHARMACY", queueType: "PHARMACY", tokenPrefix: "PHR" },
  { label: "Blood Bank", departmentId: "BLOOD_BANK", queueType: "BLOOD_BANK", tokenPrefix: "BLD" },
  { label: "Paediatrics", departmentId: "PAEDIATRICS", queueType: "PAEDIATRICS", tokenPrefix: "PAED" },
  { label: "Physiotherapy & Rehab", departmentId: "PHYSIOTHERAPY", queueType: "PHYSIOTHERAPY", tokenPrefix: "PHY" },
  { label: "Nutrition & Dietetics", departmentId: "NUTRITION", queueType: "NUTRITION", tokenPrefix: "NUT" },
  { label: "Dental Clinic", departmentId: "DENTAL", queueType: "DENTAL", tokenPrefix: "DEN" },
  { label: "Appointments & Schedules", departmentId: "APPOINTMENTS", queueType: "APPOINTMENTS", tokenPrefix: "APT" },
  { label: "Billing & Cashier", departmentId: "BILLING", queueType: "BILLING", tokenPrefix: "BIL" },
];

export interface QueuePatientCandidate {
  id: string;
  name: string;
  mrn?: string;
  phone?: string;
  encounterId?: string;
  currentLocation?: string;
}

interface PatientQueueDialogProps {
  open: boolean;
  onClose: () => void;
  sourceModule: string;
  sourceLabel?: string;
  defaultDestination?: string;
  lockedPatient?: QueuePatientCandidate | null;
  patients?: QueuePatientCandidate[];
  destinations?: QueueDestinationOption[];
  onQueued?: (result: { patient: QueuePatientCandidate; destination: QueueDestinationOption; token: any }) => void;
}

export function PatientQueueDialog({
  open,
  onClose,
  sourceModule,
  sourceLabel,
  defaultDestination = "OPD",
  lockedPatient = null,
  patients = [],
  destinations = CANONICAL_QUEUE_DESTINATIONS,
  onQueued,
}: PatientQueueDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState(lockedPatient?.id || "");
  const [destinationId, setDestinationId] = useState(defaultDestination);
  const [priority, setPriority] = useState<"NORMAL" | "URGENT" | "EMERGENCY">("NORMAL");
  const [reason, setReason] = useState("");
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loadedPatients, setLoadedPatients] = useState<QueuePatientCandidate[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setReason("");
    setPriority("NORMAL");
    setDestinationId(defaultDestination);
    setSelectedPatientId(lockedPatient?.id || "");
    if (!lockedPatient && patients.length === 0) {
      setLoadingPatients(true);
      api
        .get("/tenant/patients", { params: { limit: 200 } })
        .catch(() => api.get("/patients", { params: { limit: 200 } }))
        .then((res) => {
          const raw = res.data?.data?.patients || res.data?.patients || res.data?.data || res.data || [];
          const list = Array.isArray(raw) ? raw : [];
          setLoadedPatients(
            list.map((p: any) => ({
              id: String(p.id || p.patientId || ""),
              name:
                p.name ||
                [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ").trim() ||
                "Unnamed Patient",
              mrn: p.patientCode || p.mrn || p.regNo || "",
              phone: p.phonePrimary || p.phone || "",
              encounterId: p.activeEncounterId || p.visitId || "",
            })),
          );
        })
        .catch(() => setLoadedPatients([]))
        .finally(() => setLoadingPatients(false));
    }
  }, [open, lockedPatient, defaultDestination, patients.length]);

  const patientPool = patients.length > 0 ? patients : loadedPatients;

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patientPool
      .filter((p) => {
        if (!q) return true;
        return `${p.name} ${p.mrn || ""} ${p.phone || ""} ${p.id}`.toLowerCase().includes(q);
      })
      .slice(0, 60);
  }, [patientPool, search]);

  const activePatient = lockedPatient || patientPool.find((p) => p.id === selectedPatientId) || null;
  const activeDestination =
    destinations.find((d) => d.departmentId === destinationId) || destinations[0];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activePatient?.id) {
      setError("Select a registered patient before adding them to a queue.");
      return;
    }
    if (!activeDestination) {
      setError("Select a valid destination department.");
      return;
    }
    setSubmitting(true);
    setError("");
    const payload = {
      patientId: activePatient.id,
      visitId: activePatient.encounterId || undefined,
      departmentId: activeDestination.departmentId,
      queueType: activeDestination.queueType || activeDestination.departmentId,
      tokenPrefix: activeDestination.tokenPrefix || activeDestination.departmentId.slice(0, 3),
      queueLane: priority === "EMERGENCY" ? "EMERGENCY" : priority === "URGENT" ? "PRIORITY" : "GENERAL",
      priority: priority === "EMERGENCY" ? 1 : priority === "URGENT" ? 2 : 3,
      source: sourceModule,
      visitDate,
      notes: reason.trim() || `Queued from ${sourceLabel || sourceModule} to ${activeDestination.label}`,
    };
    try {
      const response = await api.post("/opd/queue/token", payload).catch((err) => {
        if ([404, 405].includes(err?.response?.status)) {
          return api.post("/queue/token", payload);
        }
        throw err;
      });
      const token = response.data?.token || response.data;
      if (token?.duplicate) {
        setError(`${activePatient.name} already has an active queue token for ${activeDestination.label}.`);
        return;
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("hmis:patient-queued", {
            detail: { patient: activePatient, destination: activeDestination, token },
          }),
        );
      }
      onQueued?.({ patient: activePatient, destination: activeDestination, token });
      onClose();
    } catch (err: any) {
      setError(
        String(
          err?.response?.data?.message ||
            err?.message ||
            "Could not add patient to the selected queue.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Queue Patient to Department"
      subtitle={`Send a verified patient from ${sourceLabel || sourceModule} into an active departmental waiting list.`}
      kicker="Patient Movement & Queue"
      icon={<Send size={18} />}
      size="md"
      onSubmit={handleSubmit}
      submitLabel="Queue Patient"
      saving={submitting}
      error={error || null}
    >
      <div className="ml-form-section" style={{ paddingTop: 0 }}>
        <div className="ml-form-section-head">
          <h3>Patient Identity</h3>
          <p>Confirm the exact patient record to prevent wrong-patient queue routing.</p>
        </div>

        {lockedPatient ? (
          <div className="ml-card" style={{ padding: "12px 14px", background: "var(--ml-surface-2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
              <div>
                <strong style={{ fontSize: "0.9rem", color: "var(--ml-text)" }}>{lockedPatient.name}</strong>
                <div style={{ fontSize: "0.76rem", color: "var(--ml-text-muted)" }}>
                  MRN: {lockedPatient.mrn || lockedPatient.id.slice(0, 8)}
                  {lockedPatient.phone ? ` · ${lockedPatient.phone}` : ""}
                  {lockedPatient.encounterId ? ` · Encounter: ${lockedPatient.encounterId.slice(0, 10)}` : ""}
                </div>
              </div>
              <StatusBadge label="Verified" tone="success" />
            </div>
          </div>
        ) : (
          <div className="ml-form-grid">
            <label className="ml-form-field is-wide">
              <span>Search Patient</span>
              <div style={{ position: "relative" }}>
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
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Type name, MRN, or phone number..."
                  style={{ paddingLeft: "30px" }}
                />
              </div>
            </label>
            <label className="ml-form-field is-wide">
              <span>
                Registered Patient <strong className="ml-form-required">*</strong>
              </span>
              <select
                required
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                disabled={loadingPatients}
              >
                <option value="">
                  {loadingPatients ? "Loading patients..." : "Select registered patient"}
                </option>
                {filteredPatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.mrn || p.id.slice(0, 8)}
                    {p.phone ? ` · ${p.phone}` : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      <div className="ml-form-section">
        <div className="ml-form-section-head">
          <h3>Routing & Priority</h3>
          <p>Choose the target department queue, urgency level, and clinical handover note.</p>
        </div>

        <div className="ml-form-grid">
          <label className="ml-form-field">
            <span>
              Destination Department <strong className="ml-form-required">*</strong>
            </span>
            <select
              required
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
            >
              {destinations.map((dest) => (
                <option key={dest.departmentId} value={dest.departmentId}>
                  {dest.label}
                </option>
              ))}
            </select>
          </label>

          <label className="ml-form-field">
            <span>
              Priority <strong className="ml-form-required">*</strong>
            </span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as "NORMAL" | "URGENT" | "EMERGENCY")}
            >
              <option value="NORMAL">Normal (Standard Queue)</option>
              <option value="URGENT">Urgent (Priority Lane)</option>
              <option value="EMERGENCY">Emergency (Immediate Escalation)</option>
            </select>
          </label>

          <label className="ml-form-field">
            <span>Queue Date</span>
            <input
              type="date"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
            />
          </label>

          <label className="ml-form-field is-wide">
            <span>Reason / Clinical Handover Note</span>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Post-triage evaluation, urgent antenatal monitoring, specimen collection..."
            />
            <span className="ml-form-hint">
              The patient will appear in {activeDestination?.label || "the selected department"} waiting list only. Duplicate active tokens are rejected by the queue service.
            </span>
          </label>
        </div>
      </div>
    </FormDialog>
  );
}
