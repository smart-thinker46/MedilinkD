import React from "react";
import { Building2, RefreshCw, X, ShieldAlert, AlertCircle, Clock, CheckCircle2 } from "lucide-react";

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

  const statusClass = statusColorMap[patient.movementStatus || "Waiting"] || "hmis-status-warning";
  const initials = patient.name
    ? patient.name.split(" ").map(n => n[0]).filter(Boolean).slice(0, 2).join("").toUpperCase()
    : "PT";

  const cleanDob = typeof patient.dob === "string" && patient.dob !== "[object Object]" ? patient.dob : "—";
  const cleanAge = typeof patient.age === "string" && patient.age !== "[object Object]" && patient.age !== "—" ? patient.age : typeof patient.age === "number" ? String(patient.age) : "";

  return (
    <div className="hmis-patient-header-container">
      {/* Top Meta Line: Module Origin, Facility, Enc, Movement */}
      <div className="hmis-patient-header-topbar">
        <div className="hmis-patient-header-topbar-left">
          <span className="hmis-header-brand-title">
            <svg className="w-4 h-4 text-sky-400 inline mr-1" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
            Medilink HMIS
          </span>
          <span className="hmis-header-facility-label">
            <Building2 className="w-3.5 h-3.5 inline mr-1 opacity-80" />
            {patient.facilityName || "Medilink Hospital"}
          </span>
          <span className="hmis-topbar-sep">|</span>
          {patient.currentEncounterId ? (
            <span className="hmis-header-encounter-badge">
              ENC: <strong>{patient.currentEncounterId}</strong>
            </span>
          ) : (
            <span className="hmis-header-encounter-badge">
              ENC: <strong>Active Patient Episode</strong>
            </span>
          )}
          <span className="hmis-topbar-sep">|</span>
          <span className="hmis-header-location-badge">
            LOC: <strong>{patient.currentLocation || moduleName}</strong>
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
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Check In
            </button>
          )}
          <div className="hmis-topbar-user-badge">
            <span className="hmis-topbar-sep">|</span>
            <div className="hmis-topbar-user-avatar">
              <span className="hmis-user-circle">👤</span>
              <span className="hmis-user-name">TH ▾</span>
            </div>
          </div>
          {onRefresh && (
            <button
              type="button"
              className="hmis-header-action-btn"
              onClick={onRefresh}
              title="Refresh Patient State"
            >
              <RefreshCw className="w-3 h-3 mr-1" /> Refresh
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

      {/* Main Identity Strip */}
      <div className="hmis-patient-identity-strip">
        {/* Photo / Avatar */}
        <div className="hmis-patient-avatar">
          {patient.photoUrl ? (
            <img src={patient.photoUrl} alt={patient.name} className="hmis-patient-avatar-img" />
          ) : (
            <span className="hmis-patient-avatar-initials">{initials}</span>
          )}
        </div>

        {/* Core Identity Info */}
        <div className="hmis-patient-identity-core">
          <div className="hmis-patient-name-row">
            <h1 className="hmis-patient-title-name">{patient.name}</h1>
            <span className={`hmis-badge-tag ${statusClass}`}>
              <Clock className="w-3 h-3 inline mr-1" />
              {patient.movementStatus || "WAITING"}
            </span>
            {patient.insuranceStatus ? (
              <span className={`hmis-badge-tag ${patient.insuranceStatus === "Self-Pay" ? "hmis-badge-selfpay" : "hmis-badge-insured"}`}>
                {patient.insuranceStatus}
              </span>
            ) : null}
          </div>

          <div className="hmis-patient-identifiers-row">
            <span><strong>MRN:</strong> {patient.mrn || "—"}</span>
            <span className="hmis-dot-sep">•</span>
            <span><strong>Patient ID:</strong> {patient.id || "—"}</span>
            <span className="hmis-dot-sep">•</span>
            <span>
              <strong>DOB / Age:</strong> {cleanDob}
              {cleanAge ? ` (${cleanAge} yrs)` : ""}
            </span>
            <span className="hmis-dot-sep">•</span>
            <span><strong>Sex:</strong> {patient.gender || "—"}</span>
            <span className="hmis-dot-sep">•</span>
            <span><strong>Phone:</strong> {patient.phone || "—"}</span>
            <span className="hmis-dot-sep">•</span>
            <span><strong>Blood Group:</strong> {patient.bloodGroup || "Not recorded"}</span>
          </div>
        </div>

        {/* Critical Clinical Alerts Box */}
        <div className="hmis-patient-alerts-box">
          <div className="hmis-alerts-title">
            <ShieldAlert className="w-3.5 h-3.5 inline mr-1 text-red-600" />
            CLINICAL ALERTS &amp; FLAGS
          </div>
          <div className="hmis-alerts-list">
            {patient.allergies ? (
              <div className="hmis-alert-chip hmis-alert-allergy">
                <AlertCircle className="w-3 h-3 inline mr-1" />
                Allergy: {patient.allergies}
              </div>
            ) : null}
            {patient.fallRisk ? (
              <div className="hmis-alert-chip hmis-alert-fall">
                ⚠ Fall Risk Precautions
              </div>
            ) : null}
            {patient.criticalAlerts && patient.criticalAlerts.length > 0 ? (
              patient.criticalAlerts.map((alt, i) => (
                <div key={i} className="hmis-alert-chip hmis-alert-warning">
                  ℹ {alt}
                </div>
              ))
            ) : !patient.allergies && !patient.fallRisk ? (
              <div className="hmis-alert-chip hmis-alert-neutral">
                ● No critical clinical alerts recorded
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
