import { OrderInbox } from "../components/layout/OrderInbox";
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
  Layers,
  ListChecks,
  Pill,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { ModuleReferenceForms } from "../components/ModuleReferenceForms";
import { hmisPrompt } from "../components/workspace/ConfirmDialogProvider";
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

const PRIMARY_TABS: Array<{ key: NursingTab; label: string; icon: any }> = [
  { key: "assessment", label: "Assessment", icon: ClipboardCheck },
  { key: "vitals", label: "Vitals & Escalation", icon: AlertTriangle },
  { key: "care-plan", label: "Care Plan", icon: ClipboardList },
  { key: "mar", label: "MAR", icon: Pill },
  { key: "reconciliation", label: "Med Reconciliation", icon: FileText },
  { key: "handover", label: "Shift Handover", icon: Handshake },
  { key: "fluid", label: "Intake & Output", icon: Droplets },
  { key: "braden", label: "Wounds & Braden", icon: ShieldAlert },
  { key: "safety", label: "Tasks, Escalation & Discharge", icon: ListChecks },
];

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
  const [activeVisits, setActiveVisits] = useState<any[]>([]);
  const [dashboardData, setDashboardData] = useState<any>({});
  const [dashboardSummary, setDashboardSummary] = useState<Record<string, number>>({});
  const [selectedVisit, setSelectedVisit] = useState<any>(null);
  const [patientBoard, setPatientBoard] = useState<any>(null);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [administered, setAdministered] = useState<any[]>([]);
  const [vipScores, setVipScores] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<NursingTab>("assessment");
  const [assignmentScope, setAssignmentScope] = useState<"ALL" | "MY_ASSIGNED" | "UNASSIGNED">("ALL");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");

  // MAR State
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

  // Clinical Forms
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

  // Modals & Popups
  const [workflowPopup, setWorkflowPopup] = useState<"monitor" | "waiting" | "queue" | "">("");
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [assignNurseName, setAssignNurseName] = useState("");
  const [assignShiftName, setAssignShiftName] = useState("DAY");
  const [assignReassign, setAssignReassign] = useState(true);
  const [showEscalateModal, setShowEscalateModal] = useState<boolean>(false);
  const [escSummary, setEscSummary] = useState("");
  const [escTargetRole, setEscTargetRole] = useState("DOCTOR");
  const [escSeverity, setEscSeverity] = useState("HIGH");
  const [showPolicyModal, setShowPolicyModal] = useState<boolean>(false);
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
  const [showReportsModal, setShowReportsModal] = useState<boolean>(false);
  const [reportsData, setReportsData] = useState<any>(null);

  const [waitingRows, setWaitingRows] = useState<any[]>([]);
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

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectedPatientId = selectedVisit?.patientId || selectedVisit?.patient?.id || "";

  const fetchActiveVisits = async () => {
    setLoading(true);
    try {
      const [visitsResult, dashboardResult] = await Promise.allSettled([
        api.get("/visits", { params: { status: "OPEN", limit: 500 } }),
        api.get("/nursing-notes/dashboard", {
          params: {
            assignmentScope,
            departmentContext: departmentFilter !== "ALL" ? departmentFilter : undefined,
          },
        }),
      ]);
      const rows = visitsResult.status === "fulfilled" ? rowsFromResponse(visitsResult.value.data) : [];
      const dashboard = dashboardResult.status === "fulfilled" ? unwrapObject(dashboardResult.value.data) : {};
      setActiveVisits(rows);
      setDashboardData(dashboard);
      setDashboardSummary(dashboard?.summary || {});
      setSelectedVisit((current: any) => {
        if (current && rows.some((row: any) => row.id === current.id)) return current;
        return rows[0] || null;
      });
      if (visitsResult.status === "rejected" || dashboardResult.status === "rejected") {
        setNotice("Some Nursing data could not be refreshed. Existing records remain available.");
      }
    } catch {
      setActiveVisits([]);
      setDashboardData({});
      setDashboardSummary({});
      setNotice("Nursing worklist could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  const fetchSelectedPatientData = async () => {
    if (!selectedVisit?.id) return;
    try {
      const [boardRes, prescriptionRes, medAdminRes, vipRes, recRes] = await Promise.all([
        selectedPatientId
          ? api.get(`/nursing-notes/patient/${selectedPatientId}/board`).catch(() => ({ data: null }))
          : Promise.resolve({ data: null }),
        api.get(`/prescriptions/visit/${selectedVisit.id}`).catch(() => ({ data: [] })),
        api.get(`/medication-administration/visit/${selectedVisit.id}`).catch(() => ({ data: [] })),
        api.get(`/medication-administration/vip-score/${selectedVisit.id}`).catch(() => ({ data: [] })),
        selectedPatientId
          ? api.get(`/medication-administration/reconciliation/patient/${selectedPatientId}`).catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
      ]);
      setPatientBoard(unwrapObject(boardRes.data));
      setPrescriptions(rowsFromResponse(prescriptionRes.data));
      setAdministered(rowsFromResponse(medAdminRes.data));
      setVipScores(rowsFromResponse(vipRes.data));
      setReconciliationList(rowsFromResponse(recRes.data));
    } catch {
      setPatientBoard(null);
      setPrescriptions([]);
      setAdministered([]);
      setVipScores([]);
      setReconciliationList([]);
    }
  };

  useEffect(() => {
    void fetchActiveVisits();
  }, [assignmentScope, departmentFilter]);

  useEffect(() => {
    void fetchSelectedPatientData();
  }, [selectedVisit?.id, selectedPatientId]);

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
      setWorkflowLoading(true);
      api
        .get("/queue/board", { params: { departmentId: "NURSING" } })
        .then((response) => setWaitingRows(rowsFromResponse(response.data)))
        .catch(() => {
          setWaitingRows([]);
          setNotice("Nursing waiting list could not be loaded.");
        })
        .finally(() => setWorkflowLoading(false));
    };
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    return () => {
      window.removeEventListener("hmis:nursing-sidebar-action", handleSidebarAction);
      window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
    };
  }, []);

  const assignmentMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const item of dashboardData?.activeAssignments || []) {
      if (item?.patientId) map.set(item.patientId, item);
    }
    return map;
  }, [dashboardData]);

  const filteredVisits = useMemo(() => {
    return activeVisits.filter((visit) => {
      const pid = visit?.patientId || visit?.patient?.id;
      const assigned = pid ? assignmentMap.get(pid) : null;
      if (assignmentScope === "UNASSIGNED" && assigned) return false;
      if (departmentFilter !== "ALL") {
        const vt = String(visit?.visitType || "").toUpperCase();
        if (departmentFilter === "EMERGENCY" && !vt.includes("EMER")) return false;
        if (departmentFilter === "INPATIENT" && !vt.includes("INPATIENT") && !vt.includes("IPD")) return false;
        if (departmentFilter === "OPD" && vt !== "OPD" && vt !== "NURSING") return false;
        if (departmentFilter === "MATERNITY" && !vt.includes("MATERN")) return false;
        if (departmentFilter === "NICU" && !vt.includes("NICU")) return false;
        if (departmentFilter === "THEATRE" && !vt.includes("THEATRE") && !vt.includes("OT")) return false;
      }
      return `${patientName(visit)} ${patientMrn(visit)} ${visit?.visitType || ""} ${visit?.status || ""} ${assigned?.assignedToNurseName || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    });
  }, [activeVisits, assignmentMap, assignmentScope, departmentFilter, search]);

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

  const nursingStats = [
    { label: "Active Patients", value: statValue("assignedPatients", activeVisits.length), color: "#1e3a8a" },
    { label: "Assigned / Unassigned", value: `${statValue("activeAssignmentsCount")} / ${statValue("unassignedAdmissionsCount")}`, color: "#0b7a73" },
    { label: "Pending Medication", value: statValue("pendingMedicationCount", prescriptions.length), color: "#f59e0b" },
    { label: "Overdue Obs", value: statValue("overdueObservationsCount"), color: "#dc2626" },
    { label: "Open Escalations", value: statValue("openEscalationCount"), color: "#991b1b" },
    { label: "Handovers Pending Ack", value: statValue("pendingHandoverAckCount"), color: "#7c3aed" },
    { label: "Tasks Overdue", value: statValue("overdueTaskCount"), color: "#b45309" },
    { label: "Active Isolations", value: statValue("activeIsolationCount"), color: "#0f766e" },
  ];

  const refreshAll = async () => {
    await fetchActiveVisits();
    await fetchSelectedPatientData();
  };

  const requireVisit = () => {
    if (!selectedVisit?.id) {
      setNotice("Select a patient before recording nursing care.");
      return false;
    }
    return true;
  };

  const openPolicyModal = async () => {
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
      setNotice(error?.response?.data?.message || "Failed to update nursing policy.");
    } finally {
      setSaving("");
    }
  };

  const openReportsModal = async () => {
    setShowReportsModal(true);
    try {
      const res = await api.get("/nursing-notes/reports");
      setReportsData(unwrapObject(res.data));
    } catch {
      setNotice("Could not load nursing operational reports.");
    }
  };

  const submitAssignment = async () => {
    if (!requireVisit()) return;
    if (!assignNurseName.trim()) return setNotice("Enter the assigned nurse name.");
    setSaving("assign");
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
      setNotice(error?.response?.data?.message || "Assignment could not be saved.");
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
    if (!escSummary.trim()) return setNotice("Enter escalation clinical summary.");
    setSaving("escalate");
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
      setNotice(error?.response?.data?.message || "Escalation could not be logged.");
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
      setNotice("Select a registered patient before adding them to the Nursing queue.");
      return;
    }
    setSaving("queue-patient");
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
      setNotice(error?.response?.data?.message || "Patient could not be queued.");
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
      return setNotice("Enter the nursing assessment history before saving.");
    }
    setSaving(`assessment-${status}`);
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Nursing assessment could not be saved.");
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
    if (!amendAssessmentReason.trim()) return setNotice("Amendment reason is required.");
    setSaving("amend-assessment");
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
      setNotice(error?.response?.data?.message || "Could not amend assessment.");
    } finally {
      setSaving("");
    }
  };

  const saveVitals = async () => {
    if (!requireVisit()) return;
    if (!vitals.temperature && !vitals.bloodPressure && !vitals.pulseRate && !vitals.oxygenSaturation) {
      setNotice("Record at least temperature, blood pressure, pulse, or oxygen saturation.");
      return;
    }
    setSaving("vitals");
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Vitals could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const submitAmendVital = async () => {
    if (!amendVitalTarget?.id) return;
    if (!amendVitalReason.trim()) return setNotice("Amendment reason is required.");
    setSaving("amend-vital");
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
      setNotice(error?.response?.data?.message || "Could not amend vital sign.");
    } finally {
      setSaving("");
    }
  };

  const saveCarePlan = async () => {
    if (!requireVisit()) return;
    if (!carePlan.nursingDiagnosis.trim() || !carePlan.intervention.trim()) {
      return setNotice("Enter the nursing problem and planned intervention.");
    }
    setSaving("care-plan");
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Care plan could not be saved.");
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

  const administerDose = async (prescription: any, slot: string) => {
    if (!requireVisit()) return;
    if (marStatus !== "GIVEN" && !marReason.trim()) {
      setNotice("A reason is required when a medication is not given (held, refused, omitted, or missed).");
      return;
    }
    if (isHighAlert && !witnessNurseName.trim()) {
      setNotice("Dual-nurse witness name is required for high-alert medications.");
      return;
    }
    const dayStamp = new Date().toISOString().slice(0, 10);
    setSaving(`${prescription.id}-${slot}`);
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
        idempotencyKey: `mar-${selectedVisit.id}-${prescription.id}-${slot}-${marStatus}-${dayStamp}`,
        notes: [
          `Status: ${marStatus}`,
          `Scheduled: ${slot}`,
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
      setNotice(`${prescription.drugName || prescription.medication || "Medication"} recorded as ${marStatus.toLowerCase()}.`);
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Medication administration could not be recorded.");
    } finally {
      setSaving("");
    }
  };

  const submitAmendMar = async () => {
    if (!amendMarTarget?.id) return;
    if (!amendMarReason.trim()) return setNotice("Reason is required to amend MAR.");
    setSaving("amend-mar");
    try {
      await api.post(`/medication-administration/${amendMarTarget.id}/amend`, {
        reason: amendMarReason.trim(),
      });
      setAmendMarTarget(null);
      setAmendMarReason("");
      setNotice("MAR record amended with audit trail.");
      await refreshAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to amend MAR entry.");
    } finally {
      setSaving("");
    }
  };

  const submitPrnReassessment = async () => {
    if (!selectedAdminForReassess?.id) return;
    setSaving("prn-reassess");
    try {
      await api.post(`/medication-administration/${selectedAdminForReassess.id}/reassess`, {
        postScore: Number(reassessPostScore),
        effectivenessOutcome: reassessOutcome,
        adverseEffects: reassessAdverse || undefined,
        notes: `Post-administration reassessment score: ${reassessPostScore}/10 (${reassessOutcome})`,
      });
      setNotice("PRN effectiveness reassessment recorded.");
      setSelectedAdminForReassess(null);
      await refreshAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to record PRN reassessment.");
    } finally {
      setSaving("");
    }
  };

  const submitVipScore = async () => {
    if (!requireVisit()) return;
    setSaving("vip-score");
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
      await refreshAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to record VIP score.");
    } finally {
      setSaving("");
    }
  };

  const handleAddRecMed = () => {
    if (!recMedName.trim() || !recDose.trim()) {
      setNotice("Medication name and dose are required.");
      return;
    }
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
    setNotice("Medication added to reconciliation worklist.");
  };

  const submitMedReconciliation = async () => {
    if (!requireVisit()) return;
    if (recMeds.length === 0) {
      setNotice("Add at least one medication to the reconciliation worklist.");
      return;
    }
    setSaving("med-rec");
    try {
      await api.post("/medication-administration/reconciliation", {
        patientId: selectedPatientId,
        encounterId: selectedVisit.id,
        source: recSource,
        medications: recMeds,
      });
      setNotice("Medication reconciliation recorded successfully.");
      setRecMeds([]);
      await refreshAll();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to record medication reconciliation.");
    } finally {
      setSaving("");
    }
  };

  const saveHandover = async () => {
    if (!requireVisit()) return;
    if (!handover.incomingNurseName.trim()) return setNotice("Enter the incoming nurse name.");
    setSaving("handover");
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Shift handover could not be saved.");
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Fluid balance could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveWoundCare = async () => {
    if (!requireVisit()) return;
    if (!wound.site.trim()) return setNotice("Enter the wound site.");
    setSaving("wound");
    try {
      await api.post("/nursing-notes/wound-care", {
        visitId: selectedVisit.id,
        patientId: selectedPatientId,
        ...wound,
      });
      setNotice(wound.infectionConcern ? "Wound care logged and infection escalation raised." : "Wound care assessment saved.");
      setWound(emptyWound);
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Wound care could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveBraden = async () => {
    if (!requireVisit()) return;
    setSaving("braden");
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Braden assessment could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveFallsRisk = async () => {
    if (!requireVisit()) return;
    setSaving("falls");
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Falls risk could not be saved.");
    } finally {
      setSaving("");
    }
  };

  const saveTask = async () => {
    if (!requireVisit()) return;
    if (!task.title.trim() || !task.details.trim()) {
      setNotice("Enter a task title and task details.");
      return;
    }
    setSaving("task");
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
      setNotice("Nursing task created and added to the worklist.");
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Nursing task could not be created.");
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
      setNotice("Describe the safety incident before saving.");
      return;
    }
    setSaving("incident");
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
      setNotice("Safety incident recorded and routed for review.");
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Safety incident could not be recorded.");
    } finally {
      setSaving("");
    }
  };

  const saveDischargePrep = async () => {
    if (!requireVisit()) return;
    setSaving("discharge");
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
      await refreshAll();
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "Discharge preparation could not be saved.");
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

  return (
    <div className="nursing-view nursing-qa-view">
      <div className="pv-header">
        <div>
          <h1 className="pv-title">Nursing Station</h1>
          <p className="pv-subtitle">
            Unified nursing care workspace: assignments, multi-setting assessments, vitals, MAR, handover, wounds, and escalations.
          </p>
        </div>
        <div className="nursing-header-actions">
          <button
            type="button"
            className="nursing-secondary-btn"
            style={{ borderRadius: "0px", background: "#1d4ed8", borderColor: "#1d4ed8" }}
            onClick={() => setShowAssignModal(true)}
          >
            <UserPlus size={15} /> Assign Nurse
          </button>
          <button
            type="button"
            className="nursing-secondary-btn"
            style={{ borderRadius: "0px", background: "#b91c1c", borderColor: "#b91c1c" }}
            onClick={() => setShowEscalateModal(true)}
          >
            <AlertTriangle size={15} /> Escalate Concern
          </button>
          <button
            type="button"
            className="nursing-secondary-btn"
            style={{ borderRadius: "0px", background: "#059669", color: "white", borderColor: "#059669" }}
            onClick={() => setShowOrdersWorklist(true)}
          >
            <Layers size={15} /> Orders Worklist
          </button>
          <button
            type="button"
            className="nursing-secondary-btn"
            style={{ borderRadius: "0px", background: "#334155", borderColor: "#334155" }}
            onClick={() => void openReportsModal()}
          >
            <BarChart3 size={15} /> Reports
          </button>
          <button
            type="button"
            className="nursing-secondary-btn"
            style={{ borderRadius: "0px", background: "#0f172a", borderColor: "#0f172a" }}
            onClick={() => void openPolicyModal()}
          >
            <Settings size={15} /> Policy
          </button>
          <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={refreshAll}>
            <RefreshCw size={15} /> Refresh
          </button>
          <ModuleReferenceForms
            moduleKey="nursing"
            moduleTitle="Nursing Station"
            onSaved={refreshAll}
            excludeFormNames={[
              "Nursing Handover Form",
              "Fluid Balance Chart",
              "Pressure Injury Braden Scale Form",
            ]}
          />
        </div>
      </div>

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
          style={{ borderRadius: "0px" }}
        >
          <div>
            <strong>Nursing</strong>
            <span>{notice}</span>
          </div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")}>
            x
          </button>
        </div>
      ) : null}

      {/* Scope & Department Filter Strip */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          alignItems: "center",
          padding: "10px 14px",
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "0px",
        }}
      >
        <strong style={{ fontSize: "12px", color: "#0f172a" }}>Worklist Scope:</strong>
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
            onClick={() => setAssignmentScope(scopeKey)}
            style={{
              padding: "5px 12px",
              fontSize: "12px",
              fontWeight: 600,
              borderRadius: "0px",
              border: "1px solid #0b7a73",
              background: assignmentScope === scopeKey ? "#0b7a73" : "#ffffff",
              color: assignmentScope === scopeKey ? "#ffffff" : "#0b7a73",
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>Care Setting:</span>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            style={{ padding: "5px 10px", borderRadius: "0px", border: "1px solid #cbd5e1", fontSize: "12px" }}
          >
            {DEPARTMENT_CONTEXTS.map((ctx) => (
              <option key={ctx.value} value={ctx.value}>
                {ctx.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Existing Sidebar Workflow Popups */}
      {workflowPopup ? (
        <div className="module-form-overlay nursing-workflow-backdrop" role="presentation" onClick={() => setWorkflowPopup("")}>
          <section className="module-form-panel nursing-workflow-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="module-form-header nursing-workflow-header">
              <div className="module-form-heading">
                <div className="module-form-icon"><X size={17} /></div>
                <div>
                  <div className="module-form-kicker">NURSING WORKFLOW</div>
                  <h2 className="module-form-title">{workflowPopup === "monitor" ? "Monitor Patient" : workflowPopup === "waiting" ? "Open Waiting List" : "Queue Patient"}</h2>
                  <p className="module-form-desc">{workflowPopup === "monitor" ? "Select a patient to open the nursing worklist." : workflowPopup === "waiting" ? "Patients currently queued to the Nursing service point." : "Route a registered patient to the Nursing queue."}</p>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setWorkflowPopup("")} aria-label="Close workflow popup"><X size={17} /></button>
            </div>
            <div className="module-form-body nursing-workflow-body">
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
                    <p className="nursing-workflow-note">No active patients were returned.</p>
                  )}
                </div>
              ) : null}
              {workflowPopup === "waiting" ? (
                <div className="nursing-workflow-list">
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px", padding: "8px 12px", background: "#f1f5f9", borderRadius: "0px" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#334155" }}>Check-in date:</span>
                    <input
                      type="date"
                      value={waitingCheckInDate}
                      onChange={(e) => setWaitingCheckInDate(e.target.value)}
                      style={{ padding: "4px 8px", fontSize: "0.8rem", border: "1px solid #cbd5e1", borderRadius: "0px", background: "#ffffff" }}
                    />
                    <button
                      type="button"
                      className="nursing-secondary-btn"
                      style={{ marginLeft: "auto", padding: "4px 10px", fontSize: "0.75rem", borderRadius: "0px" }}
                      onClick={() => {
                        setWorkflowLoading(true);
                        api
                          .get("/queue/board", { params: { departmentId: "NURSING" } })
                          .then((res) => setWaitingRows(rowsFromResponse(res.data)))
                          .catch(() => setWaitingRows([]))
                          .finally(() => setWorkflowLoading(false));
                      }}
                    >
                      <RefreshCw size={12} /> Refresh
                    </button>
                  </div>
                  {workflowLoading ? (
                    <p className="nursing-workflow-note">Loading waiting list...</p>
                  ) : waitingRows.length ? (
                    waitingRows.map((row, index) => (
                      <div key={row.id || row.tokenId || row.tokenNumber || index} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderBottom: "1px solid #e2e8f0", gap: "12px" }}>
                        <button
                          type="button"
                          style={{ background: "none", border: "none", textAlign: "left", cursor: "pointer", flex: 1 }}
                          onClick={() => {
                            const visit = activeVisits.find((v) => (v?.patientId || v?.patient?.id) === row.patientId);
                            if (visit) setSelectedVisit(visit);
                            setWorkflowPopup("");
                          }}
                        >
                          <strong>{row.patientName || row.name || row.patientCode || row.patientId || "Patient"}</strong>
                          <span style={{ display: "block", fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                            Token: {row.tokenNumber || row.token || "-"} · Priority: {row.priority || "NORMAL"} · Status: {row.status || "WAITING"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="nursing-action-btn"
                          style={{
                            padding: "6px 12px",
                            fontSize: "0.75rem",
                            background: String(row.status || "").toUpperCase() === "IN_SERVICE" ? "#475569" : "#059669",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "0px",
                            cursor: "pointer",
                          }}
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
                <form className="module-form-content nursing-workflow-form" onSubmit={queueSelectedPatient}>
                  <div className="module-form-grid">
                    <label className="module-form-field">
                      <span className="form-label">Registered patient</span>
                      <select className="module-form-input" value={queuePatientId} onChange={(event) => setQueuePatientId(event.target.value)} required>
                        <option value="">Select a patient</option>
                        {patientOptions.map((patient) => (
                          <option key={patient.id} value={patient.id}>
                            {patient.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="module-form-footer">
                    <button type="button" className="form-btn form-btn-cancel" onClick={() => setWorkflowPopup("")}>Cancel</button>
                    <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving === "queue-patient"}>{saving === "queue-patient" ? "Queueing..." : "Queue Patient"}</button>
                  </div>
                </form>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}

      {/* KPI Cards */}
      <div className="pv-stats nursing-stats-grid">
        {nursingStats.map((stat) => (
          <div key={stat.label} className="pv-stat-card" style={{ borderLeftColor: stat.color, borderRadius: "0px" }}>
            <p className="pv-stat-label">{stat.label}</p>
            <p className="pv-stat-value">{loading ? "..." : stat.value}</p>
          </div>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="nursing-layout nursing-qa-layout">
        <section className="nursing-worklist" style={{ borderRadius: "0px" }}>
          <div className="pv-search-bar">
            <div className="pv-search-wrap">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="pv-search"
                placeholder="Search patient, MRN, visit, assigned nurse..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{ borderRadius: "0px" }}
              />
            </div>
          </div>

          <div className="pv-table-wrap">
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>MRN</th>
                  <th>Setting</th>
                  <th>Assigned Nurse</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="pv-empty">
                      Loading nursing worklist...
                    </td>
                  </tr>
                ) : filteredVisits.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="pv-empty">
                      No active patients in current scope.
                    </td>
                  </tr>
                ) : (
                  filteredVisits.map((visit) => {
                    const pid = visit?.patientId || visit?.patient?.id;
                    const assigned = pid ? assignmentMap.get(pid) : null;
                    return (
                      <tr
                        key={visit.id}
                        className={selectedVisit?.id === visit.id ? "nursing-selected-row" : ""}
                        onClick={() => setSelectedVisit(visit)}
                      >
                        <td className="pv-name">{patientName(visit)}</td>
                        <td>{patientMrn(visit)}</td>
                        <td>{visit.visitType || "OPD"}</td>
                        <td>
                          <span className="pv-badge" style={{ borderRadius: "0px" }}>
                            {assigned?.assignedToNurseName || "Unassigned"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {selectedVisit ? (
            <div className="nursing-patient-snapshot" style={{ borderRadius: "0px" }}>
              <strong>{patientName(selectedVisit)}</strong>
              <span>
                {patientMrn(selectedVisit)} | {selectedVisit.patient?.gender || "Gender N/A"} | DOB{" "}
                {selectedVisit.patient?.dateOfBirth ? new Date(selectedVisit.patient.dateOfBirth).toLocaleDateString() : "N/A"}
              </span>
              <small>
                Notes: {patientBoard?.visits?.[0]?.nursingNotes?.length || 0} | Open tasks:{" "}
                {patientBoard?.tasks?.filter((t: any) => !["COMPLETED", "CANCELLED"].includes(String(t.status || "").toUpperCase())).length || 0} |
                Fluid Net: {patientBoard?.ioBalanceSummary?.netBalanceMl ?? 0} ml
              </small>
            </div>
          ) : null}
        </section>

        <section className="nursing-care-panel" style={{ borderRadius: "0px" }}>
          <div className="nursing-care-header">
            <div>
              <span>Selected Patient</span>
              <strong>{selectedVisit ? `${patientName(selectedVisit)} | ${patientMrn(selectedVisit)}` : "No patient selected"}</strong>
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              {selectedAssignment ? (
                <span style={{ fontSize: "12px", padding: "4px 8px", background: "#ecfdf5", border: "1px solid #059669", color: "#065f46" }}>
                  RN: {selectedAssignment.assignedToNurseName} ({selectedAssignment.shiftName})
                  <button
                    type="button"
                    onClick={() => void releasePatientAssignment(selectedAssignment.assignmentId)}
                    style={{ marginLeft: "8px", background: "none", border: "none", color: "#dc2626", fontWeight: 700, cursor: "pointer" }}
                  >
                    Release
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAssignModal(true)}
                  style={{ padding: "4px 10px", fontSize: "12px", background: "#eff6ff", border: "1px solid #1d4ed8", color: "#1d4ed8", borderRadius: "0px", cursor: "pointer" }}
                >
                  + Assign Nurse
                </button>
              )}
              <span className="pv-badge" style={{ borderRadius: "0px" }}>{selectedVisit?.visitType || "Nursing"}</span>
            </div>
          </div>

          {/* Clinical Safety Alert Strip: Allergies, IPC Isolation, Overdue Observations */}
          {(selectedAllergies.length > 0 || selectedVisit?.patient?.allergies || selectedIsolations.length > 0 || overdueMatch) ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
              {(selectedAllergies.length > 0 || selectedVisit?.patient?.allergies) ? (
                <div style={{ padding: "6px 12px", background: "#fef2f2", border: "1px solid #dc2626", color: "#991b1b", fontSize: "12px", fontWeight: 700 }}>
                  ALLERGY ALERT:{" "}
                  {selectedAllergies.length > 0
                    ? selectedAllergies.map((a: any) => `${a.allergenName} (${a.severity})`).join(", ")
                    : selectedVisit?.patient?.allergies}
                </div>
              ) : null}
              {selectedIsolations.map((iso: any) => (
                <div key={iso.id} style={{ padding: "6px 12px", background: "#fffbeb", border: "1px solid #d97706", color: "#92400e", fontSize: "12px", fontWeight: 700 }}>
                  IPC ISOLATION ({iso.precautionType}): {iso.organism || iso.reason} · PPE: {(iso.ppeRequired || []).join(", ")}
                </div>
              ))}
              {overdueMatch ? (
                <div style={{ padding: "6px 12px", background: "#fff1f2", border: "1px solid #e11d48", color: "#881337", fontSize: "12px", fontWeight: 700 }}>
                  OVERDUE OBSERVATION: {overdueMatch.minutesSinceLastVital} min since last vitals (Policy: {overdueMatch.policyIntervalMinutes} min)
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="nursing-tabs">
            {PRIMARY_TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                className={activeTab === key ? "active" : ""}
                style={{ borderRadius: "0px" }}
                onClick={() => setActiveTab(key)}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          <div className="nursing-workspace">
            {/* TAB 1: STRUCTURED ASSESSMENTS */}
            {activeTab === "assessment" ? (
              <div className="nursing-clinical-card nursing-assessment-card" style={{ borderRadius: "0px" }}>
                <div className="nursing-assessment-heading">
                  <h3 className="form-title"><ClipboardCheck size={18} /> Structured Nursing Assessment</h3>
                  <p>Multi-setting assessments support Draft, Submitted, Finalized (locked), and Audited Amendment states.</p>
                </div>
                <div className="nursing-form-grid">
                  <label>
                    <span>Care Setting Template</span>
                    <select
                      value={assessment.departmentContext}
                      onChange={(e) => setAssessment({ ...assessment, departmentContext: e.target.value })}
                    >
                      {DEPARTMENT_CONTEXTS.filter((d) => d.value !== "ALL").map((d) => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Mobility</span>
                    <select value={assessment.mobilityStatus} onChange={(e) => setAssessment({ ...assessment, mobilityStatus: e.target.value })}><option>Independent</option><option>Assisted</option><option>Dependent</option><option>Bedbound</option></select>
                  </label>
                  <label>
                    <span>Self-care</span>
                    <select value={assessment.selfCareAbility} onChange={(e) => setAssessment({ ...assessment, selfCareAbility: e.target.value })}><option>Independent</option><option>Needs help</option><option>Fully dependent</option></select>
                  </label>
                  <label>
                    <span>Nutrition</span>
                    <select value={assessment.nutritionalStatus} onChange={(e) => setAssessment({ ...assessment, nutritionalStatus: e.target.value })}><option>Adequate</option><option>At risk</option><option>Malnourished</option></select>
                  </label>
                  <label>
                    <span>Skin integrity</span>
                    <select value={assessment.skinIntegrity} onChange={(e) => setAssessment({ ...assessment, skinIntegrity: e.target.value })}><option>Intact</option><option>Redness</option><option>Wound</option><option>Pressure injury</option></select>
                  </label>
                  <label>
                    <span>Fall risk</span>
                    <select value={assessment.fallRisk} onChange={(e) => setAssessment({ ...assessment, fallRisk: e.target.value })}><option>Low</option><option>Moderate</option><option>High</option></select>
                  </label>
                  <label>
                    <span>Psychological status</span>
                    <input value={assessment.psychologicalStatus} onChange={(e) => setAssessment({ ...assessment, psychologicalStatus: e.target.value })} placeholder="Mood, anxiety, orientation" />
                  </label>
                  <label className="wide">
                    <span>Nursing clinical history & findings</span>
                    <textarea value={assessment.nursingHistory} onChange={(e) => setAssessment({ ...assessment, nursingHistory: e.target.value })} placeholder="Document functional, respiratory, cardiovascular, wound, or postpartum/neonatal observations..." />
                  </label>
                </div>
                <div className="nursing-card-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button className="nursing-secondary-btn" style={{ borderRadius: "0px", background: "#475569", borderColor: "#475569" }} type="button" onClick={() => void saveAssessmentWithStatus("DRAFT")} disabled={Boolean(saving)}>
                    Save Draft
                  </button>
                  <button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={() => void saveAssessmentWithStatus("SUBMITTED")} disabled={Boolean(saving)}>
                    <Save size={15} /> Submit Assessment
                  </button>
                  <button className="nursing-action-btn" style={{ borderRadius: "0px", background: "#059669" }} type="button" onClick={() => void saveAssessmentWithStatus("FINALIZED")} disabled={Boolean(saving)}>
                    <CheckCircle2 size={15} /> Finalize & Lock
                  </button>
                </div>

                {/* Assessments Lifecycle List */}
                <div style={{ marginTop: "16px" }}>
                  <h4 style={{ marginBottom: "8px", fontSize: "13px" }}>Recorded Assessments ({patientBoard?.assessments?.length || 0})</h4>
                  {(patientBoard?.assessments || []).slice(0, 6).map((item: any) => (
                    <div key={item.assessmentId} style={{ padding: "10px", border: "1px solid #cbd5e1", marginBottom: "8px", background: "#f8fafc", borderRadius: "0px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                        <strong style={{ fontSize: "12px" }}>{item.templateLabel} ({item.departmentContext}) — [{item.status}]</strong>
                        <div style={{ display: "flex", gap: "6px" }}>
                          {item.status === "DRAFT" ? (
                            <button type="button" onClick={() => void transitionAssessment(item.assessmentId, "submit")} style={{ padding: "3px 8px", fontSize: "11px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                              Submit
                            </button>
                          ) : null}
                          {item.status === "SUBMITTED" || item.status === "DRAFT" ? (
                            <button type="button" onClick={() => void transitionAssessment(item.assessmentId, "finalize")} style={{ padding: "3px 8px", fontSize: "11px", background: "#059669", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                              Finalize
                            </button>
                          ) : null}
                          {(item.status === "FINALIZED" || item.status === "AMENDED") ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAmendAssessmentTarget(item);
                                setAmendAssessmentSummary(item.nursingHistory || item.summary || "");
                              }}
                              style={{ padding: "3px 8px", fontSize: "11px", background: "#d97706", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}
                            >
                              Amend (Audited)
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#334155" }}>{item.nursingHistory || item.summary}</p>
                      <small style={{ color: "#64748b", fontSize: "11px" }}>
                        By {item.authorName} · {formatDateTime(item.recordedAt)}
                        {item.amendmentHistory?.length ? ` · ${item.amendmentHistory.length} amendment(s)` : ""}
                      </small>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* TAB 2: VITALS & POLICY ALERTS */}
            {activeTab === "vitals" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><AlertTriangle size={18} /> Vital Signs & Policy Early Warning</h3>
                <p className="nursing-form-help">Evaluates recorded vitals against facility Nursing Policy thresholds and auto-triggers escalations when breached.</p>
                <div className="nursing-form-grid">
                  <label><span>Temperature °C</span><input type="number" step="0.1" value={vitals.temperature} onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })} placeholder="36.8" /></label>
                  <label><span>Blood pressure</span><input value={vitals.bloodPressure} onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })} placeholder="120/80" /></label>
                  <label><span>Pulse / heart rate</span><input type="number" value={vitals.pulseRate} onChange={(e) => setVitals({ ...vitals, pulseRate: e.target.value })} /></label>
                  <label><span>Respiratory rate</span><input type="number" value={vitals.respiratoryRate} onChange={(e) => setVitals({ ...vitals, respiratoryRate: e.target.value })} /></label>
                  <label><span>Oxygen saturation %</span><input type="number" min="0" max="100" value={vitals.oxygenSaturation} onChange={(e) => setVitals({ ...vitals, oxygenSaturation: e.target.value })} /></label>
                  <label><span>Pain score (0–10)</span><input type="number" min="0" max="10" value={vitals.painScore} onChange={(e) => setVitals({ ...vitals, painScore: e.target.value })} /></label>
                  <label><span>Consciousness</span><select value={vitals.consciousness} onChange={(e) => setVitals({ ...vitals, consciousness: e.target.value })}><option>Alert</option><option>Confused</option><option>Drowsy</option><option>Unresponsive</option></select></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveVitals} disabled={saving === "vitals"}><Save size={15} /> {saving === "vitals" ? "Saving..." : "Save Vitals"}</button></div>

                <div style={{ marginTop: "16px" }}>
                  <h4 style={{ marginBottom: "8px", fontSize: "13px" }}>Recent Observations</h4>
                  {(patientBoard?.visits?.[0]?.vitals || []).slice(0, 6).map((v: any) => (
                    <div key={v.id} style={{ padding: "8px 10px", border: "1px solid #cbd5e1", marginBottom: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", borderRadius: "0px" }}>
                      <div>
                        <strong>BP {v.bloodPressure || "-"}</strong> · Temp {v.temperatureC ?? v.temperature ?? "-"}°C · HR {v.pulseBpm ?? v.pulseRate ?? "-"} · SpO2 {v.spo2Percent ?? v.oxygenSaturation ?? "-"}%
                        <div style={{ fontSize: "11px", color: "#64748b" }}>{formatDateTime(v.recordedAt)} · By {v.recordedBy || "Clinician"}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAmendVitalTarget(v);
                          setAmendVitalTemp(String(v.temperatureC ?? v.temperature ?? ""));
                          setAmendVitalBp(String(v.bloodPressure || ""));
                        }}
                        style={{ padding: "4px 8px", fontSize: "11px", border: "1px solid #d97706", color: "#d97706", background: "#fff", borderRadius: "0px", cursor: "pointer" }}
                      >
                        Amend
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* TAB 3: CARE PLANS WITH LIFECYCLE */}
            {activeTab === "care-plan" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><ClipboardList size={18} /> Care Plan Management</h3>
                <div className="nursing-form-grid">
                  <label className="wide"><span>Nursing problem</span><input value={carePlan.nursingDiagnosis} onChange={(e) => setCarePlan({ ...carePlan, nursingDiagnosis: e.target.value })} placeholder="e.g. Impaired gas exchange / Post-op mobility deficit" /></label>
                  <label className="wide"><span>Goal</span><input value={carePlan.careGoal} onChange={(e) => setCarePlan({ ...carePlan, careGoal: e.target.value })} placeholder="Expected nursing outcome" /></label>
                  <label className="wide"><span>Interventions</span><textarea value={carePlan.intervention} onChange={(e) => setCarePlan({ ...carePlan, intervention: e.target.value })} placeholder="Specific planned nursing interventions..." /></label>
                  <label><span>Evaluation</span><select value={carePlan.evaluation} onChange={(e) => setCarePlan({ ...carePlan, evaluation: e.target.value })}><option>ONGOING</option><option>IMPROVING</option><option>RESOLVED</option><option>ESCALATE</option></select></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveCarePlan} disabled={saving === "care-plan"}><Save size={15} /> {saving === "care-plan" ? "Saving..." : "Save Care Plan"}</button></div>

                <div style={{ marginTop: "16px" }}>
                  <h4 style={{ marginBottom: "8px", fontSize: "13px" }}>Patient Care Plans ({patientBoard?.carePlans?.length || 0})</h4>
                  {(patientBoard?.carePlans || []).slice(0, 8).map((cp: any, idx: number) => {
                    const cpId = cp.carePlanId || idx;
                    const st = String(cp.status || "PLANNED").toUpperCase();
                    return (
                      <div key={cpId} style={{ padding: "10px", border: "1px solid #cbd5e1", marginBottom: "8px", background: "#f8fafc", borderRadius: "0px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                          <strong style={{ fontSize: "12px" }}>{cp.nursingDiagnosis} [{st}]</strong>
                          {cp.carePlanId && !["COMPLETED", "CANCELLED"].includes(st) ? (
                            <div style={{ display: "flex", gap: "6px" }}>
                              {st === "PLANNED" || st === "ASSIGNED" || st === "DEFERRED" ? (
                                <button type="button" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "STARTED")} style={{ padding: "3px 8px", fontSize: "11px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                                  Start
                                </button>
                              ) : null}
                              <button type="button" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "COMPLETED")} style={{ padding: "3px 8px", fontSize: "11px", background: "#059669", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                                Complete
                              </button>
                              <button type="button" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "DEFERRED", true)} style={{ padding: "3px 8px", fontSize: "11px", background: "#d97706", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                                Defer
                              </button>
                              <button type="button" onClick={() => void updateCarePlanLifecycle(cp.carePlanId, "CANCELLED", true)} style={{ padding: "3px 8px", fontSize: "11px", background: "#dc2626", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                                Cancel
                              </button>
                            </div>
                          ) : null}
                        </div>
                        <p style={{ margin: "4px 0 0", fontSize: "12px" }}>{cp.intervention}</p>
                        {cp.outcomeReason ? <small style={{ color: "#b45309", display: "block" }}>Reason: {cp.outcomeReason}</small> : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* TAB 4: MAR */}
            {activeTab === "mar" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><Pill size={18} /> Medication Administration Record (MAR)</h3>
                <div className="nursing-mar-controls">
                  <label className="nursing-inline-field">
                    <span>Administration status</span>
                    <select value={marStatus} onChange={(e) => setMarStatus(e.target.value)}>
                      <option value="GIVEN">Given</option>
                      <option value="HELD">Held / Withheld</option>
                      <option value="REFUSED">Refused</option>
                      <option value="OMITTED">Omitted</option>
                      <option value="MISSED">Missed</option>
                      <option value="DISCONTINUED">Discontinued</option>
                    </select>
                  </label>
                  <label className="nursing-inline-field"><span>Injection site / note</span><input value={doseSite} onChange={(e) => setDoseSite(e.target.value)} placeholder="e.g. Left deltoid" /></label>
                  {marStatus !== "GIVEN" ? (
                    <label className="nursing-inline-field nursing-mar-reason"><span>Exception reason (required)</span><input value={marReason} onChange={(e) => setMarReason(e.target.value)} placeholder="Document why the dose was not given" required /></label>
                  ) : null}
                  {selectedAllergies.length > 0 ? (
                    <label className="nursing-inline-field">
                      <span>Prescriber allergy override reason (if applicable)</span>
                      <input value={allergyOverrideReason} onChange={(e) => setAllergyOverrideReason(e.target.value)} placeholder="Only if MD approved despite allergy" />
                    </label>
                  ) : null}
                  <label className="nursing-inline-field"><span>PRN indication / note</span><input value={prnDetails} onChange={(e) => setPrnDetails(e.target.value)} placeholder="Indication, e.g. Post-op pain" /></label>
                  <label className="nursing-inline-field"><span>PRN baseline score (0-10)</span><input type="number" min="0" max="10" value={prnPreScore} onChange={(e) => setPrnPreScore(e.target.value)} style={{ width: "65px" }} /></label>
                  <label className="nursing-inline-field" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <input type="checkbox" checked={isHighAlert} onChange={(e) => setIsHighAlert(e.target.checked)} />
                    <span style={{ color: isHighAlert ? "#dc2626" : "inherit", fontWeight: isHighAlert ? "bold" : "normal" }}>High-Alert Drug</span>
                  </label>
                  {isHighAlert ? (
                    <label className="nursing-inline-field">
                      <span style={{ color: "#dc2626" }}>Dual witness RN name (required)</span>
                      <input value={witnessNurseName} onChange={(e) => setWitnessNurseName(e.target.value)} placeholder="Second RN verification signature" required />
                    </label>
                  ) : null}
                </div>
                <div className="nursing-mar-grid">
                  <div className="nursing-mar-grid-head">Medication</div>
                  {doseSlots.map((slot) => <div key={slot.key} className="nursing-mar-grid-head">{slot.label}</div>)}
                  {prescriptions.length === 0 ? (
                    <div className="nursing-empty-card nursing-mar-empty"><AlertTriangle className="nursing-empty-icon" /><p>No prescribed medicines found for this visit.</p></div>
                  ) : prescriptions.flatMap((prescription) => [
                    <div key={`${prescription.id}-name`} className="nursing-mar-drug-cell">
                      <strong>{prescription.drugName || prescription.medication || "Medication"}</strong>
                      <span>{prescription.dosage || prescription.dose || ""} {prescription.frequency || ""} · {prescription.status}</span>
                    </div>,
                    ...doseSlots.map((slot) => {
                      const status = doseStatus(prescription, slot.key);
                      return (
                        <button
                          key={`${prescription.id}-${slot.key}`}
                          type="button"
                          className={`nursing-mar-dose-cell is-${status}`}
                          style={{ borderRadius: "0px" }}
                          disabled={saving === `${prescription.id}-${slot.key}`}
                          onClick={() => void administerDose(prescription, slot.key)}
                        >
                          {saving === `${prescription.id}-${slot.key}` ? "Saving" : status === "given" ? "Recorded" : status === "missed" ? "Missed" : "Due"}
                        </button>
                      );
                    }),
                  ])}
                </div>

                {/* MAR History + PRN Reassessment + Amend */}
                <div className="nursing-form-section-title" style={{ marginTop: "20px" }}>Recorded Administrations & PRN Reassessment</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  {administered.slice(0, 8).map((adm) => (
                    <div key={adm.id} style={{ padding: "8px 12px", borderRadius: "0px", border: "1px solid #cbd5e1", background: "#fff", fontSize: "12px", minWidth: "240px" }}>
                      <strong>{adm.prescription?.medication || adm.prescription?.drugName || "Medication"}</strong>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>{formatDateTime(adm.administeredAt)}</div>
                      <div style={{ fontSize: "11px", color: "#334155", margin: "4px 0" }}>{adm.notes}</div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button type="button" onClick={() => setSelectedAdminForReassess(adm)} style={{ padding: "3px 8px", fontSize: "11px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                          PRN Reassess
                        </button>
                        <button type="button" onClick={() => setAmendMarTarget(adm)} style={{ padding: "3px 8px", fontSize: "11px", background: "#d97706", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                          Amend
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {selectedAdminForReassess ? (
                  <div style={{ marginTop: "12px", padding: "12px", background: "#f8fafc", borderRadius: "0px", border: "1px solid #e2e8f0" }}>
                    <h4 style={{ margin: "0 0 10px 0", fontSize: "13px" }}>Reassess {selectedAdminForReassess.prescription?.medication || "Medication"}</h4>
                    <div className="nursing-form-grid">
                      <label><span>Post-dose pain / symptom score (0-10)</span><input type="number" min="0" max="10" value={reassessPostScore} onChange={(e) => setReassessPostScore(e.target.value)} /></label>
                      <label>
                        <span>Clinical outcome</span>
                        <select value={reassessOutcome} onChange={(e) => setReassessOutcome(e.target.value)}>
                          <option value="EFFECTIVE">Effective</option>
                          <option value="PARTIALLY_EFFECTIVE">Partially Effective</option>
                          <option value="INEFFECTIVE">Ineffective</option>
                          <option value="ADVERSE_EVENT">Adverse Event</option>
                        </select>
                      </label>
                      <label className="wide"><span>Adverse effects / Observations</span><input value={reassessAdverse} onChange={(e) => setReassessAdverse(e.target.value)} placeholder="e.g. Nausea, hypotension, sedation" /></label>
                    </div>
                    <div className="nursing-card-actions" style={{ marginTop: "10px" }}>
                      <button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={submitPrnReassessment} disabled={saving === "prn-reassess"}>
                        <Save size={15} /> Save Reassessment
                      </button>
                      <button type="button" onClick={() => setSelectedAdminForReassess(null)} style={{ padding: "6px 12px", background: "transparent", border: "none", cursor: "pointer" }}>Cancel</button>
                    </div>
                  </div>
                ) : null}

                {/* VIP Score */}
                <div className="nursing-form-section-title" style={{ marginTop: "20px" }}>IV Cannula & VIP Score</div>
                <div className="nursing-form-grid">
                  <label><span>Cannula location</span><select value={vipForm.cannulaLocation} onChange={(e) => setVipForm({ ...vipForm, cannulaLocation: e.target.value })}><option>Right forearm</option><option>Left forearm</option><option>Right hand dorsum</option><option>Left hand dorsum</option><option>Central Line / PICC</option></select></label>
                  <label><span>VIP Score (0-5)</span><input type="number" min="0" max="5" value={vipForm.vipScore} onChange={(e) => setVipForm({ ...vipForm, vipScore: e.target.value })} /></label>
                  <label><span>Action Taken</span><input value={vipForm.actionTaken} onChange={(e) => setVipForm({ ...vipForm, actionTaken: e.target.value })} /></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={submitVipScore} disabled={saving === "vip-score"}>Save VIP Score</button></div>
                {vipScores.length > 0 ? <NursingRecentList title="Recent VIP Scores" rows={vipScores} primaryKey="cannulaLocation" secondaryKey="actionTaken" /> : null}
              </div>
            ) : null}

            {/* TAB 5: MED RECONCILIATION */}
            {activeTab === "reconciliation" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><FileText size={18} /> Medication Reconciliation</h3>
                <div className="nursing-form-grid">
                  <label>
                    <span>Reconciliation Event</span>
                    <select value={recSource} onChange={(e) => setRecSource(e.target.value)}>
                      <option value="ADMISSION">On Admission</option>
                      <option value="TRANSFER">Intra-Hospital Transfer</option>
                      <option value="DISCHARGE">At Discharge</option>
                      <option value="CLINICAL_REVIEW">Routine Review</option>
                    </select>
                  </label>
                  <label><span>Drug Name</span><input value={recMedName} onChange={(e) => setRecMedName(e.target.value)} placeholder="e.g. Metformin" /></label>
                  <label><span>Dose</span><input value={recDose} onChange={(e) => setRecDose(e.target.value)} placeholder="e.g. 500mg" /></label>
                  <label><span>Frequency</span><input value={recFreq} onChange={(e) => setRecFreq(e.target.value)} placeholder="e.g. BD" /></label>
                  <label>
                    <span>Action</span>
                    <select value={recStatus} onChange={(e) => setRecStatus(e.target.value as any)}>
                      <option value="CONTINUE">CONTINUE</option>
                      <option value="MODIFY">MODIFY DOSE/FREQ</option>
                      <option value="DISCONTINUE">DISCONTINUE</option>
                      <option value="NEW">NEWLY PRESCRIBED</option>
                    </select>
                  </label>
                  <label className="wide"><span>Clinical Reason</span><input value={recReason} onChange={(e) => setRecReason(e.target.value)} /></label>
                </div>
                <div className="nursing-card-actions" style={{ marginTop: "10px", display: "flex", gap: "8px" }}>
                  <button type="button" onClick={handleAddRecMed} style={{ padding: "6px 12px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer", fontSize: "12px", fontWeight: 600 }}>Add Medication</button>
                  <button type="button" onClick={submitMedReconciliation} disabled={saving === "med-rec" || recMeds.length === 0} style={{ padding: "6px 12px", background: "#059669", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer", fontSize: "12px", fontWeight: 600 }}>Save Reconciliation</button>
                </div>
                {recMeds.length > 0 ? (
                  <div style={{ marginTop: "12px", border: "1px solid #cbd5e1", borderRadius: "0px" }}>
                    {recMeds.map((m, idx) => (
                      <div key={idx} style={{ padding: "8px 12px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <span><strong>{m.name}</strong> - {m.dose} ({m.frequency}) [{m.status}]</span>
                        <button type="button" onClick={() => setRecMeds((p) => p.filter((_, i) => i !== idx))} style={{ color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>Remove</button>
                      </div>
                    ))}
                  </div>
                ) : null}
                <NursingRecentList title="Reconciliation History" rows={reconciliationList} primaryKey="source" secondaryKey="reconciledAt" />
              </div>
            ) : null}

            {/* TAB 6: SHIFT HANDOVER WITH ACKNOWLEDGEMENT */}
            {activeTab === "handover" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><Handshake size={18} /> Shift Handover & Accountability</h3>
                <div className="nursing-form-grid">
                  <label><span>Incoming nurse</span><input value={handover.incomingNurseName} onChange={(e) => setHandover({ ...handover, incomingNurseName: e.target.value })} placeholder="Incoming RN full name" /></label>
                  <label><span>Shift</span><select value={handover.shiftName} onChange={(e) => setHandover({ ...handover, shiftName: e.target.value })}><option value="DAY">DAY</option><option value="EVENING">EVENING</option><option value="NIGHT">NIGHT</option><option value="SHIFT_CHANGE">SHIFT_CHANGE</option></select></label>
                  <label className="wide"><span>Current clinical status</span><textarea value={handover.clinicalStatus} onChange={(e) => setHandover({ ...handover, clinicalStatus: e.target.value })} /></label>
                  <label className="wide"><span>Changes during shift</span><textarea value={handover.changes} onChange={(e) => setHandover({ ...handover, changes: e.target.value })} /></label>
                  <label className="wide"><span>Pending tasks (auto-linked with active ward tasks)</span><textarea value={handover.pendingTasks} onChange={(e) => setHandover({ ...handover, pendingTasks: e.target.value })} /></label>
                  <label className="wide"><span>Concerns / escalations</span><textarea value={handover.concerns} onChange={(e) => setHandover({ ...handover, concerns: e.target.value })} /></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveHandover} disabled={saving === "handover"}><UserCheck size={15} /> {saving === "handover" ? "Saving..." : "Log Shift Handover"}</button></div>

                <div style={{ marginTop: "16px" }}>
                  <h4 style={{ marginBottom: "8px", fontSize: "13px" }}>Shift Handovers & Incoming Nurse Acknowledgements</h4>
                  {(patientBoard?.handovers || []).slice(0, 8).map((h: any, idx: number) => (
                    <div key={h.handoverId || idx} style={{ padding: "10px", border: "1px solid #cbd5e1", marginBottom: "8px", background: h.acknowledged ? "#f0fdf4" : "#fffbeb", borderRadius: "0px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong style={{ fontSize: "12px" }}>From {h.fromNurseName || "Nurse"} → {h.toNurseName} [{h.acknowledged ? "ACKNOWLEDGED" : "AWAITING ACK"}]</strong>
                        {!h.acknowledged && h.handoverId ? (
                          <button type="button" onClick={() => void acknowledgeHandover(h.handoverId)} style={{ padding: "4px 10px", fontSize: "11px", background: "#059669", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>
                            Acknowledge Handover
                          </button>
                        ) : null}
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: "12px" }}>Pending Summary: {h.pendingTasks}</p>
                      <small style={{ color: "#64748b", fontSize: "11px" }}>
                        Handed over {formatDateTime(h.handedOverAt)}
                        {h.acknowledgedAt ? ` · Acknowledged by ${h.acknowledgedByName} at ${formatDateTime(h.acknowledgedAt)}` : ""}
                      </small>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* TAB 7: FLUID BALANCE */}
            {activeTab === "fluid" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><Droplets size={18} /> Intake & Output Balance</h3>
                <div className="nursing-balance-strip" style={{ borderRadius: "0px" }}>
                  <span>Entry Input <strong>{fluidInput} ml</strong></span>
                  <span>Entry Output <strong>{fluidOutput} ml</strong></span>
                  <span className={fluidBalance < 0 ? "is-negative" : "is-positive"}>Entry Net <strong>{fluidBalance} ml</strong></span>
                  <span>Cumulative Net <strong>{patientBoard?.ioBalanceSummary?.netBalanceMl ?? 0} ml</strong></span>
                </div>
                <div className="nursing-form-grid">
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
                    <label key={key}><span>{label}</span><input type="number" min="0" value={(fluid as any)[key]} onChange={(e) => setFluid({ ...fluid, [key]: e.target.value })} /></label>
                  ))}
                  <label className="wide"><span>Notes</span><textarea value={fluid.notes} onChange={(e) => setFluid({ ...fluid, notes: e.target.value })} /></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveFluidBalance} disabled={saving === "fluid"}><Save size={15} /> Save Fluid Balance</button></div>
                <NursingRecentList title="Recent fluid balance entries" rows={patientBoard?.intakeOutputs || []} primaryKey="netBalanceMl" secondaryKey="recordedAt" />
              </div>
            ) : null}

            {/* TAB 8: WOUND CARE, BRADEN & FALLS RISK */}
            {activeTab === "braden" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><ShieldAlert size={18} /> Wound Care, Pressure Injury (Braden) & Falls Risk</h3>

                <div className="nursing-form-section-title">Structured Wound Care Log</div>
                <div className="nursing-form-grid">
                  <label><span>Anatomical Site</span><input value={wound.site} onChange={(e) => setWound({ ...wound, site: e.target.value })} placeholder="e.g. Right lower quadrant / Sacrum" /></label>
                  <label><span>Wound Type</span><select value={wound.woundType} onChange={(e) => setWound({ ...wound, woundType: e.target.value })}><option>SURGICAL</option><option>PRESSURE_ULCER</option><option>TRAUMATIC</option><option>DIABETIC_FOOT</option><option>BURN</option></select></label>
                  <label><span>Length x Width x Depth (cm)</span><div style={{ display: "flex", gap: "4px" }}><input type="number" step="0.1" placeholder="L" value={wound.lengthCm} onChange={(e) => setWound({ ...wound, lengthCm: e.target.value })} /><input type="number" step="0.1" placeholder="W" value={wound.widthCm} onChange={(e) => setWound({ ...wound, widthCm: e.target.value })} /><input type="number" step="0.1" placeholder="D" value={wound.depthCm} onChange={(e) => setWound({ ...wound, depthCm: e.target.value })} /></div></label>
                  <label><span>Exudate</span><select value={wound.exudate} onChange={(e) => setWound({ ...wound, exudate: e.target.value })}><option>NONE</option><option>SEROUS</option><option>SEROSANGUINEOUS</option><option>PURULENT</option></select></label>
                  <label><span>Dressing Applied</span><input value={wound.dressingApplied} onChange={(e) => setWound({ ...wound, dressingApplied: e.target.value })} placeholder="e.g. Hydrocolloid / Dry sterile gauze" /></label>
                  <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <input type="checkbox" checked={wound.infectionConcern} onChange={(e) => setWound({ ...wound, infectionConcern: e.target.checked })} />
                    <span style={{ color: wound.infectionConcern ? "#dc2626" : "inherit" }}>Suspected Infection (Auto-Escalate)</span>
                  </label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveWoundCare} disabled={saving === "wound"}><Save size={15} /> Save Wound Care</button></div>

                <div className="nursing-form-section-title" style={{ marginTop: "20px" }}>Braden Pressure Injury Assessment</div>
                <div className={`nursing-braden-score is-${bradenTotal <= policyBradenCutoff ? "risk" : "safe"}`} style={{ borderRadius: "0px" }}>
                  <span>Total score</span>
                  <strong>{bradenTotal}/23</strong>
                  <small>{bradenRisk}</small>
                </div>
                <div className="nursing-form-grid">
                  {bradenFields.map(([key, label]) => (
                    <label key={key}>
                      <span>{label}</span>
                      <input type="number" min={1} max={key === "friction" ? 3 : 4} value={(braden as any)[key]} onChange={(e) => setBraden({ ...braden, [key]: Number(e.target.value) })} />
                    </label>
                  ))}
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveBraden} disabled={saving === "braden"}><Save size={15} /> Save Braden Assessment</button></div>

                <div className="nursing-form-section-title" style={{ marginTop: "20px" }}>Falls Risk & Post-Fall Review</div>
                <div className="nursing-form-grid">
                  <label><span>Scale</span><select value={falls.scale} onChange={(e) => setFalls({ ...falls, scale: e.target.value })}><option value="MORSE_FALL_SCALE">Morse Fall Scale</option><option value="HUMPTY_DUMPTY">Humpty Dumpty (Paediatric)</option></select></label>
                  <label><span>Risk Score</span><input type="number" min="0" value={falls.score} onChange={(e) => setFalls({ ...falls, score: e.target.value })} /></label>
                  <label className="wide"><span>Precautions / Review Notes</span><input value={falls.notes} onChange={(e) => setFalls({ ...falls, notes: e.target.value })} /></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveFallsRisk} disabled={saving === "falls"}><Save size={15} /> Save Falls Risk</button></div>

                <NursingRecentList title="Wound Care History" rows={patientBoard?.woundCare || []} primaryKey="site" secondaryKey="dressingApplied" />
              </div>
            ) : null}

            {/* TAB 9: TASKS, ESCALATIONS, INCIDENTS & DISCHARGE PREP */}
            {activeTab === "safety" ? (
              <div className="nursing-clinical-card" style={{ borderRadius: "0px" }}>
                <h3 className="form-title"><ListChecks size={18} /> Nursing Tasks, Escalations, Incidents & Discharge Prep</h3>

                {/* Active Tasks with Status Transitions */}
                <div style={{ marginBottom: "16px" }}>
                  <h4 style={{ fontSize: "13px", marginBottom: "8px" }}>Active & Open Patient Tasks</h4>
                  {(patientBoard?.tasks || []).slice(0, 8).map((t: any, idx: number) => {
                    const st = String(t.status || "PENDING").toUpperCase();
                    return (
                      <div key={t.taskId || idx} style={{ padding: "8px 10px", border: "1px solid #cbd5e1", marginBottom: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", borderRadius: "0px" }}>
                        <div>
                          <strong>{t.title} [{st}]</strong> — {t.details}
                          <div style={{ fontSize: "11px", color: "#64748b" }}>Assigned: {t.assignedToNurseName || "Ward"} · Priority: {t.priority || "MEDIUM"}</div>
                        </div>
                        {t.taskId && !["COMPLETED", "CANCELLED"].includes(st) ? (
                          <div style={{ display: "flex", gap: "6px" }}>
                            {st === "PENDING" || st === "ASSIGNED" ? (
                              <button type="button" onClick={() => void transitionTask(t.taskId, "STARTED")} style={{ padding: "3px 8px", fontSize: "11px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>Start</button>
                            ) : null}
                            <button type="button" onClick={() => void transitionTask(t.taskId, "COMPLETED")} style={{ padding: "3px 8px", fontSize: "11px", background: "#059669", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>Complete</button>
                            <button type="button" onClick={() => void transitionTask(t.taskId, "DEFERRED", true)} style={{ padding: "3px 8px", fontSize: "11px", background: "#d97706", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>Defer</button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Open Escalations */}
                {(patientBoard?.escalations || []).length > 0 ? (
                  <div style={{ marginBottom: "16px" }}>
                    <h4 style={{ fontSize: "13px", marginBottom: "8px", color: "#991b1b" }}>Clinical Escalations</h4>
                    {(patientBoard?.escalations || []).slice(0, 6).map((esc: any) => (
                      <div key={esc.escalationId} style={{ padding: "8px 10px", border: "1px solid #fca5a5", background: "#fef2f2", marginBottom: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", borderRadius: "0px" }}>
                        <div>
                          <strong>{esc.category} [{esc.status}]</strong> — {esc.summary}
                        </div>
                        {esc.status !== "RESOLVED" ? (
                          <div style={{ display: "flex", gap: "6px" }}>
                            {esc.status === "OPEN" ? (
                              <button type="button" onClick={() => void updateEscalationStatus(esc.escalationId, "ACKNOWLEDGED")} style={{ padding: "3px 8px", fontSize: "11px", background: "#d97706", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>Ack</button>
                            ) : null}
                            <button type="button" onClick={() => void updateEscalationStatus(esc.escalationId, "RESOLVED")} style={{ padding: "3px 8px", fontSize: "11px", background: "#059669", color: "#fff", border: "none", borderRadius: "0px", cursor: "pointer" }}>Resolve</button>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="nursing-form-section-title">Create care task</div>
                <div className="nursing-form-grid">
                  <label><span>Task title</span><input value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} placeholder="e.g. Reposition patient" /></label>
                  <label><span>Priority</span><select value={task.priority} onChange={(e) => setTask({ ...task, priority: e.target.value })}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option></select></label>
                  <label><span>Due date/time</span><input type="datetime-local" value={task.dueAt} onChange={(e) => setTask({ ...task, dueAt: e.target.value })} /></label>
                  <label className="wide"><span>Task details</span><textarea value={task.details} onChange={(e) => setTask({ ...task, details: e.target.value })} placeholder="Instructions and completion criteria" /></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveTask} disabled={saving === "task"}><Save size={15} /> Create Task</button></div>

                <div className="nursing-form-section-title" style={{ marginTop: "18px" }}>Nursing Discharge Readiness Checklist</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "8px", marginBottom: "8px", fontSize: "12px" }}>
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
                    <label key={field} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <input
                        type="checkbox"
                        checked={(dischargeChecklist as any)[field]}
                        onChange={(e) => setDischargeChecklist({ ...dischargeChecklist, [field]: e.target.checked })}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn" style={{ borderRadius: "0px", background: "#0b7a73" }} type="button" onClick={saveDischargePrep} disabled={saving === "discharge"}><FileCheck2 size={15} /> Record Discharge Prep</button></div>

                <div className="nursing-form-section-title" style={{ marginTop: "18px" }}>Report safety incident</div>
                <div className="nursing-form-grid">
                  <label><span>Category</span><select value={incident.category} onChange={(e) => setIncident({ ...incident, category: e.target.value })}><option>FALL_RISK</option><option>FALL</option><option>MEDICATION</option><option>PRESSURE_INJURY</option><option>TRANSFUSION</option><option>DEVICE_COMPLICATION</option><option>OTHER</option></select></label>
                  <label><span>Severity</span><select value={incident.severity} onChange={(e) => setIncident({ ...incident, severity: e.target.value })}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select></label>
                  <label className="wide"><span>Description</span><textarea value={incident.description} onChange={(e) => setIncident({ ...incident, description: e.target.value })} /></label>
                  <label className="wide"><span>Immediate action taken</span><textarea value={incident.actionTaken} onChange={(e) => setIncident({ ...incident, actionTaken: e.target.value })} /></label>
                </div>
                <div className="nursing-card-actions"><button className="nursing-action-btn nursing-danger-btn" style={{ borderRadius: "0px" }} type="button" onClick={saveIncident} disabled={saving === "incident"}>Record Safety Incident</button></div>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {/* Assign Nurse Modal */}
      {showAssignModal ? (
        <div className="module-form-overlay" role="presentation" onClick={() => setShowAssignModal(false)}>
          <div className="module-form-panel" style={{ maxWidth: "460px", borderRadius: "0px" }} onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div><h3 className="module-form-title">Assign / Reassign Primary Nurse</h3></div>
              <button type="button" className="modal-close-btn" onClick={() => setShowAssignModal(false)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              <div className="nursing-form-grid">
                <label className="wide"><span>Assigned Nurse Name</span><input value={assignNurseName} onChange={(e) => setAssignNurseName(e.target.value)} placeholder="e.g. RN Grace Wanjiku" /></label>
                <label><span>Shift</span><select value={assignShiftName} onChange={(e) => setAssignShiftName(e.target.value)}><option value="DAY">DAY</option><option value="EVENING">EVENING</option><option value="NIGHT">NIGHT</option></select></label>
                <label style={{ display: "flex", alignItems: "center", gap: "6px" }}><input type="checkbox" checked={assignReassign} onChange={(e) => setAssignReassign(e.target.checked)} /><span>Allow Reassignment</span></label>
              </div>
              <div className="module-form-footer" style={{ marginTop: "12px" }}>
                <button type="button" className="form-btn form-btn-cancel" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button type="button" className="form-btn form-btn-primary" style={{ borderRadius: "0px" }} onClick={submitAssignment} disabled={saving === "assign"}>Save Assignment</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Escalate Clinical Concern Modal */}
      {showEscalateModal ? (
        <div className="module-form-overlay" role="presentation" onClick={() => setShowEscalateModal(false)}>
          <div className="module-form-panel" style={{ maxWidth: "480px", borderRadius: "0px" }} onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div><h3 className="module-form-title">Escalate Clinical Concern</h3></div>
              <button type="button" className="modal-close-btn" onClick={() => setShowEscalateModal(false)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              <div className="nursing-form-grid">
                <label><span>Target Team / Role</span><select value={escTargetRole} onChange={(e) => setEscTargetRole(e.target.value)}><option value="DOCTOR">Attending Doctor</option><option value="WARD_MANAGER">Ward Manager</option><option value="NICU">NICU Team</option><option value="MATERNITY">Maternity Obstetrician</option></select></label>
                <label><span>Severity</span><select value={escSeverity} onChange={(e) => setEscSeverity(e.target.value)}><option value="MEDIUM">MEDIUM</option><option value="HIGH">HIGH</option><option value="CRITICAL">CRITICAL</option></select></label>
                <label className="wide"><span>Clinical Summary</span><textarea value={escSummary} onChange={(e) => setEscSummary(e.target.value)} placeholder="Describe acute clinical change or urgent concern..." /></label>
              </div>
              <div className="module-form-footer" style={{ marginTop: "12px" }}>
                <button type="button" className="form-btn form-btn-cancel" onClick={() => setShowEscalateModal(false)}>Cancel</button>
                <button type="button" className="form-btn form-btn-primary" style={{ borderRadius: "0px", background: "#b91c1c" }} onClick={submitEscalation} disabled={saving === "escalate"}>Send Escalation</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Institutional Nursing Policy Modal */}
      {showPolicyModal ? (
        <div className="module-form-overlay" role="presentation" onClick={() => setShowPolicyModal(false)}>
          <div className="module-form-panel" style={{ maxWidth: "620px", borderRadius: "0px" }} onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div><h3 className="module-form-title">Facility Nursing Policy & Escalation Thresholds</h3></div>
              <button type="button" className="modal-close-btn" onClick={() => setShowPolicyModal(false)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              <div className="nursing-form-grid">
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
                  <label key={field}>
                    <span>{label}</span>
                    <input value={policyForm[field] ?? ""} onChange={(e) => setPolicyForm({ ...policyForm, [field]: e.target.value })} />
                  </label>
                ))}
              </div>
              <div className="module-form-footer" style={{ marginTop: "12px" }}>
                <button type="button" className="form-btn form-btn-cancel" onClick={() => setShowPolicyModal(false)}>Close</button>
                <button type="button" className="form-btn form-btn-primary" style={{ borderRadius: "0px" }} onClick={savePolicyConfig} disabled={saving === "policy"}>Save Policy</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Operational Nursing Reports Modal */}
      {showReportsModal ? (
        <div className="module-form-overlay" role="presentation" onClick={() => setShowReportsModal(false)}>
          <div className="module-form-panel" style={{ maxWidth: "640px", borderRadius: "0px" }} onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div><h3 className="module-form-title">Nursing Operational & Quality Report</h3></div>
              <button type="button" className="modal-close-btn" onClick={() => setShowReportsModal(false)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              {!reportsData ? (
                <p>Loading facility operational metrics...</p>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "12px" }}>
                  <div style={{ padding: "10px", border: "1px solid #cbd5e1" }}>
                    <strong>Ward & Observations</strong>
                    <div>Active Admissions: {reportsData.operations?.activeAdmissions ?? 0}</div>
                    <div>Active Nurse Assignments: {reportsData.operations?.activeAssignments ?? 0}</div>
                    <div>Unassigned Admissions: {reportsData.operations?.unassignedAdmissions ?? 0}</div>
                    <div>Overdue Observations: {reportsData.operations?.overdueObservations ?? 0}</div>
                  </div>
                  <div style={{ padding: "10px", border: "1px solid #cbd5e1" }}>
                    <strong>Handovers & Tasks</strong>
                    <div>Handovers Ack Rate: {reportsData.handovers?.acknowledgementRatePercent ?? 100}%</div>
                    <div>Handovers Pending Ack: {reportsData.handovers?.pendingAcknowledgement ?? 0}</div>
                    <div>Tasks Completed / Pending: {reportsData.tasks?.completed ?? 0} / {reportsData.tasks?.pending ?? 0}</div>
                    <div>Tasks Overdue: {reportsData.tasks?.overdue ?? 0}</div>
                  </div>
                  <div style={{ padding: "10px", border: "1px solid #cbd5e1" }}>
                    <strong>MAR Administration</strong>
                    <div>Given: {reportsData.marBreakdown?.given ?? 0}</div>
                    <div>Held / Withheld: {reportsData.marBreakdown?.heldOrWithheld ?? 0}</div>
                    <div>Refused: {reportsData.marBreakdown?.refused ?? 0}</div>
                    <div>Missed / Omitted: {reportsData.marBreakdown?.missedOrOmitted ?? 0}</div>
                  </div>
                  <div style={{ padding: "10px", border: "1px solid #cbd5e1" }}>
                    <strong>Clinical Documentation & Safety</strong>
                    <div>Finalized Assessments: {reportsData.assessments?.finalized ?? 0}</div>
                    <div>Wound Care Entries: {reportsData.safetyAndRisk?.woundCareRecords ?? 0}</div>
                    <div>Open Escalations: {reportsData.safetyAndRisk?.openEscalations ?? 0}</div>
                    <div>Active IPC Isolations: {reportsData.safetyAndRisk?.activeIsolations ?? 0}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Amend Assessment Modal */}
      {amendAssessmentTarget ? (
        <div className="module-form-overlay" role="presentation" onClick={() => setAmendAssessmentTarget(null)}>
          <div className="module-form-panel" style={{ maxWidth: "460px", borderRadius: "0px" }} onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div><h3 className="module-form-title">Amend Finalized Assessment</h3></div>
              <button type="button" className="modal-close-btn" onClick={() => setAmendAssessmentTarget(null)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              <div className="nursing-form-grid">
                <label className="wide"><span>Mandatory Amendment Reason</span><input value={amendAssessmentReason} onChange={(e) => setAmendAssessmentReason(e.target.value)} placeholder="Why is this finalized record being amended?" /></label>
                <label className="wide"><span>Updated Clinical Summary</span><textarea value={amendAssessmentSummary} onChange={(e) => setAmendAssessmentSummary(e.target.value)} /></label>
              </div>
              <div className="module-form-footer" style={{ marginTop: "12px" }}>
                <button type="button" className="form-btn form-btn-cancel" onClick={() => setAmendAssessmentTarget(null)}>Cancel</button>
                <button type="button" className="form-btn form-btn-primary" style={{ borderRadius: "0px" }} onClick={submitAmendAssessment} disabled={saving === "amend-assessment"}>Record Amendment</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Amend Vital Modal */}
      {amendVitalTarget ? (
        <div className="module-form-overlay" role="presentation" onClick={() => setAmendVitalTarget(null)}>
          <div className="module-form-panel" style={{ maxWidth: "440px", borderRadius: "0px" }} onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div><h3 className="module-form-title">Amend Vital Observation</h3></div>
              <button type="button" className="modal-close-btn" onClick={() => setAmendVitalTarget(null)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              <div className="nursing-form-grid">
                <label className="wide"><span>Mandatory Reason</span><input value={amendVitalReason} onChange={(e) => setAmendVitalReason(e.target.value)} placeholder="e.g. Transcription correction" /></label>
                <label><span>Temperature °C</span><input value={amendVitalTemp} onChange={(e) => setAmendVitalTemp(e.target.value)} /></label>
                <label><span>Blood Pressure</span><input value={amendVitalBp} onChange={(e) => setAmendVitalBp(e.target.value)} /></label>
              </div>
              <div className="module-form-footer" style={{ marginTop: "12px" }}>
                <button type="button" className="form-btn form-btn-cancel" onClick={() => setAmendVitalTarget(null)}>Cancel</button>
                <button type="button" className="form-btn form-btn-primary" style={{ borderRadius: "0px" }} onClick={submitAmendVital} disabled={saving === "amend-vital"}>Save Amendment</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Amend MAR Modal */}
      {amendMarTarget ? (
        <div className="module-form-overlay" role="presentation" onClick={() => setAmendMarTarget(null)}>
          <div className="module-form-panel" style={{ maxWidth: "440px", borderRadius: "0px" }} onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div><h3 className="module-form-title">Amend MAR Entry</h3></div>
              <button type="button" className="modal-close-btn" onClick={() => setAmendMarTarget(null)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              <div className="nursing-form-grid">
                <label className="wide"><span>Mandatory Reason</span><input value={amendMarReason} onChange={(e) => setAmendMarReason(e.target.value)} placeholder="e.g. Clarifying infusion stop time" /></label>
              </div>
              <div className="module-form-footer" style={{ marginTop: "12px" }}>
                <button type="button" className="form-btn form-btn-cancel" onClick={() => setAmendMarTarget(null)}>Cancel</button>
                <button type="button" className="form-btn form-btn-primary" style={{ borderRadius: "0px" }} onClick={submitAmendMar} disabled={saving === "amend-mar"}>Record MAR Amendment</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {showOrdersWorklist && (
        <OrderInbox destinationModule="NURSING" onClose={() => setShowOrdersWorklist(false)} />
      )}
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
    <div className="nursing-recent-list" style={{ borderRadius: "0px" }}>
      <h4>{title}</h4>
      {rows.length === 0 ? (
        <p>No records yet.</p>
      ) : (
        rows.slice(0, 4).map((row, index) => (
          <div key={`${title}-${index}`}>
            <strong>{String(row?.[primaryKey] ?? row?.title ?? "Recorded")}</strong>
            <span>{secondaryText(row)}</span>
          </div>
        ))
      )}
    </div>
  );
}
