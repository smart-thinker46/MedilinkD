import React, { useState } from "react";
import "../patients/PatientRegistrationForm.css";
import { X } from "lucide-react";

export type EmergencyModalKey =
  | "register"
  | "resus"
  | "trauma"
  | "stat"
  | "bay"
  | "clinical"
  | "disposition"
  | "config"
  | null;

export type EmergencyClinicalTab =
  | "vitals"
  | "note"
  | "meds"
  | "proc"
  | "referral"
  | "handover"
  | "reconcile"
  | "billing"
  | "timeline";

export const EMERGENCY_FORM_STAGES: Array<{
  key: Exclude<EmergencyModalKey, null>;
  title: string;
  subtitle: string;
  heading: string;
  description: string;
  requiresCase?: boolean;
}> = [
  {
    key: "register",
    title: "Intake & triage",
    subtitle: "Admit ER case",
    heading: "Emergency intake & initial triage",
    description: "Register a known or temporary patient, assign acuity & bay, and capture baseline vitals.",
  },
  {
    key: "resus",
    title: "Resuscitation",
    subtitle: "Timer & log",
    heading: "Resuscitation timeline & protocol",
    description: "Track elapsed resuscitation time and log CPR cycles, shocks, drugs, and ROSC milestones.",
    requiresCase: true,
  },
  {
    key: "trauma",
    title: "Trauma & ISS",
    subtitle: "ATLS scoring",
    heading: "Trauma assessment & ISS calculator",
    description: "Record mechanism of injury, AIS scores across 6 body regions, and medico-legal police details.",
    requiresCase: true,
  },
  {
    key: "stat",
    title: "STAT order",
    subtitle: "Priority bypass",
    heading: "Emergency STAT priority order",
    description: "Dispatch top-priority Laboratory, Radiology, or Pharmacy crash-cart orders bypassing normal queues.",
    requiresCase: true,
  },
  {
    key: "bay",
    title: "Bay transfer",
    subtitle: "Move patient",
    heading: "Transfer emergency bay / area",
    description: "Relocate the active emergency patient to another bay and document the transfer reason.",
    requiresCase: true,
  },
  {
    key: "clinical",
    title: "Clinical hub",
    subtitle: "Care & MAR",
    heading: "ED clinical & care operations hub",
    description: "Record serial vitals, notes, medications (MAR), procedures, referrals, ISBAR handover, and charges.",
    requiresCase: true,
  },
  {
    key: "disposition",
    title: "Disposition",
    subtitle: "Outcome & exit",
    heading: "Formal emergency disposition",
    description: "Complete discharge, inpatient/ICU/OT admission, referral, LWBS, absconded, or deceased outflow.",
    requiresCase: true,
  },
  {
    key: "config",
    title: "ED rules & SLA",
    subtitle: "Reassessment",
    heading: "ED reassessment & escalation SLAs",
    description: "Configure facility-level reassessment intervals by acuity level and referral escalation targets.",
  },
];

const CLINICAL_TABS: Array<{ key: EmergencyClinicalTab; label: string }> = [
  { key: "vitals", label: "Vitals & Reassess" },
  { key: "note", label: "Clinical Note" },
  { key: "meds", label: "ED Meds (MAR)" },
  { key: "proc", label: "Procedures" },
  { key: "referral", label: "Referral" },
  { key: "handover", label: "ISBAR Handover" },
  { key: "reconcile", label: "Reconcile ID" },
  { key: "billing", label: "Billing Charge" },
  { key: "timeline", label: "Audit Timeline" },
];

const STAT_PRESETS: Record<string, string> = {
  ABG_LACTATE: "Arterial Blood Gas (ABG) + Blood Lactate & Electrolytes",
  STAT_CARDIAC: "STAT High-Sensitivity Troponin I + ECG + D-Dimer",
  TRAUMA_PANEL: "Trauma Panel: Type & Crossmatch (4U PRBC), CBC, Coagulation (PT/INR, aPTT)",
  EFAST_US: "Bedside Extended Focused Assessment with Sonography for Trauma (eFAST)",
  PORTABLE_CXR: "STAT Portable Chest & Pelvis X-Ray",
  PAN_SCAN_CT: "Polytrauma Whole-Body CT Pan-Scan (Head, Neck, Thorax, Abdo-Pelvis)",
};

export interface EmergencyWorkflowFormsModalProps {
  modal: EmergencyModalKey;
  onClose: () => void;
  onStageChange: (stage: Exclude<EmergencyModalKey, null>) => void;
  selectedCase: any;
  edBays: Array<{ id: string; name: string; area?: string; type?: string }>;
  registering: boolean;
  submittingAction: boolean;
  // Register
  formData: any;
  onFormDataChange: (patch: Record<string, any>) => void;
  onSubmitRegister: () => void;
  // Resus
  resusSeconds: number;
  resusTimerActive: boolean;
  onToggleResusTimer: () => void;
  resusEvents: any[];
  resusForm: any;
  onResusFormChange: (patch: Record<string, any>) => void;
  onSubmitResus: () => void;
  // Trauma
  traumaForm: any;
  onTraumaFormChange: (patch: Record<string, any>) => void;
  calculatedIss: number;
  issSeverityLabel: { text: string; color: string };
  onSubmitTrauma: () => void;
  // STAT Order
  statForm: any;
  onStatFormChange: (patch: Record<string, any>) => void;
  onSubmitStatOrder: () => void;
  // Bay
  transferBay: string;
  onTransferBayChange: (val: string) => void;
  transferNotes: string;
  onTransferNotesChange: (val: string) => void;
  onSubmitBayTransfer: () => void;
  // Clinical Hub
  clinicalTab: EmergencyClinicalTab;
  onClinicalTabChange: (tab: EmergencyClinicalTab) => void;
  vitalObsForm: any;
  onVitalObsFormChange: (patch: Record<string, any>) => void;
  onSubmitVitalObs: () => void;
  clinicalNoteForm: any;
  onClinicalNoteFormChange: (patch: Record<string, any>) => void;
  onSubmitClinicalNote: () => void;
  medForm: any;
  onMedFormChange: (patch: Record<string, any>) => void;
  onSubmitMedication: () => void;
  procForm: any;
  onProcFormChange: (patch: Record<string, any>) => void;
  onSubmitProcedure: () => void;
  referralForm: any;
  onReferralFormChange: (patch: Record<string, any>) => void;
  onSubmitReferral: () => void;
  handoverForm: any;
  onHandoverFormChange: (patch: Record<string, any>) => void;
  onSubmitHandover: () => void;
  reconcileForm: any;
  onReconcileFormChange: (patch: Record<string, any>) => void;
  onSubmitReconcile: () => void;
  billingForm: any;
  onBillingFormChange: (patch: Record<string, any>) => void;
  onSubmitBilling: () => void;
  caseTimeline: any[];
  // Disposition
  dispoForm: any;
  onDispoFormChange: (patch: Record<string, any>) => void;
  onSubmitDisposition: () => void;
  // Config
  configForm: any;
  onConfigFormChange: (patch: Record<string, any>) => void;
  onSubmitConfig: () => void;
}

export function EmergencyWorkflowFormsModal(props: EmergencyWorkflowFormsModalProps) {
  const {
    modal,
    onClose,
    onStageChange,
    selectedCase,
    edBays,
    registering,
    submittingAction,
    formData,
    onFormDataChange,
    onSubmitRegister,
    resusSeconds,
    resusTimerActive,
    onToggleResusTimer,
    resusEvents,
    resusForm,
    onResusFormChange,
    onSubmitResus,
    traumaForm,
    onTraumaFormChange,
    calculatedIss,
    issSeverityLabel,
    onSubmitTrauma,
    statForm,
    onStatFormChange,
    onSubmitStatOrder,
    transferBay,
    onTransferBayChange,
    transferNotes,
    onTransferNotesChange,
    onSubmitBayTransfer,
    clinicalTab,
    onClinicalTabChange,
    vitalObsForm,
    onVitalObsFormChange,
    onSubmitVitalObs,
    clinicalNoteForm,
    onClinicalNoteFormChange,
    onSubmitClinicalNote,
    medForm,
    onMedFormChange,
    onSubmitMedication,
    procForm,
    onProcFormChange,
    onSubmitProcedure,
    referralForm,
    onReferralFormChange,
    onSubmitReferral,
    handoverForm,
    onHandoverFormChange,
    onSubmitHandover,
    reconcileForm,
    onReconcileFormChange,
    onSubmitReconcile,
    billingForm,
    onBillingFormChange,
    onSubmitBilling,
    caseTimeline,
    dispoForm,
    onDispoFormChange,
    onSubmitDisposition,
    configForm,
    onConfigFormChange,
    onSubmitConfig,
  } = props;

  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!modal) return null;

  const activeIndex = Math.max(
    0,
    EMERGENCY_FORM_STAGES.findIndex((s) => s.key === modal),
  );
  const activeStage = EMERGENCY_FORM_STAGES[activeIndex] || EMERGENCY_FORM_STAGES[0];

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleStageSwitch = (stage: Exclude<EmergencyModalKey, null>) => {
    setErrors({});
    onStageChange(stage);
  };

  const validateAndSubmitRegister = () => {
    const nextErr: Record<string, string> = {};
    if (formData.identityType === "REGISTERED" && !String(formData.patientId || "").trim()) {
      nextErr.patientId = "Enter or scan a valid Patient ID / MRN.";
    }
    if (!String(formData.chiefComplaint || "").trim()) {
      nextErr.chiefComplaint = "Chief complaint is required.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitRegister();
  };

  const validateAndSubmitStat = () => {
    const nextErr: Record<string, string> = {};
    if (!String(statForm.orderDetails || "").trim()) {
      nextErr.orderDetails = "Order description is required.";
    }
    if (!String(statForm.clinicalNotes || "").trim()) {
      nextErr.clinicalNotes = "Emergency clinical indication is required.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitStatOrder();
  };

  const validateAndSubmitDisposition = () => {
    const nextErr: Record<string, string> = {};
    const outcome = String(dispoForm.outcome || "");
    if (outcome === "DISCHARGED") {
      if (!String(dispoForm.finalDiagnosis || "").trim()) nextErr.finalDiagnosis = "Final diagnosis is required.";
      if (!String(dispoForm.treatmentProvided || "").trim()) nextErr.treatmentProvided = "Treatment summary is required.";
      if (!String(dispoForm.returnPrecautions || "").trim()) nextErr.returnPrecautions = "Return precautions are required.";
    } else if (outcome === "ADMITTED" || outcome === "TRANSFERRED_TO_ICU" || outcome === "TRANSFERRED_TO_OT") {
      if (!String(dispoForm.destinationWard || "").trim()) nextErr.destinationWard = "Destination unit / ward is required.";
      if (!String(dispoForm.responsibleClinician || "").trim()) nextErr.responsibleClinician = "Accepting clinician is required.";
    } else if (outcome === "REFERRED") {
      if (!String(dispoForm.transferFacility || "").trim()) nextErr.transferFacility = "Receiving facility is required.";
      if (!String(dispoForm.finalDiagnosis || "").trim()) nextErr.finalDiagnosis = "Working diagnosis is required.";
    } else if (outcome === "LEFT_WITHOUT_BEING_SEEN" || outcome === "ABSCONDED") {
      if (!String(dispoForm.lastKnownLocation || "").trim()) nextErr.lastKnownLocation = "Last known location is required.";
      if (!String(dispoForm.staffNotified || "").trim()) nextErr.staffNotified = "Notified staff / security is required.";
    } else if (outcome === "DECEASED") {
      if (!String(dispoForm.deathTime || "").trim()) nextErr.deathTime = "Time of pronouncement is required.";
      if (!String(dispoForm.pronouncingDoctor || "").trim()) nextErr.pronouncingDoctor = "Pronouncing physician is required.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitDisposition();
  };

  const validateAndSubmitClinical = () => {
    const nextErr: Record<string, string> = {};
    if (clinicalTab === "vitals") {
      setErrors({});
      onSubmitVitalObs();
      return;
    }
    if (clinicalTab === "note") {
      if (!String(clinicalNoteForm.workingDiagnosis || "").trim()) {
        nextErr.workingDiagnosis = "Working diagnosis is required.";
      }
      if (Object.keys(nextErr).length > 0) return setErrors(nextErr);
      setErrors({});
      onSubmitClinicalNote();
      return;
    }
    if (clinicalTab === "meds") {
      if (!String(medForm.medicationName || "").trim()) nextErr.medicationName = "Medication name is required.";
      if (!String(medForm.dose || "").trim()) nextErr.dose = "Dose is required.";
      if (medForm.isHighAlert && !String(medForm.witnessNurseName || "").trim()) {
        nextErr.witnessNurseName = "Witness nurse name is required for high-alert drugs.";
      }
      if (Object.keys(nextErr).length > 0) return setErrors(nextErr);
      setErrors({});
      onSubmitMedication();
      return;
    }
    if (clinicalTab === "proc") {
      if (!String(procForm.procedureName || "").trim()) nextErr.procedureName = "Procedure name is required.";
      if (Object.keys(nextErr).length > 0) return setErrors(nextErr);
      setErrors({});
      onSubmitProcedure();
      return;
    }
    if (clinicalTab === "referral") {
      if (!String(referralForm.targetDepartment || "").trim()) nextErr.targetDepartment = "Target dept / facility is required.";
      if (!String(referralForm.reason || "").trim()) nextErr.reason = "Clinical referral reason is required.";
      if (Object.keys(nextErr).length > 0) return setErrors(nextErr);
      setErrors({});
      onSubmitReferral();
      return;
    }
    if (clinicalTab === "handover") {
      if (!String(handoverForm.receivingClinician || "").trim()) nextErr.receivingClinician = "Receiving clinician is required.";
      if (!String(handoverForm.situation || "").trim()) nextErr.situation = "Situation (ISBAR) is required.";
      if (Object.keys(nextErr).length > 0) return setErrors(nextErr);
      setErrors({});
      onSubmitHandover();
      return;
    }
    if (clinicalTab === "reconcile") {
      if (!String(reconcileForm.patientId || "").trim()) nextErr.reconcilePatientId = "Verified Patient ID is required.";
      if (Object.keys(nextErr).length > 0) return setErrors(nextErr);
      setErrors({});
      onSubmitReconcile();
      return;
    }
    if (clinicalTab === "billing") {
      if (!String(billingForm.serviceCode || "").trim()) nextErr.serviceCode = "Service code is required.";
      if (!String(billingForm.serviceName || "").trim()) nextErr.serviceName = "Service name is required.";
      if (String(billingForm.amount || "").trim() === "" || Number(billingForm.amount) < 0) {
        nextErr.amount = "Enter a valid amount.";
      }
      if (Object.keys(nextErr).length > 0) return setErrors(nextErr);
      setErrors({});
      onSubmitBilling();
    }
  };

  const summaryName = selectedCase?.patientName || "New ER Intake";
  const summarySub = selectedCase
    ? selectedCase.patientCode || selectedCase.temporaryId || selectedCase.id
    : "Assigning MRN / Temp ID";
  const statusBadge = selectedCase?.triageLevel || formData.priority || "TRIAGE";
  const chipClass =
    String(statusBadge).includes("1") || String(statusBadge).includes("RED")
      ? "bad"
      : String(statusBadge).includes("2") || String(statusBadge).includes("ORANGE") || String(statusBadge).includes("YELLOW")
        ? "warn"
        : "ok";

  const elapsedFormatted = `${String(Math.floor(resusSeconds / 60)).padStart(2, "0")}:${String(resusSeconds % 60).padStart(2, "0")}`;

  return (
    <div
      className="prf-dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="erPrfStepTitle"
      onClick={onClose}
    >
      <div className="prf-sheet er-prf-sheet" onClick={(e) => e.stopPropagation()}>
        {/* Left Rail — Matching PatientRegistrationForm */}
        <aside className="prf-rail" aria-label="Emergency workflow stages">
          <div className="prf-mark">
            <svg viewBox="0 0 34 34" fill="none">
              <rect x="1" y="1" width="32" height="32" rx="8" stroke="#10b981" strokeWidth="1.5" />
              <path d="M14 8h6v6h6v6h-6v6h-6v-6H8v-6h6z" fill="#fff" />
            </svg>
            <div>
              <b>Medilink HMIS</b>
              <small>Emergency (ED)</small>
            </div>
          </div>

          <div className="prf-rule" />

          <ol className="prf-steps">
            {EMERGENCY_FORM_STAGES.map((stage, idx) => {
              const isCurrent = stage.key === modal;
              const disabled = Boolean(stage.requiresCase && !selectedCase);
              return (
                <li key={stage.key}>
                  <button
                    className="prf-step"
                    type="button"
                    disabled={disabled}
                    style={disabled ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => handleStageSwitch(stage.key)}
                  >
                    <span className="prf-num">{idx + 1}</span>
                    <span>
                      <b>{stage.title}</b>
                      <small>{stage.subtitle}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="prf-banner">
            <div style={{ minWidth: 0 }}>
              <small>Active ED case</small>
              <div className="prf-b-name">{summaryName}</div>
            </div>
            <div className="prf-b-line">{summarySub}</div>
            <div className="prf-b-line">
              {selectedCase?.bedLocation || formData.initialBay || "Unassigned bay"}
            </div>
            <span className={`prf-chip ${chipClass}`}>{statusBadge}</span>
          </div>
        </aside>

        {/* Right Main Column */}
        <div className="prf-main">
          <header className="prf-head">
            <div>
              <small>
                {activeStage.title} ({activeIndex + 1}/{EMERGENCY_FORM_STAGES.length})
              </small>
              <h2 id="erPrfStepTitle">{activeStage.heading}</h2>
              <p>{activeStage.description}</p>
            </div>
            <button
              className="prf-x"
              type="button"
              onClick={onClose}
              aria-label="Close emergency form"
            >
              <X size={14} />
            </button>
          </header>

          <div className="prf-body">
            {/* 1. REGISTER & INITIAL TRIAGE */}
            {modal === "register" && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Identity &amp; arrival pathway</h3>
                  <p>Link an existing patient MRN or create a temporary unknown emergency record.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erIdentityType">
                        Identity pathway<span className="prf-req">*</span>
                      </label>
                      <select
                        id="erIdentityType"
                        value={formData.identityType}
                        onChange={(e) => onFormDataChange({ identityType: e.target.value })}
                      >
                        <option value="REGISTERED">Registered Patient (MRN Lookup)</option>
                        <option value="TEMPORARY">Temporary / Unknown Patient</option>
                      </select>
                    </div>

                    {formData.identityType === "REGISTERED" ? (
                      <div className={`prf-field prf-s3 ${errors.patientId ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erPatientId">
                          Patient ID / MRN<span className="prf-req">*</span>
                        </label>
                        <input
                          id="erPatientId"
                          type="text"
                          placeholder="Scan or enter MRN / UUID"
                          value={formData.patientId}
                          onChange={(e) => {
                            onFormDataChange({ patientId: e.target.value });
                            clearError("patientId");
                          }}
                        />
                        <div className="prf-err">{errors.patientId}</div>
                      </div>
                    ) : (
                      <>
                        <div className="prf-field prf-s1">
                          <label className="prf-label" htmlFor="erGender">Est. gender</label>
                          <select
                            id="erGender"
                            value={formData.gender}
                            onChange={(e) => onFormDataChange({ gender: e.target.value })}
                          >
                            <option value="UNKNOWN">Unknown</option>
                            <option value="MALE">Male</option>
                            <option value="FEMALE">Female</option>
                          </select>
                        </div>
                        <div className="prf-field prf-s1">
                          <label className="prf-label" htmlFor="erEstAge">Est. age</label>
                          <input
                            id="erEstAge"
                            type="text"
                            placeholder="~35"
                            value={formData.estimatedAge}
                            onChange={(e) => onFormDataChange({ estimatedAge: e.target.value })}
                          />
                        </div>
                        <div className="prf-field prf-s1">
                          <label className="prf-label" htmlFor="erUnkCat">Category</label>
                          <input
                            id="erUnkCat"
                            type="text"
                            placeholder="Unconscious"
                            value={formData.unknownCategory}
                            onChange={(e) => onFormDataChange({ unknownCategory: e.target.value })}
                          />
                        </div>
                      </>
                    )}

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erPriority">
                        Triage priority<span className="prf-req">*</span>
                      </label>
                      <select
                        id="erPriority"
                        value={formData.priority}
                        onChange={(e) => onFormDataChange({ priority: e.target.value })}
                      >
                        <option value="RED">Red (Resuscitation / Immediate)</option>
                        <option value="ORANGE">Orange (Emergent &lt;10m)</option>
                        <option value="YELLOW">Yellow (Urgent &lt;60m)</option>
                        <option value="GREEN">Green (Non-Urgent)</option>
                        <option value="BLUE">Blue (Minimal)</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erTriageSys">Triage system</label>
                      <select
                        id="erTriageSys"
                        value={formData.triageSystem}
                        onChange={(e) => onFormDataChange({ triageSystem: e.target.value })}
                      >
                        <option value="SATS">SATS (South African)</option>
                        <option value="MTS">MTS (Manchester)</option>
                        <option value="ESI">ESI (Emergency Severity)</option>
                        <option value="CTAS">CTAS (Canadian)</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erArrivalMode">Arrival mode</label>
                      <select
                        id="erArrivalMode"
                        value={formData.modeOfArrival}
                        onChange={(e) => onFormDataChange({ modeOfArrival: e.target.value })}
                      >
                        <option value="AMBULANCE">Ambulance Dispatch</option>
                        <option value="WALK_IN">Walk-in</option>
                        <option value="POLICE">Police Escort</option>
                        <option value="REFERRAL">Inter-facility Referral</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erInitialBay">Initial ED bay</label>
                      <select
                        id="erInitialBay"
                        value={formData.initialBay}
                        onChange={(e) => onFormDataChange({ initialBay: e.target.value })}
                      >
                        {edBays.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erMechanism">Mechanism of injury</label>
                      <input
                        id="erMechanism"
                        type="text"
                        placeholder="e.g. RTA, fall, assault, medical"
                        value={formData.mechanismOfInjury}
                        onChange={(e) => onFormDataChange({ mechanismOfInjury: e.target.value })}
                      />
                    </div>

                    <div className={`prf-field prf-s6 ${errors.chiefComplaint ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="erChiefComplaint">
                        Chief complaint<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="erChiefComplaint"
                        placeholder="Primary emergency presenting symptom or deterioration trigger"
                        value={formData.chiefComplaint}
                        onChange={(e) => {
                          onFormDataChange({ chiefComplaint: e.target.value });
                          clearError("chiefComplaint");
                        }}
                      />
                      <div className="prf-err">{errors.chiefComplaint}</div>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Baseline vital signs &amp; neurology</h3>
                  <p>Capture initial physiological observations at arrival.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erTemp">Temperature (°C)</label>
                      <input
                        id="erTemp"
                        type="number"
                        step="0.1"
                        placeholder="37.0"
                        value={formData.temperatureC}
                        onChange={(e) => onFormDataChange({ temperatureC: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erPulse">Pulse (bpm)</label>
                      <input
                        id="erPulse"
                        type="number"
                        placeholder="82"
                        value={formData.pulseBpm}
                        onChange={(e) => onFormDataChange({ pulseBpm: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erBp">Blood pressure (mmHg)</label>
                      <input
                        id="erBp"
                        type="text"
                        placeholder="120/80"
                        value={formData.bloodPressure}
                        onChange={(e) => onFormDataChange({ bloodPressure: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erSpo2">SpO₂ (%)</label>
                      <input
                        id="erSpo2"
                        type="number"
                        min="0"
                        max="100"
                        placeholder="98"
                        value={formData.spo2}
                        onChange={(e) => onFormDataChange({ spo2: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erRr">Resp rate (/min)</label>
                      <input
                        id="erRr"
                        type="number"
                        placeholder="18"
                        value={formData.respiratoryRate}
                        onChange={(e) => onFormDataChange({ respiratoryRate: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erPain">Pain score (0–10)</label>
                      <input
                        id="erPain"
                        type="number"
                        min="0"
                        max="10"
                        placeholder="0–10"
                        value={formData.painScore}
                        onChange={(e) => onFormDataChange({ painScore: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erAvpu">AVPU status</label>
                      <select
                        id="erAvpu"
                        value={formData.avpu}
                        onChange={(e) => onFormDataChange({ avpu: e.target.value })}
                      >
                        <option value="Alert">Alert (A)</option>
                        <option value="Voice">Responsive to Voice (V)</option>
                        <option value="Pain">Responsive to Pain (P)</option>
                        <option value="Unresponsive">Unresponsive (U)</option>
                      </select>
                    </div>
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erGcs">GCS total (3–15)</label>
                      <input
                        id="erGcs"
                        type="number"
                        min="3"
                        max="15"
                        value={formData.gcsTotal}
                        onChange={(e) => onFormDataChange({ gcsTotal: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erIntakeNotes">Triage / intake notes</label>
                      <textarea
                        id="erIntakeNotes"
                        placeholder="Additional handover notes from EMS, escort, or triage nurse"
                        value={formData.notes}
                        onChange={(e) => onFormDataChange({ notes: e.target.value })}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* Fallback when a case-specific stage is active without a selected case */}
            {["resus", "trauma", "stat", "bay", "clinical", "disposition"].includes(modal) && !selectedCase && (
              <div className="prf-panel">
                <div className="prf-note warn" style={{ marginBottom: "12px" }}>
                  <b>No active emergency case selected</b>
                  <span>Select an emergency patient from the live board first, or register a new emergency arrival to open {activeStage.title}.</span>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", paddingTop: "4px" }}>
                  <button
                    type="button"
                    className="prf-btn pri"
                    onClick={() => handleStageSwitch("register")}
                  >
                    Open Intake &amp; Triage
                  </button>
                  <button type="button" className="prf-btn ghost" onClick={onClose}>
                    Close &amp; Select Case
                  </button>
                </div>
              </div>
            )}

            {/* 2. RESUSCITATION TIMELINE */}
            {modal === "resus" && selectedCase && (
              <div className="prf-panel">
                <div className="prf-note warn" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                  <div>
                    <b>Elapsed Resuscitation Timer: {elapsedFormatted}</b>
                    <span>{resusTimerActive ? "Timer running — log each cycle, shock, or drug immediately." : "Timer paused — press Start Timer to begin tracking."}</span>
                  </div>
                  <button
                    type="button"
                    className={`prf-btn prf-btn-sm ${resusTimerActive ? "" : "pri"}`}
                    onClick={onToggleResusTimer}
                  >
                    {resusTimerActive ? "Pause Timer" : "Start Timer"}
                  </button>
                </div>

                <section className="prf-group" style={{ paddingTop: "6px" }}>
                  <h3>Log resuscitation milestone</h3>
                  <p>Each event is timestamped with the active elapsed timer.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erResusType">Milestone event type</label>
                      <select
                        id="erResusType"
                        value={resusForm.eventType}
                        onChange={(e) => onResusFormChange({ eventType: e.target.value })}
                      >
                        <option value="CPR_CYCLE_START">CPR Cycle Started (2 min)</option>
                        <option value="CPR_CYCLE_STOP">CPR Cycle Completed / Rhythm Check</option>
                        <option value="DEFIBRILLATION">Defibrillation Delivered</option>
                        <option value="EPINEPHRINE_1MG">Epinephrine 1mg IV/IO</option>
                        <option value="AMIODARONE_300MG">Amiodarone 300mg IV/IO</option>
                        <option value="AIRWAY_INTUBATION">Endotracheal Intubation (ETT)</option>
                        <option value="AIRWAY_BVM">Bag-Valve-Mask Ventilation</option>
                        <option value="VASCULAR_ACCESS">IV / Intraosseous (IO) Access</option>
                        <option value="FLUID_BLOOD_BOLUS">Normal Saline / Packed RBCs Bolus</option>
                        <option value="ROSC_ACHIEVED">ROSC Achieved (Return of Spontaneous Circulation)</option>
                      </select>
                    </div>

                    {resusForm.eventType === "DEFIBRILLATION" && (
                      <>
                        <div className="prf-field prf-s3">
                          <label className="prf-label" htmlFor="erResusJoules">Energy (Joules)</label>
                          <select
                            id="erResusJoules"
                            value={resusForm.dose}
                            onChange={(e) => onResusFormChange({ dose: e.target.value })}
                          >
                            <option value="200J Biphasic">200 Joules (Biphasic)</option>
                            <option value="150J Biphasic">150 Joules (Biphasic)</option>
                            <option value="360J Monophasic">360 Joules (Monophasic)</option>
                          </select>
                        </div>
                        <div className="prf-field prf-s3">
                          <label className="prf-label" htmlFor="erResusRhythm">Cardiac rhythm</label>
                          <select
                            id="erResusRhythm"
                            value={resusForm.rhythm}
                            onChange={(e) => onResusFormChange({ rhythm: e.target.value })}
                          >
                            <option value="VF">Ventricular Fibrillation (VF)</option>
                            <option value="pVT">Pulseless VT (pVT)</option>
                            <option value="PEA">PEA</option>
                            <option value="Asystole">Asystole</option>
                          </select>
                        </div>
                      </>
                    )}

                    {(resusForm.eventType === "EPINEPHRINE_1MG" || resusForm.eventType === "AMIODARONE_300MG") && (
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erResusDose">Dose &amp; route</label>
                        <input
                          id="erResusDose"
                          type="text"
                          value={resusForm.dose || (resusForm.eventType === "EPINEPHRINE_1MG" ? "1mg IV push + 20ml flush" : "300mg IV")}
                          onChange={(e) => onResusFormChange({ dose: e.target.value })}
                        />
                      </div>
                    )}

                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erResusNotes">Clinical notes / response</label>
                      <textarea
                        id="erResusNotes"
                        placeholder="Patient reaction, ETCO₂ value, pupillary response..."
                        value={resusForm.notes}
                        onChange={(e) => onResusFormChange({ notes: e.target.value })}
                      />
                    </div>

                    <div className="prf-field prf-s6">
                      <label className="prf-check">
                        <input
                          type="checkbox"
                          checked={Boolean(resusForm.rosc)}
                          onChange={(e) => onResusFormChange({ rosc: e.target.checked })}
                        />
                        <span>Palpable Carotid Pulse Detected (ROSC Achieved)</span>
                      </label>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Timestamped event log ({resusEvents.length})</h3>
                  {resusEvents.length === 0 ? (
                    <p className="prf-empty">No resuscitation events logged yet.</p>
                  ) : (
                    resusEvents.map((evt, idx) => (
                      <div key={idx} className="prf-contact">
                        <div className="prf-contact-h">
                          <span>{evt.eventType}</span>
                          <span>{evt.elapsedTime}</span>
                        </div>
                        {evt.dose ? <div style={{ fontSize: "12px" }}>Dose: {evt.dose} ({evt.rhythm})</div> : null}
                        {evt.notes ? <div style={{ fontSize: "12px", color: "var(--muted)" }}>{evt.notes}</div> : null}
                        {evt.rosc ? <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--ok)" }}>ROSC Achieved</div> : null}
                      </div>
                    ))
                  )}
                </section>
              </div>
            )}

            {/* 3. TRAUMA & ISS CALCULATOR */}
            {modal === "trauma" && selectedCase && (
              <div className="prf-panel">
                <div className="prf-note" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <div>
                    <b>Calculated Injury Severity Score (ISS): {calculatedIss}</b>
                    <span>Computed automatically from the 3 highest AIS region scores.</span>
                  </div>
                  <span
                    className="prf-chip"
                    style={{ background: issSeverityLabel.color, color: "#fff", marginTop: 0 }}
                  >
                    {issSeverityLabel.text}
                  </span>
                </div>

                <section className="prf-group" style={{ paddingTop: "6px" }}>
                  <h3>Mechanism &amp; anatomical AIS scores (0–6)</h3>
                  <p>Select the highest injury severity in each body region.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erTraumaMech">Mechanism of injury</label>
                      <select
                        id="erTraumaMech"
                        value={traumaForm.mechanism}
                        onChange={(e) => onTraumaFormChange({ mechanism: e.target.value })}
                      >
                        <option value="RTA_HIGH_SPEED">Motor Vehicle Crash (High Speed / Rollover)</option>
                        <option value="RTA_PEDESTRIAN">Pedestrian vs Automobile</option>
                        <option value="FALL_FROM_HEIGHT">Fall from Height (&gt; 3 meters)</option>
                        <option value="ASSAULT_BLUNT">Blunt Force Assault</option>
                        <option value="GUNSHOT_PENETRATING">Penetrating Trauma / Gunshot Wound</option>
                        <option value="STAB_WOUND">Penetrating Trauma / Stab Wound</option>
                        <option value="CRUSH_INDUSTRIAL">Industrial / Crush Injury</option>
                        <option value="BLAST_BURN">Thermal / Chemical / Blast Injury</option>
                      </select>
                    </div>

                    {[
                      { label: "Head & neck", key: "headAis" },
                      { label: "Face", key: "faceAis" },
                      { label: "Chest / thorax", key: "chestAis" },
                      { label: "Abdomen / pelvic contents", key: "abdomenAis" },
                      { label: "Extremities / pelvis", key: "extremitiesAis" },
                      { label: "External / burn", key: "externalAis" },
                    ].map((field) => (
                      <div key={field.key} className="prf-field prf-s2">
                        <label className="prf-label" htmlFor={`er_${field.key}`}>{field.label}</label>
                        <select
                          id={`er_${field.key}`}
                          value={traumaForm[field.key]}
                          onChange={(e) => onTraumaFormChange({ [field.key]: Number(e.target.value) })}
                        >
                          <option value="0">0 - No Injury</option>
                          <option value="1">1 - Minor</option>
                          <option value="2">2 - Moderate</option>
                          <option value="3">3 - Serious</option>
                          <option value="4">4 - Severe</option>
                          <option value="5">5 - Critical</option>
                          <option value="6">6 - Maximal (Fatal)</option>
                        </select>
                      </div>
                    ))}

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erBloodLoss">Estimated blood loss (mL)</label>
                      <input
                        id="erBloodLoss"
                        type="text"
                        placeholder="e.g. 500 mL"
                        value={traumaForm.bloodLoss}
                        onChange={(e) => onTraumaFormChange({ bloodLoss: e.target.value })}
                      />
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Medico-legal / police case data</h3>
                  <p>Required for road traffic accidents, assaults, and forensic documentation.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erPoliceStation">Police station</label>
                      <input
                        id="erPoliceStation"
                        type="text"
                        placeholder="e.g. Central Police"
                        value={traumaForm.policeStation}
                        onChange={(e) => onTraumaFormChange({ policeStation: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erOfficerName">Officer name / no.</label>
                      <input
                        id="erOfficerName"
                        type="text"
                        placeholder="e.g. Cpl. Mwangi"
                        value={traumaForm.officerName}
                        onChange={(e) => onTraumaFormChange({ officerName: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erObNo">OB number</label>
                      <input
                        id="erObNo"
                        type="text"
                        placeholder="e.g. OB 42/23/12/2026"
                        value={traumaForm.obNumber}
                        onChange={(e) => onTraumaFormChange({ obNumber: e.target.value })}
                      />
                    </div>
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erTraumaNotes">Trauma notes</label>
                      <textarea
                        id="erTraumaNotes"
                        placeholder="Primary & secondary survey findings, immobilization, bleeding control"
                        value={traumaForm.notes}
                        onChange={(e) => onTraumaFormChange({ notes: e.target.value })}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 4. STAT ORDER */}
            {modal === "stat" && selectedCase && (
              <div className="prf-panel">
                <div className="prf-note warn" style={{ marginBottom: "12px" }}>
                  <b>Immediate Priority Bypass</b>
                  <span>STAT orders bypass regular queues and alert on-duty receiving staff immediately.</span>
                </div>

                <section className="prf-group" style={{ paddingTop: "6px" }}>
                  <h3>Protocol &amp; receiving department</h3>
                  <p>Select a pre-configured emergency bundle or specify a custom STAT order.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erStatDept">Target department<span className="prf-req">*</span></label>
                      <select
                        id="erStatDept"
                        value={statForm.serviceType}
                        onChange={(e) => onStatFormChange({ serviceType: e.target.value })}
                      >
                        <option value="LABORATORY">Emergency Laboratory (STAT)</option>
                        <option value="RADIOLOGY">Emergency Imaging / Radiology (STAT)</option>
                        <option value="PHARMACY">Emergency Pharmacy / Crash Cart</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="erStatPreset">Emergency protocol preset</label>
                      <select
                        id="erStatPreset"
                        value={statForm.testPreset}
                        onChange={(e) => {
                          const val = e.target.value;
                          onStatFormChange({
                            testPreset: val,
                            orderDetails: STAT_PRESETS[val] || "Custom STAT order",
                          });
                          clearError("orderDetails");
                        }}
                      >
                        <option value="ABG_LACTATE">ABG + Lactate + Electrolytes</option>
                        <option value="STAT_CARDIAC">STAT Cardiac Panel (Troponin + ECG + D-Dimer)</option>
                        <option value="TRAUMA_PANEL">Trauma Panel (Crossmatch 4U PRBC, CBC, Coag)</option>
                        <option value="EFAST_US">Bedside eFAST Ultrasound</option>
                        <option value="PORTABLE_CXR">STAT Portable CXR &amp; Pelvis X-Ray</option>
                        <option value="PAN_SCAN_CT">Polytrauma Whole-Body CT Pan-Scan</option>
                      </select>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.orderDetails ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="erStatDetails">
                        Order description<span className="prf-req">*</span>
                      </label>
                      <input
                        id="erStatDetails"
                        type="text"
                        value={statForm.orderDetails}
                        onChange={(e) => {
                          onStatFormChange({ orderDetails: e.target.value });
                          clearError("orderDetails");
                        }}
                      />
                      <div className="prf-err">{errors.orderDetails}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.clinicalNotes ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="erStatNotes">
                        Clinical indication / emergency justification<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="erStatNotes"
                        value={statForm.clinicalNotes}
                        onChange={(e) => {
                          onStatFormChange({ clinicalNotes: e.target.value });
                          clearError("clinicalNotes");
                        }}
                      />
                      <div className="prf-err">{errors.clinicalNotes}</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 5. BAY TRANSFER */}
            {modal === "bay" && selectedCase && (
              <div className="prf-panel">
                <div className="prf-note" style={{ marginBottom: "12px" }}>
                  <b>Current location: {selectedCase.bedLocation || "Unassigned"}</b>
                  <span>Transferring updates the live ED Bay Tracker Board immediately.</span>
                </div>
                <section className="prf-group" style={{ paddingTop: "6px" }}>
                  <h3>Target bay &amp; reason</h3>
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erTargetBay">Target ED bay<span className="prf-req">*</span></label>
                      <select
                        id="erTargetBay"
                        value={transferBay}
                        onChange={(e) => onTransferBayChange(e.target.value)}
                      >
                        {edBays.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erTransferNotes">Transfer reason / notes</label>
                      <textarea
                        id="erTransferNotes"
                        placeholder="e.g. Stepped down from Resus to Observation after stabilization"
                        value={transferNotes}
                        onChange={(e) => onTransferNotesChange(e.target.value)}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 6. CLINICAL CARE HUB */}
            {modal === "clinical" && selectedCase && (
              <div className="prf-panel">
                <div className="prf-tags" style={{ marginTop: "8px", marginBottom: "12px" }}>
                  {CLINICAL_TABS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      className={`prf-tag ${clinicalTab === t.key ? "active" : ""}`}
                      onClick={() => {
                        setErrors({});
                        onClinicalTabChange(t.key);
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {clinicalTab === "vitals" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <h3>Serial vital signs &amp; acuity reassessment</h3>
                    <p>Record updated observations and optionally escalate or de-escalate triage acuity.</p>
                    <div className="prf-fields">
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVSys">Systolic BP (mmHg)</label>
                        <input id="erVSys" type="number" placeholder="120" value={vitalObsForm.systolicBp} onChange={(e) => onVitalObsFormChange({ systolicBp: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVDia">Diastolic BP (mmHg)</label>
                        <input id="erVDia" type="number" placeholder="80" value={vitalObsForm.diastolicBp} onChange={(e) => onVitalObsFormChange({ diastolicBp: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVPulse">Pulse (bpm)</label>
                        <input id="erVPulse" type="number" placeholder="80" value={vitalObsForm.pulseRate} onChange={(e) => onVitalObsFormChange({ pulseRate: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVRr">Resp rate (/min)</label>
                        <input id="erVRr" type="number" placeholder="18" value={vitalObsForm.respiratoryRate} onChange={(e) => onVitalObsFormChange({ respiratoryRate: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVTemp">Temperature (°C)</label>
                        <input id="erVTemp" type="number" step="0.1" placeholder="37.0" value={vitalObsForm.temperature} onChange={(e) => onVitalObsFormChange({ temperature: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVSpo2">SpO₂ (%)</label>
                        <input id="erVSpo2" type="number" placeholder="98" value={vitalObsForm.oxygenSaturation} onChange={(e) => onVitalObsFormChange({ oxygenSaturation: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVGcs">GCS (3–15)</label>
                        <input id="erVGcs" type="number" min="3" max="15" placeholder="15" value={vitalObsForm.gcs} onChange={(e) => onVitalObsFormChange({ gcs: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVAvpu">AVPU status</label>
                        <select id="erVAvpu" value={vitalObsForm.disabilityAvpu} onChange={(e) => onVitalObsFormChange({ disabilityAvpu: e.target.value })}>
                          <option value="Alert">Alert</option>
                          <option value="Voice">Voice</option>
                          <option value="Pain">Pain</option>
                          <option value="Unresponsive">Unresponsive</option>
                        </select>
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erVPain">Pain scale (0–10)</label>
                        <input id="erVPain" type="number" min="0" max="10" placeholder="0–10" value={vitalObsForm.painScale} onChange={(e) => onVitalObsFormChange({ painScale: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erVAcuity">Revised acuity level</label>
                        <select id="erVAcuity" value={vitalObsForm.revisedAcuity} onChange={(e) => onVitalObsFormChange({ revisedAcuity: e.target.value })}>
                          <option value="">Routine Observation (Keep Acuity)</option>
                          <option value="LEVEL_1">Reassign: LEVEL_1 (RED Resus)</option>
                          <option value="LEVEL_2">Reassign: LEVEL_2 (ORANGE)</option>
                          <option value="LEVEL_3">Reassign: LEVEL_3 (YELLOW)</option>
                          <option value="LEVEL_4">Reassign: LEVEL_4 (GREEN)</option>
                          <option value="LEVEL_5">Reassign: LEVEL_5 (BLUE)</option>
                        </select>
                      </div>
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erVNotes">Observation / deterioration notes</label>
                        <textarea id="erVNotes" value={vitalObsForm.notes} onChange={(e) => onVitalObsFormChange({ notes: e.target.value })} />
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "note" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <h3>Emergency clinical assessment note</h3>
                    <div className="prf-fields">
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erNoteSurvey">Primary survey (ABCDE)</label>
                        <textarea id="erNoteSurvey" value={clinicalNoteForm.primarySurvey} onChange={(e) => onClinicalNoteFormChange({ primarySurvey: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s3">
                        <label className="prf-label" htmlFor="erNoteHpi">History of presenting illness</label>
                        <textarea id="erNoteHpi" value={clinicalNoteForm.historyPresentIllness} onChange={(e) => onClinicalNoteFormChange({ historyPresentIllness: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s3">
                        <label className="prf-label" htmlFor="erNoteExam">Physical examination</label>
                        <textarea id="erNoteExam" value={clinicalNoteForm.physicalExam} onChange={(e) => onClinicalNoteFormChange({ physicalExam: e.target.value })} />
                      </div>
                      <div className={`prf-field prf-s6 ${errors.workingDiagnosis ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erNoteDx">Working diagnosis<span className="prf-req">*</span></label>
                        <input
                          id="erNoteDx"
                          type="text"
                          value={clinicalNoteForm.workingDiagnosis}
                          onChange={(e) => {
                            onClinicalNoteFormChange({ workingDiagnosis: e.target.value });
                            clearError("workingDiagnosis");
                          }}
                        />
                        <div className="prf-err">{errors.workingDiagnosis}</div>
                      </div>
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erNotePlan">Acute management plan</label>
                        <textarea id="erNotePlan" value={clinicalNoteForm.plan} onChange={(e) => onClinicalNoteFormChange({ plan: e.target.value })} />
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "meds" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <h3>ED medication &amp; MAR action</h3>
                    <div className="prf-fields">
                      <div className={`prf-field prf-s3 ${errors.medicationName ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erMedName">Medication name<span className="prf-req">*</span></label>
                        <input id="erMedName" type="text" value={medForm.medicationName} onChange={(e) => { onMedFormChange({ medicationName: e.target.value }); clearError("medicationName"); }} />
                        <div className="prf-err">{errors.medicationName}</div>
                      </div>
                      <div className={`prf-field prf-s3 ${errors.dose ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erMedDose">Dose<span className="prf-req">*</span></label>
                        <input id="erMedDose" type="text" placeholder="e.g. 1g STAT" value={medForm.dose} onChange={(e) => { onMedFormChange({ dose: e.target.value }); clearError("dose"); }} />
                        <div className="prf-err">{errors.dose}</div>
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erMedRoute">Route</label>
                        <input id="erMedRoute" type="text" placeholder="IV / IM / PO" value={medForm.route} onChange={(e) => onMedFormChange({ route: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erMedStatus">Status</label>
                        <select id="erMedStatus" value={medForm.status} onChange={(e) => onMedFormChange({ status: e.target.value })}>
                          <option value="ADMINISTERED">ADMINISTERED</option>
                          <option value="ORDERED">ORDERED (Prescribed)</option>
                          <option value="DISPENSED">DISPENSED</option>
                          <option value="WITHHELD">WITHHELD</option>
                          <option value="REFUSED">REFUSED</option>
                          <option value="NOT_ADMINISTERED">NOT_ADMINISTERED</option>
                        </select>
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erMedRxId">Prescription ID</label>
                        <input id="erMedRxId" type="text" placeholder="Optional MAR link" value={medForm.prescriptionId} onChange={(e) => onMedFormChange({ prescriptionId: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s3">
                        <label className="prf-check">
                          <input type="checkbox" checked={Boolean(medForm.allergiesChecked)} onChange={(e) => onMedFormChange({ allergiesChecked: e.target.checked })} />
                          <span>Allergies verified before administration</span>
                        </label>
                      </div>
                      <div className="prf-field prf-s3">
                        <label className="prf-check">
                          <input type="checkbox" checked={Boolean(medForm.isHighAlert)} onChange={(e) => onMedFormChange({ isHighAlert: e.target.checked })} />
                          <span>High-alert medication (requires witness)</span>
                        </label>
                      </div>
                      {medForm.isHighAlert && (
                        <div className={`prf-field prf-s6 ${errors.witnessNurseName ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erMedWitness">Witness nurse<span className="prf-req">*</span></label>
                          <input id="erMedWitness" type="text" value={medForm.witnessNurseName} onChange={(e) => { onMedFormChange({ witnessNurseName: e.target.value }); clearError("witnessNurseName"); }} />
                          <div className="prf-err">{errors.witnessNurseName}</div>
                        </div>
                      )}
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erMedReason">Reason (withheld / refused / allergy override)</label>
                        <input id="erMedReason" type="text" value={medForm.reason} onChange={(e) => onMedFormChange({ reason: e.target.value, allergyOverrideReason: e.target.value })} />
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "proc" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <h3>Emergency procedure log</h3>
                    <div className="prf-fields">
                      <div className={`prf-field prf-s3 ${errors.procedureName ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erProcName">Procedure name<span className="prf-req">*</span></label>
                        <input id="erProcName" type="text" placeholder="e.g. Chest Tube, Intubation, Suturing" value={procForm.procedureName} onChange={(e) => { onProcFormChange({ procedureName: e.target.value }); clearError("procedureName"); }} />
                        <div className="prf-err">{errors.procedureName}</div>
                      </div>
                      <div className="prf-field prf-s3">
                        <label className="prf-label" htmlFor="erProcInd">Clinical indication</label>
                        <input id="erProcInd" type="text" value={procForm.indication} onChange={(e) => onProcFormChange({ indication: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erProcFindings">Findings &amp; immediate response</label>
                        <textarea id="erProcFindings" value={procForm.findings} onChange={(e) => onProcFormChange({ findings: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erProcComp">Complications</label>
                        <input id="erProcComp" type="text" value={procForm.complications} onChange={(e) => onProcFormChange({ complications: e.target.value })} />
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "referral" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <h3>Emergency specialist / external referral</h3>
                    <div className="prf-fields">
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erRefType">Referral type</label>
                        <select id="erRefType" value={referralForm.referralType} onChange={(e) => onReferralFormChange({ referralType: e.target.value })}>
                          <option value="INTERNAL_SPECIALIST">Internal Specialist Consult</option>
                          <option value="EXTERNAL_FACILITY">External Hospital Transfer</option>
                        </select>
                      </div>
                      <div className={`prf-field prf-s2 ${errors.targetDepartment ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erRefDept">Target dept / facility<span className="prf-req">*</span></label>
                        <input id="erRefDept" type="text" value={referralForm.targetDepartment} onChange={(e) => { onReferralFormChange({ targetDepartment: e.target.value }); clearError("targetDepartment"); }} />
                        <div className="prf-err">{errors.targetDepartment}</div>
                      </div>
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="erRefUrg">Urgency</label>
                        <select id="erRefUrg" value={referralForm.urgency} onChange={(e) => onReferralFormChange({ urgency: e.target.value })}>
                          <option value="STAT">STAT Immediate</option>
                          <option value="URGENT">URGENT</option>
                        </select>
                      </div>
                      <div className={`prf-field prf-s6 ${errors.reason ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erRefReason">Clinical reason &amp; questions<span className="prf-req">*</span></label>
                        <textarea id="erRefReason" value={referralForm.reason} onChange={(e) => { onReferralFormChange({ reason: e.target.value }); clearError("reason"); }} />
                        <div className="prf-err">{errors.reason}</div>
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "handover" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <h3>Structured ISBAR handover</h3>
                    <div className="prf-fields">
                      <div className="prf-field prf-s3">
                        <label className="prf-label" htmlFor="erHoType">Handover type</label>
                        <select id="erHoType" value={handoverForm.handoverType} onChange={(e) => onHandoverFormChange({ handoverType: e.target.value })}>
                          <option value="SHIFT_CHANGE">ED Shift Handover</option>
                          <option value="WARD_TRANSFER">ED to Inpatient Ward</option>
                          <option value="OT_TRANSFER">ED to Operating Theatre</option>
                          <option value="AMBULANCE_EMS">EMS / Paramedic Handover</option>
                        </select>
                      </div>
                      <div className={`prf-field prf-s3 ${errors.receivingClinician ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erHoRec">Receiving clinician / dept<span className="prf-req">*</span></label>
                        <input id="erHoRec" type="text" value={handoverForm.receivingClinician} onChange={(e) => { onHandoverFormChange({ receivingClinician: e.target.value }); clearError("receivingClinician"); }} />
                        <div className="prf-err">{errors.receivingClinician}</div>
                      </div>
                      <div className={`prf-field prf-s6 ${errors.situation ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erHoS">Situation (S)<span className="prf-req">*</span></label>
                        <textarea id="erHoS" value={handoverForm.situation} onChange={(e) => { onHandoverFormChange({ situation: e.target.value }); clearError("situation"); }} />
                        <div className="prf-err">{errors.situation}</div>
                      </div>
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="erHoB">Background (B)</label>
                        <textarea id="erHoB" value={handoverForm.background} onChange={(e) => onHandoverFormChange({ background: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s3">
                        <label className="prf-label" htmlFor="erHoA">Assessment (A)</label>
                        <textarea id="erHoA" value={handoverForm.assessment} onChange={(e) => onHandoverFormChange({ assessment: e.target.value })} />
                      </div>
                      <div className="prf-field prf-s3">
                        <label className="prf-label" htmlFor="erHoR">Recommendation (R)</label>
                        <textarea id="erHoR" value={handoverForm.recommendation} onChange={(e) => onHandoverFormChange({ recommendation: e.target.value })} />
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "reconcile" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <div className="prf-note warn" style={{ marginBottom: "12px" }}>
                      <b>Unknown Patient Identity Reconciliation</b>
                      <span>Links temporary record ({selectedCase.temporaryId || selectedCase.id}) to verified Patient Registry ID without losing notes, orders, or bills.</span>
                    </div>
                    <div className="prf-fields">
                      <div className={`prf-field prf-s6 ${errors.reconcilePatientId ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erRecPid">Verified Patient ID<span className="prf-req">*</span></label>
                        <input id="erRecPid" type="text" value={reconcileForm.patientId} onChange={(e) => { onReconcileFormChange({ patientId: e.target.value }); clearError("reconcilePatientId"); }} />
                        <div className="prf-err">{errors.reconcilePatientId}</div>
                      </div>
                      <div className="prf-field prf-s6">
                        <label className="prf-check">
                          <input type="checkbox" checked={Boolean(reconcileForm.confirmOverwrite)} onChange={(e) => onReconcileFormChange({ confirmOverwrite: e.target.checked })} />
                          <span>Confirm overwrite if non-temporary patient was already linked</span>
                        </label>
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "billing" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <div className="prf-note" style={{ marginBottom: "12px" }}>
                      <b>Idempotent ED Charge Capture</b>
                      <span>Tied to Service Code + Emergency Case ID. Never blocks urgent life-saving care.</span>
                    </div>
                    <div className="prf-fields">
                      <div className={`prf-field prf-s2 ${errors.serviceCode ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erBillCode">Service code<span className="prf-req">*</span></label>
                        <input id="erBillCode" type="text" value={billingForm.serviceCode} onChange={(e) => { onBillingFormChange({ serviceCode: e.target.value }); clearError("serviceCode"); }} />
                        <div className="prf-err">{errors.serviceCode}</div>
                      </div>
                      <div className={`prf-field prf-s2 ${errors.serviceName ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erBillName">Service name<span className="prf-req">*</span></label>
                        <input id="erBillName" type="text" value={billingForm.serviceName} onChange={(e) => { onBillingFormChange({ serviceName: e.target.value }); clearError("serviceName"); }} />
                        <div className="prf-err">{errors.serviceName}</div>
                      </div>
                      <div className={`prf-field prf-s2 ${errors.amount ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="erBillAmt">Amount (KES)<span className="prf-req">*</span></label>
                        <input id="erBillAmt" type="number" min="0" value={billingForm.amount} onChange={(e) => { onBillingFormChange({ amount: e.target.value }); clearError("amount"); }} />
                        <div className="prf-err">{errors.amount}</div>
                      </div>
                    </div>
                  </section>
                )}

                {clinicalTab === "timeline" && (
                  <section className="prf-group" style={{ paddingTop: "4px" }}>
                    <h3>ED case audit timeline ({caseTimeline.length})</h3>
                    {caseTimeline.length === 0 ? (
                      <p className="prf-empty">No timeline entries recorded yet.</p>
                    ) : (
                      caseTimeline.map((item, idx) => (
                        <div key={idx} className="prf-contact">
                          <div className="prf-contact-h">
                            <span>{item.type}</span>
                            <span>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ""}</span>
                          </div>
                          <pre style={{ margin: 0, fontSize: "11px", color: "var(--muted)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                            {JSON.stringify(item.data, null, 2)}
                          </pre>
                        </div>
                      ))
                    )}
                  </section>
                )}
              </div>
            )}

            {/* 7. FORMAL DISPOSITION */}
            {modal === "disposition" && selectedCase && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Outcome &amp; disposition details</h3>
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erDispoOutcome">Formal outcome disposition<span className="prf-req">*</span></label>
                      <select
                        id="erDispoOutcome"
                        value={dispoForm.outcome}
                        onChange={(e) => {
                          onDispoFormChange({ outcome: e.target.value });
                          setErrors({});
                        }}
                      >
                        <option value="DISCHARGED">Discharged Home (Routine / Follow-up)</option>
                        <option value="UNDER_OBSERVATION">Short-Stay ED Observation (Active Bay Retained)</option>
                        <option value="ADMITTED">Admitted to Inpatient Ward</option>
                        <option value="TRANSFERRED_TO_ICU">Transferred to Intensive Care Unit (ICU)</option>
                        <option value="TRANSFERRED_TO_OT">Emergency Transfer to Operating Theatre</option>
                        <option value="REFERRED">External Referral / Inter-Hospital Transfer</option>
                        <option value="LEFT_WITHOUT_BEING_SEEN">Left Without Being Seen (LWBS)</option>
                        <option value="ABSCONDED">Patient Absconded from Care</option>
                        <option value="DECEASED">Pronounced Deceased / Mortuary Transfer</option>
                      </select>
                    </div>

                    {dispoForm.outcome === "DISCHARGED" && (
                      <>
                        <div className={`prf-field prf-s6 ${errors.finalDiagnosis ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoDx">Final diagnosis<span className="prf-req">*</span></label>
                          <input id="erDispoDx" type="text" value={dispoForm.finalDiagnosis} onChange={(e) => { onDispoFormChange({ finalDiagnosis: e.target.value }); clearError("finalDiagnosis"); }} />
                          <div className="prf-err">{errors.finalDiagnosis}</div>
                        </div>
                        <div className={`prf-field prf-s6 ${errors.treatmentProvided ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoTx">Treatment summary &amp; meds<span className="prf-req">*</span></label>
                          <textarea id="erDispoTx" value={dispoForm.treatmentProvided} onChange={(e) => { onDispoFormChange({ treatmentProvided: e.target.value }); clearError("treatmentProvided"); }} />
                          <div className="prf-err">{errors.treatmentProvided}</div>
                        </div>
                        <div className={`prf-field prf-s6 ${errors.returnPrecautions ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoRet">Red-flag return precautions<span className="prf-req">*</span></label>
                          <input id="erDispoRet" type="text" value={dispoForm.returnPrecautions} onChange={(e) => { onDispoFormChange({ returnPrecautions: e.target.value }); clearError("returnPrecautions"); }} />
                          <div className="prf-err">{errors.returnPrecautions}</div>
                        </div>
                      </>
                    )}

                    {(dispoForm.outcome === "ADMITTED" ||
                      dispoForm.outcome === "TRANSFERRED_TO_ICU" ||
                      dispoForm.outcome === "TRANSFERRED_TO_OT") && (
                      <>
                        <div className={`prf-field prf-s3 ${errors.destinationWard ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoWard">Destination ward / unit<span className="prf-req">*</span></label>
                          <input id="erDispoWard" type="text" value={dispoForm.destinationWard} onChange={(e) => { onDispoFormChange({ destinationWard: e.target.value }); clearError("destinationWard"); }} />
                          <div className="prf-err">{errors.destinationWard}</div>
                        </div>
                        <div className={`prf-field prf-s3 ${errors.responsibleClinician ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoDoc">Accepting clinician<span className="prf-req">*</span></label>
                          <input id="erDispoDoc" type="text" value={dispoForm.responsibleClinician} onChange={(e) => { onDispoFormChange({ responsibleClinician: e.target.value }); clearError("responsibleClinician"); }} />
                          <div className="prf-err">{errors.responsibleClinician}</div>
                        </div>
                        <div className="prf-field prf-s3">
                          <label className="prf-label" htmlFor="erDispoWardId">Inpatient ward ID (optional)</label>
                          <input id="erDispoWardId" type="text" value={dispoForm.wardId} onChange={(e) => onDispoFormChange({ wardId: e.target.value })} />
                        </div>
                        <div className="prf-field prf-s3">
                          <label className="prf-label" htmlFor="erDispoBedId">Inpatient bed ID (optional)</label>
                          <input id="erDispoBedId" type="text" value={dispoForm.bedId} onChange={(e) => onDispoFormChange({ bedId: e.target.value })} />
                        </div>
                      </>
                    )}

                    {dispoForm.outcome === "REFERRED" && (
                      <>
                        <div className={`prf-field prf-s3 ${errors.transferFacility ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoFac">Receiving facility<span className="prf-req">*</span></label>
                          <input id="erDispoFac" type="text" value={dispoForm.transferFacility} onChange={(e) => { onDispoFormChange({ transferFacility: e.target.value }); clearError("transferFacility"); }} />
                          <div className="prf-err">{errors.transferFacility}</div>
                        </div>
                        <div className={`prf-field prf-s3 ${errors.finalDiagnosis ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoRefDx">Working diagnosis<span className="prf-req">*</span></label>
                          <input id="erDispoRefDx" type="text" value={dispoForm.finalDiagnosis} onChange={(e) => { onDispoFormChange({ finalDiagnosis: e.target.value }); clearError("finalDiagnosis"); }} />
                          <div className="prf-err">{errors.finalDiagnosis}</div>
                        </div>
                      </>
                    )}

                    {(dispoForm.outcome === "LEFT_WITHOUT_BEING_SEEN" || dispoForm.outcome === "ABSCONDED") && (
                      <>
                        <div className={`prf-field prf-s3 ${errors.lastKnownLocation ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoLoc">Last known location<span className="prf-req">*</span></label>
                          <input id="erDispoLoc" type="text" value={dispoForm.lastKnownLocation} onChange={(e) => { onDispoFormChange({ lastKnownLocation: e.target.value }); clearError("lastKnownLocation"); }} />
                          <div className="prf-err">{errors.lastKnownLocation}</div>
                        </div>
                        <div className={`prf-field prf-s3 ${errors.staffNotified ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoNotif">Staff / security notified<span className="prf-req">*</span></label>
                          <input id="erDispoNotif" type="text" value={dispoForm.staffNotified} onChange={(e) => { onDispoFormChange({ staffNotified: e.target.value }); clearError("staffNotified"); }} />
                          <div className="prf-err">{errors.staffNotified}</div>
                        </div>
                      </>
                    )}

                    {dispoForm.outcome === "DECEASED" && (
                      <>
                        <div className={`prf-field prf-s3 ${errors.deathTime ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoDeath">Time of pronouncement<span className="prf-req">*</span></label>
                          <input id="erDispoDeath" type="datetime-local" value={dispoForm.deathTime} onChange={(e) => { onDispoFormChange({ deathTime: e.target.value }); clearError("deathTime"); }} />
                          <div className="prf-err">{errors.deathTime}</div>
                        </div>
                        <div className={`prf-field prf-s3 ${errors.pronouncingDoctor ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="erDispoPron">Pronouncing physician<span className="prf-req">*</span></label>
                          <input id="erDispoPron" type="text" value={dispoForm.pronouncingDoctor} onChange={(e) => { onDispoFormChange({ pronouncingDoctor: e.target.value }); clearError("pronouncingDoctor"); }} />
                          <div className="prf-err">{errors.pronouncingDoctor}</div>
                        </div>
                      </>
                    )}

                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="erDispoNotes">Disposition notes</label>
                      <textarea id="erDispoNotes" value={dispoForm.notes} onChange={(e) => onDispoFormChange({ notes: e.target.value })} />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 8. ED RULES & SLA CONFIG */}
            {modal === "config" && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Reassessment &amp; escalation SLA intervals (minutes)</h3>
                  <p>Overdue cases are flagged on the Emergency Board and Bay Tracker automatically.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erSla1">Level 1 (RED)</label>
                      <input id="erSla1" type="number" min="1" value={configForm.level1ReassessmentMinutes} onChange={(e) => onConfigFormChange({ level1ReassessmentMinutes: e.target.value })} />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erSla2">Level 2 (ORANGE)</label>
                      <input id="erSla2" type="number" min="1" value={configForm.level2ReassessmentMinutes} onChange={(e) => onConfigFormChange({ level2ReassessmentMinutes: e.target.value })} />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erSla3">Level 3 (YELLOW)</label>
                      <input id="erSla3" type="number" min="1" value={configForm.level3ReassessmentMinutes} onChange={(e) => onConfigFormChange({ level3ReassessmentMinutes: e.target.value })} />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erSla4">Level 4 (GREEN)</label>
                      <input id="erSla4" type="number" min="1" value={configForm.level4ReassessmentMinutes} onChange={(e) => onConfigFormChange({ level4ReassessmentMinutes: e.target.value })} />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erSla5">Level 5 (BLUE)</label>
                      <input id="erSla5" type="number" min="1" value={configForm.level5ReassessmentMinutes} onChange={(e) => onConfigFormChange({ level5ReassessmentMinutes: e.target.value })} />
                    </div>
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="erSlaRef">Referral escalation</label>
                      <input id="erSlaRef" type="number" min="1" value={configForm.referralEscalationSlaMinutes} onChange={(e) => onConfigFormChange({ referralEscalationSlaMinutes: e.target.value })} />
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="prf-foot">
            <button type="button" className="prf-btn ghost" onClick={onClose}>
              Cancel
            </button>
            <div className="prf-acts">
              {modal === "register" && (
                <button type="button" className="prf-btn pri" disabled={registering} onClick={validateAndSubmitRegister}>
                  {registering ? "Admitting Case..." : "Admit Patient to Emergency"}
                </button>
              )}
              {modal === "resus" && selectedCase && (
                <button type="button" className="prf-btn pri" disabled={submittingAction} onClick={onSubmitResus}>
                  {submittingAction ? "Recording..." : "Record Milestone Event"}
                </button>
              )}
              {modal === "trauma" && selectedCase && (
                <button type="button" className="prf-btn pri" disabled={submittingAction} onClick={onSubmitTrauma}>
                  {submittingAction ? "Saving..." : "Save Trauma Assessment"}
                </button>
              )}
              {modal === "stat" && selectedCase && (
                <button type="button" className="prf-btn pri" disabled={submittingAction} onClick={validateAndSubmitStat}>
                  {submittingAction ? "Dispatching..." : "Send STAT Priority Order"}
                </button>
              )}
              {modal === "bay" && selectedCase && (
                <button type="button" className="prf-btn pri" disabled={submittingAction} onClick={onSubmitBayTransfer}>
                  {submittingAction ? "Transferring..." : "Confirm Bay Relocation"}
                </button>
              )}
              {modal === "clinical" && selectedCase && clinicalTab !== "timeline" && (
                <button type="button" className="prf-btn pri" disabled={submittingAction} onClick={validateAndSubmitClinical}>
                  {submittingAction ? "Saving..." : "Save Entry"}
                </button>
              )}
              {modal === "disposition" && selectedCase && (
                <button type="button" className="prf-btn pri" disabled={submittingAction} onClick={validateAndSubmitDisposition}>
                  {submittingAction ? "Processing..." : "Confirm Formal Disposition"}
                </button>
              )}
              {modal === "config" && (
                <button type="button" className="prf-btn pri" disabled={submittingAction} onClick={onSubmitConfig}>
                  {submittingAction ? "Saving..." : "Save Facility ED Rules"}
                </button>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
