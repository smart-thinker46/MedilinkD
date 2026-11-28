/**
 * Medilink HMIS — Patient Detail View Matrix Registry
 * Canonical standard specification for patient records across the system.
 * 
 * Rules:
 * 1. One master patient record owned by Patient Registration (MRN + patient_id).
 * 2. Shared Patient Header across all modules.
 * 3. Contextual visibility, workflow check-in requirements, and movement engine locking.
 * 4. Distinct tabs, authoritative owners, and permission keys per module.
 */

export interface PatientDetailTabConfig {
  id: string;
  label: string;
  permission: string;
  dataSource: string;
  readOnly?: boolean;
  authoritativeOwner: string;
}

export interface PatientDetailModuleConfig {
  moduleCode: string;
  moduleName: string;
  category: "journey" | "clinical" | "financial" | "support" | "platform";
  authoritativeOwner: string;
  header: {
    showPatientPhoto: boolean;
    showMRN: boolean;
    showEncounter: boolean;
    showCurrentLocation: boolean;
    showClinicalAlerts: boolean;
    showVitalsStrip: boolean;
  };
  workflow: {
    requiresCheckInForEditing: boolean;
    supportsPatientHandoff: boolean;
    lockAfterAcceptedHandoff: boolean;
    isTemporaryService?: boolean; // e.g. lab/radiology does not change primary care location
  };
  tabs: PatientDetailTabConfig[];
  quickActions: Array<{
    id: string;
    label: string;
    variant?: "primary" | "secondary" | "danger";
    requiredPermission: string;
  }>;
}

export const PATIENT_DETAIL_VIEW_MATRIX: Record<string, PatientDetailModuleConfig> = {
  // ── A. PATIENT ENTRY, REGISTRATION AND MOVEMENT MODULES ──
  "registration": {
    moduleCode: "PAT_REG",
    moduleName: "Patient Registration",
    category: "journey",
    authoritativeOwner: "Patient Registration",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "overview", label: "Overview", permission: "patients:read", dataSource: "patient.overview", authoritativeOwner: "Patient Registration" },
      { id: "demographics", label: "Demographics", permission: "patients:read", dataSource: "patient.demographics", authoritativeOwner: "Patient Registration" },
      { id: "identifiers", label: "Identifiers", permission: "patients:read", dataSource: "patient.identifiers", authoritativeOwner: "Patient Registration" },
      { id: "contacts", label: "Contacts", permission: "patients:read", dataSource: "patient.contacts", authoritativeOwner: "Patient Registration" },
      { id: "next_of_kin", label: "Next of Kin", permission: "patients:read", dataSource: "patient.kin", authoritativeOwner: "Patient Registration" },
      { id: "insurance", label: "Insurance", permission: "insurance:read", dataSource: "patient.insurance", authoritativeOwner: "Insurance Management" },
      { id: "consent", label: "Consent", permission: "consent:read", dataSource: "patient.consent", authoritativeOwner: "Consent Management" },
      { id: "documents", label: "Documents", permission: "docs:read", dataSource: "patient.docs", authoritativeOwner: "Document Management" },
      { id: "reg_history", label: "Registration History", permission: "patients:audit", dataSource: "patient.audit", authoritativeOwner: "Patient Registration" },
      { id: "duplicate_review", label: "Duplicate Review", permission: "patients:merge", dataSource: "patient.duplicates", authoritativeOwner: "Patient Registration" },
    ],
    quickActions: [
      { id: "edit_profile", label: "Edit Patient Identity", variant: "primary", requiredPermission: "patients:update" },
      { id: "print_card", label: "Print Patient Card", variant: "secondary", requiredPermission: "patients:read" },
      { id: "merge_record", label: "Duplicate Review / Merge", variant: "secondary", requiredPermission: "patients:merge" },
    ],
  },

  "appointments": {
    moduleCode: "APT_MGMT",
    moduleName: "Appointment Management",
    category: "journey",
    authoritativeOwner: "Appointment Management",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "overview", label: "Overview", permission: "appointments:read", dataSource: "apt.overview", authoritativeOwner: "Appointment Management" },
      { id: "appointments", label: "Appointments", permission: "appointments:read", dataSource: "apt.list", authoritativeOwner: "Appointment Management" },
      { id: "history", label: "Appointment History", permission: "appointments:read", dataSource: "apt.history", authoritativeOwner: "Appointment Management" },
      { id: "referrals", label: "Referrals", permission: "referrals:read", dataSource: "apt.referrals", authoritativeOwner: "Referral Management" },
      { id: "preparation", label: "Preparation", permission: "appointments:read", dataSource: "apt.prep", authoritativeOwner: "Appointment Management" },
      { id: "reminders", label: "Reminders", permission: "messaging:read", dataSource: "apt.reminders", authoritativeOwner: "Messaging" },
      { id: "follow_up", label: "Follow-up", permission: "appointments:read", dataSource: "apt.followup", authoritativeOwner: "Appointment Management" },
    ],
    quickActions: [
      { id: "new_booking", label: "Schedule Appointment", variant: "primary", requiredPermission: "appointments:create" },
      { id: "reschedule", label: "Reschedule", variant: "secondary", requiredPermission: "appointments:update" },
      { id: "cancel_booking", label: "Cancel Appointment", variant: "danger", requiredPermission: "appointments:delete" },
    ],
  },

  "queue": {
    moduleCode: "QUEUE_MGMT",
    moduleName: "Queue Management",
    category: "journey",
    authoritativeOwner: "Queue Management",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "queue_details", label: "Queue Details", permission: "queue:read", dataSource: "queue.details", authoritativeOwner: "Queue Management" },
      { id: "current_visit", label: "Current Visit", permission: "encounter:read", dataSource: "queue.encounter", authoritativeOwner: "Encounter Management" },
      { id: "movement_history", label: "Movement History", permission: "movement:read", dataSource: "queue.movement", authoritativeOwner: "Patient Flow & Movement" },
      { id: "destination", label: "Destination", permission: "queue:read", dataSource: "queue.dest", authoritativeOwner: "Queue Management" },
      { id: "handover", label: "Handover", permission: "movement:handover", dataSource: "queue.handover", authoritativeOwner: "Patient Flow & Movement" },
    ],
    quickActions: [
      { id: "call_patient", label: "Call Patient", variant: "primary", requiredPermission: "queue:call" },
      { id: "route_patient", label: "Route to Service", variant: "secondary", requiredPermission: "queue:route" },
      { id: "mark_noshow", label: "Mark No-Show", variant: "danger", requiredPermission: "queue:update" },
    ],
  },

  "movement": {
    moduleCode: "PAT_FLOW",
    moduleName: "Patient Flow & Movement",
    category: "journey",
    authoritativeOwner: "Patient Flow & Movement Engine",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "movement_overview", label: "Movement Overview", permission: "movement:read", dataSource: "flow.overview", authoritativeOwner: "Patient Flow & Movement Engine" },
      { id: "current_location", label: "Current Location", permission: "movement:read", dataSource: "flow.location", authoritativeOwner: "Patient Flow & Movement Engine" },
      { id: "movement_history", label: "Movement History", permission: "movement:read", dataSource: "flow.history", authoritativeOwner: "Patient Flow & Movement Engine" },
      { id: "transfer_details", label: "Transfer Details", permission: "movement:transfer", dataSource: "flow.transfer", authoritativeOwner: "Patient Flow & Movement Engine" },
      { id: "handover", label: "Handover", permission: "movement:handover", dataSource: "flow.handover", authoritativeOwner: "Patient Flow & Movement Engine" },
      { id: "acceptance", label: "Acceptance", permission: "movement:accept", dataSource: "flow.accept", authoritativeOwner: "Patient Flow & Movement Engine" },
      { id: "movement_audit", label: "Movement Audit", permission: "movement:audit", dataSource: "flow.audit", authoritativeOwner: "Patient Flow & Movement Engine" },
    ],
    quickActions: [
      { id: "transfer_care", label: "Initiate Transfer", variant: "primary", requiredPermission: "movement:transfer" },
      { id: "accept_handover", label: "Accept Handover", variant: "secondary", requiredPermission: "movement:accept" },
    ],
  },

  "opd": {
    moduleCode: "CLIN_OPD",
    moduleName: "Outpatient / OPD",
    category: "clinical",
    authoritativeOwner: "Outpatient Department (OPD)",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "clinical_overview", label: "Clinical Overview", permission: "opd:read", dataSource: "opd.overview", authoritativeOwner: "OPD" },
      { id: "consultation", label: "Consultation", permission: "opd:write", dataSource: "opd.consult", authoritativeOwner: "OPD" },
      { id: "history", label: "History", permission: "emr:read", dataSource: "emr.history", authoritativeOwner: "EMR" },
      { id: "vitals", label: "Vitals", permission: "vitals:read", dataSource: "clinical.vitals", authoritativeOwner: "Clinical Observation" },
      { id: "diagnoses", label: "Diagnoses", permission: "opd:write", dataSource: "opd.diagnoses", authoritativeOwner: "OPD" },
      { id: "orders", label: "Orders", permission: "orders:create", dataSource: "opd.orders", authoritativeOwner: "Ordering Module" },
      { id: "results", label: "Results", permission: "results:read", dataSource: "diag.results", authoritativeOwner: "Laboratory / Radiology" },
      { id: "prescriptions", label: "Prescriptions", permission: "rx:create", dataSource: "opd.prescriptions", authoritativeOwner: "Prescribing Module" },
      { id: "referrals", label: "Referrals", permission: "referrals:create", dataSource: "opd.referrals", authoritativeOwner: "Referral Management" },
      { id: "follow_up", label: "Follow-up", permission: "opd:write", dataSource: "opd.followup", authoritativeOwner: "OPD" },
    ],
    quickActions: [
      { id: "check_in_opd", label: "Check In to OPD", variant: "primary", requiredPermission: "opd:checkin" },
      { id: "save_consultation", label: "Save Consultation", variant: "secondary", requiredPermission: "opd:write" },
      { id: "prescribe_rx", label: "Order Prescription", variant: "secondary", requiredPermission: "rx:create" },
      { id: "order_lab", label: "Order Lab / Rad", variant: "secondary", requiredPermission: "orders:create" },
      { id: "transfer_inpatient", label: "Admit to Inpatient", variant: "secondary", requiredPermission: "movement:transfer" },
    ],
  },

  "emergency": {
    moduleCode: "CLIN_ED",
    moduleName: "Emergency Department",
    category: "clinical",
    authoritativeOwner: "Emergency Department",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "emergency_overview", label: "Emergency Overview", permission: "er:read", dataSource: "er.overview", authoritativeOwner: "Emergency Department" },
      { id: "triage", label: "Triage", permission: "er:triage", dataSource: "er.triage", authoritativeOwner: "Emergency Department" },
      { id: "assessment", label: "Assessment", permission: "er:write", dataSource: "er.assessment", authoritativeOwner: "Emergency Department" },
      { id: "observations", label: "Observations", permission: "vitals:read", dataSource: "clinical.vitals", authoritativeOwner: "Clinical Observation" },
      { id: "treatment", label: "Treatment", permission: "er:write", dataSource: "er.treatment", authoritativeOwner: "Emergency Department" },
      { id: "investigations", label: "Investigations", permission: "orders:create", dataSource: "er.investigations", authoritativeOwner: "Laboratory / Radiology" },
      { id: "procedures", label: "Procedures", permission: "er:write", dataSource: "er.procedures", authoritativeOwner: "Emergency Department" },
      { id: "disposition", label: "Disposition", permission: "er:disposition", dataSource: "er.disposition", authoritativeOwner: "Emergency Department" },
      { id: "handover", label: "Handover", permission: "movement:handover", dataSource: "er.handover", authoritativeOwner: "Patient Flow & Movement" },
    ],
    quickActions: [
      { id: "triage_patient", label: "Assign Triage Priority", variant: "primary", requiredPermission: "er:triage" },
      { id: "resuscitation_code", label: "Trigger Code Blue", variant: "danger", requiredPermission: "er:alert" },
      { id: "admit_emergency", label: "Emergency Admission", variant: "secondary", requiredPermission: "movement:transfer" },
    ],
  },

  "inpatient": {
    moduleCode: "CLIN_IPD",
    moduleName: "Inpatient Management",
    category: "clinical",
    authoritativeOwner: "Inpatient Management",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "admission_overview", label: "Admission Overview", permission: "ipd:read", dataSource: "ipd.overview", authoritativeOwner: "Inpatient Management" },
      { id: "clinical_record", label: "Clinical Record", permission: "ipd:write", dataSource: "ipd.notes", authoritativeOwner: "Inpatient Management" },
      { id: "nursing", label: "Nursing", permission: "nursing:read", dataSource: "nursing.care", authoritativeOwner: "Nursing Services" },
      { id: "observations", label: "Observations", permission: "vitals:read", dataSource: "clinical.vitals", authoritativeOwner: "Clinical Observation" },
      { id: "medication", label: "Medication", permission: "nursing:mar", dataSource: "nursing.mar", authoritativeOwner: "Nursing / Pharmacy" },
      { id: "investigations", label: "Investigations", permission: "results:read", dataSource: "diag.results", authoritativeOwner: "Laboratory / Radiology" },
      { id: "procedures", label: "Procedures", permission: "theatre:read", dataSource: "theatre.proc", authoritativeOwner: "Theatre / Surgery" },
      { id: "bed_history", label: "Bed History", permission: "bed:read", dataSource: "bed.history", authoritativeOwner: "Bed & Ward Management" },
      { id: "discharge", label: "Discharge", permission: "ipd:discharge", dataSource: "ipd.discharge", authoritativeOwner: "Inpatient Management" },
      { id: "financial_summary", label: "Financial Summary", permission: "billing:read", dataSource: "billing.summary", authoritativeOwner: "Billing and Revenue" },
    ],
    quickActions: [
      { id: "discharge_planning", label: "Plan Discharge", variant: "primary", requiredPermission: "ipd:discharge" },
      { id: "ward_transfer", label: "Transfer Ward/Bed", variant: "secondary", requiredPermission: "bed:transfer" },
      { id: "clinical_round", label: "Add Doctor Round Note", variant: "secondary", requiredPermission: "ipd:write" },
    ],
  },

  "bed_management": {
    moduleCode: "BED_MGMT",
    moduleName: "Bed & Ward Management",
    category: "journey",
    authoritativeOwner: "Bed & Ward Management",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "bed_assignment", label: "Bed Assignment", permission: "bed:write", dataSource: "bed.current", authoritativeOwner: "Bed & Ward Management" },
      { id: "admission_details", label: "Admission Details", permission: "ipd:read", dataSource: "ipd.admission", authoritativeOwner: "Inpatient Management" },
      { id: "ward_history", label: "Ward History", permission: "bed:read", dataSource: "bed.history", authoritativeOwner: "Bed & Ward Management" },
      { id: "transfer_history", label: "Transfer History", permission: "bed:read", dataSource: "bed.transfers", authoritativeOwner: "Bed & Ward Management" },
      { id: "discharge_status", label: "Discharge Status", permission: "ipd:read", dataSource: "ipd.status", authoritativeOwner: "Inpatient Management" },
    ],
    quickActions: [
      { id: "reassign_bed", label: "Allocate / Move Bed", variant: "primary", requiredPermission: "bed:write" },
      { id: "mark_isolation", label: "Set Isolation Flag", variant: "secondary", requiredPermission: "bed:write" },
    ],
  },

  "ambulance": {
    moduleCode: "AMB_TRANS",
    moduleName: "Ambulance / Emergency Transport",
    category: "journey",
    authoritativeOwner: "Ambulance / Emergency Transport",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "dispatch", label: "Dispatch", permission: "amb:read", dataSource: "amb.dispatch", authoritativeOwner: "Ambulance" },
      { id: "patient_assessment", label: "Patient Assessment", permission: "amb:write", dataSource: "amb.assess", authoritativeOwner: "Ambulance" },
      { id: "observations", label: "Observations", permission: "vitals:read", dataSource: "amb.vitals", authoritativeOwner: "Ambulance" },
      { id: "treatment", label: "Treatment", permission: "amb:write", dataSource: "amb.treatment", authoritativeOwner: "Ambulance" },
      { id: "transport", label: "Transport", permission: "amb:read", dataSource: "amb.transport", authoritativeOwner: "Ambulance" },
      { id: "handover", label: "Handover", permission: "movement:handover", dataSource: "amb.handover", authoritativeOwner: "Ambulance / ED" },
    ],
    quickActions: [
      { id: "complete_handover", label: "ED Arrival Handover", variant: "primary", requiredPermission: "movement:handover" },
    ],
  },

  "referrals": {
    moduleCode: "REF_MGMT",
    moduleName: "Referral Management",
    category: "journey",
    authoritativeOwner: "Referral Management",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "referral_overview", label: "Referral Overview", permission: "referrals:read", dataSource: "ref.overview", authoritativeOwner: "Referral Management" },
      { id: "clinical_summary", label: "Clinical Summary", permission: "emr:read", dataSource: "ref.summary", authoritativeOwner: "Referral Management" },
      { id: "documents", label: "Documents", permission: "docs:read", dataSource: "ref.docs", authoritativeOwner: "Document Management" },
      { id: "status_tracking", label: "Status Tracking", permission: "referrals:read", dataSource: "ref.status", authoritativeOwner: "Referral Management" },
      { id: "receiving_facility", label: "Receiving Facility", permission: "referrals:read", dataSource: "ref.facility", authoritativeOwner: "Referral Management" },
      { id: "outcome", label: "Outcome", permission: "referrals:write", dataSource: "ref.outcome", authoritativeOwner: "Referral Management" },
    ],
    quickActions: [
      { id: "accept_referral", label: "Accept Inbound Referral", variant: "primary", requiredPermission: "referrals:write" },
      { id: "dispatch_outbound", label: "Dispatch Outbound Referral", variant: "secondary", requiredPermission: "referrals:write" },
    ],
  },

  // ── B. CLINICAL, DIAGNOSTIC AND TREATMENT MODULES ──
  "emr": {
    moduleCode: "CLIN_EMR",
    moduleName: "Electronic Medical Records (EMR)",
    category: "clinical",
    authoritativeOwner: "EMR / Clinical Records",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "clinical_overview", label: "Clinical Overview", permission: "emr:read", dataSource: "emr.overview", authoritativeOwner: "EMR" },
      { id: "history", label: "History", permission: "emr:read", dataSource: "emr.history", authoritativeOwner: "EMR" },
      { id: "diagnoses", label: "Diagnoses", permission: "emr:read", dataSource: "emr.dx", authoritativeOwner: "EMR" },
      { id: "notes", label: "Notes", permission: "emr:read", dataSource: "emr.notes", authoritativeOwner: "Clinical Modules" },
      { id: "orders", label: "Orders", permission: "orders:read", dataSource: "emr.orders", authoritativeOwner: "Ordering Modules" },
      { id: "results", label: "Results", permission: "results:read", dataSource: "emr.results", authoritativeOwner: "Laboratory / Radiology" },
      { id: "documents", label: "Documents", permission: "docs:read", dataSource: "emr.docs", authoritativeOwner: "Document Management" },
      { id: "encounter_timeline", label: "Encounter Timeline", permission: "encounter:read", dataSource: "emr.timeline", authoritativeOwner: "Encounter Management" },
    ],
    quickActions: [
      { id: "print_emr", label: "Export Clinical Summary", variant: "secondary", requiredPermission: "emr:export" },
    ],
  },

  "nursing": {
    moduleCode: "CLIN_NUR",
    moduleName: "Nursing Services",
    category: "clinical",
    authoritativeOwner: "Nursing Services",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "nursing_overview", label: "Nursing Overview", permission: "nursing:read", dataSource: "nursing.overview", authoritativeOwner: "Nursing Services" },
      { id: "assessment", label: "Assessment", permission: "nursing:write", dataSource: "nursing.assess", authoritativeOwner: "Nursing Services" },
      { id: "care_plan", label: "Care Plan", permission: "nursing:write", dataSource: "nursing.plan", authoritativeOwner: "Nursing Services" },
      { id: "observations", label: "Observations", permission: "vitals:write", dataSource: "nursing.vitals", authoritativeOwner: "Nursing Services" },
      { id: "mar", label: "Medication Administration", permission: "nursing:mar", dataSource: "nursing.mar", authoritativeOwner: "Nursing Services" },
      { id: "procedures", label: "Procedures", permission: "nursing:write", dataSource: "nursing.procedures", authoritativeOwner: "Nursing Services" },
      { id: "handover", label: "Handover", permission: "nursing:handover", dataSource: "nursing.handover", authoritativeOwner: "Nursing Services" },
      { id: "notes", label: "Notes", permission: "nursing:write", dataSource: "nursing.notes", authoritativeOwner: "Nursing Services" },
    ],
    quickActions: [
      { id: "record_vitals", label: "Record Vital Signs", variant: "primary", requiredPermission: "vitals:write" },
      { id: "administer_med", label: "Log Medication (MAR)", variant: "secondary", requiredPermission: "nursing:mar" },
      { id: "shift_handover", label: "Submit Shift Handover", variant: "secondary", requiredPermission: "nursing:handover" },
    ],
  },

  "laboratory": {
    moduleCode: "DIAG_LAB",
    moduleName: "Laboratory",
    category: "clinical",
    authoritativeOwner: "Laboratory",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
      isTemporaryService: true, // does NOT change primary care location
    },
    tabs: [
      { id: "lab_overview", label: "Lab Overview", permission: "lab:read", dataSource: "lab.overview", authoritativeOwner: "Laboratory" },
      { id: "orders", label: "Orders", permission: "lab:read", dataSource: "lab.orders", authoritativeOwner: "Laboratory" },
      { id: "specimens", label: "Specimens", permission: "lab:specimens", dataSource: "lab.specimens", authoritativeOwner: "Laboratory" },
      { id: "results", label: "Results", permission: "lab:results", dataSource: "lab.results", authoritativeOwner: "Laboratory" },
      { id: "trends", label: "Trends", permission: "lab:read", dataSource: "lab.trends", authoritativeOwner: "Laboratory" },
      { id: "critical_results", label: "Critical Results", permission: "lab:critical", dataSource: "lab.critical", authoritativeOwner: "Laboratory" },
      { id: "history", label: "History", permission: "lab:read", dataSource: "lab.history", authoritativeOwner: "Laboratory" },
    ],
    quickActions: [
      { id: "collect_specimen", label: "Receive / Collect Specimen", variant: "primary", requiredPermission: "lab:specimens" },
      { id: "enter_results", label: "Post Test Results", variant: "secondary", requiredPermission: "lab:results" },
      { id: "authorize_results", label: "Authorize & Release", variant: "secondary", requiredPermission: "lab:authorize" },
    ],
  },

  "radiology": {
    moduleCode: "DIAG_RAD",
    moduleName: "Radiology / Imaging",
    category: "clinical",
    authoritativeOwner: "Radiology",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
      isTemporaryService: true,
    },
    tabs: [
      { id: "imaging_overview", label: "Imaging Overview", permission: "rad:read", dataSource: "rad.overview", authoritativeOwner: "Radiology" },
      { id: "orders", label: "Orders", permission: "rad:read", dataSource: "rad.orders", authoritativeOwner: "Radiology" },
      { id: "scheduling", label: "Scheduling", permission: "rad:schedule", dataSource: "rad.schedule", authoritativeOwner: "Radiology" },
      { id: "studies", label: "Studies", permission: "rad:read", dataSource: "rad.studies", authoritativeOwner: "Radiology" },
      { id: "images", label: "Images", permission: "rad:pacs", dataSource: "rad.pacs", authoritativeOwner: "Radiology / PACS" },
      { id: "reports", label: "Reports", permission: "rad:reports", dataSource: "rad.reports", authoritativeOwner: "Radiology" },
      { id: "previous_imaging", label: "Previous Imaging", permission: "rad:read", dataSource: "rad.prev", authoritativeOwner: "Radiology" },
    ],
    quickActions: [
      { id: "perform_study", label: "Start Imaging Study", variant: "primary", requiredPermission: "rad:perform" },
      { id: "dictate_report", label: "Authorize Diagnostic Report", variant: "secondary", requiredPermission: "rad:reports" },
    ],
  },

  "pharmacy": {
    moduleCode: "CLIN_PHARM",
    moduleName: "Pharmacy",
    category: "clinical",
    authoritativeOwner: "Pharmacy",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
      isTemporaryService: true,
    },
    tabs: [
      { id: "pharmacy_overview", label: "Pharmacy Overview", permission: "pharmacy:read", dataSource: "rx.overview", authoritativeOwner: "Pharmacy" },
      { id: "prescriptions", label: "Prescriptions", permission: "pharmacy:read", dataSource: "rx.prescriptions", authoritativeOwner: "Prescribing Clinical Module" },
      { id: "medication_history", label: "Medication History", permission: "pharmacy:read", dataSource: "rx.history", authoritativeOwner: "Pharmacy" },
      { id: "allergies", label: "Allergies", permission: "pharmacy:read", dataSource: "emr.allergies", authoritativeOwner: "EMR" },
      { id: "dispensing", label: "Dispensing", permission: "pharmacy:dispense", dataSource: "rx.dispensing", authoritativeOwner: "Pharmacy" },
      { id: "clinical_alerts", label: "Clinical Alerts", permission: "pharmacy:read", dataSource: "rx.interactions", authoritativeOwner: "Pharmacy" },
      { id: "reconciliation", label: "Reconciliation", permission: "pharmacy:write", dataSource: "rx.recon", authoritativeOwner: "Pharmacy" },
    ],
    quickActions: [
      { id: "dispense_rx", label: "Dispense Prescribed Drugs", variant: "primary", requiredPermission: "pharmacy:dispense" },
      { id: "substitute_generic", label: "Clinical Substitution", variant: "secondary", requiredPermission: "pharmacy:write" },
    ],
  },

  "pharmacy_pos": {
    moduleCode: "PHARM_POS",
    moduleName: "Pharmacy POS",
    category: "clinical",
    authoritativeOwner: "Pharmacy POS / Retail",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: false,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "customer_overview", label: "Patient / Customer Overview", permission: "pos:read", dataSource: "pos.cust", authoritativeOwner: "Pharmacy POS" },
      { id: "sales", label: "Sales", permission: "pos:write", dataSource: "pos.sales", authoritativeOwner: "Pharmacy POS" },
      { id: "transactions", label: "Transactions", permission: "pos:read", dataSource: "pos.tx", authoritativeOwner: "Pharmacy POS" },
      { id: "payments", label: "Payments", permission: "pos:payments", dataSource: "pos.payments", authoritativeOwner: "Pharmacy POS" },
      { id: "receipts", label: "Receipts", permission: "pos:read", dataSource: "pos.receipts", authoritativeOwner: "Pharmacy POS" },
      { id: "refunds", label: "Refunds", permission: "pos:refund", dataSource: "pos.refunds", authoritativeOwner: "Pharmacy POS" },
    ],
    quickActions: [
      { id: "process_sale", label: "Complete POS Checkout", variant: "primary", requiredPermission: "pos:write" },
      { id: "print_receipt", label: "Print Receipt", variant: "secondary", requiredPermission: "pos:read" },
    ],
  },

  "theatre": {
    moduleCode: "CLIN_OT",
    moduleName: "Theatre / Surgery",
    category: "clinical",
    authoritativeOwner: "Theatre / Surgery",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "surgical_overview", label: "Surgical Overview", permission: "theatre:read", dataSource: "ot.overview", authoritativeOwner: "Theatre" },
      { id: "pre_operative", label: "Pre-operative", permission: "theatre:write", dataSource: "ot.preop", authoritativeOwner: "Theatre" },
      { id: "consent", label: "Consent", permission: "consent:read", dataSource: "ot.consent", authoritativeOwner: "Consent Management" },
      { id: "schedule", label: "Schedule", permission: "theatre:read", dataSource: "ot.schedule", authoritativeOwner: "Theatre" },
      { id: "checklist", label: "Checklist", permission: "theatre:write", dataSource: "ot.checklist", authoritativeOwner: "Theatre / WHO" },
      { id: "procedure", label: "Procedure", permission: "theatre:write", dataSource: "ot.procedure", authoritativeOwner: "Theatre" },
      { id: "recovery", label: "Recovery", permission: "theatre:write", dataSource: "ot.pacu", authoritativeOwner: "Theatre" },
      { id: "history", label: "History", permission: "theatre:read", dataSource: "ot.history", authoritativeOwner: "Theatre" },
    ],
    quickActions: [
      { id: "start_surgery", label: "Begin Operative Procedure", variant: "primary", requiredPermission: "theatre:write" },
      { id: "post_op_notes", label: "Record Operative Notes", variant: "secondary", requiredPermission: "theatre:write" },
      { id: "pacu_transfer", label: "Transfer to PACU/Recovery", variant: "secondary", requiredPermission: "movement:transfer" },
    ],
  },

  "anaesthesia": {
    moduleCode: "CLIN_ANES",
    moduleName: "Anaesthesia",
    category: "clinical",
    authoritativeOwner: "Anaesthesia",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "anaesthesia_overview", label: "Anaesthesia Overview", permission: "anes:read", dataSource: "anes.overview", authoritativeOwner: "Anaesthesia" },
      { id: "pre_assessment", label: "Pre-assessment", permission: "anes:write", dataSource: "anes.preassess", authoritativeOwner: "Anaesthesia" },
      { id: "plan", label: "Plan", permission: "anes:write", dataSource: "anes.plan", authoritativeOwner: "Anaesthesia" },
      { id: "intra_op", label: "Intra-operative Record", permission: "anes:write", dataSource: "anes.intraop", authoritativeOwner: "Anaesthesia" },
      { id: "recovery", label: "Recovery", permission: "anes:write", dataSource: "anes.recovery", authoritativeOwner: "Anaesthesia" },
      { id: "history", label: "History", permission: "anes:read", dataSource: "anes.history", authoritativeOwner: "Anaesthesia" },
    ],
    quickActions: [
      { id: "airway_signoff", label: "Airway Risk Clearance", variant: "primary", requiredPermission: "anes:write" },
    ],
  },

  "icu": {
    moduleCode: "CLIN_ICU",
    moduleName: "Intensive Care Unit (ICU)",
    category: "clinical",
    authoritativeOwner: "ICU Management",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "icu_overview", label: "ICU Overview", permission: "icu:read", dataSource: "icu.overview", authoritativeOwner: "ICU" },
      { id: "observations", label: "Observations", permission: "vitals:write", dataSource: "icu.vitals", authoritativeOwner: "ICU" },
      { id: "respiratory_support", label: "Respiratory Support", permission: "icu:write", dataSource: "icu.resp", authoritativeOwner: "ICU" },
      { id: "medication", label: "Medication", permission: "icu:mar", dataSource: "icu.meds", authoritativeOwner: "ICU" },
      { id: "fluid_balance", label: "Fluid Balance", permission: "icu:write", dataSource: "icu.fluids", authoritativeOwner: "ICU" },
      { id: "investigations", label: "Investigations", permission: "results:read", dataSource: "diag.results", authoritativeOwner: "Laboratory / Radiology" },
      { id: "procedures", label: "Procedures", permission: "icu:write", dataSource: "icu.procedures", authoritativeOwner: "ICU" },
      { id: "care_plan", label: "Care Plan", permission: "icu:write", dataSource: "icu.plan", authoritativeOwner: "ICU" },
      { id: "handover", label: "Handover", permission: "icu:handover", dataSource: "icu.handover", authoritativeOwner: "ICU" },
    ],
    quickActions: [
      { id: "ventilator_settings", label: "Adjust Ventilation", variant: "primary", requiredPermission: "icu:write" },
      { id: "log_infusion", label: "Log Inotropic Infusion", variant: "secondary", requiredPermission: "icu:write" },
    ],
  },

  "maternity": {
    moduleCode: "CLIN_MAT",
    moduleName: "Maternity",
    category: "clinical",
    authoritativeOwner: "Maternity Management",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "maternity_overview", label: "Maternity Overview", permission: "maternity:read", dataSource: "mat.overview", authoritativeOwner: "Maternity" },
      { id: "antenatal", label: "Antenatal", permission: "maternity:read", dataSource: "mat.anc", authoritativeOwner: "Maternity" },
      { id: "pregnancy_history", label: "Pregnancy History", permission: "maternity:read", dataSource: "mat.history", authoritativeOwner: "Maternity" },
      { id: "labour", label: "Labour", permission: "maternity:write", dataSource: "mat.labour", authoritativeOwner: "Maternity" },
      { id: "delivery", label: "Delivery", permission: "maternity:write", dataSource: "mat.delivery", authoritativeOwner: "Maternity" },
      { id: "postnatal", label: "Postnatal", permission: "maternity:write", dataSource: "mat.postnatal", authoritativeOwner: "Maternity" },
      { id: "newborn_link", label: "Newborn Link", permission: "maternity:write", dataSource: "mat.newborn", authoritativeOwner: "Maternity / NICU" },
    ],
    quickActions: [
      { id: "update_partograph", label: "Update Partograph", variant: "primary", requiredPermission: "maternity:write" },
      { id: "register_delivery", label: "Log Delivery & Apgar", variant: "secondary", requiredPermission: "maternity:write" },
    ],
  },

  "paediatrics": {
    moduleCode: "CLIN_PAED",
    moduleName: "Paediatrics",
    category: "clinical",
    authoritativeOwner: "Paediatrics",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "paediatric_overview", label: "Paediatric Overview", permission: "paeds:read", dataSource: "paeds.overview", authoritativeOwner: "Paediatrics" },
      { id: "growth", label: "Growth", permission: "paeds:write", dataSource: "paeds.growth", authoritativeOwner: "Paediatrics" },
      { id: "immunization", label: "Immunization", permission: "paeds:write", dataSource: "paeds.immun", authoritativeOwner: "Paediatrics" },
      { id: "development", label: "Development", permission: "paeds:write", dataSource: "paeds.dev", authoritativeOwner: "Paediatrics" },
      { id: "clinical_history", label: "Clinical History", permission: "emr:read", dataSource: "paeds.history", authoritativeOwner: "EMR" },
      { id: "observations", label: "Observations", permission: "vitals:read", dataSource: "clinical.vitals", authoritativeOwner: "Clinical Observation" },
      { id: "treatment", label: "Treatment", permission: "paeds:write", dataSource: "paeds.treatment", authoritativeOwner: "Paediatrics" },
    ],
    quickActions: [
      { id: "log_growth", label: "Plot WHO Growth Chart", variant: "primary", requiredPermission: "paeds:write" },
      { id: "administer_vaccine", label: "Record KEPI Vaccine", variant: "secondary", requiredPermission: "paeds:write" },
    ],
  },

  "neonatal": {
    moduleCode: "CLIN_NICU",
    moduleName: "Neonatal Care",
    category: "clinical",
    authoritativeOwner: "Neonatal Care (NICU)",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: true,
      lockAfterAcceptedHandoff: true,
    },
    tabs: [
      { id: "newborn_overview", label: "Newborn Overview", permission: "nicu:read", dataSource: "nicu.overview", authoritativeOwner: "NICU" },
      { id: "birth_details", label: "Birth Details", permission: "nicu:read", dataSource: "nicu.birth", authoritativeOwner: "Maternity" },
      { id: "maternal_link", label: "Maternal Link", permission: "nicu:read", dataSource: "nicu.mother", authoritativeOwner: "Maternity" },
      { id: "observations", label: "Observations", permission: "vitals:write", dataSource: "nicu.vitals", authoritativeOwner: "NICU" },
      { id: "feeding", label: "Feeding", permission: "nicu:write", dataSource: "nicu.feeding", authoritativeOwner: "NICU" },
      { id: "treatment", label: "Treatment", permission: "nicu:write", dataSource: "nicu.treatment", authoritativeOwner: "NICU" },
      { id: "screening", label: "Screening", permission: "nicu:write", dataSource: "nicu.screening", authoritativeOwner: "NICU" },
      { id: "discharge", label: "Discharge", permission: "nicu:discharge", dataSource: "nicu.discharge", authoritativeOwner: "NICU" },
    ],
    quickActions: [
      { id: "incubator_check", label: "Incubator & Temp Log", variant: "primary", requiredPermission: "nicu:write" },
    ],
  },

  "blood_bank": {
    moduleCode: "DIAG_BLOOD",
    moduleName: "Blood Bank",
    category: "clinical",
    authoritativeOwner: "Blood Bank & Transfusion",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
      isTemporaryService: true,
    },
    tabs: [
      { id: "transfusion_overview", label: "Transfusion Overview", permission: "blood:read", dataSource: "blood.overview", authoritativeOwner: "Blood Bank" },
      { id: "blood_group", label: "Blood Group", permission: "blood:read", dataSource: "blood.group", authoritativeOwner: "Blood Bank" },
      { id: "requests", label: "Requests", permission: "blood:read", dataSource: "blood.requests", authoritativeOwner: "Clinical Ordering" },
      { id: "compatibility", label: "Compatibility", permission: "blood:crossmatch", dataSource: "blood.crossmatch", authoritativeOwner: "Blood Bank" },
      { id: "components", label: "Components", permission: "blood:issue", dataSource: "blood.components", authoritativeOwner: "Blood Bank" },
      { id: "administration", label: "Administration", permission: "nursing:write", dataSource: "blood.admin", authoritativeOwner: "Nursing" },
      { id: "reactions", label: "Reactions", permission: "blood:reactions", dataSource: "blood.reactions", authoritativeOwner: "Blood Bank / Clinical" },
      { id: "history", label: "History", permission: "blood:read", dataSource: "blood.history", authoritativeOwner: "Blood Bank" },
    ],
    quickActions: [
      { id: "crossmatch_pack", label: "Crossmatch Blood Pack", variant: "primary", requiredPermission: "blood:crossmatch" },
      { id: "issue_component", label: "Issue Unit to Ward", variant: "secondary", requiredPermission: "blood:issue" },
    ],
  },

  "physiotherapy": {
    moduleCode: "CLIN_PT",
    moduleName: "Physiotherapy / Rehabilitation",
    category: "clinical",
    authoritativeOwner: "Physiotherapy & Rehab",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "rehab_overview", label: "Rehabilitation Overview", permission: "pt:read", dataSource: "pt.overview", authoritativeOwner: "Physiotherapy" },
      { id: "assessment", label: "Assessment", permission: "pt:write", dataSource: "pt.assess", authoritativeOwner: "Physiotherapy" },
      { id: "goals", label: "Goals", permission: "pt:write", dataSource: "pt.goals", authoritativeOwner: "Physiotherapy" },
      { id: "treatment_plan", label: "Treatment Plan", permission: "pt:write", dataSource: "pt.plan", authoritativeOwner: "Physiotherapy" },
      { id: "sessions", label: "Sessions", permission: "pt:write", dataSource: "pt.sessions", authoritativeOwner: "Physiotherapy" },
      { id: "progress", label: "Progress", permission: "pt:write", dataSource: "pt.progress", authoritativeOwner: "Physiotherapy" },
      { id: "follow_up", label: "Follow-up", permission: "pt:read", dataSource: "pt.followup", authoritativeOwner: "Physiotherapy" },
    ],
    quickActions: [
      { id: "log_pt_session", label: "Record Therapy Session", variant: "primary", requiredPermission: "pt:write" },
    ],
  },

  "dental": {
    moduleCode: "CLIN_DENT",
    moduleName: "Dental Services",
    category: "clinical",
    authoritativeOwner: "Dental Services",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "dental_overview", label: "Dental Overview", permission: "dental:read", dataSource: "dent.overview", authoritativeOwner: "Dental" },
      { id: "dental_chart", label: "Dental Chart", permission: "dental:write", dataSource: "dent.chart", authoritativeOwner: "Dental" },
      { id: "examination", label: "Examination", permission: "dental:write", dataSource: "dent.exam", authoritativeOwner: "Dental" },
      { id: "treatment_plan", label: "Treatment Plan", permission: "dental:write", dataSource: "dent.plan", authoritativeOwner: "Dental" },
      { id: "procedures", label: "Procedures", permission: "dental:write", dataSource: "dent.procedures", authoritativeOwner: "Dental" },
      { id: "imaging", label: "Imaging", permission: "rad:read", dataSource: "dent.imaging", authoritativeOwner: "Dental / Radiology" },
      { id: "prescriptions", label: "Prescriptions", permission: "rx:create", dataSource: "dent.rx", authoritativeOwner: "Dental" },
      { id: "history", label: "History", permission: "dental:read", dataSource: "dent.history", authoritativeOwner: "Dental" },
    ],
    quickActions: [
      { id: "update_dental_chart", label: "Update Adult Odontogram", variant: "primary", requiredPermission: "dental:write" },
      { id: "complete_procedure", label: "Record Extraction/Filling", variant: "secondary", requiredPermission: "dental:write" },
    ],
  },

  "mortuary": {
    moduleCode: "SUP_MORT",
    moduleName: "Mortuary Management",
    category: "clinical",
    authoritativeOwner: "Mortuary Management",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: false,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "mortuary_overview", label: "Mortuary Overview", permission: "mortuary:read", dataSource: "mort.overview", authoritativeOwner: "Mortuary" },
      { id: "identification", label: "Identification", permission: "mortuary:read", dataSource: "mort.id", authoritativeOwner: "Mortuary" },
      { id: "receipt", label: "Receipt", permission: "mortuary:write", dataSource: "mort.receipt", authoritativeOwner: "Mortuary" },
      { id: "storage", label: "Storage", permission: "mortuary:write", dataSource: "mort.storage", authoritativeOwner: "Mortuary" },
      { id: "next_of_kin", label: "Next of Kin", permission: "mortuary:read", dataSource: "mort.kin", authoritativeOwner: "Patient Registration" },
      { id: "authorization", label: "Authorization", permission: "mortuary:authorize", dataSource: "mort.auth", authoritativeOwner: "Mortuary" },
      { id: "release", label: "Release", permission: "mortuary:release", dataSource: "mort.release", authoritativeOwner: "Mortuary" },
      { id: "documents", label: "Documents", permission: "docs:read", dataSource: "mort.docs", authoritativeOwner: "Document Management" },
    ],
    quickActions: [
      { id: "assign_vault", label: "Allocate Cold Room / Tray", variant: "primary", requiredPermission: "mortuary:write" },
      { id: "authorize_burial", label: "Authorize Release / Permit", variant: "danger", requiredPermission: "mortuary:release" },
    ],
  },

  // ── C. FINANCIAL, INSURANCE AND PAYMENT MODULES ──
  "billing": {
    moduleCode: "FIN_BILL",
    moduleName: "Billing and Revenue Management",
    category: "financial",
    authoritativeOwner: "Billing and Revenue Management",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: false,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "financial_overview", label: "Financial Overview", permission: "billing:read", dataSource: "bill.overview", authoritativeOwner: "Billing" },
      { id: "accounts", label: "Accounts", permission: "billing:read", dataSource: "bill.accounts", authoritativeOwner: "Billing" },
      { id: "charges", label: "Charges", permission: "billing:write", dataSource: "bill.charges", authoritativeOwner: "Billing" },
      { id: "invoices", label: "Invoices", permission: "billing:write", dataSource: "bill.invoices", authoritativeOwner: "Billing" },
      { id: "payments", label: "Payments", permission: "billing:pay", dataSource: "bill.payments", authoritativeOwner: "Billing / M-Pesa" },
      { id: "balances", label: "Balances", permission: "billing:read", dataSource: "bill.balances", authoritativeOwner: "Billing" },
      { id: "discounts", label: "Discounts", permission: "billing:discount", dataSource: "bill.discounts", authoritativeOwner: "Billing" },
      { id: "statements", label: "Statements", permission: "billing:read", dataSource: "bill.statements", authoritativeOwner: "Billing" },
    ],
    quickActions: [
      { id: "generate_invoice", label: "Generate Interim Bill", variant: "primary", requiredPermission: "billing:write" },
      { id: "accept_cash", label: "Post Payment", variant: "secondary", requiredPermission: "billing:pay" },
      { id: "financial_clearance", label: "Issue Financial Clearance", variant: "secondary", requiredPermission: "billing:clear" },
    ],
  },

  "insurance": {
    moduleCode: "FIN_INS",
    moduleName: "Insurance Management",
    category: "financial",
    authoritativeOwner: "Insurance Management",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: false,
      showClinicalAlerts: false,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "insurance_overview", label: "Insurance Overview", permission: "insurance:read", dataSource: "ins.overview", authoritativeOwner: "Insurance" },
      { id: "coverage", label: "Coverage", permission: "insurance:read", dataSource: "ins.coverage", authoritativeOwner: "Insurance" },
      { id: "eligibility", label: "Eligibility", permission: "insurance:read", dataSource: "ins.eligibility", authoritativeOwner: "Insurance" },
      { id: "authorizations", label: "Authorizations", permission: "insurance:write", dataSource: "ins.auth", authoritativeOwner: "Insurance" },
      { id: "claims", label: "Claims", permission: "insurance:write", dataSource: "ins.claims", authoritativeOwner: "Insurance" },
      { id: "rejections", label: "Rejections", permission: "insurance:read", dataSource: "ins.rejections", authoritativeOwner: "Insurance" },
      { id: "history", label: "History", permission: "insurance:read", dataSource: "ins.history", authoritativeOwner: "Insurance" },
    ],
    quickActions: [
      { id: "verify_sha", label: "Verify SHA / NHIF Eligibility", variant: "primary", requiredPermission: "insurance:verify" },
      { id: "submit_claim", label: "Submit Pre-Auth / Claim", variant: "secondary", requiredPermission: "insurance:write" },
    ],
  },

  "revenue": {
    moduleCode: "FIN_RCM",
    moduleName: "Revenue Cycle Management",
    category: "financial",
    authoritativeOwner: "Revenue Cycle Management",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: false,
      showClinicalAlerts: false,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "revenue_overview", label: "Revenue Overview", permission: "rcm:read", dataSource: "rcm.overview", authoritativeOwner: "Revenue Cycle" },
      { id: "charges", label: "Charges", permission: "rcm:read", dataSource: "rcm.charges", authoritativeOwner: "Billing" },
      { id: "claims", label: "Claims", permission: "rcm:read", dataSource: "rcm.claims", authoritativeOwner: "Insurance" },
      { id: "receivables", label: "Receivables", permission: "rcm:read", dataSource: "rcm.ar", authoritativeOwner: "Revenue Cycle" },
      { id: "denials", label: "Denials", permission: "rcm:write", dataSource: "rcm.denials", authoritativeOwner: "Revenue Cycle" },
      { id: "collections", label: "Collections", permission: "rcm:write", dataSource: "rcm.collections", authoritativeOwner: "Revenue Cycle" },
      { id: "reconciliation", label: "Reconciliation", permission: "rcm:recon", dataSource: "rcm.recon", authoritativeOwner: "Revenue Cycle" },
    ],
    quickActions: [
      { id: "appeal_denial", label: "Process Claim Appeal", variant: "primary", requiredPermission: "rcm:write" },
    ],
  },

  "accounting": {
    moduleCode: "FIN_ACCT",
    moduleName: "Accounting and Finance",
    category: "financial",
    authoritativeOwner: "Accounting and Finance",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: false,
      showCurrentLocation: false,
      showClinicalAlerts: false,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "transaction_details", label: "Transaction Details", permission: "acct:read", dataSource: "acct.tx", authoritativeOwner: "Accounting" },
      { id: "allocations", label: "Allocations", permission: "acct:read", dataSource: "acct.alloc", authoritativeOwner: "Accounting" },
      { id: "receipts", label: "Receipts", permission: "acct:read", dataSource: "acct.receipts", authoritativeOwner: "Accounting" },
      { id: "journal_references", label: "Journal References", permission: "acct:read", dataSource: "acct.journal", authoritativeOwner: "Accounting" },
      { id: "reconciliation", label: "Reconciliation", permission: "acct:write", dataSource: "acct.recon", authoritativeOwner: "Accounting" },
      { id: "audit", label: "Audit", permission: "acct:audit", dataSource: "acct.audit", authoritativeOwner: "Accounting" },
    ],
    quickActions: [
      { id: "reconcile_ledger", label: "Reconcile Journal Entry", variant: "primary", requiredPermission: "acct:write" },
    ],
  },

  // ── D. EXTENDED CARE & SUPPORT MODULES ──
  "telemedicine": {
    moduleCode: "EXT_TELEM",
    moduleName: "Telemedicine",
    category: "support",
    authoritativeOwner: "Telemedicine",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "consultation_overview", label: "Consultation Overview", permission: "telem:read", dataSource: "telem.overview", authoritativeOwner: "Telemedicine" },
      { id: "patient_history", label: "Patient History", permission: "emr:read", dataSource: "emr.history", authoritativeOwner: "EMR" },
      { id: "virtual_session", label: "Virtual Session", permission: "telem:video", dataSource: "telem.session", authoritativeOwner: "Telemedicine" },
      { id: "clinical_notes", label: "Clinical Notes", permission: "telem:write", dataSource: "telem.notes", authoritativeOwner: "Telemedicine" },
      { id: "prescriptions", label: "Prescriptions", permission: "rx:create", dataSource: "telem.rx", authoritativeOwner: "Telemedicine" },
      { id: "documents", label: "Documents", permission: "docs:read", dataSource: "telem.docs", authoritativeOwner: "Document Management" },
      { id: "follow_up", label: "Follow-up", permission: "telem:write", dataSource: "telem.followup", authoritativeOwner: "Telemedicine" },
    ],
    quickActions: [
      { id: "start_video", label: "Launch WebRTC Consultation", variant: "primary", requiredPermission: "telem:video" },
      { id: "send_e_prescription", label: "Dispatch E-Prescription", variant: "secondary", requiredPermission: "rx:create" },
    ],
  },

  "feedback": {
    moduleCode: "EXT_FEEDBACK",
    moduleName: "Patient Feedback",
    category: "support",
    authoritativeOwner: "Patient Feedback",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: false,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "feedback_overview", label: "Feedback Overview", permission: "feedback:read", dataSource: "pf.overview", authoritativeOwner: "Patient Feedback" },
      { id: "surveys", label: "Surveys", permission: "feedback:read", dataSource: "pf.surveys", authoritativeOwner: "Patient Feedback" },
      { id: "complaints", label: "Complaints", permission: "feedback:write", dataSource: "pf.complaints", authoritativeOwner: "Patient Feedback" },
      { id: "investigations", label: "Investigations", permission: "feedback:investigate", dataSource: "pf.investigations", authoritativeOwner: "Patient Feedback" },
      { id: "resolution", label: "Resolution", permission: "feedback:resolve", dataSource: "pf.resolution", authoritativeOwner: "Patient Feedback" },
      { id: "communication", label: "Communication", permission: "messaging:write", dataSource: "pf.comm", authoritativeOwner: "Messaging" },
      { id: "history", label: "History", permission: "feedback:read", dataSource: "pf.history", authoritativeOwner: "Patient Feedback" },
    ],
    quickActions: [
      { id: "service_recovery", label: "Log Service Recovery", variant: "primary", requiredPermission: "feedback:resolve" },
    ],
  },

  "community": {
    moduleCode: "EXT_CHW",
    moduleName: "Community Health & CHW",
    category: "support",
    authoritativeOwner: "Community Health",
    header: {
      showPatientPhoto: false,
      showMRN: true,
      showEncounter: false,
      showCurrentLocation: false,
      showClinicalAlerts: false,
      showVitalsStrip: false,
    },
    workflow: {
      requiresCheckInForEditing: false,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "community_overview", label: "Community Overview", permission: "chw:read", dataSource: "chw.overview", authoritativeOwner: "Community Health" },
      { id: "household", label: "Household", permission: "chw:read", dataSource: "chw.household", authoritativeOwner: "Community Health" },
      { id: "visits", label: "Visits", permission: "chw:write", dataSource: "chw.visits", authoritativeOwner: "Community Health" },
      { id: "screening", label: "Screening", permission: "chw:write", dataSource: "chw.screening", authoritativeOwner: "Community Health" },
      { id: "risk_assessment", label: "Risk Assessment", permission: "chw:write", dataSource: "chw.risk", authoritativeOwner: "Community Health" },
      { id: "referrals", label: "Referrals", permission: "referrals:create", dataSource: "chw.referrals", authoritativeOwner: "Referral Management" },
      { id: "follow_up", label: "Follow-up", permission: "chw:write", dataSource: "chw.followup", authoritativeOwner: "Community Health" },
      { id: "chw_history", label: "CHW History", permission: "chw:read", dataSource: "chw.history", authoritativeOwner: "Community Health" },
    ],
    quickActions: [
      { id: "link_mrn", label: "Match & Link to Hospital MRN", variant: "primary", requiredPermission: "chw:link" },
      { id: "log_home_visit", label: "Record Household Visit", variant: "secondary", requiredPermission: "chw:write" },
    ],
  },

  "home_care": {
    moduleCode: "EXT_HOME",
    moduleName: "Home Care",
    category: "support",
    authoritativeOwner: "Home Care",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: false,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "home_care_overview", label: "Home Care Overview", permission: "homecare:read", dataSource: "hc.overview", authoritativeOwner: "Home Care" },
      { id: "referral", label: "Referral", permission: "homecare:read", dataSource: "hc.referral", authoritativeOwner: "Home Care" },
      { id: "care_plan", label: "Care Plan", permission: "homecare:write", dataSource: "hc.plan", authoritativeOwner: "Home Care" },
      { id: "visits", label: "Visits", permission: "homecare:write", dataSource: "hc.visits", authoritativeOwner: "Home Care" },
      { id: "clinical_notes", label: "Clinical Notes", permission: "homecare:write", dataSource: "hc.notes", authoritativeOwner: "Home Care" },
      { id: "medication_support", label: "Medication Support", permission: "homecare:write", dataSource: "hc.meds", authoritativeOwner: "Pharmacy / Nursing" },
      { id: "safety", label: "Safety", permission: "homecare:write", dataSource: "hc.safety", authoritativeOwner: "Home Care" },
      { id: "escalations", label: "Escalations", permission: "movement:transfer", dataSource: "hc.escalate", authoritativeOwner: "Patient Flow & Movement" },
      { id: "follow_up", label: "Follow-up", permission: "homecare:write", dataSource: "hc.followup", authoritativeOwner: "Home Care" },
    ],
    quickActions: [
      { id: "record_visit", label: "Submit Visit Assessment", variant: "primary", requiredPermission: "homecare:write" },
      { id: "hospital_transfer", label: "Escalate to Hospital ED", variant: "danger", requiredPermission: "movement:transfer" },
    ],
  },
};

/**
 * Resolves the configuration for any module code or name.
 */
export function getPatientDetailConfig(moduleIdentifier: string): PatientDetailModuleConfig {
  const norm = (moduleIdentifier || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  for (const [key, config] of Object.entries(PATIENT_DETAIL_VIEW_MATRIX)) {
    const keyNorm = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    const nameNorm = config.moduleName.toLowerCase().replace(/[^a-z0-9]/g, "");
    const codeNorm = config.moduleCode.toLowerCase().replace(/[^a-z0-9]/g, "");

    if (norm.includes(keyNorm) || norm.includes(nameNorm) || norm === codeNorm || keyNorm.includes(norm)) {
      return config;
    }
  }

  // Fallback default configuration
  return {
    moduleCode: "GEN_MODULE",
    moduleName: moduleIdentifier || "Module Workspace",
    category: "clinical",
    authoritativeOwner: moduleIdentifier || "Active Service",
    header: {
      showPatientPhoto: true,
      showMRN: true,
      showEncounter: true,
      showCurrentLocation: true,
      showClinicalAlerts: true,
      showVitalsStrip: true,
    },
    workflow: {
      requiresCheckInForEditing: true,
      supportsPatientHandoff: false,
      lockAfterAcceptedHandoff: false,
    },
    tabs: [
      { id: "overview", label: "Overview", permission: "general:read", dataSource: "gen.overview", authoritativeOwner: moduleIdentifier },
      { id: "record_attributes", label: "Record Attributes", permission: "general:read", dataSource: "gen.attrs", authoritativeOwner: moduleIdentifier },
      { id: "clinical_notes", label: "Operational Notes", permission: "general:write", dataSource: "gen.notes", authoritativeOwner: moduleIdentifier },
      { id: "encounter_history", label: "Encounter History", permission: "general:read", dataSource: "gen.history", authoritativeOwner: moduleIdentifier },
    ],
    quickActions: [
      { id: "save_changes", label: "Save Operational Updates", variant: "primary", requiredPermission: "general:write" },
    ],
  };
}
