import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Baby,
  ClipboardCheck,
  Gauge,
  LineChart,
  RefreshCw,
  Search,
  SunMedium,
  Thermometer,
  Weight,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";
import { parseApiFailure, WorkspaceErrorBanner } from "../components/workspace/WorkspaceUi";
import { PatientQueueDialog } from "../components/queue/PatientQueueDialog";
import { StagedFormModal } from "../components/workspace/StagedFormModal";

const today = new Date().toISOString().slice(0, 10);

const emptyIncubator = {
  unitNumber: "",
  model: "",
  networkEnabled: false,
  setTemperatureC: "36.5",
  setHumidityPercent: "75",
  servoMode: "AIR_SERVO",
  status: "AVAILABLE",
};

const emptyAdmission = {
  patientId: "",
  newbornId: "",
  motherPatientId: "",
  gestationalAgeWeeks: "32",
  gestationalAgeMethod: "MATERNAL_DATES",
  birthWeightGrams: "1500",
  currentWeightGrams: "1500",
  sex: "UNKNOWN",
  admissionDiagnosis: "",
  admissionSource: "DELIVERY_ROOM",
  careLocation: "NICU",
  bedId: "",
  incubatorId: "",
  unitNumber: "",
  setTemperatureC: "36.5",
  setHumidityPercent: "75",
  servoMode: "AIR_SERVO",
  codeStatus: "FULL_RESUSCITATION",
  consentObtained: true,
  birthDateTime: "",
  birthLengthCm: "",
  headCircumferenceCm: "",
  deliveryMode: "VAGINAL",
  placeOfBirth: "DELIVERY_ROOM",
  apgar1: "",
  apgar5: "",
  apgar10: "",
  resuscitationHistory: "",
  maternalHistory: "",
  antenatalComplications: "",
  deliveryComplications: "",
  referringClinician: "",
  referralSource: "",
  requiredLevelOfCare: "LEVEL_III",
  respiratoryStatus: "",
  infectionSepsisRisk: "",
  oxygenRequirement: "",
  feedingStatus: "",
  ivAccess: "",
  currentMedications: "",
  bloodRequirement: "",
  isolationRequirement: "",
};

const emptySettings = {
  admissionId: "",
  incubatorId: "",
  unitNumber: "",
  setTemperatureC: "36.5",
  setHumidityPercent: "75",
  servoMode: "AIR_SERVO",
  reason: "",
};

const emptyTelemetry = {
  incubatorId: "",
  unitNumber: "",
  patientId: "",
  temperatureC: "36.7",
  humidityPercent: "76",
  skinTemperatureC: "36.6",
  airTemperatureC: "36.8",
  networkDeviceId: "",
};

const emptyDailyChart = {
  admissionId: "",
  patientId: "",
  recordDate: today,
  dayOfLife: "1",
  gestationalAgeWeeks: "32",
  birthWeightGrams: "1500",
  correctedAgeWeeks: "32",
  weightGrams: "1500",
  temperatureC: "36.7",
  heartRate: "145",
  respiratoryRate: "48",
  spo2Percent: "95",
  respiratorySupport: "NONE",
  fio2Percent: "21",
  cpapPressure: "",
  incubatorTemp: "36.5",
  incubatorHumidity: "75",
  phototherapy: false,
  phototherapyHours: "0",
  bilirubinTotal: "",
  feedingType: "EBM",
  feedVolumeMl: "20",
  feedMethod: "NGT",
  ivFluidVolumeMl: "30",
  urineVolumeMl: "45",
  stoolFrequency: "1",
  glucoseMgDl: "78",
  medicationsAdministered: "",
  proceduresPerformed: "",
  kangarooCareHours: "1",
  assessmentNotes: "",
  assessedBy: "",
  bloodPressure: "",
  map: "",
  painComfort: "",
  neurologicalStatus: "",
  apneaEvents: "0",
  bradycardiaEvents: "0",
  desaturationEvents: "0",
  respiratoryDevice: "",
  respiratoryMode: "",
  flowRate: "",
  peep: "",
  urineOutputMlKgHour: "",
  stoolNotes: "",
  feedTolerance: "TOLERATED",
  residualMl: "",
  totalFluidTargetMlKgDay: "",
  antibiotics: "",
  familyKmcNotes: "",
};

const emptyJaundice = {
  admissionId: "",
  patientId: "",
  ageHours: "24",
  gestationalAgeWeeks: "38",
  bilirubinMgDl: "9",
  previousBilirubinMgDl: "",
  phototherapyHours: "0",
};

const emptyWorkflow = {
  admissionId: "",
  patientId: "",
  action: "LIFECYCLE",
  status: "ONGOING_MONITORING",
  eventType: "DETERIORATION",
  severity: "ROUTINE",
  reason: "",
  destination: "",
  intervention: "",
  response: "",
  notes: "",
};

const emptySpell = {
  admissionId: "",
  spellType: "APNOEA",
  durationSeconds: "30",
  nadirSpO2: "",
  nadirHr: "",
  intervention: "STIMULATION",
  recoveredWithin60s: true,
  caffeineGiven: false,
  notes: "",
};

const emptyKmc = {
  admissionId: "",
  provider: "MOTHER",
  durationMinutes: "60",
  babyTempPreC: "",
  babyTempPostC: "",
  babyHrPost: "",
  babySpo2Post: "",
  feedingDuring: false,
  maternalComfortScore: "3",
  notes: "",
};

const emptySepsis = {
  admissionId: "",
  riskType: "EOS",
  maternalFeverIntrapartum: false,
  chorioamnionitis: false,
  prom: false,
  gbs: false,
  pretermLt35: false,
  neonatalFever: false,
  grunting: false,
  poorPerfusion: false,
  seizures: false,
  bloodCultureOrdered: false,
  cbc: "",
  crp: "",
  notes: "",
};

const emptyRebound = {
  admissionId: "",
  phototherapyStopDate: today,
  scheduledReboundDate: today,
  gestationalAgeAtBirth: "36",
  notes: "",
};

const fmtDate = (value: unknown) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "-";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const pretty = (value: unknown) =>
  String(value || "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const unwrapItems = (value: any) => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export default function NicuView() {
  const [dashboard, setDashboard] = useState<any>({});
  const [incubators, setIncubators] = useState<any[]>([]);
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [charts, setCharts] = useState<any[]>([]);
  const [jaundiceTrend, setJaundiceTrend] = useState<any[]>([]);
  const [growthTrend, setGrowthTrend] = useState<any>({});
  const [search, setSearch] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [modal, setModal] = useState<
    "" | "incubator" | "admission" | "settings" | "telemetry" | "daily" | "jaundice" | "workflow" | "spells" | "kmc" | "sepsis" | "rebound" |
    "registerNewborn" | "reconcile" | "config" | "worklists" | "reports" | "assessment" | "nursingTask" | "handover" | "medication" | "order" | "blood" | "transfer" | "discharge"
  >("");
  const [workspaceTab, setWorkspaceTab] = useState<"assessment" | "nursing" | "medications" | "diagnostics" | "blood" | "transfers" | "discharge" | "timeline">("assessment");
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [admissionTimeline, setAdmissionTimeline] = useState<any[]>([]);
  const [availableBeds, setAvailableBeds] = useState<any[]>([]);
  const [worklistsData, setWorklistsData] = useState<any>(null);
  const [reportsData, setReportsData] = useState<any>(null);
  const [registerNewbornForm, setRegisterNewbornForm] = useState({ firstName: "", lastName: "", sex: "FEMALE", birthDateTime: "", motherPatientId: "", birthOrder: "1", isTemporaryIdentity: false });
  const [reconcileForm, setReconcileForm] = useState({ firstName: "", lastName: "", gender: "FEMALE", motherPatientId: "", reason: "" });
  const [configForm, setConfigForm] = useState({ targetWeightGainGKgDay: "10", poorWeightGainDays: "3", prematurityHumidityMinPercent: "70", observationOverdueMinutes: "120", nicuAdmissionCode: "", nicuDailyCode: "" });
  const [assessmentForm, setAssessmentForm] = useState({ initialCondition: "", respiratoryAssessment: "", cardiovascularAssessment: "", neurologicalAssessment: "", feedingAssessment: "", skinFindings: "", problemsList: "", carePlan: "" });
  const [nursingTaskForm, setNursingTaskForm] = useState({ title: "", category: "NEONATAL_CARE", priority: "ROUTINE", assignedTo: "", feedingVolumeMl: "", notes: "" });
  const [handoverForm, setHandoverForm] = useState({ shift: "DAY", incomingNurse: "", feedingPlan: "", fluidBalanceSummary: "", summary: "" });
  const [medForm, setMedForm] = useState({ medicationName: "", prescribedDose: "", route: "IV", frequency: "BD", indication: "", priority: "URGENT" });
  const [diagOrderForm, setDiagOrderForm] = useState({ destinationModule: "LABORATORY", testName: "", priority: "URGENT", clinicalIndication: "", notes: "" });
  const [bloodForm, setBloodForm] = useState({ componentType: "PRBC", unitsRequested: "1", urgency: "URGENT", indication: "" });
  const [transferForm, setTransferForm] = useState({ destinationModule: "NEONATAL_WARD", destinationLocation: "NEONATAL_WARD", destinationBedId: "", receivingClinician: "", handoverNotes: "", reason: "" });
  const [dischargeForm, setDischargeForm] = useState({ disposition: "HOME", finalDiagnosis: "", dischargeWeightGrams: "", feedingInstructions: "", followUpDate: "", followUpInstructions: "", dischargeSummary: "", clinicallyStable: true, feedingEstablished: true, thermoregulationMaintained: true, medicationsReconciled: true, screeningCompleted: true, parentEducationCompleted: true });
  const [incubatorForm, setIncubatorForm] = useState(emptyIncubator);
  const [admissionForm, setAdmissionForm] = useState(emptyAdmission);
  const [settingsForm, setSettingsForm] = useState(emptySettings);
  const [telemetryForm, setTelemetryForm] = useState(emptyTelemetry);
  const [dailyForm, setDailyForm] = useState(emptyDailyChart);
  const [jaundiceForm, setJaundiceForm] = useState(emptyJaundice);
  const [workflowForm, setWorkflowForm] = useState(emptyWorkflow);
  const [lastCalculation, setLastCalculation] = useState<any>(null);
  const [lastJaundice, setLastJaundice] = useState<any>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadDenied, setLoadDenied] = useState(false);
  const [saving, setSaving] = useState("");
  const [waitingListOpen, setWaitingListOpen] = useState(false);
  const [queueDialogOpen, setQueueDialogOpen] = useState(false);
  const [waitingListLoading, setWaitingListLoading] = useState(false);
  const [waitingListRows, setWaitingListRows] = useState<any[]>([]);
  const [spellForm, setSpellForm] = useState(emptySpell);
  const [kmcForm, setKmcForm] = useState(emptyKmc);
  const [sepsisForm, setSepsisForm] = useState(emptySepsis);
  const [reboundForm, setReboundForm] = useState(emptyRebound);
  const [spells, setSpells] = useState<any[]>([]);
  const [kmcSessions, setKmcSessions] = useState<any[]>([]);
  const [sepsisRisks, setSepsisRisks] = useState<any[]>([]);

  const showNotice = (text: string, tone: "success" | "warning" | "error" = "success") => {
    setNotice({ tone, text });
    window.setTimeout(() => setNotice((current) => (current?.text === text ? null : current)), tone === "success" ? 3200 : 5200);
  };

  const load = async () => {
    setLoading(true);
    setLoadError("");
    setLoadDenied(false);
    try {
      const [dashRes, incRes, admRes, chartRes, bedsRes] = await Promise.allSettled([
        api.get("/nicu/dashboard"),
        api.get("/nicu/incubators", { params: { search: search.trim() || undefined } }),
        api.get("/nicu/admissions", { params: { search: search.trim() || undefined } }),
        api.get("/nicu/daily-charts", { params: { limit: 200 } }),
        api.get("/nicu/beds"),
      ]);
      const admRows = admRes.status === "fulfilled" ? unwrapItems(admRes.value.data) : [];
      const chartRows = chartRes.status === "fulfilled" ? unwrapItems(chartRes.value.data) : [];
      setDashboard(dashRes.status === "fulfilled" ? dashRes.value.data || {} : {});
      setIncubators(incRes.status === "fulfilled" ? unwrapItems(incRes.value.data) : []);
      setAdmissions(admRows);
      setCharts(chartRows);
      setAvailableBeds(
        bedsRes.status === "fulfilled"
          ? Array.isArray(bedsRes.value.data)
            ? bedsRes.value.data
            : unwrapItems(bedsRes.value.data)
          : [],
      );
      const primaryErr =
        admRes.status === "rejected"
          ? admRes.reason
          : dashRes.status === "rejected"
            ? dashRes.reason
            : incRes.status === "rejected"
              ? incRes.reason
              : null;
      if (primaryErr) {
        const info = parseApiFailure(primaryErr, "NICU worklist data could not be loaded.");
        setLoadDenied(info.denied);
        setLoadError(info.message);
      }
      const patientId = selectedPatientId || admRows[0]?.patientId || chartRows[0]?.patientId || "";
      if (patientId) {
        setSelectedPatientId(patientId);
        await loadPatientTrends(patientId, admRows.find((a: any) => a.patientId === patientId));
      }
    } catch (error: any) {
      const info = parseApiFailure(error, "NICU data could not be loaded.");
      setLoadDenied(info.denied);
      setLoadError(info.message);
      showNotice(info.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const loadPatientTrends = async (patientId: string, explicitAdmission?: any) => {
    try {
      const [growthRes, jaundiceRes] = await Promise.all([
        api.get(`/nicu/growth/${encodeURIComponent(patientId)}`).catch(() => ({ data: {} })),
        api.get(`/nicu/jaundice/${encodeURIComponent(patientId)}`).catch(() => ({ data: { items: [] } })),
      ]);
      setGrowthTrend(growthRes.data || {});
      setJaundiceTrend(unwrapItems(jaundiceRes.data));
    } catch {
      setGrowthTrend({});
      setJaundiceTrend([]);
    }
    const admission = explicitAdmission || admissions.find((a) => a.patientId === patientId);
    if (admission?.admissionId) {
      const admId = admission.admissionId;
      const [spellRes, kmcRes, sepsisRes, profileRes, tlRes] = await Promise.all([
        api.get(`/nicu/admissions/${encodeURIComponent(admId)}/spells`).catch(() => ({ data: { items: [] } })),
        api.get(`/nicu/admissions/${encodeURIComponent(admId)}/kmc`).catch(() => ({ data: { items: [] } })),
        api.get(`/nicu/admissions/${encodeURIComponent(admId)}/sepsis-risk`).catch(() => ({ data: { items: [] } })),
        api.get(`/nicu/admissions/${encodeURIComponent(admId)}/profile`).catch(() => ({ data: null })),
        api.get(`/nicu/admissions/${encodeURIComponent(admId)}/timeline`).catch(() => ({ data: { timeline: [] } })),
      ]);
      setSpells(unwrapItems(spellRes.data));
      setKmcSessions(unwrapItems(kmcRes.data));
      setSepsisRisks(unwrapItems(sepsisRes.data));
      if (profileRes.data) setSelectedProfile(profileRes.data);
      setAdmissionTimeline(Array.isArray(tlRes.data?.timeline) ? tlRes.data.timeline : []);
    }
  };

  const openConfigModal = async () => {
    try {
      const res = await api.get("/nicu/config");
      const cfg = res.data || {};
      setConfigForm({
        targetWeightGainGKgDay: String(cfg.targetWeightGainGKgDay ?? 10),
        poorWeightGainDays: String(cfg.poorWeightGainDays ?? 3),
        prematurityHumidityMinPercent: String(cfg.prematurityHumidityMinPercent ?? 70),
        observationOverdueMinutes: String(cfg.observationOverdueMinutes ?? 120),
        nicuAdmissionCode: cfg.billingTariffs?.NICU_ADMISSION?.serviceCode || "",
        nicuDailyCode: cfg.billingTariffs?.NICU_DAILY_CARE?.serviceCode || "",
      });
      setModal("config");
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Failed to load NICU policy configuration.", "error");
    }
  };

  const openWorklistsModal = async () => {
    try {
      const res = await api.get("/nicu/worklists");
      setWorklistsData(res.data || {});
      setModal("worklists");
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Failed to load NICU worklists.", "error");
    }
  };

  const openReportsModal = async () => {
    try {
      const res = await api.get("/nicu/reports");
      setReportsData(res.data || {});
      setModal("reports");
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Failed to load NICU reports.", "error");
    }
  };

  const handleRegisterNewborn = async (e: FormEvent) => {
    e.preventDefault();
    setSaving("registerNewborn");
    try {
      const res = await api.post("/nicu/newborns/register", {
        ...registerNewbornForm,
        birthOrder: Number(registerNewbornForm.birthOrder || 1),
      });
      setAdmissionForm((prev) => ({
        ...prev,
        patientId: res.data?.id || prev.patientId,
        motherPatientId: res.data?.motherPatientId || prev.motherPatientId,
        sex: res.data?.gender || prev.sex,
      }));
      setModal("admission");
      showNotice(`Newborn registered (${res.data?.patientCode || res.data?.id}). Complete admission details.`);
      await load();
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Newborn registration failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleReconcileIdentity = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.patientId) return;
    setSaving("reconcile");
    try {
      await api.post(`/nicu/newborns/${encodeURIComponent(selectedAdmission.patientId)}/reconcile`, reconcileForm);
      setModal("");
      showNotice("Newborn identity reconciled with audit trail.");
      await load();
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Identity reconciliation failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSaving("config");
    try {
      const billingTariffs: Record<string, any> = {};
      if (configForm.nicuAdmissionCode.trim()) billingTariffs.NICU_ADMISSION = { serviceCode: configForm.nicuAdmissionCode.trim(), serviceName: "NICU Admission" };
      if (configForm.nicuDailyCode.trim()) billingTariffs.NICU_DAILY_CARE = { serviceCode: configForm.nicuDailyCode.trim(), serviceName: "NICU Daily Critical Care" };
      await api.post("/nicu/config", {
        targetWeightGainGKgDay: Number(configForm.targetWeightGainGKgDay),
        poorWeightGainDays: Number(configForm.poorWeightGainDays),
        prematurityHumidityMinPercent: Number(configForm.prematurityHumidityMinPercent),
        observationOverdueMinutes: Number(configForm.observationOverdueMinutes),
        billingTariffs,
      });
      setModal("");
      showNotice("NICU institutional policy saved.");
      await load();
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Policy update failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleSaveAssessment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("assessment");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/clinical-assessment`, {
        ...assessmentForm,
        problemsList: assessmentForm.problemsList.split(",").map((s) => s.trim()).filter(Boolean),
      });
      setModal("");
      showNotice("Neonatal clinical assessment signed and recorded.");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Assessment could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleSaveNursingTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("nursingTask");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/nursing-tasks`, {
        ...nursingTaskForm,
        feedingVolumeMl: nursingTaskForm.feedingVolumeMl ? Number(nursingTaskForm.feedingVolumeMl) : undefined,
      });
      setModal("");
      setNursingTaskForm({ title: "", category: "NEONATAL_CARE", priority: "ROUTINE", assignedTo: "", feedingVolumeMl: "", notes: "" });
      showNotice("Neonatal nursing task created.");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Nursing task failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: string) => {
    if (!selectedAdmission) return;
    try {
      await api.patch(`/nicu/nursing-tasks/${encodeURIComponent(taskId)}`, { status });
      showNotice(`Nursing task marked ${status}.`);
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Task update failed.", "error");
    }
  };

  const handleSaveHandover = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("handover");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/handover`, handoverForm);
      setModal("");
      showNotice("Shift handover signed.");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Shift handover failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleSaveMedication = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("medication");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/medications`, medForm);
      setModal("");
      setMedForm({ medicationName: "", prescribedDose: "", route: "IV", frequency: "BD", indication: "", priority: "URGENT" });
      showNotice("Neonatal medication prescribed to Pharmacy queue (awaiting verification & MAR).");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Medication prescription failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleVerifyMed = async (orderId: string) => {
    if (!selectedAdmission) return;
    try {
      await api.post(`/nicu/medications/${encodeURIComponent(orderId)}/verify`, { notes: "Pharmacy verified for neonatal weight" });
      showNotice("Medication verified & dispensed (ready for nurse MAR).");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Verification failed.", "error");
    }
  };

  const handleMarAction = async (orderId: string, status: string) => {
    if (!selectedAdmission) return;
    try {
      await api.post(`/nicu/medications/${encodeURIComponent(orderId)}/mar`, { status });
      showNotice(`MAR recorded: ${status}.`);
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "MAR action failed.", "error");
    }
  };

  const handleSaveDiagOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("order");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/orders`, diagOrderForm);
      setModal("");
      setDiagOrderForm({ destinationModule: "LABORATORY", testName: "", priority: "URGENT", clinicalIndication: "", notes: "" });
      showNotice("Diagnostic order dispatched to Orders Engine.");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Diagnostic order failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleReviewDiagOrder = async (orderId: string) => {
    if (!selectedAdmission) return;
    try {
      await api.post(`/nicu/orders/${encodeURIComponent(orderId)}/review`, { resultSummary: "Reviewed in NICU clinical workspace" });
      showNotice("Diagnostic result acknowledged.");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Diagnostic review failed.", "error");
    }
  };

  const handleRequestBlood = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("blood");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/blood-requests`, {
        ...bloodForm,
        unitsRequested: Number(bloodForm.unitsRequested || 1),
      });
      setModal("");
      showNotice("Blood Bank request submitted with newborn encounter traceability.");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Blood request failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleRequestTransfer = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("transfer");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/transfers`, transferForm);
      setModal("");
      showNotice("Newborn transfer requested via Patient Movement Engine (mother location unchanged).");
      await loadPatientTrends(selectedAdmission.patientId, selectedAdmission);
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Transfer request failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const handleConfirmTransfer = async (transferId: string) => {
    if (!selectedAdmission) return;
    try {
      await api.post(`/nicu/transfers/${encodeURIComponent(transferId)}/confirm`, {});
      showNotice("Newborn arrival & handover confirmed.");
      await load();
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Arrival confirmation failed.", "error");
    }
  };

  const handleDischargeNewborn = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission?.admissionId) return;
    setSaving("discharge");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/discharge-readiness`, dischargeForm);
      await api.post(`/nicu/admissions/${encodeURIComponent(selectedAdmission.admissionId)}/discharge`, {
        ...dischargeForm,
        dischargeWeightGrams: dischargeForm.dischargeWeightGrams ? Number(dischargeForm.dischargeWeightGrams) : undefined,
      });
      setModal("");
      showNotice("Neonatal discharge completed independently (visit/bed/incubator closed cleanly).");
      await load();
    } catch (err: any) {
      showNotice(err?.response?.data?.message || "Neonatal discharge failed.", "error");
    } finally {
      setSaving("");
    }
  };

  const loadWaitingList = async () => {
    setWaitingListLoading(true);
    try {
      const response = await api.get("/opd/queue/board", { params: { departmentId: "NICU" } });
      const payload = response.data?.data || response.data || {};
      setWaitingListRows(Array.isArray(payload?.tokens) ? payload.tokens : Array.isArray(payload) ? payload : []);
    } catch (error: any) {
      setWaitingListRows([]);
      showNotice(error?.response?.data?.message || "NICU waiting list could not be loaded.", "error");
    } finally {
      setWaitingListLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search.trim() ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const handleSidebarAction = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      if (action === "monitor-patient") {
        window.setTimeout(() => document.querySelector(".nicu-main")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        showNotice("NICU patient monitoring is ready. Select an admission to continue neonatal care.");
      }
      if (action === "queue-patient") {
        setQueueDialogOpen(true);
      }
    };
    const handleWaitingList = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string }>).detail;
      if (detail?.moduleKey !== "nicu") return;
      setWaitingListOpen(true);
      void loadWaitingList();
    };
    window.addEventListener("hmis:nicu-sidebar-action", handleSidebarAction);
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    return () => {
      window.removeEventListener("hmis:nicu-sidebar-action", handleSidebarAction);
      window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
    };
  }, []);
  useLiveRefresh(load, { intervalMs: 60000 });

  const totals = dashboard?.totals || {};
  const stats = [
    { label: "Incubators", value: totals.incubators ?? incubators.length, icon: Thermometer },
    { label: "Occupied", value: totals.occupiedIncubators ?? admissions.length, icon: Baby },
    { label: "Daily Charts", value: totals.dailyCharts ?? charts.length, icon: Activity },
    { label: "Phototherapy", value: totals.phototherapy ?? charts.filter((row) => row.phototherapy).length, icon: SunMedium },
    { label: "Growth Alerts", value: totals.growthAlerts ?? 0, icon: Weight },
    { label: "Jaundice Alerts", value: totals.jaundiceAlerts ?? 0, icon: AlertTriangle },
  ];

  const selectedAdmission = useMemo(
    () => admissions.find((row) => row.patientId === selectedPatientId) || admissions[0] || null,
    [admissions, selectedPatientId],
  );

  useWorkspaceSectionSync({
    moduleId: 51,
    onOverview: () => {
      setModal("");
      setWaitingListOpen(false);
      setQueueDialogOpen(false);
    },
    onAction: (action) => {
      setWaitingListOpen(false);
      setQueueDialogOpen(false);
      if (action === "register" || action === "registerNewborn") {
        setModal("registerNewborn");
        return;
      }
      if (action === "admission" || action === "incubator" || action === "settings" || action === "telemetry") {
        setModal(action);
        return;
      }
      if (action === "worklists") {
        void openWorklistsModal();
        return;
      }
      if (action === "reports") {
        void openReportsModal();
        return;
      }
      if (action === "config") {
        void openConfigModal();
        return;
      }
      const admissionActions = [
        "daily",
        "assessment",
        "jaundice",
        "kmc",
        "rebound",
        "spells",
        "sepsis",
        "nursingTask",
        "medication",
        "order",
        "blood",
        "workflow",
        "transfer",
        "handover",
        "discharge",
        "reconcile",
      ] as const;
      const matchedAction = admissionActions.find((a) => a === action);
      if (matchedAction) {
        if (!selectedAdmission) {
          showNotice("Select or admit a newborn before opening this form.", "warning");
          return;
        }
        if (matchedAction === "reconcile") {
          setReconcileForm({
            firstName: selectedProfile?.patient?.firstName || "",
            lastName: selectedProfile?.patient?.lastName || "",
            gender: selectedProfile?.patient?.gender || "FEMALE",
            motherPatientId: selectedAdmission.motherPatientId || "",
            reason: "",
          });
        } else if (matchedAction === "discharge") {
          setDischargeForm((f) => ({
            ...f,
            dischargeWeightGrams: String(selectedAdmission.currentWeightGrams || ""),
            finalDiagnosis: selectedAdmission.admissionDiagnosis || "",
          }));
        }
        setModal(matchedAction);
      }
    },
  });

  const saveIncubator = async (event: FormEvent) => {
    event.preventDefault();
    setSaving("incubator");
    try {
      await api.post("/nicu/incubators", incubatorForm);
      setIncubatorForm(emptyIncubator);
      setModal("");
      showNotice("Incubator registered with configuration and starting settings.");
      await load();
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Incubator could not be registered.", "error");
    } finally {
      setSaving("");
    }
  };

  const admitBaby = async (event: FormEvent) => {
    event.preventDefault();
    setSaving("admission");
    try {
      const res = await api.post("/nicu/admissions", admissionForm);
      setSelectedPatientId(res.data?.patientId || admissionForm.patientId);
      setAdmissionForm(emptyAdmission);
      setModal("");
      showNotice("Baby admitted and assigned to incubator with humidity safeguards.");
      await load();
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "NICU admission could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveSettings = async (event: FormEvent) => {
    event.preventDefault();
    const admissionId = settingsForm.admissionId || selectedAdmission?.admissionId || "";
    if (!admissionId) return showNotice("Select or enter a NICU admission first.", "warning");
    setSaving("settings");
    try {
      await api.patch(`/nicu/admissions/${encodeURIComponent(admissionId)}/incubator-settings`, settingsForm);
      setSettingsForm(emptySettings);
      setModal("");
      showNotice("Incubator setting change recorded with timestamp and reason.");
      await load();
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Incubator settings could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveTelemetry = async (event: FormEvent) => {
    event.preventDefault();
    setSaving("telemetry");
    try {
      await api.post("/nicu/telemetry", telemetryForm);
      setTelemetryForm(emptyTelemetry);
      setModal("");
      showNotice("Network incubator telemetry ingested for continuous monitoring.");
      await load();
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Telemetry could not be recorded.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveDailyChart = async (event: FormEvent) => {
    event.preventDefault();
    setSaving("daily");
    try {
      const payload = {
        ...dailyForm,
        admissionId: dailyForm.admissionId || selectedAdmission?.admissionId,
        patientId: dailyForm.patientId || selectedAdmission?.patientId,
        vitalSigns: [{
          heartRate: Number(dailyForm.heartRate || 0),
          respiratoryRate: Number(dailyForm.respiratoryRate || 0),
          spo2Percent: Number(dailyForm.spo2Percent || 0),
          recordedAt: new Date().toISOString(),
        }],
        feeds: [{
          type: dailyForm.feedingType,
          volumeMl: Number(dailyForm.feedVolumeMl || 0),
          method: dailyForm.feedMethod,
          kcalPerMl: 0.67,
        }],
        ivFluids: [{ volumeMl: Number(dailyForm.ivFluidVolumeMl || 0), fluid: "Maintenance IV fluid" }],
        urineOutputs: [{ volumeMl: Number(dailyForm.urineVolumeMl || 0), periodHours: 24 }],
        glucoseMeasurements: dailyForm.glucoseMgDl ? [{ valueMgDl: Number(dailyForm.glucoseMgDl), recordedAt: new Date().toISOString() }] : [],
        apnoeaBradyEvents: [
          ...Array.from({ length: Number(dailyForm.apneaEvents || 0) }, () => ({ type: "APNOEA", recordedAt: new Date().toISOString() })),
          ...Array.from({ length: Number(dailyForm.bradycardiaEvents || 0) }, () => ({ type: "BRADYCARDIA", recordedAt: new Date().toISOString() })),
          ...Array.from({ length: Number(dailyForm.desaturationEvents || 0) }, () => ({ type: "DESATURATION", recordedAt: new Date().toISOString() })),
        ],
        antibiotics: dailyForm.antibiotics.split(",").map((item) => item.trim()).filter(Boolean),
        medicationsAdministered: dailyForm.medicationsAdministered.split(",").map((item) => item.trim()).filter(Boolean),
        proceduresPerformed: dailyForm.proceduresPerformed.split(",").map((item) => item.trim()).filter(Boolean),
      };
      const res = await api.post("/nicu/daily-charts", payload);
      setLastCalculation(res.data?.calculations || null);
      setDailyForm(emptyDailyChart);
      setModal("");
      showNotice("Daily NICU chart saved with automatic fluid, calorie, urine, growth, and jaundice calculations.");
      await load();
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Daily NICU chart could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveJaundice = async (event: FormEvent) => {
    event.preventDefault();
    setSaving("jaundice");
    try {
      const res = await api.post("/nicu/jaundice", jaundiceForm);
      setLastJaundice(res.data || null);
      setSelectedPatientId(res.data?.patientId || jaundiceForm.patientId);
      setJaundiceForm(emptyJaundice);
      setModal("");
      showNotice("Bilirubin plotted and jaundice recommendation generated.");
      await loadPatientTrends(res.data?.patientId || jaundiceForm.patientId);
      await load();
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Bilirubin result could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveSpell = async (event: FormEvent) => {
    event.preventDefault();
    const admissionId = spellForm.admissionId || selectedAdmission?.admissionId || "";
    if (!admissionId) return showNotice("Select an active NICU admission first.", "warning");
    setSaving("spells");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(admissionId)}/spells`, {
        ...spellForm,
        durationSeconds: Number(spellForm.durationSeconds),
        nadirSpO2: spellForm.nadirSpO2 ? Number(spellForm.nadirSpO2) : undefined,
        nadirHr: spellForm.nadirHr ? Number(spellForm.nadirHr) : undefined,
        maternalComfortScore: undefined,
      });
      setSpellForm(emptySpell);
      setModal("");
      showNotice("Apnoea/bradycardia spell recorded and caffeine therapy status logged.");
      await loadPatientTrends(selectedPatientId);
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Spell could not be recorded.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveKmc = async (event: FormEvent) => {
    event.preventDefault();
    const admissionId = kmcForm.admissionId || selectedAdmission?.admissionId || "";
    if (!admissionId) return showNotice("Select an active NICU admission first.", "warning");
    setSaving("kmc");
    try {
      await api.post(`/nicu/admissions/${encodeURIComponent(admissionId)}/kmc`, {
        ...kmcForm,
        durationMinutes: Number(kmcForm.durationMinutes),
        babyTempPreC: kmcForm.babyTempPreC ? Number(kmcForm.babyTempPreC) : undefined,
        babyTempPostC: kmcForm.babyTempPostC ? Number(kmcForm.babyTempPostC) : undefined,
        babyHrPost: kmcForm.babyHrPost ? Number(kmcForm.babyHrPost) : undefined,
        babySpo2Post: kmcForm.babySpo2Post ? Number(kmcForm.babySpo2Post) : undefined,
        maternalComfortScore: Number(kmcForm.maternalComfortScore),
      });
      setKmcForm(emptyKmc);
      setModal("");
      showNotice("KMC session logged with pre/post physiological assessment.");
      await loadPatientTrends(selectedPatientId);
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "KMC session could not be recorded.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveSepsisRisk = async (event: FormEvent) => {
    event.preventDefault();
    const admissionId = sepsisForm.admissionId || selectedAdmission?.admissionId || "";
    if (!admissionId) return showNotice("Select an active NICU admission first.", "warning");
    setSaving("sepsis");
    try {
      const res = await api.post(`/nicu/admissions/${encodeURIComponent(admissionId)}/sepsis-risk`, {
        ...sepsisForm,
        crp: sepsisForm.crp ? Number(sepsisForm.crp) : undefined,
      });
      setSepsisForm(emptySepsis);
      setModal("");
      const risk = res.data?.riskLevel || "";
      showNotice(`Sepsis risk assessed: ${pretty(risk)}. ${res.data?.recommendation || ""}`, risk === "HIGH" ? "warning" : "success");
      await loadPatientTrends(selectedPatientId);
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Sepsis risk assessment could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveReboundBilirubin = async (event: FormEvent) => {
    event.preventDefault();
    const admissionId = reboundForm.admissionId || selectedAdmission?.admissionId || "";
    if (!admissionId) return showNotice("Select an active NICU admission first.", "warning");
    setSaving("rebound");
    try {
      const res = await api.post(`/nicu/admissions/${encodeURIComponent(admissionId)}/rebound-bilirubin`, {
        ...reboundForm,
        gestationalAgeAtBirth: Number(reboundForm.gestationalAgeAtBirth),
      });
      setReboundForm(emptyRebound);
      setModal("");
      showNotice(`Rebound bilirubin scheduled for ${res.data?.scheduledReboundDate || reboundForm.scheduledReboundDate}. ${res.data?.recommendation || ""}`);
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "Rebound bilirubin schedule could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  const saveWorkflow = async (event: FormEvent) => {
    event.preventDefault();
    const admissionId = workflowForm.admissionId || selectedAdmission?.admissionId || "";
    const patientId = workflowForm.patientId || selectedAdmission?.patientId || "";
    if (!admissionId || !patientId) return showNotice("Select an active NICU admission first.", "warning");
    setSaving("workflow");
    try {
      if (workflowForm.action === "LIFECYCLE") {
        await api.patch(`/nicu/admissions/${encodeURIComponent(admissionId)}/lifecycle`, {
          status: workflowForm.status,
          reason: workflowForm.reason,
          destination: workflowForm.destination,
          handover: workflowForm.notes,
        });
        showNotice(`NICU admission moved to ${pretty(workflowForm.status)}.`);
      } else {
        await api.post("/nicu/clinical-events", {
          admissionId,
          patientId,
          type: workflowForm.eventType,
          severity: workflowForm.severity,
          intervention: workflowForm.intervention,
          response: workflowForm.response,
          notes: workflowForm.notes,
          destination: workflowForm.destination,
        });
        showNotice("NICU clinical event recorded and routed for review.");
      }
      setWorkflowForm(emptyWorkflow);
      setModal("");
      await load();
    } catch (error: any) {
      showNotice(error?.response?.data?.message || "NICU workflow action could not be saved.", "error");
    } finally {
      setSaving("");
    }
  };

  return (
    <main className="nicu-page nursing-view icu-view">
      {notice ? (
        <div className={`nicu-toast ${notice.tone}`}>
          <strong>{notice.tone === "error" ? "Action blocked" : "NICU"}</strong>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)}><X size={14} /></button>
        </div>
      ) : null}

      <header className="pv-header icu-header nicu-header">
        <div>
          <h2 className="pv-title">NICU</h2>
          <p className="pv-subtitle">Incubators, daily charts, growth monitoring, jaundice management, and neonatal critical-care workflows.</p>
        </div>
        <div className="nursing-header-actions nicu-actions">
          <button type="button" className="icu-btn is-neutral" onClick={openWorklistsModal}>Worklists</button>
          <button type="button" className="icu-btn is-neutral" onClick={openReportsModal}>Reports</button>
          <button type="button" className="icu-btn is-neutral" onClick={openConfigModal}>Policy Config</button>
          <button type="button" className="icu-btn is-neutral" onClick={() => void load()}><RefreshCw size={16} /> Refresh</button>
          <button type="button" className="icu-btn is-info" onClick={() => setModal("registerNewborn")}><Baby size={16} /> Register Newborn</button>
          <button type="button" className="icu-btn is-primary" onClick={() => setModal("admission")}><Baby size={16} /> Admit Baby</button>
          <button type="button" className="icu-btn is-info" onClick={() => setModal("daily")}><Activity size={16} /> Daily Chart</button>
        </div>
      </header>

      {waitingListOpen ? (
        <div className="module-form-overlay">
          <section className="module-form-panel icu-modal" role="dialog" aria-modal="true" aria-labelledby="nicu-waiting-title">
            <div className="module-form-header"><div className="module-form-icon"><ClipboardCheck size={20} /></div><div><p className="module-form-kicker">NICU QUEUE</p><h3 id="nicu-waiting-title" className="module-form-title">Open Waiting List</h3></div><button type="button" className="module-form-close" onClick={() => setWaitingListOpen(false)} aria-label="Close waiting list"><X size={18} /></button></div>
            <div className="module-form-body">
              <p className="pv-subtitle">Patients currently queued to the NICU service point.</p>
              <div className="pv-table-wrap"><table className="pv-table"><thead><tr><th>Token</th><th>Patient</th><th>Priority</th><th>Queued</th><th>Status</th></tr></thead><tbody>
                {waitingListLoading ? <tr><td colSpan={5} className="pv-empty">Loading NICU waiting list...</td></tr> : waitingListRows.length === 0 ? <tr><td colSpan={5} className="pv-empty">No patients are waiting for NICU.</td></tr> : waitingListRows.map((row, index) => <tr key={row.tokenId || row.id || `${row.patientId}-${index}`}><td>{row.tokenNumber || "-"}</td><td>{row.patientName || row.name || row.patientCode || row.patientId || "Unnamed patient"}</td><td>{row.priority || "GENERAL"}</td><td>{row.issuedAt ? fmtDate(row.issuedAt) : "-"}</td><td>{row.status || "WAITING"}</td></tr>)}
              </tbody></table></div>
            </div>
            <div className="module-form-footer"><button type="button" className="icu-btn is-neutral" onClick={() => setWaitingListOpen(false)}>Close</button><button type="button" className="icu-btn is-info" onClick={loadWaitingList} disabled={waitingListLoading}><RefreshCw size={15} /> Refresh</button></div>
          </section>
        </div>
      ) : null}

      {loadError ? (
        <WorkspaceErrorBanner
          title={loadDenied ? "NICU Access Restricted" : "NICU Data Issue"}
          message={loadError}
          denied={loadDenied}
          onRetry={loadDenied ? undefined : () => void load()}
        />
      ) : null}

      <section className="nicu-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.label}>
              <Icon size={19} />
              <span>{stat.label}</span>
              <strong>{loadError ? (loadDenied ? "Restricted" : "Load failed") : Number(stat.value || 0).toLocaleString()}</strong>
              <i>{loading ? "loading" : loadError ? "retry above" : "live"}</i>
            </article>
          );
        })}
      </section>

      <section className="nicu-toolbar">
        <label className="nicu-search">
          <Search size={16} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search admission, incubator, patient..." />
        </label>
        <button type="button" onClick={() => setModal("incubator")}>Register Incubator</button>
        <button type="button" onClick={() => setModal("settings")}>Settings Change</button>
        <button type="button" onClick={() => setModal("telemetry")}>Telemetry</button>
        <button type="button" onClick={() => setModal("jaundice")}>Bilirubin</button>
        <button type="button" onClick={() => setModal("workflow")}>Care Workflow</button>
        <button type="button" onClick={() => setModal("spells")}>A/B Spell</button>
        <button type="button" onClick={() => setModal("kmc")}>KMC Session</button>
        <button type="button" onClick={() => setModal("sepsis")}>Sepsis Risk</button>
        <button type="button" onClick={() => setModal("rebound")}>Rebound Bili</button>
      </section>

      <section className="nicu-grid">
        <div className="nicu-panel nicu-main">
          <div className="nicu-title">
            <div>
              <span>Incubator Assignment & Temperature Management</span>
              <h2>Active NICU Admissions</h2>
            </div>
            <b>{admissions.length} babies</b>
          </div>
          <div className="nicu-table-wrap">
            <table className="nicu-table">
              <thead>
                <tr>
                  <th>Admission</th>
                  <th>Patient</th>
                  <th>Gestation</th>
                  <th>Incubator</th>
                  <th>Humidity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {admissions.map((row) => (
                  <tr key={row.admissionId} onClick={() => { setSelectedPatientId(row.patientId); void loadPatientTrends(row.patientId, row); }}>
                    <td><strong>{row.admissionId}</strong><small>{fmtDate(row.admittedAt)}</small></td>
                    <td><strong>{row.patientName || row.patientCode || row.patientId}</strong><small>{row.careLocation || "NICU"} · {row.admissionDiagnosis || "NICU care"}</small></td>
                    <td>{row.gestationalAgeWeeks}w (CGA {row.correctedGestationalAgeWeeks || row.gestationalAgeWeeks}w)</td>
                    <td><small>{row.unitNumber || row.incubatorId || row.bedId || "Not assigned"}</small></td>
                    <td><span className={Number(row.setHumidityPercent) < 70 && Number(row.gestationalAgeWeeks) < 28 ? "nicu-pill red" : "nicu-pill green"}>{row.setHumidityPercent || "-"}%</span></td>
                    <td><span className={row.status === "DIED" || row.status === "CANCELLED" ? "nicu-pill red" : row.status === "TRANSFERRED" || row.status === "DISCHARGE_READY" ? "nicu-pill orange" : "nicu-pill green"}>{pretty(row.status)}</span></td>
                  </tr>
                ))}
                {!admissions.length ? <tr><td colSpan={6} className="nicu-empty">No NICU admissions recorded yet.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="nicu-panel">
          <div className="nicu-title">
            <div>
              <span>Daily Chart Calculations</span>
              <h2>Latest Totals</h2>
            </div>
            <Gauge size={18} />
          </div>
          <div className="nicu-calcs">
            <div><span>Total fluids</span><strong>{lastCalculation?.totalFluidMl ?? "-"} ml</strong></div>
            <div><span>Fluid/kg/day</span><strong>{lastCalculation?.totalFluidMlKgDay ?? "-"} ml/kg</strong></div>
            <div><span>Calories</span><strong>{lastCalculation?.totalCaloriesKcal ?? "-"} kcal</strong></div>
            <div><span>Urine output</span><strong>{lastCalculation?.urineMlKgHour ?? "-"} ml/kg/hr</strong></div>
          </div>
        </aside>
      </section>

      {selectedAdmission ? (
        <section className="nicu-panel" style={{ borderRadius: "0px", marginTop: 16 }}>
          <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-border mb-3">
            <div>
              <div className="text-xs uppercase font-semibold opacity-70">
                Integrated Newborn Chart · Maternal Link: {selectedProfile?.maternalLinkage?.motherPatientId || selectedAdmission.motherPatientId || "External / Unlinked"}
                {selectedProfile?.maternalLinkage?.deliveryId ? ` · Delivery ${selectedProfile.maternalLinkage.deliveryId}` : ""}
              </div>
              <h2 className="text-lg font-bold">
                {selectedAdmission.patientName || selectedAdmission.patientId} ({selectedAdmission.patientCode || selectedAdmission.patientId})
              </h2>
              <div className="text-xs opacity-80">
                Birth GA: {selectedAdmission.gestationalAgeAtBirthWeeks ?? selectedAdmission.gestationalAgeWeeks}w ({selectedAdmission.gestationalAgeMethod || "DATES"}) | Postnatal Age: {selectedAdmission.postnatalAgeDays ?? 0}d | Corrected GA: {selectedAdmission.correctedGestationalAgeWeeks ?? selectedAdmission.gestationalAgeWeeks}w | Location: {selectedAdmission.careLocation || "NICU"}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="icu-btn is-neutral" onClick={() => { setReconcileForm({ firstName: selectedProfile?.patient?.firstName || "", lastName: selectedProfile?.patient?.lastName || "", gender: selectedProfile?.patient?.gender || "FEMALE", motherPatientId: selectedAdmission.motherPatientId || "", reason: "" }); setModal("reconcile"); }}>
                Reconcile ID
              </button>
              <button type="button" className="icu-btn is-primary" onClick={() => { setDischargeForm((f) => ({ ...f, dischargeWeightGrams: String(selectedAdmission.currentWeightGrams || ""), finalDiagnosis: selectedAdmission.admissionDiagnosis || "" })); setModal("discharge"); }}>
                Neonatal Discharge
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {(["assessment", "nursing", "medications", "diagnostics", "blood", "transfers", "discharge", "timeline"] as const).map((t) => (
              <button
                key={t}
                type="button"
               
                className={`px-3 py-1.5 text-xs font-semibold border ${workspaceTab === t ? "bg-primary text-white border-primary" : "bg-muted border-border"}`}
                onClick={() => setWorkspaceTab(t)}
              >
                {pretty(t)}
              </button>
            ))}
          </div>

          {workspaceTab === "assessment" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <strong className="text-sm">Structured Neonatal Clinical Assessments ({selectedProfile?.assessments?.length || 0})</strong>
                <button type="button" className="icu-btn is-info" onClick={() => setModal("assessment")}>+ New Assessment</button>
              </div>
              <div className="nicu-table-wrap">
                <table className="nicu-table">
                  <thead><tr><th>Signed At</th><th>Birth GA / CGA</th><th>Respiratory</th><th>Feeding</th><th>Care Plan</th><th>Clinician</th></tr></thead>
                  <tbody>
                    {!(selectedProfile?.assessments || []).length ? <tr><td colSpan={6} className="nicu-empty">No clinical assessments recorded for this admission yet.</td></tr> : (selectedProfile.assessments || []).map((a: any) => (
                      <tr key={a.assessmentId}><td>{fmtDate(a.signedAt)}</td><td>{a.gestationalAgeAtBirthWeeks}w / {a.correctedGestationalAgeWeeks}w</td><td>{a.respiratoryAssessment || "-"}</td><td>{a.feedingAssessment || "-"}</td><td>{a.carePlan || "-"}</td><td>{a.signedBy}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === "nursing" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <strong className="text-sm">NICU Nursing Tasks &amp; Shift Handover</strong>
                <div className="flex gap-2">
                  <button type="button" className="icu-btn is-neutral" onClick={() => setModal("handover")}>Shift Handover</button>
                  <button type="button" className="icu-btn is-info" onClick={() => setModal("nursingTask")}>+ Nursing Task</button>
                </div>
              </div>
              <div className="nicu-table-wrap">
                <table className="nicu-table">
                  <thead><tr><th>Task</th><th>Category</th><th>Priority</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {!(selectedProfile?.nursingTasks || []).length ? <tr><td colSpan={5} className="nicu-empty">No neonatal nursing tasks scheduled.</td></tr> : (selectedProfile.nursingTasks || []).map((t: any) => (
                      <tr key={t.taskId}>
                        <td><strong>{t.title}</strong><small>{t.notes}</small></td>
                        <td>{t.category}</td>
                        <td>{t.priority}</td>
                        <td><span className={`nicu-pill ${t.status === "COMPLETED" ? "green" : t.status === "ESCALATED" ? "red" : "orange"}`}>{t.status}</span></td>
                        <td>
                          {t.status !== "COMPLETED" && (
                            <div className="flex gap-1">
                              <button type="button" className="px-2 py-1 text-xs border border-border" onClick={() => handleUpdateTaskStatus(t.taskId, "COMPLETED")}>Complete</button>
                              <button type="button" className="px-2 py-1 text-xs border border-border" onClick={() => handleUpdateTaskStatus(t.taskId, "DEFERRED")}>Defer</button>
                              <button type="button" className="px-2 py-1 text-xs border border-border" onClick={() => handleUpdateTaskStatus(t.taskId, "ESCALATED")}>Escalate</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === "medications" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <strong className="text-sm">Neonatal Medications &amp; MAR Administration (Never Auto-Administered)</strong>
                <button type="button" className="icu-btn is-info" onClick={() => setModal("medication")}>+ Prescribe Medication</button>
              </div>
              <div className="nicu-table-wrap">
                <table className="nicu-table">
                  <thead><tr><th>Medication</th><th>Dose / Route</th><th>Weight Documented</th><th>Pharmacy Status</th><th>MAR Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {!(selectedProfile?.medications || []).length ? <tr><td colSpan={6} className="nicu-empty">No neonatal medication orders yet.</td></tr> : (selectedProfile.medications || []).map((m: any) => (
                      <tr key={m.medicationOrderId}>
                        <td><strong>{m.medicationName}</strong><small>{m.indication}</small></td>
                        <td>{m.prescribedDose} {m.route} ({m.frequency})</td>
                        <td>{m.documentedWeightGrams || "-"} g</td>
                        <td>{m.status}</td>
                        <td><span className={`nicu-pill ${m.administered ? "green" : "orange"}`}>{m.lastMarStatus || (m.administered ? "ADMINISTERED" : "PENDING MAR")}</span></td>
                        <td>
                          <div className="flex gap-1">
                            {m.status === "PRESCRIBED" && <button type="button" className="px-2 py-1 text-xs border border-border" onClick={() => handleVerifyMed(m.medicationOrderId)}>Verify Rx</button>}
                            <button type="button" className="px-2 py-1 text-xs border border-border bg-primary text-white" onClick={() => handleMarAction(m.medicationOrderId, "ADMINISTERED")}>Administer MAR</button>
                            <button type="button" className="px-2 py-1 text-xs border border-border" onClick={() => handleMarAction(m.medicationOrderId, "WITHHELD")}>Withhold</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === "diagnostics" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <strong className="text-sm">Neonatal Diagnostics &amp; Lab/Imaging Orders Engine</strong>
                <button type="button" className="icu-btn is-info" onClick={() => setModal("order")}>+ Dispatch Diagnostic Order</button>
              </div>
              <div className="nicu-table-wrap">
                <table className="nicu-table">
                  <thead><tr><th>Order</th><th>Engine</th><th>Test / Study</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {!(selectedProfile?.orders || []).length ? <tr><td colSpan={6} className="nicu-empty">No diagnostic orders dispatched yet.</td></tr> : (selectedProfile.orders || []).map((o: any) => (
                      <tr key={o.nicuOrderId}>
                        <td>{o.nicuOrderId}</td>
                        <td>{o.destinationModule}</td>
                        <td><strong>{o.testName}</strong><small>{o.clinicalIndication}</small></td>
                        <td>{o.priority}</td>
                        <td>{o.resultReviewed ? "REVIEWED" : o.status}</td>
                        <td>{!o.resultReviewed && <button type="button" className="px-2 py-1 text-xs border border-border" onClick={() => handleReviewDiagOrder(o.nicuOrderId)}>Review Result</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === "blood" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <strong className="text-sm">Blood Bank &amp; Neonatal Transfusion Requests</strong>
                <button type="button" className="icu-btn is-primary" onClick={() => setModal("blood")}>+ Request Blood Product</button>
              </div>
              <div className="nicu-table-wrap">
                <table className="nicu-table">
                  <thead><tr><th>Request</th><th>Blood Bank ID</th><th>Component</th><th>Units</th><th>Urgency</th><th>Requested At</th></tr></thead>
                  <tbody>
                    {!(selectedProfile?.bloodRequests || []).length ? <tr><td colSpan={6} className="nicu-empty">No blood product requests for this newborn.</td></tr> : (selectedProfile.bloodRequests || []).map((b: any) => (
                      <tr key={b.nicuBloodRequestId}><td>{b.nicuBloodRequestId}</td><td>{b.bloodRequestId || "-"}</td><td>{b.componentType}</td><td>{b.unitsRequested}</td><td>{b.urgency}</td><td>{fmtDate(b.requestedAt)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === "transfers" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <strong className="text-sm">Patient Movement, Care Location Transfers &amp; Handover</strong>
                <button type="button" className="icu-btn is-info" onClick={() => setModal("transfer")}>+ Transfer Baby</button>
              </div>
              <div className="nicu-table-wrap">
                <table className="nicu-table">
                  <thead><tr><th>Origin</th><th>Destination</th><th>Movement ID</th><th>Status</th><th>Receiving Clinician</th><th>Action</th></tr></thead>
                  <tbody>
                    {!(selectedProfile?.transfers || []).length ? <tr><td colSpan={6} className="nicu-empty">No neonatal transfers logged yet.</td></tr> : (selectedProfile.transfers || []).map((t: any) => (
                      <tr key={t.transferId}>
                        <td>{t.originLocation}</td>
                        <td>{t.destinationLocation}</td>
                        <td>{t.movementId || t.transferId}</td>
                        <td>{t.status}</td>
                        <td>{t.receivingClinician || "-"}</td>
                        <td>{t.status !== "ARRIVED" && <button type="button" className="px-2 py-1 text-xs border border-border" onClick={() => handleConfirmTransfer(t.transferId)}>Confirm Arrival</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === "discharge" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <strong className="text-sm">Independent Neonatal Discharge Readiness &amp; Summaries</strong>
                <button type="button" className="icu-btn is-primary" onClick={() => setModal("discharge")}>Complete Discharge</button>
              </div>
              <div className="nicu-table-wrap">
                <table className="nicu-table">
                  <thead><tr><th>Event Date</th><th>Disposition</th><th>Final Diagnosis</th><th>Weight</th><th>Summary</th></tr></thead>
                  <tbody>
                    {!(selectedProfile?.dischargeAssessments || []).length ? <tr><td colSpan={5} className="nicu-empty">No neonatal discharge assessments yet.</td></tr> : (selectedProfile.dischargeAssessments || []).map((d: any, idx: number) => (
                      <tr key={d.dischargeId || d.readinessId || idx}><td>{fmtDate(d.dischargedAt || d.evaluatedAt)}</td><td>{d.disposition || "READINESS_CHECK"}</td><td>{d.finalDiagnosis || "-"}</td><td>{d.dischargeWeightGrams || "-"} g</td><td>{d.dischargeSummary || d.notes || "-"}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === "timeline" && (
            <div className="nicu-table-wrap">
              <table className="nicu-table">
                <thead><tr><th>Time</th><th>Event</th><th>Details</th></tr></thead>
                <tbody>
                  {!admissionTimeline.length ? <tr><td colSpan={3} className="nicu-empty">No timeline events yet.</td></tr> : admissionTimeline.map((ev: any, idx: number) => (
                    <tr key={ev.id || idx}><td>{fmtDate(ev.createdAt)}</td><td><strong>{pretty(ev.eventName)}</strong></td><td className="text-xs">{ev.reason || ev.medicationName || ev.testName || ev.title || ev.admissionDiagnosis || ev.recommendation || ev.status || "-"}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      <section className="nicu-bottom-grid">
        <div className="nicu-panel">
          <div className="nicu-title">
            <div>
              <span>Growth Monitoring</span>
              <h2>Fenton Trend</h2>
            </div>
            <LineChart size={18} />
          </div>
          <label className="nicu-inline-field">
            Patient ID
            <input value={selectedPatientId} onChange={(event) => setSelectedPatientId(event.target.value)} onBlur={() => selectedPatientId && loadPatientTrends(selectedPatientId)} />
          </label>
          <div className="nicu-list">
            {(growthTrend?.points || []).slice(-5).map((row: any, index: number) => (
              <article key={`${row.date}-${index}`}>
                <strong>{row.weightGrams} g</strong>
                <small>{fmtDate(row.date)} - day {row.dayOfLife}</small>
                <span className="nicu-pill blue">10g/kg/day target</span>
              </article>
            ))}
            {(growthTrend?.alerts || []).slice(0, 3).map((row: any) => (
              <article key={row.id}>
                <strong>{pretty(row.eventName)}</strong>
                <small>{row.message || "Growth milestone logged"}</small>
                <span className={row.eventName?.includes("alert") ? "nicu-pill red" : "nicu-pill green"}>{row.eventName?.includes("alert") ? "Alert" : "Milestone"}</span>
              </article>
            ))}
            {!growthTrend?.points?.length ? <p className="nicu-empty">Daily weights will plot here after charting.</p> : null}
          </div>
        </div>

        <div className="nicu-panel">
          <div className="nicu-title">
            <div>
              <span>Jaundice Protocol</span>
              <h2>Bhutani Result</h2>
            </div>
            <SunMedium size={18} />
          </div>
          <div className="nicu-result">
            <strong>{lastJaundice?.riskZone ? pretty(lastJaundice.riskZone) : "No current bilirubin"}</strong>
            <p>{lastJaundice?.recommendation || "Enter a bilirubin level to generate a risk zone and treatment recommendation."}</p>
          </div>
          <div className="nicu-list">
            {jaundiceTrend.slice(-5).map((row) => (
              <article key={row.id}>
                <strong>{row.bilirubinMgDl} mg/dL</strong>
                <small>{row.ageHours} hours - {pretty(row.riskZone)}</small>
                <span className={String(row.riskZone).includes("HIGH") ? "nicu-pill red" : "nicu-pill green"}>{pretty(row.eventName)}</span>
              </article>
            ))}
          </div>
        </div>

        <div className="nicu-panel">
          <div className="nicu-title">
            <div>
              <span>Incubator Fleet</span>
              <h2>Registered Units</h2>
            </div>
            <Thermometer size={18} />
          </div>
          <div className="nicu-list">
            {incubators.slice(0, 8).map((row) => (
              <article key={row.incubatorId || row.eventId}>
                <strong>{row.unitNumber || row.incubatorId}</strong>
                <small>{row.model || row.servoMode || "Incubator"} - {row.setTemperatureC || row.temperatureC || "-"} C</small>
                <span className={row.networkEnabled || row.networkDeviceId ? "nicu-pill green" : "nicu-pill"}>{row.networkEnabled || row.networkDeviceId ? "Networked" : pretty(row.status || "Manual")}</span>
              </article>
            ))}
            {!incubators.length ? <p className="nicu-empty">Register incubators before admissions.</p> : null}
          </div>
        </div>
      </section>

      {modal === "incubator" ? (
        <NicuModal tone="green" title="Register Incubator" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveIncubator}>
            <Field label="Unit Number"><input required value={incubatorForm.unitNumber} onChange={(event) => setIncubatorForm({ ...incubatorForm, unitNumber: event.target.value })} /></Field>
            <Field label="Model"><input value={incubatorForm.model} onChange={(event) => setIncubatorForm({ ...incubatorForm, model: event.target.value })} /></Field>
            <Field label="Set Temperature"><input type="number" step="0.1" value={incubatorForm.setTemperatureC} onChange={(event) => setIncubatorForm({ ...incubatorForm, setTemperatureC: event.target.value })} /></Field>
            <Field label="Set Humidity"><input type="number" value={incubatorForm.setHumidityPercent} onChange={(event) => setIncubatorForm({ ...incubatorForm, setHumidityPercent: event.target.value })} /></Field>
            <Field label="Servo Mode"><select value={incubatorForm.servoMode} onChange={(event) => setIncubatorForm({ ...incubatorForm, servoMode: event.target.value })}><option>AIR_SERVO</option><option>SKIN_SERVO</option><option>MANUAL</option></select></Field>
            <label className="nicu-check"><input type="checkbox" checked={incubatorForm.networkEnabled} onChange={(event) => setIncubatorForm({ ...incubatorForm, networkEnabled: event.target.checked })} /> Network telemetry enabled</label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "incubator"}>Save Incubator</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "admission" ? (
        <NicuModal tone="blue" title="Admit Baby To NICU" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={admitBaby}>
            <Field label="Baby Patient ID"><input required value={admissionForm.patientId} onChange={(event) => setAdmissionForm({ ...admissionForm, patientId: event.target.value })} /></Field>
            <Field label="Newborn Record ID"><input value={admissionForm.newbornId} onChange={(event) => setAdmissionForm({ ...admissionForm, newbornId: event.target.value })} /></Field>
            <Field label="Mother Patient ID"><input value={admissionForm.motherPatientId} onChange={(event) => setAdmissionForm({ ...admissionForm, motherPatientId: event.target.value })} /></Field>
            <Field label="Gestational Age"><input type="number" step="0.1" value={admissionForm.gestationalAgeWeeks} onChange={(event) => setAdmissionForm({ ...admissionForm, gestationalAgeWeeks: event.target.value })} /></Field>
            <Field label="Gestational Age Method"><select value={admissionForm.gestationalAgeMethod} onChange={(event) => setAdmissionForm({ ...admissionForm, gestationalAgeMethod: event.target.value })}><option>MATERNAL_DATES</option><option>EARLY_ULTRASOUND</option><option>NEW_BALLARD</option><option>UNKNOWN</option></select></Field>
            <Field label="Birth Weight"><input type="number" value={admissionForm.birthWeightGrams} onChange={(event) => setAdmissionForm({ ...admissionForm, birthWeightGrams: event.target.value })} /></Field>
            <Field label="Current Weight"><input type="number" value={admissionForm.currentWeightGrams} onChange={(event) => setAdmissionForm({ ...admissionForm, currentWeightGrams: event.target.value })} /></Field>
            <Field label="Sex"><select value={admissionForm.sex} onChange={(event) => setAdmissionForm({ ...admissionForm, sex: event.target.value })}><option>UNKNOWN</option><option>MALE</option><option>FEMALE</option></select></Field>
            <Field label="Admission Source"><select value={admissionForm.admissionSource} onChange={(event) => setAdmissionForm({ ...admissionForm, admissionSource: event.target.value })}><option>DELIVERY_ROOM</option><option>POSTNATAL_WARD</option><option>EMERGENCY</option><option>EXTERNAL_REFERRAL</option><option>INPATIENT</option></select></Field>
            <Field label="Care Location"><select value={admissionForm.careLocation} onChange={(event) => setAdmissionForm({ ...admissionForm, careLocation: event.target.value })}><option>NICU</option><option>SPECIAL_CARE_NURSERY</option><option>NEONATAL_WARD</option><option>HIGH_DEPENDENCY_NEONATAL</option><option>ISOLATION</option></select></Field>
            <Field label="Canonical Ward Bed (Optional)"><select value={admissionForm.bedId} onChange={(event) => setAdmissionForm({ ...admissionForm, bedId: event.target.value })}><option value="">No bed linked / Incubator only</option>{availableBeds.filter((b: any) => b.status === "AVAILABLE").map((b: any) => <option key={b.id} value={b.id}>{b.bedNumber} ({b.ward?.name || "Ward"})</option>)}</select></Field>
            <Field label="Incubator ID"><input value={admissionForm.incubatorId} onChange={(event) => setAdmissionForm({ ...admissionForm, incubatorId: event.target.value })} /></Field>
            <Field label="Unit Number"><input value={admissionForm.unitNumber} onChange={(event) => setAdmissionForm({ ...admissionForm, unitNumber: event.target.value })} /></Field>
            <Field label="Temperature"><input type="number" step="0.1" value={admissionForm.setTemperatureC} onChange={(event) => setAdmissionForm({ ...admissionForm, setTemperatureC: event.target.value })} /></Field>
            <Field label="Humidity"><input type="number" value={admissionForm.setHumidityPercent} onChange={(event) => setAdmissionForm({ ...admissionForm, setHumidityPercent: event.target.value })} /></Field>
            <Field label="Birth Date / Time"><input type="datetime-local" value={admissionForm.birthDateTime} onChange={(event) => setAdmissionForm({ ...admissionForm, birthDateTime: event.target.value })} /></Field>
            <Field label="Delivery Mode"><select value={admissionForm.deliveryMode} onChange={(event) => setAdmissionForm({ ...admissionForm, deliveryMode: event.target.value })}><option>VAGINAL</option><option>CAESAREAN</option><option>ASSISTED</option></select></Field>
            <Field label="Birth Length (cm)"><input type="number" step="0.1" value={admissionForm.birthLengthCm} onChange={(event) => setAdmissionForm({ ...admissionForm, birthLengthCm: event.target.value })} /></Field>
            <Field label="Head Circumference (cm)"><input type="number" step="0.1" value={admissionForm.headCircumferenceCm} onChange={(event) => setAdmissionForm({ ...admissionForm, headCircumferenceCm: event.target.value })} /></Field>
            <Field label="APGAR (1 / 5 / 10 min)"><div className="nicu-inline-triple"><input type="number" min="0" max="10" placeholder="1 min" value={admissionForm.apgar1} onChange={(event) => setAdmissionForm({ ...admissionForm, apgar1: event.target.value })} /><input type="number" min="0" max="10" placeholder="5 min" value={admissionForm.apgar5} onChange={(event) => setAdmissionForm({ ...admissionForm, apgar5: event.target.value })} /><input type="number" min="0" max="10" placeholder="10 min" value={admissionForm.apgar10} onChange={(event) => setAdmissionForm({ ...admissionForm, apgar10: event.target.value })} /></div></Field>
            <Field label="Required Level of Care"><select value={admissionForm.requiredLevelOfCare} onChange={(event) => setAdmissionForm({ ...admissionForm, requiredLevelOfCare: event.target.value })}><option>LEVEL_II</option><option>LEVEL_III</option><option>LEVEL_IV</option></select></Field>
            <Field label="Referring Clinician"><input value={admissionForm.referringClinician} onChange={(event) => setAdmissionForm({ ...admissionForm, referringClinician: event.target.value })} /></Field>
            <Field label="Referral Source"><select value={admissionForm.referralSource} onChange={(event) => setAdmissionForm({ ...admissionForm, referralSource: event.target.value })}><option value="">Select source</option><option>MATERNITY</option><option>EMERGENCY</option><option>IPD</option><option>THEATRE</option><option>EXTERNAL_FACILITY</option><option>OTHER_NEONATAL_UNIT</option></select></Field>
            <Field label="Diagnosis" wide><textarea required value={admissionForm.admissionDiagnosis} onChange={(event) => setAdmissionForm({ ...admissionForm, admissionDiagnosis: event.target.value })} /></Field>
            <Field label="Resuscitation history" wide><textarea value={admissionForm.resuscitationHistory} onChange={(event) => setAdmissionForm({ ...admissionForm, resuscitationHistory: event.target.value })} /></Field>
            <Field label="Maternal history"><textarea value={admissionForm.maternalHistory} onChange={(event) => setAdmissionForm({ ...admissionForm, maternalHistory: event.target.value })} /></Field>
            <Field label="Antenatal complications"><textarea value={admissionForm.antenatalComplications} onChange={(event) => setAdmissionForm({ ...admissionForm, antenatalComplications: event.target.value })} /></Field>
            <Field label="Delivery complications" wide><textarea value={admissionForm.deliveryComplications} onChange={(event) => setAdmissionForm({ ...admissionForm, deliveryComplications: event.target.value })} /></Field>
            <Field label="Respiratory status"><textarea value={admissionForm.respiratoryStatus} onChange={(event) => setAdmissionForm({ ...admissionForm, respiratoryStatus: event.target.value })} /></Field>
            <Field label="Infection / sepsis risk"><textarea value={admissionForm.infectionSepsisRisk} onChange={(event) => setAdmissionForm({ ...admissionForm, infectionSepsisRisk: event.target.value })} /></Field>
            <Field label="Oxygen requirement"><input value={admissionForm.oxygenRequirement} onChange={(event) => setAdmissionForm({ ...admissionForm, oxygenRequirement: event.target.value })} /></Field>
            <Field label="Feeding status"><input value={admissionForm.feedingStatus} onChange={(event) => setAdmissionForm({ ...admissionForm, feedingStatus: event.target.value })} /></Field>
            <Field label="IV access"><input value={admissionForm.ivAccess} onChange={(event) => setAdmissionForm({ ...admissionForm, ivAccess: event.target.value })} /></Field>
            <Field label="Current medications"><textarea value={admissionForm.currentMedications} onChange={(event) => setAdmissionForm({ ...admissionForm, currentMedications: event.target.value })} /></Field>
            <Field label="Blood requirement"><input value={admissionForm.bloodRequirement} onChange={(event) => setAdmissionForm({ ...admissionForm, bloodRequirement: event.target.value })} /></Field>
            <Field label="Isolation requirement"><input value={admissionForm.isolationRequirement} onChange={(event) => setAdmissionForm({ ...admissionForm, isolationRequirement: event.target.value })} /></Field>
            <label className="nicu-check"><input type="checkbox" checked={admissionForm.consentObtained} onChange={(event) => setAdmissionForm({ ...admissionForm, consentObtained: event.target.checked })} /> Parent or guardian NICU consent obtained</label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "admission"}>Admit Baby</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "settings" ? (
        <NicuModal tone="orange" title="Record Incubator Setting Change" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveSettings}>
            <Field label="Admission ID"><input value={settingsForm.admissionId || selectedAdmission?.admissionId || ""} onChange={(event) => setSettingsForm({ ...settingsForm, admissionId: event.target.value })} /></Field>
            <Field label="Incubator ID"><input value={settingsForm.incubatorId} onChange={(event) => setSettingsForm({ ...settingsForm, incubatorId: event.target.value })} /></Field>
            <Field label="Unit Number"><input value={settingsForm.unitNumber} onChange={(event) => setSettingsForm({ ...settingsForm, unitNumber: event.target.value })} /></Field>
            <Field label="Temperature"><input type="number" step="0.1" value={settingsForm.setTemperatureC} onChange={(event) => setSettingsForm({ ...settingsForm, setTemperatureC: event.target.value })} /></Field>
            <Field label="Humidity"><input type="number" value={settingsForm.setHumidityPercent} onChange={(event) => setSettingsForm({ ...settingsForm, setHumidityPercent: event.target.value })} /></Field>
            <Field label="Servo Mode"><select value={settingsForm.servoMode} onChange={(event) => setSettingsForm({ ...settingsForm, servoMode: event.target.value })}><option>AIR_SERVO</option><option>SKIN_SERVO</option><option>MANUAL</option></select></Field>
            <Field label="Reason" wide><textarea required value={settingsForm.reason} onChange={(event) => setSettingsForm({ ...settingsForm, reason: event.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "settings"}>Record Change</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "telemetry" ? (
        <NicuModal tone="teal" title="Ingest Network Incubator Telemetry" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveTelemetry}>
            <Field label="Incubator ID"><input value={telemetryForm.incubatorId} onChange={(event) => setTelemetryForm({ ...telemetryForm, incubatorId: event.target.value })} /></Field>
            <Field label="Unit Number"><input value={telemetryForm.unitNumber} onChange={(event) => setTelemetryForm({ ...telemetryForm, unitNumber: event.target.value })} /></Field>
            <Field label="Patient ID"><input value={telemetryForm.patientId} onChange={(event) => setTelemetryForm({ ...telemetryForm, patientId: event.target.value })} /></Field>
            <Field label="Device ID"><input value={telemetryForm.networkDeviceId} onChange={(event) => setTelemetryForm({ ...telemetryForm, networkDeviceId: event.target.value })} /></Field>
            <Field label="Temperature"><input type="number" step="0.1" value={telemetryForm.temperatureC} onChange={(event) => setTelemetryForm({ ...telemetryForm, temperatureC: event.target.value })} /></Field>
            <Field label="Humidity"><input type="number" value={telemetryForm.humidityPercent} onChange={(event) => setTelemetryForm({ ...telemetryForm, humidityPercent: event.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "telemetry"}>Save Telemetry</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "daily" ? (
        <NicuModal tone="blue" title="NICU Daily Chart" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveDailyChart}>
            <Field label="Admission ID"><input value={dailyForm.admissionId || selectedAdmission?.admissionId || ""} onChange={(event) => setDailyForm({ ...dailyForm, admissionId: event.target.value })} /></Field>
            <Field label="Patient ID"><input required value={dailyForm.patientId || selectedAdmission?.patientId || ""} onChange={(event) => setDailyForm({ ...dailyForm, patientId: event.target.value })} /></Field>
            <Field label="Record Date"><input type="date" value={dailyForm.recordDate} onChange={(event) => setDailyForm({ ...dailyForm, recordDate: event.target.value })} /></Field>
            <Field label="Day Of Life"><input type="number" value={dailyForm.dayOfLife} onChange={(event) => setDailyForm({ ...dailyForm, dayOfLife: event.target.value })} /></Field>
            <Field label="Weight (g)"><input type="number" value={dailyForm.weightGrams} onChange={(event) => setDailyForm({ ...dailyForm, weightGrams: event.target.value })} /></Field>
            <Field label="Birth Weight (g)"><input type="number" value={dailyForm.birthWeightGrams} onChange={(event) => setDailyForm({ ...dailyForm, birthWeightGrams: event.target.value })} /></Field>
            <Field label="Temperature"><input type="number" step="0.1" value={dailyForm.temperatureC} onChange={(event) => setDailyForm({ ...dailyForm, temperatureC: event.target.value })} /></Field>
            <Field label="Heart Rate"><input type="number" value={dailyForm.heartRate} onChange={(event) => setDailyForm({ ...dailyForm, heartRate: event.target.value })} /></Field>
            <Field label="Respiratory Rate"><input type="number" value={dailyForm.respiratoryRate} onChange={(event) => setDailyForm({ ...dailyForm, respiratoryRate: event.target.value })} /></Field>
            <Field label="SpO2"><input type="number" value={dailyForm.spo2Percent} onChange={(event) => setDailyForm({ ...dailyForm, spo2Percent: event.target.value })} /></Field>
            <Field label="Blood Pressure / MAP"><div className="nicu-inline-triple"><input placeholder="BP" value={dailyForm.bloodPressure} onChange={(event) => setDailyForm({ ...dailyForm, bloodPressure: event.target.value })} /><input type="number" placeholder="MAP" value={dailyForm.map} onChange={(event) => setDailyForm({ ...dailyForm, map: event.target.value })} /></div></Field>
            <Field label="Respiratory Support"><select value={dailyForm.respiratorySupport} onChange={(event) => setDailyForm({ ...dailyForm, respiratorySupport: event.target.value })}><option>NONE</option><option>OXYGEN</option><option>CPAP</option><option>HFNC</option><option>VENTILATOR</option></select></Field>
            <Field label="FiO2 %"><input type="number" value={dailyForm.fio2Percent} onChange={(event) => setDailyForm({ ...dailyForm, fio2Percent: event.target.value })} /></Field>
            <Field label="Respiratory device"><input value={dailyForm.respiratoryDevice} onChange={(event) => setDailyForm({ ...dailyForm, respiratoryDevice: event.target.value })} placeholder="Device" /></Field>
            <Field label="Respiratory mode"><input value={dailyForm.respiratoryMode} onChange={(event) => setDailyForm({ ...dailyForm, respiratoryMode: event.target.value })} placeholder="Mode" /></Field>
            <Field label="Flow / PEEP"><div className="nicu-inline-triple"><input type="number" step="0.1" placeholder="Flow" value={dailyForm.flowRate} onChange={(event) => setDailyForm({ ...dailyForm, flowRate: event.target.value })} /><input type="number" step="0.1" placeholder="PEEP" value={dailyForm.peep} onChange={(event) => setDailyForm({ ...dailyForm, peep: event.target.value })} /></div></Field>
            <Field label="Apnoea / Brady / Desaturation"><div className="nicu-inline-triple"><input type="number" min="0" placeholder="Apnoea" value={dailyForm.apneaEvents} onChange={(event) => setDailyForm({ ...dailyForm, apneaEvents: event.target.value })} /><input type="number" min="0" placeholder="Brady" value={dailyForm.bradycardiaEvents} onChange={(event) => setDailyForm({ ...dailyForm, bradycardiaEvents: event.target.value })} /><input type="number" min="0" placeholder="Desat" value={dailyForm.desaturationEvents} onChange={(event) => setDailyForm({ ...dailyForm, desaturationEvents: event.target.value })} /></div></Field>
            <Field label="Incubator Temp"><input type="number" step="0.1" value={dailyForm.incubatorTemp} onChange={(event) => setDailyForm({ ...dailyForm, incubatorTemp: event.target.value })} /></Field>
            <Field label="Incubator Humidity"><input type="number" value={dailyForm.incubatorHumidity} onChange={(event) => setDailyForm({ ...dailyForm, incubatorHumidity: event.target.value })} /></Field>
            <Field label="Feed Type"><input value={dailyForm.feedingType} onChange={(event) => setDailyForm({ ...dailyForm, feedingType: event.target.value })} /></Field>
            <Field label="Feed Volume"><input type="number" value={dailyForm.feedVolumeMl} onChange={(event) => setDailyForm({ ...dailyForm, feedVolumeMl: event.target.value })} /></Field>
            <Field label="Feed Method"><select value={dailyForm.feedMethod} onChange={(event) => setDailyForm({ ...dailyForm, feedMethod: event.target.value })}><option>NGT</option><option>CUP</option><option>BREAST</option><option>BOTTLE</option></select></Field>
            <Field label="IV Fluid Volume"><input type="number" value={dailyForm.ivFluidVolumeMl} onChange={(event) => setDailyForm({ ...dailyForm, ivFluidVolumeMl: event.target.value })} /></Field>
            <Field label="Urine Volume"><input type="number" value={dailyForm.urineVolumeMl} onChange={(event) => setDailyForm({ ...dailyForm, urineVolumeMl: event.target.value })} /></Field>
            <Field label="Urine output (ml/kg/hr)"><input type="number" step="0.01" value={dailyForm.urineOutputMlKgHour} onChange={(event) => setDailyForm({ ...dailyForm, urineOutputMlKgHour: event.target.value })} /></Field>
            <Field label="Total fluid target (ml/kg/day)"><input type="number" step="0.1" value={dailyForm.totalFluidTargetMlKgDay} onChange={(event) => setDailyForm({ ...dailyForm, totalFluidTargetMlKgDay: event.target.value })} /></Field>
            <Field label="Blood Glucose"><input type="number" value={dailyForm.glucoseMgDl} onChange={(event) => setDailyForm({ ...dailyForm, glucoseMgDl: event.target.value })} /></Field>
            <Field label="Feed Tolerance"><select value={dailyForm.feedTolerance} onChange={(event) => setDailyForm({ ...dailyForm, feedTolerance: event.target.value })}><option>TOLERATED</option><option>RESIDUALS</option><option>VOMITING</option><option>ABDOMINAL_CONCERNS</option><option>HELD</option></select></Field>
            <Field label="Residual / Stool"><div className="nicu-inline-triple"><input type="number" placeholder="Residual ml" value={dailyForm.residualMl} onChange={(event) => setDailyForm({ ...dailyForm, residualMl: event.target.value })} /><input placeholder="Stool notes" value={dailyForm.stoolNotes} onChange={(event) => setDailyForm({ ...dailyForm, stoolNotes: event.target.value })} /></div></Field>
            <Field label="Bilirubin"><input type="number" step="0.1" value={dailyForm.bilirubinTotal} onChange={(event) => setDailyForm({ ...dailyForm, bilirubinTotal: event.target.value })} /></Field>
            <Field label="Phototherapy Hours"><input type="number" value={dailyForm.phototherapyHours} onChange={(event) => setDailyForm({ ...dailyForm, phototherapyHours: event.target.value })} /></Field>
            <label className="nicu-check"><input type="checkbox" checked={dailyForm.phototherapy} onChange={(event) => setDailyForm({ ...dailyForm, phototherapy: event.target.checked })} /> Phototherapy active</label>
            <Field label="Medications" wide><input value={dailyForm.medicationsAdministered} onChange={(event) => setDailyForm({ ...dailyForm, medicationsAdministered: event.target.value })} placeholder="Comma separated" /></Field>
            <Field label="Antibiotics" wide><input value={dailyForm.antibiotics} onChange={(event) => setDailyForm({ ...dailyForm, antibiotics: event.target.value })} placeholder="Comma separated" /></Field>
            <Field label="Procedures" wide><input value={dailyForm.proceduresPerformed} onChange={(event) => setDailyForm({ ...dailyForm, proceduresPerformed: event.target.value })} placeholder="Comma separated" /></Field>
            <Field label="Assessment Notes" wide><textarea value={dailyForm.assessmentNotes} onChange={(event) => setDailyForm({ ...dailyForm, assessmentNotes: event.target.value })} /></Field>
            <Field label="Neurological status"><textarea value={dailyForm.neurologicalStatus} onChange={(event) => setDailyForm({ ...dailyForm, neurologicalStatus: event.target.value })} /></Field>
            <Field label="Pain / comfort"><textarea value={dailyForm.painComfort} onChange={(event) => setDailyForm({ ...dailyForm, painComfort: event.target.value })} /></Field>
            <Field label="Family / KMC notes" wide><textarea value={dailyForm.familyKmcNotes} onChange={(event) => setDailyForm({ ...dailyForm, familyKmcNotes: event.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "daily"}>Save Daily Chart</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "jaundice" ? (
        <NicuModal tone="red" title="Record Bilirubin & Protocol Decision" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveJaundice}>
            <Field label="Admission ID"><input value={jaundiceForm.admissionId} onChange={(event) => setJaundiceForm({ ...jaundiceForm, admissionId: event.target.value })} /></Field>
            <Field label="Patient ID"><input required value={jaundiceForm.patientId || selectedPatientId} onChange={(event) => setJaundiceForm({ ...jaundiceForm, patientId: event.target.value })} /></Field>
            <Field label="Age In Hours"><input type="number" value={jaundiceForm.ageHours} onChange={(event) => setJaundiceForm({ ...jaundiceForm, ageHours: event.target.value })} /></Field>
            <Field label="Gestation Weeks"><input type="number" value={jaundiceForm.gestationalAgeWeeks} onChange={(event) => setJaundiceForm({ ...jaundiceForm, gestationalAgeWeeks: event.target.value })} /></Field>
            <Field label="Bilirubin mg/dL"><input type="number" step="0.1" value={jaundiceForm.bilirubinMgDl} onChange={(event) => setJaundiceForm({ ...jaundiceForm, bilirubinMgDl: event.target.value })} /></Field>
            <Field label="Previous Bilirubin"><input type="number" step="0.1" value={jaundiceForm.previousBilirubinMgDl} onChange={(event) => setJaundiceForm({ ...jaundiceForm, previousBilirubinMgDl: event.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "jaundice"}>Generate Recommendation</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "workflow" ? (
        <NicuModal tone="purple" title="NICU Care Workflow" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveWorkflow}>
            <Field label="Admission ID"><input required value={workflowForm.admissionId || selectedAdmission?.admissionId || ""} onChange={(event) => setWorkflowForm({ ...workflowForm, admissionId: event.target.value })} /></Field>
            <Field label="Patient ID"><input required value={workflowForm.patientId || selectedAdmission?.patientId || ""} onChange={(event) => setWorkflowForm({ ...workflowForm, patientId: event.target.value })} /></Field>
            <Field label="Workflow action"><select value={workflowForm.action} onChange={(event) => setWorkflowForm({ ...workflowForm, action: event.target.value })}><option value="LIFECYCLE">Admission lifecycle</option><option value="CLINICAL">Clinical event / alert</option></select></Field>
            {workflowForm.action === "LIFECYCLE" ? (
              <Field label="New lifecycle state"><select value={workflowForm.status} onChange={(event) => setWorkflowForm({ ...workflowForm, status: event.target.value })}>
                <option>ONGOING_MONITORING</option><option>DAILY_REVIEW</option><option>CARE_ESCALATION</option><option>CARE_DE_ESCALATION</option><option>DISCHARGE_PLANNING</option><option>DISCHARGE_READY</option><option>NICU_DISCHARGED</option><option>TRANSFERRED</option><option>READMITTED</option><option>LEFT_AGAINST_MEDICAL_ADVICE</option><option>DIED</option><option>CANCELLED</option>
              </select></Field>
            ) : (
              <><Field label="Clinical event"><select value={workflowForm.eventType} onChange={(event) => setWorkflowForm({ ...workflowForm, eventType: event.target.value })}><option>DETERIORATION</option><option>APNOEA</option><option>BRADYCARDIA</option><option>DESATURATION</option><option>RESPIRATORY_SUPPORT_CHANGED</option><option>SEPSIS_CONCERN</option><option>CRITICAL_RESULT</option><option>KMC_SESSION</option><option>FEEDING_INTOLERANCE</option><option>PROCEDURE</option></select></Field><Field label="Severity"><select value={workflowForm.severity} onChange={(event) => setWorkflowForm({ ...workflowForm, severity: event.target.value })}><option>ROUTINE</option><option>URGENT</option><option>CRITICAL</option></select></Field></>
            )}
            <Field label="Destination / referral"><input value={workflowForm.destination} onChange={(event) => setWorkflowForm({ ...workflowForm, destination: event.target.value })} placeholder="ICU, Maternity, Mortuary, Lab, etc." /></Field>
            <Field label={workflowForm.action === "LIFECYCLE" ? "Reason" : "Intervention"} wide><textarea required={workflowForm.action === "LIFECYCLE" && ["CARE_ESCALATION", "TRANSFERRED", "LEFT_AGAINST_MEDICAL_ADVICE", "DIED", "CANCELLED"].includes(workflowForm.status)} value={workflowForm.action === "LIFECYCLE" ? workflowForm.reason : workflowForm.intervention} onChange={(event) => setWorkflowForm({ ...workflowForm, ...(workflowForm.action === "LIFECYCLE" ? { reason: event.target.value } : { intervention: event.target.value }) })} /></Field>
            <Field label="Response / handover notes" wide><textarea value={workflowForm.action === "LIFECYCLE" ? workflowForm.notes : workflowForm.response} onChange={(event) => setWorkflowForm({ ...workflowForm, ...(workflowForm.action === "LIFECYCLE" ? { notes: event.target.value } : { response: event.target.value }) })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "workflow"}>Save Workflow Action</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "spells" ? (
        <NicuModal tone="orange" title="Apnoea / Bradycardia Spell" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveSpell}>
            <Field label="Admission ID"><input value={spellForm.admissionId || selectedAdmission?.admissionId || ""} onChange={(event) => setSpellForm({ ...spellForm, admissionId: event.target.value })} /></Field>
            <Field label="Spell type"><select value={spellForm.spellType} onChange={(event) => setSpellForm({ ...spellForm, spellType: event.target.value })}><option>APNOEA</option><option>BRADYCARDIA</option><option>DESATURATION</option><option>MIXED</option></select></Field>
            <Field label="Duration (seconds)"><input type="number" min="1" required value={spellForm.durationSeconds} onChange={(event) => setSpellForm({ ...spellForm, durationSeconds: event.target.value })} /></Field>
            <Field label="Nadir SpO2 (%)"><input type="number" min="0" max="100" value={spellForm.nadirSpO2} onChange={(event) => setSpellForm({ ...spellForm, nadirSpO2: event.target.value })} /></Field>
            <Field label="Nadir HR (bpm)"><input type="number" min="0" value={spellForm.nadirHr} onChange={(event) => setSpellForm({ ...spellForm, nadirHr: event.target.value })} /></Field>
            <Field label="Intervention"><select value={spellForm.intervention} onChange={(event) => setSpellForm({ ...spellForm, intervention: event.target.value })}><option>STIMULATION</option><option>OXYGEN</option><option>CPAP_INCREASE</option><option>BAGGING</option><option>INTUBATION</option><option>NONE</option></select></Field>
            <label className="nicu-check"><input type="checkbox" checked={spellForm.recoveredWithin60s} onChange={(event) => setSpellForm({ ...spellForm, recoveredWithin60s: event.target.checked })} /> Recovered within 60 seconds</label>
            <label className="nicu-check"><input type="checkbox" checked={spellForm.caffeineGiven} onChange={(event) => setSpellForm({ ...spellForm, caffeineGiven: event.target.checked })} /> Caffeine given / loaded</label>
            <Field label="Notes" wide><textarea value={spellForm.notes} onChange={(event) => setSpellForm({ ...spellForm, notes: event.target.value })} /></Field>
            {spells.length > 0 ? <div className="wide" style={{ background: "#fff7ed", borderRadius: 6, padding: "8px 12px", fontSize: 13 }}><strong>Recent spells ({spells.length}):</strong><ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{spells.slice(-3).map((s, i) => <li key={i}>{s.spellType} — {s.durationSeconds}s, intervention: {s.intervention}</li>)}</ul></div> : null}
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "spells"}>Save Spell</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "kmc" ? (
        <NicuModal tone="teal" title="Kangaroo Mother Care Session" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveKmc}>
            <Field label="Admission ID"><input value={kmcForm.admissionId || selectedAdmission?.admissionId || ""} onChange={(event) => setKmcForm({ ...kmcForm, admissionId: event.target.value })} /></Field>
            <Field label="Provider"><select value={kmcForm.provider} onChange={(event) => setKmcForm({ ...kmcForm, provider: event.target.value })}><option>MOTHER</option><option>FATHER</option><option>OTHER_CAREGIVER</option></select></Field>
            <Field label="Duration (minutes)"><input type="number" min="1" required value={kmcForm.durationMinutes} onChange={(event) => setKmcForm({ ...kmcForm, durationMinutes: event.target.value })} /></Field>
            <Field label="Baby temp pre (°C)"><input type="number" step="0.1" value={kmcForm.babyTempPreC} onChange={(event) => setKmcForm({ ...kmcForm, babyTempPreC: event.target.value })} /></Field>
            <Field label="Baby temp post (°C)"><input type="number" step="0.1" value={kmcForm.babyTempPostC} onChange={(event) => setKmcForm({ ...kmcForm, babyTempPostC: event.target.value })} /></Field>
            <Field label="HR post (bpm)"><input type="number" value={kmcForm.babyHrPost} onChange={(event) => setKmcForm({ ...kmcForm, babyHrPost: event.target.value })} /></Field>
            <Field label="SpO2 post (%)"><input type="number" min="0" max="100" value={kmcForm.babySpo2Post} onChange={(event) => setKmcForm({ ...kmcForm, babySpo2Post: event.target.value })} /></Field>
            <Field label="Maternal comfort (1–5)"><input type="number" min="1" max="5" value={kmcForm.maternalComfortScore} onChange={(event) => setKmcForm({ ...kmcForm, maternalComfortScore: event.target.value })} /></Field>
            <label className="nicu-check"><input type="checkbox" checked={kmcForm.feedingDuring} onChange={(event) => setKmcForm({ ...kmcForm, feedingDuring: event.target.checked })} /> Feeding occurred during KMC</label>
            <Field label="Notes" wide><textarea value={kmcForm.notes} onChange={(event) => setKmcForm({ ...kmcForm, notes: event.target.value })} /></Field>
            {kmcSessions.length > 0 ? <div className="wide" style={{ background: "#f0fdfa", borderRadius: 6, padding: "8px 12px", fontSize: 13 }}><strong>Total KMC sessions: {kmcSessions.length}</strong> — {kmcSessions.reduce((s, k) => s + Number(k.durationMinutes || 0), 0)} min total</div> : null}
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "kmc"}>Save KMC Session</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "sepsis" ? (
        <NicuModal tone="red" title="Neonatal Sepsis Risk Assessment" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveSepsisRisk}>
            <Field label="Admission ID"><input value={sepsisForm.admissionId || selectedAdmission?.admissionId || ""} onChange={(event) => setSepsisForm({ ...sepsisForm, admissionId: event.target.value })} /></Field>
            <Field label="Risk type"><select value={sepsisForm.riskType} onChange={(event) => setSepsisForm({ ...sepsisForm, riskType: event.target.value })}><option>EOS</option><option>LOS</option></select></Field>
            <p style={{ gridColumn: "1/-1", fontWeight: 600, margin: "4px 0 2px", fontSize: 13 }}>Maternal risk factors</p>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.maternalFeverIntrapartum} onChange={(event) => setSepsisForm({ ...sepsisForm, maternalFeverIntrapartum: event.target.checked })} /> Maternal fever intrapartum</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.chorioamnionitis} onChange={(event) => setSepsisForm({ ...sepsisForm, chorioamnionitis: event.target.checked })} /> Chorioamnionitis</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.prom} onChange={(event) => setSepsisForm({ ...sepsisForm, prom: event.target.checked })} /> PROM &gt;18h</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.gbs} onChange={(event) => setSepsisForm({ ...sepsisForm, gbs: event.target.checked })} /> GBS positive</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.pretermLt35} onChange={(event) => setSepsisForm({ ...sepsisForm, pretermLt35: event.target.checked })} /> Preterm &lt;35 weeks</label>
            <p style={{ gridColumn: "1/-1", fontWeight: 600, margin: "4px 0 2px", fontSize: 13 }}>Neonatal signs</p>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.neonatalFever} onChange={(event) => setSepsisForm({ ...sepsisForm, neonatalFever: event.target.checked })} /> Fever / hypothermia</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.grunting} onChange={(event) => setSepsisForm({ ...sepsisForm, grunting: event.target.checked })} /> Grunting / respiratory distress</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.poorPerfusion} onChange={(event) => setSepsisForm({ ...sepsisForm, poorPerfusion: event.target.checked })} /> Poor perfusion</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.seizures} onChange={(event) => setSepsisForm({ ...sepsisForm, seizures: event.target.checked })} /> Seizures</label>
            <label className="nicu-check"><input type="checkbox" checked={sepsisForm.bloodCultureOrdered} onChange={(event) => setSepsisForm({ ...sepsisForm, bloodCultureOrdered: event.target.checked })} /> Blood culture ordered</label>
            <Field label="CRP (mg/L)"><input type="number" step="0.1" value={sepsisForm.crp} onChange={(event) => setSepsisForm({ ...sepsisForm, crp: event.target.value })} /></Field>
            <Field label="CBC summary"><input value={sepsisForm.cbc} onChange={(event) => setSepsisForm({ ...sepsisForm, cbc: event.target.value })} placeholder="e.g. WBC 18, bands 20%" /></Field>
            <Field label="Notes" wide><textarea value={sepsisForm.notes} onChange={(event) => setSepsisForm({ ...sepsisForm, notes: event.target.value })} /></Field>
            {sepsisRisks.length > 0 ? <div className="wide" style={{ background: "#fff1f2", borderRadius: 6, padding: "8px 12px", fontSize: 13 }}><strong>Latest risk:</strong> {pretty(sepsisRisks[sepsisRisks.length - 1]?.riskLevel || "UNKNOWN")}</div> : null}
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "sepsis"}>Assess Sepsis Risk</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "rebound" ? (
        <NicuModal tone="green" title="Schedule Rebound Bilirubin Check" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={saveReboundBilirubin}>
            <Field label="Admission ID"><input value={reboundForm.admissionId || selectedAdmission?.admissionId || ""} onChange={(event) => setReboundForm({ ...reboundForm, admissionId: event.target.value })} /></Field>
            <Field label="Phototherapy stop date"><input type="date" required value={reboundForm.phototherapyStopDate} onChange={(event) => setReboundForm({ ...reboundForm, phototherapyStopDate: event.target.value })} /></Field>
            <Field label="Scheduled rebound date"><input type="date" required value={reboundForm.scheduledReboundDate} onChange={(event) => setReboundForm({ ...reboundForm, scheduledReboundDate: event.target.value })} /></Field>
            <Field label="Gestational age (weeks)"><input type="number" step="0.1" value={reboundForm.gestationalAgeAtBirth} onChange={(event) => setReboundForm({ ...reboundForm, gestationalAgeAtBirth: event.target.value })} /></Field>
            <Field label="Notes" wide><textarea value={reboundForm.notes} onChange={(event) => setReboundForm({ ...reboundForm, notes: event.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "rebound"}>Schedule Check</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "registerNewborn" ? (
        <NicuModal tone="blue" title="Register External / Temporary Newborn" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleRegisterNewborn}>
            <Field label="First Name (blank if temporary)"><input value={registerNewbornForm.firstName} onChange={(e) => setRegisterNewbornForm({ ...registerNewbornForm, firstName: e.target.value })} /></Field>
            <Field label="Last Name"><input value={registerNewbornForm.lastName} onChange={(e) => setRegisterNewbornForm({ ...registerNewbornForm, lastName: e.target.value })} /></Field>
            <Field label="Sex"><select value={registerNewbornForm.sex} onChange={(e) => setRegisterNewbornForm({ ...registerNewbornForm, sex: e.target.value })}><option>FEMALE</option><option>MALE</option><option>OTHER</option></select></Field>
            <Field label="Birth Order"><input type="number" min="1" value={registerNewbornForm.birthOrder} onChange={(e) => setRegisterNewbornForm({ ...registerNewbornForm, birthOrder: e.target.value })} /></Field>
            <Field label="Mother Patient ID (Optional)"><input value={registerNewbornForm.motherPatientId} onChange={(e) => setRegisterNewbornForm({ ...registerNewbornForm, motherPatientId: e.target.value })} /></Field>
            <label className="nicu-check"><input type="checkbox" checked={registerNewbornForm.isTemporaryIdentity} onChange={(e) => setRegisterNewbornForm({ ...registerNewbornForm, isTemporaryIdentity: e.target.checked })} /> Temporary identity pending documentation</label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "registerNewborn"}>Register Newborn</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "reconcile" ? (
        <NicuModal tone="orange" title="Reconcile Newborn Identity (Audited)" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleReconcileIdentity}>
            <Field label="First Name"><input required value={reconcileForm.firstName} onChange={(e) => setReconcileForm({ ...reconcileForm, firstName: e.target.value })} /></Field>
            <Field label="Last Name"><input required value={reconcileForm.lastName} onChange={(e) => setReconcileForm({ ...reconcileForm, lastName: e.target.value })} /></Field>
            <Field label="Gender"><select value={reconcileForm.gender} onChange={(e) => setReconcileForm({ ...reconcileForm, gender: e.target.value })}><option>FEMALE</option><option>MALE</option><option>OTHER</option></select></Field>
            <Field label="Audit Reason" wide><textarea required value={reconcileForm.reason} onChange={(e) => setReconcileForm({ ...reconcileForm, reason: e.target.value })} placeholder="Confirmed official birth notification & guardian ID" /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "reconcile"}>Reconcile Identity</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "config" ? (
        <NicuModal tone="teal" title="Facility NICU Clinical &amp; Tariff Policy" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleSaveConfig}>
            <Field label="Target Growth (g/kg/day)"><input type="number" value={configForm.targetWeightGainGKgDay} onChange={(e) => setConfigForm({ ...configForm, targetWeightGainGKgDay: e.target.value })} /></Field>
            <Field label="Poor Gain Days"><input type="number" value={configForm.poorWeightGainDays} onChange={(e) => setConfigForm({ ...configForm, poorWeightGainDays: e.target.value })} /></Field>
            <Field label="Min Prematurity Humidity (%)"><input type="number" value={configForm.prematurityHumidityMinPercent} onChange={(e) => setConfigForm({ ...configForm, prematurityHumidityMinPercent: e.target.value })} /></Field>
            <Field label="Overdue Chart Threshold (min)"><input type="number" value={configForm.observationOverdueMinutes} onChange={(e) => setConfigForm({ ...configForm, observationOverdueMinutes: e.target.value })} /></Field>
            <Field label="NICU Admission Tariff Code"><input value={configForm.nicuAdmissionCode} onChange={(e) => setConfigForm({ ...configForm, nicuAdmissionCode: e.target.value })} /></Field>
            <Field label="NICU Daily Care Tariff Code"><input value={configForm.nicuDailyCode} onChange={(e) => setConfigForm({ ...configForm, nicuDailyCode: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "config"}>Save Policy</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "assessment" ? (
        <NicuModal tone="blue" title="Neonatal Clinical Assessment" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleSaveAssessment}>
            <Field label="Initial Condition" wide><textarea required value={assessmentForm.initialCondition} onChange={(e) => setAssessmentForm({ ...assessmentForm, initialCondition: e.target.value })} /></Field>
            <Field label="Respiratory Assessment"><textarea value={assessmentForm.respiratoryAssessment} onChange={(e) => setAssessmentForm({ ...assessmentForm, respiratoryAssessment: e.target.value })} /></Field>
            <Field label="Cardiovascular Assessment"><textarea value={assessmentForm.cardiovascularAssessment} onChange={(e) => setAssessmentForm({ ...assessmentForm, cardiovascularAssessment: e.target.value })} /></Field>
            <Field label="Neurological Assessment"><textarea value={assessmentForm.neurologicalAssessment} onChange={(e) => setAssessmentForm({ ...assessmentForm, neurologicalAssessment: e.target.value })} /></Field>
            <Field label="Feeding Assessment"><textarea value={assessmentForm.feedingAssessment} onChange={(e) => setAssessmentForm({ ...assessmentForm, feedingAssessment: e.target.value })} /></Field>
            <Field label="Problems (comma-separated)"><input value={assessmentForm.problemsList} onChange={(e) => setAssessmentForm({ ...assessmentForm, problemsList: e.target.value })} /></Field>
            <Field label="Care Plan" wide><textarea required value={assessmentForm.carePlan} onChange={(e) => setAssessmentForm({ ...assessmentForm, carePlan: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "assessment"}>Sign Assessment</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "nursingTask" ? (
        <NicuModal tone="green" title="Schedule Neonatal Nursing Task" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleSaveNursingTask}>
            <Field label="Task Title" wide><input required value={nursingTaskForm.title} onChange={(e) => setNursingTaskForm({ ...nursingTaskForm, title: e.target.value })} /></Field>
            <Field label="Category"><select value={nursingTaskForm.category} onChange={(e) => setNursingTaskForm({ ...nursingTaskForm, category: e.target.value })}><option>NEONATAL_CARE</option><option>FEEDING</option><option>FLUID_BALANCE</option><option>SKIN_CARE</option><option>OBSERVATION</option></select></Field>
            <Field label="Priority"><select value={nursingTaskForm.priority} onChange={(e) => setNursingTaskForm({ ...nursingTaskForm, priority: e.target.value })}><option>ROUTINE</option><option>URGENT</option><option>STAT</option></select></Field>
            <Field label="Feed Vol (mL)"><input type="number" value={nursingTaskForm.feedingVolumeMl} onChange={(e) => setNursingTaskForm({ ...nursingTaskForm, feedingVolumeMl: e.target.value })} /></Field>
            <Field label="Notes" wide><textarea value={nursingTaskForm.notes} onChange={(e) => setNursingTaskForm({ ...nursingTaskForm, notes: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "nursingTask"}>Create Task</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "handover" ? (
        <NicuModal tone="teal" title="NICU Nursing Shift Handover" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleSaveHandover}>
            <Field label="Shift"><select value={handoverForm.shift} onChange={(e) => setHandoverForm({ ...handoverForm, shift: e.target.value })}><option>DAY</option><option>EVENING</option><option>NIGHT</option></select></Field>
            <Field label="Incoming Nurse"><input required value={handoverForm.incomingNurse} onChange={(e) => setHandoverForm({ ...handoverForm, incomingNurse: e.target.value })} /></Field>
            <Field label="Feeding &amp; Fluid Summary" wide><textarea value={handoverForm.feedingPlan} onChange={(e) => setHandoverForm({ ...handoverForm, feedingPlan: e.target.value })} /></Field>
            <Field label="Handover Notes" wide><textarea required value={handoverForm.summary} onChange={(e) => setHandoverForm({ ...handoverForm, summary: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "handover"}>Sign Handover</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "medication" ? (
        <NicuModal tone="purple" title="Prescribe Neonatal Medication" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleSaveMedication}>
            <Field label="Medication Name"><input required value={medForm.medicationName} onChange={(e) => setMedForm({ ...medForm, medicationName: e.target.value })} /></Field>
            <Field label="Dose"><input required value={medForm.prescribedDose} onChange={(e) => setMedForm({ ...medForm, prescribedDose: e.target.value })} /></Field>
            <Field label="Route"><select value={medForm.route} onChange={(e) => setMedForm({ ...medForm, route: e.target.value })}><option>IV</option><option>IM</option><option>ORAL</option><option>ENDOTRACHEAL</option></select></Field>
            <Field label="Frequency"><input value={medForm.frequency} onChange={(e) => setMedForm({ ...medForm, frequency: e.target.value })} /></Field>
            <Field label="Indication" wide><input required value={medForm.indication} onChange={(e) => setMedForm({ ...medForm, indication: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "medication"}>Send Rx to Pharmacy</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "order" ? (
        <NicuModal tone="blue" title="Dispatch Neonatal Diagnostic Order" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleSaveDiagOrder}>
            <Field label="Department"><select value={diagOrderForm.destinationModule} onChange={(e) => setDiagOrderForm({ ...diagOrderForm, destinationModule: e.target.value })}><option value="LABORATORY">Laboratory</option><option value="RADIOLOGY">Radiology / Imaging</option></select></Field>
            <Field label="Priority"><select value={diagOrderForm.priority} onChange={(e) => setDiagOrderForm({ ...diagOrderForm, priority: e.target.value })}><option>ROUTINE</option><option>URGENT</option><option>STAT</option></select></Field>
            <Field label="Test / Study Name" wide><input required value={diagOrderForm.testName} onChange={(e) => setDiagOrderForm({ ...diagOrderForm, testName: e.target.value })} placeholder="Serum Bilirubin / Blood Culture / Cranial US" /></Field>
            <Field label="Clinical Indication" wide><input required value={diagOrderForm.clinicalIndication} onChange={(e) => setDiagOrderForm({ ...diagOrderForm, clinicalIndication: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "order"}>Dispatch Order</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "blood" ? (
        <NicuModal tone="red" title="Request Neonatal Blood Product" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleRequestBlood}>
            <Field label="Component"><select value={bloodForm.componentType} onChange={(e) => setBloodForm({ ...bloodForm, componentType: e.target.value })}><option>PRBC</option><option>PLATELETS</option><option>FFP</option><option>WHOLE_BLOOD</option></select></Field>
            <Field label="Units / Aliquots"><input type="number" min="1" value={bloodForm.unitsRequested} onChange={(e) => setBloodForm({ ...bloodForm, unitsRequested: e.target.value })} /></Field>
            <Field label="Urgency"><select value={bloodForm.urgency} onChange={(e) => setBloodForm({ ...bloodForm, urgency: e.target.value })}><option>URGENT</option><option>STAT</option><option>ROUTINE</option></select></Field>
            <Field label="Clinical Indication" wide><input required value={bloodForm.indication} onChange={(e) => setBloodForm({ ...bloodForm, indication: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "blood"}>Dispatch to Blood Bank</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "transfer" ? (
        <NicuModal tone="orange" title="Transfer Newborn (Patient Movement Engine)" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleRequestTransfer}>
            <Field label="Destination Location"><select value={transferForm.destinationLocation} onChange={(e) => setTransferForm({ ...transferForm, destinationLocation: e.target.value, destinationModule: e.target.value === "EXTERNAL" ? "EXTERNAL" : "INPATIENT" })}><option>NEONATAL_WARD</option><option>SPECIAL_CARE_NURSERY</option><option>NICU</option><option>MATERNITY</option><option>EXTERNAL</option></select></Field>
            <Field label="Receiving Clinician"><input value={transferForm.receivingClinician} onChange={(e) => setTransferForm({ ...transferForm, receivingClinician: e.target.value })} /></Field>
            <Field label="Reason &amp; Handover" wide><textarea required value={transferForm.reason} onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "transfer"}>Request Movement</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "discharge" ? (
        <NicuModal tone="green" title="Execute Independent Neonatal Discharge" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <form className="nicu-form" onSubmit={handleDischargeNewborn}>
            <Field label="Disposition"><select value={dischargeForm.disposition} onChange={(e) => setDischargeForm({ ...dischargeForm, disposition: e.target.value })}><option value="HOME">Discharge Home</option><option value="FACILITY_TRANSFER">Transfer to Another Facility</option><option value="DEPARTMENT_TRANSFER">Transfer to Another Department</option><option value="CONTINUED_INPATIENT">Continued Inpatient Care</option><option value="LEFT_AGAINST_MEDICAL_ADVICE">Left Against Medical Advice</option></select></Field>
            <Field label="Discharge Weight (g)"><input type="number" value={dischargeForm.dischargeWeightGrams} onChange={(e) => setDischargeForm({ ...dischargeForm, dischargeWeightGrams: e.target.value })} /></Field>
            <Field label="Final Diagnosis" wide><input required value={dischargeForm.finalDiagnosis} onChange={(e) => setDischargeForm({ ...dischargeForm, finalDiagnosis: e.target.value })} /></Field>
            <Field label="Feeding Instructions" wide><input value={dischargeForm.feedingInstructions} onChange={(e) => setDischargeForm({ ...dischargeForm, feedingInstructions: e.target.value })} /></Field>
            <Field label="Follow-Up Date"><input type="date" value={dischargeForm.followUpDate} onChange={(e) => setDischargeForm({ ...dischargeForm, followUpDate: e.target.value })} /></Field>
            <label className="nicu-check"><input type="checkbox" checked={dischargeForm.medicationsReconciled} onChange={(e) => setDischargeForm({ ...dischargeForm, medicationsReconciled: e.target.checked })} /> Medication reconciliation completed</label>
            <Field label="Discharge Summary" wide><textarea required value={dischargeForm.dischargeSummary} onChange={(e) => setDischargeForm({ ...dischargeForm, dischargeSummary: e.target.value })} /></Field>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button disabled={saving === "discharge"}>Finalize Discharge</button></footer>
          </form>
        </NicuModal>
      ) : null}

      {modal === "worklists" && worklistsData ? (
        <NicuModal tone="orange" variant="worklists" title="NICU Active Census &amp; Nursing Worklists" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <div className="nicu-insight-body nicu-worklist-grid">
            <article className="nicu-worklist-card is-primary"><div><strong>Active census</strong><small>Babies currently receiving NICU care</small></div><b>{worklistsData.activeCensusCount || 0}</b></article>
            <article className="nicu-worklist-card"><div><strong>Pending transfers</strong><small>Movement requests awaiting coordination</small></div><b>{(worklistsData.pendingTransfers || []).length}</b></article>
            <article className="nicu-worklist-card"><div><strong>Pending nursing tasks</strong><small>Care tasks requiring completion</small></div><b>{(worklistsData.pendingNursingTasks || []).length}</b></article>
            <article className="nicu-worklist-card"><div><strong>Medications due</strong><small>MAR items awaiting administration</small></div><b>{(worklistsData.pendingMedications || []).length}</b></article>
            <article className="nicu-worklist-card"><div><strong>Pending diagnostics</strong><small>Investigations awaiting action or results</small></div><b>{(worklistsData.pendingDiagnostics || []).length}</b></article>
            <article className="nicu-worklist-card is-alert"><div><strong>Overdue observations</strong><small>Charts requiring immediate review</small></div><b>{(worklistsData.overdueObservations || []).length}</b></article>
          </div>
        </NicuModal>
      ) : null}

      {modal === "reports" && reportsData ? (
        <NicuModal tone="blue" variant="reports" title="Neonatal &amp; NICU Management Reports" onClose={() => setModal("")} onStageChange={(s) => setModal(s as any)}>
          <div className="nicu-insight-body nicu-report-grid">
            <article className="nicu-report-card is-primary"><span>Total admissions</span><strong>{reportsData.census?.totalAdmissions || 0}</strong><small>Active: {reportsData.census?.activeAdmissions || 0}</small></article>
            <article className="nicu-report-card"><span>Incubator utilization</span><strong>{reportsData.census?.incubatorUtilizationPercent || 0}%</strong><small>Current capacity utilization</small></article>
            <article className="nicu-report-card"><span>Birth-weight categories</span><strong>{(reportsData.birthWeightCategories?.ELBW_UNDER_1000G || 0) + (reportsData.birthWeightCategories?.VLBW_1000_1499G || 0) + (reportsData.birthWeightCategories?.LBW_1500_2499G || 0)}</strong><small>ELBW {reportsData.birthWeightCategories?.ELBW_UNDER_1000G || 0} · VLBW {reportsData.birthWeightCategories?.VLBW_1000_1499G || 0} · LBW {reportsData.birthWeightCategories?.LBW_1500_2499G || 0}</small></article>
            <article className="nicu-report-card is-alert"><span>Outcome summary</span><strong>{reportsData.census?.discharged || 0}</strong><small>Discharged · Transferred {reportsData.census?.transferred || 0} · Mortality {reportsData.census?.mortality || 0}</small></article>
          </div>
        </NicuModal>
      ) : null}

      <PatientQueueDialog
        open={queueDialogOpen}
        onClose={() => setQueueDialogOpen(false)}
        sourceModule="nicu"
        sourceLabel="NICU"
        defaultDestination="NICU"
        lockedPatient={
          selectedAdmission?.patientId
            ? {
                id: String(selectedAdmission.patientId),
                name: String(selectedAdmission.patientName || selectedAdmission.babyName || "Newborn"),
                mrn: selectedAdmission.patientCode || "",
              }
            : null
        }
        onQueued={({ patient, destination }) => {
          showNotice(`${patient.name} queued to ${destination.label}.`);
          void loadWaitingList();
        }}
      />
    </main>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return <label className={wide ? "wide" : ""}>{label}{children}</label>;
}

function NicuModal({
  title,
  tone,
  variant,
  children,
  onClose,
  onStageChange,
}: {
  title: string;
  tone: "green" | "blue" | "teal" | "orange" | "purple" | "red";
  variant?: "worklists" | "reports";
  children: React.ReactNode;
  onClose: () => void;
  onStageChange?: (stage: string) => void;
}) {
  const stageKey =
    title.includes("Incubator") && title.includes("Register") ? "incubator"
      : title.includes("Admit") ? "admission"
      : title.includes("Setting") ? "settings"
      : title.includes("Telemetry") ? "telemetry"
      : title.includes("Daily") ? "daily"
      : title.includes("Bilirubin") && !title.includes("Rebound") ? "jaundice"
      : title.includes("Rebound") ? "rebound"
      : title.includes("Apnoea") ? "spells"
      : title.includes("Kangaroo") ? "kmc"
      : title.includes("Sepsis") ? "sepsis"
      : title.includes("Assessment") ? "assessment"
      : title.includes("Nursing Task") ? "nursingTask"
      : title.includes("Handover") ? "handover"
      : title.includes("Medication") ? "medication"
      : title.includes("Diagnostic") ? "order"
      : title.includes("Blood") ? "blood"
      : title.includes("Transfer") ? "transfer"
      : title.includes("Discharge") ? "discharge"
      : title.includes("Reconcile") ? "reconcile"
      : title.includes("External") ? "registerNewborn"
      : title.includes("Policy") ? "config"
      : title.includes("Worklists") ? "worklists"
      : title.includes("Reports") ? "reports"
      : "workflow";
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="NICU"
      moduleSubtitle="Neonatal intensive care"
      stages={[
        { key: "incubator", title: "Incubator", subtitle: "Register unit" },
        { key: "admission", title: "Admit Baby", subtitle: "Birth & APGAR" },
        { key: "registerNewborn", title: "Temp Newborn", subtitle: "External intake" },
        { key: "reconcile", title: "Reconcile ID", subtitle: "Audited update" },
        { key: "daily", title: "Daily Chart", subtitle: "Vitals & feeds" },
        { key: "assessment", title: "Assessment", subtitle: "Clinical review" },
        { key: "settings", title: "Env. Settings", subtitle: "Temp & humidity" },
        { key: "telemetry", title: "Telemetry", subtitle: "Device ingest" },
        { key: "jaundice", title: "Bilirubin", subtitle: "Phototherapy" },
        { key: "rebound", title: "Rebound Check", subtitle: "Post-photo lab" },
        { key: "spells", title: "Apnoea Spells", subtitle: "Events & nadir" },
        { key: "kmc", title: "KMC Session", subtitle: "Skin-to-skin" },
        { key: "sepsis", title: "Sepsis Risk", subtitle: "EOS / LOS screen" },
        { key: "nursingTask", title: "Nursing Task", subtitle: "Schedule care" },
        { key: "medication", title: "Medication", subtitle: "Neonatal Rx" },
        { key: "order", title: "Diagnostics", subtitle: "Lab & imaging" },
        { key: "blood", title: "Blood Request", subtitle: "Aliquot / PRBC" },
        { key: "handover", title: "Handover", subtitle: "Shift signoff" },
        { key: "workflow", title: "Care Event", subtitle: "Escalation log" },
        { key: "transfer", title: "Transfer", subtitle: "Unit movement" },
        { key: "discharge", title: "Discharge", subtitle: "Exit summary" },
        { key: "config", title: "Policy Config", subtitle: "Targets & tariff" },
        ...(variant ? [{ key: variant, title: variant === "reports" ? "Reports" : "Worklists", subtitle: "Summary" }] : []),
      ]}
      activeStage={stageKey}
      onStageChange={onStageChange}
      heading={title}
      description="Complete neonatal care details below. Every action is recorded against the baby's NICU chart."
      banner={{
        label: "NICU WORKFLOW",
        title,
        chip: tone === "red" ? "HIGH ALERT" : "ACTIVE",
        chipTone: tone === "red" ? "bad" : tone === "orange" ? "warn" : "ok",
      }}
      hideFooter
    >
      {children}
    </StagedFormModal>
  );
}
