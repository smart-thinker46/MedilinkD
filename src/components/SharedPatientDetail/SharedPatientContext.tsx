import React from "react";
import { HeartPulse, ClipboardCheck, FileText, GitFork, ChevronRight } from "lucide-react";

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
            <HeartPulse className="w-5 h-5 text-red-600" />
          </div>
          <div className="hmis-context-card-body">
            <div className="hmis-context-card-top">
              <span className="hmis-context-card-title">CURRENT VITALS</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </div>
            {vitals ? (
              <div className="hmis-context-metrics-row">
                {vitals.bp ? <span className="hmis-context-pill">BP: <strong>{vitals.bp}</strong></span> : null}
                {vitals.pulse ? <span className="hmis-context-pill">Pulse: <strong>{vitals.pulse}</strong></span> : null}
                {vitals.temp ? <span className="hmis-context-pill">Temp: <strong>{vitals.temp}</strong></span> : null}
                {vitals.spo2 ? <span className="hmis-context-pill">SpO2: <strong>{vitals.spo2}</strong></span> : null}
              </div>
            ) : (
              <div className="hmis-context-card-desc">
                No vitals recorded<br />for current encounter
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Active Diagnoses & Care Team */}
        <div className="hmis-context-card">
          <div className="hmis-context-card-icon hmis-icon-blue">
            <ClipboardCheck className="w-5 h-5 text-blue-600" />
          </div>
          <div className="hmis-context-card-body">
            <div className="hmis-context-card-top">
              <span className="hmis-context-card-title">ACTIVE DIAGNOSES &amp; CARE TEAM</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="hmis-context-card-desc">
              Dx: <strong>{patient?.activeDiagnosis || "Not recorded"}</strong>
              <span className="mx-1">•</span>
              Clinician: <strong>{patient?.attendingDoctor || "Not assigned"}</strong>
            </div>
          </div>
        </div>

        {/* Card 3: Payer & Longitudinal Records */}
        <div className="hmis-context-card">
          <div className="hmis-context-card-icon hmis-icon-cyan">
            <FileText className="w-5 h-5 text-cyan-600" />
          </div>
          <div className="hmis-context-card-body">
            <div className="hmis-context-card-top">
              <span className="hmis-context-card-title">PAYER &amp; LONGITUDINAL RECORDS</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="hmis-context-card-desc">
              Scheme: <strong>{patient?.insuranceScheme || "Not recorded"}</strong>
              <span className="mx-1">•</span>
              History: <strong>{visitsCount}</strong> Visits
              <div className="text-[11px] text-slate-500 mt-0.5">
                • {ordersCount} Orders • {admissionsCount} Admissions
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Care Journey Step */}
        <div className="hmis-context-card">
          <div className="hmis-context-card-icon hmis-icon-journey">
            <GitFork className="w-5 h-5 text-teal-600" />
          </div>
          <div className="hmis-context-card-body">
            <div className="hmis-context-card-top">
              <span className="hmis-context-card-title">CARE JOURNEY STEP</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="hmis-journey-stepper-row">
              <span className="hmis-journey-badge-done">Registration</span>
              <span className="hmis-journey-arrow">→</span>
              <span className="hmis-journey-badge-current">{currentModule}</span>
              <span className="hmis-journey-arrow">→</span>
              <span className="hmis-journey-badge-pending">Discharge/Billing</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
