import React from "react";
import { HeartPulse, ClipboardCheck, FileText, GitFork } from "lucide-react";

export interface SharedPatientContextProps {
  patient: any;
  currentModule: string;
  userRole?: string;
}

export const SharedPatientContext: React.FC<SharedPatientContextProps> = ({
  patient,
  currentModule,
}) => {
  const vitals = patient?.vitals || null;
  const ctx = patient?.authoritativeContext || {};
  const visitsCount = Array.isArray(ctx.visits) ? ctx.visits.length : 1;
  const ordersCount = Array.isArray(ctx.orders) ? ctx.orders.length : 0;
  const admissionsCount = Array.isArray(ctx.admissions) ? ctx.admissions.length : 0;

  return (
    <div className="hmis-shared-context-bar">
      <div className="hmis-shared-context-strip">
        {/* Card 1: Current Vitals */}
        <div className="hmis-context-card">
          <div className="hmis-context-card-icon hmis-icon-heart">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div className="hmis-context-card-body">
            <span className="hmis-context-card-title">Current Vitals</span>
            {vitals ? (
              <div className="hmis-context-metrics-row">
                {vitals.bp ? <span className="hmis-context-pill">BP <strong>{vitals.bp}</strong></span> : null}
                {vitals.pulse ? <span className="hmis-context-pill">HR <strong>{vitals.pulse}</strong></span> : null}
                {vitals.temp ? <span className="hmis-context-pill">Temp <strong>{vitals.temp}</strong></span> : null}
                {vitals.spo2 ? <span className="hmis-context-pill">SpO₂ <strong>{vitals.spo2}</strong></span> : null}
              </div>
            ) : (
              <div className="hmis-context-kv-stack">
                <span className="hmis-context-muted">No vitals recorded for this encounter</span>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Active Diagnoses & Care Team */}
        <div className="hmis-context-card">
          <div className="hmis-context-card-icon hmis-icon-blue">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div className="hmis-context-card-body">
            <span className="hmis-context-card-title">Diagnosis &amp; Care Team</span>
            <div className="hmis-context-kv-stack">
              <div className="hmis-context-kv-line">
                <span>Dx:</span>
                <strong>{patient?.activeDiagnosis || "Not recorded"}</strong>
              </div>
              <div className="hmis-context-kv-line">
                <span>Clinician:</span>
                <strong>{patient?.attendingDoctor || "Not assigned"}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Payer & Longitudinal Records */}
        <div className="hmis-context-card">
          <div className="hmis-context-card-icon hmis-icon-cyan">
            <FileText className="w-4 h-4" />
          </div>
          <div className="hmis-context-card-body">
            <span className="hmis-context-card-title">Payer &amp; History</span>
            <div className="hmis-context-kv-stack">
              <div className="hmis-context-kv-line">
                <span>Scheme:</span>
                <strong>{patient?.insuranceScheme || "Not recorded"}</strong>
              </div>
              <div className="hmis-context-counts-row">
                <span><strong>{visitsCount}</strong> Visits</span>
                <span><strong>{ordersCount}</strong> Orders</span>
                <span><strong>{admissionsCount}</strong> Adm</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Care Journey Step */}
        <div className="hmis-context-card">
          <div className="hmis-context-card-icon hmis-icon-journey">
            <GitFork className="w-4 h-4" />
          </div>
          <div className="hmis-context-card-body">
            <span className="hmis-context-card-title">Care Journey</span>
            <div className="hmis-journey-stepper-row">
              <span className="hmis-journey-badge-done">Reg</span>
              <span className="hmis-journey-arrow">›</span>
              <span className="hmis-journey-badge-current" title={currentModule}>
                {currentModule.length > 14 ? currentModule.replace("Patient ", "Pt. ") : currentModule}
              </span>
              <span className="hmis-journey-arrow">›</span>
              <span className="hmis-journey-badge-pending">Billing</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
