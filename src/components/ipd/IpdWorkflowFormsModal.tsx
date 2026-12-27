import React, { useState } from "react";
import "../patients/PatientRegistrationForm.css";
import { X } from "lucide-react";

export type IpdModal =
  | "waiting"
  | "admission"
  | "allocate"
  | "transfer"
  | "charge"
  | "discharge"
  | "queue"
  | "chart"
  | null;

export const IPD_FORM_STAGES: Array<{
  key: Exclude<IpdModal, null>;
  title: string;
  subtitle: string;
  heading: string;
  description: string;
}> = [
  {
    key: "waiting",
    title: "Waiting list",
    subtitle: "Queued arrivals",
    heading: "Inpatient waiting list",
    description: "Review patients queued for inpatient admission and admit directly into a ward.",
  },
  {
    key: "admission",
    title: "Admission",
    subtitle: "Admit & bed",
    heading: "Electronic inpatient admission",
    description: "Capture admission classification, diagnosis, payer authorization, and initial bed assignment.",
  },
  {
    key: "allocate",
    title: "Bed allocation",
    subtitle: "Occupy or reserve",
    heading: "Ward bed allocation & reservation",
    description: "Assign or temporarily reserve an available bed for the selected admission.",
  },
  {
    key: "transfer",
    title: "Bed transfer",
    subtitle: "Ward move",
    heading: "Ward & bed transfer",
    description: "Move the inpatient to another ward/bed and record clinical authorization.",
  },
  {
    key: "chart",
    title: "Ward chart",
    subtitle: "Summary & round",
    heading: "Inpatient ward chart summary",
    description: "Review current stay observations, allergies, and launch the full Ward Workspace.",
  },
  {
    key: "charge",
    title: "Daily charge",
    subtitle: "Bed billing",
    heading: "Daily bed & accommodation charge",
    description: "Post daily inpatient accommodation or ward service charges to billing.",
  },
  {
    key: "queue",
    title: "Queue patient",
    subtitle: "Route service",
    heading: "Queue inpatient to department",
    description: "Route an active inpatient to Nursing, ICU, Emergency, Theatre, or Pharmacy.",
  },
  {
    key: "discharge",
    title: "Discharge",
    subtitle: "Clearance & exit",
    heading: "Official inpatient discharge",
    description: "Verify clinical clearance, medications, follow-up plan, and discharge disposition.",
  },
];

export interface IpdWorkflowFormsModalProps {
  modal: IpdModal;
  onClose: () => void;
  onStageChange: (stage: Exclude<IpdModal, null>) => void;
  saving: boolean;
  checkedInPatient: any;
  selectedAdmission: any;
  activeAdmissions: any[];
  availableBeds: any[];
  patients?: any[];
  admissionPatientId?: string;
  onAdmissionPatientIdChange?: (id: string) => void;
  onSelectAdmission?: (admission: any) => void;
  onRequestDischarge?: (admission: any) => void;
  waitingTokens?: any[];
  waitingLoading?: boolean;
  onRefreshWaiting?: () => void;
  onAdmitWaitingToken?: (token: any) => void;
  patientNameFn: (row: any) => string;
  admissionBedLabelFn: (row: any) => string;
  losLabelFn: (days: number) => string;
  // Admission
  admissionForm: any;
  onAdmissionFieldChange: (key: string, val: any) => void;
  onSubmitAdmission: () => void;
  // Allocate
  bedAllocationMode: "occupy" | "reserve";
  onBedAllocationModeChange: (mode: "occupy" | "reserve") => void;
  onSubmitAllocate: () => void;
  // Transfer
  transferForm: { toBedId: string; reason: string; authorizedBy: string };
  onTransferFieldChange: (key: string, val: string) => void;
  onSubmitTransfer: () => void;
  // Charge
  chargeForm: { description: string; quantity: string; unitPrice: string; notes: string };
  onChargeFieldChange: (key: string, val: string) => void;
  onSubmitCharge: () => void;
  // Queue
  queuePatientId: string;
  onQueuePatientIdChange: (val: string) => void;
  queueDestination: string;
  onQueueDestinationChange: (val: string) => void;
  queueDestinations: Array<{ label: string; departmentId: string }>;
  onSubmitQueue: () => void;
  // Chart
  onOpenWardWorkspace: () => void;
  // Discharge
  dischargeForm: any;
  onDischargeFieldChange: (key: string, val: any) => void;
  onSubmitDischarge: () => void;
}

export function IpdWorkflowFormsModal(props: IpdWorkflowFormsModalProps) {
  const {
    modal,
    onClose,
    onStageChange,
    saving,
    checkedInPatient,
    selectedAdmission,
    activeAdmissions,
    availableBeds,
    patients = [],
    admissionPatientId = "",
    onAdmissionPatientIdChange,
    onSelectAdmission,
    onRequestDischarge,
    waitingTokens = [],
    waitingLoading = false,
    onRefreshWaiting,
    onAdmitWaitingToken,
    patientNameFn,
    admissionBedLabelFn,
    losLabelFn,
    admissionForm,
    onAdmissionFieldChange,
    onSubmitAdmission,
    bedAllocationMode,
    onBedAllocationModeChange,
    onSubmitAllocate,
    transferForm,
    onTransferFieldChange,
    onSubmitTransfer,
    chargeForm,
    onChargeFieldChange,
    onSubmitCharge,
    queuePatientId,
    onQueuePatientIdChange,
    queueDestination,
    onQueueDestinationChange,
    queueDestinations,
    onSubmitQueue,
    onOpenWardWorkspace,
    dischargeForm,
    onDischargeFieldChange,
    onSubmitDischarge,
  } = props;

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [waitingSearch, setWaitingSearch] = useState("");

  if (!modal) return null;

  const filteredWaiting = waitingTokens.filter((token: any) => {
    const q = waitingSearch.trim().toLowerCase();
    if (!q) return true;
    return [
      token?.patientName,
      token?.patient?.firstName,
      token?.patient?.lastName,
      token?.patientCode,
      token?.mrn,
      token?.tokenNumber,
      token?.status,
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const selectedPatientRecord = patients.find(
    (p: any) => String(p?.id || p?.patientId || "") === String(admissionPatientId || ""),
  );
  const selectedPatientLabel = selectedPatientRecord
    ? [selectedPatientRecord.firstName, selectedPatientRecord.middleName, selectedPatientRecord.lastName]
        .filter(Boolean)
        .join(" ") ||
      selectedPatientRecord.name ||
      selectedPatientRecord.patientCode ||
      "Selected patient"
    : "";

  const activeIndex = Math.max(
    0,
    IPD_FORM_STAGES.findIndex((s) => s.key === modal),
  );
  const activeStage = IPD_FORM_STAGES[activeIndex] || IPD_FORM_STAGES[0];

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleStageSwitch = (stage: Exclude<IpdModal, null>) => {
    setErrors({});
    onStageChange(stage);
  };

  const validateAndSubmitAdmission = () => {
    const nextErr: Record<string, string> = {};
    const resolvedPatientId = String(
      admissionPatientId || checkedInPatient?.patientId || checkedInPatient?.id || "",
    ).trim();
    if (!resolvedPatientId) {
      nextErr.admissionPatientId = "Select a patient to admit.";
    }
    if (!String(admissionForm.admittingClinician || "").trim()) {
      nextErr.admittingClinician = "Admitting clinician is required.";
    }
    if (!String(admissionForm.initialDiagnosis || "").trim()) {
      nextErr.initialDiagnosis = "Admitting diagnosis is required.";
    }
    if (!String(admissionForm.admissionReason || "").trim()) {
      nextErr.admissionReason = "Admission reason / clinical instructions are required.";
    }
    if (!admissionForm.consentObtained) {
      nextErr.consentObtained = "Confirm admission consent has been obtained.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitAdmission();
  };

  const validateAndSubmitAllocate = () => {
    const nextErr: Record<string, string> = {};
    if (!String(admissionForm.bedId || "").trim()) {
      nextErr.bedId = "Select an available bed.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitAllocate();
  };

  const validateAndSubmitTransfer = () => {
    const nextErr: Record<string, string> = {};
    if (!String(transferForm.toBedId || "").trim()) {
      nextErr.toBedId = "Select a destination bed.";
    }
    if (!String(transferForm.authorizedBy || "").trim()) {
      nextErr.authorizedBy = "Authorizing clinician is required.";
    }
    if (!String(transferForm.reason || "").trim()) {
      nextErr.reason = "Reason for transfer is required.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitTransfer();
  };

  const validateAndSubmitCharge = () => {
    const nextErr: Record<string, string> = {};
    if (!String(chargeForm.description || "").trim()) {
      nextErr.description = "Charge description is required.";
    }
    if (!(Number(chargeForm.quantity) >= 1)) {
      nextErr.quantity = "Quantity must be at least 1.";
    }
    if (String(chargeForm.unitPrice || "").trim() === "" || Number(chargeForm.unitPrice) < 0) {
      nextErr.unitPrice = "Enter a valid unit price.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitCharge();
  };

  const validateAndSubmitQueue = () => {
    const nextErr: Record<string, string> = {};
    if (!String(queuePatientId || "").trim()) {
      nextErr.queuePatientId = "Select an active inpatient.";
    }
    if (!String(queueDestination || "").trim()) {
      nextErr.queueDestination = "Select a destination department.";
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitQueue();
  };

  const validateAndSubmitDischarge = () => {
    const nextErr: Record<string, string> = {};
    if (!String(dischargeForm.finalDiagnosis || "").trim()) {
      nextErr.finalDiagnosis = "Final discharge diagnosis is required.";
    }
    if (!String(dischargeForm.dischargeSummary || "").trim()) {
      nextErr.dischargeSummary = "Discharge summary is required.";
    }
    if (!String(dischargeForm.dischargeMedications || "").trim()) {
      nextErr.dischargeMedications = "Document discharge medications (or None prescribed).";
    }
    if (dischargeForm.outcome !== "Died" && !String(dischargeForm.followUpDate || "").trim()) {
      nextErr.followUpDate = "Follow-up date is required.";
    }
    if (!String(dischargeForm.followUpInstructions || "").trim()) {
      nextErr.followUpInstructions = "Follow-up & safety-netting instructions are required.";
    }
    if (dischargeForm.outcome === "Left Against Medical Advice") {
      if (!String(dischargeForm.amaReason || "").trim()) {
        nextErr.amaReason = "AMA reason is required.";
      }
      if (!String(dischargeForm.witness || "").trim()) {
        nextErr.witness = "Witness name is required for LAMA.";
      }
    }
    if (dischargeForm.outcome === "Died" && !String(dischargeForm.deathVerifiedBy || "").trim()) {
      nextErr.deathVerifiedBy = "Verifying clinician is required.";
    }
    if (dischargeForm.outcome === "Absconded") {
      if (!String(dischargeForm.lastKnownLocation || "").trim()) {
        nextErr.lastKnownLocation = "Last known location is required.";
      }
      if (!String(dischargeForm.abscondedReportedBy || "").trim()) {
        nextErr.abscondedReportedBy = "Reporting staff member is required.";
      }
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setErrors({});
    onSubmitDischarge();
  };

  const summaryName =
    modal === "admission"
      ? selectedPatientLabel ||
        String(checkedInPatient?.patientName || checkedInPatient?.name || "Select patient")
      : modal === "waiting"
        ? `${waitingTokens.length} queued`
        : selectedAdmission
          ? patientNameFn(selectedAdmission)
          : "No admission selected";

  const summarySub =
    modal === "admission"
      ? String(
          selectedPatientRecord?.patientCode ||
            selectedPatientRecord?.mrn ||
            checkedInPatient?.mrn ||
            checkedInPatient?.patientCode ||
            checkedInPatient?.idNumber ||
            "Choose patient to admit",
        )
      : modal === "waiting"
        ? "Inpatient arrival queue"
        : selectedAdmission
          ? admissionBedLabelFn(selectedAdmission)
          : "Select an inpatient row";

  const statusText =
    modal === "admission"
      ? "ADMITTING"
      : String(selectedAdmission?.status || "READY").toUpperCase();

  const chipClass = statusText.includes("ADMITTED")
    ? "ok"
    : statusText.includes("DISCHARGE") || statusText.includes("ADMITTING")
      ? "warn"
      : "mid";

  return (
    <div
      className="prf-dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ipdPrfStepTitle"
      onClick={onClose}
    >
      <div className="prf-sheet ipd-prf-sheet" onClick={(e) => e.stopPropagation()}>
        {/* Left Rail — Matching PatientRegistrationForm */}
        <aside className="prf-rail" aria-label="Inpatient workflow stages">
          <div className="prf-mark">
            <svg viewBox="0 0 34 34" fill="none">
              <rect x="1" y="1" width="32" height="32" rx="8" stroke="#10b981" strokeWidth="1.5" />
              <path d="M14 8h6v6h6v6h-6v6h-6v-6H8v-6h6z" fill="#fff" />
            </svg>
            <div>
              <b>Medilink HMIS</b>
              <small>Inpatient (IPD)</small>
            </div>
          </div>

          <div className="prf-rule" />

          <ol className="prf-steps">
            {IPD_FORM_STAGES.map((stage, idx) => {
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
              <div className="prf-b-name">{summaryName}</div>
            </div>
            <div className="prf-b-line">{summarySub}</div>
            <div className="prf-b-line">
              {selectedAdmission
                ? `LOS ${losLabelFn(Number(selectedAdmission.lengthOfStayDays || 0))}`
                : `${availableBeds.length} beds available`}
            </div>
            <span className={`prf-chip ${chipClass}`}>{statusText}</span>
          </div>
        </aside>

        {/* Right Main Column */}
        <div className="prf-main">
          <header className="prf-head">
            <div>
              <small>Step {activeIndex + 1} of {IPD_FORM_STAGES.length}</small>
              <h2 id="ipdPrfStepTitle">{activeStage.heading}</h2>
              <p>{activeStage.description}</p>
            </div>
            <button
              className="prf-x"
              type="button"
              onClick={onClose}
              aria-label="Close inpatient form"
            >
              <X size={14} />
            </button>
          </header>

          <div className="prf-body">
            {/* 0. INPATIENT WAITING LIST */}
            {modal === "waiting" && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Waiting list filter</h3>
                  <p>Patients queued from OPD, Emergency, or Registration awaiting inpatient admission.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s5">
                      <label className="prf-label" htmlFor="ipdWaitingSearch">Search waiting patients</label>
                      <input
                        id="ipdWaitingSearch"
                        type="search"
                        placeholder="Search patient name, MRN, or token..."
                        value={waitingSearch}
                        onChange={(e) => setWaitingSearch(e.target.value)}
                      />
                    </div>
                    <div className="prf-field prf-s1" style={{ justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="prf-btn"
                        disabled={waitingLoading}
                        onClick={() => onRefreshWaiting?.()}
                      >
                        {waitingLoading ? "Loading..." : "Refresh"}
                      </button>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Queued for inpatient ({filteredWaiting.length})</h3>
                  {waitingLoading ? (
                    <p className="prf-empty">Loading inpatient queue...</p>
                  ) : filteredWaiting.length === 0 ? (
                    <p className="prf-empty">No patients are currently waiting for inpatient admission. You can still open the Admission step to admit any registered patient.</p>
                  ) : (
                    <div className="opd-waiting-list">
                      {filteredWaiting.map((token: any, idx: number) => {
                        const display =
                          String(
                            token?.patientName ||
                              [token?.patient?.firstName, token?.patient?.lastName].filter(Boolean).join(" ") ||
                              token?.patientCode ||
                              "Patient",
                          ).trim();
                        return (
                          <div className="opd-waiting-row" key={token?.tokenId || token?.id || idx}>
                            <div className="opd-waiting-select" style={{ cursor: "default" }}>
                              <strong>{display}</strong>
                              <span>
                                <b>{token?.tokenNumber || "Queued"}</b>
                                <em>{token?.priority || "NORMAL"}</em>
                                <i>{token?.status || "WAITING"}</i>
                              </span>
                            </div>
                            <button
                              type="button"
                              className="prf-btn pri prf-btn-sm"
                              onClick={() => onAdmitWaitingToken?.(token)}
                            >
                              Admit
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* 1. ELECTRONIC ADMISSION */}
            {modal === "admission" && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Patient to admit</h3>
                  <p>Select a registered patient (or the checked-in patient pre-filled below). Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.admissionPatientId ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdAdmPatient">
                        Patient<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdAdmPatient"
                        value={admissionPatientId}
                        onChange={(e) => {
                          onAdmissionPatientIdChange?.(e.target.value);
                          clearError("admissionPatientId");
                        }}
                      >
                        <option value="">Select a registered patient</option>
                        {checkedInPatient?.patientId || checkedInPatient?.id ? (
                          <option value={String(checkedInPatient.patientId || checkedInPatient.id)}>
                            {String(checkedInPatient.patientName || checkedInPatient.name || "Checked-in patient")}
                            {checkedInPatient.patientCode || checkedInPatient.mrn
                              ? ` · ${checkedInPatient.patientCode || checkedInPatient.mrn}`
                              : ""} (Checked in)
                          </option>
                        ) : null}
                        {patients
                          .filter(
                            (p: any) =>
                              String(p?.id || p?.patientId || "") !==
                              String(checkedInPatient?.patientId || checkedInPatient?.id || ""),
                          )
                          .map((p: any) => {
                            const id = String(p?.id || p?.patientId || "");
                            const label =
                              [p?.firstName, p?.middleName, p?.lastName].filter(Boolean).join(" ") ||
                              p?.name ||
                              p?.patientCode ||
                              id;
                            const code = p?.patientCode || p?.mrn || "";
                            return (
                              <option key={id} value={id}>
                                {label}{code ? ` · ${code}` : ""}
                              </option>
                            );
                          })}
                      </select>
                      <div className="prf-err">{errors.admissionPatientId}</div>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Admission classification &amp; care level</h3>
                  <p>How the patient is being admitted and the required nursing acuity. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdAdmType">
                        Admission type<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdAdmType"
                        value={admissionForm.admissionType}
                        onChange={(e) => onAdmissionFieldChange("admissionType", e.target.value)}
                      >
                        <option value="ELECTIVE">Elective</option>
                        <option value="EMERGENCY">Emergency</option>
                        <option value="TRANSFER">Transfer in</option>
                        <option value="DAY_CASE">Day case</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdAdmSource">
                        Admission source<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdAdmSource"
                        value={admissionForm.admissionSource}
                        onChange={(e) => onAdmissionFieldChange("admissionSource", e.target.value)}
                      >
                        <option>OPD</option>
                        <option>Emergency</option>
                        <option>Maternity</option>
                        <option>Theatre</option>
                        <option>ICU</option>
                        <option>Referral</option>
                        <option>Direct admission</option>
                        <option>Scheduled admission</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdCareLevel">
                        Required care level<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdCareLevel"
                        value={admissionForm.requiredCareLevel}
                        onChange={(e) => onAdmissionFieldChange("requiredCareLevel", e.target.value)}
                      >
                        <option value="GENERAL_WARD">General ward</option>
                        <option value="HIGH_DEPENDENCY">High dependency (HDU)</option>
                        <option value="ICU">Intensive Care (ICU)</option>
                        <option value="ISOLATION">Isolation</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdSeverity">
                        Admission severity<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdSeverity"
                        value={admissionForm.admissionSeverity}
                        onChange={(e) => onAdmissionFieldChange("admissionSeverity", e.target.value)}
                      >
                        <option value="ROUTINE">Routine</option>
                        <option value="URGENT">Urgent</option>
                        <option value="EMERGENCY">Emergency</option>
                        <option value="CRITICAL">Critical</option>
                      </select>
                    </div>

                    <div className={`prf-field prf-s2 ${errors.admittingClinician ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdClinician">
                        Admitting clinician<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdClinician"
                        type="text"
                        placeholder="Clinician name or ID"
                        value={admissionForm.admittingClinician}
                        onChange={(e) => {
                          onAdmissionFieldChange("admittingClinician", e.target.value);
                          clearError("admittingClinician");
                        }}
                      />
                      <div className="prf-err">{errors.admittingClinician}</div>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdLosDays">
                        Expected LOS (days)
                      </label>
                      <input
                        id="ipdLosDays"
                        type="number"
                        min="1"
                        value={admissionForm.expectedLengthOfStayDays}
                        onChange={(e) => onAdmissionFieldChange("expectedLengthOfStayDays", e.target.value)}
                      />
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Clinical diagnosis &amp; safety alerts</h3>
                  <p>Working diagnosis at admission, clinical instructions, and known allergies.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.initialDiagnosis ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdInitDx">
                        Admitting diagnosis<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdInitDx"
                        type="text"
                        placeholder="e.g. Community-acquired pneumonia requiring IV antibiotics"
                        value={admissionForm.initialDiagnosis}
                        onChange={(e) => {
                          onAdmissionFieldChange("initialDiagnosis", e.target.value);
                          clearError("initialDiagnosis");
                        }}
                      />
                      <div className="prf-err">{errors.initialDiagnosis}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.admissionReason ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdAdmReason">
                        Reason &amp; admitting instructions<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="ipdAdmReason"
                        placeholder="Clinical indication for admission, monitoring frequency, and initial orders"
                        value={admissionForm.admissionReason}
                        onChange={(e) => {
                          onAdmissionFieldChange("admissionReason", e.target.value);
                          clearError("admissionReason");
                        }}
                      />
                      <div className="prf-err">{errors.admissionReason}</div>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdAllergies">
                        Allergies &amp; alerts
                      </label>
                      <input
                        id="ipdAllergies"
                        type="text"
                        placeholder="Record known allergies or NKA"
                        value={admissionForm.allergies}
                        onChange={(e) => onAdmissionFieldChange("allergies", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdEdd">
                        Expected discharge date
                      </label>
                      <input
                        id="ipdEdd"
                        type="date"
                        value={admissionForm.expectedDischargeDate}
                        onChange={(e) => onAdmissionFieldChange("expectedDischargeDate", e.target.value)}
                      />
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Ward bed, payer &amp; admission consent</h3>
                  <p>Allocate an initial bed if available and record financial authorization.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdWardBed">
                        Ward &amp; bed
                      </label>
                      <select
                        id="ipdWardBed"
                        value={admissionForm.bedId}
                        onChange={(e) => onAdmissionFieldChange("bedId", e.target.value)}
                      >
                        <option value="">Assign later</option>
                        {availableBeds.map((bed) => (
                          <option key={bed.id} value={bed.id}>
                            {bed.wardName} - {bed.bedNumber} ({bed.bedType || "Bed"})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdScheme">
                        Payer / insurance scheme
                      </label>
                      <input
                        id="ipdScheme"
                        type="text"
                        placeholder="Cash, SHA / NHIF, or insurer"
                        value={admissionForm.insuranceScheme}
                        onChange={(e) => onAdmissionFieldChange("insuranceScheme", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdPreAuth">
                        Pre-authorisation ref
                      </label>
                      <input
                        id="ipdPreAuth"
                        type="text"
                        placeholder="Insurer pre-auth number"
                        value={admissionForm.insurancePreAuth || ""}
                        onChange={(e) => onAdmissionFieldChange("insurancePreAuth", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdAuthStatus">
                        Authorization status
                      </label>
                      <select
                        id="ipdAuthStatus"
                        value={admissionForm.authorizationStatus}
                        onChange={(e) => onAdmissionFieldChange("authorizationStatus", e.target.value)}
                      >
                        <option>PENDING</option>
                        <option>APPROVED</option>
                        <option>NOT_REQUIRED</option>
                        <option>DECLINED</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdDeposit">
                        Initial deposit (KES)
                      </label>
                      <input
                        id="ipdDeposit"
                        type="number"
                        min="0"
                        placeholder="0"
                        value={admissionForm.initialDeposit}
                        onChange={(e) => onAdmissionFieldChange("initialDeposit", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="ipdNotes">
                        Special requirements / nursing notes
                      </label>
                      <textarea
                        id="ipdNotes"
                        placeholder="Dietary, religious, isolation, or mobility precautions"
                        value={admissionForm.notes}
                        onChange={(e) => onAdmissionFieldChange("notes", e.target.value)}
                      />
                    </div>

                    <div className={`prf-field prf-s6 ${errors.consentObtained ? "invalid" : ""}`}>
                      <label className="prf-check">
                        <input
                          type="checkbox"
                          checked={Boolean(admissionForm.consentObtained)}
                          onChange={(e) => {
                            onAdmissionFieldChange("consentObtained", e.target.checked);
                            clearError("consentObtained");
                          }}
                        />
                        <span>
                          Admission consent obtained from patient / guardian<span className="prf-req">*</span>
                        </span>
                      </label>
                      <div className="prf-err">{errors.consentObtained}</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* Active admission picker helper when a record-scoped step is open */}
            {["allocate", "transfer", "charge", "discharge"].includes(modal) && (
              <section className="prf-group" style={{ paddingTop: "8px", paddingBottom: "8px" }}>
                {activeAdmissions.length === 0 ? (
                  <div className="prf-note warn" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                    <div>
                      <b>No active inpatient admissions</b>
                      <span>Admit a patient first before allocating a bed, transferring, posting charges, or discharging.</span>
                    </div>
                    <button type="button" className="prf-btn pri prf-btn-sm" onClick={() => handleStageSwitch("admission")}>
                      Open Admission
                    </button>
                  </div>
                ) : (
                  <div className="prf-fields">
                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="ipdTargetAdmission">Active admission</label>
                      <select
                        id="ipdTargetAdmission"
                        value={String(selectedAdmission?.id || "")}
                        onChange={(e) => {
                          const found = activeAdmissions.find((row: any) => String(row.id) === e.target.value);
                          if (found) onSelectAdmission?.(found);
                        }}
                      >
                        {!selectedAdmission ? <option value="">Select an active admission</option> : null}
                        {activeAdmissions.map((row: any) => (
                          <option key={row.id} value={row.id}>
                            {patientNameFn(row)} · {admissionBedLabelFn(row)} · {row.status}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* 2. BED ALLOCATION & RESERVATION */}
            {modal === "allocate" && activeAdmissions.length > 0 && selectedAdmission && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Allocation mode</h3>
                  <p>Choose whether to occupy the bed immediately or hold it as a temporary reservation.</p>
                  <div className="prf-cards" style={{ gridTemplateColumns: "1fr 1fr" }}>
                    <label className={`prf-opt ${bedAllocationMode === "occupy" ? "selected" : ""}`}>
                      <input
                        type="radio"
                        name="ipdAllocMode"
                        checked={bedAllocationMode === "occupy"}
                        onChange={() => onBedAllocationModeChange("occupy")}
                      />
                      <i />
                      <span>Occupy Immediately</span>
                    </label>
                    <label className={`prf-opt ${bedAllocationMode === "reserve" ? "selected" : ""}`}>
                      <input
                        type="radio"
                        name="ipdAllocMode"
                        checked={bedAllocationMode === "reserve"}
                        onChange={() => onBedAllocationModeChange("reserve")}
                      />
                      <i />
                      <span>Temporary Bed Reservation</span>
                    </label>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Select available ward bed</h3>
                  <p>Only clean, unoccupied beds are listed. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.bedId ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdAllocBed">
                        Available bed<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdAllocBed"
                        value={admissionForm.bedId}
                        onChange={(e) => {
                          onAdmissionFieldChange("bedId", e.target.value);
                          clearError("bedId");
                        }}
                      >
                        <option value="">Choose bed</option>
                        {availableBeds.map((bed) => (
                          <option key={bed.id} value={bed.id}>
                            {bed.wardName} - {bed.bedNumber} ({bed.bedType || "Bed"})
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.bedId}</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 3. WARD & BED TRANSFER */}
            {modal === "transfer" && activeAdmissions.length > 0 && selectedAdmission && (
              <div className="prf-panel">
                <div className="prf-note" style={{ marginBottom: "12px" }}>
                  <b>Current location: {selectedAdmission ? admissionBedLabelFn(selectedAdmission) : "—"}</b>
                  <span>Previous bed will automatically transition to cleaning upon transfer confirmation.</span>
                </div>

                <section className="prf-group" style={{ paddingTop: "6px" }}>
                  <h3>Destination ward &amp; authorization</h3>
                  <p>Select the receiving bed and approving clinician. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s3 ${errors.toBedId ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdToBed">
                        Destination bed<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdToBed"
                        value={transferForm.toBedId}
                        onChange={(e) => {
                          onTransferFieldChange("toBedId", e.target.value);
                          clearError("toBedId");
                        }}
                      >
                        <option value="">Choose destination</option>
                        {availableBeds.map((bed) => (
                          <option key={bed.id} value={bed.id}>
                            {bed.wardName} - {bed.bedNumber} ({bed.bedType || "Bed"})
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.toBedId}</div>
                    </div>

                    <div className={`prf-field prf-s3 ${errors.authorizedBy ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdTransferAuth">
                        Authorised by<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdTransferAuth"
                        type="text"
                        placeholder="Clinician approving transfer"
                        value={transferForm.authorizedBy}
                        onChange={(e) => {
                          onTransferFieldChange("authorizedBy", e.target.value);
                          clearError("authorizedBy");
                        }}
                      />
                      <div className="prf-err">{errors.authorizedBy}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.reason ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdTransferReason">
                        Reason for transfer<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="ipdTransferReason"
                        placeholder="e.g. Step-down from HDU to general medical ward, or isolation required"
                        value={transferForm.reason}
                        onChange={(e) => {
                          onTransferFieldChange("reason", e.target.value);
                          clearError("reason");
                        }}
                      />
                      <div className="prf-err">{errors.reason}</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 4. WARD CHART SUMMARY */}
            {modal === "chart" && (
              <div className="prf-panel">
                {selectedAdmission ? (
                  <section className="prf-group" style={{ paddingTop: "8px" }}>
                    <h3>Active inpatient clinical snapshot</h3>
                    <p>Review admission metadata and open the full Ward Workspace for rounds, vitals, and orders.</p>
                    <dl className="prf-rv">
                      <dt>Patient</dt>
                      <dd>{patientNameFn(selectedAdmission)}</dd>
                      <dt>Ward &amp; Bed</dt>
                      <dd>{admissionBedLabelFn(selectedAdmission)}</dd>
                      <dt>Chief complaint / Dx</dt>
                      <dd>{selectedAdmission.visit?.chiefComplaint || selectedAdmission.initialDiagnosis || "Under care"}</dd>
                      <dt>Length of stay</dt>
                      <dd>{losLabelFn(Number(selectedAdmission.lengthOfStayDays || 0))}</dd>
                      <dt>Severity</dt>
                      <dd>{selectedAdmission.admissionSeverity || "Routine"}</dd>
                      <dt>Allergies</dt>
                      <dd>{selectedAdmission.allergies || "None documented"}</dd>
                      <dt>Admitting clinician</dt>
                      <dd>{selectedAdmission.admittingClinician || "Attending Physician"}</dd>
                      <dt>Payer / Scheme</dt>
                      <dd>{selectedAdmission.insuranceScheme || "Cash"}</dd>
                    </dl>
                  </section>
                ) : (
                  <p className="prf-empty">Select an active inpatient row to inspect the ward chart.</p>
                )}
              </div>
            )}

            {/* 5. DAILY BED CHARGE */}
            {modal === "charge" && activeAdmissions.length > 0 && selectedAdmission && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Inpatient accommodation charge</h3>
                  <p>Post daily bed and ward accommodation fees to the patient&apos;s active inpatient bill.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.description ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdChargeDesc">
                        Charge description<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdChargeDesc"
                        type="text"
                        value={chargeForm.description}
                        onChange={(e) => {
                          onChargeFieldChange("description", e.target.value);
                          clearError("description");
                        }}
                      />
                      <div className="prf-err">{errors.description}</div>
                    </div>

                    <div className={`prf-field prf-s3 ${errors.quantity ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdChargeQty">
                        Quantity (days)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdChargeQty"
                        type="number"
                        min="1"
                        value={chargeForm.quantity}
                        onChange={(e) => {
                          onChargeFieldChange("quantity", e.target.value);
                          clearError("quantity");
                        }}
                      />
                      <div className="prf-err">{errors.quantity}</div>
                    </div>

                    <div className={`prf-field prf-s3 ${errors.unitPrice ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdChargePrice">
                        Unit price (KES)<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdChargePrice"
                        type="number"
                        min="0"
                        value={chargeForm.unitPrice}
                        onChange={(e) => {
                          onChargeFieldChange("unitPrice", e.target.value);
                          clearError("unitPrice");
                        }}
                      />
                      <div className="prf-err">{errors.unitPrice}</div>
                    </div>

                    <div className="prf-field prf-s6">
                      <label className="prf-label" htmlFor="ipdChargeNotes">
                        Billing notes
                      </label>
                      <textarea
                        id="ipdChargeNotes"
                        value={chargeForm.notes}
                        onChange={(e) => onChargeFieldChange("notes", e.target.value)}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* 6. QUEUE INPATIENT */}
            {modal === "queue" && (
              <div className="prf-panel">
                <section className="prf-group" style={{ paddingTop: "8px" }}>
                  <h3>Route active inpatient</h3>
                  <p>Send an admitted patient to a receiving service queue. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s6 ${errors.queuePatientId ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdQueuePatient">
                        Inpatient<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdQueuePatient"
                        value={queuePatientId}
                        onChange={(e) => {
                          onQueuePatientIdChange(e.target.value);
                          clearError("queuePatientId");
                        }}
                      >
                        <option value="">Select an active inpatient</option>
                        {activeAdmissions.map((admission: any) => (
                          <option key={admission.id} value={admission.patientId}>
                            {patientNameFn(admission)} · {admissionBedLabelFn(admission)}
                          </option>
                        ))}
                      </select>
                      <div className="prf-err">{errors.queuePatientId}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.queueDestination ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdQueueDest">
                        Queue to module<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdQueueDest"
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
                  </div>
                </section>
              </div>
            )}

            {/* 7. OFFICIAL INPATIENT DISCHARGE */}
            {modal === "discharge" && activeAdmissions.length > 0 && selectedAdmission && (
              <div className="prf-panel">
                {String(selectedAdmission?.status || "").toUpperCase() !== "DISCHARGE_REQUESTED" && (
                  <div className="prf-note warn" style={{ marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                    <div>
                      <b>Discharge clearance not yet requested</b>
                      <span>Current status: {selectedAdmission?.status}. Start discharge planning to trigger Pharmacy, Nursing, and Billing clearances before final discharge.</span>
                    </div>
                    <button
                      type="button"
                      className="prf-btn pri prf-btn-sm"
                      disabled={saving}
                      onClick={() => onRequestDischarge?.(selectedAdmission)}
                    >
                      Start Discharge Planning
                    </button>
                  </div>
                )}
                <div className="prf-note" style={{ marginBottom: "12px" }}>
                  <b>Discharge clearance gates</b>
                  <span>Doctor order · Pharmacy meds reconciliation · Nursing education · Billing clearance</span>
                </div>

                <section className="prf-group" style={{ paddingTop: "6px" }}>
                  <h3>Discharge disposition &amp; diagnosis</h3>
                  <p>Record final diagnosis, condition at discharge, and clinical summary. Fields with * are mandatory.</p>
                  <div className="prf-fields">
                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdDischargeOutcome">
                        Discharge outcome<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdDischargeOutcome"
                        value={dischargeForm.outcome}
                        onChange={(e) => onDischargeFieldChange("outcome", e.target.value)}
                      >
                        <option>Improved</option>
                        <option>Stable</option>
                        <option>Transferred out</option>
                        <option>Left Against Medical Advice</option>
                        <option>Absconded</option>
                        <option>Died</option>
                        <option>Hospice / Palliative</option>
                      </select>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdCondDischarge">
                        Condition at discharge<span className="prf-req">*</span>
                      </label>
                      <select
                        id="ipdCondDischarge"
                        value={dischargeForm.conditionAtDischarge || "Improved"}
                        onChange={(e) => onDischargeFieldChange("conditionAtDischarge", e.target.value)}
                      >
                        <option>Improved</option>
                        <option>Stable</option>
                        <option>Deteriorated</option>
                        <option>Deceased</option>
                      </select>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.finalDiagnosis ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdFinalDx">
                        Final discharge diagnosis<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdFinalDx"
                        type="text"
                        placeholder="Confirmed diagnosis at discharge (ICD-10)"
                        value={dischargeForm.finalDiagnosis}
                        onChange={(e) => {
                          onDischargeFieldChange("finalDiagnosis", e.target.value);
                          clearError("finalDiagnosis");
                        }}
                      />
                      <div className="prf-err">{errors.finalDiagnosis}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.dischargeSummary ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdDischargeSummary">
                        Summary of stay<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="ipdDischargeSummary"
                        placeholder="Investigations performed, procedures, inpatient treatment response"
                        value={dischargeForm.dischargeSummary}
                        onChange={(e) => {
                          onDischargeFieldChange("dischargeSummary", e.target.value);
                          clearError("dischargeSummary");
                        }}
                      />
                      <div className="prf-err">{errors.dischargeSummary}</div>
                    </div>

                    <div className={`prf-field prf-s6 ${errors.dischargeMedications ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdDischargeMeds">
                        Discharge medications<span className="prf-req">*</span>
                      </label>
                      <input
                        id="ipdDischargeMeds"
                        type="text"
                        placeholder="Medications, dose, frequency, and duration (or None prescribed)"
                        value={dischargeForm.dischargeMedications || ""}
                        onChange={(e) => {
                          onDischargeFieldChange("dischargeMedications", e.target.value);
                          clearError("dischargeMedications");
                        }}
                      />
                      <div className="prf-err">{errors.dischargeMedications}</div>
                    </div>
                  </div>
                </section>

                <section className="prf-group">
                  <h3>Follow-up, care instructions &amp; clearance</h3>
                  <p>Provide post-discharge schedule, wound/dietary guidance, and billing override if authorized.</p>
                  <div className="prf-fields">
                    <div className={`prf-field prf-s2 ${errors.followUpDate ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdFollowDate">
                        Follow-up date{dischargeForm.outcome !== "Died" ? <span className="prf-req">*</span> : null}
                      </label>
                      <input
                        id="ipdFollowDate"
                        type="date"
                        value={dischargeForm.followUpDate || ""}
                        onChange={(e) => {
                          onDischargeFieldChange("followUpDate", e.target.value);
                          clearError("followUpDate");
                        }}
                      />
                      <div className="prf-err">{errors.followUpDate}</div>
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdFollowDoc">
                        Follow-up clinician
                      </label>
                      <input
                        id="ipdFollowDoc"
                        type="text"
                        placeholder="Clinic or doctor name"
                        value={dischargeForm.followUpDoctor || ""}
                        onChange={(e) => onDischargeFieldChange("followUpDoctor", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s2">
                      <label className="prf-label" htmlFor="ipdReferBack">
                        Referring back / transfer facility
                      </label>
                      <input
                        id="ipdReferBack"
                        type="text"
                        placeholder="Receiving facility if transferred"
                        value={dischargeForm.referringBackTo || ""}
                        onChange={(e) => onDischargeFieldChange("referringBackTo", e.target.value)}
                      />
                    </div>

                    <div className={`prf-field prf-s6 ${errors.followUpInstructions ? "invalid" : ""}`}>
                      <label className="prf-label" htmlFor="ipdFollowInst">
                        Follow-up &amp; red-flag instructions<span className="prf-req">*</span>
                      </label>
                      <textarea
                        id="ipdFollowInst"
                        placeholder="Warning signs to return immediately, activity restrictions"
                        value={dischargeForm.followUpInstructions || ""}
                        onChange={(e) => {
                          onDischargeFieldChange("followUpInstructions", e.target.value);
                          clearError("followUpInstructions");
                        }}
                      />
                      <div className="prf-err">{errors.followUpInstructions}</div>
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdWoundCare">
                        Wound care instructions
                      </label>
                      <textarea
                        id="ipdWoundCare"
                        placeholder="Dressing changes and surgical site care"
                        value={dischargeForm.woundCareInstructions || ""}
                        onChange={(e) => onDischargeFieldChange("woundCareInstructions", e.target.value)}
                      />
                    </div>

                    <div className="prf-field prf-s3">
                      <label className="prf-label" htmlFor="ipdDietary">
                        Dietary instructions
                      </label>
                      <textarea
                        id="ipdDietary"
                        placeholder="Dietary modifications or fluid restrictions"
                        value={dischargeForm.dietaryInstructions || ""}
                        onChange={(e) => onDischargeFieldChange("dietaryInstructions", e.target.value)}
                      />
                    </div>

                    {dischargeForm.outcome === "Left Against Medical Advice" && (
                      <>
                        <div className={`prf-field prf-s6 ${errors.amaReason ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="ipdAmaReason">
                            AMA reason<span className="prf-req">*</span>
                          </label>
                          <textarea
                            id="ipdAmaReason"
                            value={dischargeForm.amaReason}
                            onChange={(e) => {
                              onDischargeFieldChange("amaReason", e.target.value);
                              clearError("amaReason");
                            }}
                          />
                          <div className="prf-err">{errors.amaReason}</div>
                        </div>

                        <div className="prf-field prf-s3">
                          <label className="prf-check">
                            <input
                              type="checkbox"
                              checked={Boolean(dischargeForm.risksExplained)}
                              onChange={(e) => onDischargeFieldChange("risksExplained", e.target.checked)}
                            />
                            <span>Risks explained to patient / guardian</span>
                          </label>
                        </div>

                        <div className={`prf-field prf-s3 ${errors.witness ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="ipdAmaWitness">
                            Witness<span className="prf-req">*</span>
                          </label>
                          <input
                            id="ipdAmaWitness"
                            type="text"
                            value={dischargeForm.witness}
                            onChange={(e) => {
                              onDischargeFieldChange("witness", e.target.value);
                              clearError("witness");
                            }}
                          />
                          <div className="prf-err">{errors.witness}</div>
                        </div>
                      </>
                    )}

                    {dischargeForm.outcome === "Died" && (
                      <div className={`prf-field prf-s6 ${errors.deathVerifiedBy ? "invalid" : ""}`}>
                        <label className="prf-label" htmlFor="ipdDeathVer">
                          Death verified by<span className="prf-req">*</span>
                        </label>
                        <input
                          id="ipdDeathVer"
                          type="text"
                          value={dischargeForm.deathVerifiedBy}
                          onChange={(e) => {
                            onDischargeFieldChange("deathVerifiedBy", e.target.value);
                            clearError("deathVerifiedBy");
                          }}
                        />
                        <div className="prf-err">{errors.deathVerifiedBy}</div>
                      </div>
                    )}

                    {dischargeForm.outcome === "Absconded" && (
                      <>
                        <div className={`prf-field prf-s3 ${errors.lastKnownLocation ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="ipdLastLoc">
                            Last known location<span className="prf-req">*</span>
                          </label>
                          <input
                            id="ipdLastLoc"
                            type="text"
                            value={dischargeForm.lastKnownLocation}
                            onChange={(e) => {
                              onDischargeFieldChange("lastKnownLocation", e.target.value);
                              clearError("lastKnownLocation");
                            }}
                          />
                          <div className="prf-err">{errors.lastKnownLocation}</div>
                        </div>

                        <div className={`prf-field prf-s3 ${errors.abscondedReportedBy ? "invalid" : ""}`}>
                          <label className="prf-label" htmlFor="ipdAbscondRep">
                            Reported by<span className="prf-req">*</span>
                          </label>
                          <input
                            id="ipdAbscondRep"
                            type="text"
                            value={dischargeForm.abscondedReportedBy}
                            onChange={(e) => {
                              onDischargeFieldChange("abscondedReportedBy", e.target.value);
                              clearError("abscondedReportedBy");
                            }}
                          />
                          <div className="prf-err">{errors.abscondedReportedBy}</div>
                        </div>
                      </>
                    )}

                    {(dischargeForm.outcome === "Died" || dischargeForm.outcome === "Absconded") && (
                      <div className="prf-field prf-s6">
                        <label className="prf-label" htmlFor="ipdNotifNotes">
                          Notification / escalation notes
                        </label>
                        <textarea
                          id="ipdNotifNotes"
                          value={dischargeForm.notificationNotes}
                          onChange={(e) => onDischargeFieldChange("notificationNotes", e.target.value)}
                        />
                      </div>
                    )}

                    <div className="prf-field prf-s6">
                      <label className="prf-check">
                        <input
                          type="checkbox"
                          checked={Boolean(dischargeForm.forceDischarge)}
                          onChange={(e) => onDischargeFieldChange("forceDischarge", e.target.checked)}
                        />
                        <span>Payment arrangement approved (Override billing hard stop)</span>
                      </label>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>

          <footer className="prf-foot">
            <button type="button" className="prf-btn ghost" onClick={onClose}>
              Cancel
            </button>
            <div className="prf-acts">
              {modal === "waiting" && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={() => handleStageSwitch("admission")}
                >
                  New Admission Order
                </button>
              )}

              {modal === "admission" && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitAdmission}
                  disabled={saving}
                >
                  {saving ? "Admitting..." : "Confirm Admission"}
                </button>
              )}

              {modal === "allocate" && selectedAdmission && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitAllocate}
                  disabled={saving || availableBeds.length === 0}
                >
                  {saving
                    ? "Processing..."
                    : bedAllocationMode === "reserve"
                      ? "Confirm Bed Reservation"
                      : "Confirm Bed Allocation"}
                </button>
              )}

              {modal === "transfer" && selectedAdmission && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitTransfer}
                  disabled={saving}
                >
                  {saving ? "Transferring..." : "Confirm Transfer"}
                </button>
              )}

              {modal === "chart" && selectedAdmission && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={onOpenWardWorkspace}
                >
                  Open Ward Workspace
                </button>
              )}

              {modal === "charge" && selectedAdmission && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitCharge}
                  disabled={saving}
                >
                  {saving ? "Posting..." : "Post Charge"}
                </button>
              )}

              {modal === "queue" && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitQueue}
                  disabled={saving || activeAdmissions.length === 0}
                >
                  {saving ? "Queueing..." : "Queue Patient"}
                </button>
              )}

              {modal === "discharge" && selectedAdmission && (
                <button
                  type="button"
                  className="prf-btn pri"
                  onClick={validateAndSubmitDischarge}
                  disabled={saving}
                >
                  {saving ? "Discharging..." : "Confirm Official Discharge"}
                </button>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
