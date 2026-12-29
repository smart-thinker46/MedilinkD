import { useEffect, useState, useMemo, useRef } from "react";
const useRouter = () => ({ push: (path: string) => window.dispatchEvent(new CustomEvent("hmis:navigate", { detail: { path } })) });
import { SimpleModulePlaceholder } from "../components/layout/SimpleModulePlaceholder";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { OrderInbox } from "../components/layout/OrderInbox";
import { Layers } from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { parseApiFailure, WorkspaceErrorBanner } from "../components/workspace/WorkspaceUi";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import {
  EmergencyWorkflowFormsModal,
  type EmergencyModalKey,
} from "../components/emergency/EmergencyWorkflowFormsModal";

type ViewMode = "list" | "bay_board";

const DEFAULT_ED_BAYS = [
  { id: "RESUS_BAY_1", name: "Resus Bay 1 (Red)", type: "RESUS", area: "RESUS", color: "#ef4444" },
  { id: "RESUS_BAY_2", name: "Resus Bay 2 (Red)", type: "RESUS", area: "RESUS", color: "#ef4444" },
  { id: "ACUTE_BAY_1", name: "Acute Bay 1 (Yellow)", type: "ACUTE", area: "ACUTE", color: "#f59e0b" },
  { id: "ACUTE_BAY_2", name: "Acute Bay 2 (Yellow)", type: "ACUTE", area: "ACUTE", color: "#f59e0b" },
  { id: "ACUTE_BAY_3", name: "Acute Bay 3 (Yellow)", type: "ACUTE", area: "ACUTE", color: "#f59e0b" },
  { id: "PROCEDURE_ROOM", name: "Procedure / Trauma Room", type: "PROCEDURE", area: "TRAUMA", color: "#8b5cf6" },
  { id: "OBSERVATION_1", name: "Observation Bed 1", type: "OBS", area: "OBSERVATION", color: "#3b82f6" },
  { id: "OBSERVATION_2", name: "Observation Bed 2", type: "OBS", area: "OBSERVATION", color: "#3b82f6" },
  { id: "AWAITING_LAB_RAD", name: "Awaiting Lab / Rad", type: "HOLDING", area: "HOLDING", color: "#64748b" },
  { id: "READY_FOR_DISPO", name: "Ready for Disposition", type: "HOLDING", area: "DISPOSITION", color: "#10b981" },
];

const AREA_COLOR: Record<string, string> = {
  RESUS: "#ef4444",
  TRAUMA: "#8b5cf6",
  ACUTE: "#f59e0b",
  OBSERVATION: "#3b82f6",
  OBS: "#3b82f6",
  HOLDING: "#64748b",
  DISPOSITION: "#10b981",
};

const formatEmergencyLabel = (value: unknown, fallback = "—") => {
  const text = String(value ?? "").trim();
  if (!text) return fallback;
  return text
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const formatArrivalMode = (value: unknown) => {
  const normalized = String(value ?? "").trim().toUpperCase();
  if (normalized === "AMBULANCE") return "Ambulance";
  if (normalized === "WALK_IN" || normalized === "WALK-IN") return "Walk-in";
  if (normalized === "REFERRAL") return "Referral";
  return formatEmergencyLabel(value, "Arrival not recorded");
};

const formatEmergencyTime = (value: unknown) => {
  if (!value) return "Arrival not recorded";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "Arrival not recorded";
  return date.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function EmergencyView() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<any>(null);
  const [edConfig, setEdConfig] = useState<any>(null);
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("ALL");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loadDenied, setLoadDenied] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);
  const [waitingListOpen, setWaitingListOpen] = useState(false);
  const [waitingListLoading, setWaitingListLoading] = useState(false);
  const [waitingListRows, setWaitingListRows] = useState<any[]>([]);

  // Modals
  const [registerModal, setRegisterModal] = useState(false);
  const [resusModal, setResusModal] = useState(false);
  const [traumaModal, setTraumaModal] = useState(false);
  const [statOrderModal, setStatOrderModal] = useState(false);
  const [dispositionModal, setDispositionModal] = useState(false);
  const [bayModal, setBayModal] = useState(false);
  const [clinicalHubModal, setClinicalHubModal] = useState(false);
  const [configModal, setConfigModal] = useState(false);
  const [clinicalTab, setClinicalTab] = useState<
    "vitals" | "note" | "meds" | "proc" | "referral" | "handover" | "reconcile" | "billing" | "timeline"
  >("vitals");
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [caseTimeline, setCaseTimeline] = useState<any[]>([]);

  // Quick unknown registering
  const [registering, setRegistering] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(false);

  // Register Form Data
  const [formData, setFormData] = useState({
    patientId: "",
    identityType: "REGISTERED",
    temporaryId: "",
    unknownCategory: "",
    gender: "UNKNOWN",
    estimatedAge: "",
    priority: "YELLOW",
    triageSystem: "SATS",
    chiefComplaint: "",
    mechanismOfInjury: "",
    avpu: "Alert",
    gcsTotal: "15",
    temperatureC: "",
    pulseBpm: "",
    respiratoryRate: "",
    bloodPressure: "",
    spo2: "",
    painScore: "",
    modeOfArrival: "AMBULANCE",
    notes: "",
    initialBay: "ACUTE_BAY_1",
  });

  // Resuscitation Timeline State
  const [resusSeconds, setResusSeconds] = useState(0);
  const [resusTimerActive, setResusTimerActive] = useState(false);
  const resusTimerRef = useRef<any>(null);
  const [resusEvents, setResusEvents] = useState<any[]>([]);
  const [resusForm, setResusForm] = useState({
    eventType: "CPR_CYCLE_START",
    medication: "",
    dose: "",
    rhythm: "VF",
    response: "",
    rosc: false,
    notes: "",
  });

  // Trauma Assessment State
  const [traumaForm, setTraumaForm] = useState({
    mechanism: "RTA_HIGH_SPEED",
    headAis: 0,
    faceAis: 0,
    chestAis: 0,
    abdomenAis: 0,
    extremitiesAis: 0,
    externalAis: 0,
    policeStation: "",
    officerName: "",
    obNumber: "",
    bloodLoss: "",
    notes: "",
  });

  // STAT Order Form State
  const [statForm, setStatForm] = useState({
    serviceType: "LABORATORY",
    testPreset: "ABG_LACTATE",
    orderDetails: "ABG with Lactate & Electrolytes (STAT)",
    clinicalNotes: "Acute critical deterioration in ER",
  });

  // Formal Disposition State
  const [dispoForm, setDispoForm] = useState({
    outcome: "DISCHARGED",
    wardId: "",
    bedId: "",
    destinationWard: "General Medical Ward",
    destinationBed: "",
    admittingDoctor: "",
    transferFacility: "",
    referredTo: "",
    finalDiagnosis: "",
    treatmentProvided: "",
    followUpInstructions: "Return in 3 days to OPD for wound review",
    returnPrecautions: "Return immediately if fever >38C, persistent vomiting, or worsening pain",
    dischargeMedications: "",
    responsibleClinician: "Dr. On-Duty ER",
    lastKnownLocation: "Observation Bed 1",
    staffNotified: "Shift In-Charge Nurse",
    deathTime: "",
    pronouncingDoctor: "",
    notes: "",
  });

  // Bay Transfer State
  const [transferBay, setTransferBay] = useState("ACUTE_BAY_1");
  const [transferNotes, setTransferNotes] = useState("");

  // Clinical Care Hub & Reassessment State
  const [vitalObsForm, setVitalObsForm] = useState({
    systolicBp: "",
    diastolicBp: "",
    pulseRate: "",
    respiratoryRate: "",
    temperature: "",
    oxygenSaturation: "",
    gcs: "",
    disabilityAvpu: "Alert",
    painScale: "",
    revisedAcuity: "",
    notes: "",
  });
  const [clinicalNoteForm, setClinicalNoteForm] = useState({
    historyPresentIllness: "",
    physicalExam: "",
    primarySurvey: "Airway patent, breathing symmetric, circulation stable",
    workingDiagnosis: "",
    plan: "",
    notes: "",
  });
  const [medForm, setMedForm] = useState({
    prescriptionId: "",
    medicationName: "",
    dose: "",
    route: "IV",
    status: "ADMINISTERED",
    allergiesChecked: true,
    allergyOverrideReason: "",
    reason: "",
    site: "",
    isHighAlert: false,
    witnessNurseName: "",
    notes: "",
  });
  const [procForm, setProcForm] = useState({
    procedureName: "",
    indication: "",
    findings: "",
    complications: "None",
    notes: "",
  });
  const [referralForm, setReferralForm] = useState({
    referralType: "INTERNAL_SPECIALIST",
    targetDepartment: "SURGERY",
    urgency: "URGENT",
    reason: "",
    notes: "",
  });
  const [handoverForm, setHandoverForm] = useState({
    handoverType: "SHIFT_CHANGE",
    receivingClinician: "",
    situation: "",
    background: "",
    assessment: "",
    recommendation: "",
  });
  const [reconcileForm, setReconcileForm] = useState({
    patientId: "",
    confirmOverwrite: false,
    notes: "",
  });
  const [billingForm, setBillingForm] = useState({
    serviceCode: "ED_CONSULTATION",
    serviceName: "Emergency Department Consultation",
    amount: "2500",
    quantity: "1",
    description: "",
  });
  const [configForm, setConfigForm] = useState({
    level1ReassessmentMinutes: "15",
    level2ReassessmentMinutes: "30",
    level3ReassessmentMinutes: "60",
    level4ReassessmentMinutes: "120",
    level5ReassessmentMinutes: "240",
    referralEscalationSlaMinutes: "20",
  });

  const edBays = useMemo(() => {
    if (Array.isArray(edConfig?.bays) && edConfig.bays.length > 0) {
      return edConfig.bays.map((b: any) => ({
        id: b.id,
        name: b.name || b.id,
        type: b.area || "ACUTE",
        area: b.area || "ACUTE",
        color: AREA_COLOR[String(b.area || "ACUTE").toUpperCase()] || "#64748b",
      }));
    }
    return DEFAULT_ED_BAYS;
  }, [edConfig]);

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError("");
      setLoadDenied(false);
      const [dashRes, boardRes, cfgRes] = await Promise.allSettled([
        api.get("/emergency/dashboard"),
        api.get("/emergency/board"),
        api.get("/emergency/config"),
      ]);
      if (dashRes.status === "fulfilled") setDashboard(dashRes.value.data);
      if (boardRes.status === "fulfilled") setCases(boardRes.value.data || []);
      if (cfgRes.status === "fulfilled" && cfgRes.value?.data) {
        const cfg = cfgRes.value.data;
        setEdConfig(cfg);
        setConfigForm({
          level1ReassessmentMinutes: String(cfg.reassessmentSlaMinutes?.LEVEL_1 ?? 15),
          level2ReassessmentMinutes: String(cfg.reassessmentSlaMinutes?.LEVEL_2 ?? 30),
          level3ReassessmentMinutes: String(cfg.reassessmentSlaMinutes?.LEVEL_3 ?? 60),
          level4ReassessmentMinutes: String(cfg.reassessmentSlaMinutes?.LEVEL_4 ?? 120),
          level5ReassessmentMinutes: String(cfg.reassessmentSlaMinutes?.LEVEL_5 ?? 240),
          referralEscalationSlaMinutes: String(cfg.referralEscalationSlaMinutes ?? 20),
        });
      }
      const primaryErr =
        boardRes.status === "rejected"
          ? boardRes.reason
          : dashRes.status === "rejected"
            ? dashRes.reason
            : null;
      if (primaryErr) {
        const info = parseApiFailure(primaryErr, "Emergency Department board could not be loaded.");
        setLoadDenied(info.denied);
        setLoadError(info.message);
      }
    } catch (err) {
      const info = parseApiFailure(err, "Emergency Department data could not be loaded.");
      setLoadDenied(info.denied);
      setLoadError(info.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);
  useLiveRefresh(() => void loadData(), { intervalMs: 30000 });

  const loadWaitingList = async () => {
    setWaitingListLoading(true);
    try {
      const response = await api.get("/opd/queue/board", { params: { departmentId: "EMERGENCY" } });
      const payload = response.data?.data || response.data || {};
      setWaitingListRows(Array.isArray(payload?.tokens) ? payload.tokens : Array.isArray(payload) ? payload : []);
    } catch {
      setWaitingListRows([]);
    } finally {
      setWaitingListLoading(false);
    }
  };

  useEffect(() => {
    const handleWaitingList = (event: Event) => {
      const detail = (event as CustomEvent).detail || {};
      if (detail?.departmentId && detail.departmentId !== "EMERGENCY" && detail?.moduleKey !== "emergency") return;
      setWaitingListOpen(true);
      void loadWaitingList();
    };
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    return () => window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
  }, []);

  const runEmergencySidebarAction = (action?: string) => {
    if (!action) return;
    if (action === "bay-board") {
      closeAllEmergencyModals();
      setViewMode("bay_board");
      setShowOrdersWorklist(false);
      setWaitingListOpen(false);
      return;
    }
    if (action === "monitor-patient") {
      closeAllEmergencyModals();
      setViewMode("list");
      setShowOrdersWorklist(false);
      setWaitingListOpen(false);
      window.setTimeout(() => document.querySelector(".pv-table-wrap")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
      setNotice("Emergency monitoring view is ready. Select a case to continue.");
      return;
    }
    if (action === "queue-patient") {
      closeAllEmergencyModals();
      setShowOrdersWorklist(false);
      setWaitingListOpen(true);
      void loadWaitingList();
      return;
    }
    if (action === "intake") {
      closeAllEmergencyModals();
      setRegisterModal(true);
      return;
    }
    if (action === "orders") {
      closeAllEmergencyModals();
      setShowOrdersWorklist(true);
      return;
    }
    if (action === "rules") {
      closeAllEmergencyModals();
      setConfigModal(true);
      return;
    }
    const targetCase = selectedCase || cases[0] || null;
    if (action === "triage") {
      closeAllEmergencyModals();
      if (targetCase) openClinicalHub(targetCase, "vitals");
      else setRegisterModal(true);
      return;
    }
    const clinicalTabByAction: Record<string, "note" | "meds" | "proc" | "referral" | "handover" | "reconcile" | "billing" | "timeline"> = {
      "clinical-note": "note",
      "clinical-meds": "meds",
      "clinical-proc": "proc",
      "clinical-referral": "referral",
      "clinical-handover": "handover",
      "clinical-reconcile": "reconcile",
      "clinical-billing": "billing",
      "clinical-timeline": "timeline",
    };
    if (clinicalTabByAction[action]) {
      if (!targetCase) {
        setNotice("Register or select an emergency case first.");
        return;
      }
      closeAllEmergencyModals();
      openClinicalHub(targetCase, clinicalTabByAction[action]);
      return;
    }
    if (action === "bay") {
      if (!targetCase) {
        setNotice("Register or select an emergency case before allocating a bay.");
        return;
      }
      closeAllEmergencyModals();
      setSelectedCase(targetCase);
      setTransferBay(targetCase.bedLocation || "ACUTE_BAY_1");
      setBayModal(true);
      return;
    }
    if (action === "resus" || action === "trauma" || action === "stat" || action === "disposition") {
      if (!targetCase) {
        setNotice("Register or select an emergency case first.");
        return;
      }
      closeAllEmergencyModals();
      setSelectedCase(targetCase);
      if (action === "resus") setResusModal(true);
      else if (action === "trauma") setTraumaModal(true);
      else if (action === "stat") setStatOrderModal(true);
      else if (action === "disposition") setDispositionModal(true);
    }
  };

  useEffect(() => {
    const handleEmergencySidebar = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      runEmergencySidebarAction(action);
    };
    window.addEventListener("hmis:emergency-sidebar-action", handleEmergencySidebar);
    return () => window.removeEventListener("hmis:emergency-sidebar-action", handleEmergencySidebar);
  }, [cases, selectedCase]);

  useWorkspaceSectionSync({
    moduleId: 25,
    onOverview: () => {
      closeAllEmergencyModals();
      setViewMode("list");
      setShowOrdersWorklist(false);
      setWaitingListOpen(false);
    },
    onAction: (action) => runEmergencySidebarAction(action),
  });

  // Resuscitation stopwatch
  useEffect(() => {
    if (resusTimerActive) {
      resusTimerRef.current = setInterval(() => {
        setResusSeconds((s) => s + 1);
      }, 1000);
    } else {
      if (resusTimerRef.current) clearInterval(resusTimerRef.current);
    }
    return () => {
      if (resusTimerRef.current) clearInterval(resusTimerRef.current);
    };
  }, [resusTimerActive]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Calculate Injury Severity Score (ISS) = sum of squares of highest 3 AIS scores
  const calculatedIss = useMemo(() => {
    const scores = [
      Number(traumaForm.headAis),
      Number(traumaForm.faceAis),
      Number(traumaForm.chestAis),
      Number(traumaForm.abdomenAis),
      Number(traumaForm.extremitiesAis),
      Number(traumaForm.externalAis),
    ].filter((s) => s > 0);

    // Any AIS of 6 is automatically maximum ISS of 75 (fatal injury)
    if (scores.some((s) => s >= 6)) return 75;

    scores.sort((a, b) => b - a);
    const top3 = scores.slice(0, 3);
    return top3.reduce((sum, val) => sum + val * val, 0);
  }, [traumaForm]);

  const issSeverityLabel = useMemo(() => {
    if (calculatedIss === 0) return { text: "No Major Trauma", color: "#10b981" };
    if (calculatedIss < 9) return { text: `Minor Trauma (ISS: ${calculatedIss})`, color: "#3b82f6" };
    if (calculatedIss <= 15) return { text: `Moderate Trauma (ISS: ${calculatedIss})`, color: "#f59e0b" };
    if (calculatedIss <= 24) return { text: `Severe Trauma (ISS: ${calculatedIss})`, color: "#ea580c" };
    return { text: `Critical / Life-Threatening (ISS: ${calculatedIss})`, color: "#dc2626" };
  }, [calculatedIss]);

  // Quick Unknown / Emergency Mode intake
  const handleQuickUnknown = async () => {
    setRegistering(true);
    try {
      const tempRes = await api.post("/patients/unknown", {
        gender: "UNKNOWN",
        estimatedAge: "30",
        notes: "Emergency walk-in / ambulance unidentified intake",
        department: "EMERGENCY",
      });
      const tempPatient = tempRes.data;

      // Register directly in ER Case board
      const erCaseRes = await api.post("/emergency/case", {
        patientId: tempPatient.id,
        patientName: tempPatient.firstName + " " + tempPatient.lastName,
        temporaryId: tempPatient.patientCode,
        arrivalMode: "AMBULANCE",
        chiefComplaint: "Acute unidentified trauma / emergency",
        priority: "RED",
        triageSystem: "SATS",
        bedLocation: "RESUS_BAY_1",
      });

      // Rapid level 1 triage
      await api.post(`/emergency/case/${erCaseRes.data.id}/triage`, {
        triageLevel: "LEVEL_1",
        triageSystem: "SATS",
        chiefComplaint: "Acute severe trauma - Unknown patient",
        gcs: 8,
        pulseRate: 120,
        respiratoryRate: 28,
        bloodPressure: "80/50",
        oxygenSaturation: 88,
        disabilityAvpu: "Pain",
      });

      setNotice(`🚨 Unknown patient registered with MRN: ${tempPatient.patientCode} in Resus Bay 1.`);
      loadData();
    } catch (err: any) {
      setNotice(`Failed to register unknown patient: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setRegistering(false);
    }
  };

  const closeAllEmergencyModals = () => {
    setRegisterModal(false);
    setResusModal(false);
    setTraumaModal(false);
    setStatOrderModal(false);
    setBayModal(false);
    setClinicalHubModal(false);
    setDispositionModal(false);
    setConfigModal(false);
  };

  const openEmergencyModal = (target: Exclude<EmergencyModalKey, null>) => {
    closeAllEmergencyModals();
    if (target === "register") setRegisterModal(true);
    else if (target === "resus") setResusModal(true);
    else if (target === "trauma") setTraumaModal(true);
    else if (target === "stat") setStatOrderModal(true);
    else if (target === "bay") setBayModal(true);
    else if (target === "clinical") setClinicalHubModal(true);
    else if (target === "disposition") setDispositionModal(true);
    else if (target === "config") setConfigModal(true);
  };

  // Full Register Form Submit
  const handleRegister = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setRegistering(true);
    try {
      let activePatientId = formData.patientId;
      let tempId = formData.temporaryId;

      if (formData.identityType === "TEMPORARY" && !activePatientId) {
        const unknownRes = await api.post("/patients/unknown", {
          gender: formData.gender,
          estimatedAge: formData.estimatedAge || "35",
          notes: formData.unknownCategory || "Temporary ER intake",
          department: "EMERGENCY",
        });
        activePatientId = unknownRes.data.id;
        tempId = unknownRes.data.patientCode;
      }

      const caseResponse = await api.post("/emergency/case", {
        patientId: activePatientId || undefined,
        temporaryId: tempId || undefined,
        triageCategory: formData.priority,
        triageSystem: formData.triageSystem,
        arrivalMode: formData.modeOfArrival,
        chiefComplaint: formData.chiefComplaint,
        mechanismOfInjury: formData.mechanismOfInjury,
        bedLocation: formData.initialBay,
        vitalSigns: {
          temperatureC: formData.temperatureC,
          pulseBpm: formData.pulseBpm,
          respiratoryRate: formData.respiratoryRate,
          bloodPressure: formData.bloodPressure,
          spo2: formData.spo2,
          painScore: formData.painScore,
        },
        neurological: { avpu: formData.avpu, gcsTotal: formData.gcsTotal },
      });

      const priorityToLevel: Record<string, string> = {
        RED: "LEVEL_1",
        ORANGE: "LEVEL_2",
        YELLOW: "LEVEL_3",
        GREEN: "LEVEL_4",
        BLUE: "LEVEL_5",
        BLACK: "LEVEL_1",
      };

      await api.post(`/emergency/case/${caseResponse.data.id}/triage`, {
        triageLevel: priorityToLevel[formData.priority] || "LEVEL_3",
        triageSystem: formData.triageSystem,
        chiefComplaint: formData.chiefComplaint,
        gcs: Number(formData.gcsTotal) || undefined,
        pulseRate: Number(formData.pulseBpm) || undefined,
        respiratoryRate: Number(formData.respiratoryRate) || undefined,
        temperature: Number(formData.temperatureC) || undefined,
        bloodPressure: formData.bloodPressure,
        oxygenSaturation: Number(formData.spo2) || undefined,
        painScale: Number(formData.painScore) || undefined,
        disabilityAvpu: formData.avpu,
        notes: formData.notes,
      });

      setNotice("Emergency case admitted and triaged successfully.");
      setRegisterModal(false);
      loadData();
    } catch (err: any) {
      setNotice(`Registration failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setRegistering(false);
    }
  };

  // Resuscitation Action Submit
  const handleAddResusEvent = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      const payload = {
        ...resusForm,
        eventTime: new Date().toISOString(),
        elapsedTime: `${Math.floor(resusSeconds / 60)}m ${resusSeconds % 60}s`,
      };
      await api.post(`/emergency/case/${selectedCase.id}/resuscitation-event`, payload);
      setResusEvents((prev) => [payload, ...prev]);
      setNotice(`Resus event logged: ${resusForm.eventType}`);
      setResusForm({
        eventType: "CPR_CYCLE_START",
        medication: "",
        dose: "",
        rhythm: "VF",
        response: "",
        rosc: false,
        notes: "",
      });
    } catch (err: any) {
      setNotice(`Failed to log resus event: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  // Trauma Assessment Submit
  const handleTraumaSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/trauma`, {
        ...traumaForm,
        calculatedIss,
        injuries: [
          { region: "HEAD_NECK", aisScore: traumaForm.headAis },
          { region: "FACE", aisScore: traumaForm.faceAis },
          { region: "CHEST", aisScore: traumaForm.chestAis },
          { region: "ABDOMEN", aisScore: traumaForm.abdomenAis },
          { region: "EXTREMITIES_PELVIS", aisScore: traumaForm.extremitiesAis },
          { region: "EXTERNAL", aisScore: traumaForm.externalAis },
        ],
      });
      setNotice(`Trauma assessment saved. ISS: ${calculatedIss}`);
      setTraumaModal(false);
      loadData();
    } catch (err: any) {
      setNotice(`Trauma save failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  // STAT Order Submit
  const handleStatOrderSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/stat-order`, {
        serviceType: statForm.serviceType,
        orderDetails: statForm.orderDetails,
        clinicalNotes: statForm.clinicalNotes,
      });
      setNotice(`STAT Order dispatched: ${statForm.orderDetails}`);
      setStatOrderModal(false);
    } catch (err: any) {
      setNotice(`STAT order failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  // Formal Disposition Submit
  const handleDispositionSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/disposition`, {
        ...dispoForm,
        patientId: selectedCase.patientId || undefined,
      });
      setNotice(`Disposition processed: ${dispoForm.outcome}`);
      setDispositionModal(false);
      loadData();
    } catch (err: any) {
      setNotice(`Disposition failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  // Bay Transfer Submit
  const handleBayTransfer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.patch(`/emergency/case/${selectedCase.id}/location`, {
        bedLocation: transferBay,
        notes: transferNotes,
      });
      setNotice(`Patient transferred to ${transferBay}`);
      setBayModal(false);
      loadData();
    } catch (err: any) {
      setNotice(`Bay transfer failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const loadTimeline = async (caseId: string) => {
    try {
      const res = await api.get(`/emergency/case/${caseId}/timeline`);
      setCaseTimeline(res.data?.timeline || []);
    } catch {
      setCaseTimeline([]);
    }
  };

  const openClinicalHub = (
    row: any,
    tab: "vitals" | "note" | "meds" | "proc" | "referral" | "handover" | "reconcile" | "billing" | "timeline" = "vitals",
  ) => {
    setSelectedCase(row);
    setClinicalTab(tab);
    setReconcileForm({ patientId: row.patientId || "", confirmOverwrite: false, notes: "" });
    setClinicalHubModal(true);
    if (tab === "timeline") {
      loadTimeline(row.id);
    }
  };

  const handleVitalObservationSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      if (vitalObsForm.revisedAcuity) {
        await api.post(`/emergency/case/${selectedCase.id}/reassessment`, {
          revisedAcuity: vitalObsForm.revisedAcuity,
          pulseRate: vitalObsForm.pulseRate ? Number(vitalObsForm.pulseRate) : undefined,
          respiratoryRate: vitalObsForm.respiratoryRate ? Number(vitalObsForm.respiratoryRate) : undefined,
          temperature: vitalObsForm.temperature ? Number(vitalObsForm.temperature) : undefined,
          oxygenSaturation: vitalObsForm.oxygenSaturation ? Number(vitalObsForm.oxygenSaturation) : undefined,
          bloodPressure:
            vitalObsForm.systolicBp && vitalObsForm.diastolicBp
              ? `${vitalObsForm.systolicBp}/${vitalObsForm.diastolicBp}`
              : undefined,
          gcs: vitalObsForm.gcs ? Number(vitalObsForm.gcs) : undefined,
          disabilityAvpu: vitalObsForm.disabilityAvpu,
          painScale: vitalObsForm.painScale ? Number(vitalObsForm.painScale) : undefined,
          notes: vitalObsForm.notes,
        });
      } else {
        await api.post(`/emergency/case/${selectedCase.id}/vitals`, {
          systolicBp: vitalObsForm.systolicBp ? Number(vitalObsForm.systolicBp) : undefined,
          diastolicBp: vitalObsForm.diastolicBp ? Number(vitalObsForm.diastolicBp) : undefined,
          pulseRate: vitalObsForm.pulseRate ? Number(vitalObsForm.pulseRate) : undefined,
          respiratoryRate: vitalObsForm.respiratoryRate ? Number(vitalObsForm.respiratoryRate) : undefined,
          temperature: vitalObsForm.temperature ? Number(vitalObsForm.temperature) : undefined,
          oxygenSaturation: vitalObsForm.oxygenSaturation ? Number(vitalObsForm.oxygenSaturation) : undefined,
          gcs: vitalObsForm.gcs ? Number(vitalObsForm.gcs) : undefined,
          disabilityAvpu: vitalObsForm.disabilityAvpu,
          painScale: vitalObsForm.painScale ? Number(vitalObsForm.painScale) : undefined,
          notes: vitalObsForm.notes,
        });
      }
      setNotice("Serial observation & reassessment recorded.");
      loadData();
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Observation failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleClinicalNoteSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/clinical-note`, clinicalNoteForm);
      setNotice("ED clinical assessment note saved.");
      loadData();
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Clinical note failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleMedicationSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/medication`, medForm);
      setNotice(`Medication ${medForm.status}: ${medForm.medicationName}`);
      loadData();
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Medication failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleProcedureSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/procedure`, procForm);
      setNotice(`ED procedure logged: ${procForm.procedureName}`);
      loadData();
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Procedure failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleReferralSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/referral`, referralForm);
      setNotice(`Referral sent to ${referralForm.targetDepartment}`);
      loadData();
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Referral failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleHandoverSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.post(`/emergency/case/${selectedCase.id}/handover`, handoverForm);
      setNotice(`ISBAR handover submitted to ${handoverForm.receivingClinician}`);
      loadData();
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Handover failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleReconcileSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      await api.patch(`/emergency/case/${selectedCase.id}/reconcile`, reconcileForm);
      setNotice(`Patient identity reconciled to ${reconcileForm.patientId}`);
      loadData();
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Identity reconciliation failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleBillingSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedCase) return;
    setSubmittingAction(true);
    try {
      const res = await api.post(`/emergency/case/${selectedCase.id}/billing`, {
        ...billingForm,
        amount: Number(billingForm.amount),
        quantity: Number(billingForm.quantity || 1),
      });
      setNotice(
        res.data?.skipped
          ? `Charge already captured: ${billingForm.serviceCode}`
          : `ED charge captured: ${billingForm.serviceCode}`,
      );
      loadTimeline(selectedCase.id);
    } catch (err: any) {
      setNotice(`Billing capture failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleConfigSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmittingAction(true);
    try {
      await api.post("/emergency/config", {
        reassessmentSlaMinutes: {
          LEVEL_1: Number(configForm.level1ReassessmentMinutes || 15),
          LEVEL_2: Number(configForm.level2ReassessmentMinutes || 30),
          LEVEL_3: Number(configForm.level3ReassessmentMinutes || 60),
          LEVEL_4: Number(configForm.level4ReassessmentMinutes || 120),
          LEVEL_5: Number(configForm.level5ReassessmentMinutes || 240),
        },
        referralEscalationSlaMinutes: Number(configForm.referralEscalationSlaMinutes || 20),
        bays: edBays.map((b: any) => ({ id: b.id, name: b.name, area: b.area || b.type || "ACUTE", capacity: 1 })),
      });
      setNotice("ED configuration saved.");
      setConfigModal(false);
      loadData();
    } catch (err: any) {
      setNotice(`Config update failed: ${err?.response?.data?.message || err?.message}`);
    } finally {
      setSubmittingAction(false);
    }
  };

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c: any) => {
      if (areaFilter !== "ALL" && String(c.treatmentArea || "").toUpperCase() !== areaFilter) {
        return false;
      }
      if (overdueOnly && !c.reassessmentOverdue) return false;
      if (!q) return true;
      const searchable = [
        c.patientName,
        c.patientCode,
        c.id,
        c.temporaryId,
        c.status,
        c.bedLocation,
        c.treatmentArea,
        c.chiefComplaint,
        c.arrivalMode,
        ...(Array.isArray(c.criticalFlags) ? c.criticalFlags : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [cases, search, areaFilter, overdueOnly]);

  const tableRows = filteredCases.map((row: any) => {
    let colorClass = "bg-slate-100 text-slate-700";
    if (row.triageColor === "RED" || row.triageLevel === "LEVEL_1") colorClass = "bg-red-100 text-red-700 border-red-200";
    if (row.triageColor === "ORANGE" || row.triageLevel === "LEVEL_2") colorClass = "bg-orange-100 text-orange-700 border-orange-200";
    if (row.triageColor === "YELLOW" || row.triageLevel === "LEVEL_3") colorClass = "bg-yellow-100 text-yellow-700 border-yellow-200";
    if (row.triageColor === "GREEN" || row.triageLevel === "LEVEL_4") colorClass = "bg-green-100 text-green-700 border-green-200";

    const criticalFlags = Array.isArray(row.criticalFlags)
      ? row.criticalFlags.filter(Boolean).map((flag: unknown) => formatEmergencyLabel(flag))
      : [];
    const acuityLabel = `${row.triageLevel || "PENDING"}${row.triageColor ? ` · ${row.triageColor}` : ""}`;
    const statusLabel = formatEmergencyLabel(row.status, "Status unavailable");

    return {
      id: row.id,
      patient: (
        <div className="emergency-patient-cell">
          <div className="font-bold text-slate-900">
            {row.patientName || "Unknown Patient"}
          </div>
          <div className="emergency-patient-meta">
            {row.patientCode || row.temporaryId || "Temporary identity"}
            {row.isUnknownPatient && (
              <span className="emergency-row-tag is-warning">Unknown identity</span>
            )}
            {row.reassessmentOverdue && (
              <span className="emergency-row-tag is-danger">Overdue +{row.overdueMinutes || 1}m</span>
            )}
          </div>
        </div>
      ),
      arrival: (
        <div className="emergency-arrival-cell">
          <strong>{formatEmergencyTime(row.arrivedAt)}</strong>
          <span>{formatArrivalMode(row.arrivalMode)}</span>
        </div>
      ),
      complaint: <span className="emergency-complaint-cell">{row.chiefComplaint || row.condition || "Not recorded"}</span>,
      wait: (
        <span className={row.waitingMinutes > 60 ? "emergency-wait is-long" : "emergency-wait"}>
          {row.waitingMinutes != null ? `${row.waitingMinutes} min` : "Not recorded"}
        </span>
      ),
      location: (
        <button
          onClick={() => {
            setSelectedCase(row);
            setTransferBay(row.bedLocation || "ACUTE_BAY_1");
            setBayModal(true);
          }}
          className="emergency-location-button"
        >
          <span>{row.bedLocation || "Unassigned bay"}</span>
          <small>{formatEmergencyLabel(row.treatmentArea, "Area not assigned")}</small>
        </button>
      ),
      vitals: (
        <div className="emergency-vitals-cell">
          <span>{row.vitalsSummary || "Vitals pending"}</span>
          {criticalFlags.length > 0 ? (
            <span className="emergency-alert-text">{criticalFlags.join(" · ")}</span>
          ) : (
            <span className="emergency-alert-text is-muted">No active alerts</span>
          )}
        </div>
      ),
      triage: (
        <span className={`emergency-acuity-badge ${colorClass}`}>
          {acuityLabel}
        </span>
      ),
      status: <span className="emergency-status-badge">{statusLabel}</span>,
      actions: (
        <div className="flex flex-wrap items-center gap-1">
          <button
            title="Clinical Care, Vitals, Meds, Referrals, Identity & Timeline"
            onClick={() => openClinicalHub(row, "vitals")}
            style={{ borderRadius: "0px" }}
            className="p-1.5 text-xs bg-sky-50 text-sky-800 hover:bg-sky-100 font-bold border border-sky-300"
          >
            🩺 Care
          </button>
          <button
            title="Resuscitation Timeline"
            onClick={() => {
              setSelectedCase(row);
              setResusModal(true);
            }}
            style={{ borderRadius: "0px" }}
            className="p-1.5 text-xs bg-red-50 text-red-700 hover:bg-red-100 font-bold border border-red-200"
          >
            ⚡ Resus
          </button>
          <button
            title="Trauma Assessment"
            onClick={() => {
              setSelectedCase(row);
              setTraumaModal(true);
            }}
            style={{ borderRadius: "0px" }}
            className="p-1.5 text-xs bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold border border-amber-200"
          >
            🩹 Trauma
          </button>
          <button
            title="STAT Order"
            onClick={() => {
              setSelectedCase(row);
              setStatOrderModal(true);
            }}
            style={{ borderRadius: "0px" }}
            className="p-1.5 text-xs bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold border border-purple-200"
          >
            🧪 STAT
          </button>
          <button
            title="Formal Disposition"
            onClick={() => {
              setSelectedCase(row);
              setDispositionModal(true);
            }}
            style={{ borderRadius: "0px" }}
            className="p-1.5 text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold border border-emerald-200"
          >
            🚪 Dispo
          </button>
        </div>
      ),
    };
  });

  return (
    <>
      <div className="emergency-command-center">
      {notice && (
        <div
          className={`module-toast patient-action-toast ${
            notice.toLowerCase().includes("failed") ? "is-error" : "is-success"
          }`}
          role="status"
        >
          <span className="patient-action-toast-icon">{notice.toLowerCase().includes("failed") ? "!" : "✓"}</span>
          <div className="patient-action-toast-content">
            <strong>{notice.toLowerCase().includes("failed") ? "Action Alert" : "Action Completed"}</strong>
            <span>{notice}</span>
          </div>
          <button type="button" className="patient-action-toast-close" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}

      {/* Main Header / View Controller */}
      <div className="emergency-command-header p-4 bg-white border-b flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-800">Emergency Department (ED)</h1>
            <span style={{ borderRadius: "0px" }} className="px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
              LIVE RESUS
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Real-time trauma intake, resuscitation milestones, STAT pathways, reassessment SLAs, and bed bay tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="ml-btn ml-btn-sm ml-btn-secondary"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            onClick={handleQuickUnknown}
            disabled={registering}
            className="ml-btn ml-btn-sm ml-btn-danger"
          >
            Quick Unknown (ER Mode)
          </button>

          <button
            type="button"
            onClick={() => setRegisterModal(true)}
            className="ml-btn ml-btn-sm ml-btn-primary"
          >
            + Register Case
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      {loadError ? (
        <div className="px-4 pt-3">
          <WorkspaceErrorBanner
            title={loadDenied ? "Emergency Department Access Restricted" : "Emergency Board Load Failed"}
            message={loadError}
            denied={loadDenied}
            onRetry={loadDenied ? undefined : () => void loadData()}
          />
        </div>
      ) : null}
      <div className="emergency-filter-bar px-4 py-2 bg-slate-50 border-b flex flex-wrap items-center gap-2 text-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by patient, temp ID, bay, complaint..."
          style={{ borderRadius: "0px" }}
          className="px-2.5 py-1.5 border bg-white text-xs w-64"
        />
        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          style={{ borderRadius: "0px" }}
          className="px-2.5 py-1.5 border bg-white text-xs font-medium"
        >
          <option value="ALL">All Treatment Areas</option>
          <option value="RESUS">Resuscitation</option>
          <option value="TRAUMA">Trauma</option>
          <option value="ACUTE">Acute / Adult</option>
          <option value="OBSERVATION">Observation</option>
          <option value="ISOLATION">Isolation</option>
        </select>
        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border bg-white font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
          />
          Overdue Reassessments Only ({dashboard?.totals?.overdueReassessments || 0})
        </label>
        <span className="ml-auto text-slate-500 font-medium">
          Unreconciled Unknowns: {dashboard?.totals?.unreconciledUnknownPatients || 0} · Pending Referrals:{" "}
          {dashboard?.totals?.pendingReferrals || 0}
        </span>
      </div>

      {/* Content View: Bay Board or Standard Table */}
      {viewMode === "bay_board" ? (
        <div className="p-4 bg-slate-50 min-h-[calc(100vh-140px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {edBays.map((bay: any) => {
              const bayPatients = filteredCases.filter(
                (c) =>
                  (c.bedLocation === bay.id || c.bedLocation === bay.name) &&
                  !["DISCHARGED", "DECEASED", "ABSCONDED", "LEFT_WITHOUT_BEING_SEEN"].includes(c.status)
              );

              return (
                <div key={bay.id} style={{ borderRadius: "0px" }} className="bg-white border shadow-sm flex flex-col overflow-hidden">
                  <div className="p-3 border-b flex items-center justify-between" style={{ borderTop: `4px solid ${bay.color}` }}>
                    <div className="font-bold text-xs text-slate-800">{bay.name}</div>
                    <span style={{ borderRadius: "0px" }} className="text-xs px-2 py-0.5 bg-slate-100 font-semibold text-slate-600">
                      {bayPatients.length}
                    </span>
                  </div>

                  <div className="p-2 flex-1 space-y-2 min-h-[160px] max-h-[400px] overflow-y-auto">
                    {bayPatients.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400 italic py-6">
                        Bay Available
                      </div>
                    ) : (
                      bayPatients.map((pat) => (
                        <div
                          key={pat.id}
                          style={{ borderRadius: "0px" }}
                          className="p-2.5 border bg-slate-50 hover:bg-slate-100 transition space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {pat.patientName || "Unknown"}
                            </span>
                            <span
                              style={{ borderRadius: "0px" }}
                              className={`text-[10px] px-1.5 py-0.5 font-black ${
                                pat.triageLevel === "LEVEL_1"
                                  ? "bg-red-600 text-white"
                                  : pat.triageLevel === "LEVEL_2"
                                  ? "bg-orange-500 text-white"
                                  : "bg-amber-400 text-slate-900"
                              }`}
                            >
                              {pat.triageLevel || "TRIAGE"}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-600 truncate">
                            {pat.patientCode || pat.temporaryId} · Wait: {pat.waitingMinutes || 0}m
                            {pat.reassessmentOverdue ? ` · OVERDUE +${pat.overdueMinutes}m` : ""}
                          </div>

                          <div className="text-[11px] text-slate-500 line-clamp-1 italic">
                            "{pat.chiefComplaint || "Emergency case"}"
                          </div>

                          <div className="pt-1 flex items-center gap-1 border-t">
                            <button
                              onClick={() => openClinicalHub(pat, "vitals")}
                              style={{ borderRadius: "0px" }}
                              className="text-[10px] px-1.5 py-0.5 bg-sky-100 text-sky-800 font-semibold"
                            >
                              Care
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCase(pat);
                                setResusModal(true);
                              }}
                              style={{ borderRadius: "0px" }}
                              className="text-[10px] px-1.5 py-0.5 bg-red-100 text-red-700 font-semibold"
                            >
                              Resus
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCase(pat);
                                setStatOrderModal(true);
                              }}
                              style={{ borderRadius: "0px" }}
                              className="text-[10px] px-1.5 py-0.5 bg-purple-100 text-purple-700 font-semibold"
                            >
                              STAT
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCase(pat);
                                setDispositionModal(true);
                              }}
                              style={{ borderRadius: "0px" }}
                              className="text-[10px] px-1.5 py-0.5 bg-emerald-100 text-emerald-700 font-semibold ml-auto"
                            >
                              Dispo
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <SimpleModulePlaceholder
          className="emergency-active-cases"
          title="Emergency Room (ER) Active Cases"
          subtitle="Live tracking of critical cases, triage levels, reassessment SLAs, and rapid care workflows"
          icon={<ModuleIcon name="warning" />}
          stats={[
            { label: "Active ER Cases", value: dashboard?.totals?.activeCases || cases.length, color: "#1e3a8a" },
            { label: "Red / Resus (L1)", value: dashboard?.totals?.level1 || 0, color: "#dc2626" },
            { label: "Overdue Reassessments", value: dashboard?.totals?.overdueReassessments || 0, color: "#b91c1c" },
            { label: "Pending Referrals", value: dashboard?.totals?.pendingReferrals || 0, color: "#f59e0b" },
          ]}
          columns={[
            { label: "Patient", key: "patient", className: "font-bold" },
            { label: "Acuity", key: "triage" },
            { label: "Arrival", key: "arrival" },
            { label: "Wait", key: "wait" },
            { label: "Bay / Location", key: "location" },
            { label: "Chief Complaint", key: "complaint" },
            { label: "Vitals / Alerts", key: "vitals" },
            { label: "Status", key: "status" },
            { label: "Actions", key: "actions" },
          ]}
          rows={tableRows}
          moduleKey="emergency"
          useProvidedRows
          showSearch={false}
        />
      )}
      </div>

      <EmergencyWorkflowFormsModal
        modal={
          registerModal
            ? "register"
            : resusModal
              ? "resus"
              : traumaModal
                ? "trauma"
                : statOrderModal
                  ? "stat"
                  : bayModal
                    ? "bay"
                    : clinicalHubModal
                      ? "clinical"
                      : dispositionModal
                        ? "disposition"
                        : configModal
                          ? "config"
                          : null
        }
        onClose={closeAllEmergencyModals}
        onStageChange={openEmergencyModal}
        selectedCase={selectedCase}
        edBays={edBays}
        registering={registering}
        submittingAction={submittingAction}
        formData={formData}
        onFormDataChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
        onSubmitRegister={() => void handleRegister()}
        resusSeconds={resusSeconds}
        resusTimerActive={resusTimerActive}
        onToggleResusTimer={() => setResusTimerActive((prev) => !prev)}
        resusEvents={resusEvents}
        resusForm={resusForm}
        onResusFormChange={(patch) => setResusForm((prev) => ({ ...prev, ...patch }))}
        onSubmitResus={() => void handleAddResusEvent()}
        traumaForm={traumaForm}
        onTraumaFormChange={(patch) => setTraumaForm((prev) => ({ ...prev, ...patch }))}
        calculatedIss={calculatedIss}
        issSeverityLabel={issSeverityLabel}
        onSubmitTrauma={() => void handleTraumaSubmit()}
        statForm={statForm}
        onStatFormChange={(patch) => setStatForm((prev) => ({ ...prev, ...patch }))}
        onSubmitStatOrder={() => void handleStatOrderSubmit()}
        transferBay={transferBay}
        onTransferBayChange={setTransferBay}
        transferNotes={transferNotes}
        onTransferNotesChange={setTransferNotes}
        onSubmitBayTransfer={() => void handleBayTransfer()}
        clinicalTab={clinicalTab}
        onClinicalTabChange={(tab) => {
          setClinicalTab(tab);
          if (tab === "timeline" && selectedCase?.id) void loadTimeline(selectedCase.id);
        }}
        vitalObsForm={vitalObsForm}
        onVitalObsFormChange={(patch) => setVitalObsForm((prev) => ({ ...prev, ...patch }))}
        onSubmitVitalObs={() => void handleVitalObservationSubmit()}
        clinicalNoteForm={clinicalNoteForm}
        onClinicalNoteFormChange={(patch) => setClinicalNoteForm((prev) => ({ ...prev, ...patch }))}
        onSubmitClinicalNote={() => void handleClinicalNoteSubmit()}
        medForm={medForm}
        onMedFormChange={(patch) => setMedForm((prev) => ({ ...prev, ...patch }))}
        onSubmitMedication={() => void handleMedicationSubmit()}
        procForm={procForm}
        onProcFormChange={(patch) => setProcForm((prev) => ({ ...prev, ...patch }))}
        onSubmitProcedure={() => void handleProcedureSubmit()}
        referralForm={referralForm}
        onReferralFormChange={(patch) => setReferralForm((prev) => ({ ...prev, ...patch }))}
        onSubmitReferral={() => void handleReferralSubmit()}
        handoverForm={handoverForm}
        onHandoverFormChange={(patch) => setHandoverForm((prev) => ({ ...prev, ...patch }))}
        onSubmitHandover={() => void handleHandoverSubmit()}
        reconcileForm={reconcileForm}
        onReconcileFormChange={(patch) => setReconcileForm((prev) => ({ ...prev, ...patch }))}
        onSubmitReconcile={() => void handleReconcileSubmit()}
        billingForm={billingForm}
        onBillingFormChange={(patch) => setBillingForm((prev) => ({ ...prev, ...patch }))}
        onSubmitBilling={() => void handleBillingSubmit()}
        caseTimeline={caseTimeline}
        dispoForm={dispoForm}
        onDispoFormChange={(patch) => setDispoForm((prev) => ({ ...prev, ...patch }))}
        onSubmitDisposition={() => void handleDispositionSubmit()}
        configForm={configForm}
        onConfigFormChange={(patch) => setConfigForm((prev) => ({ ...prev, ...patch }))}
        onSubmitConfig={() => void handleConfigSubmit()}
      />

      {showOrdersWorklist && (
        <div className="emergency-order-worklist">
          <OrderInbox
            inline
            destinationModule="EMERGENCY"
            onClose={() => setShowOrdersWorklist(false)}
          />
        </div>
      )}

      <StagedFormModal
        open={waitingListOpen}
        onClose={() => setWaitingListOpen(false)}
        moduleTitle="Emergency Queue"
        moduleSubtitle="A&E triage & bay intake waiting list"
        stages={[{ key: "waiting", title: "Waiting List", subtitle: `${waitingListRows.length} queued` }]}
        activeStage="waiting"
        heading="Emergency Waiting List"
        description="Queued patients awaiting Emergency Department triage or bay assignment."
        banner={{
          label: "EMERGENCY QUEUE",
          title: `${waitingListRows.length} Waiting`,
          line: "A&E triage intake desk",
          chip: waitingListLoading ? "SYNCING" : waitingListRows.length > 0 ? "ACTIVE" : "EMPTY",
          chipTone: waitingListRows.length > 0 ? "bad" : "mid",
        }}
        cancelLabel="Close"
        hidePrevNext
        footerExtra={
          <button type="button" className="prf-btn pri" onClick={() => { setWaitingListOpen(false); setRegisterModal(true); }}>
            + Register Case
          </button>
        }
      >
        {waitingListLoading ? (
          <p className="py-4 text-sm text-slate-600">Loading emergency waiting list...</p>
        ) : waitingListRows.length === 0 ? (
          <div className="py-4 text-sm text-slate-600">
            No queued patients waiting for Emergency Department intake.
          </div>
        ) : (
          <div className="space-y-2">
            {waitingListRows.map((row: any, idx: number) => (
              <div key={row.tokenId || row.id || idx} className="flex items-center justify-between gap-3 p-3 border border-slate-200 rounded-lg">
                <div>
                  <strong className="block text-sm">{row.patientName || row.name || "Queued Patient"}</strong>
                  <span className="text-xs text-slate-500">Token {row.tokenNumber || "-"} · {row.patientCode || row.mrn || "Walk-in"}</span>
                </div>
                <button
                  type="button"
                  className="ml-btn ml-btn-primary"
                  onClick={() => {
                    setFormData((cur) => ({ ...cur, patientId: row.patientId || "", identityType: row.patientId ? "REGISTERED" : "TEMPORARY" }));
                    setWaitingListOpen(false);
                    setRegisterModal(true);
                  }}
                >
                  Intake Case
                </button>
              </div>
            ))}
          </div>
        )}
      </StagedFormModal>
    </>
  );
}
