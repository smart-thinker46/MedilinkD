import React, { useState } from "react";
import "../patients/PatientRegistrationForm.css";
import { X } from "lucide-react";

export type OpdModal = "triage" | "consultation" | "referral" | "queue" | "waiting" | "orders" | null;

export const OPD_FORM_STAGES: Array<{
  key: Exclude<OpdModal, null>;
  title: string;
  subtitle: string;
  heading: string;
  description: string;
}> = [
  {
    key: "queue",
    title: "Queue & routing",
    subtitle: "Place in OPD flow",
    heading: "Queue & patient routing",
    description: "Assign the patient to an outpatient or diagnostic queue with priority.",
  },
  {
    key: "waiting",
    title: "Waiting & check-in",
    subtitle: "Start encounter",
    heading: "OPD waiting list & check-in",
    description: "Review queued patients and check them in before opening clinical forms.",
  },
  {
    key: "triage",
    title: "Triage",
    subtitle: "Vitals & acuity",
    heading: "Outpatient triage assessment",
    description: "Capture vital signs, chief complaint, and triage acuity. Fields with * are mandatory.",
  },
  {
    key: "consultation",
    title: "Consultation",
    subtitle: "Clinical notes",
    heading: "Outpatient consultation workbench",
    description: "Document clinical history, examination, diagnosis, orders, and disposition.",
  },
  {
    key: "orders",
    title: "Clinical orders",
    subtitle: "Labs & imaging",
    heading: "Clinical orders & treatment",
    description: "Create laboratory, radiology, pharmacy, or procedure orders for the encounter.",
  },
  {
    key: "referral",
    title: "Referral",
    subtitle: "Disposition",
    heading: "Referral & onward disposition",
    description: "Route the patient to an internal specialty clinic or external Medilink facility.",
  },
];

const TRIAGE_LEVEL_OPTIONS = ["1-Immediate", "2-Urgent", "3-Semi-urgent", "4-Non-urgent"];
const PREGNANCY_OPTIONS = ["Not applicable", "Not pregnant", "Pregnant", "Unknown"];
const URGENCY_OPTIONS = ["Routine", "Urgent", "Emergency"];
const REFERRAL_DEPARTMENT_OPTIONS = [
  { value: "SPECIALIST_CLINIC", label: "Specialist Clinic" },
  { value: "INPATIENT", label: "Inpatient Admission (IPD)" },
  { value: "EMERGENCY", label: "Emergency Department (ER)" },
  { value: "MATERNITY", label: "Maternity & OB/GYN" },
  { value: "PAEDIATRICS", label: "Paediatrics" },
  { value: "ICU", label: "Intensive Care Unit (ICU)" },
  { value: "PHYSIOTHERAPY", label: "Physiotherapy & Rehab" },
  { value: "DENTAL", label: "Dental Clinic" },
  { value: "OPHTHALMOLOGY", label: "Ophthalmology" },
  { value: "EXTERNAL_FACILITY", label: "External Facility" },
];
const QUEUE_PRIORITY_OPTIONS = [
  { value: "NORMAL", label: "Normal (Standard)" },
  { value: "URGENT", label: "Urgent (Priority)" },
  { value: "EMERGENCY", label: "Emergency (Immediate)" },
];
const QUEUE_LANE_OPTIONS = [
  { value: "GENERAL", label: "General Clinic" },
  { value: "FAST_TRACK", label: "Fast Track" },
  { value: "PAEDIATRIC", label: "Paediatric" },
  { value: "MATERNITY", label: "Maternity / ANC" },
];

export interface OpdWorkflowFormsModalProps {
  modal: OpdModal;
  onClose: () => void;
  onStageChange: (stage: Exclude<OpdModal, null>) => void;
  activeToken: any;
  patientName: string;
  saving: boolean;
  // Queue
  queuePatientId: string;
  onQueuePatientIdChange: (val: string) => void;
  queueDestination: string;
  onQueueDestinationChange: (val: string) => void;
  queuePriority: string;
  onQueuePriorityChange: (val: string) => void;
  queueLane: string;
  onQueueLaneChange: (val: string) => void;
  queueNotes: string;
  onQueueNotesChange: (val: string) => void;
  queueCandidates: any[];
  queueDestinations: Array<{ label: string; departmentId: string }>;
  patientDisplayFn: (row: any) => string;
  onSubmitQueue: () => void;
  // Waiting
  tokens: any[];
  waitingTokens: any[];
  waitingCheckInDate: string;
  onWaitingCheckInDateChange: (val: string) => void;
  waitingSearch: string;
  onWaitingSearchChange: (val: string) => void;
  onRefreshWaiting: () => void;
  onSelectWaitingToken: (token: any) => void;
  onCheckInWaiting: (token: any) => void;
  onCheckOutWaiting: (token: any) => void;
  // Triage
  triageForm: Record<string, string>;
  onTriageFieldChange: (key: string, val: string) => void;
  onSubmitTriage: () => void;
  // Consultation
  patientContext: any;
  consultForm: Record<string, string>;
  onConsultFieldChange: (key: string, val: string) => void;
  orderFlags: { lab: boolean; radiology: boolean; pharmacy: boolean; followUp: boolean };
  onOrderFlagChange: (key: "lab" | "radiology" | "pharmacy" | "followUp", val: boolean) => void;
  icdSuggestions: Array<{ code: string; label: string }>;
  cdssWarning: string;
  readinessReport: any;
  showAddendumBox: boolean;
  onToggleAddendumBox: () => void;
  addendumText: string;
  onAddendumTextChange: (val: string) => void;
  onSubmitAddendum: () => void;
  onCheckReadiness: () => void;
  onSignEncounter: () => void;
  onSubmitConsultation: () => void;
  // Orders
  orderForm: {
    orderType: string;
    destinationModule: string;
    priority: string;
    clinicalIndication: string;
    orderDetails: string;
  };
  onOrderFormChange: (patch: Partial<OpdWorkflowFormsModalProps["orderForm"]>) => void;
  onSubmitOrder: () => void;
  // Referral
  referralForm: {
    referred_to_department: string;
    referred_to_doctor: string;
    reason_for_referral: string;
    urgency: string;
    clinical_summary: string;
    externalFacility: string;
  };
  onReferralFieldChange: (key: string, val: string) => void;
  onSubmitReferral: () => void;
}

export function OpdWorkflowFormsModal(props: OpdWorkflowFormsModalProps) {
  const {
    modal,
    onClose,
    onStageChange,
    activeToken,
    patientName,
    saving,
    queuePatientId,
    onQueuePatientIdChange,
    queueDestination,
    onQueueDestinationChange,
    queuePriority,
    onQueuePriorityChange,
    queueLane,
    onQueueLaneChange,
    queueNotes,
    onQueueNotesChange,
    queueCandidates,
    queueDestinations,
    patientDisplayFn,
    onSubmitQueue,
    tokens,
    waitingTokens,
    waitingCheckInDate,
    onWaitingCheckInDateChange,
    waitingSearch,
    onWaitingSearchChange,
    onRefreshWaiting,
    onSelectWaitingToken,
    onCheckInWaiting,
    onCheckOutWaiting,
    triageForm,
    onTriageFieldChange,
    onSubmitTriage,
    patientContext,
    consultForm,
    onConsultFieldChange,
    orderFlags,
    onOrderFlagChange,
    icdSuggestions,
    cdssWarning,
    readinessReport,
    showAddendumBox,
    onToggleAddendumBox,
    addendumText,
    onAddendumTextChange,
    onSubmitAddendum,
    onCheckReadiness,
    onSignEncounter,
    onSubmitConsultation,
    orderForm,
    onOrderFormChange,
    onSubmitOrder,
    referralForm,
    onReferralFieldChange,
    onSubmitReferral,
  } = props;

  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!modal) return null;

  const activeIndex = Math.max(
    0,
    OPD_FORM_STAGES.findIndex((s) => s.key === modal),
  );
  const activeStage = OPD_FORM_STAGES[activeIndex] || OPD_FORM_STAGES[0];

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleStageSwitch = (stage: Exclude<OpdModal, null>) => {
    setErrors({});
    onStageChange(stage);
  };

  const validateAndSubmitQueue = () => {
    const nextErr: Record<string, string> = {};
    if (!String(queuePatientId || "").trim()) nextErr.queuePatientId = "Select a patient to queue.";
    if (!String(queueDestination || "").trim()) nextErr.queueDestination = "Select a destination module.";
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitQueue();
  };

  const validateAndSubmitTriage = () => {
    const required: Array<[string, string]> = [
      ["chief_complaint", "Chief complaint is required."],
      ["triage_level", "Triage acuity level is required."],
      ["temperature_c", "Temperature is required."],
      ["pulse_bpm", "Pulse rate is required."],
      ["blood_pressure", "Blood pressure is required."],
      ["respiratory_rate", "Respiratory rate is required."],
      ["spo2", "SpO₂ saturation is required."],
      ["weight_kg", "Weight is required."],
      ["height_cm", "Height is required."],
      ["pain_score", "Pain score is required."],
      ["gcs_total", "GCS score is required."],
    ];
    const nextErr: Record<string, string> = {};
    for (const [key, msg] of required) {
      if (!String(triageForm[key] || "").trim()) nextErr[key] = msg;
    }
    if (String(triageForm.allergies_confirmed || "") !== "true") {
      nextErr.allergies_confirmed = "Confirm allergy status before saving triage.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitTriage();
  };

  const validateAndSubmitConsultation = () => {
    const required: Array<[string, string]> = [
      ["history", "History of presenting illness is required."],
      ["examination", "Clinical examination findings are required."],
      ["assessment", "Assessment / working diagnosis is required."],
      ["plan", "Treatment plan is required."],
      ["disposition", "Encounter disposition is required."],
    ];
    const nextErr: Record<string, string> = {};
    for (const [key, msg] of required) {
      if (!String(consultForm[key] || "").trim()) nextErr[key] = msg;
    }
    if (orderFlags.pharmacy && !String(consultForm.prescription || "").trim()) {
      nextErr.prescription = "Enter prescription details or uncheck Pharmacy order.";
    }
    if (orderFlags.lab && !String(consultForm.labTestName || "").trim()) {
      nextErr.labTestName = "Enter laboratory test name or uncheck Lab order.";
    }
    if (orderFlags.radiology && !String(consultForm.radiologyTestName || "").trim()) {
      nextErr.radiologyTestName = "Enter imaging study name or uncheck Radiology order.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitConsultation();
  };

  const validateAndSubmitOrder = () => {
    const nextErr: Record<string, string> = {};
    if (!String(orderForm.orderType || "").trim()) nextErr.orderType = "Order type is required.";
    if (!String(orderForm.priority || "").trim()) nextErr.priority = "Priority is required.";
    if (!String(orderForm.clinicalIndication || "").trim()) nextErr.clinicalIndication = "Clinical indication is required.";
    if (!String(orderForm.orderDetails || "").trim()) nextErr.orderDetails = "Order details are required.";
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitOrder();
  };

  const validateAndSubmitReferral = () => {
    const nextErr: Record<string, string> = {};
    if (!String(referralForm.referred_to_department || "").trim()) {
      nextErr.referred_to_department = "Destination department is required.";
    }
    if (!String(referralForm.urgency || "").trim()) nextErr.urgency = "Urgency is required.";
    if (!String(referralForm.reason_for_referral || "").trim()) {
      nextErr.reason_for_referral = "Reason for referral is required.";
    }
    if (!String(referralForm.clinical_summary || "").trim()) {
      nextErr.clinical_summary = "Clinical summary is required.";
    }
    if (referralForm.referred_to_department === "EXTERNAL_FACILITY" && !String(referralForm.externalFacility || "").trim()) {
      nextErr.externalFacility = "Specify the external receiving facility name.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitReferral();
  };

  const statusText = String(activeToken?.status || "READY").toUpperCase();
  const isCheckedInActive =
    Boolean(activeToken?.patientId) &&
    ["IN_SERVICE", "IN_CONSULTATION"].includes(statusText);
  const hasOrderEncounter = Boolean(activeToken?.patientId && activeToken?.visitId);
  const needsClinicalPatient =
    ["triage", "consultation", "referral"].includes(modal) && !isCheckedInActive;
  const needsOrderEncounter = modal === "orders" && !hasOrderEncounter;
  const chipClass = statusText.includes("IN_SERVICE") || statusText.includes("IN_CONSULTATION")
    ? "ok"
    : statusText.includes("WAITING") || statusText.includes("CALLED")
      ? "warn"
      : "mid";

  return (
    <div
      className="prf-dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opdPrfStepTitle"
      onClick={onClose}
    >
      <div className="prf-sheet opd-prf-sheet" onClick={(e) => e.stopPropagation()}>
        {/* Left Rail — Matching PatientRegistrationForm */}
        <aside className="prf-rail" aria-label="Outpatient workflow stages">
          <div className="prf-mark">
            <svg viewBox="0 0 34 34" fill="none">
              <rect x="1" y="1" width="32" height="32" rx="8" stroke="#10b981" strokeWidth="1.5" />
              <path d="M14 8h6v6h6v6h-6v6h-6v-6H8v-6h6z" fill="#fff" />
            </svg>
            <div>
              <b>Medilink HMIS</b>
              <small>Outpatient (OPD)</small>
            </div>
          </div>

          <div className="prf-rule" />

          <ol className="prf-steps">
            {OPD_FORM_STAGES.map((stage, idx) => {
              const isDone = idx < activeIndex;
              const isCurrent = stage.key === modal;
              return (
                <li key={stage.key} className={isDone ? "done" : ""}>
                  <button
                    className="prf-step"
                    type="button"
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => handleStageSwitch(stage.key)}
                  >
                    <span className="prf-num">{isDone ? "✓" : idx + 1}</span>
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
              <small>Live summary</small>
              <div className="prf-b-name">{activeToken ? patientName : "No patient selected"}</div>
            </div>
            <div className="prf-b-line">
              {activeToken?.tokenNumber ? `Token #${activeToken.tokenNumber}` : "Select from OPD worklist"}
            </div>
            <div className="prf-b-line">
              {activeToken?.doctorName || activeToken?.counterId || "OPD Consultation Flow"}
            </div>
            <span className={`prf-chip ${chipClass}`}>{statusText}</span>
          </div>
        </aside>

        {/* Right Main Column */}
        <div className="prf-main">
          <header className="prf-head">
            <div>
              <small>Step {activeIndex + 1} of {OPD_FORM_STAGES.length}</small>
              <h2 id="opdPrfStepTitle">{activeStage.heading}</h2>
              <p>{activeStage.description}</p>
            </div>
            <button
              className="prf-x"
              type="button"
              onClick={onClose}
              aria-label="Close outpatient form"
            >
              <X size={14} />
            </button>
          </header>

          <div className="prf-body">
            {/* 1. QUEUE & ROUTING */}
            {modal === "queue" && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Patient &amp; destination routing</h3>
                  <p>Select the patient, receiving service point, and priority level. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.queuePatientId ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdQueuePatient">
                        Patient<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdQueuePatient"
                        value={queuePatientId}
                        onChange={(e) => {
                          onQueuePatientIdChange(e.target.value);
                          clearError("queuePatientId");
                        }}
                      >
                        <option value="">Select a patient from the OPD worklist</option>
                        {queueCandidates.map((token) => (
                          <option key={token.patientId} value={token.patientId}>
                            {patientDisplayFn(token)} · {token.tokenNumber || "No token"}
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.queuePatientId}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.queueDestination ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdQueueDest">
                        Destination module<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdQueueDest"
                        value={queueDestination}
                        onChange={(e) => {
                          onQueueDestinationChange(e.target.value);
                          clearError("queueDestination");
                        }}
                      >
                        {queueDestinations.map((d) => (
                          <option key={d.departmentId} value={d.departmentId}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.queueDestination}</div>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="opdQueuePriority">
                        Queue priority<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdQueuePriority"
                        value={queuePriority}
                        onChange={(e) => onQueuePriorityChange(e.target.value)}
                      >
                        {QUEUE_PRIORITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="opdQueueLane">
                        Clinic lane
                      </label>
                      <select
                        id="opdQueueLane"
                        value={queueLane}
                        onChange={(e) => onQueueLaneChange(e.target.value)}
                      >
                        {QUEUE_LANE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Handover &amp; routing notes</h3>
                  <p>Optional instructions for the receiving desk or clinician.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="opdQueueNotes">
                        Routing notes
                      </label>
                      <textarea
                        id="opdQueueNotes"
                        placeholder="e.g. Fast-track for urgent lab specimen or wheelchair assistance required"
                        value={queueNotes}
                        onChange={(e) => onQueueNotesChange(e.target.value)}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 2. WAITING & CHECK-IN */}
            {modal === "waiting" && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Waiting queue filter</h3>
                  <p>Check a patient in to unlock Triage, Consultation, Orders, and Referral forms.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="opdWaitingDate">
                        Check-in date
                      </label>
                      <input
                        id="opdWaitingDate"
                        type="date"
                        value={waitingCheckInDate}
                        onChange={(e) => onWaitingCheckInDateChange(e.target.value)}
                      />
                    </div>
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdWaitingSearch">
                        Search waiting patients
                      </label>
                      <input
                        id="opdWaitingSearch"
                        type="search"
                        value={waitingSearch}
                        onChange={(e) => onWaitingSearchChange(e.target.value)}
                        placeholder="Patient name, MRN, or token"
                      />
                    </div>
                    <div className="prf-field prf-s1" style={{ justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="prf-btn"
                        onClick={onRefreshWaiting}
                        disabled={saving}
                      >
                        Refresh
                      </button>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <div className="prf-sec">
                    <div>
                      <h3>Active OPD queue ({waitingTokens.length})</h3>
                      <p>
                        {tokens.filter((t) => ["WAITING", "CALLED"].includes(String(t.status || "").toUpperCase())).length} awaiting check-in
                      </p>
                    </div>
                  </div>
                  <div className="opd-waiting-list">
                    {waitingTokens.length === 0 ? (
                      <p className="prf-empty">No patients are currently waiting in OPD.</p>
                    ) : (
                      waitingTokens.map((token, idx) => (
                        <div className="opd-waiting-row" key={token.tokenId || token.id || idx}>
                          <button
                            type="button"
                            className="opd-waiting-select"
                            onClick={() => onSelectWaitingToken(token)}
                          >
                            <strong>{patientDisplayFn(token)}</strong>
                            <span>
                              <b>{token.tokenNumber || "No token"}</b>
                              <em>{token.priority || "NORMAL"}</em>
                              <i>{token.status || "WAITING"}</i>
                            </span>
                          </button>
                          <button
                            type="button"
                            className="prf-btn pri prf-btn-sm"
                            disabled={saving}
                            onClick={() =>
                              ["IN_SERVICE", "IN_CONSULTATION"].includes(String(token.status || "").toUpperCase())
                                ? onCheckOutWaiting(token)
                                : onCheckInWaiting(token)
                            }
                          >
                            {saving
                              ? "Updating..."
                              : ["IN_SERVICE", "IN_CONSULTATION"].includes(String(token.status || "").toUpperCase())
                                ? "Check out"
                                : "Check in"}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* Guidance panel when a clinical form opens without an active checked-in patient */}
            {(needsClinicalPatient || needsOrderEncounter) && (
              <div className="prf-panel">
                <div className="prf-note warn" style={{ marginBottom: "12px" }}>
                  <b>
                    {needsOrderEncounter
                      ? "Active OPD encounter required for clinical orders"
                      : activeToken?.patientId
                        ? "Check in the selected patient to unlock this form"
                        : "No patient checked in for OPD clinical work"}
                  </b>
                  <span>
                    {needsOrderEncounter
                      ? "Select and check in a patient from the OPD Waiting List so this order links to an active encounter."
                      : activeToken?.patientId
                        ? `${patientName} is currently ${statusText}. Check the patient in first before saving ${activeStage.title}.`
                        : "Open the Waiting & Check-In step to select and check in a patient before documenting clinical forms."}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {activeToken?.patientId && !isCheckedInActive && (
                    <button
                      type="button"
                      className="prf-btn pri"
                      disabled={saving}
                      onClick={() => onCheckInWaiting(activeToken)}
                    >
                      {saving ? "Checking in..." : `Check In ${patientName}`}
                    </button>
                  )}
                  <button
                    type="button"
                    className={`prf-btn ${activeToken?.patientId && !isCheckedInActive ? "" : "pri"}`}
                    onClick={() => handleStageSwitch("waiting")}
                  >
                    Open Waiting &amp; Check-In
                  </button>
                  <button
                    type="button"
                    className="prf-btn ghost"
                    onClick={() => handleStageSwitch("queue")}
                  >
                    Queue a Patient
                  </button>
                </div>
              </div>
            )}

            {/* 3. TRIAGE ASSESSMENT */}
            {modal === "triage" && !needsClinicalPatient && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Presenting complaint &amp; acuity</h3>
                  <p>Primary reason for visit and urgency classification. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.chief_complaint ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdTriageComplaint">
                        Chief complaint<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdTriageComplaint"
                        placeholder="e.g. Persistent fever and productive cough for 3 days"
                        value={triageForm.chief_complaint || ""}
                        onChange={(e) => {
                          onTriageFieldChange("chief_complaint", e.target.value);
                          clearError("chief_complaint");
                        }}
                      />
                      <div className="prf-err">{errors.chief_complaint}</div>
                    </div>

                    <div className={`prf-field prf-s3 ${errors.triage_level ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdTriageLevel">
                        Triage acuity level<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdTriageLevel"
                        value={triageForm.triage_level || "4-Non-urgent"}
                        onChange={(e) => {
                          onTriageFieldChange("triage_level", e.target.value);
                          clearError("triage_level");
                        }}
                      >
                        {TRIAGE_LEVEL_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.triage_level}</div>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdTriagePregnancy">
                        Pregnancy status
                      </label>
                      <select
                        id="opdTriagePregnancy"
                        value={triageForm.pregnancy_status || "Not applicable"}
                        onChange={(e) => onTriageFieldChange("pregnancy_status", e.target.value)}
                      >
                        {PREGNANCY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    {triageForm.pregnancy_status === "Pregnant" && (
                      <div className="prf-field prf-s2">
                        <label className="prf-label" htmlFor="opdWeeksGestation">
                          Weeks gestation
                        </label>
                        <input
                          id="opdWeeksGestation"
                          type="number"
                          min="1"
                          max="45"
                          placeholder="e.g. 24"
                          value={triageForm.weeks_gestation || ""}
                          onChange={(e) => onTriageFieldChange("weeks_gestation", e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Vital signs &amp; anthropometry</h3>
                  <p>Record measured baseline observations before consultation.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s2 ${errors.temperature_c ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdTemp">
                        Temperature (°C)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdTemp"
                        type="number"
                        step="0.1"
                        min="30"
                        max="45"
                        placeholder="e.g. 37.2"
                        value={triageForm.temperature_c || ""}
                        onChange={(e) => {
                          onTriageFieldChange("temperature_c", e.target.value);
                          clearError("temperature_c");
                        }}
                      />
                      <div className="prf-err">{errors.temperature_c}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.pulse_bpm ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdPulse">
                        Pulse rate (bpm)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdPulse"
                        type="number"
                        min="20"
                        max="250"
                        placeholder="e.g. 78"
                        value={triageForm.pulse_bpm || ""}
                        onChange={(e) => {
                          onTriageFieldChange("pulse_bpm", e.target.value);
                          clearError("pulse_bpm");
                        }}
                      />
                      <div className="prf-err">{errors.pulse_bpm}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.blood_pressure ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdBp">
                        Blood pressure (mmHg)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdBp"
                        type="text"
                        placeholder="e.g. 120/80"
                        value={triageForm.blood_pressure || ""}
                        onChange={(e) => {
                          onTriageFieldChange("blood_pressure", e.target.value);
                          clearError("blood_pressure");
                        }}
                      />
                      <div className="prf-err">{errors.blood_pressure}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.respiratory_rate ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdResp">
                        Respiratory rate (/min)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdResp"
                        type="number"
                        min="6"
                        max="80"
                        placeholder="e.g. 18"
                        value={triageForm.respiratory_rate || ""}
                        onChange={(e) => {
                          onTriageFieldChange("respiratory_rate", e.target.value);
                          clearError("respiratory_rate");
                        }}
                      />
                      <div className="prf-err">{errors.respiratory_rate}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.spo2 ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdSpo2">
                        SpO₂ (%)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdSpo2"
                        type="number"
                        min="40"
                        max="100"
                        placeholder="e.g. 98"
                        value={triageForm.spo2 || ""}
                        onChange={(e) => {
                          onTriageFieldChange("spo2", e.target.value);
                          clearError("spo2");
                        }}
                      />
                      <div className="prf-err">{errors.spo2}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.pain_score ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdPain">
                        Pain score (0–10)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdPain"
                        type="number"
                        min="0"
                        max="10"
                        placeholder="0 to 10"
                        value={triageForm.pain_score || ""}
                        onChange={(e) => {
                          onTriageFieldChange("pain_score", e.target.value);
                          clearError("pain_score");
                        }}
                      />
                      <div className="prf-err">{errors.pain_score}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.weight_kg ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdWeight">
                        Weight (kg)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdWeight"
                        type="number"
                        step="0.1"
                        min="0.5"
                        max="400"
                        placeholder="e.g. 68.5"
                        value={triageForm.weight_kg || ""}
                        onChange={(e) => {
                          onTriageFieldChange("weight_kg", e.target.value);
                          clearError("weight_kg");
                        }}
                      />
                      <div className="prf-err">{errors.weight_kg}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.height_cm ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdHeight">
                        Height (cm)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdHeight"
                        type="number"
                        step="0.1"
                        min="30"
                        max="250"
                        placeholder="e.g. 172"
                        value={triageForm.height_cm || ""}
                        onChange={(e) => {
                          onTriageFieldChange("height_cm", e.target.value);
                          clearError("height_cm");
                        }}
                      />
                      <div className="prf-err">{errors.height_cm}</div>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.gcs_total ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdGcs">
                        GCS total (3–15)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="opdGcs"
                        type="number"
                        min="3"
                        max="15"
                        placeholder="e.g. 15"
                        value={triageForm.gcs_total || ""}
                        onChange={(e) => {
                          onTriageFieldChange("gcs_total", e.target.value);
                          clearError("gcs_total");
                        }}
                      />
                      <div className="prf-err">{errors.gcs_total}</div>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="opdGlucose">
                        Blood glucose (mmol/L)
                      </label>
                      <input
                        id="opdGlucose"
                        type="number"
                        step="0.1"
                        min="0"
                        max="60"
                        placeholder="e.g. 5.6"
                        value={triageForm.blood_glucose_mmol_l || ""}
                        onChange={(e) => onTriageFieldChange("blood_glucose_mmol_l", e.target.value)}
                      />
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Clinical observations</h3>
                  <p>Additional nursing triage notes, red flags, or mobility considerations.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="opdTriageObs">
                        Clinical observations
                      </label>
                      <textarea
                        id="opdTriageObs"
                        placeholder="Document airway, breathing, circulation, or isolation precautions"
                        value={triageForm.clinical_observations || ""}
                        onChange={(e) => onTriageFieldChange("clinical_observations", e.target.value)}
                      />
                    </div>

                    <div className={`prf-field prf-s6 ${errors.allergies_confirmed ? "invalid" : ""}`}>
                      <label className="prf-check">
                        <input
                          type="checkbox"
                          checked={String(triageForm.allergies_confirmed || "") === "true"}
                          onChange={(e) => {
                            onTriageFieldChange("allergies_confirmed", e.target.checked ? "true" : "false");
                            clearError("allergies_confirmed");
                          }}
                        />
                        <span>
                          Allergies status confirmed with patient / caregiver<span className="prf-req">*</span>
                        </span>
                      </label>
                      <div className="prf-err">{errors.allergies_confirmed}</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 4. CONSULTATION WORKBENCH */}
            {modal === "consultation" && !needsClinicalPatient && (
              <div className="prf-panel">
                <div className="prf-note" style={{ marginBottom: "12px" }}>
                  <b>
                    {patientContext
                      ? `${patientContext.firstName || ""} ${patientContext.lastName || ""}`.trim()
                      : patientName}
                    {" · "}MRN: {patientContext?.patientCode || activeToken?.mrn || "—"}
                    {" · "}Blood Group: {patientContext?.bloodGroup || "—"}
                  </b>
                  <span>
                    Allergies: {patientContext?.allergies || "No known allergies documented"} · Vitals: BP{" "}
                    {activeToken?.bloodPressure || triageForm.blood_pressure || "—"}, Pulse{" "}
                    {activeToken?.pulse || triageForm.pulse_bpm || "—"} bpm, SpO₂{" "}
                    {activeToken?.spo2 || triageForm.spo2 || "—"}%, Temp {triageForm.temperature_c || "—"} °C
                  </span>
                </div>

                <section className="prf-group" style={{ paddingTop: "6px" }}>
                  <h3>Clinical history &amp; allergies</h3>
                  <p>Presenting illness, background medical history, and safety alerts. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="opdConsultChief">
                        Chief complaint
                      </label>
                      <input
                        id="opdConsultChief"
                        type="text"
                        placeholder="Main reason for visit in patient's words"
                        value={consultForm.chief_complaint || ""}
                        onChange={(e) => onConsultFieldChange("chief_complaint", e.target.value)}
                      />
                    </div>

                    <div className={`prf-field prf-s6 ${errors.history ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdConsultHistory">
                        History of presenting illness<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdConsultHistory"
                        placeholder="Onset, duration, severity, and associated symptoms"
                        value={consultForm.history || ""}
                        onChange={(e) => {
                          onConsultFieldChange("history", e.target.value);
                          clearError("history");
                        }}
                      />
                      <div className="prf-err">{errors.history}</div>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdConsultPmh">
                        Past medical history
                      </label>
                      <textarea
                        id="opdConsultPmh"
                        placeholder="Chronic illnesses, prior admissions"
                        value={consultForm.pastMedicalHistory || ""}
                        onChange={(e) => onConsultFieldChange("pastMedicalHistory", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdConsultPsh">
                        Past surgical history
                      </label>
                      <textarea
                        id="opdConsultPsh"
                        placeholder="Previous operations and dates"
                        value={consultForm.surgicalHistory || ""}
                        onChange={(e) => onConsultFieldChange("surgicalHistory", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdConsultMeds">
                        Medication history
                      </label>
                      <textarea
                        id="opdConsultMeds"
                        placeholder="Current & recent prescriptions or OTC medicines"
                        value={consultForm.medicationHistory || ""}
                        onChange={(e) => onConsultFieldChange("medicationHistory", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdConsultAllergies">
                        Allergies &amp; adverse reactions
                      </label>
                      <textarea
                        id="opdConsultAllergies"
                        placeholder="Allergen, reaction, severity (or None known)"
                        value={consultForm.allergies || ""}
                        onChange={(e) => onConsultFieldChange("allergies", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdConsultFamily">
                        Family history
                      </label>
                      <textarea
                        id="opdConsultFamily"
                        placeholder="Relevant hereditary or familial conditions"
                        value={consultForm.familyHistory || ""}
                        onChange={(e) => onConsultFieldChange("familyHistory", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdConsultSocial">
                        Social history
                      </label>
                      <textarea
                        id="opdConsultSocial"
                        placeholder="Occupation, tobacco/alcohol, living context"
                        value={consultForm.socialHistory || ""}
                        onChange={(e) => onConsultFieldChange("socialHistory", e.target.value)}
                      />
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Systems review &amp; clinical examination</h3>
                  <p>Structured review of systems and objective physical examination findings.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdConsultRos">
                        Review of systems
                      </label>
                      <textarea
                        id="opdConsultRos"
                        placeholder="Pertinent positives and negatives"
                        value={consultForm.systemsReview || ""}
                        onChange={(e) => onConsultFieldChange("systemsReview", e.target.value)}
                      />
                    </div>

                    <div className={`prf-field prf-s3 ${errors.examination ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdConsultExam">
                        Clinical examination<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdConsultExam"
                        placeholder="Objective physical exam findings"
                        value={consultForm.examination || ""}
                        onChange={(e) => {
                          onConsultFieldChange("examination", e.target.value);
                          clearError("examination");
                        }}
                      />
                      <div className="prf-err">{errors.examination}</div>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Assessment, ICD-10 &amp; treatment plan</h3>
                  <p>Working diagnosis and clinical management plan.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.assessment ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdConsultAssessment">
                        Assessment / working diagnosis<span className="prf-req">*</span>
                      </label>
                      {icdSuggestions.length > 0 && (
                        <div className="prf-tags">
                          {icdSuggestions.map((item) => (
                            <button
                              key={item.code}
                              type="button"
                              className="prf-tag"
                              onClick={() => {
                                onConsultFieldChange("assessment", `${item.code} ${item.label}`);
                                clearError("assessment");
                              }}
                            >
                              {item.code} {item.label}
                            </button>
                          ))}
                        </div>
                      )}
                      <textarea
                        id="opdConsultAssessment"
                        placeholder="Primary working diagnosis and differentials"
                        value={consultForm.assessment || ""}
                        onChange={(e) => {
                          onConsultFieldChange("assessment", e.target.value);
                          clearError("assessment");
                        }}
                      />
                      <div className="prf-err">{errors.assessment}</div>
                    </div>

                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="opdConsultAddDx">
                        Additional / differential diagnoses
                      </label>
                      <input
                        id="opdConsultAddDx"
                        type="text"
                        placeholder="Secondary or differential diagnoses (comma-separated)"
                        value={consultForm.additional_diagnoses || ""}
                        onChange={(e) => onConsultFieldChange("additional_diagnoses", e.target.value)}
                      />
                    </div>

                    <div className={`prf-field prf-s6 ${errors.plan ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdConsultPlan">
                        Treatment plan<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdConsultPlan"
                        placeholder="Therapeutic plan, patient education, and safety-netting"
                        value={consultForm.plan || ""}
                        onChange={(e) => {
                          onConsultFieldChange("plan", e.target.value);
                          clearError("plan");
                        }}
                      />
                      <div className="prf-err">{errors.plan}</div>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>In-visit orders &amp; encounter disposition</h3>
                  <p>Route orders during consultation and select the mandatory ambulatory disposition.</p>
                  <div className="prf-checks" style={{ marginBottom: "10px" }}>
                    <label className="prf-check">
                      <input
                        type="checkbox"
                        checked={orderFlags.pharmacy}
                        onChange={(e) => onOrderFlagChange("pharmacy", e.target.checked)}
                      />
                      <span>Pharmacy prescription</span>
                    </label>
                    <label className="prf-check">
                      <input
                        type="checkbox"
                        checked={orderFlags.lab}
                        onChange={(e) => onOrderFlagChange("lab", e.target.checked)}
                      />
                      <span>Laboratory request</span>
                    </label>
                    <label className="prf-check">
                      <input
                        type="checkbox"
                        checked={orderFlags.radiology}
                        onChange={(e) => onOrderFlagChange("radiology", e.target.checked)}
                      />
                      <span>Radiology request</span>
                    </label>
                    <label className="prf-check">
                      <input
                        type="checkbox"
                        checked={orderFlags.followUp}
                        onChange={(e) => onOrderFlagChange("followUp", e.target.checked)}
                      />
                      <span>Schedule follow-up</span>
                    </label>
                  </div>

                  <div className="prf-fields">
                    {orderFlags.pharmacy && (
                      <>
                        <div className={`prf-field prf-s3 ${errors.prescription ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="opdConsultRx">
                            Prescription<span className="prf-req">*</span>
                          </label>
                          <input
                            id="opdConsultRx"
                            type="text"
                            placeholder="e.g. Amoxicillin 500mg TDS x 5 days"
                            value={consultForm.prescription || ""}
                            onChange={(e) => {
                              onConsultFieldChange("prescription", e.target.value);
                              clearError("prescription");
                            }}
                          />
                          <div className="prf-err">{errors.prescription}</div>
                        </div>
                        <div className="prf-field prf-s3">
                          <label className="prf-label" htmlFor="opdConsultJust">
                            Clinical justification (CDSS)
                          </label>
                          <input
                            id="opdConsultJust"
                            type="text"
                            placeholder="Required if allergy/interaction override applies"
                            value={consultForm.clinicalJustification || ""}
                            onChange={(e) => onConsultFieldChange("clinicalJustification", e.target.value)}
                          />
                        </div>
                      </>
                    )}

                    {orderFlags.lab && (
                      <div className={`prf-field prf-s3 ${errors.labTestName ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="opdConsultLab">
                          Laboratory test<span className="prf-req">*</span>
                        </label>
                        <input
                          id="opdConsultLab"
                          type="text"
                          placeholder="e.g. CBC, Malaria RDT, Urinalysis"
                          value={consultForm.labTestName || ""}
                          onChange={(e) => {
                            onConsultFieldChange("labTestName", e.target.value);
                            clearError("labTestName");
                          }}
                        />
                        <div className="prf-err">{errors.labTestName}</div>
                      </div>
                    )}

                    {orderFlags.radiology && (
                      <div className={`prf-field prf-s3 ${errors.radiologyTestName ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="opdConsultRad">
                          Radiology / imaging study<span className="prf-req">*</span>
                        </label>
                        <input
                          id="opdConsultRad"
                          type="text"
                          placeholder="e.g. Chest X-Ray PA, Abdominal Ultrasound"
                          value={consultForm.radiologyTestName || ""}
                          onChange={(e) => {
                            onConsultFieldChange("radiologyTestName", e.target.value);
                            clearError("radiologyTestName");
                          }}
                        />
                        <div className="prf-err">{errors.radiologyTestName}</div>
                      </div>
                    )}

                    {orderFlags.followUp && (
                      <div className="prf-field prf-s3">
                        <label className="prf-label" htmlFor="opdConsultFollowUp">
                          Follow-up instructions
                        </label>
                        <input
                          id="opdConsultFollowUp"
                          type="text"
                          placeholder="e.g. Review in 7 days with lab results"
                          value={consultForm.followUpInstructions || ""}
                          onChange={(e) => onConsultFieldChange("followUpInstructions", e.target.value)}
                        />
                      </div>
                    )}

                    <div className={`prf-field prf-s6 ${errors.disposition ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdConsultDisposition">
                        Encounter disposition<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdConsultDisposition"
                        value={consultForm.disposition || "Discharge home"}
                        onChange={(e) => {
                          onConsultFieldChange("disposition", e.target.value);
                          clearError("disposition");
                        }}
                      >
                        <option value="Discharge home">Discharge home (Complete visit)</option>
                        <option value="Follow-up in OPD">Follow-up in OPD clinic</option>
                        <option value="Refer internally">Refer internally to Specialist</option>
                        <option value="Refer externally">Refer externally to another hospital</option>
                        <option value="Admit to Inpatient">Admit to Inpatient (IPD admission request)</option>
                        <option value="Emergency escalation">Emergency escalation (Transfer to ER)</option>
                        <option value="Await investigation">Await investigation results</option>
                        <option value="Procedure required">Procedure required</option>
                      </select>
                      <div className="prf-err">{errors.disposition}</div>
                    </div>
                  </div>

                  {cdssWarning && (
                    <div className="prf-note warn" style={{ marginTop: "10px" }}>
                      <b>Clinical Decision Support Alert</b>
                      <span>{cdssWarning}</span>
                    </div>
                  )}

                  {readinessReport && (
                    <div
                      className={`prf-note ${readinessReport.isReadyForClosure ? "" : "warn"}`}
                      style={{ marginTop: "10px" }}
                    >
                      <b>
                        Encounter Readiness:{" "}
                        {readinessReport.isReadyForClosure ? "ELIGIBLE FOR CLOSURE" : "DISCHARGE BLOCKED"}
                      </b>
                      {readinessReport.blockingIssues?.length > 0 && (
                        <div>{readinessReport.blockingIssues.join(" · ")}</div>
                      )}
                      {readinessReport.warnings?.length > 0 && (
                        <div>Warnings: {readinessReport.warnings.join(" · ")}</div>
                      )}
                    </div>
                  )}

                  {showAddendumBox && (
                    <div className="prf-contact" style={{ marginTop: "10px" }}>
                      <div className="prf-contact-h">
                        <span>Clinical Note Addendum (Appended to signed record)</span>
                        <button type="button" className="prf-link bad" onClick={onToggleAddendumBox}>
                          Cancel
                        </button>
                      </div>
                      <div className="prf-fields">
                        <div className="prf-field prf-s6">
                          <textarea
                            value={addendumText}
                            onChange={(e) => onAddendumTextChange(e.target.value)}
                            placeholder="Document post-signature amendments, clarifications, or patient updates..."
                          />
                        </div>
                      </div>
                      <div style={{ marginTop: "8px", display: "flex", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          className="prf-btn pri prf-btn-sm"
                          onClick={onSubmitAddendum}
                          disabled={saving}
                        >
                          Submit Signed Addendum
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* 5. CLINICAL ORDERS */}
            {modal === "orders" && !needsOrderEncounter && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Order classification</h3>
                  <p>Select the service type, destination department, and clinical urgency. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s2 ${errors.orderType ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdOrderType">
                        Order type<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdOrderType"
                        value={orderForm.orderType}
                        onChange={(e) => {
                          const orderType = e.target.value;
                          const destinationModule =
                            orderType === "LAB"
                              ? "LABORATORY"
                              : orderType === "RADIOLOGY"
                                ? "RADIOLOGY"
                                : orderType === "PHARMACY" || orderType === "PRESCRIPTION"
                                  ? "PHARMACY"
                                  : "OPD";
                          onOrderFormChange({ orderType, destinationModule });
                          clearError("orderType");
                        }}
                      >
                        <option value="LAB">Laboratory</option>
                        <option value="RADIOLOGY">Radiology</option>
                        <option value="PHARMACY">Pharmacy</option>
                        <option value="PRESCRIPTION">Prescription</option>
                        <option value="PROCEDURE">Procedure</option>
                        <option value="REFERRAL">Internal referral</option>
                        <option value="FOLLOW_UP">Follow-up</option>
                      </select>
                      <div className="prf-err">{errors.orderType}</div>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="opdOrderDest">
                        Destination module<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdOrderDest"
                        value={orderForm.destinationModule}
                        onChange={(e) => onOrderFormChange({ destinationModule: e.target.value })}
                      >
                        <option value="LABORATORY">Laboratory</option>
                        <option value="RADIOLOGY">Radiology</option>
                        <option value="PHARMACY">Pharmacy</option>
                        <option value="OPD">Outpatient (OPD)</option>
                        <option value="INPATIENT">Inpatient</option>
                      </select>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.priority ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdOrderPriority">
                        Priority<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdOrderPriority"
                        value={orderForm.priority}
                        onChange={(e) => {
                          onOrderFormChange({ priority: e.target.value });
                          clearError("priority");
                        }}
                      >
                        <option value="ROUTINE">Routine</option>
                        <option value="URGENT">Urgent</option>
                        <option value="STAT">STAT (Immediate)</option>
                      </select>
                      <div className="prf-err">{errors.priority}</div>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Clinical indication &amp; order details</h3>
                  <p>Provide clear clinical justification and exact test, medication, or procedure specifications.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.clinicalIndication ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdOrderIndication">
                        Clinical indication<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdOrderIndication"
                        placeholder="Why is this order clinically required?"
                        value={orderForm.clinicalIndication}
                        onChange={(e) => {
                          onOrderFormChange({ clinicalIndication: e.target.value });
                          clearError("clinicalIndication");
                        }}
                      />
                      <div className="prf-err">{errors.clinicalIndication}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.orderDetails ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdOrderDetails">
                        Order details<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdOrderDetails"
                        placeholder="Specify test panel, dosage/frequency, imaging view, or procedure details"
                        value={orderForm.orderDetails}
                        onChange={(e) => {
                          onOrderFormChange({ orderDetails: e.target.value });
                          clearError("orderDetails");
                        }}
                      />
                      <div className="prf-err">{errors.orderDetails}</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 6. REFERRAL & DISPOSITION */}
            {modal === "referral" && !needsClinicalPatient && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Referral destination &amp; urgency</h3>
                  <p>Specify the receiving department, clinician, or external facility. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s3 ${errors.referred_to_department ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdRefDept">
                        Referred to department<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdRefDept"
                        value={referralForm.referred_to_department || "SPECIALIST_CLINIC"}
                        onChange={(e) => {
                          onReferralFieldChange("referred_to_department", e.target.value);
                          clearError("referred_to_department");
                        }}
                      >
                        {REFERRAL_DEPARTMENT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.referred_to_department}</div>
                    </div>

                    <div className={`prf-field prf-s3 ${errors.urgency ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdRefUrgency">
                        Referral urgency<span className="prf-req">*</span>
                      </label>
                      <select
                        id="opdRefUrgency"
                        value={referralForm.urgency || "Routine"}
                        onChange={(e) => {
                          onReferralFieldChange("urgency", e.target.value);
                          clearError("urgency");
                        }}
                      >
                        {URGENCY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.urgency}</div>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="opdRefDoctor">
                        Receiving clinician / specialist
                      </label>
                      <input
                        id="opdRefDoctor"
                        type="text"
                        placeholder="Optional doctor or clinic lead name"
                        value={referralForm.referred_to_doctor || ""}
                        onChange={(e) => onReferralFieldChange("referred_to_doctor", e.target.value)}
                      />
                    </div>

                    <div className={`prf-field prf-s3 ${errors.externalFacility ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdRefExternal">
                        External facility (if external transfer)
                      </label>
                      <input
                        id="opdRefExternal"
                        type="text"
                        placeholder="Leave blank for internal department transfer"
                        value={referralForm.externalFacility || ""}
                        onChange={(e) => {
                          onReferralFieldChange("externalFacility", e.target.value);
                          clearError("externalFacility");
                        }}
                      />
                      <div className="prf-err">{errors.externalFacility}</div>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Clinical reason &amp; summary</h3>
                  <p>Document why the patient is being referred and key findings to hand over.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.reason_for_referral ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdRefReason">
                        Reason for referral<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdRefReason"
                        placeholder="Specific clinical question or intervention requested"
                        value={referralForm.reason_for_referral || ""}
                        onChange={(e) => {
                          onReferralFieldChange("reason_for_referral", e.target.value);
                          clearError("reason_for_referral");
                        }}
                      />
                      <div className="prf-err">{errors.reason_for_referral}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.clinical_summary ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="opdRefSummary">
                        Clinical summary<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="opdRefSummary"
                        placeholder="Pertinent history, vitals, investigations, and treatment given"
                        value={referralForm.clinical_summary || ""}
                        onChange={(e) => {
                          onReferralFieldChange("clinical_summary", e.target.value);
                          clearError("clinical_summary");
                        }}
                      />
                      <div className="prf-err">{errors.clinical_summary}</div>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Footer — Matching PatientRegistrationForm */}
          <footer className="prf-foot">
            <button type="button" className="prf-btn ghost" onClick={onClose}>
              Cancel
            </button>
            <div className="prf-acts">
              {modal === "queue" && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitQueue}
                  disabled={saving || queueCandidates.length === 0}
                >
                  {saving ? "Queueing..." : "Queue Patient"}
                </button>
              )}

              {modal === "waiting" && (
                <button type="button" className="prf-btn pri" onClick={onClose}>
                  Done
                </button>
              )}

              {modal === "triage" && !needsClinicalPatient && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitTriage}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Triage"}
                </button>
              )}

              {modal === "consultation" && !needsClinicalPatient && (
                <>
                  <button type="button" className="prf-btn" onClick={onCheckReadiness}>
                    Check Readiness
                  </button>
                  <button type="button" className="prf-btn" onClick={onToggleAddendumBox}>
                    Add Addendum
                  </button>
                  <button type="button" className="prf-btn" onClick={onSignEncounter} disabled={saving}>
                    Sign Note
                  </button>
                  <button
                    type="button"
                    className="prf-btn pri"
                    onClick={validateAndSubmitConsultation}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Complete Consultation"}
                  </button>
                </>
              )}

              {modal === "orders" && !needsOrderEncounter && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitOrder}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Create Order"}
                </button>
              )}

              {modal === "referral" && !needsClinicalPatient && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitReferral}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Generate Referral"}
                </button>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
