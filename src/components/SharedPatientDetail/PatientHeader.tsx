import React from "react";
import { Building2, RefreshCw, X, ShieldAlert, AlertCircle, Clock, CheckCircle2, Copy } from "lucide-react";

export interface PatientHeaderProps {
  patient: {
    id: string;
    mrn: string;
    name: string;
    age: number | string;
    dob: string;
    gender: "Male" | "Female" | string;
    phone: string;
    bloodGroup: string;
    photoUrl?: string;
    currentEncounterId?: string;
    currentLocation?: string;
    allergies?: string;
    fallRisk?: boolean;
    insuranceStatus?: "Insured" | "Self-Pay" | "Exempt" | "Pending";
    insuranceScheme?: string;
    movementStatus?: "Waiting" | "Checked in" | "In consultation" | "In service" | "Admitted" | "Transferred" | "Discharged" | "Completed" | "Not currently active";
    facilityName?: string;
    criticalAlerts?: string[];
  };
  moduleName: string;
  onClose?: () => void;
  onRefresh?: () => void;
  onCheckIn?: () => void;
}

export const PatientHeader: React.FC<PatientHeaderProps> = ({
  patient,
  moduleName,
  onClose,
  onRefresh,
  onCheckIn,
}) => {
  const statusColorMap: Record<string, string> = {
    "Waiting": "hmis-status-warning",
    "WAITING": "hmis-status-warning",
    "Checked in": "hmis-status-info",
    "In consultation": "hmis-status-primary",
    "In service": "hmis-status-info",
    "Admitted": "hmis-status-success",
    "Transferred": "hmis-status-warning",
    "Discharged": "hmis-status-neutral",
    "Completed": "hmis-status-success",
    "Not currently active": "hmis-status-neutral",
  };

  const statusLabel = patient.movementStatus || "WAITING";
  const statusClass = statusColorMap[statusLabel] || "hmis-status-warning";
  const initials = patient.name
    ? patient.name.split(" ").map((n) => n[0]).filter(Boolean).slice(0, 2).join("").toUpperCase()
    : "PT";

  const cleanDob =
    typeof patient.dob === "string" &&
    patient.dob !== "[object Object]" &&
    patient.dob !== "Invalid Date" &&
    patient.dob !== "—" &&
    patient.dob.trim()
      ? patient.dob
      : "";
  const cleanAge =
    typeof patient.age === "string" &&
    patient.age !== "[object Object]" &&
    patient.age !== "—" &&
    patient.age !== "NaN" &&
    patient.age.trim()
      ? patient.age
      : typeof patient.age === "number" && Number.isFinite(patient.age)
        ? String(patient.age)
        : "";
  const hasAlerts = Boolean(
    patient.allergies ||
      patient.fallRisk ||
      (patient.criticalAlerts && patient.criticalAlerts.length > 0),
  );

  const shortEncId = patient.currentEncounterId
    ? patient.currentEncounterId.length > 18
      ? `${patient.currentEncounterId.slice(0, 8)}…${patient.currentEncounterId.slice(-6)}`
      : patient.currentEncounterId
    : "No active encounter";

  const copyId = (value?: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => undefined);
  };

  return (
    <div className="hmis-patient-header-container">
      {/* Top Bar */}
      <div className="hmis-patient-header-topbar">
        <div className="hmis-patient-header-topbar-left">
          <span className="hmis-header-brand-title">
            <svg className="w-3.5 h-3.5 text-emerald-400 inline mr-1.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            Medilink HMIS
          </span>
          <span className="hmis-topbar-sep" />
          <span className="hmis-header-facility-label">
            <Building2 className="w-3.5 h-3.5 inline mr-1 opacity-75" />
            {patient.facilityName || "Medilink Hospital"}
          </span>
          <span className="hmis-topbar-sep" />
          <button
            type="button"
            className="hmis-header-encounter-badge"
            title={patient.currentEncounterId ? `Click to copy Encounter ID: ${patient.currentEncounterId}` : "No active encounter"}
            onClick={() => copyId(patient.currentEncounterId)}
          >
            <span>ENC:</span> <strong>{shortEncId}</strong>
            {patient.currentEncounterId ? <Copy className="w-2.5 h-2.5 ml-1 opacity-65" /> : null}
          </button>
          <span className="hmis-header-location-badge">
            <span>LOC:</span> <strong>{patient.currentLocation || moduleName}</strong>
          </span>
        </div>

        <div className="hmis-patient-header-topbar-right">
          {onCheckIn && (
            <button
              type="button"
              className="hmis-header-checkin-btn"
              onClick={onCheckIn}
              title="Check In Patient into Service"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Check In
            </button>
          )}
          {onRefresh && (
            <button
              type="button"
              className="hmis-header-action-btn"
              onClick={onRefresh}
              title="Refresh Patient State"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="hmis-header-close-btn"
              onClick={onClose}
              title="Close Patient Workspace (Esc)"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Identity Strip */}
      <div className="hmis-patient-identity-strip">
        <div className="hmis-patient-avatar">
          {patient.photoUrl ? (
            <img src={patient.photoUrl} alt={patient.name} className="hmis-patient-avatar-img" />
          ) : (
            <span className="hmis-patient-avatar-initials">{initials}</span>
          )}
        </div>

        <div className="hmis-patient-identity-core">
          <div className="hmis-patient-name-row">
            <h1 id="hmis-patient-detail-title" className="hmis-patient-title-name">
              {patient.name || "Unnamed Patient"}
            </h1>
            <span className={`hmis-badge-tag ${statusClass}`}>
              <Clock className="w-3 h-3" />
              {statusLabel}
            </span>
            {patient.insuranceStatus ? (
              <span
                className={`hmis-badge-tag ${
                  patient.insuranceStatus === "Self-Pay" ? "hmis-badge-selfpay" : "hmis-badge-insured"
                }`}
              >
                {patient.insuranceStatus}
              </span>
            ) : null}
          </div>

          <div className="hmis-patient-identifiers-row">
            <span className="hmis-id-chip">
              <span className="hmis-id-k">MRN</span>
              <strong>{patient.mrn || "—"}</strong>
            </span>
            <span className="hmis-id-chip" title={patient.id}>
              <span className="hmis-id-k">ID</span>
              <strong className="font-mono">
                {patient.id && patient.id.length > 16 ? `${patient.id.slice(0, 8)}…${patient.id.slice(-4)}` : patient.id || "—"}
              </strong>
            </span>
            <span className="hmis-id-chip">
              <span className="hmis-id-k">DOB / Age</span>
              <strong>{cleanDob || "Not recorded"}{cleanAge ? ` (${cleanAge} yrs)` : ""}</strong>
            </span>
            <span className="hmis-id-chip">
              <span className="hmis-id-k">Sex</span>
              <strong>{patient.gender || "—"}</strong>
            </span>
            <span className="hmis-id-chip">
              <span className="hmis-id-k">Phone</span>
              <strong>{patient.phone || "—"}</strong>
            </span>
            <span className="hmis-id-chip">
              <span className="hmis-id-k">Blood</span>
              <strong className="hmis-blood-val">{patient.bloodGroup || "—"}</strong>
            </span>
          </div>
        </div>

        <div className={`hmis-patient-alerts-box ${hasAlerts ? "has-alerts" : "is-clear"}`}>
          <div className="hmis-alerts-title">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Clinical Alerts &amp; Flags</span>
          </div>
          <div className="hmis-alerts-list">
            {patient.allergies ? (
              <div className="hmis-alert-chip hmis-alert-allergy">
                <AlertCircle className="w-3 h-3" />
                <span>Allergy: {patient.allergies}</span>
              </div>
            ) : null}
            {patient.fallRisk ? (
              <div className="hmis-alert-chip hmis-alert-fall">
                <span>⚠ Fall Risk Precautions</span>
              </div>
            ) : null}
            {patient.criticalAlerts && patient.criticalAlerts.length > 0 ? (
              patient.criticalAlerts.map((alt, i) => (
                <div key={i} className="hmis-alert-chip hmis-alert-warning">
                  <span>{alt}</span>
                </div>
              ))
            ) : !patient.allergies && !patient.fallRisk ? (
              <div className="hmis-alert-chip hmis-alert-neutral">
                <span className="hmis-clear-dot" />
                <span>No critical clinical alerts recorded</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
