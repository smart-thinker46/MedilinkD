import { MODULE_BY_ID, type ModuleLayer } from "../lib/moduleCatalog";

export type WorkspaceNavTarget =
  | { kind: "overview" }
  | { kind: "tab"; tabKey?: string; buttonMatch?: string }
  | { kind: "subpath"; path: string }
  | { kind: "event"; eventName: string; detail?: Record<string, unknown> }
  | { kind: "action"; buttonMatch: string; modalKey?: string };

export type WorkspaceNavItem = {
  id: string;
  label: string;
  group: string;
  icon: string;
  target: WorkspaceNavTarget;
  badgeSource?: "waiting" | "orders";
  adminOnly?: boolean;
};

export type ModuleWorkspaceConfig = {
  moduleId: number;
  title: string;
  layer: ModuleLayer;
  subtitle: string;
  queueDepartmentId?: string;
  orderDestination?: string;
  items: WorkspaceNavItem[];
};

const ov = (label = "Overview", icon = "LayoutDashboard"): WorkspaceNavItem => ({
  id: "overview",
  label,
  group: "Workspace",
  icon,
  target: { kind: "overview" },
});

const tabItem = (
  id: string,
  label: string,
  group: string,
  icon: string,
  tabKey: string,
  buttonMatch?: string,
): WorkspaceNavItem => ({
  id,
  label,
  group,
  icon,
  target: { kind: "tab", tabKey, buttonMatch: buttonMatch || label },
});

const actItem = (
  id: string,
  label: string,
  group: string,
  icon: string,
  buttonMatch: string,
  modalKey?: string,
  adminOnly?: boolean,
): WorkspaceNavItem => ({
  id,
  label,
  group,
  icon,
  target: { kind: "action", buttonMatch, modalKey },
  ...(adminOnly ? { adminOnly: true } : {}),
});

const evtItem = (
  id: string,
  label: string,
  group: string,
  icon: string,
  eventName: string,
  detail?: Record<string, unknown>,
  badgeSource?: "waiting" | "orders",
): WorkspaceNavItem => ({
  id,
  label,
  group,
  icon,
  target: { kind: "event", eventName, detail },
  badgeSource,
});

const pathItem = (
  id: string,
  label: string,
  group: string,
  icon: string,
  path: string,
): WorkspaceNavItem => ({
  id,
  label,
  group,
  icon,
  target: { kind: "subpath", path },
});

const waitingItem = (moduleKey: string, departmentId: string): WorkspaceNavItem =>
  evtItem(
    "waiting-list",
    "Waiting List",
    "Queues & Orders",
    "Users",
    "hmis:open-module-waiting-list",
    { moduleKey, departmentId },
    "waiting",
  );

const ordersItem = (destinationModule: string): WorkspaceNavItem =>
  evtItem(
    "orders-inbox",
    "Orders Inbox",
    "Queues & Orders",
    "ClipboardList",
    "hmis:open-module-orders",
    { destinationModule },
    "orders",
  );

const MODULE_ITEMS_BY_ID: Record<number, { subtitle: string; queueDepartmentId?: string; orderDestination?: string; adminOnly?: boolean; items: WorkspaceNavItem[] }> = {
  // ─── LAYER 1: PATIENT JOURNEY ───
  1: {
    subtitle: "Patient demographics, check-in, duplicate governance & identity cards",
    items: [
      ov("Registry Overview", "Users"),
      evtItem("register", "Register Patient", "Registration", "UserPlus", "hmis:patient-workspace-action", { action: "register" }),
      evtItem("monitor", "Monitor Patient", "Identity & Safety", "ClipboardList", "hmis:patient-workspace-action", { action: "monitor" }),
      evtItem("duplicates", "Duplicate Review", "Identity & Safety", "AlertTriangle", "hmis:patient-workspace-action", { action: "duplicates" }),
      evtItem("merge", "Patient Merge", "Identity & Safety", "GitMerge", "hmis:patient-workspace-action", { action: "merge" }),
      evtItem("status", "Lifecycle Status", "Identity & Safety", "ListChecks", "hmis:patient-workspace-action", { action: "status" }),
      evtItem("identity-card", "ID Card & QR", "Documents & Audit", "IdCard", "hmis:patient-workspace-action", { action: "identity-card" }),
      evtItem("documents", "Patient Documents", "Documents & Audit", "FileText", "hmis:patient-workspace-action", { action: "documents" }),
      evtItem("vulnerability", "Vulnerability Flags", "Documents & Audit", "HeartPulse", "hmis:patient-workspace-action", { action: "vulnerability" }),
      evtItem("audit", "Identity Audit", "Documents & Audit", "ShieldCheck", "hmis:patient-workspace-action", { action: "audit" }),
    ],
  },
  4: {
    subtitle: "Scheduling calendar, slot availability & outpatient booking",
    queueDepartmentId: "APPOINTMENTS",
    items: [
      ov("Schedule Overview", "Calendar"),
      actItem("book", "Book Appointment", "Scheduling", "CalendarPlus", "Book Appointment", "book"),
      evtItem("recurring", "Recurring Series", "Scheduling", "CalendarClock", "hmis:appointment-sidebar-action", { action: "recurring" }),
      evtItem("waitlist", "Release Waitlist", "Scheduling", "ListChecks", "hmis:appointment-sidebar-action", { action: "waitlist" }),
      evtItem("no-show", "Mark No-Show", "Operations", "UserX", "hmis:appointment-sidebar-action", { action: "no-show" }),
      waitingItem("appointments", "APPOINTMENTS"),
    ],
  },
  28: {
    subtitle: "Live token display, counter control & priority dispatch",
    items: [
      ov("Queue Board", "UsersRound"),
      evtItem("token", "Token Issuance", "Queue Control", "CalendarClock", "hmis:queue-sidebar-action", { action: "token-issuance" }),
      evtItem("monitor", "Monitor Patients", "Queue Control", "ClipboardList", "hmis:queue-sidebar-action", { action: "monitor-patients" }),
      evtItem("voice", "Voice Call Token", "Queue Control", "Volume2", "hmis:queue-sidebar-action", { action: "voice-call-token" }),
      evtItem("next", "Call Next Patient", "Queue Control", "Megaphone", "hmis:queue-sidebar-action", { action: "call-next-patient" }),
    ],
  },
  36: {
    subtitle: "OPD triage, consultations, clinical orders & referrals",
    queueDepartmentId: "OPD",
    items: [
      ov("OPD Command", "Stethoscope"),
      evtItem("queue-patient", "Queue Patient", "Clinic Flow", "Send", "hmis:opd-sidebar-action", { action: "queue-patient" }),
      evtItem("waiting", "OPD Waiting List", "Clinic Flow", "ListChecks", "hmis:opd-sidebar-action", { action: "open-waiting-list" }, "waiting"),
      evtItem("orders-worklist", "Orders Worklist", "Clinic Flow", "Inbox", "hmis:opd-sidebar-action", { action: "orders-worklist" }),
      evtItem("call-next", "Call Next Patient", "Queue Operations", "Megaphone", "hmis:opd-sidebar-action", { action: "call-next" }),
      evtItem("triage", "Triage Assessment", "Clinical Work", "HeartPulse", "hmis:opd-sidebar-action", { action: "triage" }),
      evtItem("consult", "Consultation Note", "Clinical Work", "FileText", "hmis:opd-sidebar-action", { action: "consultation" }),
      evtItem("orders", "Clinical Orders", "Clinical Work", "ShoppingCart", "hmis:opd-sidebar-action", { action: "orders" }),
      evtItem("referral", "Issue Referral", "Clinical Work", "Send", "hmis:opd-sidebar-action", { action: "referral" }),
      evtItem("monitor", "Monitor Patient", "Queues & Orders", "ClipboardList", "hmis:opd-sidebar-action", { action: "monitor-patient" }),
    ],
  },
  2: {
    subtitle: "Admissions, ward allocation, bed transfers & inpatient billing",
    queueDepartmentId: "INPATIENT",
    orderDestination: "INPATIENT",
    items: [
      ov("Inpatient Census", "HeartPulse"),
      pathItem("ward-ws", "Ward Workspace", "Clinical Work", "Hospital", "/ipd/ward-workspace"),
      evtItem("monitor", "Monitor Patients", "Clinical Work", "ClipboardList", "hmis:ipd-sidebar-action", { action: "monitor-patient" }),
      actItem("admit", "Admit Patient", "Admissions", "UserPlus", "Admit Patient", "admission"),
      actItem("allocate", "Bed Allocation", "Admissions", "BedDouble", "Allocate Bed", "allocate"),
      actItem("transfer", "Transfer Patient", "Admissions", "ArrowRightLeft", "Transfer", "transfer"),
      actItem("discharge", "Discharge Planning", "Admissions", "CheckCircle2", "Discharge", "discharge"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:ipd-sidebar-action", { action: "queue-patient" }),
      waitingItem("ipd", "INPATIENT"),
      ordersItem("INPATIENT"),
    ],
  },
  25: {
    subtitle: "Emergency triage, resuscitation bays, STAT orders & urgent handoffs",
    queueDepartmentId: "EMERGENCY",
    orderDestination: "EMERGENCY",
    items: [
      ov("ED Worklist", "Activity"),
      evtItem("bay-board", "Bay Tracker Board", "Emergency Desk", "LayoutGrid", "hmis:emergency-sidebar-action", { action: "bay-board" }),
      evtItem("monitor", "Monitor Patients", "Emergency Desk", "ClipboardList", "hmis:emergency-sidebar-action", { action: "monitor-patient" }),
      evtItem("queue-patient", "Queue Patient", "Emergency Desk", "Send", "hmis:emergency-sidebar-action", { action: "queue-patient" }),
      evtItem("intake", "Emergency Arrival", "Emergency Desk", "Siren", "hmis:emergency-sidebar-action", { action: "intake" }),
      evtItem("triage", "Triage & Care Hub", "Clinical Care", "HeartPulse", "hmis:emergency-sidebar-action", { action: "triage" }),
      evtItem("orders-inbox", "Orders Worklist", "Clinical Care", "Layers", "hmis:emergency-sidebar-action", { action: "orders" }),
      evtItem("rules", "ED Rules & SLA", "Configuration", "Sliders", "hmis:emergency-sidebar-action", { action: "rules" }),
      waitingItem("emergency", "EMERGENCY"),
    ],
  },
  26: {
    subtitle: "Emergency dispatch, fleet telemetry, pre-arrival & handoffs",
    items: [
      ov("Dispatch Center", "Ambulance"),
      actItem("dispatch", "New Dispatch", "Operations", "Send", "Dispatch", "dispatch"),
      actItem("fleet", "Fleet Status", "Operations", "Truck", "Fleet", "fleet"),
      actItem("gps", "GPS Telemetry", "Operations", "MapPin", "GPS", "gps"),
      actItem("maintenance", "Vehicle Maintenance", "Support", "Wrench", "Maintenance", "maintenance"),
    ],
  },
  5: {
    subtitle: "Real-time bed map, ward transfers, housekeeping & maintenance",
    queueDepartmentId: "INPATIENT",
    orderDestination: "INPATIENT",
    items: [
      tabItem("dashboard", "Ward Dashboard", "Workspace", "LayoutDashboard", "dashboard", "Dashboard"),
      tabItem("map", "Live Bed Map", "Ward Operations", "Hospital", "map", "Bed Map"),
      tabItem("requests", "Bed Request Queue", "Ward Operations", "Receipt", "requests", "Bed Request Queue"),
      tabItem("housekeeping", "Housekeeping", "Support", "Sparkles", "housekeeping", "Housekeeping"),
      tabItem("maintenance", "Bed Maintenance", "Support", "Wrench", "maintenance", "Maintenance"),
      ordersItem("INPATIENT"),
    ],
  },
  37: {
    subtitle: "ANC follow-up, labour partograph, delivery & postnatal care",
    queueDepartmentId: "MATERNITY",
    orderDestination: "MATERNITY",
    items: [
      ov("Maternity Overview", "HeartPulse"),
      actItem("anc", "ANC Visits", "Antenatal & Labour", "ClipboardCheck", "ANC", "anc"),
      actItem("labour", "Labour & Partograph", "Antenatal & Labour", "Activity", "Labour", "labor"),
      actItem("delivery", "Delivery Record", "Delivery & Postnatal", "Baby", "Delivery", "delivery"),
      actItem("postnatal", "Postnatal Care", "Delivery & Postnatal", "HeartHandshake", "Postnatal", "postnatal"),
      actItem("worklists", "Worklists & Reports", "Governance", "BarChart3", "Worklists", "worklists"),
      ordersItem("MATERNITY"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:maternity-sidebar-action", { action: "queue-patient" }),
      waitingItem("maternity", "MATERNITY"),
    ],
  },
  38: {
    subtitle: "Critical care census, mechanical ventilation & ICU scoring",
    queueDepartmentId: "ICU",
    orderDestination: "ICU",
    items: [
      ov("ICU Command", "HeartPulse"),
      actItem("admission", "ICU Admission", "Critical Care", "UserPlus", "Admission", "admission"),
      actItem("ventilator", "Ventilator & Lines", "Critical Care", "Activity", "Ventilator", "ventilator"),
      actItem("scores", "APACHE / SOFA Scores", "Monitoring", "Gauge", "APACHE/SOFA", "score"),
      actItem("infusions", "Infusions & Fluids", "Monitoring", "Droplets", "Infusion", "infusion"),
      actItem("disposition", "Step-Down / Disposition", "Transitions", "ArrowRightLeft", "Disposition", "disposition"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:icu-sidebar-action", { action: "queue-patient" }),
      waitingItem("icu", "ICU"),
      ordersItem("ICU"),
    ],
  },
  51: {
    subtitle: "Neonatal intensive care, incubators, jaundice & sepsis surveillance",
    queueDepartmentId: "NICU",
    items: [
      ov("NICU Overview", "Baby"),
      actItem("register", "Register Newborn", "Admissions", "UserPlus", "Newborn", "registerNewborn"),
      actItem("incubator", "Incubator & Telemetry", "Monitoring", "Thermometer", "Incubator", "incubator"),
      actItem("jaundice", "Jaundice & KMC", "Clinical Care", "Sun", "Bilirubin", "jaundice"),
      actItem("handover", "Handover & Discharge", "Transitions", "ClipboardCheck", "Handover", "handover"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:nicu-sidebar-action", { action: "queue-patient" }),
      waitingItem("nicu", "NICU"),
    ],
  },
  11: {
    subtitle: "Surgical theatre schedule, WHO checklists, counts & operative notes",
    queueDepartmentId: "THEATRE",
    orderDestination: "THEATRE",
    items: [
      ov("Theatre Overview", "Activity"),
      actItem("booking", "Book Surgery", "Scheduling", "CalendarPlus", "Book", "booking"),
      actItem("preop", "Pre-Op & WHO Checklist", "Safety & Prep", "ShieldCheck", "Pre-Op", "preop"),
      actItem("intraop", "Intra-Op & Anesthesia", "Surgery", "HeartPulse", "Intra-Op", "intraop"),
      actItem("counts", "Counts & Implants", "Surgery", "ClipboardList", "Count", "count"),
      actItem("postop", "Post-Op & Charges", "Recovery", "FileText", "Post-Op", "postop"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:ot-sidebar-action", { action: "queue-patient" }),
      waitingItem("ot", "THEATRE"),
      ordersItem("THEATRE"),
    ],
  },
  27: {
    subtitle: "Deceased intake, cold chamber allocation & legal release custody",
    queueDepartmentId: "MORTUARY",
    items: [
      ov("Mortuary Register", "ClipboardCheck"),
      actItem("reception", "Body Reception", "Intake", "UserPlus", "Reception", "reception"),
      actItem("allocate", "Chamber Allocation", "Storage", "Grid", "Allocate", "allocate"),
      actItem("certificate", "Death Certificates", "Documentation", "FileText", "Certificate", "certificate"),
      actItem("release", "Release & Belongings", "Release", "CheckCircle2", "Release", "release"),
      evtItem("waiting-list", "Waiting List", "Queues & Orders", "Users", "hmis:open-module-waiting-list", { moduleId: 27, departmentId: "MORTUARY" }, "waiting"),
    ],
  },
  55: {
    subtitle: "Internal & external facility referrals and bed availability checks",
    queueDepartmentId: "REFERRAL_MANAGEMENT",
    items: [
      ov("Referral Desk", "ArrowRightLeft"),
      actItem("outgoing", "Outgoing Referral", "Referrals", "Send", "New Referral", "outgoing"),
      actItem("incoming", "Incoming Referral", "Referrals", "Inbox", "Receive", "incoming"),
      actItem("availability", "Facility Availability", "Network", "Hospital", "Update Availability", "availability"),
      evtItem("waiting-list", "Waiting List", "Queues & Orders", "Users", "hmis:open-module-waiting-list", { moduleId: 55, departmentId: "REFERRAL_MANAGEMENT" }, "waiting"),
    ],
  },

  // ─── LAYER 2: CLINICAL ───
  6: {
    subtitle: "Longitudinal medical record, SOAP notes, orders & clinical forms",
    items: [
      tabItem("timeline", "Patient Timeline", "Medical Record", "History", "timeline", "Timeline"),
      tabItem("notes", "Clinical Notes", "Medical Record", "FileText", "notes", "Clinical Notes"),
      tabItem("vitals", "Vital Signs", "Medical Record", "HeartPulse", "vitals", "Vitals"),
      tabItem("orders", "Orders & Results", "Clinical Work", "ShoppingCart", "orders", "Orders"),
      tabItem("documents", "Documents", "Clinical Work", "FolderOpen", "documents", "Documents"),
      tabItem("forms", "Structured Forms", "Clinical Work", "ClipboardList", "forms", "Forms"),
      tabItem("consent", "Consents", "Governance", "ShieldCheck", "consent", "Consent"),
      tabItem("ai", "Clinical AI Assist", "Intelligence", "Brain", "ai", "AI"),
    ],
  },
  48: {
    subtitle: "Clinical decision support rules, interaction alerts & safety checks",
    items: [
      ov("Decision Alerts", "Brain"),
      actItem("review", "Clinical Review", "Clinical Safety", "Stethoscope", "Clinical Review", "review"),
      actItem("alerts", "Alert Worklist", "Clinical Safety", "ListChecks", "Alert Worklist", "alerts"),
      actItem("rules", "Rule Configuration", "Governance", "Sliders", "Rule Configuration", "rule"),
      actItem("monitor", "Monitor Patient", "Patient Flow", "UserCheck", "Monitor Patient", "monitor"),
      actItem("waiting", "Open Waiting List", "Patient Flow", "ClipboardCheck", "Open Waiting List", "waiting"),
      actItem("queue", "Queue Patient", "Patient Flow", "ClipboardCheck", "Queue Patient", "queue"),
    ],
  },
  7: {
    subtitle: "Patient assessments, vitals charting, care plans & MAR",
    queueDepartmentId: "NURSING",
    orderDestination: "NURSING",
    items: [
      tabItem("assessment", "Assessment", "Bedside Care", "ClipboardList", "assessment", "Assessment"),
      tabItem("vitals", "Vital Signs", "Bedside Care", "HeartPulse", "vitals", "Vitals"),
      tabItem("care-plan", "Care Plans", "Bedside Care", "ListChecks", "care-plan", "Care Plan"),
      tabItem("mar", "Medication Admin (MAR)", "Medications", "Pill", "mar", "MAR"),
      tabItem("reconciliation", "Med Reconciliation", "Medications", "CheckCircle2", "reconciliation", "Reconciliation"),
      tabItem("handover", "Shift Handover", "Safety & Scales", "Handshake", "handover", "Handover"),
      tabItem("fluid", "Fluid Balance", "Safety & Scales", "Droplets", "fluid", "Fluid"),
      tabItem("braden", "Braden Scale", "Safety & Scales", "ShieldAlert", "braden", "Braden"),
      tabItem("safety", "Safety Rounding", "Safety & Scales", "ShieldCheck", "safety", "Safety"),
      evtItem("monitor", "Monitor Patient", "Patient Movement", "ClipboardList", "hmis:nursing-sidebar-action", { action: "monitor-patient" }),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:nursing-sidebar-action", { action: "queue-patient" }),
      waitingItem("nursing", "NURSING"),
      ordersItem("NURSING"),
    ],
  },
  42: {
    subtitle: "Nursing shift rosters, clinical competencies & training compliance",
    items: [
      tabItem("roster", "Shift Roster", "Workforce", "CalendarDays", "roster", "Roster"),
      tabItem("competency", "Competencies", "Standards", "Award", "competency", "Competency"),
      tabItem("training", "Training Programmes", "Standards", "GraduationCap", "training", "Training"),
      evtItem("new-roster", "New Duty Roster", "Quick Actions", "CalendarDays", "hmis:nursing-admin-action", { action: "new-roster" }),
      evtItem("assess-competency", "Assess Competency", "Quick Actions", "ClipboardCheck", "hmis:nursing-admin-action", { action: "assess-competency" }),
      evtItem("nurse-profile", "Nurse Profile", "Quick Actions", "UserPlus", "hmis:nursing-admin-action", { action: "nurse-profile" }),
      evtItem("training-cpd", "Training & CPD Activity", "Quick Actions", "GraduationCap", "hmis:nursing-admin-action", { action: "training-cpd" }),
    ],
  },
  8: {
    subtitle: "Specimen collection, chain-of-custody barcodes, QC & verification",
    queueDepartmentId: "LABORATORY",
    orderDestination: "LABORATORY",
    items: [
      ov("Lab Worklist", "TestTube"),
      evtItem("monitor", "Monitor Patient", "Patient Movement", "ClipboardList", "hmis:lab-sidebar-action", { action: "monitor-patient" }),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:lab-sidebar-action", { action: "queue-patient" }),
      actItem("collect", "Collect Specimen", "Bench Workflow", "TestTube2", "Collect", "collect"),
      actItem("barcode", "Barcode Scan", "Bench Workflow", "Barcode", "Scan", "barcode"),
      actItem("result", "Enter Results", "Bench Workflow", "FlaskConical", "Result", "result"),
      actItem("verify", "Verify & Release", "Quality & Sign-off", "ClipboardCheck", "Verify", "verify"),
      actItem("qc", "Quality Control", "Quality & Sign-off", "ShieldCheck", "Quality Control", "qc"),
      actItem("catalog", "Test Catalogue", "Administration", "BookOpenCheck", "Test Catalogue", "catalog"),
      waitingItem("lab", "LABORATORY"),
      ordersItem("LABORATORY"),
    ],
  },
  9: {
    subtitle: "Imaging orders, modality scheduling, reporting & dose logs",
    queueDepartmentId: "RADIOLOGY",
    orderDestination: "RADIOLOGY",
    items: [
      ov("Imaging Worklist", "Activity"),
      evtItem("monitor", "Monitor Patient", "Patient Movement", "ClipboardList", "hmis:radiology-sidebar-action", { action: "monitor-patient" }),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:radiology-sidebar-action", { action: "queue-patient" }),
      actItem("request", "New Imaging Order", "Intake", "Plus", "New Request", "request"),
      actItem("schedule", "Modality Schedule", "Workflow", "Calendar", "Schedule", "schedule"),
      actItem("study", "Study Capture", "Workflow", "Monitor", "Study", "study"),
      actItem("report", "Radiology Report", "Reporting", "FileText", "Report", "report"),
      actItem("dose", "Radiation Dose Log", "Safety", "ShieldAlert", "Dose", "dose"),
      waitingItem("radiology", "RADIOLOGY"),
      ordersItem("RADIOLOGY"),
    ],
  },
  10: {
    subtitle: "Prescription verification, safety checks, formulary & stewardship",
    queueDepartmentId: "PHARMACY",
    orderDestination: "PHARMACY",
    items: [
      ov("Dispensing Desk", "Pill"),
      actItem("orders-wl", "Orders Worklist", "Prescriptions", "Layers", "Orders Worklist"),
      actItem("new-rx", "New Prescription", "Prescriptions", "Plus", "New Prescription", "prescription"),
      actItem("formulary", "Formulary & KEML", "Inventory & Safety", "BookOpenCheck", "Formulary", "formulary"),
      actItem("reconcile", "Controlled Register", "Inventory & Safety", "ShieldCheck", "Reconcile", "reconcile"),
      actItem("return", "Drug Returns", "Operations", "RotateCcw", "Return", "return"),
      actItem("antibiogram", "Antibiogram Stewardship", "Stewardship", "Stethoscope", "Stewardship", "antibiogram"),
      waitingItem("pharmacy", "PHARMACY"),
    ],
  },
  35: {
    subtitle: "Over-the-counter & prescription point-of-sale dispensing",
    items: [
      ov("POS Counter", "CreditCard"),
      actItem("checkout", "New Sale / Cart", "Counter", "ShoppingCart", "New Sale", "checkout"),
      actItem("reconcile", "Cash Reconciliation", "Counter", "Banknote", "Reconcile Cash", "reconcile"),
      actItem("history", "Sales & Receipts", "Counter", "Receipt", "Today Transactions", "history"),
    ],
  },
  12: {
    subtitle: "Blood inventory, donor screening, crossmatching & hemovigilance",
    queueDepartmentId: "BLOOD_BANK",
    orderDestination: "BLOOD_BANK",
    items: [
      tabItem("stock", "Blood Stock & Units", "Blood Bank", "Droplets", "stock", "Stock"),
      tabItem("donors", "Donors & Screening", "Blood Bank", "Users", "donors", "Donors"),
      tabItem("testing", "Component Testing", "Laboratory", "FlaskConical", "testing", "Testing"),
      tabItem("requests", "Crossmatch Requests", "Clinical Issues", "ClipboardList", "requests", "Requests"),
      tabItem("transfusion", "Transfusion Monitor", "Clinical Issues", "HeartPulse", "transfusion", "Transfusion"),
      tabItem("quality", "Quality & Cold Chain", "Governance", "ShieldCheck", "quality", "Quality"),
      waitingItem("blood-bank", "BLOOD_BANK"),
      ordersItem("BLOOD_BANK"),
    ],
  },
  32: {
    subtitle: "Clinical trial enrollment, eCRFs, adverse events & IP accountability",
    items: [
      ov("Trials Overview", "Brain"),
      actItem("enroll", "Participant Enrollment", "Study Operations", "UserPlus", "Enroll", "enroll"),
      actItem("crf", "Case Report Forms (eCRF)", "Study Operations", "ClipboardList", "CRF", "crf"),
      actItem("ae", "Adverse Events & Safety", "Safety", "AlertTriangle", "Report AE", "ae"),
      actItem("protocol", "Protocols & Dispensing", "Governance", "FileText", "Protocol", "protocol"),
    ],
  },
  33: {
    subtitle: "Patient safety incidents, RCA, clinical audits & risk registers",
    items: [
      tabItem("incidents", "Safety Incidents", "Patient Safety", "AlertTriangle", "incidents", "Incidents"),
      tabItem("risks", "Risk Register", "Governance", "ShieldAlert", "risks", "Risk Register"),
      tabItem("capa_audits", "CAPA & Audits", "Improvement", "ClipboardCheck", "capa_audits", "CAPA"),
      tabItem("indicators", "Quality Indicators", "Monitoring", "BarChart3", "indicators", "Indicators"),
      tabItem("rca", "Root Cause Analysis", "Investigations", "GitBranch", "rca", "RCA"),
      tabItem("governance", "Governance & QIP", "Improvement", "Award", "governance", "Governance"),
      tabItem("safety_mm", "Safety Alerts & M&M", "Investigations", "HeartPulse", "safety_mm", "M&M"),
    ],
  },
  49: {
    subtitle: "Functional assessments, therapy sessions & rehabilitation goals",
    queueDepartmentId: "PHYSIOTHERAPY",
    items: [
      ov("Therapy Overview", "Activity"),
      actItem("assessment", "Functional Assessment", "Clinical Care", "ClipboardList", "Assessment", "assessment"),
      actItem("plan", "Rehab Care Plans", "Clinical Care", "ListChecks", "Plan", "plan"),
      actItem("session", "Log Therapy Session", "Clinical Care", "PlayCircle", "Session", "session"),
      actItem("outcomes", "Outcomes & Home Program", "Follow-Up", "TrendingUp", "Outcome", "outcome"),
      waitingItem("physiotherapy", "PHYSIOTHERAPY"),
    ],
  },
  50: {
    subtitle: "Nutritional screening, therapeutic diets, enteral & TPN management",
    queueDepartmentId: "NUTRITION",
    items: [
      ov("Nutrition Worklist", "UtensilsCrossed"),
      actItem("screening", "Malnutrition Screening", "Assessments", "ClipboardCheck", "Screening", "screening"),
      actItem("plan", "Dietary Care Plans", "Therapeutics", "ListChecks", "Care Plan", "plan"),
      actItem("tpn", "Enteral & TPN", "Therapeutics", "Droplets", "TPN", "tpn"),
      actItem("meals", "Meal Orders & NPO", "Service", "Utensils", "Meal", "meal"),
      waitingItem("nutrition", "NUTRITION"),
    ],
  },
  52: {
    subtitle: "Odontogram charting, periodontal exams & dental procedures",
    queueDepartmentId: "DENTAL",
    items: [
      ov("Dental Clinic", "Stethoscope"),
      actItem("chart", "Odontogram Chart", "Clinical Care", "ClipboardList", "Chart", "chart"),
      actItem("periodontal", "Periodontal Exam", "Clinical Care", "Activity", "Periodontal", "periodontal"),
      actItem("procedure", "Treatment Plan", "Treatments", "Wrench", "Treatment Plan", "procedure"),
      actItem("lab", "Dental Lab & Rx", "Orders", "FileText", "Lab", "labCase"),
      waitingItem("dental", "DENTAL"),
    ],
  },
  53: {
    subtitle: "HAI surveillance, isolation coordination, CSSD & occupational safety",
    queueDepartmentId: "INFECTION_CONTROL",
    items: [
      tabItem("surveillance", "HAI Surveillance", "Surveillance", "ShieldAlert", "surveillance", "Surveillance"),
      tabItem("audits", "Hand Hygiene & PPE", "Audits", "ClipboardCheck", "audits", "Audits"),
      tabItem("outbreaks", "Outbreaks & Tracing", "Outbreak Control", "AlertTriangle", "outbreaks", "Outbreaks"),
      tabItem("safety", "Occupational Safety", "Staff Safety", "ShieldCheck", "safety", "Safety"),
      tabItem("environment", "CSSD, Waste & Env", "CSSD & Environment", "Sparkles", "environment", "Environment"),
      waitingItem("infection-control", "INFECTION_CONTROL"),
    ],
  },
  59: {
    subtitle: "Growth monitoring, IMCI guidelines, immunisations & child safety",
    queueDepartmentId: "PAEDIATRICS",
    items: [
      ov("Paediatrics Desk", "HeartPulse"),
      actItem("imci", "IMCI Triage", "Clinical Care", "Stethoscope", "IMCI", "imci"),
      actItem("growth", "Growth & Development", "Monitoring", "TrendingUp", "Growth", "growth"),
      actItem("immunisation", "Immunisation & AEFI", "Preventive Care", "ShieldCheck", "Immunisation", "immunisation"),
      actItem("dose", "Weight-Based Dosing", "Medications", "Pill", "Dose", "dose"),
      waitingItem("paediatrics", "PAEDIATRICS"),
    ],
  },

  // ─── LAYER 3: ADMINISTRATION ───
  13: {
    subtitle: "Patient invoices, cashier drawers, deposits & charge reconciliation",
    queueDepartmentId: "BILLING",
    items: [
      ov("Invoices & Balances", "CreditCard"),
      actItem("audit", "Missed Charge Audit", "Reconciliation", "SearchCheck", "Missed Charge Audit"),
      actItem("shift", "Cashier Shift & Drawer", "Cashier Ops", "Wallet", "Cashier Shift"),
      actItem("deposit", "Patient Deposits", "Cashier Ops", "Banknote", "Record Deposit"),
    ],
  },
  14: {
    subtitle: "Claims workbench, payer contracts, COB, pre-auth & remittances",
    items: [
      tabItem("overview", "Claims Workbench", "Claims", "ShieldAlert", "overview", "Overview"),
      tabItem("payers", "Payers & Plans", "Setup", "Building2", "payers", "Payers"),
      tabItem("contracts", "Payer Contracts", "Setup", "FileText", "contracts", "Contracts"),
      tabItem("cob", "Coverage & COB", "Eligibility", "Layers", "cob", "COB"),
      tabItem("coding", "Pre-Auth & Coding", "Clinical Coding", "Code2", "coding", "Pre-Auth"),
      tabItem("remittance", "Remittance & Denials", "Settlement", "DollarSign", "remittance", "Remittance"),
    ],
  },
  44: {
    subtitle: "Days-in-AR analytics, claim follow-up worklists & denial recovery",
    items: [
      ov("RCM KPI Overview", "DollarSign"),
      actItem("followup", "Claim Follow-Ups", "Recovery", "PhoneCall", "Follow", "followup"),
      actItem("denial", "Denial Management", "Recovery", "AlertTriangle", "Denial", "denial"),
    ],
  },
  39: {
    subtitle: "Chart of accounts, journals, AP/AR, treasury, budgets & statements",
    items: [
      ov("Accounting Overview", "DollarSign"),
      pathItem("journals", "GL Journal Entries", "General Ledger", "BookOpen", "/finance/journals"),
      actItem("coa", "Chart of Accounts", "General Ledger", "ListTree", "COA Account", "coa"),
      actItem("ap", "Accounts Payable", "Payables & Expenses", "Receipt", "AP", "apInvoice"),
      actItem("treasury", "Treasury & Petty Cash", "Cash & Bank", "Landmark", "Petty", "pettyCash"),
      actItem("budget", "Enterprise Budgets", "Planning", "PieChart", "Budget", "entBudget"),
      actItem("statements", "Statements & Periods", "Reporting", "FileSpreadsheet", "Statement", "statement"),
    ],
  },
  45: {
    subtitle: "Departmental cost centers, overhead allocation & service pricing",
    items: [
      ov("Cost Overview", "DollarSign"),
      actItem("service", "Service Costing", "Cost Models", "Calculator", "Service", "service"),
      actItem("center", "Cost Centres", "Cost Models", "Building2", "Cost Centre", "center"),
      actItem("overhead", "Overhead Allocation", "Cost Models", "Layers", "Overhead", "overhead"),
      actItem("pricing", "Tariff Pricing", "Pricing", "Tag", "Pricing", "pricing"),
    ],
  },
  15: {
    subtitle: "Stock catalogue, multi-store batches, requisitions & PO receiving",
    items: [
      tabItem("catalogue", "Stock Catalogue", "Inventory", "Package", "catalogue", "Catalogue"),
      tabItem("stores", "Stores & Batches", "Inventory", "Warehouse", "stores", "Stores"),
      tabItem("requisitions", "Dept Requisitions", "Stock Flow", "ClipboardList", "requisitions", "Requisitions"),
      tabItem("ledger", "Stock Ledger", "Audit", "BookOpen", "ledger", "Ledger"),
      pathItem("po", "Purchase Orders & GRN", "Procurement", "ShoppingCart", "/inventory/purchase-orders"),
    ],
  },
  16: {
    subtitle: "Employee directory, licenses, clinical privileges & leave tracking",
    items: [
      tabItem("directory", "Staff Directory", "Workforce", "Users", "directory", "Directory"),
      tabItem("credentials", "Credentials & Privileges", "Compliance", "BadgeCheck", "credentials", "Credentials"),
      tabItem("operations", "Leave & HR Operations", "Operations", "CalendarDays", "operations", "Operations"),
    ],
  },
  66: {
    subtitle: "Kenyan PAYE, NSSF, SHIF, housing levy & salary batch disbursement",
    items: [
      ov("Payroll Overview", "CreditCard"),
      actItem("run", "Generate Payslip", "Pay Runs", "Play", "Generate Payslip", "run"),
      actItem("hr", "HR Directory", "Navigation", "Users", "Back to HR", "hr"),
    ],
  },
  40: {
    subtitle: "Duty rosters, shift swaps, establishment ceilings & skill-mix",
    items: [
      tabItem("rosters", "Duty Rosters", "Scheduling", "Calendar", "rosters", "Rosters"),
      tabItem("swaps", "Shift Swaps & On-Call", "Scheduling", "ArrowRightLeft", "swaps", "Swaps"),
      tabItem("planning", "Forecast & Establishments", "Workforce Plan", "TrendingUp", "planning", "Planning"),
      tabItem("policy", "Overtime & Policies", "Governance", "ShieldCheck", "policy", "Policy"),
    ],
  },
  17: {
    subtitle: "Medical staff credentialing, clinical privileges & on-call schedules",
    items: [
      ov("Doctor Directory", "UserCheck"),
      actItem("profile", "New Doctor Profile", "Onboarding", "UserPlus", "Profile", "profile"),
      actItem("privilege", "Clinical Privileges", "Governance", "Award", "Privilege", "privilege"),
      actItem("oncall", "On-Call Rota", "Scheduling", "CalendarClock", "On Call", "oncall"),
      actItem("cme", "CME & Credentials", "Compliance", "GraduationCap", "CME", "cme"),
    ],
  },
  18: {
    subtitle: "Physical assets, work orders, organization hierarchy & departments",
    items: [
      tabItem("assets", "Equipment & Assets", "Asset Lifecycle", "Hospital", "assets", "Assets"),
      pathItem("work-orders", "Repair Work Orders", "Maintenance", "Wrench", "/facilities/work-orders"),
      tabItem("org", "Departments & Org Units", "Facility Setup", "Building2", "org", "Departments"),
    ],
  },
  61: {
    subtitle: "Medical device fleet, preventive calibrations, safety holds & recalls",
    items: [
      ov("Device Inventory", "Cpu"),
      actItem("calibration", "Calibrations & PM", "Maintenance", "Settings2", "Calibration", "calibration"),
      actItem("interface", "Analyser Interfaces", "Connectivity", "Cable", "Interface", "interface"),
      actItem("safety", "Safety Holds & Recalls", "Patient Safety", "ShieldAlert", "Safety Hold", "safety"),
      actItem("commission", "Commission & Transfer", "Lifecycle", "GitMerge", "Commission", "commission"),
      actItem("incident", "Device Incidents", "Governance", "AlertTriangle", "Incident", "incident"),
    ],
  },

  // ─── LAYER 4: TECHNOLOGY & INTELLIGENCE ───
  19: {
    subtitle: "Statutory MoH/DHIS2 returns, clinical & financial reports",
    items: [
      ov("Reports Center", "FileText"),
      actItem("moh", "MoH / DHIS2 Returns", "Statutory", "Landmark", "MoH", "moh"),
      actItem("builder", "Custom Report Builder", "Analytics", "Sliders", "Builder", "builder"),
    ],
  },
  46: {
    subtitle: "Executive hospital KPIs, occupancy, revenue & throughput trends",
    items: [
      ov("Executive Summary", "Crown"),
    ],
  },
  23: {
    subtitle: "Predictive clinical risk models, Medilink AI Central & assistant",
    items: [
      ov("AI Analytics Overview", "Brain"),
      pathItem("ai-central", "AI Central Workbench", "Workspaces", "Sparkles", "/ai-central"),
      pathItem("ai-chat", "Medilink AI Assistant", "Workspaces", "Bot", "/ai-chat"),
      actItem("care", "Care Gap Insights", "Models", "Activity", "Care", "care"),
    ],
  },
  21: {
    subtitle: "Virtual video consultations, async reviews & remote consents",
    items: [
      ov("Telemedicine Queue", "Video"),
      actItem("create", "New Session", "Consultations", "CalendarPlus", "New Session", "create"),
      actItem("room", "Launch Video Room", "Consultations", "MonitorPlay", "Room", "room"),
      actItem("async", "Async Case Review", "Consultations", "MessageSquare", "Async", "async"),
      actItem("consent", "Tele-Consent & Files", "Governance", "ShieldCheck", "Consent", "consent"),
    ],
  },
  24: {
    subtitle: "Patient portal enrollment, online appointment requests & feedback",
    items: [
      ov("Portal Accounts", "Users"),
      pathItem("portal-appts", "Portal Appointments", "Services", "Calendar", "/portal/appointments"),
      actItem("register", "Grant Portal Access", "Access", "UserPlus", "Grant Access", "register"),
      actItem("request", "Request Records", "Governance", "FileText", "Request Records", "request"),
    ],
  },
  22: {
    subtitle: "Tamper-evident audit chain hashes, verification & security proofs",
    items: [
      ov("Audit Chain Overview", "ShieldAlert"),
      actItem("verify", "Verify Hash Proof", "Integrity", "CheckCircle2", "Verify", "verify"),
      actItem("submit", "Anchor Batch Proof", "Integrity", "Lock", "Submit", "submit"),
      actItem("incident", "Chain Incidents", "Security", "AlertTriangle", "Incident", "incident"),
    ],
  },
  20: {
    subtitle: "Hospital staff accounts, RBAC role assignments & access sessions",
    adminOnly: true,
    items: [
      ov("Users & Roles Overview", "ShieldAlert"),
      actItem("create-user", "Create Staff User", "Access Control", "UserPlus", "New User", "create-user", true),
      actItem("roles", "Role Matrix & RBAC", "Access Control", "KeyRound", "Role", "roles", true),
    ],
  },
  41: {
    subtitle: "IT infrastructure, cybersecurity, SIEM, backups, DR & patching",
    items: [
      tabItem("assets", "IT Asset Inventory", "Infrastructure", "Server", "ASSETS", "Assets"),
      tabItem("security", "Security & SIEM", "Cybersecurity", "ShieldAlert", "SECURITY", "Security"),
      tabItem("backups", "Backups & Restore", "Continuity", "DatabaseBackup", "BACKUPS", "Backups"),
      tabItem("incidents", "IT & DR Incidents", "Continuity", "AlertTriangle", "INCIDENTS", "Incidents"),
      tabItem("licenses", "Software Licenses", "Compliance", "KeyRound", "LICENSES", "Licenses"),
      tabItem("risk", "IT Risk & Vulns", "Governance", "ShieldCheck", "RISK", "Risk"),
    ],
  },
  34: {
    subtitle: "M-PESA Daraja, FHIR R4, SHA claims, KHIS/DHIS2, HL7 & webhooks",
    items: [
      tabItem("overview", "Health Overview", "Status", "Activity", "overview", "Overview"),
      tabItem("payments", "M-PESA Daraja", "Gateways", "HeartPulse", "payments", "M-PESA"),
      tabItem("fhir", "FHIR R4 API", "Interoperability", "Code2", "fhir", "FHIR R4"),
      tabItem("providers", "Providers", "Connectors", "Network", "providers", "Providers"),
      tabItem("submissions", "Claims / DHIS2", "Connectors", "Send", "submissions", "Claims / DHIS2"),
      tabItem("hl7", "HL7 / Lab Dead-Letters", "Interoperability", "FlaskConical", "hl7", "HL7 / Lab"),
      tabItem("sync", "Sync Queue", "Monitoring", "RotateCcw", "sync", "Sync Queue"),
      tabItem("webhooks", "Webhooks", "Monitoring", "Webhook", "webhooks", "Webhooks"),
      tabItem("sandbox", "Environments", "Configuration", "Globe2", "sandbox", "Environments"),
      tabItem("mappings", "Code Mappings", "Configuration", "Code2", "mappings", "Mappings"),
      tabItem("logs", "Audit Logs", "Audit", "Database", "logs", "Audit Logs"),
    ],
  },
  47: {
    subtitle: "Cross-module clinical order routing, workflows & escalation chains",
    items: [
      ov("Workflow Monitor", "ArrowRightLeft"),
      actItem("task", "Route Tasks", "Orchestration", "ListChecks", "Task", "task"),
      actItem("chain", "Approval Chains", "Configuration", "GitBranch", "Chain", "chain"),
      actItem("escalation", "Escalations & Events", "Monitoring", "AlertTriangle", "Escalation", "escalation"),
    ],
  },
  54: {
    subtitle: "Informed patient consent registry, verification & withdrawals",
    items: [
      ov("Consent Registry", "FileText"),
      actItem("request", "New Consent Request", "Workflows", "FilePlus", "Request", "request"),
      actItem("verify", "Verify Consent", "Workflows", "ShieldCheck", "Verify", "verify"),
      actItem("withdraw", "Record Withdrawal", "Governance", "Ban", "Withdraw", "withdrawal"),
      actItem("template", "Consent Templates", "Administration", "BookOpen", "Template", "template"),
    ],
  },
  57: {
    subtitle: "Enterprise clinical document archive, versions, holds & retention",
    items: [
      ov("Document Repository", "FileText"),
      actItem("upload", "Upload Document", "Authoring", "Upload", "Upload", "upload"),
      actItem("templates", "Template Library", "Authoring", "Copy", "Templates", "templates"),
      actItem("hold", "Legal Holds & Retention", "Governance", "Lock", "Hold", "hold"),
    ],
  },
  58: {
    subtitle: "SMS, WhatsApp & email outbound notifications and opt-in rules",
    items: [
      ov("Message History", "MessageCircle"),
      actItem("send", "Send Message", "Messaging", "Send", "Send Message", "send"),
      actItem("template", "Notification Templates", "Configuration", "FileText", "New Template", "template"),
      actItem("campaign", "Patient Campaigns", "Outreach", "Megaphone", "New Campaign", "campaign"),
      actItem("preference", "Opt-In Preferences", "Compliance", "Settings2", "Preferences", "preference"),
    ],
  },
  71: {
    subtitle: "Inbound/outbound triage desk, call queues & patient follow-ups",
    items: [
      tabItem("overview", "Call Overview", "Workspace", "PhoneCall", "overview", "Overview"),
      tabItem("workspace", "Agent Console", "Telephony", "Headphones", "workspace", "Workspace"),
      tabItem("queues", "Call Queues", "Telephony", "UsersRound", "queues", "Queues"),
      tabItem("follow-ups", "Follow-ups & Campaigns", "Outreach", "Megaphone", "follow-ups", "Follow-ups"),
      tabItem("patients", "Patient Calls", "Directory", "Users", "patients", "Patients"),
      tabItem("analytics", "Call Analytics", "Reporting", "BarChart3", "analytics", "Analytics"),
      tabItem("settings", "Telephony Settings", "Administration", "Settings2", "settings", "Settings"),
    ],
  },
  62: {
    subtitle: "Patient safety events, RCA/CAPA governance & accreditation standards",
    items: [
      tabItem("safety", "Safety Events", "Patient Safety", "AlertTriangle", "SAFETY", "Safety Events"),
      tabItem("rca", "RCA & CAPA", "Investigations", "GitBranch", "RCA", "RCA & CAPA"),
      tabItem("quality", "Clinical Audits", "Compliance", "ClipboardCheck", "QUALITY", "Clinical Audits"),
      tabItem("accreditation", "Accreditation (KQMH)", "Compliance", "Award", "ACCREDITATION", "Accreditation"),
      tabItem("risk", "Risk Register", "Governance", "ShieldAlert", "RISK", "Risk Register"),
      tabItem("controls", "Platform Controls", "Governance", "Lock", "CONTROLS", "Controls"),
      tabItem("continuity", "DR & MPI Duplicate", "Continuity", "DatabaseBackup", "CONTINUITY", "DR & MPI"),
    ],
  },
  65: {
    subtitle: "Enterprise hospital initialization, facility branding & module defaults",
    adminOnly: true,
    items: [
      ov("Setup Sections", "Settings2"),
    ],
  },
  64: {
    subtitle: "Legacy HMIS data import, CSV/JSON validation & backfill batches",
    adminOnly: true,
    items: [
      ov("Migration Center", "Upload"),
    ],
  },

  // ─── LAYER 5: SUPPORT SERVICES ───
  29: {
    subtitle: "Internal IT & facility support tickets, SLAs & resolution queue",
    items: [
      ov("Ticket Queue", "HelpCircle"),
      actItem("new-ticket", "Create Routed Ticket", "Support", "Plus", "Create Routed Ticket", "new-ticket"),
    ],
  },
  63: {
    subtitle: "Vendor contracts, SLA tickets & outsourced maintenance support",
    items: [
      ov("Operations Desk", "Briefcase"),
      actItem("vendor", "Vendor Tickets", "Operations", "ClipboardList", "Ticket"),
    ],
  },
  30: {
    subtitle: "Hospital canteen POS, meal orders, menu catalogue & daily totals",
    items: [
      ov("Canteen POS", "UtensilsCrossed"),
      actItem("diet", "Diet Order", "Operations", "ClipboardList", "Diet Order"),
      actItem("intake", "Record Intake", "Operations", "Utensils", "Record Intake"),
      actItem("operations", "Operations", "Operations", "Settings2", "Operations"),
    ],
  },
  31: {
    subtitle: "Patient complaints, compliments & satisfaction follow-up workflows",
    items: [
      ov("Feedback Register", "ClipboardCheck"),
      actItem("complaint", "Log Complaint / Feedback", "Intake", "MessageSquarePlus", "Complaint", "complaint"),
      actItem("response", "Record Response", "Resolution", "CheckCircle2", "Response", "response"),
    ],
  },
  43: {
    subtitle: "Mortality reviews, clinical protocols, risk alerts & doctor oversight",
    items: [
      ov("Director Overview", "Crown"),
      actItem("protocol", "Clinical Protocols", "Standards", "FileText", "Clinical Protocol", "clinical-protocols"),
      actItem("mortality", "Mortality & M&M", "Reviews", "HeartPulse", "Mortality Review", "mortality-reviews"),
      actItem("risk", "Clinical Risk Alerts", "Safety", "ShieldAlert", "Risk Alert", "clinical-risk-alerts"),
      actItem("drug", "Restricted Drug Approval", "Approvals", "Pill", "Restricted Drug Approval", "restricted-drug-approvals"),
    ],
  },
  56: {
    subtitle: "CHW registration, household field visits, referrals & surveillance",
    items: [
      ov("CHW Command", "UsersRound"),
      evtItem("chw", "Register CHW", "Field Team", "UserPlus", "hmis:community-sidebar-action", { action: "chw" }),
      evtItem("visit", "Log Field Visit", "Field Operations", "ClipboardList", "hmis:community-sidebar-action", { action: "visit" }),
      evtItem("referral", "Issue Referral", "Field Operations", "Send", "hmis:community-sidebar-action", { action: "referral" }),
      evtItem("attendance", "Referral Feedback", "Follow-Up", "Handshake", "hmis:community-sidebar-action", { action: "attendance" }),
      evtItem("surveillance", "Surveillance Return", "Reporting", "ShieldAlert", "hmis:community-sidebar-action", { action: "surveillance" }),
      evtItem("operations", "Operational Registers", "Registers", "Settings2", "hmis:community-sidebar-action", { action: "operations" }),
    ],
  },
  60: {
    subtitle: "Home care plans, route dispatch, GPS check-in & clinical escalations",
    items: [
      ov("Home Care Desk", "Home"),
      evtItem("dispatch", "Dispatch Route", "Logistics", "Navigation", "hmis:home-care-sidebar-action", { action: "dispatch" }),
      evtItem("checkin", "GPS Check In", "Field Visits", "MapPin", "hmis:home-care-sidebar-action", { action: "checkin" }),
      evtItem("checkout", "Complete Visit", "Field Visits", "CheckCircle2", "hmis:home-care-sidebar-action", { action: "checkout" }),
      evtItem("visitStatus", "Visit Status", "Care Plans", "ListChecks", "hmis:home-care-sidebar-action", { action: "visitStatus" }),
      evtItem("escalation", "Escalate Patient", "Clinical Safety", "AlertTriangle", "hmis:home-care-sidebar-action", { action: "escalation" }),
      evtItem("operation", "Care Records", "Clinical Care", "ClipboardList", "hmis:home-care-sidebar-action", { action: "operation" }),
    ],
  },
};

export function getModuleWorkspaceConfig(moduleId: number): ModuleWorkspaceConfig | null {
  const catalog = MODULE_BY_ID.get(moduleId);
  if (!catalog) return null;
  const spec = MODULE_ITEMS_BY_ID[moduleId];
  return {
    moduleId: catalog.id,
    title: catalog.name.replace(/\n/g, " "),
    layer: catalog.layer,
    subtitle: spec?.subtitle || `${catalog.layer} workspace`,
    queueDepartmentId: spec?.queueDepartmentId,
    orderDestination: spec?.orderDestination,
    items: spec?.items || [ov()],
  };
}
