import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Droplets,
  FileCheck2,
  FileText,
  Handshake,
  HeartPulse,
  Layers,
  ListChecks,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { hmisPrompt } from "../components/workspace/ConfirmDialogProvider";
import { FormDialog } from "../components/workspace/FormDialog";
import {
  ActionOverflowMenu,
  StatusBadge,
  WorkspaceErrorBanner,
  WorkspacePagination,
  WorkspaceStatCard,
} from "../components/workspace/WorkspaceUi";
import {
  useWorkspaceSectionSync,
  useWorkspaceShell,
} from "../lib/workspaceNavigation";
import "./NursingView.css";

type NursingTab =
  | "assessment"
  | "vitals"
  | "care-plan"
  | "mar"
  | "reconciliation"
  | "handover"
  | "fluid"
  | "braden"
  | "safety";

type NursingPopupForm =
  | ""
  | "assessment"
  | "vitals"
  | "care-plan"
  | "mar-admin"
  | "vip-score"
  | "reconciliation"
  | "handover"
  | "fluid"
  | "wound"
  | "braden"
  | "falls"
  | "task"
  | "discharge"
  | "incident";

const VALID_TABS: readonly NursingTab[] = [
  "assessment",
  "vitals",
  "care-plan",
  "mar",
  "reconciliation",
  "handover",
  "fluid",
  "braden",
  "safety",
];

const SECTION_META: Record<NursingTab, { title: string; subtitle: string }> = {
  assessment: {
    title: "Structured Nursing Assessments",
    subtitle: "Multi-setting nursing assessments with Draft, Submitted, Finalized, and Audited Amendment states.",
  },
  vitals: {
    title: "Vital Signs & Early Warning Observations",
    subtitle: "Recorded bedside observations evaluated against configured facility Nursing Policy thresholds.",
  },
  "care-plan": {
    title: "Care Plan Management",
    subtitle: "Active individualized nursing care plans with lifecycle status progression.",
  },
  mar: {
    title: "Medication Administration Record (MAR)",
    subtitle: "Prescribed schedule grid, recorded administrations, PRN reassessments, and IV VIP monitoring.",
  },
  reconciliation: {
    title: "Medication Reconciliation",
    subtitle: "Admission, transfer, and discharge medication discrepancy history.",
  },
  handover: {
    title: "Shift Handover & Accountability",
    subtitle: "Structured bedside shift handovers awaiting or completed with incoming RN acknowledgement.",
  },
  fluid: {
    title: "Intake & Output Fluid Balance",
    subtitle: "Cumulative shift fluid balance summary and recorded intake/output logs.",
  },
  braden: {
    title: "Wound Care, Braden Scale & Falls Risk",
    subtitle: "Pressure injury risk scoring, structured wound dressing logs, and falls risk assessments.",
  },
  safety: {
    title: "Tasks, Escalations, Discharge Prep & Incidents",
    subtitle: "Active nursing care tasks, clinical safety escalations, readiness checklists, and incident logs.",
  },
};

const DEPARTMENT_CONTEXTS = [
  { value: "ALL", label: "All Departments" },
  { value: "INPATIENT", label: "Inpatient Ward" },
  { value: "EMERGENCY", label: "Emergency / Triage" },
  { value: "OPD", label: "OPD Clinic" },
  { value: "MATERNITY", label: "Maternity" },
  { value: "NICU", label: "NICU" },
  { value: "THEATRE", label: "Theatre / Recovery" },
];

const bradenFields = [
  ["sensory", "Sensory perception"],
  ["moisture", "Moisture"],
  ["activity", "Activity"],
  ["mobility", "Mobility"],
  ["nutrition", "Nutrition"],
  ["friction", "Friction / shear"],
] as const;

const doseSlots = [
  { key: "06:00", label: "06:00" },
  { key: "12:00", label: "12:00" },
  { key: "18:00", label: "18:00" },
  { key: "22:00", label: "22:00" },
];

const emptyAssessment = {
  departmentContext: "INPATIENT",
  nursingHistory: "",
  mobilityStatus: "Assisted",
  selfCareAbility: "Needs help",
  nutritionalStatus: "Adequate",
  skinIntegrity: "Intact",
  fallRisk: "Moderate",
  psychologicalStatus: "",
};

const emptyVitals = {
  temperature: "",
  bloodPressure: "",
  pulseRate: "",
  respiratoryRate: "",
  oxygenSaturation: "",
  painScore: "",
  consciousness: "Alert",
};

const emptyCarePlan = {
  nursingDiagnosis: "",
  careGoal: "",
  intervention: "",
  evaluation: "ONGOING",
};

const emptyHandover = {
  incomingNurseName: "",
  shiftName: "SHIFT_CHANGE",
  clinicalStatus: "",
  changes: "",
  pendingTasks: "",
  concerns: "",
  equipmentIssues: "",
};

const emptyFluid = {
  oralIntakeMl: "",
  ivIntakeMl: "",
  bloodProductsMl: "",
  ngFeedsMl: "",
  urineOutputMl: "",
  drainOutputMl: "",
  vomitOutputMl: "",
  ngAspirateMl: "",
  insensibleLossMl: "",
  notes: "",
};

const emptyBraden = {
  sensory: 4,
  moisture: 4,
  activity: 4,
  mobility: 4,
  nutrition: 4,
  friction: 3,
};

const emptyWound = {
  site: "",
  woundType: "SURGICAL",
  lengthCm: "",
  widthCm: "",
  depthCm: "",
  exudate: "SEROUS",
  odorPresent: false,
  surroundingSkin: "INTACT",
  dressingApplied: "",
  infectionConcern: false,
  notes: "",
};

const emptyFalls = {
  scale: "MORSE_FALL_SCALE",
  score: "25",
  postFallReview: false,
  notes: "",
};

const emptyTask = { title: "", details: "", priority: "MEDIUM", dueAt: "" };
const emptyIncident = { category: "FALL_RISK", severity: "MEDIUM", description: "", actionTaken: "" };

const NURSING_FORM_STAGES = [
  { key: "assessment", title: "Assessment", subtitle: "History & risks" },
  { key: "vitals", title: "Vital Signs", subtitle: "EWS observations" },
  { key: "care-plan", title: "Care Plan", subtitle: "NANDA / goals" },
  { key: "mar-admin", title: "MAR Admin", subtitle: "Give medication" },
  { key: "vip-score", title: "IV VIP Score", subtitle: "Cannula check" },
  { key: "fluid", title: "Fluid Balance", subtitle: "Intake & output" },
  { key: "wound", title: "Wound Care", subtitle: "Dressing & stage" },
  { key: "braden", title: "Braden Scale", subtitle: "Pressure risk" },
  { key: "falls", title: "Falls Risk", subtitle: "Safety score" },
  { key: "task", title: "Nursing Task", subtitle: "Assign care" },
  { key: "reconciliation", title: "Med. Recon", subtitle: "Home meds" },
  { key: "handover", title: "Handover", subtitle: "ISBAR shift" },
  { key: "incident", title: "Incident", subtitle: "Safety report" },
  { key: "discharge", title: "Discharge", subtitle: "Ward clearance" },
] as const;

const NURSING_ADMIN_STAGES = [
  { key: "assign", title: "Assign Nurse", subtitle: "Primary RN" },
  { key: "escalate", title: "Escalate", subtitle: "Clinical alert" },
  { key: "policy", title: "Thresholds", subtitle: "EWS policy" },
  { key: "reports", title: "Reports", subtitle: "Quality KPIs" },
] as const;

const patientName = (visit: any) =>
  [visit?.patient?.firstName, visit?.patient?.middleName, visit?.patient?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim() ||
  visit?.patientName ||
  "Unknown patient";

const patientMrn = (visit: any) => visit?.patient?.patientCode || visit?.patient?.mrn || "No MRN";

const formatDateTime = (value?: string) => {
  if (!value) return "Not recorded";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : "Not recorded";
};

const numberValue = (value: string) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
};

const rowsFromResponse = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  const candidates = [payload?.data, payload?.items, payload?.rows, payload?.visits, payload?.patients, payload?.tokens];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = rowsFromResponse(candidate);
      if (nested.length) return nested;
    }
  }
  return [];
};

const unwrapObject = (payload: any): any => payload?.data?.data || payload?.data || payload || {};

export default function NursingView() {
  const { inWorkspace } = useWorkspaceShell();

  const [activeVisits, setActiveVisits] = useState<any[]>([]);
  const [staffNurses, setStaffNurses] = useState<any[]>([]);
  const [dashboardData, setDashboardData] = useState<any>({});
  const [dashboardSummary, setDashboardSummary] = useState<Record<string, number>>({});
  const [dashboardError, setDashboardError] = useState(false);
  const [dashboardDenied, setDashboardDenied] = useState(false);
  const [dashboardErrorMsg, setDashboardErrorMsg] = useState("");
  const [visitsError, setVisitsError] = useState("");
  const [boardError, setBoardError] = useState("");
  const [selectedVisit, setSelectedVisit] = useState<any>(null);
  const [patientBoard, setPatientBoard] = useState<any>(null);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [administered, setAdministered] = useState<any[]>([]);
  const [vipScores, setVipScores] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<NursingTab>("assessment");
  const [assignmentScope, setAssignmentScope] = useState<"ALL" | "MY_ASSIGNED" | "UNASSIGNED">("ALL");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ACTIVE");
  const [nurseFilter, setNurseFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"PRIORITY" | "RECENT" | "NAME" | "NURSE">("PRIORITY");
  const [worklistPage, setWorklistPage] = useState(1);
  const [worklistPageSize, setWorklistPageSize] = useState(15);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [boardLoading, setBoardLoading] = useState(false);
  const [saving, setSaving] = useState("");
  const [dialogError, setDialogError] = useState("");

  // Active data-entry popup state
  const [activeForm, setActiveForm] = useState<NursingPopupForm>("");

  // MAR Popup State
  const [marTargetPrescriptionId, setMarTargetPrescriptionId] = useState("");
  const [marTargetSlot, setMarTargetSlot] = useState("06:00");
  const [marAdminDose, setMarAdminDose] = useState("");
  const [marRoute, setMarRoute] = useState("ORAL");
  const [doseSite, setDoseSite] = useState("");
  const [marStatus, setMarStatus] = useState("GIVEN");
  const [marReason, setMarReason] = useState("");
  const [allergyOverrideReason, setAllergyOverrideReason] = useState("");
  const [prnDetails, setPrnDetails] = useState("");
  const [isHighAlert, setIsHighAlert] = useState(false);
  const [witnessNurseName, setWitnessNurseName] = useState("");
  const [prnPreScore, setPrnPreScore] = useState("7");
  const [selectedAdminForReassess, setSelectedAdminForReassess] = useState<any>(null);
  const [reassessPostScore, setReassessPostScore] = useState("2");
  const [reassessOutcome, setReassessOutcome] = useState("EFFECTIVE");
  const [reassessAdverse, setReassessAdverse] = useState("");
  const [amendMarTarget, setAmendMarTarget] = useState<any>(null);
  const [amendMarReason, setAmendMarReason] = useState("");
  const [vipForm, setVipForm] = useState({
    cannulaLocation: "Right forearm",
    cannulaInsertionDate: new Date().toISOString().slice(0, 10),
    vipScore: "0",
    siteStatus: "HEALTHY",
    actionTaken: "CONTINUE_MONITORING",
    notes: "",
  });

  // Clinical Popup Forms
  const [assessment, setAssessment] = useState(emptyAssessment);
  const [amendAssessmentTarget, setAmendAssessmentTarget] = useState<any>(null);
  const [amendAssessmentReason, setAmendAssessmentReason] = useState("");
  const [amendAssessmentSummary, setAmendAssessmentSummary] = useState("");
  const [vitals, setVitals] = useState(emptyVitals);
  const [amendVitalTarget, setAmendVitalTarget] = useState<any>(null);
  const [amendVitalReason, setAmendVitalReason] = useState("");
  const [amendVitalTemp, setAmendVitalTemp] = useState("");
  const [amendVitalBp, setAmendVitalBp] = useState("");
  const [carePlan, setCarePlan] = useState(emptyCarePlan);
  const [handover, setHandover] = useState(emptyHandover);
  const [fluid, setFluid] = useState(emptyFluid);
  const [braden, setBraden] = useState(emptyBraden);
  const [wound, setWound] = useState(emptyWound);
  const [falls, setFalls] = useState(emptyFalls);
  const [task, setTask] = useState(emptyTask);
  const [incident, setIncident] = useState(emptyIncident);
  const [dischargeChecklist, setDischargeChecklist] = useState({
    linesAndCannulasRemoved: false,
    dressingsChecked: false,
    patientEducationCompleted: false,
    takeHomeMedsVerified: false,
    followUpAppointmentGiven: false,
    valuablesReturned: false,
    notes: "",
  });

  // Governance / Operational Modals
  const [workflowPopup, setWorkflowPopup] = useState<"monitor" | "waiting" | "queue" | "">("");
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignNurseName, setAssignNurseName] = useState("");
  const [assignShiftName, setAssignShiftName] = useState("DAY");
  const [assignReassign, setAssignReassign] = useState(true);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escSummary, setEscSummary] = useState("");
  const [escTargetRole, setEscTargetRole] = useState("DOCTOR");
  const [escSeverity, setEscSeverity] = useState("HIGH");
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [policyForm, setPolicyForm] = useState<any>({
    observationIntervalMinutes: "240",
    bradenAtRiskMaxScore: "17",
    fallsHighRiskMinScore: "45",
    temperatureHigh: "38.0",
    temperatureLow: "35.0",
    pulseHigh: "120",
    pulseLow: "50",
    spo2Low: "92",
    respiratoryRateHigh: "24",
    respiratoryRateLow: "10",
    systolicHigh: "180",
    systolicLow: "90",
  });
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [reportsData, setReportsData] = useState<any>(null);

  const [waitingRows, setWaitingRows] = useState<any[]>([]);
  const [waitingError, setWaitingError] = useState("");
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [queuePatientId, setQueuePatientId] = useState("");
  const [waitingCheckInDate, setWaitingCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Medication Reconciliation State
  const [reconciliationList, setReconciliationList] = useState<any[]>([]);
  const [recSource, setRecSource] = useState("ADMISSION");
  const [recMedName, setRecMedName] = useState("");
  const [recDose, setRecDose] = useState("");
  const [recFreq, setRecFreq] = useState("");
  const [recStatus, setRecStatus] = useState<"CONTINUE" | "DISCONTINUE" | "MODIFY" | "NEW">("CONTINUE");
  const [recReason, setRecReason] = useState("");
  const [recMeds, setRecMeds] = useState<
    Array<{ name: string; dose: string; frequency: string; status: any; reasonForChange?: string }>
  >([]);

  useWorkspaceSectionSync<NursingTab>({
    moduleId: 7,
    validTabs: VALID_TABS,
    onTab: (tab) => setActiveTab(tab),
    onOverview: () => setActiveTab("assessment"),
    onAction: (action) => {
      if (action === "assign") {
        setDialogError("");
        setShowAssignModal(true);
        return;
      }
      if (action === "escalate") {
        setDialogError("");
        setShowEscalateModal(true);
        return;
      }
      if (action === "policy") {
        void openPolicyModal();
        return;
      }
      if (action === "reports") {
        void openReportsModal();
        return;
      }
      if (
        action === "falls" ||
        action === "wound" ||
        action === "vip-score" ||
        action === "task" ||
        action === "incident" ||
        action === "discharge"
      ) {
        openPopup(action as NursingPopupForm);
      }
    },
  });

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectedPatientId = selectedVisit?.patientId || selectedVisit?.patient?.id || "";

  useEffect(() => {
    if (!selectedVisit) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedVisit(null);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedVisit]);

  const apiFailureInfo = (reason: any, fallback: string) => {
    const status = reason?.response?.status;
    if (status === 403) {
      return {
        denied: true,
        message: "Access restricted for your role/license. Contact hospital administrator to enable Nursing Station permissions.",
      };
    }
    if (status === 401) {
      return {
        denied: false,
        message: "Session expired or unauthorized. Sign in again and click Retry.",
      };
    }
    return {
      denied: false,
      message: String(reason?.response?.data?.message || reason?.message || fallback),
    };
  };

  const fetchActiveVisits = async () => {
    setLoading(true);
    setDashboardError(false);
    setDashboardDenied(false);
    setDashboardErrorMsg("");
    setVisitsError("");
    try {
      const [visitsResult, dashboardResult, staffResult] = await Promise.allSettled([
        api.get("/visits", { params: { limit: 500 } }),
        api.get("/nursing-notes/dashboard", {
          params: {
            assignmentScope,
            departmentContext: departmentFilter !== "ALL" ? departmentFilter : undefined,
          },
        }),
        api.get("/staff", { params: { limit: 200 } }),
      ]);
      let rows = visitsResult.status === "fulfilled" ? rowsFromResponse(visitsResult.value.data) : [];
      const dashboard = dashboardResult.status === "fulfilled" ? unwrapObject(dashboardResult.value.data) : {};
      const staff = staffResult.status === "fulfilled" ? rowsFromResponse(staffResult.value.data) : [];

      // Synthesize active visits from dashboard.assignedPatients / emergencyCases only if visits returned empty
      // because of role scoping while nursing-notes/dashboard succeeded with admitted/ED patients.
      if (rows.length === 0 && dashboardResult.status === "fulfilled") {
        const synthesized = new Map<string, any>();
        for (const adm of Array.isArray(dashboard?.assignedPatients) ? dashboard.assignedPatients : []) {
          const vid = adm.visitId || `inpatient-${adm.inpatientId || adm.patientId}`;
          if (!synthesized.has(vid)) {
            synthesized.set(vid, {
              id: vid,
              patientId: adm.patientId,
              patientName: adm.patientName,
              visitType: "INPATIENT",
              status: adm.status || "ADMITTED",
              visitDate: adm.admissionDate,
              patient: {
                id: adm.patientId,
                patientCode: adm.patientCode,
                firstName: adm.patientName,
              },
            });
          }
        }
        for (const ec of Array.isArray(dashboard?.emergencyCases) ? dashboard.emergencyCases : []) {
          const vid = ec.visitId || `ed-${ec.emergencyId || ec.patientId}`;
          if (!synthesized.has(vid)) {
            synthesized.set(vid, {
              id: vid,
              patientId: ec.patientId,
              patientName: ec.patientName,
              visitType: "EMERGENCY",
              status: "TRIAGE",
              visitDate: ec.arrivedAt,
              patient: {
                id: ec.patientId,
                firstName: ec.patientName,
              },
            });
          }
        }
        if (synthesized.size > 0) rows = Array.from(synthesized.values());
      }

      setActiveVisits(rows);
      setDashboardData(dashboard);
      setDashboardSummary(dashboard?.summary || {});
      setStaffNurses(staff);
      setSelectedVisit((current: any) => {
        if (current && rows.some((row: any) => row.id === current.id)) {
          return rows.find((row: any) => row.id === current.id) || current;
        }
        return rows[0] || null;
      });
      if (dashboardResult.status === "rejected") {
        const info = apiFailureInfo(dashboardResult.reason, "Nursing summary metrics could not be loaded.");
        setDashboardDenied(info.denied);
        setDashboardError(!info.denied);
        setDashboardErrorMsg(info.message);
      }
      if (visitsResult.status === "rejected") {
        const info = apiFailureInfo(visitsResult.reason, "Active patient visits could not be loaded.");
        setVisitsError(info.message);
      }
    } catch (error: any) {
      setActiveVisits([]);
      setDashboardData({});
      setDashboardSummary({});
      setDashboardError(true);
      setDashboardErrorMsg(String(error?.message || "Nursing worklist could not be loaded."));
      setVisitsError("Nursing worklist could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  const fetchSelectedPatientData = async () => {
    if (!selectedVisit?.id) {
      setBoardError("");
      return;
    }
    setBoardLoading(true);
    setBoardError("");
    try {
      const [boardRes, prescriptionRes, medAdminRes, vipRes, recRes] = await Promise.allSettled([
        selectedPatientId
          ? api.get(`/nursing-notes/patient/${selectedPatientId}/board`)
          : Promise.resolve({ data: null }),
        api.get(`/pharmacy/prescriptions/visit/${selectedVisit.id}`),
        api.get(`/medication-administration/visit/${selectedVisit.id}`),
        api.get(`/medication-administration/vip-score/${selectedVisit.id}`),
        selectedPatientId
          ? api.get(`/medication-administration/reconciliation/patient/${selectedPatientId}`)
          : Promise.resolve({ data: [] }),
      ]);
      setPatientBoard(boardRes.status === "fulfilled" ? unwrapObject(boardRes.value.data) : null);
      setPrescriptions(prescriptionRes.status === "fulfilled" ? rowsFromResponse(prescriptionRes.value.data) : []);
      setAdministered(medAdminRes.status === "fulfilled" ? rowsFromResponse(medAdminRes.value.data) : []);
      setVipScores(vipRes.status === "fulfilled" ? rowsFromResponse(vipRes.value.data) : []);
      setReconciliationList(recRes.status === "fulfilled" ? rowsFromResponse(recRes.value.data) : []);

      const failed = [boardRes, prescriptionRes, medAdminRes].find((r) => r.status === "rejected");
      if (failed?.status === "rejected") {
        setBoardError(apiFailureInfo(failed.reason, "Some patient clinical details could not be loaded.").message);
      }
    } catch (error: any) {
      setPatientBoard(null);
      setPrescriptions([]);
      setAdministered([]);
      setVipScores([]);
      setReconciliationList([]);
      setBoardError(String(error?.message || "Patient care board could not be loaded."));
    } finally {
      setBoardLoading(false);
    }
  };

  useEffect(() => {
    void fetchActiveVisits();
  }, [assignmentScope, departmentFilter]);

  useEffect(() => {
    void fetchSelectedPatientData();
  }, [selectedVisit?.id, selectedPatientId]);

  const loadWaitingList = async () => {
    setWorkflowLoading(true);
    setWaitingError("");
    try {
      const response = await api
        .get("/queue/board", { params: { departmentId: "NURSING" } })
        .catch(() => api.get("/opd/queue/board", { params: { departmentId: "NURSING" } }));
      setWaitingRows(rowsFromResponse(response.data));
    } catch (err: any) {
      setWaitingRows([]);
      const info = apiFailureInfo(err, "Nursing waiting list could not be loaded.");
      setWaitingError(info.message);
      setNotice(info.message);
    } finally {
      setWorkflowLoading(false);
    }
  };

  useEffect(() => {
    const handleSidebarAction = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      if (action === "handover" || action === "fluid" || action === "braden") {
        setActiveTab(action);
      }
      if (action === "monitor-patient") setWorkflowPopup("monitor");
      if (action === "queue-patient") setWorkflowPopup("queue");
    };
    window.addEventListener("hmis:nursing-sidebar-action", handleSidebarAction);
    const handleWaitingList = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string }>).detail;
      if (detail?.moduleKey !== "nursing") return;
      setWorkflowPopup("waiting");
      void loadWaitingList();
    };
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    return () => {
      window.removeEventListener("hmis:nursing-sidebar-action", handleSidebarAction);
      window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
    };
  }, []);

  const nurseNameOptions = useMemo(() => {
    const names = staffNurses
      .filter((s: any) => {
        const role = String(s?.role?.name || s?.roleName || s?.designation || s?.role || "").toLowerCase();
        return !role || role.includes("nurse") || role.includes("rn") || role.includes("matron") || role.includes("midwife");
      })
      .map((s: any) =>
        [s?.firstName, s?.lastName].filter(Boolean).join(" ").trim() || s?.name || s?.fullName || s?.email || "",
      )
      .filter(Boolean);
    return Array.from(new Set(names));
  }, [staffNurses]);

  const assignmentMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const item of dashboardData?.activeAssignments || []) {
      if (item?.patientId) map.set(item.patientId, item);
    }
    return map;
  }, [dashboardData]);

  const wardBedByPatient = useMemo(() => {
    const map = new Map<string, { ward?: string; bed?: string }>();
    for (const adm of dashboardData?.assignedPatients || []) {
      if (adm?.patientId && (adm?.ward || adm?.bed)) {
        map.set(adm.patientId, { ward: adm.ward, bed: adm.bed });
      }
    }
    return map;
  }, [dashboardData]);

  const overdueByPatient = useMemo(() => {
    const map = new Map<string, any>();
    for (const row of dashboardData?.overdueObservations || []) {
      if (row?.patientId) map.set(row.patientId, row);
    }
    return map;
  }, [dashboardData]);

  const pendingMedCountByPatient = useMemo(() => {
    const map = new Map<string, number>();
    for (const rx of dashboardData?.pendingMedications || []) {
      if (rx?.patientId) map.set(rx.patientId, (map.get(rx.patientId) || 0) + 1);
    }
    return map;
  }, [dashboardData]);

  const openTaskCountByPatient = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of dashboardData?.tasks || []) {
      if (t?.patientId) map.set(t.patientId, (map.get(t.patientId) || 0) + 1);
    }
    return map;
  }, [dashboardData]);

  const openEscCountByPatient = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of dashboardData?.escalations || []) {
      if (e?.patientId) map.set(e.patientId, (map.get(e.patientId) || 0) + 1);
    }
    return map;
  }, [dashboardData]);

  const filteredVisits = useMemo(() => {
    const closedStatuses = new Set(["CLOSED", "CANCELLED", "DISCHARGED", "COMPLETED"]);
    const matching = activeVisits.filter((visit) => {
      const pid = visit?.patientId || visit?.patient?.id;
      const assigned = pid ? assignmentMap.get(pid) : null;
      const rawStatus = String(visit?.status || "OPEN").toUpperCase();
      if (statusFilter === "ACTIVE" && closedStatuses.has(rawStatus)) return false;
      if (statusFilter !== "ACTIVE" && statusFilter !== "ALL" && rawStatus !== statusFilter) return false;
      if (assignmentScope === "UNASSIGNED" && assigned) return false;
      if (assignmentScope === "MY_ASSIGNED" && dashboardData?.nurse?.id) {
        const myId = dashboardData.nurse.id;
        const myName = String(dashboardData.nurse.name || "").toLowerCase();
        const isMine =
          assigned?.assignedToNurseId === myId ||
          (myName && String(assigned?.assignedToNurseName || "").toLowerCase().includes(myName));
        if (!isMine && (dashboardData?.activeAssignments || []).length > 0) return false;
      }
      if (nurseFilter === "UNASSIGNED" && assigned) return false;
      if (nurseFilter !== "ALL" && nurseFilter !== "UNASSIGNED") {
        if (!assigned || String(assigned.assignedToNurseName || "") !== nurseFilter) return false;
      }
      if (departmentFilter !== "ALL") {
        const vt = String(visit?.visitType || "").toUpperCase();
        if (departmentFilter === "EMERGENCY" && !vt.includes("EMER")) return false;
        if (departmentFilter === "INPATIENT" && !vt.includes("INPATIENT") && !vt.includes("IPD")) return false;
        if (departmentFilter === "OPD" && vt !== "OPD" && vt !== "NURSING") return false;
        if (departmentFilter === "MATERNITY" && !vt.includes("MATERN")) return false;
        if (departmentFilter === "NICU" && !vt.includes("NICU")) return false;
        if (departmentFilter === "THEATRE" && !vt.includes("THEATRE") && !vt.includes("OT")) return false;
      }
      const wardInfo = pid ? wardBedByPatient.get(pid) : undefined;
      return `${patientName(visit)} ${patientMrn(visit)} ${visit?.id || ""} ${visit?.visitType || ""} ${wardInfo?.ward || ""} ${wardInfo?.bed || ""} ${visit?.status || ""} ${assigned?.assignedToNurseName || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    });

    return [...matching].sort((a, b) => {
      const pidA = a?.patientId || a?.patient?.id || "";
      const pidB = b?.patientId || b?.patient?.id || "";
      if (sortBy === "NAME") return patientName(a).localeCompare(patientName(b));
      if (sortBy === "NURSE") {
        const na = assignmentMap.get(pidA)?.assignedToNurseName || "zzz";
        const nb = assignmentMap.get(pidB)?.assignedToNurseName || "zzz";
        return na.localeCompare(nb);
      }
      if (sortBy === "RECENT") {
        return Date.parse(String(b?.updatedAt || b?.visitDate || b?.createdAt || 0)) -
          Date.parse(String(a?.updatedAt || a?.visitDate || a?.createdAt || 0));
      }
      // PRIORITY: escalated > overdue obs > pending tasks/meds > recent
      const score = (pid: string, row: any) =>
        (openEscCountByPatient.get(pid) || 0) * 100 +
        (overdueByPatient.has(pid) ? 40 : 0) +
        (pendingMedCountByPatient.get(pid) || 0) * 5 +
        (openTaskCountByPatient.get(pid) || 0) * 3 +
        (String(row?.visitType || "").toUpperCase().includes("EMER") ? 15 : 0);
      return score(pidB, b) - score(pidA, a);
    });
  }, [
    activeVisits,
    assignmentMap,
    assignmentScope,
    dashboardData,
    departmentFilter,
    nurseFilter,
    openEscCountByPatient,
    openTaskCountByPatient,
    overdueByPatient,
    pendingMedCountByPatient,
    search,
    sortBy,
    statusFilter,
    wardBedByPatient,
  ]);

  const totalWorklistPages = Math.max(1, Math.ceil(filteredVisits.length / worklistPageSize));
  const safeWorklistPage = Math.min(Math.max(1, worklistPage), totalWorklistPages);
  const paginatedVisits = useMemo(() => {
    const start = (safeWorklistPage - 1) * worklistPageSize;
    return filteredVisits.slice(start, start + worklistPageSize);
  }, [filteredVisits, safeWorklistPage, worklistPageSize]);

  useEffect(() => {
    setWorklistPage(1);
  }, [assignmentScope, departmentFilter, statusFilter, nurseFilter, search, sortBy]);

  const statValue = (key: string, fallback = 0) => {
    const value = Number(dashboardSummary[key]);
    return Number.isFinite(value) ? value : fallback;
  };

  const bradenTotal = useMemo(
    () => Object.values(braden).reduce((sum, value) => sum + Number(value || 0), 0),
    [braden],
  );
  const policyBradenCutoff = Number(patientBoard?.policy?.bradenAtRiskMaxScore ?? 17);
  const bradenRisk = bradenTotal <= 12 ? "HIGH" : bradenTotal <= policyBradenCutoff ? "AT RISK" : "LOW";

  const fluidInput =
    numberValue(fluid.oralIntakeMl) +
    numberValue(fluid.ivIntakeMl) +
    numberValue(fluid.bloodProductsMl) +
    numberValue(fluid.ngFeedsMl);
  const fluidOutput =
    numberValue(fluid.urineOutputMl) +
    numberValue(fluid.drainOutputMl) +
    numberValue(fluid.vomitOutputMl) +
    numberValue(fluid.ngAspirateMl) +
    numberValue(fluid.insensibleLossMl);
  const fluidBalance = fluidInput - fluidOutput;

  const refreshAll = async () => {
    await fetchActiveVisits();
    await fetchSelectedPatientData();
  };

  useLiveRefresh(() => void refreshAll(), { intervalMs: 30000 });

  const requireVisit = () => {
    if (!selectedVisit?.id) {
      setNotice("Select a patient before recording nursing care.");
      return false;
    }
    return true;
  };

  const openPopup = (form: NursingPopupForm) => {
    if (!requireVisit()) return;
    setDialogError("");
    setActiveForm(form);
  };

  const openMarDialog = (prescription?: any, slot = "06:00") => {
    if (!requireVisit()) return;
    const rx = prescription || prescriptions[0] || null;
    setDialogError("");
    setMarTargetPrescriptionId(rx?.id || "");
    setMarTargetSlot(slot);
    setMarAdminDose(rx?.dosage || rx?.dose || "");
    setMarRoute(rx?.route || "ORAL");
    setMarStatus("GIVEN");
    setMarReason("");
    setDoseSite("");
    setPrnDetails("");
    setWitnessNurseName("");
    setIsHighAlert(false);
    setActiveForm("mar-admin");
  };

  const selectedMarPrescription = useMemo(
    () => prescriptions.find((rx) => rx.id === marTargetPrescriptionId) || prescriptions[0] || null,
    [prescriptions, marTargetPrescriptionId],
  );

  const openPolicyModal = async () => {
    setDialogError("");
    try {
      const res = await api.get("/nursing-notes/config");
      const cfg = unwrapObject(res.data);
      const vt = cfg?.vitalThresholds || {};
      setPolicyForm({
        observationIntervalMinutes: cfg?.observationIntervalMinutes ?? "240",
        bradenAtRiskMaxScore: cfg?.bradenAtRiskMaxScore ?? "17",
        fallsHighRiskMinScore: cfg?.fallsHighRiskMinScore ?? "45",
        temperatureHigh: vt.temperatureHigh ?? "38.0",
        temperatureLow: vt.temperatureLow ?? "35.0",
        pulseHigh: vt.pulseHigh ?? "120",
        pulseLow: vt.pulseLow ?? "50",
        spo2Low: vt.spo2Low ?? "92",
        respiratoryRateHigh: vt.respiratoryRateHigh ?? "24",
        respiratoryRateLow: vt.respiratoryRateLow ?? "10",
        systolicHigh: vt.systolicHigh ?? "180",
        systolicLow: vt.systolicLow ?? "90",
      });
    } catch {}
    setShowPolicyModal(true);
  };

  const savePolicyConfig = async () => {
    setSaving("policy");
    setDialogError("");
    try {
      await api.post("/nursing-notes/config", {
        observationIntervalMinutes: policyForm.observationIntervalMinutes || null,
        bradenAtRiskMaxScore: policyForm.bradenAtRiskMaxScore || null,
        fallsHighRiskMinScore: policyForm.fallsHighRiskMinScore || null,
        vitalThresholds: {
          temperatureHigh: policyForm.temperatureHigh || null,
          temperatureLow: policyForm.temperatureLow || null,
          pulseHigh: policyForm.pulseHigh || null,
          pulseLow: policyForm.pulseLow || null,
          spo2Low: policyForm.spo2Low || null,
          respiratoryRateHigh: policyForm.respiratoryRateHigh || null,
          respiratoryRateLow: policyForm.respiratoryRateLow || null,
          systolicHigh: policyForm.systolicHigh || null,
          systolicLow: policyForm.systolicLow || null,
        },
      });
      setShowPolicyModal(false);
      setNotice("Facility nursing clinical policy updated.");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Failed to update nursing policy.");
    } finally {
      setSaving("");
    }
  };

  const openReportsModal = async () => {
    setDialogError("");
    setShowReportsModal(true);
    try {
      const res = await api.get("/nursing-notes/reports");
      setReportsData(unwrapObject(res.data));
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Could not load nursing operational reports.");
    }
  };

  const submitAssignment = async () => {
    if (!requireVisit()) return;
    if (!assignNurseName.trim()) {
      setDialogError("Enter or select the assigned nurse name.");
      return;
    }
    setSaving("assign");
    setDialogError("");
    try {
      await api.post("/nursing-notes/assignments", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        assignedToNurseName: assignNurseName.trim(),
        shiftName: assignShiftName,
        departmentContext: departmentFilter !== "ALL" ? departmentFilter : "INPATIENT",
        reassign: assignReassign,
      });
      setShowAssignModal(false);
      setAssignNurseName("");
      setNotice("Patient nursing assignment updated.");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Assignment could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const releasePatientAssignment = async (assignmentId: string) => {
    setSaving("release-assign");
    try {
      await api.patch(`/nursing-notes/assignments/${assignmentId}/release`, {
        reason: "Shift completed / released by nurse station",
      });
      setNotice("Patient assignment released.");
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Could not release assignment.");
    } finally {
      setSaving("");
    }
  };

  const submitEscalation = async () => {
    if (!requireVisit()) return;
    if (!escSummary.trim()) {
      setDialogError("Enter an escalation clinical summary.");
      return;
    }
    setSaving("escalate");
    setDialogError("");
    try {
      await api.post("/nursing-notes/escalations", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        departmentContext: departmentFilter !== "ALL" ? departmentFilter : "INPATIENT",
        severity: escSeverity,
        targetRole: escTargetRole,
        summary: escSummary.trim(),
      });
      setShowEscalateModal(false);
      setEscSummary("");
      setNotice("Clinical escalation sent and logged.");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Escalation could not be logged.");
    } finally {
      setSaving("");
    }
  };

  const updateEscalationStatus = async (escalationId: string, status: "ACKNOWLEDGED" | "RESOLVED") => {
    setSaving(`esc-${escalationId}`);
    try {
      await api.patch(`/nursing-notes/escalations/${escalationId}/acknowledge`, { status });
      setNotice(`Escalation marked ${status.toLowerCase()}.`);
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Could not update escalation.");
    } finally {
      setSaving("");
    }
  };

  const queueSelectedPatient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!queuePatientId) {
      setDialogError("Select a registered patient before adding them to the Nursing queue.");
      return;
    }
    setSaving("queue-patient");
    setDialogError("");
    try {
      await api.post("/queue/token", {
        patientId: queuePatientId,
        departmentId: "NURSING",
        queueType: "NURSING",
        priority: "NORMAL",
      });
      setWorkflowPopup("");
      setQueuePatientId("");
      setNotice("Patient added to the Nursing waiting list.");
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Patient could not be queued.");
    } finally {
      setSaving("");
    }
  };

  const checkInQueuedPatient = async (row: any) => {
    const tokenNumber = String(row?.tokenNumber || row?.token || "").trim();
    if (!tokenNumber && !row?.id && !row?.tokenId) {
      setNotice("This waiting-list entry has no queue token or identifier.");
      return;
    }
    setSaving("check-in");
    try {
      const checkingOut = String(row?.status || "").toUpperCase() === "IN_SERVICE";
      await api.patch("/opd/queue/token/status", {
        tokenId: row?.tokenId || row?.id,
        tokenNumber: tokenNumber || undefined,
        patientId: row?.patientId,
        status: checkingOut ? "COMPLETED" : "IN_SERVICE",
        checkInDate: waitingCheckInDate,
        reason: checkingOut ? "Checked out from Nursing waiting list" : "Checked in from Nursing waiting list",
      });
      setWaitingRows((current) =>
        checkingOut
          ? current.filter((item) => (item.tokenNumber || item.token) !== tokenNumber && item.id !== row.id)
          : current.map((item) =>
              (item.tokenNumber || item.token) === tokenNumber || item.id === row.id
                ? { ...item, status: "IN_SERVICE" }
                : item,
            ),
      );
      setNotice(`${row.patientName || row.name || row.patientCode || "Patient"} ${checkingOut ? "checked out from" : "checked in for"} Nursing.`);
      void fetchActiveVisits();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Nursing patient check-in failed.");
    } finally {
      setSaving("");
    }
  };

  const saveAssessmentWithStatus = async (status: "DRAFT" | "SUBMITTED" | "FINALIZED") => {
    if (!requireVisit()) return;
    if (!assessment.nursingHistory.trim()) {
      setDialogError("Enter the nursing assessment clinical history & findings before saving.");
      return;
    }
    setSaving(`assessment-${status}`);
    setDialogError("");
    try {
      await api.post("/nursing-notes/assessments", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        departmentContext: assessment.departmentContext,
        status,
        nursingHistory: assessment.nursingHistory,
        mobilityStatus: assessment.mobilityStatus,
        selfCareAbility: assessment.selfCareAbility,
        nutritionalStatus: assessment.nutritionalStatus,
        skinIntegrity: assessment.skinIntegrity,
        fallRisk: assessment.fallRisk,
        psychologicalStatus: assessment.psychologicalStatus,
      });
      setNotice(`Nursing assessment saved as ${status}.`);
      setAssessment(emptyAssessment);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Nursing assessment could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const transitionAssessment = async (assessmentId: string, action: "submit" | "finalize") => {
    setSaving(`ass-${assessmentId}`);
    try {
      await api.patch(`/nursing-notes/assessments/${assessmentId}/${action}`, {});
      setNotice(`Assessment ${action === "finalize" ? "finalized (locked)" : "submitted"}.`);
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Could not transition assessment.");
    } finally {
      setSaving("");
    }
  };

  const submitAmendAssessment = async () => {
    if (!amendAssessmentTarget?.assessmentId) return;
    if (!amendAssessmentReason.trim()) {
      setDialogError("Amendment reason is required.");
      return;
    }
    setSaving("amend-assessment");
    setDialogError("");
    try {
      await api.patch(`/nursing-notes/assessments/${amendAssessmentTarget.assessmentId}/amend`, {
        reason: amendAssessmentReason.trim(),
        summary: amendAssessmentSummary.trim() || undefined,
      });
      setAmendAssessmentTarget(null);
      setAmendAssessmentReason("");
      setAmendAssessmentSummary("");
      setNotice("Finalized assessment amended with audit trail.");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Could not amend assessment.");
    } finally {
      setSaving("");
    }
  };

  const saveVitals = async () => {
    if (!requireVisit()) return;
    if (!vitals.temperature && !vitals.bloodPressure && !vitals.pulseRate && !vitals.oxygenSaturation) {
      setDialogError("Record at least temperature, blood pressure, pulse, or oxygen saturation.");
      return;
    }
    setSaving("vitals");
    setDialogError("");
    try {
      const response = await api.post("/nursing-notes/entry", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        departmentContext: departmentFilter !== "ALL" ? departmentFilter : "INPATIENT",
        note: `Vitals recorded (${vitals.consciousness}). Pain score ${vitals.painScore || "N/A"}/10.`,
        vitals: {
          temperature: vitals.temperature,
          bloodPressure: vitals.bloodPressure,
          pulseRate: vitals.pulseRate,
          respiratoryRate: vitals.respiratoryRate,
          oxygenSaturation: vitals.oxygenSaturation,
          painScore: vitals.painScore,
        },
      });
      const abnormal = Array.isArray(response.data?.abnormalFlags) ? response.data.abnormalFlags : [];
      setNotice(
        abnormal.length
          ? `Vitals saved. Escalation created: ${abnormal.join(", ")}.`
          : "Vitals saved and added to the patient record.",
      );
      setVitals(emptyVitals);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Vitals could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const submitAmendVital = async () => {
    if (!amendVitalTarget?.id) return;
    if (!amendVitalReason.trim()) {
      setDialogError("Amendment reason is required.");
      return;
    }
    setSaving("amend-vital");
    setDialogError("");
    try {
      await api.patch(`/nursing-notes/vitals/${amendVitalTarget.id}/amend`, {
        reason: amendVitalReason.trim(),
        temperature: amendVitalTemp || undefined,
        bloodPressure: amendVitalBp || undefined,
      });
      setAmendVitalTarget(null);
      setAmendVitalReason("");
      setNotice("Vital observation amended with audit log.");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Could not amend vital sign.");
    } finally {
      setSaving("");
    }
  };

  const saveCarePlan = async () => {
    if (!requireVisit()) return;
    if (!carePlan.nursingDiagnosis.trim() || !carePlan.intervention.trim()) {
      setDialogError("Enter the nursing problem and planned intervention.");
      return;
    }
    setSaving("care-plan");
    setDialogError("");
    try {
      await api.post("/nursing-notes/care-plans", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        departmentContext: departmentFilter !== "ALL" ? departmentFilter : "INPATIENT",
        nursingDiagnosis: carePlan.nursingDiagnosis,
        careGoal: carePlan.careGoal,
        intervention: carePlan.intervention,
        evaluation: carePlan.evaluation,
      });
      setNotice("Structured care plan saved.");
      setCarePlan(emptyCarePlan);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Care plan could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const updateCarePlanLifecycle = async (carePlanId: string, status: string, promptReason = false) => {
    let reason = "";
    if (promptReason) {
      reason = (await hmisPrompt(`Reason for marking care plan ${status}:`, "", { title: "Care Plan Status Reason" })) || "";
      if (!reason.trim()) return setNotice(`Reason is required when marking a care plan ${status}.`);
    }
    setSaving(`cpl-${carePlanId}`);
    try {
      await api.patch(`/nursing-notes/care-plans/${carePlanId}`, { status, reason });
      setNotice(`Care plan updated to ${status}.`);
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Could not update care plan status.");
    } finally {
      setSaving("");
    }
  };

  const submitMarAdministration = async () => {
    if (!requireVisit()) return;
    const prescription = selectedMarPrescription;
    if (!prescription?.id) {
      setDialogError("Select a prescribed medication before recording administration.");
      return;
    }
    if (marStatus !== "GIVEN" && !marReason.trim()) {
      setDialogError("A reason is required when a medication is not given (held, refused, omitted, or missed).");
      return;
    }
    if (isHighAlert && !witnessNurseName.trim()) {
      setDialogError("Dual-nurse witness name is required for high-alert medications.");
      return;
    }
    const dayStamp = new Date().toISOString().slice(0, 10);
    setSaving("mar-admin");
    setDialogError("");
    try {
      await api.post("/medication-administration", {
        visitId: selectedVisit.id,
        prescriptionId: prescription.id,
        status: marStatus,
        reason: marReason || undefined,
        allergyOverrideReason: allergyOverrideReason.trim() || undefined,
        site: doseSite || undefined,
        isHighAlert,
        witnessNurseName: isHighAlert ? witnessNurseName.trim() : undefined,
        prnIndication: prnDetails || undefined,
        prnPreScore: prnPreScore ? Number(prnPreScore) : undefined,
        idempotencyKey: `mar-${selectedVisit.id}-${prescription.id}-${marTargetSlot}-${marStatus}-${dayStamp}`,
        notes: [
          `Status: ${marStatus}`,
          `Scheduled: ${marTargetSlot}`,
          marAdminDose ? `Administered Dose: ${marAdminDose}` : "",
          marRoute ? `Route: ${marRoute}` : "",
          `Actual: ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
          doseSite ? `Site: ${doseSite}` : "",
          marReason ? `Reason: ${marReason}` : "",
          isHighAlert ? `High-Alert Witnessed by: ${witnessNurseName}` : "",
          prnDetails ? `PRN Pre-Score: ${prnPreScore}/10 | Indication: ${prnDetails}` : "",
        ]
          .filter(Boolean)
          .join(" | "),
      });
      setDoseSite("");
      setMarReason("");
      setAllergyOverrideReason("");
      setPrnDetails("");
      setWitnessNurseName("");
      setIsHighAlert(false);
      setActiveForm("");
      setNotice(`${prescription.drugName || prescription.medication || "Medication"} recorded as ${marStatus.toLowerCase()}.`);
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Medication administration could not be recorded.");
    } finally {
      setSaving("");
    }
  };

  const submitAmendMar = async () => {
    if (!amendMarTarget?.id) return;
    if (!amendMarReason.trim()) {
      setDialogError("Reason is required to amend MAR.");
      return;
    }
    setSaving("amend-mar");
    setDialogError("");
    try {
      await api.post(`/medication-administration/${amendMarTarget.id}/amend`, {
        reason: amendMarReason.trim(),
      });
      setAmendMarTarget(null);
      setAmendMarReason("");
      setNotice("MAR record amended with audit trail.");
      await refreshAll();
    } catch (err: any) {
      setDialogError(err?.response?.data?.message || "Failed to amend MAR entry.");
    } finally {
      setSaving("");
    }
  };

  const submitPrnReassessment = async () => {
    if (!selectedAdminForReassess?.id) return;
    setSaving("prn-reassess");
    setDialogError("");
    try {
      await api.post(`/medication-administration/${selectedAdminForReassess.id}/reassess`, {
        postScore: Number(reassessPostScore),
        effectivenessOutcome: reassessOutcome,
        adverseEffects: reassessAdverse || undefined,
        notes: `Post-administration reassessment score: ${reassessPostScore}/10 (${reassessOutcome})`,
      });
      setNotice("PRN effectiveness reassessment recorded.");
      setSelectedAdminForReassess(null);
      setReassessAdverse("");
      await refreshAll();
    } catch (err: any) {
      setDialogError(err?.response?.data?.message || "Failed to record PRN reassessment.");
    } finally {
      setSaving("");
    }
  };

  const submitVipScore = async () => {
    if (!requireVisit()) return;
    setSaving("vip-score");
    setDialogError("");
    try {
      await api.post("/medication-administration/vip-score", {
        visitId: selectedVisit.id,
        cannulaLocation: vipForm.cannulaLocation,
        cannulaInsertionDate: vipForm.cannulaInsertionDate,
        vipScore: Number(vipForm.vipScore),
        siteStatus: vipForm.siteStatus,
        actionTaken: vipForm.actionTaken,
        notes: vipForm.notes || undefined,
      });
      setNotice("IV Cannula Phlebitis (VIP) score assessment saved.");
      setVipForm((prev) => ({ ...prev, notes: "" }));
      setActiveForm("");
      await refreshAll();
    } catch (err: any) {
      setDialogError(err?.response?.data?.message || "Failed to record VIP score.");
    } finally {
      setSaving("");
    }
  };

  const handleAddRecMed = () => {
    if (!recMedName.trim() || !recDose.trim()) {
      setDialogError("Medication name and dose are required.");
      return;
    }
    setDialogError("");
    setRecMeds((prev) => [
      ...prev,
      {
        name: recMedName.trim(),
        dose: recDose.trim(),
        frequency: recFreq.trim() || "As directed",
        status: recStatus,
        reasonForChange: recReason.trim() || undefined,
      },
    ]);
    setRecMedName("");
    setRecDose("");
    setRecFreq("");
    setRecReason("");
  };

  const submitMedReconciliation = async () => {
    if (!requireVisit()) return;
    if (recMeds.length === 0) {
      setDialogError("Add at least one medication to the reconciliation list before saving.");
      return;
    }
    setSaving("med-rec");
    setDialogError("");
    try {
      await api.post("/medication-administration/reconciliation", {
        patientId: selectedPatientId,
        encounterId: selectedVisit.id,
        source: recSource,
        medications: recMeds,
      });
      setNotice("Medication reconciliation recorded successfully.");
      setRecMeds([]);
      setActiveForm("");
      await refreshAll();
    } catch (err: any) {
      setDialogError(err?.response?.data?.message || "Failed to record medication reconciliation.");
    } finally {
      setSaving("");
    }
  };

  const saveHandover = async () => {
    if (!requireVisit()) return;
    if (!handover.incomingNurseName.trim()) {
      setDialogError("Enter or select the incoming nurse name.");
      return;
    }
    setSaving("handover");
    setDialogError("");
    try {
      await api.post("/nursing-notes/shift-handover", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        nurseName: handover.incomingNurseName,
        shiftName: handover.shiftName,
        pendingTasks: handover.pendingTasks,
        criticalPatients: handover.concerns,
        vitalsTrends: handover.changes,
        notes: [
          `Clinical status: ${handover.clinicalStatus}`,
          `Equipment/medication issues: ${handover.equipmentIssues || "None"}`,
        ].join("\n"),
      });
      setNotice("Shift handover logged awaiting incoming nurse acknowledgement.");
      setHandover(emptyHandover);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Shift handover could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const acknowledgeHandover = async (handoverId: string) => {
    setSaving(`ack-${handoverId}`);
    try {
      await api.post(`/nursing-notes/shift-handover/${handoverId}/acknowledge`, {
        notes: "Incoming nurse verified pending tasks, medications, and escalations.",
      });
      setNotice("Shift handover acknowledged by incoming nurse.");
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Could not acknowledge handover.");
    } finally {
      setSaving("");
    }
  };

  const saveFluidBalance = async () => {
    if (!requireVisit()) return;
    setSaving("fluid");
    setDialogError("");
    try {
      await api.post("/nursing-notes/intake-output", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        oralIntakeMl: fluid.oralIntakeMl,
        ivIntakeMl: fluid.ivIntakeMl,
        bloodProductsMl: fluid.bloodProductsMl,
        ngFeedsMl: fluid.ngFeedsMl,
        urineOutputMl: fluid.urineOutputMl,
        drainOutputMl: fluid.drainOutputMl,
        vomitOutputMl: fluid.vomitOutputMl,
        ngAspirateMl: fluid.ngAspirateMl,
        insensibleLossMl: fluid.insensibleLossMl,
        notes: fluid.notes,
      });
      setNotice(`Fluid balance saved (${fluidBalance} ml).`);
      setFluid(emptyFluid);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Fluid balance could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveWoundCare = async () => {
    if (!requireVisit()) return;
    if (!wound.site.trim()) {
      setDialogError("Enter the anatomical wound site.");
      return;
    }
    setSaving("wound");
    setDialogError("");
    try {
      await api.post("/nursing-notes/wound-care", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        ...wound,
      });
      setNotice(wound.infectionConcern ? "Wound care logged and infection escalation raised." : "Wound care assessment saved.");
      setWound(emptyWound);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Wound care could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveBraden = async () => {
    if (!requireVisit()) return;
    setSaving("braden");
    setDialogError("");
    try {
      await api.post("/nursing-notes/pressure-injury", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        ...braden,
        totalScore: bradenTotal,
        riskLevel: bradenRisk,
      });
      setNotice(
        bradenTotal <= policyBradenCutoff
          ? "Braden assessment saved. Prevention bundle task activated."
          : "Braden assessment saved.",
      );
      setBraden(emptyBraden);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Braden assessment could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveFallsRisk = async () => {
    if (!requireVisit()) return;
    setSaving("falls");
    setDialogError("");
    try {
      await api.post("/nursing-notes/falls-risk", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        scale: falls.scale,
        score: Number(falls.score || 0),
        postFallReview: falls.postFallReview,
        notes: falls.notes,
      });
      setNotice("Falls risk assessment recorded.");
      setFalls(emptyFalls);
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Falls risk could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveTask = async () => {
    if (!requireVisit()) return;
    if (!task.title.trim() || !task.details.trim()) {
      setDialogError("Enter a task title and task details.");
      return;
    }
    setSaving("task");
    setDialogError("");
    try {
      await api.post("/nursing-notes/task", {
        patientId: selectedPatientId,
        visitId: selectedVisit.id,
        title: task.title,
        details: task.details,
        priority: task.priority,
        dueAt: task.dueAt ? new Date(task.dueAt).toISOString() : undefined,
      });
      setTask(emptyTask);
      setActiveForm("");
      setNotice("Nursing task created and added to the worklist.");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Nursing task could not be created.");
    } finally {
      setSaving("");
    }
  };

  const transitionTask = async (taskId: string, status: string, promptReason = false) => {
    let reason = "";
    if (promptReason) {
      reason = (await hmisPrompt(`Reason for marking task ${status}:`, "", { title: "Nursing Task Reason" })) || "";
      if (!reason.trim()) return setNotice(`Reason is required to mark task ${status}.`);
    }
    setSaving(`task-${taskId}`);
    try {
      await api.patch(`/nursing-notes/task/${taskId}`, { status, reason });
      setNotice(`Nursing task marked ${status.toLowerCase()}.`);
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Task update failed.");
    } finally {
      setSaving("");
    }
  };

  const saveIncident = async () => {
    if (!requireVisit()) return;
    if (!incident.description.trim()) {
      setDialogError("Describe the safety incident before saving.");
      return;
    }
    setSaving("incident");
    setDialogError("");
    try {
      await api.post("/nursing-notes/incident", {
        patientId: selectedPatientId,
        visitId: selectedVisit.id,
        category: incident.category,
        severity: incident.severity,
        description: incident.description,
        actionTaken: incident.actionTaken,
      });
      setIncident(emptyIncident);
      setActiveForm("");
      setNotice("Safety incident recorded and routed for review.");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Safety incident could not be recorded.");
    } finally {
      setSaving("");
    }
  };

  const saveDischargePrep = async () => {
    if (!requireVisit()) return;
    setSaving("discharge");
    setDialogError("");
    try {
      const res = await api.post("/nursing-notes/discharge-prep", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        ...dischargeChecklist,
      });
      const prep = unwrapObject(res.data)?.dischargePrep;
      setNotice(
        prep?.dischargeReady
          ? "Patient cleared on Nursing Discharge Readiness checklist."
          : `Discharge prep saved. Pending blockers: ${(prep?.blockers || []).join("; ")}`,
      );
      setActiveForm("");
      await refreshAll();
    } catch (error: any) {
      setDialogError(error?.response?.data?.message || "Discharge preparation could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const patientOptions = activeVisits
    .map((visit) => ({
      id: visit?.patientId || visit?.patient?.id,
      label: `${patientName(visit)} · ${patientMrn(visit)}`,
    }))
    .filter((patient) => patient.id);

  const doseStatus = (prescription: any, slot: string) => {
    const given = administered.find(
      (row) => row.prescriptionId === prescription.id && String(row.notes || "").includes(slot),
    );
    if (given) return "given";
    const [hour, minute] = slot.split(":").map(Number);
    const due = new Date();
    due.setHours(hour, minute || 0, 0, 0);
    return Date.now() > due.getTime() ? "missed" : "due";
  };

  const selectedAllergies = patientBoard?.activeAllergies || [];
  const selectedIsolations = patientBoard?.activeIsolations || [];
  const selectedAssignment = patientBoard?.activeAssignment || null;
  const overdueMatch = (dashboardData?.overdueObservations || []).find(
    (o: any) => o.patientId === selectedPatientId,
  );

  const sectionMeta = SECTION_META[activeTab];

  const renderSectionPrimaryActions = () => {
    switch (activeTab) {
      case "assessment":
        return (
          <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("assessment")}>
            <Plus size={15} /> Record Assessment
          </button>
        );
      case "vitals":
        return (
          <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("vitals")}>
            <Plus size={15} /> Record Vitals
          </button>
        );
      case "care-plan":
        return (
          <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("care-plan")}>
            <Plus size={15} /> New Care Plan
          </button>
        );
      case "mar":
        return (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="ml-btn ml-btn-primary" onClick={() => openMarDialog()}>
              <Pill size={15} /> Record Administration
            </button>
            <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openPopup("vip-score")}>
              <Activity size={15} /> Record VIP Score
            </button>
          </div>
        );
      case "reconciliation":
        return (
          <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("reconciliation")}>
            <Plus size={15} /> Start Reconciliation
          </button>
        );
      case "handover":
        return (
          <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("handover")}>
            <Plus size={15} /> Log Shift Handover
          </button>
        );
      case "fluid":
        return (
          <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("fluid")}>
            <Plus size={15} /> Record Fluid Balance
          </button>
        );
      case "braden":
        return (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("wound")}>
              <Plus size={15} /> Log Wound Care
            </button>
            <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openPopup("braden")}>
              <ShieldAlert size={15} /> Braden Score
            </button>
            <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openPopup("falls")}>
              <AlertTriangle size={15} /> Falls Risk
            </button>
          </div>
        );
      case "safety":
        return (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="ml-btn ml-btn-primary" onClick={() => openPopup("task")}>
              <Plus size={15} /> Create Task
            </button>
            <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openPopup("discharge")}>
              <FileCheck2 size={15} /> Discharge Prep
            </button>
            <button type="button" className="ml-btn ml-btn-danger" onClick={() => openPopup("incident")}>
              <AlertTriangle size={15} /> Report Incident
            </button>
          </div>
        );
    }
  };

  return (
    <div className="nursing-view nursing-qa-view">
      <header className="pv-header nursing-hero">
        <div className="nursing-header-identity">
          <div className="nursing-header-icon" aria-hidden="true">
            <HeartPulse size={22} />
          </div>
          <div className="nursing-header-copy">
            <span className="nursing-header-kicker">CLINICAL OPERATIONS</span>
            <h1 className="pv-title">Nursing Station</h1>
            <p className="pv-subtitle">
              Coordinate bedside care, observations, medication administration, handovers, and patient safety from one workspace.
            </p>
          </div>
        </div>
        <div className="nursing-header-actions">
          <div className="nursing-header-primary-actions">
            <button
              type="button"
              className="ml-btn ml-btn-primary"
              onClick={() => {
                setDialogError("");
                setShowAssignModal(true);
              }}
            >
              <UserPlus size={15} /> Assign Nurse
            </button>
            <button
              type="button"
              className="ml-btn ml-btn-warning"
              onClick={() => {
                setDialogError("");
                setShowEscalateModal(true);
              }}
            >
              <AlertTriangle size={15} /> Escalate Concern
            </button>
          </div>
          <div className="nursing-header-secondary-actions">
            <button type="button" className="ml-btn ml-btn-secondary" onClick={refreshAll} disabled={loading}>
              <RefreshCw size={15} /> {loading ? "Refreshing..." : "Refresh"}
            </button>
            <ActionOverflowMenu
              label="Workspace Tools"
              items={[
                {
                  id: "orders-worklist",
                  label: "Orders Worklist",
                  icon: <Layers size={15} />,
                  onClick: () =>
                    window.dispatchEvent(
                      new CustomEvent("hmis:open-module-orders", {
                        detail: { destinationModule: "NURSING" },
                      }),
                    ),
                },
                {
                  id: "nursing-policy",
                  label: "Policy & Thresholds",
                  icon: <Settings size={15} />,
                  onClick: () => void openPolicyModal(),
                },
                {
                  id: "nursing-reports",
                  label: "Operational Reports",
                  icon: <BarChart3 size={15} />,
                  onClick: () => void openReportsModal(),
                },
              ]}
            />
          </div>
        </div>
      </header>

      {notice ? (
        <div
          className={`module-notice-toast is-${
            notice.toLowerCase().includes("could not") ||
            notice.toLowerCase().includes("enter") ||
            notice.toLowerCase().includes("failed") ||
            notice.toLowerCase().includes("block")
              ? "warning"
              : "success"
          }`}
        >
          <div>
            <strong>Nursing</strong>
            <span>{notice}</span>
          </div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      ) : null}

      {/* Scope & Department Filter Strip */}
      <div className="ml-section-banner">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "0.8rem", color: "var(--ml-text-secondary)" }}>Worklist Scope:</strong>
          {(
            [
              ["ALL", "All Facility Patients"],
              ["MY_ASSIGNED", "My Assigned Patients"],
              ["UNASSIGNED", "Unassigned Queue"],
            ] as const
          ).map(([scopeKey, label]) => (
            <button
              key={scopeKey}
              type="button"
              className={`ml-btn ml-btn-sm ${assignmentScope === scopeKey ? "ml-btn-primary" : "ml-btn-secondary"}`}
              onClick={() => setAssignmentScope(scopeKey)}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label htmlFor="nursing-care-setting" style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ml-text-muted)" }}>
            Care Setting:
          </label>
          <select
            id="nursing-care-setting"
            className="pv-select"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            {DEPARTMENT_CONTEXTS.map((ctx) => (
              <option key={ctx.value} value={ctx.value}>
                {ctx.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Standardized Premium Metric Cards */}
      {(dashboardErrorMsg || visitsError) && !loading ? (
        <WorkspaceErrorBanner
          title={dashboardDenied ? "Nursing dashboard restricted" : "Some Nursing metrics could not be loaded"}
          message={dashboardErrorMsg || visitsError}
          denied={dashboardDenied}
          onRetry={() => void refreshAll()}
          retrying={loading}
        />
      ) : null}

      <div className="ml-stat-grid">
        <WorkspaceStatCard
          label="Active Patients"
          value={
            !dashboardError && !dashboardDenied && dashboardSummary.activeVisitsCount !== undefined
              ? Math.max(statValue("activeVisitsCount", 0), statValue("assignedPatients", 0), activeVisits.length)
              : activeVisits.length
          }
          description={
            !dashboardError && !dashboardDenied && dashboardSummary.activeAdmissions !== undefined
              ? `${statValue("activeAdmissions")} inpatient(s)`
              : undefined
          }
          icon={<ClipboardList size={15} />}
          tone="brand"
          loading={loading}
          error={Boolean(visitsError && activeVisits.length === 0 && dashboardError)}
          denied={Boolean(dashboardDenied && activeVisits.length === 0)}
          active={assignmentScope === "ALL"}
          onClick={() => setAssignmentScope("ALL")}
        />
        <WorkspaceStatCard
          label="Assigned / Unassigned"
          value={`${statValue("activeAssignmentsCount")} / ${statValue("unassignedAdmissionsCount")}`}
          icon={<UserPlus size={15} />}
          tone="info"
          loading={loading}
          error={dashboardError}
          denied={dashboardDenied}
          active={assignmentScope === "UNASSIGNED"}
          onClick={() => setAssignmentScope("UNASSIGNED")}
        />
        <WorkspaceStatCard
          label="Pending Medication"
          value={statValue("pendingMedicationCount", prescriptions.length)}
          icon={<Pill size={15} />}
          tone="warning"
          loading={loading}
          error={dashboardError}
          denied={dashboardDenied}
          active={activeTab === "mar"}
          onClick={() => setActiveTab("mar")}
        />
        <WorkspaceStatCard
          label="Overdue Observations"
          value={statValue("overdueObservationsCount")}
          icon={<AlertTriangle size={15} />}
          tone={statValue("overdueObservationsCount") > 0 ? "danger" : "neutral"}
          loading={loading}
          error={dashboardError}
          denied={dashboardDenied}
          onClick={() => setActiveTab("vitals")}
        />
        <WorkspaceStatCard
          label="Open Escalations"
          value={statValue("openEscalationCount")}
          icon={<ShieldAlert size={15} />}
          tone={statValue("openEscalationCount") > 0 ? "danger" : "neutral"}
          loading={loading}
          error={dashboardError}
          denied={dashboardDenied}
          onClick={() => setActiveTab("safety")}
        />
        <WorkspaceStatCard
          label="Handovers Pending Ack"
          value={statValue("pendingHandoverAckCount")}
          icon={<Handshake size={15} />}
          tone={statValue("pendingHandoverAckCount") > 0 ? "warning" : "neutral"}
          loading={loading}
          error={dashboardError}
          denied={dashboardDenied}
          onClick={() => setActiveTab("handover")}
        />
        <WorkspaceStatCard
          label="Tasks Overdue"
          value={statValue("overdueTaskCount")}
          icon={<ListChecks size={15} />}
          tone={statValue("overdueTaskCount") > 0 ? "warning" : "neutral"}
          loading={loading}
          error={dashboardError}
          denied={dashboardDenied}
          onClick={() => setActiveTab("safety")}
        />
        <WorkspaceStatCard
          label="Active Isolations"
          value={statValue("activeIsolationCount")}
          icon={<CheckCircle2 size={15} />}
          tone={statValue("activeIsolationCount") > 0 ? "warning" : "neutral"}
          loading={loading}
          error={dashboardError}
          denied={dashboardDenied}
        />
      </div>

      {/* Nursing worklist; the selected patient care board opens as a focused dialog. */}
      <div className="nursing-layout nursing-qa-layout">
        <section className="nursing-worklist">
          <div className="nursing-filter-panel">
          <div className="nursing-filter-panel-head">
            <div>
              <strong>Patient care worklist</strong>
              <span>Search and filter active nursing encounters.</span>
            </div>
            <span className="nursing-filter-count">{filteredVisits.length} {filteredVisits.length === 1 ? "record" : "records"}</span>
          </div>
          <div className="nursing-worklist-toolbar">
            <div className="pv-search-wrap" style={{ flex: "1 1 220px" }}>
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="pv-search"
                placeholder="Search patient, MRN, visit #, ward, RN..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select
              aria-label="Filter by visit status"
              className="pv-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ACTIVE">Active Visits</option>
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="TRIAGE">Triage</option>
              <option value="WAITING">Waiting</option>
              <option value="IN_CONSULTATION">In Consultation</option>
              <option value="ADMITTED">Admitted</option>
            </select>
            <select
              aria-label="Filter by assigned nurse"
              className="pv-select"
              value={nurseFilter}
              onChange={(e) => setNurseFilter(e.target.value)}
            >
              <option value="ALL">All Nurses</option>
              <option value="UNASSIGNED">Unassigned Only</option>
              {nurseNameOptions.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <select
              aria-label="Sort patient worklist"
              className="pv-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
            >
              <option value="PRIORITY">Sort: Clinical Priority</option>
              <option value="RECENT">Sort: Latest Update</option>
              <option value="NAME">Sort: Patient A–Z</option>
              <option value="NURSE">Sort: Assigned RN</option>
            </select>
          </div>
          </div>

          <div className="nursing-table-card">
          <div className="pv-table-wrap">
            <table className="pv-table" aria-label="Nursing patient worklist">
              <thead>
                <tr>
                  <th>Patient &amp; MRN</th>
                  <th>Setting / Ward</th>
                  <th>Assigned RN</th>
                  <th>Priority &amp; Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="pv-empty">
                      Loading nursing worklist...
                    </td>
                  </tr>
                ) : paginatedVisits.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="pv-empty">
                      {visitsError
                        ? "Patient worklist failed to load. Retry above."
                        : "No matching patients found in the selected scope and filters."}
                    </td>
                  </tr>
                ) : (
                  paginatedVisits.map((visit) => {
                    const pid = visit?.patientId || visit?.patient?.id;
                    const assigned = pid ? assignmentMap.get(pid) : null;
                    const wardInfo = pid ? wardBedByPatient.get(pid) : undefined;
                    const overdue = pid ? overdueByPatient.has(pid) : false;
                    const escCount = pid ? openEscCountByPatient.get(pid) || 0 : 0;
                    const medCount = pid ? pendingMedCountByPatient.get(pid) || 0 : 0;
                    const taskCount = pid ? openTaskCountByPatient.get(pid) || 0 : 0;
                    return (
                      <tr
                        key={visit.id}
                        className={selectedVisit?.id === visit.id ? "nursing-selected-row" : ""}
                        onClick={() => setSelectedVisit(visit)}
                      >
                        <td className="pv-name">
                          <div>{patientName(visit)}</div>
                          <div style={{ fontSize: "0.72rem", color: "var(--ml-text-muted)", fontWeight: 500 }}>
                            {patientMrn(visit)} · Visit {String(visit.id || "").slice(0, 8)}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{visit.visitType || "OPD"}</div>
                          {wardInfo?.ward || wardInfo?.bed ? (
                            <div style={{ fontSize: "0.72rem", color: "var(--ml-text-muted)" }}>
                              {[wardInfo.ward, wardInfo.bed].filter(Boolean).join(" · ")}
                            </div>
                          ) : null}
                        </td>
                        <td>
                          <StatusBadge
                            label={assigned?.assignedToNurseName || "Unassigned"}
                            tone={assigned ? "success" : "warning"}
                          />
                        </td>
                        <td>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", alignItems: "center" }}>
                            <StatusBadge label={String(visit.status || "OPEN")} tone="info" />
                            {escCount > 0 ? <StatusBadge label={`${escCount} Esc`} tone="danger" /> : null}
                            {overdue ? <StatusBadge label="Obs Due" tone="danger" /> : null}
                            {medCount + taskCount > 0 ? (
                              <span style={{ fontSize: "0.7rem", color: "var(--ml-text-muted)", fontWeight: 600 }}>
                                {medCount > 0 ? `${medCount} Rx` : ""} {taskCount > 0 ? `${taskCount} Task` : ""}
                              </span>
                            ) : null}
                          </div>
                          <div style={{ fontSize: "0.7rem", color: "var(--ml-text-subtle)", marginTop: "2px" }}>
                            {formatDateTime(visit.updatedAt || visit.visitDate || visit.createdAt)}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <WorkspacePagination
            totalItems={filteredVisits.length}
            page={safeWorklistPage}
            pageSize={worklistPageSize}
            onPageChange={setWorklistPage}
            onPageSizeChange={(next) => {
              setWorklistPageSize(next);
              setWorklistPage(1);
            }}
            pageSizeOptions={[10, 15, 25, 50]}
          />
          </div>
        </section>

        {selectedVisit ? (
        <div
          className="nursing-care-modal-backdrop"
          role="presentation"
          onMouseDown={() => setSelectedVisit(null)}
        >
        <section
          className="nursing-care-panel nursing-care-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nursing-care-modal-title"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="nursing-care-header">
            <div className="nursing-care-header-meta">
              <span>Selected Patient · Nursing Care Board</span>
              <strong id="nursing-care-modal-title">{`${patientName(selectedVisit)} | ${patientMrn(selectedVisit)}`}</strong>
            </div>
            <div className="nursing-care-header-actions">
              {selectedAssignment ? (
                <StatusBadge
                  label={`RN: ${selectedAssignment.assignedToNurseName} (${selectedAssignment.shiftName})`}
                  tone="success"
                />
              ) : null}
              {selectedAssignment ? (
                <button
                  type="button"
                  className="ml-btn ml-btn-sm ml-btn-danger"
                  onClick={() => void releasePatientAssignment(selectedAssignment.assignmentId)}
                  disabled={saving === "release-assign"}
                >
                  Release RN
                </button>
              ) : null}
              <StatusBadge label={selectedVisit?.visitType || "Nursing"} tone="info" />
              <button
                type="button"
                className="nursing-care-close"
                onClick={() => setSelectedVisit(null)}
                aria-label="Close patient care board"
                title="Close patient care board"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div className="nursing-care-modal-body">
          {selectedVisit ? (
            <div className="nursing-patient-context-bar">
              <div>
                <span>Visit / Status</span>
                <strong>{String(selectedVisit.id || "").slice(0, 12)} · {selectedVisit.status || "OPEN"}</strong>
              </div>
              <div>
                <span>Demographics</span>
                <strong>
                  {selectedVisit.patient?.gender || "—"} · DOB{" "}
                  {selectedVisit.patient?.dateOfBirth ? new Date(selectedVisit.patient.dateOfBirth).toLocaleDateString() : "—"}
                </strong>
              </div>
              <div>
                <span>Ward / Care Context</span>
                <strong>
                  {(() => {
                    const wb = selectedPatientId ? wardBedByPatient.get(selectedPatientId) : undefined;
                    return wb?.ward || wb?.bed
                      ? [wb.ward, wb.bed].filter(Boolean).join(" · ")
                      : selectedVisit.visitType || "General";
                  })()}
                </strong>
              </div>
              <div>
                <span>Clinical Activity</span>
                <strong>
                  Notes {patientBoard?.visits?.[0]?.nursingNotes?.length || 0} · Rx {prescriptions.length} · Tasks{" "}
                  {patientBoard?.tasks?.filter((t: any) => !["COMPLETED", "CANCELLED"].includes(String(t.status || "").toUpperCase())).length || 0} · Net{" "}
                  {patientBoard?.ioBalanceSummary?.netBalanceMl ?? 0} mL
                </strong>
              </div>
            </div>
          ) : null}

          {/* Clinical Safety Alert Strip */}
          {(selectedAllergies.length > 0 || selectedVisit?.patient?.allergies || selectedIsolations.length > 0 || overdueMatch) ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
              {(selectedAllergies.length > 0 || selectedVisit?.patient?.allergies) ? (
                <StatusBadge
                  tone="danger"
                  label={`ALLERGY ALERT: ${
                    selectedAllergies.length > 0
                      ? selectedAllergies.map((a: any) => `${a.allergenName} (${a.severity})`).join(", ")
                      : selectedVisit?.patient?.allergies
                  }`}
                />
              ) : null}
              {selectedIsolations.map((iso: any) => (
                <StatusBadge
                  key={iso.id}
                  tone="warning"
                  label={`IPC ISOLATION (${iso.precautionType}): ${iso.organism || iso.reason}`}
                />
              ))}
              {overdueMatch ? (
                <StatusBadge
                  tone="danger"
                  label={`OVERDUE OBS: ${overdueMatch.minutesSinceLastVital} min since last vitals (Policy: ${overdueMatch.policyIntervalMinutes} min)`}
                />
              ) : null}
            </div>
          ) : null}

          {/* Only render compact tabs when NOT hosted inside ModuleWorkspaceFrame (to prevent sidebar duplication) */}
          {!inWorkspace ? (
            <div className="nursing-tabs">
              {VALID_TABS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={activeTab === key ? "active" : ""}
                  onClick={() => setActiveTab(key)}
                >
                  {SECTION_META[key].title.split(" ")[0]}
                </button>
              ))}
            </div>
          ) : null}

          {/* Section Title + Single Contextual Action Bar */}
          <div className="ml-section-banner">
            <div>
              <h2>{sectionMeta.title}</h2>
              <p>{sectionMeta.subtitle}</p>
            </div>
            {renderSectionPrimaryActions()}
          </div>

          <div className="nursing-workspace">
            {boardError ? (
              <WorkspaceErrorBanner
                title="Patient clinical care board issue"
                message={boardError}
                onRetry={() => void fetchSelectedPatientData()}
                retrying={boardLoading}
              />
            ) : null}

            {boardLoading ? (
              <div className="ml-card">
                <div className="ml-card-body">Loading selected patient care data...</div>
              </div>
            ) : !selectedVisit ? (
              <div className="ml-card">
                <div className="ml-card-body" style={{ textAlign: "center", padding: "32px 20px" }}>
                  <ClipboardList size={28} style={{ margin: "0 auto 10px", color: "var(--ml-text-muted)" }} aria-hidden="true" />
                  <h3 style={{ margin: "0 0 6px", fontSize: "0.95rem", fontWeight: 800 }}>No patient selected</h3>
                  <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ml-text-muted)" }}>
                    Select a patient row from the Nursing worklist on the left to inspect assessments, vital signs, care plans, MAR schedules, handovers, and tasks.
                  </p>
                </div>
              </div>
            ) : null}

            {/* SECTION 1: STRUCTURED ASSESSMENTS */}
            {selectedVisit && activeTab === "assessment" ? (
              <div className="nursing-clinical-card">
                <h4 style={{ marginBottom: "10px", fontSize: "0.875rem", fontWeight: 800 }}>
                  Recorded Assessments ({patientBoard?.assessments?.length || 0})
                </h4>
                {(patientBoard?.assessments || []).length === 0 ? (
                  <p className="nursing-workflow-note">
                    No structured nursing assessments recorded for this patient yet. Use <strong>Record Assessment</strong> to add one.
                  </p>
                ) : (
                  (patientBoard?.assessments || []).slice(0, 12).map((item: any) => (
                    <div key={item.assessmentId} className="nursing-record-row">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <strong style={{ fontSize: "0.825rem" }}>
                          {item.templateLabel} ({item.departmentContext}) — <StatusBadge label={item.status} tone={item.status === "FINALIZED" ? "success" : "info"} />
                        </strong>
                        <div style={{ display: "flex", gap: "6px" }}>
                          {item.status === "DRAFT" ? (
                            <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void transitionAssessment(item.assessmentId, "submit")}>
                              Submit
                            </button>
                          ) : null}
                          {item.status === "SUBMITTED" || item.status === "DRAFT" ? (
                            <button type="button" className="ml-btn ml-btn-sm ml-btn-primary" onClick={() => void transitionAssessment(item.assessmentId, "finalize")}>
                              Finalize
                            </button>
                          ) : null}
                          {item.status === "FINALIZED" || item.status === "AMENDED" ? (
                            <button
                              type="button"
                              className="ml-btn ml-btn-sm ml-btn-secondary"
                              onClick={() => {
                                setDialogError("");
                                setAmendAssessmentTarget(item);
                                setAmendAssessmentSummary(item.nursingHistory || item.summary || "");
                              }}
                            >
                              Amend (Audited)
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <p style={{ margin: "6px 0 4px", fontSize: "0.8125rem", color: "var(--ml-text-secondary)" }}>
                        {item.nursingHistory || item.summary}
                      </p>
                      <small style={{ color: "var(--ml-text-muted)", fontSize: "0.73rem" }}>
                        By {item.authorName} · {formatDateTime(item.recordedAt)}
                        {item.amendmentHistory?.length ? ` · ${item.amendmentHistory.length} amendment(s)` : ""}
                      </small>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            {/* SECTION 2: VITAL SIGNS & OBSERVATIONS */}
            {selectedVisit && activeTab === "vitals" ? (
              <div className="nursing-clinical-card">
                <h4 style={{ marginBottom: "10px", fontSize: "0.875rem", fontWeight: 800 }}>
                  Recent Vital Observations ({patientBoard?.visits?.[0]?.vitals?.length || 0})
                </h4>
                {(patientBoard?.visits?.[0]?.vitals || []).length === 0 ? (
                  <p className="nursing-workflow-note">No vital signs recorded for this encounter yet.</p>
                ) : (
                  (patientBoard?.visits?.[0]?.vitals || []).slice(0, 10).map((v: any) => (
                    <div key={v.id} className="nursing-record-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                      <div>
                        <strong>BP {v.bloodPressure || "-"}</strong> · Temp {v.temperatureC ?? v.temperature ?? "-"}°C · HR{" "}
                        {v.pulseBpm ?? v.pulseRate ?? "-"} · SpO2 {v.spo2Percent ?? v.oxygenSaturation ?? "-"}%
                        <div style={{ fontSize: "0.73rem", color: "var(--ml-text-muted)", marginTop: "2px" }}>
                          {formatDateTime(v.recordedAt)} · By {v.recordedBy || "Clinician"}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="ml-btn ml-btn-sm ml-btn-secondary"
                        onClick={() => {
                          setDialogError("");
                          setAmendVitalTarget(v);
                          setAmendVitalTemp(String(v.temperatureC ?? v.temperature ?? ""));
                          setAmendVitalBp(String(v.bloodPressure || ""));
                        }}
                      >
                        Amend
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            {/* SECTION 3: CARE PLANS */}
            {selectedVisit && activeTab === "care-plan" ? (
              <div className="nursing-clinical-card">
                <h4 style={{ marginBottom: "10px", fontSize: "0.875rem", fontWeight: 800 }}>
                  Patient Care Plans ({patientBoard?.carePlans?.length || 0})
                </h4>
                {(patientBoard?.carePlans || []).length === 0 ? (
                  <p className="nursing-workflow-note">No care plans recorded for this patient yet.</p>
                ) : (
                  (patientBoard?.carePlans || []).slice(0, 10).map((cp: any, idx: number) => {
                    const cpId = cp.carePlanId || idx;
                    const st = String(cp.status || "PLANNED").toUpperCase();
                    return (
                      <div key={cpId} className="nursing-record-row">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "0.825rem" }}>
                            {cp.nursingDiagnosis}{" "}
                            <StatusBadge label={st} tone={st === "COMPLETED" ? "success" : st === "CANCELLED" ? "danger" : "info"} />
                          </strong>
                          {cp.carePlanId && !["COMPLETED", "CANCELLED"].includes(st) ? (
                            <div style={{ display: "flex", gap: "6px" }}>
                              {st === "PLANNED" || st === "ASSIGNED" || st === "DEFERRED" ? (
                                <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "STARTED")}>
                                  Start
                                </button>
                              ) : null}
                              <button type="button" className="ml-btn ml-btn-sm ml-btn-primary" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "COMPLETED")}>
                                Complete
                              </button>
                              <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "DEFERRED", true)}>
                                Defer
                              </button>
                              <button type="button" className="ml-btn ml-btn-sm ml-btn-danger" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "CANCELLED", true)}>
                                Cancel
                              </button>
                            </div>
                          ) : null}
                        </div>
                        <p style={{ margin: "6px 0 0", fontSize: "0.8125rem", color: "var(--ml-text-secondary)" }}>
                          {cp.intervention}
                        </p>
                        {cp.outcomeReason ? (
                          <small style={{ color: "var(--ml-warning)", display: "block", marginTop: "4px" }}>
                            Reason: {cp.outcomeReason}
                          </small>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            ) : null}

            {/* SECTION 4: MAR (Clean Schedule Matrix & History — Administration Opens in Popup Dialog!) */}
            {selectedVisit && activeTab === "mar" ? (
              <div className="nursing-clinical-card">
                <h4 style={{ marginBottom: "10px", fontSize: "0.875rem", fontWeight: 800 }}>
                  Prescribed Medication Schedule ({prescriptions.length})
                </h4>
                <div className="nursing-mar-grid">
                  <div className="nursing-mar-grid-head">Medication</div>
                  {doseSlots.map((slot) => (
                    <div key={slot.key} className="nursing-mar-grid-head">
                      {slot.label}
                    </div>
                  ))}
                  {prescriptions.length === 0 ? (
                    <div className="nursing-empty-card nursing-mar-empty">
                      <AlertTriangle className="nursing-empty-icon" />
                      <p>No prescribed medicines found for this visit.</p>
                    </div>
                  ) : (
                    prescriptions.flatMap((prescription) => [
                      <div key={`${prescription.id}-name`} className="nursing-mar-drug-cell">
                        <strong>{prescription.drugName || prescription.medication || "Medication"}</strong>
                        <span>
                          {prescription.dosage || prescription.dose || ""} {prescription.frequency || ""} · {prescription.status}
                        </span>
                      </div>,
                      ...doseSlots.map((slot) => {
                        const status = doseStatus(prescription, slot.key);
                        return (
                          <button
                            key={`${prescription.id}-${slot.key}`}
                            type="button"
                            className={`nursing-mar-dose-cell is-${status}`}
                            onClick={() => openMarDialog(prescription, slot.key)}
                            title={`Record MAR for ${prescription.drugName || prescription.medication} at ${slot.label}`}
                          >
                            {status === "given" ? "Recorded" : status === "missed" ? "Missed" : "Record Dose"}
                          </button>
                        );
                      }),
                    ])
                  )}
                </div>

                {/* MAR Administration History + PRN Reassessment + Amend */}
                <h4 style={{ marginTop: "20px", marginBottom: "10px", fontSize: "0.875rem", fontWeight: 800 }}>
                  Recorded Administrations & PRN Reassessment ({administered.length})
                </h4>
                {administered.length === 0 ? (
                  <p className="nursing-workflow-note">No medication administrations recorded for this visit yet.</p>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "10px" }}>
                    {administered.slice(0, 12).map((adm) => (
                      <div key={adm.id} className="nursing-record-row">
                        <strong style={{ fontSize: "0.825rem" }}>
                          {adm.prescription?.medication || adm.prescription?.drugName || "Medication"}
                        </strong>
                        <div style={{ fontSize: "0.73rem", color: "var(--ml-text-muted)", marginTop: "2px" }}>
                          {formatDateTime(adm.administeredAt)}
                        </div>
                        <div style={{ fontSize: "0.78rem", color: "var(--ml-text-secondary)", margin: "6px 0" }}>
                          {adm.notes}
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="ml-btn ml-btn-sm ml-btn-primary"
                            onClick={() => {
                              setDialogError("");
                              setSelectedAdminForReassess(adm);
                            }}
                          >
                            PRN Reassess
                          </button>
                          <button
                            type="button"
                            className="ml-btn ml-btn-sm ml-btn-secondary"
                            onClick={() => {
                              setDialogError("");
                              setAmendMarTarget(adm);
                            }}
                          >
                            Amend
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: "18px" }}>
                  <NursingRecentList
                    title="IV Cannula & VIP Score Assessments"
                    rows={vipScores}
                    primaryKey="cannulaLocation"
                    secondaryKey="actionTaken"
                  />
                </div>
              </div>
            ) : null}

            {/* SECTION 5: MED RECONCILIATION */}
            {selectedVisit && activeTab === "reconciliation" ? (
              <div className="nursing-clinical-card">
                <NursingRecentList
                  title={`Reconciliation History (${reconciliationList.length})`}
                  rows={reconciliationList}
                  primaryKey="source"
                  secondaryKey="reconciledAt"
                />
              </div>
            ) : null}

            {/* SECTION 6: SHIFT HANDOVER */}
            {selectedVisit && activeTab === "handover" ? (
              <div className="nursing-clinical-card">
                <h4 style={{ marginBottom: "10px", fontSize: "0.875rem", fontWeight: 800 }}>
                  Shift Handovers & Incoming Nurse Acknowledgements ({patientBoard?.handovers?.length || 0})
                </h4>
                {(patientBoard?.handovers || []).length === 0 ? (
                  <p className="nursing-workflow-note">No shift handovers logged for this patient yet.</p>
                ) : (
                  (patientBoard?.handovers || []).slice(0, 10).map((h: any, idx: number) => (
                    <div key={h.handoverId || idx} className="nursing-record-row">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <strong style={{ fontSize: "0.825rem" }}>
                          From {h.fromNurseName || "Nurse"} → {h.toNurseName}{" "}
                          <StatusBadge
                            label={h.acknowledged ? "ACKNOWLEDGED" : "AWAITING ACK"}
                            tone={h.acknowledged ? "success" : "warning"}
                          />
                        </strong>
                        {!h.acknowledged && h.handoverId ? (
                          <button
                            type="button"
                            className="ml-btn ml-btn-sm ml-btn-primary"
                            onClick={() => void acknowledgeHandover(h.handoverId)}
                          >
                            Acknowledge Handover
                          </button>
                        ) : null}
                      </div>
                      <p style={{ margin: "6px 0 4px", fontSize: "0.8125rem", color: "var(--ml-text-secondary)" }}>
                        Pending Summary: {h.pendingTasks || "None listed"}
                      </p>
                      <small style={{ color: "var(--ml-text-muted)", fontSize: "0.73rem" }}>
                        Handed over {formatDateTime(h.handedOverAt)}
                        {h.acknowledgedAt ? ` · Acknowledged by ${h.acknowledgedByName} at ${formatDateTime(h.acknowledgedAt)}` : ""}
                      </small>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            {/* SECTION 7: FLUID BALANCE */}
            {selectedVisit && activeTab === "fluid" ? (
              <div className="nursing-clinical-card">
                <div className="nursing-balance-strip">
                  <span>
                    Cumulative Net{" "}
                    <strong>{patientBoard?.ioBalanceSummary?.netBalanceMl ?? 0} ml</strong>
                  </span>
                  <span>
                    Recorded Entries{" "}
                    <strong>{patientBoard?.intakeOutputs?.length || 0}</strong>
                  </span>
                </div>
                <NursingRecentList
                  title="Recent Fluid Balance Entries"
                  rows={patientBoard?.intakeOutputs || []}
                  primaryKey="netBalanceMl"
                  secondaryKey="recordedAt"
                />
              </div>
            ) : null}

            {/* SECTION 8: WOUNDS & BRADEN */}
            {selectedVisit && activeTab === "braden" ? (
              <div className="nursing-clinical-card">
                <div className="nursing-braden-score is-safe" style={{ marginBottom: "14px" }}>
                  <span>Facility Braden At-Risk Threshold</span>
                  <strong>&le; {policyBradenCutoff} / 23</strong>
                  <small>Scores at or below threshold automatically trigger prevention bundle tasks.</small>
                </div>
                <NursingRecentList
                  title="Wound Care History"
                  rows={patientBoard?.woundCare || []}
                  primaryKey="site"
                  secondaryKey="dressingApplied"
                />
              </div>
            ) : null}

            {/* SECTION 9: TASKS, ESCALATIONS, DISCHARGE & INCIDENTS */}
            {selectedVisit && activeTab === "safety" ? (
              <div className="nursing-clinical-card">
                <h4 style={{ fontSize: "0.875rem", fontWeight: 800, marginBottom: "10px" }}>
                  Active & Open Patient Tasks ({patientBoard?.tasks?.length || 0})
                </h4>
                {(patientBoard?.tasks || []).length === 0 ? (
                  <p className="nursing-workflow-note" style={{ marginBottom: "14px" }}>No tasks assigned to this patient.</p>
                ) : (
                  (patientBoard?.tasks || []).slice(0, 10).map((t: any, idx: number) => {
                    const st = String(t.status || "PENDING").toUpperCase();
                    return (
                      <div key={t.taskId || idx} className="nursing-record-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                        <div>
                          <strong style={{ fontSize: "0.825rem" }}>
                            {t.title} <StatusBadge label={st} tone={st === "COMPLETED" ? "success" : st === "DEFERRED" ? "warning" : "info"} />
                          </strong>{" "}
                          — {t.details}
                          <div style={{ fontSize: "0.73rem", color: "var(--ml-text-muted)" }}>
                            Assigned: {t.assignedToNurseName || "Ward"} · Priority: {t.priority || "MEDIUM"}
                          </div>
                        </div>
                        {t.taskId && !["COMPLETED", "CANCELLED"].includes(st) ? (
                          <div style={{ display: "flex", gap: "6px" }}>
                            {st === "PENDING" || st === "ASSIGNED" ? (
                              <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void transitionTask(t.taskId, "STARTED")}>
                                Start
                              </button>
                            ) : null}
                            <button type="button" className="ml-btn ml-btn-sm ml-btn-primary" onClick={() => void transitionTask(t.taskId, "COMPLETED")}>
                              Complete
                            </button>
                            <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void transitionTask(t.taskId, "DEFERRED", true)}>
                              Defer
                            </button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}

                {(patientBoard?.escalations || []).length > 0 ? (
                  <div style={{ marginTop: "16px" }}>
                    <h4 style={{ fontSize: "0.875rem", fontWeight: 800, marginBottom: "10px", color: "var(--ml-danger)" }}>
                      Clinical Escalations ({patientBoard?.escalations?.length})
                    </h4>
                    {(patientBoard?.escalations || []).slice(0, 8).map((esc: any) => (
                      <div key={esc.escalationId} className="nursing-record-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                        <div>
                          <strong>
                            {esc.category} <StatusBadge label={esc.status} tone={esc.status === "RESOLVED" ? "success" : "danger"} />
                          </strong>{" "}
                          — {esc.summary}
                        </div>
                        {esc.status !== "RESOLVED" ? (
                          <div style={{ display: "flex", gap: "6px" }}>
                            {esc.status === "OPEN" ? (
                              <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void updateEscalationStatus(esc.escalationId, "ACKNOWLEDGED")}>
                                Ack
                              </button>
                            ) : null}
                            <button type="button" className="ml-btn ml-btn-sm ml-btn-primary" onClick={() => void updateEscalationStatus(esc.escalationId, "RESOLVED")}>
                              Resolve
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          </div>
        </section>
        </div>
        ) : null}
      </div>

      {/* ─── POPUP DIALOGS FOR ALL NURSING DATA-ENTRY WORKFLOWS ─── */}

      <FormDialog
        open={activeForm === "assessment"}
        onClose={() => setActiveForm("")}
        title="Structured Nursing Assessment"
        kicker="Nursing Assessment"
        subtitle="Save as Draft, Submit, or Finalize & Lock directly for the selected patient encounter."
        icon={<ClipboardCheck size={18} />}
        size="lg"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="assessment"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: "ASSESSMENT", chipTone: "ok" }}
        saving={saving.startsWith("assessment-")}
        isDirty={Boolean(assessment.nursingHistory.trim())}
        error={dialogError}
        onSubmit={() => void saveAssessmentWithStatus("SUBMITTED")}
        submitLabel="Submit Assessment"
        footerExtra={
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="ml-btn ml-btn-secondary"
              disabled={Boolean(saving)}
              onClick={() => void saveAssessmentWithStatus("DRAFT")}
            >
              Save Draft
            </button>
            <button
              type="button"
              className="ml-btn ml-btn-secondary"
              disabled={Boolean(saving)}
              onClick={() => void saveAssessmentWithStatus("FINALIZED")}
            >
              Finalize & Lock
            </button>
          </div>
        }
      >
        <div className="ml-form-grid">
          <label className="ml-form-field">
            <span>Care Setting Template</span>
            <select value={assessment.departmentContext} onChange={(e) => setAssessment({ ...assessment, departmentContext: e.target.value })}>
              {DEPARTMENT_CONTEXTS.filter((d) => d.value !== "ALL").map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </label>
          <label className="ml-form-field">
            <span>Mobility</span>
            <select value={assessment.mobilityStatus} onChange={(e) => setAssessment({ ...assessment, mobilityStatus: e.target.value })}><option>Independent</option><option>Assisted</option><option>Dependent</option><option>Bedbound</option></select>
          </label>
          <label className="ml-form-field">
            <span>Self-care</span>
            <select value={assessment.selfCareAbility} onChange={(e) => setAssessment({ ...assessment, selfCareAbility: e.target.value })}><option>Independent</option><option>Needs help</option><option>Fully dependent</option></select>
          </label>
          <label className="ml-form-field">
            <span>Nutrition</span>
            <select value={assessment.nutritionalStatus} onChange={(e) => setAssessment({ ...assessment, nutritionalStatus: e.target.value })}><option>Adequate</option><option>At risk</option><option>Malnourished</option></select>
          </label>
          <label className="ml-form-field">
            <span>Skin integrity</span>
            <select value={assessment.skinIntegrity} onChange={(e) => setAssessment({ ...assessment, skinIntegrity: e.target.value })}><option>Intact</option><option>Redness</option><option>Wound</option><option>Pressure injury</option></select>
          </label>
          <label className="ml-form-field">
            <span>Fall risk</span>
            <select value={assessment.fallRisk} onChange={(e) => setAssessment({ ...assessment, fallRisk: e.target.value })}><option>Low</option><option>Moderate</option><option>High</option></select>
          </label>
          <label className="ml-form-field is-wide">
            <span>Psychological status</span>
            <input value={assessment.psychologicalStatus} onChange={(e) => setAssessment({ ...assessment, psychologicalStatus: e.target.value })} placeholder="Mood, anxiety, orientation" />
          </label>
          <label className="ml-form-field is-wide">
            <span>Nursing clinical history & findings *</span>
            <textarea required value={assessment.nursingHistory} onChange={(e) => setAssessment({ ...assessment, nursingHistory: e.target.value })} placeholder="Document functional, respiratory, cardiovascular, wound, or postpartum/neonatal observations..." />
          </label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "vitals"}
        onClose={() => setActiveForm("")}
        title="Record Vital Signs"
        kicker="Early Warning System"
        subtitle="Automatically evaluates thresholds and raises escalations when abnormal."
        icon={<AlertTriangle size={18} />}
        size="md"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="vitals"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: "VITALS", chipTone: "warn" }}
        saving={saving === "vitals"}
        isDirty={Boolean(vitals.temperature || vitals.bloodPressure || vitals.pulseRate || vitals.oxygenSaturation)}
        error={dialogError}
        onSubmit={() => void saveVitals()}
        submitLabel="Save Vitals"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field"><span>Temperature °C</span><input type="number" step="0.1" value={vitals.temperature} onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })} placeholder="36.8" /></label>
          <label className="ml-form-field"><span>Blood pressure</span><input value={vitals.bloodPressure} onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })} placeholder="120/80" /></label>
          <label className="ml-form-field"><span>Pulse / heart rate</span><input type="number" value={vitals.pulseRate} onChange={(e) => setVitals({ ...vitals, pulseRate: e.target.value })} /></label>
          <label className="ml-form-field"><span>Respiratory rate</span><input type="number" value={vitals.respiratoryRate} onChange={(e) => setVitals({ ...vitals, respiratoryRate: e.target.value })} /></label>
          <label className="ml-form-field"><span>Oxygen saturation %</span><input type="number" min="0" max="100" value={vitals.oxygenSaturation} onChange={(e) => setVitals({ ...vitals, oxygenSaturation: e.target.value })} /></label>
          <label className="ml-form-field"><span>Pain score (0–10)</span><input type="number" min="0" max="10" value={vitals.painScore} onChange={(e) => setVitals({ ...vitals, painScore: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Consciousness</span><select value={vitals.consciousness} onChange={(e) => setVitals({ ...vitals, consciousness: e.target.value })}><option>Alert</option><option>Confused</option><option>Drowsy</option><option>Unresponsive</option></select></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "care-plan"}
        onClose={() => setActiveForm("")}
        title="New Nursing Care Plan"
        kicker="Care Planning"
        icon={<ClipboardList size={18} />}
        size="md"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="care-plan"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: "CARE PLAN", chipTone: "ok" }}
        saving={saving === "care-plan"}
        isDirty={Boolean(carePlan.nursingDiagnosis || carePlan.intervention)}
        error={dialogError}
        onSubmit={() => void saveCarePlan()}
        submitLabel="Save Care Plan"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide"><span>Nursing problem *</span><input required value={carePlan.nursingDiagnosis} onChange={(e) => setCarePlan({ ...carePlan, nursingDiagnosis: e.target.value })} placeholder="e.g. Impaired gas exchange / Post-op mobility deficit" /></label>
          <label className="ml-form-field is-wide"><span>Goal</span><input value={carePlan.careGoal} onChange={(e) => setCarePlan({ ...carePlan, careGoal: e.target.value })} placeholder="Expected nursing outcome" /></label>
          <label className="ml-form-field is-wide"><span>Interventions *</span><textarea required value={carePlan.intervention} onChange={(e) => setCarePlan({ ...carePlan, intervention: e.target.value })} placeholder="Specific planned nursing interventions..." /></label>
          <label className="ml-form-field"><span>Evaluation</span><select value={carePlan.evaluation} onChange={(e) => setCarePlan({ ...carePlan, evaluation: e.target.value })}><option>ONGOING</option><option>IMPROVING</option><option>RESOLVED</option><option>ESCALATE</option></select></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "mar-admin"}
        onClose={() => setActiveForm("")}
        title="Record Medication Administration"
        kicker="MAR Safety Workflow"
        subtitle={selectedVisit ? `Patient: ${patientName(selectedVisit)} (${patientMrn(selectedVisit)})` : undefined}
        icon={<Pill size={18} />}
        size="lg"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="mar-admin"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: marStatus, chipTone: marStatus === "GIVEN" ? "ok" : "warn" }}
        saving={saving === "mar-admin"}
        isDirty={Boolean(doseSite || marReason || prnDetails || witnessNurseName)}
        error={dialogError}
        onSubmit={() => void submitMarAdministration()}
        submitLabel={marStatus === "GIVEN" ? "Record Administration" : `Log ${marStatus}`}
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide">
            <span>Medication *</span>
            <select
              required
              value={marTargetPrescriptionId}
              onChange={(e) => {
                const nextRx = prescriptions.find((rx) => rx.id === e.target.value);
                setMarTargetPrescriptionId(e.target.value);
                setMarAdminDose(nextRx?.dosage || nextRx?.dose || "");
              }}
            >
              {prescriptions.length === 0 ? <option value="">No active prescriptions found</option> : null}
              {prescriptions.map((rx) => (
                <option key={rx.id} value={rx.id}>
                  {rx.drugName || rx.medication} — {rx.dosage || rx.dose || ""} {rx.frequency || ""} ({rx.status})
                </option>
              ))}
            </select>
          </label>
          <label className="ml-form-field">
            <span>Prescribed dose</span>
            <input readOnly value={`${selectedMarPrescription?.dosage || selectedMarPrescription?.dose || "-"} ${selectedMarPrescription?.frequency || ""}`.trim()} />
          </label>
          <label className="ml-form-field">
            <span>Actual administered dose</span>
            <input value={marAdminDose} onChange={(e) => setMarAdminDose(e.target.value)} placeholder="Verify dose given" />
          </label>
          <label className="ml-form-field">
            <span>Route</span>
            <select value={marRoute} onChange={(e) => setMarRoute(e.target.value)}>
              <option value="ORAL">Oral</option>
              <option value="IV">Intravenous (IV)</option>
              <option value="IM">Intramuscular (IM)</option>
              <option value="SC">Subcutaneous (SC)</option>
              <option value="TOPICAL">Topical</option>
              <option value="INHALED">Inhaled</option>
            </select>
          </label>
          <label className="ml-form-field">
            <span>Schedule Slot</span>
            <select value={marTargetSlot} onChange={(e) => setMarTargetSlot(e.target.value)}>
              {doseSlots.map((slot) => (
                <option key={slot.key} value={slot.key}>{slot.label}</option>
              ))}
            </select>
          </label>
          <label className="ml-form-field">
            <span>Administration Status *</span>
            <select value={marStatus} onChange={(e) => setMarStatus(e.target.value)}>
              <option value="GIVEN">Given</option>
              <option value="HELD">Held / Withheld</option>
              <option value="REFUSED">Refused</option>
              <option value="OMITTED">Omitted</option>
              <option value="MISSED">Missed</option>
              <option value="DISCONTINUED">Discontinued</option>
            </select>
          </label>
          <label className="ml-form-field">
            <span>Site / Anatomical Location</span>
            <input value={doseSite} onChange={(e) => setDoseSite(e.target.value)} placeholder="e.g. Left deltoid / Right IV cannula" />
          </label>
          {marStatus !== "GIVEN" ? (
            <label className="ml-form-field is-wide">
              <span>Exception Reason (Required) *</span>
              <input required value={marReason} onChange={(e) => setMarReason(e.target.value)} placeholder="Document why dose was held, refused, or omitted" />
            </label>
          ) : null}
          {selectedAllergies.length > 0 ? (
            <label className="ml-form-field is-wide">
              <span>Prescriber Allergy Override Reason (if applicable)</span>
              <input value={allergyOverrideReason} onChange={(e) => setAllergyOverrideReason(e.target.value)} placeholder="Required if MD approved despite active allergy flag" />
            </label>
          ) : null}
          <label className="ml-form-field">
            <span>PRN Indication / Clinical Note</span>
            <input value={prnDetails} onChange={(e) => setPrnDetails(e.target.value)} placeholder="e.g. Breakthrough post-op pain" />
          </label>
          <label className="ml-form-field">
            <span>PRN Baseline Score (0–10)</span>
            <input type="number" min="0" max="10" value={prnPreScore} onChange={(e) => setPrnPreScore(e.target.value)} />
          </label>
          <label className="ml-form-field is-wide" style={{ flexDirection: "row", alignItems: "center", gap: "8px" }}>
            <input type="checkbox" checked={isHighAlert} onChange={(e) => setIsHighAlert(e.target.checked)} />
            <span style={{ color: isHighAlert ? "var(--ml-danger)" : "inherit" }}>High-Alert Medication (requires dual RN witness)</span>
          </label>
          {isHighAlert ? (
            <label className="ml-form-field is-wide">
              <span style={{ color: "var(--ml-danger)" }}>Dual Witness RN Name (Required) *</span>
              <input required value={witnessNurseName} onChange={(e) => setWitnessNurseName(e.target.value)} list="nursing-staff-options" placeholder="Second RN verification signature" />
            </label>
          ) : null}
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "vip-score"}
        onClose={() => setActiveForm("")}
        title="Record IV Cannula & VIP Score"
        kicker="Infusion Safety"
        size="sm"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="vip-score"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: "IV VIP", chipTone: Number(vipForm.vipScore) >= 2 ? "bad" : "ok" }}
        saving={saving === "vip-score"}
        error={dialogError}
        onSubmit={() => void submitVipScore()}
        submitLabel="Save VIP Score"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide">
            <span>Cannula Location</span>
            <select value={vipForm.cannulaLocation} onChange={(e) => setVipForm({ ...vipForm, cannulaLocation: e.target.value })}>
              <option>Right forearm</option>
              <option>Left forearm</option>
              <option>Right hand dorsum</option>
              <option>Left hand dorsum</option>
              <option>Central Line / PICC</option>
            </select>
          </label>
          <label className="ml-form-field"><span>VIP Score (0–5)</span><input type="number" min="0" max="5" value={vipForm.vipScore} onChange={(e) => setVipForm({ ...vipForm, vipScore: e.target.value })} /></label>
          <label className="ml-form-field"><span>Action Taken</span><input value={vipForm.actionTaken} onChange={(e) => setVipForm({ ...vipForm, actionTaken: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Clinical Note</span><input value={vipForm.notes} onChange={(e) => setVipForm({ ...vipForm, notes: e.target.value })} /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(selectedAdminForReassess)}
        onClose={() => setSelectedAdminForReassess(null)}
        title={`PRN Effectiveness Reassessment`}
        subtitle={selectedAdminForReassess?.prescription?.medication || "Administered dose follow-up"}
        kicker="Nursing MAR"
        railTitle="PRN Follow-Up"
        railSubtitle="Medication effectiveness check"
        stages={[{ key: "reassess", title: "Reassessment", subtitle: "Score, outcome & notes" }]}
        activeStage="reassess"
        size="lg"
        saving={saving === "prn-reassess"}
        error={dialogError}
        onSubmit={() => void submitPrnReassessment()}
        submitLabel="Save Reassessment"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field"><span>Post-dose symptom score (0–10)</span><input type="number" min="0" max="10" value={reassessPostScore} onChange={(e) => setReassessPostScore(e.target.value)} /></label>
          <label className="ml-form-field">
            <span>Clinical outcome</span>
            <select value={reassessOutcome} onChange={(e) => setReassessOutcome(e.target.value)}>
              <option value="EFFECTIVE">Effective</option>
              <option value="PARTIALLY_EFFECTIVE">Partially Effective</option>
              <option value="INEFFECTIVE">Ineffective</option>
              <option value="ADVERSE_EVENT">Adverse Event</option>
            </select>
          </label>
          <label className="ml-form-field is-wide"><span>Adverse effects / observations</span><input value={reassessAdverse} onChange={(e) => setReassessAdverse(e.target.value)} placeholder="e.g. Nausea, hypotension, sedation" /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "reconciliation"}
        onClose={() => setActiveForm("")}
        title="Medication Reconciliation"
        kicker="Continuity of Care"
        size="lg"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="reconciliation"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: "MED RECON", chipTone: "mid" }}
        saving={saving === "med-rec"}
        isDirty={recMeds.length > 0 || Boolean(recMedName)}
        error={dialogError}
        onSubmit={() => void submitMedReconciliation()}
        submitLabel="Save Reconciliation"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field">
            <span>Reconciliation Event</span>
            <select value={recSource} onChange={(e) => setRecSource(e.target.value)}>
              <option value="ADMISSION">On Admission</option>
              <option value="TRANSFER">Intra-Hospital Transfer</option>
              <option value="DISCHARGE">At Discharge</option>
              <option value="CLINICAL_REVIEW">Routine Review</option>
            </select>
          </label>
          <label className="ml-form-field"><span>Action</span><select value={recStatus} onChange={(e) => setRecStatus(e.target.value as any)}><option value="CONTINUE">CONTINUE</option><option value="MODIFY">MODIFY DOSE/FREQ</option><option value="DISCONTINUE">DISCONTINUE</option><option value="NEW">NEWLY PRESCRIBED</option></select></label>
          <label className="ml-form-field"><span>Drug Name</span><input value={recMedName} onChange={(e) => setRecMedName(e.target.value)} placeholder="e.g. Metformin" /></label>
          <label className="ml-form-field"><span>Dose & Frequency</span><div style={{ display: "flex", gap: "8px" }}><input value={recDose} onChange={(e) => setRecDose(e.target.value)} placeholder="500mg" /><input value={recFreq} onChange={(e) => setRecFreq(e.target.value)} placeholder="BD" /></div></label>
          <label className="ml-form-field is-wide"><span>Clinical Reason</span><input value={recReason} onChange={(e) => setRecReason(e.target.value)} /></label>
        </div>
        <div style={{ marginTop: "12px" }}>
          <button type="button" className="ml-btn ml-btn-secondary ml-btn-sm" onClick={handleAddRecMed}>
            <Plus size={14} /> Add Medication to Reconciliation List
          </button>
        </div>
        {recMeds.length > 0 ? (
          <div style={{ marginTop: "12px" }}>
            {recMeds.map((m, idx) => (
              <div key={idx} className="nursing-record-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span><strong>{m.name}</strong> — {m.dose} ({m.frequency}) [{m.status}]</span>
                <button type="button" className="ml-btn ml-btn-sm ml-btn-danger" onClick={() => setRecMeds((p) => p.filter((_, i) => i !== idx))}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </FormDialog>

      <FormDialog
        open={activeForm === "handover"}
        onClose={() => setActiveForm("")}
        title="Log Shift Handover"
        kicker="Shift Accountability"
        size="lg"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="handover"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: "HANDOVER", chipTone: "ok" }}
        saving={saving === "handover"}
        isDirty={Boolean(handover.incomingNurseName || handover.clinicalStatus)}
        error={dialogError}
        onSubmit={() => void saveHandover()}
        submitLabel="Log Shift Handover"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field">
            <span>Incoming Nurse *</span>
            <input required list="nursing-staff-options" value={handover.incomingNurseName} onChange={(e) => setHandover({ ...handover, incomingNurseName: e.target.value })} placeholder="Select or type incoming RN" />
          </label>
          <label className="ml-form-field">
            <span>Shift</span>
            <select value={handover.shiftName} onChange={(e) => setHandover({ ...handover, shiftName: e.target.value })}><option value="DAY">DAY</option><option value="EVENING">EVENING</option><option value="NIGHT">NIGHT</option><option value="SHIFT_CHANGE">SHIFT_CHANGE</option></select>
          </label>
          <label className="ml-form-field is-wide"><span>Current clinical status</span><textarea value={handover.clinicalStatus} onChange={(e) => setHandover({ ...handover, clinicalStatus: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Changes during shift</span><textarea value={handover.changes} onChange={(e) => setHandover({ ...handover, changes: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Pending tasks (auto-linked with active ward tasks)</span><textarea value={handover.pendingTasks} onChange={(e) => setHandover({ ...handover, pendingTasks: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Concerns / escalations</span><textarea value={handover.concerns} onChange={(e) => setHandover({ ...handover, concerns: e.target.value })} /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "fluid"}
        onClose={() => setActiveForm("")}
        title="Record Intake & Output Balance"
        kicker="Fluid Balance"
        subtitle={`Entry Net: ${fluidBalance} ml (Input ${fluidInput} ml / Output ${fluidOutput} ml)`}
        icon={<Droplets size={18} />}
        size="lg"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="fluid"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: `Net: ${fluidBalance} ml`, chip: "I/O BALANCE", chipTone: "mid" }}
        saving={saving === "fluid"}
        isDirty={Boolean(fluidInput || fluidOutput || fluid.notes)}
        error={dialogError}
        onSubmit={() => void saveFluidBalance()}
        submitLabel="Save Fluid Balance"
      >
        <div className="ml-form-grid">
          {[
            ["oralIntakeMl", "Oral fluids ml"],
            ["ivIntakeMl", "IV fluids ml"],
            ["bloodProductsMl", "Blood products ml"],
            ["ngFeedsMl", "NG feeds ml"],
            ["urineOutputMl", "Urine output ml"],
            ["drainOutputMl", "Drain output ml"],
            ["vomitOutputMl", "Vomit ml"],
            ["ngAspirateMl", "NG aspirate ml"],
            ["insensibleLossMl", "Insensible loss ml"],
          ].map(([key, label]) => (
            <label key={key} className="ml-form-field"><span>{label}</span><input type="number" min="0" value={(fluid as any)[key]} onChange={(e) => setFluid({ ...fluid, [key]: e.target.value })} /></label>
          ))}
          <label className="ml-form-field is-wide"><span>Notes</span><textarea value={fluid.notes} onChange={(e) => setFluid({ ...fluid, notes: e.target.value })} /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "wound"}
        onClose={() => setActiveForm("")}
        title="Structured Wound Care Log"
        size="lg"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="wound"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: wound.infectionConcern ? "INFECTION FLAG" : "WOUND CARE", chipTone: wound.infectionConcern ? "bad" : "ok" }}
        saving={saving === "wound"}
        error={dialogError}
        onSubmit={() => void saveWoundCare()}
        submitLabel="Save Wound Care"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field"><span>Anatomical Site *</span><input required value={wound.site} onChange={(e) => setWound({ ...wound, site: e.target.value })} placeholder="e.g. Right lower quadrant / Sacrum" /></label>
          <label className="ml-form-field"><span>Wound Type</span><select value={wound.woundType} onChange={(e) => setWound({ ...wound, woundType: e.target.value })}><option>SURGICAL</option><option>PRESSURE_ULCER</option><option>TRAUMATIC</option><option>DIABETIC_FOOT</option><option>BURN</option></select></label>
          <label className="ml-form-field"><span>Dimensions L x W x D (cm)</span><div style={{ display: "flex", gap: "6px" }}><input type="number" step="0.1" placeholder="L" value={wound.lengthCm} onChange={(e) => setWound({ ...wound, lengthCm: e.target.value })} /><input type="number" step="0.1" placeholder="W" value={wound.widthCm} onChange={(e) => setWound({ ...wound, widthCm: e.target.value })} /><input type="number" step="0.1" placeholder="D" value={wound.depthCm} onChange={(e) => setWound({ ...wound, depthCm: e.target.value })} /></div></label>
          <label className="ml-form-field"><span>Exudate</span><select value={wound.exudate} onChange={(e) => setWound({ ...wound, exudate: e.target.value })}><option>NONE</option><option>SEROUS</option><option>SEROSANGUINEOUS</option><option>PURULENT</option></select></label>
          <label className="ml-form-field is-wide"><span>Dressing Applied</span><input value={wound.dressingApplied} onChange={(e) => setWound({ ...wound, dressingApplied: e.target.value })} placeholder="e.g. Hydrocolloid / Dry sterile gauze" /></label>
          <label className="ml-form-field is-wide" style={{ flexDirection: "row", alignItems: "center", gap: "8px" }}><input type="checkbox" checked={wound.infectionConcern} onChange={(e) => setWound({ ...wound, infectionConcern: e.target.checked })} /><span>Suspected Infection (Auto-Escalate)</span></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "braden"}
        onClose={() => setActiveForm("")}
        title="Braden Pressure Injury Assessment"
        subtitle={`Computed Total Score: ${bradenTotal}/23 (${bradenRisk})`}
        size="md"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="braden"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "BRADEN SCORE", title: `${bradenTotal} / 23`, line: selectedVisit ? patientName(selectedVisit) : undefined, chip: bradenRisk, chipTone: bradenTotal <= 12 ? "bad" : bradenTotal <= 14 ? "warn" : "ok" }}
        saving={saving === "braden"}
        error={dialogError}
        onSubmit={() => void saveBraden()}
        submitLabel="Save Braden Assessment"
      >
        <div className="ml-form-grid">
          {bradenFields.map(([key, label]) => (
            <label key={key} className="ml-form-field">
              <span>{label}</span>
              <input type="number" min={1} max={key === "friction" ? 3 : 4} value={(braden as any)[key]} onChange={(e) => setBraden({ ...braden, [key]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "falls"}
        onClose={() => setActiveForm("")}
        title="Falls Risk & Post-Fall Review"
        size="sm"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="falls"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: `SCORE ${falls.score}`, chipTone: Number(falls.score) >= 45 ? "bad" : "warn" }}
        saving={saving === "falls"}
        error={dialogError}
        onSubmit={() => void saveFallsRisk()}
        submitLabel="Save Falls Risk"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide"><span>Scale</span><select value={falls.scale} onChange={(e) => setFalls({ ...falls, scale: e.target.value })}><option value="MORSE_FALL_SCALE">Morse Fall Scale</option><option value="HUMPTY_DUMPTY">Humpty Dumpty (Paediatric)</option></select></label>
          <label className="ml-form-field is-wide"><span>Risk Score</span><input type="number" min="0" value={falls.score} onChange={(e) => setFalls({ ...falls, score: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Precautions / Review Notes</span><textarea value={falls.notes} onChange={(e) => setFalls({ ...falls, notes: e.target.value })} /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "task"}
        onClose={() => setActiveForm("")}
        title="Create Nursing Task"
        size="md"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="task"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: task.priority, chipTone: task.priority === "URGENT" ? "bad" : "ok" }}
        saving={saving === "task"}
        error={dialogError}
        onSubmit={() => void saveTask()}
        submitLabel="Create Task"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide"><span>Task title *</span><input required value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} placeholder="e.g. Reposition patient" /></label>
          <label className="ml-form-field"><span>Priority</span><select value={task.priority} onChange={(e) => setTask({ ...task, priority: e.target.value })}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option></select></label>
          <label className="ml-form-field"><span>Due date/time</span><input type="datetime-local" value={task.dueAt} onChange={(e) => setTask({ ...task, dueAt: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Task details *</span><textarea required value={task.details} onChange={(e) => setTask({ ...task, details: e.target.value })} placeholder="Instructions and completion criteria" /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "discharge"}
        onClose={() => setActiveForm("")}
        title="Nursing Discharge Readiness Checklist"
        size="md"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="discharge"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SELECTED PATIENT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: selectedVisit ? patientMrn(selectedVisit) : undefined, chip: "DISCHARGE", chipTone: "ok" }}
        saving={saving === "discharge"}
        error={dialogError}
        onSubmit={() => void saveDischargePrep()}
        submitLabel="Record Discharge Prep"
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px", fontSize: "0.85rem" }}>
          {(
            [
              ["linesAndCannulasRemoved", "IV lines / cannulas removed"],
              ["dressingsChecked", "Surgical / wound dressings clean & dry"],
              ["patientEducationCompleted", "Patient & family discharge education done"],
              ["takeHomeMedsVerified", "Take-home meds & reconciliation verified"],
              ["followUpAppointmentGiven", "Follow-up clinic date confirmed"],
              ["valuablesReturned", "Patient belongings & valuables returned"],
            ] as const
          ).map(([field, label]) => (
            <label key={field} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px", borderRadius: "8px", border: "1px solid var(--ml-border)" }}>
              <input
                type="checkbox"
                checked={(dischargeChecklist as any)[field]}
                onChange={(e) => setDischargeChecklist({ ...dischargeChecklist, [field]: e.target.checked })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </FormDialog>

      <FormDialog
        open={activeForm === "incident"}
        onClose={() => setActiveForm("")}
        title="Report Nursing Safety Incident"
        size="md"
        railTitle="Nursing Care"
        railSubtitle="Bedside workflow stages"
        stages={NURSING_FORM_STAGES}
        activeStage="incident"
        onStageChange={(stage) => setActiveForm(stage as any)}
        banner={{ label: "SAFETY REPORT", title: selectedVisit ? patientName(selectedVisit) : "Nursing Patient", line: incident.category, chip: incident.severity, chipTone: incident.severity === "CRITICAL" || incident.severity === "HIGH" ? "bad" : "warn" }}
        saving={saving === "incident"}
        error={dialogError}
        onSubmit={() => void saveIncident()}
        submitLabel="Record Incident"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field"><span>Category</span><select value={incident.category} onChange={(e) => setIncident({ ...incident, category: e.target.value })}><option>FALL_RISK</option><option>FALL</option><option>MEDICATION</option><option>PRESSURE_INJURY</option><option>TRANSFUSION</option><option>DEVICE_COMPLICATION</option><option>OTHER</option></select></label>
          <label className="ml-form-field"><span>Severity</span><select value={incident.severity} onChange={(e) => setIncident({ ...incident, severity: e.target.value })}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select></label>
          <label className="ml-form-field is-wide"><span>Description *</span><textarea required value={incident.description} onChange={(e) => setIncident({ ...incident, description: e.target.value })} /></label>
          <label className="ml-form-field is-wide"><span>Immediate action taken</span><textarea value={incident.actionTaken} onChange={(e) => setIncident({ ...incident, actionTaken: e.target.value })} /></label>
        </div>
      </FormDialog>

      {/* Assign / Escalate / Policy / Reports / Amendments / Waiting List Dialogs */}
      <FormDialog
        open={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title="Assign / Reassign Primary Nurse"
        size="sm"
        railTitle="Nursing Ops"
        railSubtitle="Management & policy"
        stages={NURSING_ADMIN_STAGES}
        activeStage="assign"
        onStageChange={(stage) => {
          setShowAssignModal(stage === "assign");
          setShowEscalateModal(stage === "escalate");
          setShowPolicyModal(stage === "policy");
          setShowReportsModal(stage === "reports");
        }}
        saving={saving === "assign"}
        error={dialogError}
        onSubmit={() => void submitAssignment()}
        submitLabel="Save Assignment"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide">
            <span>Assigned Nurse *</span>
            <input required list="nursing-staff-options" value={assignNurseName} onChange={(e) => setAssignNurseName(e.target.value)} placeholder="Select or type RN name" />
          </label>
          <label className="ml-form-field"><span>Shift</span><select value={assignShiftName} onChange={(e) => setAssignShiftName(e.target.value)}><option value="DAY">DAY</option><option value="EVENING">EVENING</option><option value="NIGHT">NIGHT</option></select></label>
          <label className="ml-form-field" style={{ justifyContent: "flex-end", flexDirection: "row", alignItems: "center", gap: "8px" }}><input type="checkbox" checked={assignReassign} onChange={(e) => setAssignReassign(e.target.checked)} /><span>Allow Reassignment</span></label>
        </div>
      </FormDialog>

      <FormDialog
        open={showEscalateModal}
        onClose={() => setShowEscalateModal(false)}
        title="Escalate Clinical Concern"
        size="md"
        railTitle="Nursing Ops"
        railSubtitle="Management & policy"
        stages={NURSING_ADMIN_STAGES}
        activeStage="escalate"
        onStageChange={(stage) => {
          setShowAssignModal(stage === "assign");
          setShowEscalateModal(stage === "escalate");
          setShowPolicyModal(stage === "policy");
          setShowReportsModal(stage === "reports");
        }}
        saving={saving === "escalate"}
        error={dialogError}
        onSubmit={() => void submitEscalation()}
        submitLabel="Send Escalation"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field"><span>Target Team / Role</span><select value={escTargetRole} onChange={(e) => setEscTargetRole(e.target.value)}><option value="DOCTOR">Attending Doctor</option><option value="WARD_MANAGER">Ward Manager</option><option value="NICU">NICU Team</option><option value="MATERNITY">Maternity Obstetrician</option></select></label>
          <label className="ml-form-field"><span>Severity</span><select value={escSeverity} onChange={(e) => setEscSeverity(e.target.value)}><option value="MEDIUM">MEDIUM</option><option value="HIGH">HIGH</option><option value="CRITICAL">CRITICAL</option></select></label>
          <label className="ml-form-field is-wide"><span>Clinical Summary *</span><textarea required value={escSummary} onChange={(e) => setEscSummary(e.target.value)} placeholder="Describe acute clinical change or urgent concern..." /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={showPolicyModal}
        onClose={() => setShowPolicyModal(false)}
        title="Facility Nursing Policy & Escalation Thresholds"
        size="lg"
        railTitle="Nursing Ops"
        railSubtitle="Management & policy"
        stages={NURSING_ADMIN_STAGES}
        activeStage="policy"
        onStageChange={(stage) => {
          setShowAssignModal(stage === "assign");
          setShowEscalateModal(stage === "escalate");
          setShowPolicyModal(stage === "policy");
          setShowReportsModal(stage === "reports");
        }}
        saving={saving === "policy"}
        error={dialogError}
        onSubmit={() => void savePolicyConfig()}
        submitLabel="Save Policy"
      >
        <div className="ml-form-grid">
          {[
            ["observationIntervalMinutes", "Observation Interval (mins)"],
            ["bradenAtRiskMaxScore", "Braden At-Risk Max Score"],
            ["fallsHighRiskMinScore", "Falls High-Risk Min Score"],
            ["temperatureHigh", "Temp High Alert (°C)"],
            ["temperatureLow", "Temp Low Alert (°C)"],
            ["pulseHigh", "Pulse High Alert (bpm)"],
            ["pulseLow", "Pulse Low Alert (bpm)"],
            ["spo2Low", "SpO2 Min Alert (%)"],
            ["respiratoryRateHigh", "RR High Alert"],
            ["systolicHigh", "Systolic BP High Alert"],
            ["systolicLow", "Systolic BP Low Alert"],
          ].map(([field, label]) => (
            <label key={field} className="ml-form-field">
              <span>{label}</span>
              <input value={policyForm[field] ?? ""} onChange={(e) => setPolicyForm({ ...policyForm, [field]: e.target.value })} />
            </label>
          ))}
        </div>
      </FormDialog>

      <FormDialog
        open={showReportsModal}
        onClose={() => setShowReportsModal(false)}
        title="Nursing Operational & Quality Report"
        size="lg"
        railTitle="Nursing Ops"
        railSubtitle="Management & policy"
        stages={NURSING_ADMIN_STAGES}
        activeStage="reports"
        onStageChange={(stage) => {
          setShowAssignModal(stage === "assign");
          setShowEscalateModal(stage === "escalate");
          setShowPolicyModal(stage === "policy");
          setShowReportsModal(stage === "reports");
        }}
        hideFooter
        error={dialogError}
      >
        {!reportsData ? (
          <p>Loading facility operational metrics...</p>
        ) : (
          <div className="ml-stat-grid">
            <WorkspaceStatCard label="Active Admissions" value={reportsData.operations?.activeAdmissions ?? 0} tone="brand" />
            <WorkspaceStatCard label="Assigned / Unassigned" value={`${reportsData.operations?.activeAssignments ?? 0} / ${reportsData.operations?.unassignedAdmissions ?? 0}`} tone="info" />
            <WorkspaceStatCard label="Overdue Obs" value={reportsData.operations?.overdueObservations ?? 0} tone="danger" />
            <WorkspaceStatCard label="Handover Ack Rate" value={`${reportsData.handovers?.acknowledgementRatePercent ?? 100}%`} tone="success" />
            <WorkspaceStatCard label="MAR Given" value={reportsData.marBreakdown?.given ?? 0} tone="success" />
            <WorkspaceStatCard label="MAR Held / Missed" value={(reportsData.marBreakdown?.heldOrWithheld ?? 0) + (reportsData.marBreakdown?.missedOrOmitted ?? 0)} tone="warning" />
            <WorkspaceStatCard label="Finalized Assessments" value={reportsData.assessments?.finalized ?? 0} tone="neutral" />
            <WorkspaceStatCard label="Active IPC Isolations" value={reportsData.safetyAndRisk?.activeIsolations ?? 0} tone="warning" />
          </div>
        )}
      </FormDialog>

      <FormDialog
        open={Boolean(amendAssessmentTarget)}
        onClose={() => setAmendAssessmentTarget(null)}
        title="Amend Finalized Assessment"
        kicker="Nursing Governance"
        railTitle="Record Amendment"
        railSubtitle="Audited clinical correction"
        stages={[{ key: "amend", title: "Amendment", subtitle: "Reason & updated summary" }]}
        activeStage="amend"
        size="lg"
        saving={saving === "amend-assessment"}
        error={dialogError}
        onSubmit={() => void submitAmendAssessment()}
        submitLabel="Record Amendment"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide"><span>Mandatory Amendment Reason *</span><input required value={amendAssessmentReason} onChange={(e) => setAmendAssessmentReason(e.target.value)} placeholder="Why is this finalized record being amended?" /></label>
          <label className="ml-form-field is-wide"><span>Updated Clinical Summary</span><textarea value={amendAssessmentSummary} onChange={(e) => setAmendAssessmentSummary(e.target.value)} /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(amendVitalTarget)}
        onClose={() => setAmendVitalTarget(null)}
        title="Amend Vital Observation"
        kicker="Nursing Governance"
        railTitle="Vitals Amendment"
        railSubtitle="Audited observation update"
        stages={[{ key: "amend", title: "Amendment", subtitle: "Reason & corrected vitals" }]}
        activeStage="amend"
        size="lg"
        saving={saving === "amend-vital"}
        error={dialogError}
        onSubmit={() => void submitAmendVital()}
        submitLabel="Save Amendment"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide"><span>Mandatory Reason *</span><input required value={amendVitalReason} onChange={(e) => setAmendVitalReason(e.target.value)} placeholder="e.g. Transcription correction" /></label>
          <label className="ml-form-field"><span>Temperature °C</span><input value={amendVitalTemp} onChange={(e) => setAmendVitalTemp(e.target.value)} /></label>
          <label className="ml-form-field"><span>Blood Pressure</span><input value={amendVitalBp} onChange={(e) => setAmendVitalBp(e.target.value)} /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(amendMarTarget)}
        onClose={() => setAmendMarTarget(null)}
        title="Amend MAR Entry"
        kicker="Nursing Governance"
        railTitle="MAR Amendment"
        railSubtitle="Audited medication correction"
        stages={[{ key: "amend", title: "Amendment", subtitle: "Mandatory reason" }]}
        activeStage="amend"
        size="lg"
        saving={saving === "amend-mar"}
        error={dialogError}
        onSubmit={() => void submitAmendMar()}
        submitLabel="Record MAR Amendment"
      >
        <div className="ml-form-grid">
          <label className="ml-form-field is-wide"><span>Mandatory Reason *</span><input required value={amendMarReason} onChange={(e) => setAmendMarReason(e.target.value)} placeholder="e.g. Clarifying infusion stop time" /></label>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(workflowPopup)}
        onClose={() => setWorkflowPopup("")}
        title={workflowPopup === "monitor" ? "Monitor Patient" : workflowPopup === "waiting" ? "Nursing Waiting List" : "Queue Patient to Nursing"}
        kicker="Nursing Queue"
        railTitle="Nursing Desk"
        railSubtitle="Patient movement & queue"
        stages={[
          { key: "monitor", title: "Monitor Patient", subtitle: "Active ward patients" },
          { key: "waiting", title: "Waiting List", subtitle: "Queued arrivals" },
          { key: "queue", title: "Queue Patient", subtitle: "Issue token" },
        ]}
        activeStage={workflowPopup || "monitor"}
        onStageChange={(next) => setWorkflowPopup(next as "monitor" | "waiting" | "queue")}
        size="lg"
        hideFooter={workflowPopup !== "queue"}
        saving={saving === "queue-patient"}
        error={dialogError}
        onSubmit={workflowPopup === "queue" ? (e) => void queueSelectedPatient(e) : undefined}
        submitLabel="Queue Patient"
      >
        {workflowPopup === "monitor" ? (
          <div className="nursing-workflow-list">
            {patientOptions.length ? (
              patientOptions.slice(0, 50).map((patient) => (
                <button
                  type="button"
                  key={patient.id}
                  onClick={() => {
                    const visit = activeVisits.find((row) => (row?.patientId || row?.patient?.id) === patient.id);
                    if (visit) setSelectedVisit(visit);
                    setWorkflowPopup("");
                  }}
                >
                  <strong>{patient.label.split(" · ")[0]}</strong>
                  <span>{patient.label.split(" · ")[1]}</span>
                </button>
              ))
            ) : (
              <p className="nursing-workflow-note">No active patients returned.</p>
            )}
          </div>
        ) : null}

        {workflowPopup === "waiting" ? (
          <div className="nursing-workflow-list">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>Check-in date:</span>
              <input type="date" value={waitingCheckInDate} onChange={(e) => setWaitingCheckInDate(e.target.value)} className="pv-select" />
              <button
                type="button"
                className="ml-btn ml-btn-sm ml-btn-secondary"
                style={{ marginLeft: "auto" }}
                onClick={() => void loadWaitingList()}
              >
                <RefreshCw size={13} /> Refresh
              </button>
            </div>
            {waitingError ? (
              <WorkspaceErrorBanner
                title="Waiting list unavailable"
                message={waitingError}
                onRetry={() => void loadWaitingList()}
              />
            ) : null}
            {workflowLoading ? (
              <p className="nursing-workflow-note">Loading waiting list...</p>
            ) : waitingRows.length ? (
              waitingRows.map((row, index) => (
                <div key={row.id || row.tokenId || row.tokenNumber || index} className="nursing-record-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                  <button
                    type="button"
                    style={{ background: "none", border: "none", textAlign: "left", cursor: "pointer", flex: 1, color: "inherit" }}
                    onClick={() => {
                      const visit = activeVisits.find((v) => (v?.patientId || v?.patient?.id) === row.patientId);
                      if (visit) setSelectedVisit(visit);
                      setWorkflowPopup("");
                    }}
                  >
                    <strong>{row.patientName || row.name || row.patientCode || row.patientId || "Patient"}</strong>
                    <span style={{ display: "block", fontSize: "0.75rem", color: "var(--ml-text-muted)", marginTop: "2px" }}>
                      Token: {row.tokenNumber || row.token || "-"} · Priority: {row.priority || "NORMAL"} · Status: {row.status || "WAITING"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`ml-btn ml-btn-sm ${String(row.status || "").toUpperCase() === "IN_SERVICE" ? "ml-btn-secondary" : "ml-btn-primary"}`}
                    disabled={saving === "check-in"}
                    onClick={() => void checkInQueuedPatient(row)}
                  >
                    {saving === "check-in" ? "Updating..." : String(row.status || "").toUpperCase() === "IN_SERVICE" ? "Check Out" : "Check In"}
                  </button>
                </div>
              ))
            ) : (
              <p className="nursing-workflow-note">No patients are waiting for Nursing.</p>
            )}
          </div>
        ) : null}

        {workflowPopup === "queue" ? (
          <div className="ml-form-grid">
            <label className="ml-form-field is-wide">
              <span>Registered patient *</span>
              <select value={queuePatientId} onChange={(event) => setQueuePatientId(event.target.value)} required>
                <option value="">Select a patient</option>
                {patientOptions.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
      </FormDialog>

      <datalist id="nursing-staff-options">
        {nurseNameOptions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

    </div>
  );
}

function NursingRecentList({
  title,
  rows,
  primaryKey,
  secondaryKey,
}: {
  title: string;
  rows: any[];
  primaryKey: string;
  secondaryKey: string;
}) {
  const secondaryText = (row: any) => {
    const value = row?.[secondaryKey];
    if (secondaryKey.toLowerCase().includes("at") || secondaryKey.toLowerCase().includes("date")) {
      return formatDateTime(value || row?._createdAt);
    }
    return value || row?.notes || (row?._createdAt ? formatDateTime(row._createdAt) : "No extra detail");
  };

  return (
    <div className="nursing-recent-list">
      <h4>{title}</h4>
      {rows.length === 0 ? (
        <p>No records yet.</p>
      ) : (
        rows.slice(0, 6).map((row, index) => (
          <div key={`${title}-${index}`}>
            <strong>{String(row?.[primaryKey] ?? row?.title ?? "Recorded")}</strong>
            <span>{secondaryText(row)}</span>
          </div>
        ))
      )}
    </div>
  );
}
