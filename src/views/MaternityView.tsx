import type { FormEvent } from "react";
import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Baby,
  CalendarDays,
  ClipboardCheck,
  HeartPulse,
  LineChart,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  Stethoscope,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";
import { PatientQueueDialog } from "../components/queue/PatientQueueDialog";

const unwrapRows = (value: any) => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const staffLabel = (staff: any) =>
  [staff?.firstName, staff?.lastName].filter(Boolean).join(" ") || staff?.name || staff?.email || staff?.id || "Staff member";

const apiErrorMessage = (error: any, fallback: string) => {
  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Sign in again to access maternity records.";
  if (status === 403) return "Your role is not permitted to access maternity records.";
  return error?.response?.data?.message || fallback;
};

const todayValue = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toTimeString().slice(0, 5);
const dateTimeValue = (date: string, time: string) => `${date}T${time || "00:00"}:00`;

const formatDate = (value?: string) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const formatDateTime = (value?: string) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};

const addDays = (dateValue: string, days: number) => {
  const date = new Date(dateValue);
  if (!Number.isFinite(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const patientName = (row: any) =>
  [row?.firstName, row?.lastName].filter(Boolean).join(" ") || row?.patientCode || row?.mrn || "Unnamed patient";

const riskTone = (risk?: string) => {
  const value = String(risk || "").toUpperCase();
  if (value.includes("HIGH")) return "is-danger";
  if (value.includes("MODERATE")) return "is-warning";
  return "is-success";
};

const highRiskOptions = [
  ["PREVIOUS_C_SECTION", "Previous C-section"],
  ["HYPERTENSION", "Hypertension"],
  ["DIABETES", "Diabetes"],
  ["MULTIPLE_PREGNANCY", "Multiple pregnancy"],
  ["SEVERE_ANEMIA", "Severe anaemia"],
  ["HIV", "HIV positive"],
  ["PREVIOUS_STILLBIRTH", "Previous stillbirth"],
  ["UNDERAGE_PREGNANCY", "Age below 16"],
  ["ADVANCED_MATERNAL_AGE", "Age above 40"],
];

const apgarTotal = (form: any, prefix: "apgar1" | "apgar5") =>
  ["HeartRate", "Respiration", "MuscleTone", "Reflex", "Color"].reduce(
    (sum, field) => sum + Number(form[`${prefix}${field}`] || 0),
    0,
  );

const emptyAnc = {
  visitDate: todayValue(),
  gestationalAgeWeeks: "",
  weightKg: "",
  bpSystolic: "",
  bpDiastolic: "",
  fundalHeightCm: "",
  fetalHeartRate: "",
  hemoglobin: "",
  ultrasoundEstimatedDueDate: "",
  labSummary: "",
  ultrasoundSummary: "",
  supplements: "IRON,FOLIC_ACID",
  riskFactors: "",
  notes: "",
};

const emptyLabor = {
  admissionSource: "ANC",
  phase: "ACTIVE",
  wardLocation: "LABOUR_WARD",
  bedNumber: "",
  admitInpatient: false,
  admissionDate: todayValue(),
  admissionTime: nowTime(),
  laborOnsetDate: todayValue(),
  laborOnsetTime: nowTime(),
  membraneRuptureDate: "",
  membraneRuptureTime: "",
  activeLaborStartDate: todayValue(),
  activeLaborStartTime: nowTime(),
  midwifeName: "",
  notes: "",
};

const emptyObservation = {
  laborId: "",
  observedDate: todayValue(),
  observedTime: nowTime(),
  dilationCm: "",
  fetalHeadStation: "",
  contractionFrequency: "",
  contractionDurationSeconds: "",
  fetalHeartRate: "",
  bpSystolic: "",
  bpDiastolic: "",
  maternalPulse: "",
  temperature: "",
  urineProtein: "",
  urineAcetone: "",
  moulding: "",
  notes: "",
};

const emptyNewbornSlot = () => ({
  birthOrder: 1,
  newbornFirstName: "",
  newbornSex: "FEMALE",
  birthWeightKg: "",
  outcome: "LIVE_BIRTH",
  apgar1: "9",
  apgar5: "10",
  nicuTransfer: false,
  nicuTransferReason: "",
});

const emptyDelivery = {
  deliveryDate: todayValue(),
  deliveryTime: nowTime(),
  plannedModeOfDelivery: "VAGINAL",
  modeOfDelivery: "VAGINAL",
  csIndication: "",
  complications: "",
  midwifeName: "",
  estimatedBloodLossMl: "",
  placentaStatus: "",
  perinealTearGrade: "",
  episiotomy: false,
  newbornSex: "FEMALE",
  birthWeightKg: "",
  newbornLengthCm: "",
  headCircumferenceCm: "",
  apgar1HeartRate: "2",
  apgar1Respiration: "2",
  apgar1MuscleTone: "2",
  apgar1Reflex: "2",
  apgar1Color: "2",
  apgar5HeartRate: "2",
  apgar5Respiration: "2",
  apgar5MuscleTone: "2",
  apgar5Reflex: "2",
  apgar5Color: "2",
  resuscitationRequired: false,
  resuscitationSteps: "",
  bcgGiven: true,
  opv0Given: true,
  hepbGiven: true,
  congenitalAbnormalities: "",
  nicuTransfer: false,
  nicuTransferReason: "",
  newbornNotes: "",
};

export default function MaternityView() {
  const [dashboard, setDashboard] = useState<any>({});
  const [pregnancies, setPregnancies] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const [modal, setModal] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [waitingListOpen, setWaitingListOpen] = useState(false);
  const [queueDialogOpen, setQueueDialogOpen] = useState(false);
  const [waitingListLoading, setWaitingListLoading] = useState(false);
  const [waitingListRows, setWaitingListRows] = useState<any[]>([]);
  
  // Detail workspace state for selected pregnancy
  const [selectedPregnancyId, setSelectedPregnancyId] = useState<string | null>(null);
  const [pregnancyDetail, setPregnancyDetail] = useState<any>(null);
  const [ancVisits, setAncVisits] = useState<any[]>([]);
  const [laborRecords, setLaborRecords] = useState<any[]>([]);
  const [laborObservations, setLaborObservations] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [postnatalRecords, setPostnatalRecords] = useState<any[]>([]);
  const [complications, setComplications] = useState<any[]>([]);
  const [theatreRequests, setTheatreRequests] = useState<any[]>([]);
  const [emergencyEscalations, setEmergencyEscalations] = useState<any[]>([]);
  const [resuscitations, setResuscitations] = useState<any[]>([]);
  const [dischargeReadiness, setDischargeReadiness] = useState<any[]>([]);
  const [maternityOrders, setMaternityOrders] = useState<any[]>([]);
  const [newborns, setNewborns] = useState<any[]>([]);
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
  const [facilityConfig, setFacilityConfig] = useState<any>(null);
  const [worklists, setWorklists] = useState<any>(null);
  const [reportsData, setReportsData] = useState<any>(null);
  const [selectedNewborn, setSelectedNewborn] = useState<any>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [detailTab, setDetailTab] = useState<
    "anc" | "orders" | "labor" | "delivery" | "newborns" | "postnatal" | "complications" | "emergency" | "discharge" | "timeline"
  >("anc");

  // Detail sub-forms
  const [ancForm, setAncForm] = useState(emptyAnc);
  const [laborForm, setLaborForm] = useState(emptyLabor);
  const [observationForm, setObservationForm] = useState(emptyObservation);
  const [deliveryForm, setDeliveryForm] = useState(emptyDelivery);
  const [multipleBirths, setMultipleBirths] = useState<any[]>([]);
  const [datingForm, setDatingForm] = useState({ estimatedDueDate: "", datingSource: "ULTRASOUND", reason: "" });
  const [orderForm, setOrderForm] = useState({ destinationModule: "LABORATORY", orderType: "LAB", testName: "", priority: "ROUTINE", clinicalIndication: "", notes: "" });
  const [newbornPostnatalForm, setNewbornPostnatalForm] = useState({ weightKg: "", temperature: "36.8", heartRate: "140", respiratoryRate: "45", feedingStatus: "BREASTFEEDING_WELL", jaundiceStatus: "NONE", cordStatus: "CLEAN_AND_DRY", notes: "" });
  const [maternityMedications, setMaternityMedications] = useState<any[]>([]);
  const [medForm, setMedForm] = useState({ medicationName: "", dose: "", route: "IV", priority: "URGENT", indication: "", administered: false });
  const [selectedDeliveryForAction, setSelectedDeliveryForAction] = useState<any>(null);
  const [amendDeliveryForm, setAmendDeliveryForm] = useState({ modeOfDelivery: "VAGINAL", estimatedBloodLossMl: "", notes: "", reason: "" });
  const [sequentialTwinForm, setSequentialTwinForm] = useState({ newbornFirstName: "", newbornSex: "FEMALE", birthWeightKg: "", modeOfDelivery: "VAGINAL", apgar1: "8", apgar5: "9", nicuTransfer: false, nicuTransferReason: "" });
  const [configForm, setConfigForm] = useState({ ancRecommendedWeeks: "12,20,26,30,34,36,38,40", pphBloodLossThresholdMl: "500", hypertensionThresholdSystolic: "140", hypertensionThresholdDiastolic: "90", partographOverdueMinutes: "60", fhrNormalMin: "110", fhrNormalMax: "160", normalDeliveryCode: "", cSectionCode: "" });
  const [postnatalForm, setPostnatalForm] = useState({ reviewDate: todayValue(), reviewTime: nowTime(), uterineStatus: "", bleedingStatus: "", breastfeedingStatus: "", maternalVitals: "", neonatalVitals: "", dischargeReady: false, followUpDate: "", notes: "" });
  const [complicationForm, setComplicationForm] = useState({ subject: "MATERNAL", type: "", severity: "MODERATE", occurredDate: todayValue(), occurredTime: nowTime(), notes: "" });

  // Emergency & Theatre forms
  const [theatreForm, setTheatreForm] = useState({ urgency: "URGENT", indication: "", anaesthesiaType: "GENERAL", bloodUnits: "0", primarySurgeon: "", notes: "" });
  const [escalationForm, setEscalationForm] = useState({ emergencyType: "POSTPARTUM_HEMORRHAGE", bloodLossMl: "", bpSystolic: "", bpDiastolic: "", escalationTargets: "", notes: "" });
  // Resuscitation form
  const [resusForm, setResusForm] = useState({ initialHeartRate: "", initialRespiration: "ABSENT", initialMuscleTone: "LIMP", meconiumPresent: false, durationMinutes: "", apgar1: "", apgar5: "", apgar10: "", teamLeader: "", airwayProvider: "", outcome: "SURVIVED", notes: "", interventions: [] as string[] });
  // Discharge readiness form
  const [dischargeForm, setDischargeForm] = useState({ afebrile24Hours: false, lochiaNormal: false, normotensive: false, woundOrPerineumHealing: false, ambulatingAndVoiding: false, painControlled: false, familyPlanningCounselled: false, dangerSignsExplained: false, feedingEffectively: false, jaundiceChecked: false, vitalsStable: false, cordCleanAndDry: false, voidingAndStoolingConfirmed: false, birthVaccinesGiven: false, weightLossAcceptable: false, evaluatingClinician: "", dischargePlanNotes: "" });

  const [formData, setFormData] = useState({
    motherPatientId: "",
    lmpDate: "",
    estimatedDueDate: "",
    gravidity: "1",
    parity: "0",
    riskLevel: "AUTO",
    riskOverrideReason: "",
    duplicateOverrideReason: "",
    notes: "",
    riskFactors: [] as string[],
  });

  const setToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? "" : current)), 6000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashResult, pregResult, patientResult] = await Promise.allSettled([
        api.get("/maternity/dashboard"),
        api.get("/maternity/pregnancies", {
          params: { riskLevel: riskFilter, status: statusFilter, search: search || undefined },
        }),
        api.get("/patients").catch((err: any) => {
          if ([404, 405].includes(err?.response?.status)) return api.get("/tenant/patients");
          throw err;
        }),
      ]);
      if (dashResult.status === "fulfilled") setDashboard(dashResult.value.data || {});
      if (pregResult.status === "fulfilled") setPregnancies(unwrapRows(pregResult.value.data));
      if (patientResult.status === "fulfilled") setPatients(unwrapRows(patientResult.value.data));
      const failed = [dashResult, pregResult, patientResult].find((result) => result.status === "rejected");
      if (failed?.status === "rejected") setToast(apiErrorMessage((failed as PromiseRejectedResult).reason, "Some maternity data could not be loaded."));
    } catch (error: any) {
      setToast(apiErrorMessage(error, "Maternity records could not be loaded."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [riskFilter, statusFilter]);

  useLiveRefresh(loadData, { intervalMs: 45000 });

  useEffect(() => {
    const handleWaitingList = (event: Event) => {
      const detail = (event as CustomEvent).detail || {};
      if (detail?.departmentId && detail.departmentId !== "MATERNITY" && detail?.moduleKey !== "maternity") return;
      setWaitingListOpen(true);
      void loadWaitingList();
    };
    const handleSidebarAction = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      if (action === "queue-patient") setQueueDialogOpen(true);
      if (action === "monitor-patient") setWaitingListOpen(true);
    };
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    window.addEventListener("hmis:maternity-sidebar-action", handleSidebarAction);
    return () => {
      window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
      window.removeEventListener("hmis:maternity-sidebar-action", handleSidebarAction);
    };
  }, []);

  useWorkspaceSectionSync({
    moduleId: 37,
    onOverview: () => {
      setModal("");
      setWaitingListOpen(false);
      setQueueDialogOpen(false);
      setSelectedPregnancyId(null);
      setDetailTab("anc");
    },
    onAction: (action) => {
      if (action === "worklists") {
        setModal("worklists");
        return;
      }
      if (action === "anc" || action === "labor" || action === "delivery" || action === "postnatal") {
        const targetPregId = selectedPregnancyId || pregnancies[0]?.pregnancyId;
        if (!targetPregId) {
          setModal("enroll");
          setToast("Select or enrol a pregnancy to open clinical tabs.");
          return;
        }
        if (!selectedPregnancyId) setSelectedPregnancyId(targetPregId);
        setDetailTab(action as any);
      }
    },
  });

  // Load detailed pregnancy workspace data when selectedPregnancyId changes
  const loadPregnancyWorkspace = async (id: string) => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        api.get(`/maternity/pregnancy/${id}`),
        api.get("/maternity/anc-visits", { params: { pregnancyId: id } }),
        api.get("/maternity/labor-records", { params: { pregnancyId: id } }),
        api.get("/maternity/labor-observations", { params: { pregnancyId: id } }),
        api.get("/maternity/deliveries", { params: { pregnancyId: id } }),
        api.get("/maternity/postnatal-records", { params: { pregnancyId: id } }),
        api.get("/maternity/complications", { params: { pregnancyId: id } }),
        api.get("/staff").catch(() => ({ data: [] })),
        api.get("/maternity/theatre-requests", { params: { pregnancyId: id } }).catch(() => ({ data: [] })),
        api.get("/maternity/emergency-escalations", { params: { pregnancyId: id } }).catch(() => ({ data: [] })),
        api.get("/maternity/resuscitations", { params: { pregnancyId: id } }).catch(() => ({ data: [] })),
        api.get("/maternity/discharge-readiness", { params: { pregnancyId: id } }).catch(() => ({ data: [] })),
        api.get("/maternity/orders", { params: { pregnancyId: id } }).catch(() => ({ data: [] })),
        api.get("/maternity/newborns", { params: { pregnancyId: id } }).catch(() => ({ data: [] })),
        api.get("/maternity/medications", { params: { pregnancyId: id } }).catch(() => ({ data: [] })),
        api.get(`/maternity/pregnancy/${id}/timeline`).catch(() => ({ data: { timeline: [] } })),
      ]);
      const [pregRes, ancRes, laborRes, obsRes, delRes, pncRes, cmpRes, staffRes, theatreRes, escalationRes, resusRes, dischargeRes, ordersRes, nbRes, medRes, tlRes] = results;
      if (pregRes.status === "fulfilled") setPregnancyDetail(pregRes.value.data);
      if (ancRes.status === "fulfilled") setAncVisits(unwrapRows(ancRes.value.data));
      if (laborRes.status === "fulfilled") setLaborRecords(unwrapRows(laborRes.value.data));
      if (obsRes.status === "fulfilled") setLaborObservations(unwrapRows(obsRes.value.data));
      if (delRes.status === "fulfilled") setDeliveries(unwrapRows(delRes.value.data));
      if (pncRes.status === "fulfilled") setPostnatalRecords(unwrapRows(pncRes.value.data));
      if (cmpRes.status === "fulfilled") setComplications(unwrapRows(cmpRes.value.data));
      if (staffRes.status === "fulfilled") setStaff(unwrapRows(staffRes.value.data));
      if (theatreRes.status === "fulfilled") setTheatreRequests(unwrapRows(theatreRes.value.data));
      if (escalationRes.status === "fulfilled") setEmergencyEscalations(unwrapRows(escalationRes.value.data));
      if (resusRes.status === "fulfilled") setResuscitations(unwrapRows(resusRes.value.data));
      if (dischargeRes.status === "fulfilled") setDischargeReadiness(unwrapRows(dischargeRes.value.data));
      if (ordersRes.status === "fulfilled") setMaternityOrders(unwrapRows(ordersRes.value.data));
      if (nbRes.status === "fulfilled") setNewborns(unwrapRows(nbRes.value.data));
      if (medRes.status === "fulfilled") setMaternityMedications(unwrapRows(medRes.value.data));
      if (tlRes.status === "fulfilled") setTimelineEvents(unwrapRows(tlRes.value.data?.timeline || tlRes.value.data));
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Pregnancy workspace could not be loaded."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedPregnancyId) {
      void loadPregnancyWorkspace(selectedPregnancyId);
    } else {
      setPregnancyDetail(null);
    }
  }, [selectedPregnancyId]);

  const loadWaitingList = async () => {
    setWaitingListLoading(true);
    try {
      const response = await api.get("/opd/queue/board", { params: { departmentId: "MATERNITY" } });
      const payload = response.data?.data || response.data || {};
      setWaitingListRows(Array.isArray(payload?.tokens) ? payload.tokens : Array.isArray(payload) ? payload : []);
    } catch (error: any) {
      setWaitingListRows([]);
      setToast(apiErrorMessage(error, "Maternity waiting list could not be loaded."));
    } finally {
      setWaitingListLoading(false);
    }
  };

  const filteredPregnancies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pregnancies;
    return pregnancies.filter((row) =>
      `${row?.motherName || ""} ${row?.motherPatientCode || ""} ${row?.pregnancyId || ""} ${row?.riskLevel || ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [pregnancies, search]);

  const kpis = dashboard?.kpis || {};
  const stats = [
    { label: "Active Pregnancies", value: kpis.activePregnancies || 0, color: "#16a34a" },
    { label: "High Risk", value: kpis.highRiskPregnancies || 0, color: "#dc2626" },
    { label: "Missed ANC", value: kpis.missedAncVisits || 0, color: "#d97706" },
    { label: "Active Labour", value: kpis.activeLaborCases || 0, color: "#2563eb" },
    { label: "Deliveries 30d", value: kpis.deliveries30d || 0, color: "#7c3aed" },
    { label: "NICU Transfers", value: kpis.nicuTransfers30d || 0, color: "#0891b2" },
  ];

  const toggleRisk = (factor: string) => {
    setFormData((current) => ({
      ...current,
      riskFactors: current.riskFactors.includes(factor)
        ? current.riskFactors.filter((entry) => entry !== factor)
        : [...current.riskFactors, factor],
    }));
  };

  const resetForm = () => {
    setFormData({
      motherPatientId: "",
      lmpDate: "",
      estimatedDueDate: "",
      gravidity: "1",
      parity: "0",
      riskLevel: "AUTO",
      riskOverrideReason: "",
      duplicateOverrideReason: "",
      notes: "",
      riskFactors: [],
    });
  };

  const openPolicyConfigModal = async () => {
    try {
      const res = await api.get("/maternity/config");
      const cfg = res.data || {};
      setFacilityConfig(cfg);
      setConfigForm({
        ancRecommendedWeeks: Array.isArray(cfg.ancRecommendedWeeks) ? cfg.ancRecommendedWeeks.join(",") : "12,20,26,30,34,36,38,40",
        pphBloodLossThresholdMl: String(cfg.pphBloodLossThresholdMl ?? 500),
        hypertensionThresholdSystolic: String(cfg.hypertensionThresholdSystolic ?? 140),
        hypertensionThresholdDiastolic: String(cfg.hypertensionThresholdDiastolic ?? 90),
        partographOverdueMinutes: String(cfg.partographOverdueMinutes ?? 60),
        fhrNormalMin: String(cfg.fhrNormalMin ?? 110),
        fhrNormalMax: String(cfg.fhrNormalMax ?? 160),
        normalDeliveryCode: cfg.billingTariffs?.NORMAL_DELIVERY?.serviceCode || "",
        cSectionCode: cfg.billingTariffs?.C_SECTION_DELIVERY?.serviceCode || "",
      });
      setModal("config");
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to load maternity configuration."));
    }
  };

  const openWorklistsModal = async () => {
    try {
      const res = await api.get("/maternity/worklists");
      setWorklists(res.data || {});
      setModal("worklists");
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to load maternity worklists."));
    }
  };

  const openReportsModal = async () => {
    try {
      const res = await api.get("/maternity/reports");
      setReportsData(res.data || {});
      setModal("reports");
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to load maternity reports."));
    }
  };

  const submitPolicyConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const billingTariffs: Record<string, any> = { ...(facilityConfig?.billingTariffs || {}) };
      if (configForm.normalDeliveryCode.trim()) {
        billingTariffs.NORMAL_DELIVERY = { serviceCode: configForm.normalDeliveryCode.trim(), serviceName: "Normal Vaginal Delivery" };
      }
      if (configForm.cSectionCode.trim()) {
        billingTariffs.C_SECTION_DELIVERY = { serviceCode: configForm.cSectionCode.trim(), serviceName: "Caesarean Section Delivery" };
      }
      await api.post("/maternity/config", {
        ancRecommendedWeeks: configForm.ancRecommendedWeeks.split(",").map((w) => Number(w.trim())).filter((n) => n > 0),
        pphBloodLossThresholdMl: Number(configForm.pphBloodLossThresholdMl),
        hypertensionThresholdSystolic: Number(configForm.hypertensionThresholdSystolic),
        hypertensionThresholdDiastolic: Number(configForm.hypertensionThresholdDiastolic),
        partographOverdueMinutes: Number(configForm.partographOverdueMinutes),
        fhrNormalMin: Number(configForm.fhrNormalMin),
        fhrNormalMax: Number(configForm.fhrNormalMax),
        billingTariffs,
      });
      setToast("Maternity institutional policy saved.");
      setModal("");
      await loadData();
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to update policy configuration."));
    } finally {
      setSaving(false);
    }
  };

  const handleEnroll = async (event: FormEvent) => {
    event.preventDefault();
    if (!formData.motherPatientId || !formData.lmpDate) {
      setToast("Select the mother and enter LMP before enrolling ANC.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/maternity/pregnancy", {
        ...formData,
        estimatedDueDate: formData.estimatedDueDate || undefined,
        gravidity: Number(formData.gravidity),
        parity: Number(formData.parity),
        riskLevel: formData.riskLevel,
        riskOverrideReason: formData.riskOverrideReason || undefined,
        duplicateOverrideReason: formData.duplicateOverrideReason || undefined,
        registrationType: "ANC",
      });
      setToast("Pregnancy enrolled and ANC journey schedule created.");
      setModal("");
      resetForm();
      await loadData();
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Pregnancy enrollment failed.");
    } finally {
      setSaving(false);
    }
  };

  const submitDatingAmendment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId || !datingForm.reason.trim()) return;
    setSaving(true);
    try {
      await api.post(`/maternity/pregnancy/${selectedPregnancyId}/dating`, datingForm);
      setToast("Pregnancy dating amended with audit trail.");
      setModal("");
      setDatingForm({ estimatedDueDate: "", datingSource: "ULTRASOUND", reason: "" });
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to amend dating."));
    } finally {
      setSaving(false);
    }
  };

  const submitOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post(`/maternity/pregnancy/${selectedPregnancyId}/order`, orderForm);
      setToast("Clinical order dispatched via Orders Engine.");
      setModal("");
      setOrderForm({ destinationModule: "LABORATORY", orderType: "LAB", testName: "", priority: "ROUTINE", clinicalIndication: "", notes: "" });
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to dispatch clinical order."));
    } finally {
      setSaving(false);
    }
  };

  const handleReviewOrder = async (orderId: string) => {
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post(`/maternity/order/${orderId}/review`, { resultStatus: "REVIEWED", clinicalAction: "Reviewed in Maternity workspace" });
      setToast("Order result acknowledged and logged.");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Order review failed."));
    } finally {
      setSaving(false);
    }
  };

  const handleAdmitNicu = async (newbornId: string) => {
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post(`/maternity/newborn/${newbornId}/admit-nicu`, { reason: "Neonatal stabilization & NICU monitoring" });
      setToast("Newborn admitted to NICU with Patient Movement logged.");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "NICU admission failed."));
    } finally {
      setSaving(false);
    }
  };

  const submitNewbornPostnatal = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId || !selectedNewborn) return;
    setSaving(true);
    try {
      const nbId = selectedNewborn.newbornPatientId || selectedNewborn.id;
      await api.post(`/maternity/newborn/${nbId}/postnatal`, {
        ...newbornPostnatalForm,
        weightKg: Number(newbornPostnatalForm.weightKg || selectedNewborn.birthWeightKg || 3),
        temperature: Number(newbornPostnatalForm.temperature || 36.8),
        heartRate: Number(newbornPostnatalForm.heartRate || 140),
        respiratoryRate: Number(newbornPostnatalForm.respiratoryRate || 45),
      });
      setToast("Newborn postnatal examination recorded.");
      setModal("");
      setSelectedNewborn(null);
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Newborn postnatal assessment failed."));
    } finally {
      setSaving(false);
    }
  };

  const handleAcknowledgeEscalation = async (escalationId: string) => {
    if (!selectedPregnancyId) return;
    try {
      await api.post(`/maternity/escalation/${escalationId}/acknowledge`, { notes: "Obstetric escalation acknowledged by clinician" });
      setToast("Emergency escalation acknowledged.");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to acknowledge escalation."));
    }
  };

  const handleResolveEscalation = async (escalationId: string) => {
    if (!selectedPregnancyId) return;
    try {
      await api.post(`/maternity/escalation/${escalationId}/resolve`, { actionTaken: "Intervention completed & patient stabilized" });
      setToast("Emergency escalation marked resolved.");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to resolve escalation."));
    }
  };

  const handleDischargeMother = async () => {
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      const res = await api.post(`/maternity/mother/${selectedPregnancyId}/discharge`, { dischargePlan: dischargeForm.dischargePlanNotes });
      const babiesRemaining = res.data?.babiesStillAdmittedCount || 0;
      setToast(babiesRemaining > 0 ? `Mother discharged independently (${babiesRemaining} newborn(s) remain admitted).` : "Mother discharged cleanly.");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Mother discharge failed."));
    } finally {
      setSaving(false);
    }
  };

  const handleDischargeNewborn = async (newbornId: string) => {
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post(`/maternity/newborn/${newbornId}/discharge`, { feedingPlan: "Exclusive breastfeeding" });
      setToast("Newborn discharged cleanly.");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Newborn discharge failed."));
    } finally {
      setSaving(false);
    }
  };

  const submitPostnatal = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post("/maternity/postnatal-record", {
        ...postnatalForm,
        pregnancyId: selectedPregnancyId,
        reviewDateTime: dateTimeValue(postnatalForm.reviewDate, postnatalForm.reviewTime),
      });
      setToast("Maternal postnatal review recorded.");
      setModal("");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to record postnatal review."));
    } finally {
      setSaving(false);
    }
  };

  const submitComplication = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post("/maternity/complication", {
        ...complicationForm,
        pregnancyId: selectedPregnancyId,
        occurredAt: dateTimeValue(complicationForm.occurredDate, complicationForm.occurredTime),
      });
      setToast("Clinical complication logged.");
      setModal("");
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to save complication."));
    } finally {
      setSaving(false);
    }
  };

  const submitMedication = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post(`/maternity/pregnancy/${selectedPregnancyId}/medication`, medForm);
      setToast("Maternity medication order/MAR saved.");
      setModal("");
      setMedForm({ medicationName: "", dose: "", route: "IV", priority: "URGENT", indication: "", administered: false });
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Medication submission failed."));
    } finally {
      setSaving(false);
    }
  };

  const submitAmendDelivery = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId || !selectedDeliveryForAction) return;
    setSaving(true);
    try {
      await api.post(`/maternity/delivery/${selectedDeliveryForAction.deliveryId}/amend`, {
        modeOfDelivery: amendDeliveryForm.modeOfDelivery,
        estimatedBloodLossMl: amendDeliveryForm.estimatedBloodLossMl ? Number(amendDeliveryForm.estimatedBloodLossMl) : undefined,
        notes: amendDeliveryForm.notes,
        reason: amendDeliveryForm.reason,
      });
      setToast("Delivery record amended with audit trail.");
      setModal("");
      setSelectedDeliveryForAction(null);
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Delivery amendment failed."));
    } finally {
      setSaving(false);
    }
  };

  const submitSequentialTwin = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId || !selectedDeliveryForAction) return;
    setSaving(true);
    try {
      await api.post(`/maternity/delivery/${selectedDeliveryForAction.deliveryId}/newborn`, {
        ...sequentialTwinForm,
        birthWeightKg: Number(sequentialTwinForm.birthWeightKg),
        apgar1: Number(sequentialTwinForm.apgar1),
        apgar5: Number(sequentialTwinForm.apgar5),
      });
      setToast("Additional multiple birth newborn registered cleanly.");
      setModal("");
      setSelectedDeliveryForAction(null);
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(apiErrorMessage(err, "Failed to register additional twin."));
    } finally {
      setSaving(false);
    }
  };

  // Submit sub-actions for detailed workspace
  const submitAnc = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post("/maternity/anc-visit", {
        ...ancForm,
        pregnancyId: selectedPregnancyId,
        gestationalAgeWeeks: Number(ancForm.gestationalAgeWeeks),
        weightKg: Number(ancForm.weightKg),
        bpSystolic: Number(ancForm.bpSystolic),
        bpDiastolic: Number(ancForm.bpDiastolic),
        fundalHeightCm: Number(ancForm.fundalHeightCm || 0),
        fetalHeartRate: Number(ancForm.fetalHeartRate),
        hemoglobin: Number(ancForm.hemoglobin || 0),
      });
      setToast("ANC visit saved.");
      setModal("");
      setAncForm(emptyAnc);
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(err?.response?.data?.message || "Failed to save ANC visit.");
    } finally {
      setSaving(false);
    }
  };

  const submitLabor = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      await api.post("/maternity/labor-record", {
        ...laborForm,
        pregnancyId: selectedPregnancyId,
        admissionTime: dateTimeValue(laborForm.admissionDate, laborForm.admissionTime),
        laborOnsetTime: dateTimeValue(laborForm.laborOnsetDate, laborForm.laborOnsetTime),
        membraneRuptureTime: laborForm.membraneRuptureDate ? dateTimeValue(laborForm.membraneRuptureDate, laborForm.membraneRuptureTime) : undefined,
        activeLaborStartTime: dateTimeValue(laborForm.activeLaborStartDate, laborForm.activeLaborStartTime),
      });
      setToast("Labor record initiated.");
      setModal("");
      setLaborForm(emptyLabor);
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(err?.response?.data?.message || "Failed to record labor.");
    } finally {
      setSaving(false);
    }
  };

  const submitObservation = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    const activeLaborId = observationForm.laborId || laborRecords[0]?.laborId;
    if (!activeLaborId) {
      setToast("Initiate a labor record before recording partograph observations.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/maternity/labor-observation", {
        ...observationForm,
        laborId: activeLaborId,
        pregnancyId: selectedPregnancyId,
        observedAt: dateTimeValue(observationForm.observedDate, observationForm.observedTime),
        dilationCm: Number(observationForm.dilationCm),
        fetalHeartRate: Number(observationForm.fetalHeartRate),
        contractionFrequency: Number(observationForm.contractionFrequency || 0),
        contractionDurationSeconds: Number(observationForm.contractionDurationSeconds || 0),
      });
      setToast("Partograph observation recorded.");
      setModal("");
      setObservationForm(emptyObservation);
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(err?.response?.data?.message || "Observation recording failed.");
    } finally {
      setSaving(false);
    }
  };

  const submitDelivery = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPregnancyId) return;
    setSaving(true);
    try {
      const payloadNewborns =
        multipleBirths.length > 0
          ? multipleBirths.map((nb, i) => ({
              ...nb,
              birthOrder: i + 1,
              birthWeightKg: Number(nb.birthWeightKg),
              apgar1: Number(nb.apgar1),
              apgar5: Number(nb.apgar5),
            }))
          : undefined;
      await api.post("/maternity/delivery", {
        ...deliveryForm,
        pregnancyId: selectedPregnancyId,
        laborId: laborRecords[0]?.laborId || undefined,
        deliveryDateTime: dateTimeValue(deliveryForm.deliveryDate, deliveryForm.deliveryTime),
        birthWeightKg: payloadNewborns ? payloadNewborns[0].birthWeightKg : Number(deliveryForm.birthWeightKg),
        apgar1: apgarTotal(deliveryForm, "apgar1"),
        apgar5: apgarTotal(deliveryForm, "apgar5"),
        newborns: payloadNewborns,
      });
      setToast(payloadNewborns && payloadNewborns.length > 1 ? `Multiple delivery (${payloadNewborns.length} newborns) saved.` : "Delivery record saved and newborn record initialized.");
      setModal("");
      setDeliveryForm(emptyDelivery);
      setMultipleBirths([]);
      await loadPregnancyWorkspace(selectedPregnancyId);
    } catch (err: any) {
      setToast(err?.response?.data?.message || "Delivery record failed.");
    } finally {
      setSaving(false);
    }
  };

  // If a pregnancy is selected, show the rich clinical workspace
  if (selectedPregnancyId && pregnancyDetail) {
    return (
      <div className="nursing-view maternity-view">
        <div className="pv-header">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="nursing-secondary-btn"
              onClick={() => setSelectedPregnancyId(null)}
            >
              <ArrowLeft size={16} /> Back to Register
            </button>
            <div>
              <h2 className="pv-title">{pregnancyDetail.motherName || "Pregnancy Detail"}</h2>
              <p className="pv-subtitle">
                EDD: {formatDate(pregnancyDetail.estimatedDueDate)} | Gravidity: {pregnancyDetail.gravidity} | Parity: {pregnancyDetail.parity} | Risk:{" "}
                <span className={`pv-badge ${riskTone(pregnancyDetail.riskLevel)}`}>{pregnancyDetail.riskLevel}</span>
              </p>
            </div>
          </div>
          <div className="nursing-header-actions">
            <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => loadPregnancyWorkspace(selectedPregnancyId)}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => { setDatingForm({ estimatedDueDate: String(pregnancyDetail.estimatedDueDate || "").slice(0, 10), datingSource: "ULTRASOUND", reason: "" }); setModal("dating"); }}>
              Amend Dating
            </button>
            <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("order")}>
              Order Investigation
            </button>
            <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("anc")}>
              <Plus size={15} /> Record ANC Visit
            </button>
            <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("labor")}>
              <Activity size={15} /> Labor Admission
            </button>
          </div>
        </div>

        {notice ? (
          <div className={`module-notice-toast is-${/failed|required|missed|alert|risk|not permitted|not licensed|restricted|unavailable|denied|unauthorized|403|401|error/i.test(notice) ? "warning" : "success"}`} role="status">
            <div><strong>Maternity</strong><span>{notice}</span></div>
            <button type="button" className="module-notice-close" onClick={() => setNotice("")}>×</button>
          </div>
        ) : null}

        {/* Tab switcher */}
        <div className="flex flex-wrap gap-2 border-b border-border mb-4 pb-2">
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "anc" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("anc")}
          >
            ANC Visits ({ancVisits.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "orders" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("orders")}
          >
            Orders & Results ({maternityOrders.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "labor" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("labor")}
          >
            Partograph & Labor ({laborObservations.length} obs)
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "delivery" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("delivery")}
          >
            Delivery ({deliveries.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "newborns" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("newborns")}
          >
            Newborns &amp; NICU ({newborns.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "postnatal" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("postnatal")}
          >
            Postnatal ({postnatalRecords.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "complications" ? "bg-orange-600 text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("complications")}
          >
            Complications ({complications.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "emergency" ? "bg-red-600 text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("emergency")}
          >
            Emergency &amp; Theatre ({theatreRequests.length + emergencyEscalations.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "discharge" ? "bg-green-700 text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("discharge")}
          >
            Discharge Gate ({dischargeReadiness.length})
          </button>
          <button
            type="button"
            style={{ borderRadius: "0px" }}
            className={`px-3 py-1.5 text-sm font-medium ${detailTab === "timeline" ? "bg-primary text-white" : "bg-muted"}`}
            onClick={() => setDetailTab("timeline")}
          >
            Timeline ({timelineEvents.length})
          </button>
        </div>

        {detailTab === "orders" && (
          <div className="pv-table-wrap">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Dispatched Clinical Orders &amp; Maternity Medications / MAR</h3>
              <div className="flex gap-2">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("medication")}>
                  <Plus size={14} /> Meds / MAR
                </button>
                <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("order")}>
                  <Plus size={14} /> New Investigation Order
                </button>
              </div>
            </div>
            <table className="pv-table">
              <thead>
                <tr><th>Order ID</th><th>Destination</th><th>Type / Test</th><th>Priority</th><th>Indication</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {maternityOrders.length === 0 ? (
                  <tr><td colSpan={7} className="pv-empty">No clinical orders dispatched yet.</td></tr>
                ) : maternityOrders.map((ord: any) => (
                  <tr key={ord.maternityOrderId || ord.clinicalOrderId}>
                    <td><strong>{ord.maternityOrderId}</strong></td>
                    <td>{ord.destinationModule}</td>
                    <td>{ord.testOrItemName || ord.orderType}</td>
                    <td><span className={`pv-badge ${ord.priority === "STAT" ? "is-danger" : ""}`}>{ord.priority}</span></td>
                    <td>{ord.clinicalIndication || "-"}</td>
                    <td><span className={`pv-badge ${ord.resultReviewed ? "is-success" : "is-warning"}`}>{ord.resultReviewed ? "REVIEWED" : ord.status}</span></td>
                    <td>
                      {!ord.resultReviewed && (
                        <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => handleReviewOrder(ord.maternityOrderId)}>
                          Acknowledge Result
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {maternityMedications.length > 0 && (
              <div className="mt-5">
                <h4 className="font-semibold text-sm mb-2">Maternity Prescriptions &amp; Intrapartum / Postpartum MAR ({maternityMedications.length})</h4>
                <table className="pv-table">
                  <thead><tr><th>Medication</th><th>Subject</th><th>Dose / Route</th><th>Indication</th><th>MAR Status</th><th>Time</th></tr></thead>
                  <tbody>
                    {maternityMedications.map((m: any, i: number) => (
                      <tr key={m.medicationRecordId || i}>
                        <td><strong>{m.medicationName}</strong></td>
                        <td>{m.subject || "MATERNAL"}</td>
                        <td>{[m.dose, m.route].filter(Boolean).join(" / ") || "-"}</td>
                        <td>{m.indication || "-"}</td>
                        <td><span className={`pv-badge ${m.administered ? "is-success" : "is-warning"}`} style={{ borderRadius: "0px" }}>{m.administered ? "ADMINISTERED" : "ORDERED"}</span></td>
                        <td>{formatDateTime(m.recordedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {detailTab === "newborns" && (
          <div className="pv-table-wrap">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Linked Newborn Registry & Independent Care</h3>
              <span className="pv-badge" style={{ borderRadius: "0px" }}>
                Mother Status: {pregnancyDetail.motherDischargeStatus || "ADMITTED"}
              </span>
            </div>
            <table className="pv-table">
              <thead>
                <tr><th>Baby Code</th><th>Birth Order</th><th>Name / Sex</th><th>Weight</th><th>Apgar 1/5</th><th>Status & Location</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {newborns.length === 0 ? (
                  <tr><td colSpan={7} className="pv-empty">No newborn records created for this pregnancy yet.</td></tr>
                ) : newborns.map((nb: any) => {
                  const nbId = nb.newbornPatientId || nb.id;
                  return (
                    <tr key={nbId}>
                      <td><strong>{nb.newbornPatientCode || nbId}</strong></td>
                      <td>#{nb.birthOrder || 1} ({nb.outcome || "LIVE_BIRTH"})</td>
                      <td>{nb.firstName} {nb.lastName} | {nb.newbornSex}</td>
                      <td>{nb.birthWeightKg} kg</td>
                      <td>{nb.apgar1} / {nb.apgar5}</td>
                      <td>
                        <span className={`pv-badge ${nb.clinicalStatus === "NICU_ADMITTED" ? "is-danger" : nb.clinicalStatus === "DISCHARGED" ? "is-success" : "is-warning"}`} style={{ borderRadius: "0px" }}>
                          {nb.clinicalStatus || "POSTNATAL_ADMITTED"}
                        </span>
                        {nb.nicuAdmissionId ? <div className="text-xs opacity-75">NICU: {nb.nicuAdmissionId}</div> : null}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {nb.clinicalStatus !== "DISCHARGED" && nb.clinicalStatus !== "DECEASED" && (
                            <>
                              <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => { setSelectedNewborn(nb); setNewbornPostnatalForm((f) => ({ ...f, weightKg: String(nb.birthWeightKg || "") })); setModal("newbornPostnatal"); }}>
                                Newborn Review
                              </button>
                              {nb.clinicalStatus !== "NICU_ADMITTED" && (
                                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px", borderColor: "#dc2626", color: "#dc2626" }} onClick={() => handleAdmitNicu(nbId)}>
                                  Admit NICU
                                </button>
                              )}
                              <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => handleDischargeNewborn(nbId)}>
                                Discharge Baby
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {detailTab === "timeline" && (
          <div className="pv-table-wrap">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Chronological Maternal & Newborn Clinical Timeline</h3>
            </div>
            <table className="pv-table">
              <thead><tr><th>Time</th><th>Event</th><th>Recorded By</th><th>Summary</th></tr></thead>
              <tbody>
                {timelineEvents.length === 0 ? (
                  <tr><td colSpan={4} className="pv-empty">No timeline events logged yet.</td></tr>
                ) : timelineEvents.map((ev: any, idx: number) => (
                  <tr key={ev.id || idx}>
                    <td>{formatDateTime(ev.recordedAt)}</td>
                    <td><span className="pv-badge" style={{ borderRadius: "0px" }}>{ev.eventType}</span></td>
                    <td>{ev.recordedBy || "-"}</td>
                    <td className="text-xs">
                      {ev.data?.reason || ev.data?.emergencyType || ev.data?.modeOfDelivery || ev.data?.testOrItemName || ev.data?.notes || JSON.stringify(ev.data).slice(0, 90)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {detailTab === "anc" && (
          <div className="pv-table-wrap">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Antenatal Care Encounters (8-Visit Schedule)</h3>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("anc")}>
                <Plus size={14} /> New Visit
              </button>
            </div>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>GA (Wks)</th>
                  <th>BP</th>
                  <th>Fundal (cm)</th>
                  <th>FHR (bpm)</th>
                  <th>Hb</th>
                  <th>Supplements</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {ancVisits.length === 0 ? (
                  <tr><td colSpan={8} className="pv-empty">No ANC visits recorded yet.</td></tr>
                ) : (
                  ancVisits.map((v, i) => (
                    <tr key={v.id || i}>
                      <td>{formatDate(v.visitDate)}</td>
                      <td>{v.gestationalAgeWeeks}</td>
                      <td>{v.bpSystolic}/{v.bpDiastolic}</td>
                      <td>{v.fundalHeightCm || "-"}</td>
                      <td>{v.fetalHeartRate || "-"}</td>
                      <td>{v.hemoglobin || "-"}</td>
                      <td>{v.supplements || "-"}</td>
                      <td>{v.notes || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {detailTab === "labor" && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Labor Tracking & Partograph Observations</h3>
              <div className="flex gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("labor")}>
                  Initiate Labor Record
                </button>
                <button type="button" className="nursing-action-btn" onClick={() => setModal("observation")}>
                  <Plus size={14} /> Record Partograph Observation
                </button>
              </div>
            </div>
            {/* Visual Partograph SVG Chart */}
            {laborObservations.length > 0 && (() => {
              const alertCrossed = laborObservations.some((o: any) => (o.alertFlags || []).includes("PARTOGRAPH_ALERT_LINE_CROSSED"));
              const actionCrossed = laborObservations.some((o: any) => (o.alertFlags || []).includes("PARTOGRAPH_ACTION_LINE_CROSSED"));
              const W = 600; const H = 220; const pad = { l: 48, r: 20, t: 20, b: 36 };
              const innerW = W - pad.l - pad.r; const innerH = H - pad.t - pad.b;
              const xScale = (hr: number) => pad.l + (hr / 24) * innerW;
              const yScale = (cm: number) => pad.t + (1 - cm / 10) * innerH;
              // Sort observations by time
              const sorted = [...laborObservations].sort((a: any, b: any) => new Date(a.observedAt || a.observedDate).getTime() - new Date(b.observedAt || b.observedDate).getTime());
              const baseTime = sorted[0] ? new Date(sorted[0].observedAt || sorted[0].observedDate).getTime() : Date.now();
              const obsWithHour = sorted.map((o: any) => ({ ...o, hourOffset: (new Date(o.observedAt || o.observedDate).getTime() - baseTime) / 3600000 }));
              const polyPoints = obsWithHour.map((o: any) => `${xScale(Math.min(o.hourOffset, 24))},${yScale(Math.min(Number(o.dilationCm) || 0, 10))}`).join(" ");
              return (
                <div className="mb-4 bg-white border border-border rounded-lg p-3 shadow-sm">
                  {(alertCrossed || actionCrossed) && (
                    <div className={`mb-2 px-3 py-2 rounded text-sm font-medium ${actionCrossed ? "bg-red-100 text-red-800" : "bg-orange-100 text-orange-800"}`}>
                      ⚠️ {actionCrossed ? "ACTION LINE CROSSED — Immediate obstetric review required" : "Alert line crossed — Increased monitoring required"}
                    </div>
                  )}
                  <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: 620 }}>
                    {/* Y gridlines and labels */}
                    {[0,2,4,6,8,10].map(cm => (
                      <g key={cm}>
                        <line x1={pad.l} y1={yScale(cm)} x2={W - pad.r} y2={yScale(cm)} stroke="#e5e7eb" strokeWidth="1" />
                        <text x={pad.l - 4} y={yScale(cm) + 4} textAnchor="end" fontSize="10" fill="#6b7280">{cm}</text>
                      </g>
                    ))}
                    {/* X gridlines and labels */}
                    {[0,4,8,12,16,20,24].map(hr => (
                      <g key={hr}>
                        <line x1={xScale(hr)} y1={pad.t} x2={xScale(hr)} y2={H - pad.b} stroke="#e5e7eb" strokeWidth="1" />
                        <text x={xScale(hr)} y={H - pad.b + 14} textAnchor="middle" fontSize="10" fill="#6b7280">{hr}h</text>
                      </g>
                    ))}
                    {/* Alert line: 4cm at h0 → 10cm at h6, dashed orange */}
                    <line x1={xScale(0)} y1={yScale(4)} x2={xScale(6)} y2={yScale(10)} stroke="#f97316" strokeWidth="1.5" strokeDasharray="6,3" />
                    <text x={xScale(6) + 4} y={yScale(10)} fontSize="9" fill="#f97316">Alert</text>
                    {/* Action line: 4cm at h4 → 10cm at h10, dashed red */}
                    <line x1={xScale(4)} y1={yScale(4)} x2={xScale(10)} y2={yScale(10)} stroke="#dc2626" strokeWidth="1.5" strokeDasharray="6,3" />
                    <text x={xScale(10) + 4} y={yScale(10)} fontSize="9" fill="#dc2626">Action</text>
                    {/* Actual cervical dilation polyline */}
                    {obsWithHour.length > 1 && <polyline points={polyPoints} fill="none" stroke="#2563eb" strokeWidth="2" />}
                    {/* Data points */}
                    {obsWithHour.map((o: any, i: number) => {
                      const cx = xScale(Math.min(o.hourOffset, 24));
                      const cy = yScale(Math.min(Number(o.dilationCm) || 0, 10));
                      const flags = o.alertFlags || [];
                      const fill = flags.includes("PARTOGRAPH_ACTION_LINE_CROSSED") ? "#dc2626" : flags.includes("PARTOGRAPH_ALERT_LINE_CROSSED") ? "#f97316" : "#2563eb";
                      return <circle key={i} cx={cx} cy={cy} r="5" fill={fill} stroke="#fff" strokeWidth="1.5" />;
                    })}
                    {/* Axes */}
                    <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} stroke="#374151" strokeWidth="1.5" />
                    <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} stroke="#374151" strokeWidth="1.5" />
                    <text x={pad.l - 30} y={(pad.t + H - pad.b) / 2} fontSize="10" fill="#374151" transform={`rotate(-90, ${pad.l - 30}, ${(pad.t + H - pad.b) / 2})`} textAnchor="middle">Dilation (cm)</text>
                    <text x={(pad.l + W - pad.r) / 2} y={H - 2} fontSize="10" fill="#374151" textAnchor="middle">Time (hours from first observation)</text>
                  </svg>
                </div>
              );
            })()}
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Cervical Dilation</th>
                  <th>Station</th>
                  <th>Contractions / 10m</th>
                  <th>Fetal Heart Rate</th>
                  <th>Maternal BP</th>
                  <th>Pulse</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {laborObservations.length === 0 ? (
                  <tr><td colSpan={8} className="pv-empty">No labor observations recorded.</td></tr>
                ) : (
                  laborObservations.map((obs, idx) => (
                    <tr key={obs.id || idx}>
                      <td>{formatDateTime(obs.observedAt)}</td>
                      <td><strong>{obs.dilationCm} cm</strong></td>
                      <td>{obs.fetalHeadStation || "-"}</td>
                      <td>{obs.contractionFrequency ? `${obs.contractionFrequency} in 10 min (${obs.contractionDurationSeconds}s)` : "-"}</td>
                      <td className={obs.fetalHeartRate < 110 || obs.fetalHeartRate > 160 ? "text-red-500 font-bold" : ""}>
                        {obs.fetalHeartRate} bpm
                      </td>
                      <td>{obs.bpSystolic}/{obs.bpDiastolic}</td>
                      <td>{obs.maternalPulse || "-"}</td>
                      <td>{obs.notes || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {detailTab === "delivery" && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Safe Delivery Summary & Newborn Linkage</h3>
              <div className="flex gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("resuscitation")}>
                  <Plus size={14} /> Resuscitation Record
                </button>
                <button type="button" className="nursing-action-btn" onClick={() => setModal("delivery")}>
                  <Plus size={14} /> Record Delivery
                </button>
              </div>
            </div>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Delivered At</th>
                  <th>Mode</th>
                  <th>Sex / Births</th>
                  <th>Weight</th>
                  <th>Apgar 1m / 5m</th>
                  <th>Blood Loss</th>
                  <th>NICU Transfer</th>
                  <th>Newborn Vaccines</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.length === 0 ? (
                  <tr><td colSpan={9} className="pv-empty">No deliveries recorded for this pregnancy.</td></tr>
                ) : (
                  deliveries.map((d, idx) => (
                    <tr key={d.deliveryId || d.id || idx}>
                      <td>{formatDateTime(d.deliveryDateTime)}</td>
                      <td><strong>{d.modeOfDelivery}</strong>{d.plannedModeOfDelivery && d.plannedModeOfDelivery !== d.modeOfDelivery ? <div className="text-xs opacity-70">Planned: {d.plannedModeOfDelivery}</div> : null}</td>
                      <td>{d.newbornSex}{d.multipleBirth ? ` (${d.birthCount} births)` : ""}</td>
                      <td>{d.birthWeightKg} kg</td>
                      <td>
                        <span className="font-bold">{d.apgar1}/10</span> at 1m, <span className="font-bold">{d.apgar5}/10</span> at 5m
                      </td>
                      <td>{d.estimatedBloodLossMl ? `${d.estimatedBloodLossMl} mL` : "-"}</td>
                      <td>{d.nicuTransfer ? <span className="text-red-500 font-bold">YES ({d.nicuTransferReason || "Admitted"})</span> : "NO"}</td>
                      <td>{[d.bcgGiven && "BCG", d.opv0Given && "OPV0", d.hepbGiven && "HepB"].filter(Boolean).join(", ") || "-"}</td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => { setSelectedDeliveryForAction(d); setAmendDeliveryForm({ modeOfDelivery: d.modeOfDelivery || "VAGINAL", estimatedBloodLossMl: String(d.estimatedBloodLossMl || ""), notes: d.notes || "", reason: "" }); setModal("amendDelivery"); }}>
                            Amend
                          </button>
                          <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => { setSelectedDeliveryForAction(d); setSequentialTwinForm({ newbornFirstName: "", newbornSex: "FEMALE", birthWeightKg: "", modeOfDelivery: d.modeOfDelivery || "VAGINAL", apgar1: "8", apgar5: "9", nicuTransfer: false, nicuTransferReason: "" }); setModal("sequentialTwin"); }}>
                            + Sequential Twin
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {resuscitations.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold text-sm mb-2 text-orange-700">Neonatal Resuscitation Records</h4>
                <table className="pv-table">
                  <thead><tr><th>Time</th><th>Initial HR</th><th>Apgar 1/5/10</th><th>Outcome</th><th>Team Leader</th></tr></thead>
                  <tbody>
                    {resuscitations.map((r: any, i: number) => (
                      <tr key={r.id || i}>
                        <td>{formatDateTime(r.createdAt)}</td>
                        <td>{r.initialHeartRate || "-"} bpm</td>
                        <td>{r.apgar1 ?? "-"} / {r.apgar5 ?? "-"} / {r.apgar10 ?? "-"}</td>
                        <td><span className={`pv-badge ${r.outcome === "SURVIVED" ? "is-success" : "is-danger"}`}>{r.outcome || "-"}</span></td>
                        <td>{r.teamLeader || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {detailTab === "postnatal" && (
          <div className="pv-table-wrap">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Maternal Postnatal Assessments &amp; Puerperal Monitoring</h3>
              <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("postnatal")}>
                <Plus size={14} /> Record Postnatal Check
              </button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Review Date</th><th>Uterine Status</th><th>Bleeding / Lochia</th><th>Breastfeeding</th><th>Follow-Up</th><th>Ready</th><th>Notes</th></tr></thead>
              <tbody>
                {postnatalRecords.length === 0 ? (
                  <tr><td colSpan={7} className="pv-empty">No maternal postnatal assessments recorded yet.</td></tr>
                ) : postnatalRecords.map((p: any, i: number) => (
                  <tr key={p.postnatalRecordId || i}>
                    <td>{formatDateTime(p.reviewDateTime)}</td>
                    <td>{p.uterineStatus || "-"}</td>
                    <td>{p.bleedingStatus || "-"}</td>
                    <td>{p.breastfeedingStatus || "-"}</td>
                    <td>{p.followUpDate ? formatDate(p.followUpDate) : "-"}</td>
                    <td><span className={`pv-badge ${p.dischargeReady ? "is-success" : "is-warning"}`} style={{ borderRadius: "0px" }}>{p.dischargeReady ? "READY" : "OBSERVING"}</span></td>
                    <td>{p.notes || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {detailTab === "complications" && (
          <div className="pv-table-wrap">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base text-orange-700">Maternal &amp; Neonatal Complications Log</h3>
              <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("complication")}>
                <Plus size={14} /> Log Complication
              </button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Occurred At</th><th>Subject</th><th>Type</th><th>Severity</th><th>Notes</th></tr></thead>
              <tbody>
                {complications.length === 0 ? (
                  <tr><td colSpan={5} className="pv-empty">No clinical complications logged.</td></tr>
                ) : complications.map((c: any, i: number) => (
                  <tr key={c.complicationId || i}>
                    <td>{formatDateTime(c.occurredAt)}</td>
                    <td>{c.subject || "MATERNAL"}</td>
                    <td><strong>{c.type}</strong></td>
                    <td><span className={`pv-badge ${["HIGH", "CRITICAL"].includes(c.severity) ? "is-danger" : "is-warning"}`} style={{ borderRadius: "0px" }}>{c.severity}</span></td>
                    <td>{c.notes || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {detailTab === "emergency" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-base text-red-700">Emergency Protocols & Theatre Requests</h3>
            </div>
            {/* Emergency Quick-Action Buttons */}
            <div className="grid gap-3 mb-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
              <button
                type="button"
                className="rounded-lg p-4 text-left bg-red-600 text-white font-medium shadow hover:bg-red-700 transition-colors"
                onClick={() => { setEscalationForm(f => ({ ...f, emergencyType: "POSTPARTUM_HEMORRHAGE" })); setModal("escalation"); }}
              >
                🩸 PPH Protocol<br /><small className="font-normal opacity-80">Postpartum haemorrhage response</small>
              </button>
              <button
                type="button"
                className="rounded-lg p-4 text-left bg-orange-500 text-white font-medium shadow hover:bg-orange-600 transition-colors"
                onClick={() => { setEscalationForm(f => ({ ...f, emergencyType: "ECLAMPSIA" })); setModal("escalation"); }}
              >
                ⚡ Eclampsia Protocol<br /><small className="font-normal opacity-80">Seizure / severe pre-eclampsia</small>
              </button>
              <button
                type="button"
                className="rounded-lg p-4 text-left bg-purple-700 text-white font-medium shadow hover:bg-purple-800 transition-colors"
                onClick={() => setModal("theatre")}
              >
                🏥 Request Theatre (C-Section)<br /><small className="font-normal opacity-80">Formal OT request</small>
              </button>
              <button
                type="button"
                className="rounded-lg p-4 text-left bg-red-900 text-white font-medium shadow hover:bg-red-950 transition-colors"
                onClick={() => { setEscalationForm(f => ({ ...f, emergencyType: "POSTPARTUM_HEMORRHAGE", escalationTargets: "BLOOD_BANK" })); setModal("escalation"); }}
              >
                🩺 STAT Crossmatch<br /><small className="font-normal opacity-80">Blood bank emergency request</small>
              </button>
              <button
                type="button"
                className="rounded-lg p-4 text-left bg-blue-700 text-white font-medium shadow hover:bg-blue-800 transition-colors"
                onClick={() => { setEscalationForm(f => ({ ...f, emergencyType: "NEONATAL_DISTRESS", escalationTargets: "NICU" })); setModal("escalation"); }}
              >
                👶 NICU Transfer<br /><small className="font-normal opacity-80">Activate NICU transfer pathway</small>
              </button>
            </div>

            {/* Theatre Requests table */}
            <div className="mb-5">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-semibold text-sm">Theatre Requests</h4>
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("theatre")}><Plus size={13} /> New Request</button>
              </div>
              <table className="pv-table">
                <thead><tr><th>Urgency</th><th>Indication</th><th>Anaesthesia</th><th>Surgeon</th><th>Status</th><th>Time</th></tr></thead>
                <tbody>
                  {theatreRequests.length === 0 ? (
                    <tr><td colSpan={6} className="pv-empty">No theatre requests for this pregnancy.</td></tr>
                  ) : theatreRequests.map((r: any, i: number) => (
                    <tr key={r.id || i}>
                      <td><span className={`pv-badge ${r.urgency === "STAT" ? "is-danger" : r.urgency === "URGENT" ? "is-warning" : ""}`}>{r.urgency}</span></td>
                      <td>{r.indication || "-"}</td>
                      <td>{r.anaesthesiaType || "-"}</td>
                      <td>{r.primarySurgeon || "-"}</td>
                      <td>{r.status || "PENDING"}</td>
                      <td>{formatDateTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Emergency Escalations table */}
            <div>
              <h4 className="font-semibold text-sm mb-2">Emergency Escalations Log & Blood Bank Dispatch</h4>
              <table className="pv-table">
                <thead><tr><th>Type</th><th>Severity</th><th>Blood Loss</th><th>Blood Request</th><th>Status</th><th>Time</th><th>Actions</th></tr></thead>
                <tbody>
                  {emergencyEscalations.length === 0 ? (
                    <tr><td colSpan={7} className="pv-empty">No emergency escalations recorded.</td></tr>
                  ) : emergencyEscalations.map((e: any, i: number) => (
                    <tr key={e.escalationId || e.id || i}>
                      <td><span className="pv-badge is-danger" style={{ borderRadius: "0px" }}>{e.emergencyType || e.reason}</span></td>
                      <td>{e.severity || "HIGH"}</td>
                      <td>{e.bloodLossEstimateMl || e.bloodLossMl ? `${e.bloodLossEstimateMl || e.bloodLossMl} mL` : "-"}</td>
                      <td>{e.bloodRequestId || "-"}</td>
                      <td><span className={`pv-badge ${e.status === "RESOLVED" ? "is-success" : e.status === "ACKNOWLEDGED" ? "is-warning" : "is-danger"}`} style={{ borderRadius: "0px" }}>{e.status || "OPEN"}</span></td>
                      <td>{formatDateTime(e.escalatedAt || e.createdAt)}</td>
                      <td>
                        <div className="flex gap-1">
                          {e.status === "OPEN" && e.escalationId && (
                            <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => handleAcknowledgeEscalation(e.escalationId)}>
                              Acknowledge
                            </button>
                          )}
                          {e.status !== "RESOLVED" && e.escalationId && (
                            <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => handleResolveEscalation(e.escalationId)}>
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {detailTab === "discharge" && (() => {
          const maternalKeys = ["afebrile24Hours","lochiaNormal","normotensive","woundOrPerineumHealing","ambulatingAndVoiding","painControlled","familyPlanningCounselled","dangerSignsExplained"] as const;
          const newbornKeys = ["feedingEffectively","jaundiceChecked","vitalsStable","cordCleanAndDry","voidingAndStoolingConfirmed","birthVaccinesGiven","weightLossAcceptable"] as const;
          const maternalLabels: Record<string, string> = { afebrile24Hours: "Afebrile for 24h", lochiaNormal: "Lochia normal", normotensive: "Normotensive", woundOrPerineumHealing: "Wound/perineum healing", ambulatingAndVoiding: "Ambulating & voiding", painControlled: "Pain controlled", familyPlanningCounselled: "FP counselled", dangerSignsExplained: "Danger signs explained" };
          const newbornLabels: Record<string, string> = { feedingEffectively: "Feeding effectively", jaundiceChecked: "Jaundice checked", vitalsStable: "Vitals stable", cordCleanAndDry: "Cord clean & dry", voidingAndStoolingConfirmed: "Voiding & stooling", birthVaccinesGiven: "Birth vaccines given", weightLossAcceptable: "Weight loss acceptable" };
          const maternalReady = maternalKeys.every(k => dischargeForm[k]);
          const newbornReady = newbornKeys.every(k => dischargeForm[k]);
          const overallStatus = maternalReady && newbornReady ? "BOTH_CLEARED" : maternalReady ? "MOTHER_ONLY_CLEARED" : newbornReady ? "BABY_ONLY_CLEARED" : "NOT_CLEARED";
          const submitDischarge = async () => {
            if (!selectedPregnancyId) return;
            setSaving(true);
            try {
              await api.post("/maternity/discharge-readiness", { ...dischargeForm, pregnancyId: selectedPregnancyId, overallStatus });
              setToast("Discharge readiness assessment saved.");
              await loadPregnancyWorkspace(selectedPregnancyId);
            } catch (err: any) { setToast(err?.response?.data?.message || "Failed to save discharge readiness."); }
            finally { setSaving(false); }
          };
          return (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-base">Discharge Readiness — Dual Gate Clearance</h3>
              </div>
              <div className={`mb-4 px-4 py-3 rounded-lg text-sm font-semibold ${overallStatus === "BOTH_CLEARED" ? "bg-green-100 text-green-800" : overallStatus === "NOT_CLEARED" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-800"}`}>
                {overallStatus === "BOTH_CLEARED" ? "✅ BOTH CLEARED — SAFE TO DISCHARGE" : overallStatus === "MOTHER_ONLY_CLEARED" ? "⚠️ MOTHER ONLY CLEARED — Newborn still pending" : overallStatus === "BABY_ONLY_CLEARED" ? "⚠️ BABY ONLY CLEARED — Mother still pending" : "❌ NOT YET CLEARED — Complete both checklists"}
              </div>
              <div className="grid gap-4 mb-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
                <div className="border border-border rounded-lg p-4">
                  <h4 className="font-semibold mb-3 text-blue-700">🧑‍⚕️ Maternal Discharge Gate</h4>
                  {maternalKeys.map(k => (
                    <label key={k} className="flex items-center gap-2 mb-2 cursor-pointer">
                      <input type="checkbox" checked={dischargeForm[k] as boolean} onChange={e => setDischargeForm(f => ({ ...f, [k]: e.target.checked }))} />
                      <span>{maternalLabels[k]}</span>
                    </label>
                  ))}
                </div>
                <div className="border border-border rounded-lg p-4">
                  <h4 className="font-semibold mb-3 text-purple-700">👶 Newborn Discharge Gate</h4>
                  {newbornKeys.map(k => (
                    <label key={k} className="flex items-center gap-2 mb-2 cursor-pointer">
                      <input type="checkbox" checked={dischargeForm[k] as boolean} onChange={e => setDischargeForm(f => ({ ...f, [k]: e.target.checked }))} />
                      <span>{newbornLabels[k]}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
                <label><span className="text-sm font-medium">Evaluating Clinician</span><input className="mt-1 w-full border border-border rounded px-2 py-1 text-sm" value={dischargeForm.evaluatingClinician} onChange={e => setDischargeForm(f => ({ ...f, evaluatingClinician: e.target.value }))} placeholder="Dr. / Midwife name" /></label>
                <label><span className="text-sm font-medium">Discharge Plan Notes</span><textarea className="mt-1 w-full border border-border rounded px-2 py-1 text-sm" rows={2} value={dischargeForm.dischargePlanNotes} onChange={e => setDischargeForm(f => ({ ...f, dischargePlanNotes: e.target.value }))} /></label>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving} onClick={submitDischarge}>
                  <Save size={14} /> {saving ? "Saving..." : "Save Discharge Assessment"}
                </button>
                <button
                  type="button"
                  className="nursing-secondary-btn"
                  style={{ borderRadius: "0px", borderColor: "#15803d", color: "#15803d" }}
                  disabled={saving || pregnancyDetail.motherDischargeStatus === "DISCHARGED"}
                  onClick={handleDischargeMother}
                >
                  {pregnancyDetail.motherDischargeStatus === "DISCHARGED" ? "Mother Discharged" : "Execute Maternal Discharge"}
                </button>
              </div>
              {dischargeReadiness.length > 0 && (
                <div className="mt-5">
                  <h4 className="font-semibold text-sm mb-2">Past Assessments</h4>
                  <table className="pv-table">
                    <thead><tr><th>Time</th><th>Clinician</th><th>Maternal</th><th>Newborn</th><th>Overall Status</th></tr></thead>
                    <tbody>
                      {dischargeReadiness.map((d: any, i: number) => (
                        <tr key={d.id || i}>
                          <td>{formatDateTime(d.createdAt)}</td>
                          <td>{d.evaluatingClinician || "-"}</td>
                          <td>{d.afebrile24Hours && d.normotensive && d.lochiaNormal ? <span className="text-green-600 font-bold">✓ Ready</span> : <span className="text-red-500">Pending</span>}</td>
                          <td>{d.feedingEffectively && d.vitalsStable && d.birthVaccinesGiven ? <span className="text-green-600 font-bold">✓ Ready</span> : <span className="text-red-500">Pending</span>}</td>
                          <td><span className={`pv-badge ${d.overallStatus === "BOTH_CLEARED" ? "is-success" : "is-warning"}`}>{d.overallStatus}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })()}

        {/* Modal overlays for sub-actions */}
        {modal === "anc" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" onSubmit={submitAnc}>
              <div className="module-modal-header">
                <h3>Record ANC Visit</h3>
                <FormRailDetails action="Record ANC Visit" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Visit Date</span><input type="date" required value={ancForm.visitDate} onChange={(e) => setAncForm({ ...ancForm, visitDate: e.target.value })} /></label>
                <label><span>GA (Weeks)</span><input type="number" required value={ancForm.gestationalAgeWeeks} onChange={(e) => setAncForm({ ...ancForm, gestationalAgeWeeks: e.target.value })} /></label>
                <label><span>Weight (kg)</span><input type="number" step="0.1" required value={ancForm.weightKg} onChange={(e) => setAncForm({ ...ancForm, weightKg: e.target.value })} /></label>
                <label><span>BP Systolic</span><input type="number" required value={ancForm.bpSystolic} onChange={(e) => setAncForm({ ...ancForm, bpSystolic: e.target.value })} /></label>
                <label><span>BP Diastolic</span><input type="number" required value={ancForm.bpDiastolic} onChange={(e) => setAncForm({ ...ancForm, bpDiastolic: e.target.value })} /></label>
                <label><span>Fundal Height (cm)</span><input type="number" value={ancForm.fundalHeightCm} onChange={(e) => setAncForm({ ...ancForm, fundalHeightCm: e.target.value })} /></label>
                <label><span>Fetal Heart Rate</span><input type="number" required value={ancForm.fetalHeartRate} onChange={(e) => setAncForm({ ...ancForm, fetalHeartRate: e.target.value })} /></label>
                <label><span>Hemoglobin (g/dL)</span><input type="number" step="0.1" value={ancForm.hemoglobin} onChange={(e) => setAncForm({ ...ancForm, hemoglobin: e.target.value })} /></label>
                <label className="wide"><span>Supplements</span><input value={ancForm.supplements} onChange={(e) => setAncForm({ ...ancForm, supplements: e.target.value })} /></label>
                <label className="wide"><span>Clinical Notes</span><textarea value={ancForm.notes} onChange={(e) => setAncForm({ ...ancForm, notes: e.target.value })} /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save ANC Visit"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "observation" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" onSubmit={submitObservation}>
              <div className="module-modal-header">
                <h3>Record Partograph Observation</h3>
                <FormRailDetails action="Record Partograph Observation" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Date</span><input type="date" required value={observationForm.observedDate} onChange={(e) => setObservationForm({ ...observationForm, observedDate: e.target.value })} /></label>
                <label><span>Time</span><input type="time" required value={observationForm.observedTime} onChange={(e) => setObservationForm({ ...observationForm, observedTime: e.target.value })} /></label>
                <label><span>Cervix Dilation (cm)</span><input type="number" step="0.5" min="0" max="10" required value={observationForm.dilationCm} onChange={(e) => setObservationForm({ ...observationForm, dilationCm: e.target.value })} /></label>
                <label><span>Fetal Heart Rate (bpm)</span><input type="number" required value={observationForm.fetalHeartRate} onChange={(e) => setObservationForm({ ...observationForm, fetalHeartRate: e.target.value })} /></label>
                <label><span>Contractions / 10 min</span><input type="number" value={observationForm.contractionFrequency} onChange={(e) => setObservationForm({ ...observationForm, contractionFrequency: e.target.value })} /></label>
                <label><span>Duration (seconds)</span><input type="number" value={observationForm.contractionDurationSeconds} onChange={(e) => setObservationForm({ ...observationForm, contractionDurationSeconds: e.target.value })} /></label>
                <label className="wide"><span>Notes</span><textarea value={observationForm.notes} onChange={(e) => setObservationForm({ ...observationForm, notes: e.target.value })} /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Observation"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "theatre" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" onSubmit={async (e) => {
              e.preventDefault();
              if (!selectedPregnancyId) return;
              setSaving(true);
              try {
                await api.post("/maternity/theatre-request", { ...theatreForm, pregnancyId: selectedPregnancyId, bloodUnits: Number(theatreForm.bloodUnits) });
                setToast("Theatre request submitted.");
                setModal("");
                await loadPregnancyWorkspace(selectedPregnancyId);
              } catch (err: any) { setToast(err?.response?.data?.message || "Failed to submit theatre request."); }
              finally { setSaving(false); }
            }}>
              <div className="module-modal-header">
                <h3>Request Theatre / C-Section</h3>
                <FormRailDetails action="Request Theatre / C-Section" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Urgency</span>
                  <select value={theatreForm.urgency} onChange={e => setTheatreForm(f => ({ ...f, urgency: e.target.value }))}>
                    <option value="STAT">STAT (Immediate)</option>
                    <option value="URGENT">Urgent (within 30 min)</option>
                    <option value="ELECTIVE">Elective</option>
                  </select>
                </label>
                <label><span>Anaesthesia Type</span>
                  <select value={theatreForm.anaesthesiaType} onChange={e => setTheatreForm(f => ({ ...f, anaesthesiaType: e.target.value }))}>
                    <option value="GENERAL">General</option>
                    <option value="SPINAL">Spinal</option>
                    <option value="EPIDURAL">Epidural</option>
                  </select>
                </label>
                <label><span>Blood Units Pre-ordered</span>
                  <input type="number" min="0" value={theatreForm.bloodUnits} onChange={e => setTheatreForm(f => ({ ...f, bloodUnits: e.target.value }))} />
                </label>
                <label><span>Primary Surgeon</span>
                  <input value={theatreForm.primarySurgeon} onChange={e => setTheatreForm(f => ({ ...f, primarySurgeon: e.target.value }))} placeholder="Surgeon name" />
                </label>
                <label className="wide"><span>Indication / CS Reason</span>
                  <textarea required value={theatreForm.indication} onChange={e => setTheatreForm(f => ({ ...f, indication: e.target.value }))} placeholder="CPD, fetal distress, malpresentation..." />
                </label>
                <label className="wide"><span>Notes</span>
                  <textarea value={theatreForm.notes} onChange={e => setTheatreForm(f => ({ ...f, notes: e.target.value }))} />
                </label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Submitting..." : "Submit Theatre Request"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "escalation" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" onSubmit={async (e) => {
              e.preventDefault();
              if (!selectedPregnancyId) return;
              setSaving(true);
              try {
                await api.post("/maternity/emergency-escalation", {
                  ...escalationForm,
                  pregnancyId: selectedPregnancyId,
                  bloodLossMl: Number(escalationForm.bloodLossMl) || undefined,
                  bpSystolic: Number(escalationForm.bpSystolic) || undefined,
                  bpDiastolic: Number(escalationForm.bpDiastolic) || undefined,
                });
                setToast("Emergency escalation triggered.");
                setModal("");
                await loadPregnancyWorkspace(selectedPregnancyId);
              } catch (err: any) { setToast(err?.response?.data?.message || "Emergency escalation failed."); }
              finally { setSaving(false); }
            }}>
              <div className="module-modal-header" style={{ background: "#fef2f2", borderBottom: "2px solid #dc2626" }}>
                <h3>{"⚠️ Emergency Escalation"}</h3>
                <FormRailDetails action="Emergency Escalation" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Emergency Type</span>
                  <select value={escalationForm.emergencyType} onChange={e => setEscalationForm(f => ({ ...f, emergencyType: e.target.value }))}>
                    <option value="POSTPARTUM_HEMORRHAGE">Postpartum Haemorrhage (PPH)</option>
                    <option value="ECLAMPSIA">Eclampsia / Pre-eclampsia</option>
                    <option value="NEONATAL_DISTRESS">Neonatal Distress / NICU</option>
                    <option value="CORD_PROLAPSE">Cord Prolapse</option>
                    <option value="PLACENTA_PREVIA">Placenta Praevia</option>
                    <option value="SEPSIS">Maternal Sepsis</option>
                  </select>
                </label>
                <label><span>Blood Loss (mL)</span>
                  <input type="number" value={escalationForm.bloodLossMl} onChange={e => setEscalationForm(f => ({ ...f, bloodLossMl: e.target.value }))} placeholder="e.g. 600" />
                </label>
                <label><span>BP Systolic</span>
                  <input type="number" value={escalationForm.bpSystolic} onChange={e => setEscalationForm(f => ({ ...f, bpSystolic: e.target.value }))} />
                </label>
                <label><span>BP Diastolic</span>
                  <input type="number" value={escalationForm.bpDiastolic} onChange={e => setEscalationForm(f => ({ ...f, bpDiastolic: e.target.value }))} />
                </label>
                <label className="wide"><span>Escalation Targets</span>
                  <input value={escalationForm.escalationTargets} onChange={e => setEscalationForm(f => ({ ...f, escalationTargets: e.target.value }))} placeholder="BLOOD_BANK, NICU, THEATRE, SENIOR_OB..." />
                </label>
                <label className="wide"><span>Clinical Notes</span>
                  <textarea value={escalationForm.notes} onChange={e => setEscalationForm(f => ({ ...f, notes: e.target.value }))} />
                </label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ background: "#dc2626" }} disabled={saving}>{saving ? "Triggering..." : "Trigger Escalation"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "resuscitation" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" onSubmit={async (e) => {
              e.preventDefault();
              if (!selectedPregnancyId) return;
              setSaving(true);
              try {
                await api.post("/maternity/resuscitation", {
                  ...resusForm,
                  pregnancyId: selectedPregnancyId,
                  initialHeartRate: Number(resusForm.initialHeartRate) || undefined,
                  durationMinutes: Number(resusForm.durationMinutes) || undefined,
                  apgar1: Number(resusForm.apgar1) || undefined,
                  apgar5: Number(resusForm.apgar5) || undefined,
                  apgar10: Number(resusForm.apgar10) || undefined,
                });
                setToast("Resuscitation record saved.");
                setModal("");
                await loadPregnancyWorkspace(selectedPregnancyId);
              } catch (err: any) { setToast(err?.response?.data?.message || "Resuscitation save failed."); }
              finally { setSaving(false); }
            }}>
              <div className="module-modal-header">
                <h3>Neonatal Resuscitation Record</h3>
                <FormRailDetails action="Neonatal Resuscitation Record" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Initial Heart Rate (bpm)</span>
                  <input type="number" value={resusForm.initialHeartRate} onChange={e => setResusForm(f => ({ ...f, initialHeartRate: e.target.value }))} />
                </label>
                <label><span>Initial Respiration</span>
                  <select value={resusForm.initialRespiration} onChange={e => setResusForm(f => ({ ...f, initialRespiration: e.target.value }))}>
                    <option value="ABSENT">Absent</option><option value="WEAK">Weak</option><option value="GASPING">Gasping</option><option value="NORMAL">Normal</option>
                  </select>
                </label>
                <label><span>Muscle Tone</span>
                  <select value={resusForm.initialMuscleTone} onChange={e => setResusForm(f => ({ ...f, initialMuscleTone: e.target.value }))}>
                    <option value="LIMP">Limp</option><option value="SOME_FLEXION">Some Flexion</option><option value="ACTIVE">Active</option>
                  </select>
                </label>
                <label><span>Duration (minutes)</span>
                  <input type="number" value={resusForm.durationMinutes} onChange={e => setResusForm(f => ({ ...f, durationMinutes: e.target.value }))} />
                </label>
                <label><span>Apgar at 1 min</span><input type="number" min="0" max="10" value={resusForm.apgar1} onChange={e => setResusForm(f => ({ ...f, apgar1: e.target.value }))} /></label>
                <label><span>Apgar at 5 min</span><input type="number" min="0" max="10" value={resusForm.apgar5} onChange={e => setResusForm(f => ({ ...f, apgar5: e.target.value }))} /></label>
                <label><span>Apgar at 10 min</span><input type="number" min="0" max="10" value={resusForm.apgar10} onChange={e => setResusForm(f => ({ ...f, apgar10: e.target.value }))} /></label>
                <label><span>Outcome</span>
                  <select value={resusForm.outcome} onChange={e => setResusForm(f => ({ ...f, outcome: e.target.value }))}>
                    <option value="SURVIVED">Survived</option><option value="SURVIVED_WITH_CONCERNS">Survived with concerns</option><option value="DECEASED">Deceased</option>
                  </select>
                </label>
                <label><span>Team Leader</span><input value={resusForm.teamLeader} onChange={e => setResusForm(f => ({ ...f, teamLeader: e.target.value }))} /></label>
                <label><span>Airway Provider</span><input value={resusForm.airwayProvider} onChange={e => setResusForm(f => ({ ...f, airwayProvider: e.target.value }))} /></label>
                <label className="wide"><span>Meconium Present</span>
                  <label className="flex items-center gap-2 mt-1">
                    <input type="checkbox" checked={resusForm.meconiumPresent} onChange={e => setResusForm(f => ({ ...f, meconiumPresent: e.target.checked }))} /> Yes, meconium-stained liquor
                  </label>
                </label>
                <label className="wide"><span>Notes</span>
                  <textarea value={resusForm.notes} onChange={e => setResusForm(f => ({ ...f, notes: e.target.value }))} />
                </label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Resuscitation Record"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "delivery" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitDelivery}>
              <div className="module-modal-header">
                <h3>Document Delivery &amp; Newborn(s)</h3>
                <FormRailDetails action="Document Delivery & Newborn" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Delivery Date</span><input type="date" required value={deliveryForm.deliveryDate} onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveryDate: e.target.value })} /></label>
                <label><span>Delivery Time</span><input type="time" required value={deliveryForm.deliveryTime} onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveryTime: e.target.value })} /></label>
                <label><span>Planned Mode</span><select value={deliveryForm.plannedModeOfDelivery} onChange={(e) => setDeliveryForm({ ...deliveryForm, plannedModeOfDelivery: e.target.value })}><option value="VAGINAL">Vaginal</option><option value="ELECTIVE_CS">Elective CS</option><option value="ASSISTED">Assisted</option></select></label>
                <label><span>Actual Mode of Delivery</span><select value={deliveryForm.modeOfDelivery} onChange={(e) => setDeliveryForm({ ...deliveryForm, modeOfDelivery: e.target.value })}><option>VAGINAL</option><option>VACUUM</option><option>FORCEPS</option><option>EMERGENCY_CS</option><option>ELECTIVE_CS</option></select></label>
                <label><span>Estimated Blood Loss (mL)</span><input type="number" value={deliveryForm.estimatedBloodLossMl} onChange={(e) => setDeliveryForm({ ...deliveryForm, estimatedBloodLossMl: e.target.value })} /></label>
                <div className="wide flex justify-between items-center py-2 border-t border-border mt-2">
                  <strong className="text-sm">{multipleBirths.length > 0 ? `Multiple Birth Newborns (${multipleBirths.length})` : "Single Newborn Details"}</strong>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="nursing-secondary-btn"
                      style={{ borderRadius: "0px" }}
                      onClick={() => {
                        if (multipleBirths.length === 0) {
                          setMultipleBirths([
                            { ...emptyNewbornSlot(), birthOrder: 1, newbornSex: deliveryForm.newbornSex, birthWeightKg: deliveryForm.birthWeightKg, nicuTransfer: deliveryForm.nicuTransfer, nicuTransferReason: deliveryForm.nicuTransferReason },
                            { ...emptyNewbornSlot(), birthOrder: 2 },
                          ]);
                        } else {
                          setMultipleBirths([...multipleBirths, { ...emptyNewbornSlot(), birthOrder: multipleBirths.length + 1 }]);
                        }
                      }}
                    >
                      + Add Twin / Multiple
                    </button>
                    {multipleBirths.length > 0 && (
                      <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setMultipleBirths([])}>
                        Single Baby Mode
                      </button>
                    )}
                  </div>
                </div>
                {multipleBirths.length === 0 ? (
                  <>
                    <label><span>Newborn Sex</span><select value={deliveryForm.newbornSex} onChange={(e) => setDeliveryForm({ ...deliveryForm, newbornSex: e.target.value })}><option>FEMALE</option><option>MALE</option><option>INDETERMINATE</option></select></label>
                    <label><span>Birth Weight (kg)</span><input type="number" step="0.01" required value={deliveryForm.birthWeightKg} onChange={(e) => setDeliveryForm({ ...deliveryForm, birthWeightKg: e.target.value })} /></label>
                    <div className="wide flex items-center gap-4 py-2">
                      <label className="flex items-center gap-2"><input type="checkbox" checked={deliveryForm.nicuTransfer} onChange={(e) => setDeliveryForm({ ...deliveryForm, nicuTransfer: e.target.checked })} /> Transfer to NICU</label>
                      <label className="flex items-center gap-2"><input type="checkbox" checked={deliveryForm.bcgGiven} onChange={(e) => setDeliveryForm({ ...deliveryForm, bcgGiven: e.target.checked })} /> BCG Given</label>
                      <label className="flex items-center gap-2"><input type="checkbox" checked={deliveryForm.opv0Given} onChange={(e) => setDeliveryForm({ ...deliveryForm, opv0Given: e.target.checked })} /> OPV0 Given</label>
                    </div>
                    {deliveryForm.nicuTransfer ? (
                      <label className="wide"><span>NICU Transfer Reason</span><input value={deliveryForm.nicuTransferReason} onChange={(e) => setDeliveryForm({ ...deliveryForm, nicuTransferReason: e.target.value })} placeholder="Respiratory distress, low birth weight..." /></label>
                    ) : null}
                  </>
                ) : (
                  <div className="wide flex flex-col gap-3">
                    {multipleBirths.map((nb, idx) => (
                      <div key={idx} className="p-3 border border-border bg-muted/30" style={{ borderRadius: "0px" }}>
                        <div className="text-xs font-bold mb-2">Newborn #{idx + 1}</div>
                        <div className="nursing-form-grid">
                          <label><span>Name</span><input placeholder={`Twin ${idx + 1}`} value={nb.newbornFirstName} onChange={(e) => setMultipleBirths((prev) => prev.map((row, i) => (i === idx ? { ...row, newbornFirstName: e.target.value } : row)))} /></label>
                          <label><span>Sex</span><select value={nb.newbornSex} onChange={(e) => setMultipleBirths((prev) => prev.map((row, i) => (i === idx ? { ...row, newbornSex: e.target.value } : row)))}><option>FEMALE</option><option>MALE</option><option>OTHER</option></select></label>
                          <label><span>Weight (kg)</span><input type="number" step="0.01" required value={nb.birthWeightKg} onChange={(e) => setMultipleBirths((prev) => prev.map((row, i) => (i === idx ? { ...row, birthWeightKg: e.target.value } : row)))} /></label>
                          <label><span>Outcome</span><select value={nb.outcome} onChange={(e) => setMultipleBirths((prev) => prev.map((row, i) => (i === idx ? { ...row, outcome: e.target.value } : row)))}><option value="LIVE_BIRTH">Live Birth</option><option value="STILLBIRTH">Stillbirth</option><option value="NEONATAL_DEATH">Neonatal Death</option></select></label>
                          <label><span>Apgar 1m</span><input type="number" min="0" max="10" value={nb.apgar1} onChange={(e) => setMultipleBirths((prev) => prev.map((row, i) => (i === idx ? { ...row, apgar1: e.target.value } : row)))} /></label>
                          <label><span>Apgar 5m</span><input type="number" min="0" max="10" value={nb.apgar5} onChange={(e) => setMultipleBirths((prev) => prev.map((row, i) => (i === idx ? { ...row, apgar5: e.target.value } : row)))} /></label>
                          <label className="flex items-center gap-2"><input type="checkbox" checked={nb.nicuTransfer} onChange={(e) => setMultipleBirths((prev) => prev.map((row, i) => (i === idx ? { ...row, nicuTransfer: e.target.checked } : row)))} /> Admit Twin #{idx + 1} to NICU</label>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Save Delivery Record"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "labor" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitLabor}>
              <div className="module-modal-header">
                <h3>Initiate Labour Admission</h3>
                <FormRailDetails action="Initiate Labour Admission" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Admission Source</span>
                  <select value={laborForm.admissionSource} onChange={(e) => setLaborForm({ ...laborForm, admissionSource: e.target.value })}>
                    <option value="ANC">ANC Clinic Follow-up</option>
                    <option value="DIRECT">Direct Maternity Presentation</option>
                    <option value="ED_TRANSFER">Emergency Dept Transfer</option>
                    <option value="EXTERNAL_REFERRAL">External Referral</option>
                    <option value="INPATIENT">Inpatient Antenatal Ward</option>
                  </select>
                </label>
                <label><span>Labour Phase</span>
                  <select value={laborForm.phase} onChange={(e) => setLaborForm({ ...laborForm, phase: e.target.value })}>
                    <option value="LATENT">Latent Phase</option>
                    <option value="ACTIVE">Active Phase (Partograph Ready)</option>
                  </select>
                </label>
                <label><span>Admission Date</span><input type="date" required value={laborForm.admissionDate} onChange={(e) => setLaborForm({ ...laborForm, admissionDate: e.target.value })} /></label>
                <label><span>Admission Time</span><input type="time" required value={laborForm.admissionTime} onChange={(e) => setLaborForm({ ...laborForm, admissionTime: e.target.value })} /></label>
                <label><span>Ward Location</span><input value={laborForm.wardLocation} onChange={(e) => setLaborForm({ ...laborForm, wardLocation: e.target.value })} /></label>
                <label><span>Bed Number</span><input value={laborForm.bedNumber} onChange={(e) => setLaborForm({ ...laborForm, bedNumber: e.target.value })} /></label>
                <label><span>Midwife Name</span><input value={laborForm.midwifeName} onChange={(e) => setLaborForm({ ...laborForm, midwifeName: e.target.value })} /></label>
                <label className="wide flex items-center gap-2 py-1">
                  <input type="checkbox" checked={laborForm.admitInpatient} onChange={(e) => setLaborForm({ ...laborForm, admitInpatient: e.target.checked })} />
                  <span>Create formal Inpatient Ward / Bed Admission (`InPatient` episode)</span>
                </label>
                <label className="wide"><span>Clinical Admission Notes</span><textarea value={laborForm.notes} onChange={(e) => setLaborForm({ ...laborForm, notes: e.target.value })} /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Admit to Labour Ward"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "postnatal" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitPostnatal}>
              <div className="module-modal-header">
                <h3>Record Maternal Postnatal Assessment</h3>
                <FormRailDetails action="Record Maternal Postnatal Assessment" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Review Date</span><input type="date" required value={postnatalForm.reviewDate} onChange={(e) => setPostnatalForm({ ...postnatalForm, reviewDate: e.target.value })} /></label>
                <label><span>Review Time</span><input type="time" required value={postnatalForm.reviewTime} onChange={(e) => setPostnatalForm({ ...postnatalForm, reviewTime: e.target.value })} /></label>
                <label><span>Uterine Involution / Status</span><input value={postnatalForm.uterineStatus} onChange={(e) => setPostnatalForm({ ...postnatalForm, uterineStatus: e.target.value })} placeholder="Firm / Well contracted" /></label>
                <label><span>Bleeding / Lochia</span><input value={postnatalForm.bleedingStatus} onChange={(e) => setPostnatalForm({ ...postnatalForm, bleedingStatus: e.target.value })} placeholder="Lochia rubra normal" /></label>
                <label><span>Breastfeeding Status</span><input value={postnatalForm.breastfeedingStatus} onChange={(e) => setPostnatalForm({ ...postnatalForm, breastfeedingStatus: e.target.value })} placeholder="Latching well" /></label>
                <label><span>Follow-Up Date</span><input type="date" value={postnatalForm.followUpDate} onChange={(e) => setPostnatalForm({ ...postnatalForm, followUpDate: e.target.value })} /></label>
                <label className="wide flex items-center gap-2"><input type="checkbox" checked={postnatalForm.dischargeReady} onChange={(e) => setPostnatalForm({ ...postnatalForm, dischargeReady: e.target.checked })} /> Cleared medically for maternal discharge</label>
                <label className="wide"><span>Notes</span><textarea value={postnatalForm.notes} onChange={(e) => setPostnatalForm({ ...postnatalForm, notes: e.target.value })} /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Save Postnatal Check"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "complication" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitComplication}>
              <div className="module-modal-header">
                <h3>Log Maternal or Neonatal Complication</h3>
                <FormRailDetails action="Log Maternal or Neonatal Complication" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Subject</span><select value={complicationForm.subject} onChange={(e) => setComplicationForm({ ...complicationForm, subject: e.target.value })}><option value="MATERNAL">Maternal</option><option value="NEONATAL">Neonatal</option></select></label>
                <label><span>Severity</span><select value={complicationForm.severity} onChange={(e) => setComplicationForm({ ...complicationForm, severity: e.target.value })}><option value="MILD">Mild</option><option value="MODERATE">Moderate</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option></select></label>
                <label className="wide"><span>Complication Type</span><input required value={complicationForm.type} onChange={(e) => setComplicationForm({ ...complicationForm, type: e.target.value })} placeholder="e.g. PPH, SEPSIS, RETAINED_PLACENTA, BIRTH_ASPHYXIA" /></label>
                <label><span>Occurred Date</span><input type="date" value={complicationForm.occurredDate} onChange={(e) => setComplicationForm({ ...complicationForm, occurredDate: e.target.value })} /></label>
                <label><span>Occurred Time</span><input type="time" value={complicationForm.occurredTime} onChange={(e) => setComplicationForm({ ...complicationForm, occurredTime: e.target.value })} /></label>
                <label className="wide"><span>Clinical Notes &amp; Actions</span><textarea value={complicationForm.notes} onChange={(e) => setComplicationForm({ ...complicationForm, notes: e.target.value })} /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Log Complication"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "medication" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitMedication}>
              <div className="module-modal-header">
                <h3>Maternity Medication Order &amp; MAR</h3>
                <FormRailDetails action="Maternity Medication Order & MAR" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Medication Name</span><input required value={medForm.medicationName} onChange={(e) => setMedForm({ ...medForm, medicationName: e.target.value })} placeholder="e.g. Oxytocin 10 IU / MgSO4 / Vitamin K" /></label>
                <label><span>Dose</span><input value={medForm.dose} onChange={(e) => setMedForm({ ...medForm, dose: e.target.value })} placeholder="e.g. 10 IU" /></label>
                <label><span>Route</span><select value={medForm.route} onChange={(e) => setMedForm({ ...medForm, route: e.target.value })}><option>IV</option><option>IM</option><option>ORAL</option><option>TOPICAL</option></select></label>
                <label><span>Priority</span><select value={medForm.priority} onChange={(e) => setMedForm({ ...medForm, priority: e.target.value })}><option>STAT</option><option>URGENT</option><option>ROUTINE</option></select></label>
                <label className="wide"><span>Clinical Indication</span><input value={medForm.indication} onChange={(e) => setMedForm({ ...medForm, indication: e.target.value })} placeholder="Active management 3rd stage / PPH prophylaxis" /></label>
                <label className="wide flex items-center gap-2"><input type="checkbox" checked={medForm.administered} onChange={(e) => setMedForm({ ...medForm, administered: e.target.checked })} /> Mark as already administered (MAR recorded)</label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Submit Medication"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "amendDelivery" && !selectedDeliveryForAction && (
          <div className="module-modal-backdrop">
            <div className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }}>
              <div className="module-modal-header">
                <h3>Authorized Delivery Amendment</h3>
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div style={{ padding: "16px", fontSize: "13px" }}>
                No delivery record is selected. Choose a delivery from the Deliveries tab and click Amend to update it.
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Close</button>
              </div>
            </div>
          </div>
        )}

        {modal === "amendDelivery" && selectedDeliveryForAction && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitAmendDelivery}>
              <div className="module-modal-header">
                <h3>Authorized Delivery Amendment ({selectedDeliveryForAction.deliveryId})</h3>
                <FormRailDetails action="Authorized Delivery Amendment" />
                <button type="button" className="module-modal-close" onClick={() => { setModal(""); setSelectedDeliveryForAction(null); }}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Mode of Delivery</span><select value={amendDeliveryForm.modeOfDelivery} onChange={(e) => setAmendDeliveryForm({ ...amendDeliveryForm, modeOfDelivery: e.target.value })}><option value="VAGINAL">Vaginal</option><option value="ASSISTED">Assisted</option><option value="C_SECTION">C-Section</option></select></label>
                <label><span>Estimated Blood Loss (mL)</span><input type="number" value={amendDeliveryForm.estimatedBloodLossMl} onChange={(e) => setAmendDeliveryForm({ ...amendDeliveryForm, estimatedBloodLossMl: e.target.value })} /></label>
                <label className="wide"><span>Audit Amendment Reason (Required)</span><textarea required value={amendDeliveryForm.reason} onChange={(e) => setAmendDeliveryForm({ ...amendDeliveryForm, reason: e.target.value })} placeholder="Clinical correction / operative measurement update..." /></label>
                <label className="wide"><span>Updated Notes</span><textarea value={amendDeliveryForm.notes} onChange={(e) => setAmendDeliveryForm({ ...amendDeliveryForm, notes: e.target.value })} /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => { setModal(""); setSelectedDeliveryForAction(null); }}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Save Amendment"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "sequentialTwin" && !selectedDeliveryForAction && (
          <div className="module-modal-backdrop">
            <div className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }}>
              <div className="module-modal-header">
                <h3>Add Sequential Twin / Multiple Newborn</h3>
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div style={{ padding: "16px", fontSize: "13px" }}>
                No delivery record is selected. Choose a delivery from the Deliveries tab first to register a sequential twin.
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Close</button>
              </div>
            </div>
          </div>
        )}

        {modal === "sequentialTwin" && selectedDeliveryForAction && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitSequentialTwin}>
              <div className="module-modal-header">
                <h3>Add Sequential Twin / Multiple Newborn</h3>
                <FormRailDetails action="Add Sequential Twin / Multiple Newborn" />
                <button type="button" className="module-modal-close" onClick={() => { setModal(""); setSelectedDeliveryForAction(null); }}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Baby Name</span><input value={sequentialTwinForm.newbornFirstName} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, newbornFirstName: e.target.value })} placeholder="Twin 2" /></label>
                <label><span>Sex</span><select value={sequentialTwinForm.newbornSex} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, newbornSex: e.target.value })}><option>FEMALE</option><option>MALE</option><option>OTHER</option></select></label>
                <label><span>Birth Weight (kg)</span><input type="number" step="0.01" required value={sequentialTwinForm.birthWeightKg} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, birthWeightKg: e.target.value })} /></label>
                <label><span>Delivery Mode for This Twin</span><select value={sequentialTwinForm.modeOfDelivery} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, modeOfDelivery: e.target.value })}><option value="VAGINAL">Vaginal</option><option value="ASSISTED">Assisted</option><option value="C_SECTION">Emergency C-Section</option></select></label>
                <label><span>Apgar 1m</span><input type="number" min="0" max="10" value={sequentialTwinForm.apgar1} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, apgar1: e.target.value })} /></label>
                <label><span>Apgar 5m</span><input type="number" min="0" max="10" value={sequentialTwinForm.apgar5} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, apgar5: e.target.value })} /></label>
                <label className="wide flex items-center gap-2"><input type="checkbox" checked={sequentialTwinForm.nicuTransfer} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, nicuTransfer: e.target.checked })} /> Transfer Newborn to NICU</label>
                {sequentialTwinForm.nicuTransfer && <label className="wide"><span>NICU Reason</span><input value={sequentialTwinForm.nicuTransferReason} onChange={(e) => setSequentialTwinForm({ ...sequentialTwinForm, nicuTransferReason: e.target.value })} /></label>}
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => { setModal(""); setSelectedDeliveryForAction(null); }}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Register Newborn"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "dating" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitDatingAmendment}>
              <div className="module-modal-header">
                <h3>Amend Pregnancy Dating (Audited)</h3>
                <FormRailDetails action="Amend Pregnancy Dating" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>New Estimated Due Date</span><input type="date" required value={datingForm.estimatedDueDate} onChange={(e) => setDatingForm({ ...datingForm, estimatedDueDate: e.target.value })} /></label>
                <label><span>Dating Source</span>
                  <select value={datingForm.datingSource} onChange={(e) => setDatingForm({ ...datingForm, datingSource: e.target.value })}>
                    <option value="ULTRASOUND">Obstetric Ultrasound</option>
                    <option value="LMP">Corrected LMP</option>
                    <option value="CLINICAL">Clinical Assessment</option>
                  </select>
                </label>
                <label className="wide"><span>Audit Justification (Required)</span><textarea required value={datingForm.reason} onChange={(e) => setDatingForm({ ...datingForm, reason: e.target.value })} placeholder="First-trimester CRL scan measurement..." /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Commit Dating Amendment"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "order" && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitOrder}>
              <div className="module-modal-header">
                <h3>Dispatch Maternity Clinical Order</h3>
                <FormRailDetails action="Dispatch Maternity Clinical Order" />
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Destination Engine</span>
                  <select value={orderForm.destinationModule} onChange={(e) => setOrderForm({ ...orderForm, destinationModule: e.target.value })}>
                    <option value="LABORATORY">Laboratory (ANC Panel / Group &amp; Crossmatch)</option>
                    <option value="RADIOLOGY">Radiology (Obstetric Ultrasound)</option>
                    <option value="PHARMACY">Pharmacy (Oxytocin / Supplements / MgSO4)</option>
                    <option value="BLOOD_BANK">Blood Bank</option>
                  </select>
                </label>
                <label><span>Priority</span>
                  <select value={orderForm.priority} onChange={(e) => setOrderForm({ ...orderForm, priority: e.target.value })}>
                    <option value="ROUTINE">Routine</option>
                    <option value="URGENT">Urgent</option>
                    <option value="STAT">STAT</option>
                  </select>
                </label>
                <label className="wide"><span>Order / Test / Medication</span><input required value={orderForm.testName} onChange={(e) => setOrderForm({ ...orderForm, testName: e.target.value })} placeholder="e.g. Obstetric Dating Ultrasound / Hb & Blood Group" /></label>
                <label className="wide"><span>Clinical Indication</span><input required value={orderForm.clinicalIndication} onChange={(e) => setOrderForm({ ...orderForm, clinicalIndication: e.target.value })} placeholder="Routine ANC screen / pre-eclampsia workup..." /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Sending..." : "Dispatch Order"}</button>
              </div>
            </form>
          </div>
        )}

        {modal === "newbornPostnatal" && !selectedNewborn && (
          <div className="module-modal-backdrop">
            <div className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }}>
              <div className="module-modal-header">
                <h3>Newborn Postnatal Check</h3>
                <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
              </div>
              <div style={{ padding: "16px", fontSize: "13px" }}>
                No newborn record is selected. Select a newborn from the Newborns list before logging a postnatal review.
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Close</button>
              </div>
            </div>
          </div>
        )}

        {modal === "newbornPostnatal" && selectedNewborn && (
          <div className="module-modal-backdrop">
            <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitNewbornPostnatal}>
              <div className="module-modal-header">
                <h3>Newborn Postnatal Check — {selectedNewborn.newbornPatientCode}</h3>
                <FormRailDetails action="Newborn Postnatal Check" />
                <button type="button" className="module-modal-close" onClick={() => { setModal(""); setSelectedNewborn(null); }}>×</button>
              </div>
              <div className="nursing-form-grid">
                <label><span>Weight (kg)</span><input type="number" step="0.01" required value={newbornPostnatalForm.weightKg} onChange={(e) => setNewbornPostnatalForm({ ...newbornPostnatalForm, weightKg: e.target.value })} /></label>
                <label><span>Temp (°C)</span><input type="number" step="0.1" value={newbornPostnatalForm.temperature} onChange={(e) => setNewbornPostnatalForm({ ...newbornPostnatalForm, temperature: e.target.value })} /></label>
                <label><span>Heart Rate (bpm)</span><input type="number" value={newbornPostnatalForm.heartRate} onChange={(e) => setNewbornPostnatalForm({ ...newbornPostnatalForm, heartRate: e.target.value })} /></label>
                <label><span>Resp Rate (/min)</span><input type="number" value={newbornPostnatalForm.respiratoryRate} onChange={(e) => setNewbornPostnatalForm({ ...newbornPostnatalForm, respiratoryRate: e.target.value })} /></label>
                <label><span>Feeding Status</span><input value={newbornPostnatalForm.feedingStatus} onChange={(e) => setNewbornPostnatalForm({ ...newbornPostnatalForm, feedingStatus: e.target.value })} /></label>
                <label><span>Jaundice</span><input value={newbornPostnatalForm.jaundiceStatus} onChange={(e) => setNewbornPostnatalForm({ ...newbornPostnatalForm, jaundiceStatus: e.target.value })} /></label>
                <label className="wide"><span>Notes</span><textarea value={newbornPostnatalForm.notes} onChange={(e) => setNewbornPostnatalForm({ ...newbornPostnatalForm, notes: e.target.value })} /></label>
              </div>
              <div className="module-modal-footer">
                <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => { setModal(""); setSelectedNewborn(null); }}>Cancel</button>
                <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Save Newborn Review"}</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Normal List View
  return (
    <div className="nursing-view maternity-view">
      <div className="pv-header">
        <div>
          <h2 className="pv-title">Maternity and ANC</h2>
          <p className="pv-subtitle">ANC journey tracking, partograph monitoring, safe delivery records, newborn linkage, and high-risk alerts.</p>
        </div>
        <div className="nursing-header-actions">
          <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={openWorklistsModal}>
            Worklists
          </button>
          <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={openReportsModal}>
            Reports
          </button>
          <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={openPolicyConfigModal}>
            Policy Config
          </button>
          <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={loadData}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="nursing-action-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("enroll")}>
            <Plus size={15} /> Enroll Pregnancy
          </button>
        </div>
      </div>

      {notice ? (
        <div className={`module-notice-toast is-${/failed|required|missed|alert|risk|not permitted|not licensed|restricted|unavailable|denied|unauthorized|403|401|error/i.test(notice) ? "warning" : "success"}`} role="status" aria-live="polite">
          <div><strong>Maternity</strong><span>{notice}</span></div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")} aria-label="Dismiss notification">×</button>
        </div>
      ) : null}

      {waitingListOpen ? (
        <div className="module-modal-backdrop">
          <section className="module-modal maternity-modal tone-info" role="dialog" aria-modal="true" aria-labelledby="maternity-waiting-list-title">
            <div className="module-modal-header">
              <div>
                <h3 id="maternity-waiting-list-title"><ClipboardCheck size={18} /> Maternity Waiting List</h3>
                <p>Patients currently queued to the MATERNITY service point.</p>
              </div>
              <button type="button" className="module-modal-close" onClick={() => setWaitingListOpen(false)}><X size={18} /></button>
            </div>
            <div className="pv-table-wrap">
              <table className="pv-table">
                <thead><tr><th>Token</th><th>Patient</th><th>Priority</th><th>Queued</th><th>Status</th></tr></thead>
                <tbody>
                  {waitingListLoading ? <tr><td colSpan={5} className="pv-empty">Loading waiting list...</td></tr> : waitingListRows.length === 0 ? <tr><td colSpan={5} className="pv-empty">No patients are waiting for Maternity.</td></tr> : waitingListRows.map((row, index) => <tr key={row.tokenId || row.id || `${row.patientId}-${index}`}><td>{row.tokenNumber || "-"}</td><td>{row.patientName || row.name || row.patientCode || row.patientId || "Unnamed patient"}</td><td>{row.priority || "GENERAL"}</td><td>{row.issuedAt ? formatDate(row.issuedAt) : "-"}</td><td>{row.status || "WAITING"}</td></tr>)}
                </tbody>
              </table>
            </div>
            <div className="module-modal-footer"><button type="button" className="nursing-secondary-btn" onClick={() => setWaitingListOpen(false)}>Close</button><button type="button" className="nursing-action-btn" onClick={loadWaitingList} disabled={waitingListLoading}><RefreshCw size={15} /> Refresh</button></div>
          </section>
        </div>
      ) : null}

      <div className="pv-stats nursing-stats-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="pv-stat-card" style={{ borderLeftColor: stat.color }}>
            <p className="pv-stat-label">{stat.label}</p>
            <p className="pv-stat-value">{loading ? "..." : stat.value}</p>
          </div>
        ))}
      </div>

      <section className="nursing-care-panel">
        <div className="nursing-care-header maternity-table-header">
          <div>
            <span>Pregnancy Register</span>
            <strong>ANC records, EDD, visit progress, risk level, and labour status</strong>
          </div>
          <span className="pv-badge">8 Visit ANC Schedule</span>
        </div>
        <div className="pv-search-bar maternity-filter-bar">
          <div className="pv-search-wrap">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              className="pv-search"
              placeholder="Search mother, MRN, pregnancy ID..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <select className="nursing-filter-select" value={riskFilter} onChange={(event) => setRiskFilter(event.target.value)}>
            <option value="ALL">All risk levels</option>
            <option value="LOW_RISK">Low risk</option>
            <option value="MODERATE_RISK">Moderate risk</option>
            <option value="HIGH_RISK">High risk</option>
          </select>
          <select className="nursing-filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ACTIVE">Active</option>
            <option value="DELIVERED">Delivered</option>
            <option value="ALL">All statuses</option>
          </select>
        </div>

        <div className="pv-table-wrap">
          <table className="pv-table">
            <thead>
              <tr>
                <th>Mother</th>
                <th>MRN</th>
                <th>EDD</th>
                <th>ANC</th>
                <th>Risk</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="pv-empty">Loading maternity register...</td></tr>
              ) : filteredPregnancies.length === 0 ? (
                <tr><td colSpan={7} className="pv-empty">No maternity records found.</td></tr>
              ) : (
                filteredPregnancies.map((row) => {
                  const schedule = row?.ancSchedule || [];
                  const attended = schedule.filter((visit: any) => visit.status === "ATTENDED").length;
                  const missed = schedule.filter((visit: any) => visit.status === "MISSED").length;
                  return (
                    <tr key={row.pregnancyId} onClick={() => setSelectedPregnancyId(row.pregnancyId)} className="cursor-pointer hover:bg-muted/50">
                      <td className="pv-name">{row.motherName || "Mother not recorded"}</td>
                      <td>{row.motherPatientCode || row.motherPatientId || "-"}</td>
                      <td>{formatDate(row.estimatedDueDate)}</td>
                      <td>
                        <span className={`pv-badge ${missed ? "is-warning" : ""}`}>
                          {attended}/8 visits{missed ? ` | ${missed} missed` : ""}
                        </span>
                      </td>
                      <td><span className={`pv-badge ${riskTone(row.riskLevel)}`}>{String(row.riskLevel || "LOW_RISK").replace(/_/g, " ")}</span></td>
                      <td><span className="pv-badge">{row.status || "ACTIVE"}</span></td>
                      <td>
                        <button type="button" className="nursing-secondary-btn" onClick={(event) => { event.stopPropagation(); setSelectedPregnancyId(row.pregnancyId); }}>
                          <ClipboardCheck size={14} /> Open
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="maternity-alert-grid">
        <section className="nursing-clinical-card">
          <h3 className="form-title"><ShieldAlert size={18} /> High-risk pregnancies</h3>
          {(dashboard?.highRiskCases || []).slice(0, 5).length === 0 ? (
            <p className="pv-empty">No high-risk pregnancy alerts.</p>
          ) : (
            <div className="maternity-mini-list">
              {(dashboard?.highRiskCases || []).slice(0, 5).map((row: any) => (
                <button key={row.pregnancyId} type="button" onClick={() => setSelectedPregnancyId(row.pregnancyId)}>
                  <strong>{row.motherName}</strong>
                  <span>{(row.riskFactors || []).join(", ") || "Doctor review required"}</span>
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="nursing-clinical-card">
          <h3 className="form-title"><Baby size={18} /> Recent deliveries</h3>
          {(dashboard?.recentDeliveries || []).slice(0, 5).length === 0 ? (
            <p className="pv-empty">No recent deliveries recorded.</p>
          ) : (
            <div className="maternity-mini-list">
              {(dashboard?.recentDeliveries || []).slice(0, 5).map((row: any) => (
                <button key={row.deliveryId} type="button" onClick={() => setSelectedPregnancyId(row.pregnancyId)}>
                  <strong>{row.modeOfDelivery}</strong>
                  <span>{formatDate(row.deliveryDateTime)}{row.nicuTransfer ? " | NICU transfer" : ""}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {modal === "enroll" ? (
        <div className="module-modal-backdrop">
          <form className="module-modal maternity-modal maternity-workflow-form tone-success" onSubmit={handleEnroll}>
            <div className="module-modal-header">
              <div>
                <h3><HeartPulse size={18} /> Enroll ANC Pregnancy</h3>
                <p>The pregnancy record will calculate EDD from LMP and generate the MOH 8-visit schedule.</p>
              </div>
              <FormRailDetails action="Enroll ANC Pregnancy" />
              <button type="button" className="module-modal-close" onClick={() => setModal("")}><X size={18} /></button>
            </div>
            <div className="nursing-form-grid">
              <label className="wide">
                <span>Mother patient</span>
                <select required value={formData.motherPatientId} onChange={(event) => setFormData({ ...formData, motherPatientId: event.target.value })}>
                  <option value="">Select registered patient</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patientName(patient)} | {patient.patientCode || patient.mrn || "No MRN"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>LMP date</span>
                <input
                  required
                  type="date"
                  value={formData.lmpDate}
                  onChange={(event) => setFormData({ ...formData, lmpDate: event.target.value, estimatedDueDate: formData.estimatedDueDate || addDays(event.target.value, 280) })}
                />
              </label>
              <label>
                <span>EDD</span>
                <input type="date" value={formData.estimatedDueDate} onChange={(event) => setFormData({ ...formData, estimatedDueDate: event.target.value })} />
              </label>
              <label>
                <span>Gravidity</span>
                <input type="number" min="1" value={formData.gravidity} onChange={(event) => setFormData({ ...formData, gravidity: event.target.value })} />
              </label>
              <label>
                <span>Parity</span>
                <input type="number" min="0" value={formData.parity} onChange={(event) => setFormData({ ...formData, parity: event.target.value })} />
              </label>
              <label>
                <span>Risk classification</span>
                <select value={formData.riskLevel} onChange={(event) => setFormData({ ...formData, riskLevel: event.target.value })}>
                  <option value="AUTO">Calculate from factors</option>
                  <option value="LOW_RISK">Low risk (override)</option>
                  <option value="MODERATE_RISK">Moderate risk (override)</option>
                  <option value="HIGH_RISK">High risk (override)</option>
                </select>
              </label>
              {formData.riskLevel !== "AUTO" ? (
                <label>
                  <span>Override reason</span>
                  <input required value={formData.riskOverrideReason} onChange={(event) => setFormData({ ...formData, riskOverrideReason: event.target.value })} placeholder="Clinician justification" />
                </label>
              ) : null}
              <label className="wide">
                <span>High-risk factors</span>
                <div className="maternity-risk-checks">
                  {highRiskOptions.map(([value, label]) => (
                    <button key={value} type="button" className={formData.riskFactors.includes(value) ? "active" : ""} onClick={() => toggleRisk(value)}>
                      {label}
                    </button>
                  ))}
                </div>
              </label>
              <label className="wide">
                <span>Duplicate Active Override Reason (only if patient already has an active pregnancy)</span>
                <input value={formData.duplicateOverrideReason} onChange={(event) => setFormData({ ...formData, duplicateOverrideReason: event.target.value })} placeholder="Authorized clinical justification if overriding existing active episode" />
              </label>
              <label className="wide">
                <span>Notes</span>
                <textarea value={formData.notes} onChange={(event) => setFormData({ ...formData, notes: event.target.value })} placeholder="Initial ANC notes, doctor review instructions, CHW context..." />
              </label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>
                <Stethoscope size={15} /> {saving ? "Saving..." : "Create ANC Record"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {modal === "config" && (
        <div className="module-modal-backdrop">
          <form className="module-modal maternity-modal maternity-workflow-form" style={{ borderRadius: "0px" }} onSubmit={submitPolicyConfig}>
            <div className="module-modal-header">
                <h3>Facility Maternity Clinical &amp; Tariff Policy</h3>
                <FormRailDetails action="Configure Maternity Policy" />
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label className="wide"><span>ANC Schedule Weeks (comma-separated)</span><input value={configForm.ancRecommendedWeeks} onChange={(e) => setConfigForm({ ...configForm, ancRecommendedWeeks: e.target.value })} /></label>
              <label><span>PPH Threshold (mL)</span><input type="number" value={configForm.pphBloodLossThresholdMl} onChange={(e) => setConfigForm({ ...configForm, pphBloodLossThresholdMl: e.target.value })} /></label>
              <label><span>Overdue Observation (min)</span><input type="number" value={configForm.partographOverdueMinutes} onChange={(e) => setConfigForm({ ...configForm, partographOverdueMinutes: e.target.value })} /></label>
              <label><span>Hypertension Sys Limit</span><input type="number" value={configForm.hypertensionThresholdSystolic} onChange={(e) => setConfigForm({ ...configForm, hypertensionThresholdSystolic: e.target.value })} /></label>
              <label><span>Hypertension Dia Limit</span><input type="number" value={configForm.hypertensionThresholdDiastolic} onChange={(e) => setConfigForm({ ...configForm, hypertensionThresholdDiastolic: e.target.value })} /></label>
              <label><span>FHR Normal Min (bpm)</span><input type="number" value={configForm.fhrNormalMin} onChange={(e) => setConfigForm({ ...configForm, fhrNormalMin: e.target.value })} /></label>
              <label><span>FHR Normal Max (bpm)</span><input type="number" value={configForm.fhrNormalMax} onChange={(e) => setConfigForm({ ...configForm, fhrNormalMax: e.target.value })} /></label>
              <label><span>Normal Delivery Tariff Code</span><input value={configForm.normalDeliveryCode} onChange={(e) => setConfigForm({ ...configForm, normalDeliveryCode: e.target.value })} placeholder="ChargeMaster code (optional)" /></label>
              <label><span>C-Section Tariff Code</span><input value={configForm.cSectionCode} onChange={(e) => setConfigForm({ ...configForm, cSectionCode: e.target.value })} placeholder="ChargeMaster code (optional)" /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" style={{ borderRadius: "0px" }} disabled={saving}>{saving ? "Saving..." : "Save Policy"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "worklists" && worklists && (
        <div className="module-modal-backdrop">
          <section className="module-modal maternity-modal maternity-insights-modal maternity-worklists-modal" style={{ borderRadius: "0px" }}>
            <div className="module-modal-header">
              <div>
                <h3>Maternity Clinical &amp; Escalation Worklists</h3>
                <p>Prioritized items that need clinical review or follow-up.</p>
              </div>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="maternity-worklist-grid">
              <article className="maternity-worklist-item">
                <div><strong>Missed ANC Follow-ups</strong><small>Patients needing appointment follow-up</small></div>
                <b>{(worklists.missedAncList || []).length}</b>
              </article>
              <article className="maternity-worklist-item">
                <div><strong>Overdue Partograph Observations</strong><small>Labor observations requiring review</small></div>
                <b>{(worklists.overduePartographObservations || []).length}</b>
              </article>
              <article className="maternity-worklist-item">
                <div><strong>Unacknowledged Escalations</strong><small>Clinical escalations awaiting action</small></div>
                <b>{(worklists.unacknowledgedEscalations || []).length}</b>
              </article>
              <article className="maternity-worklist-item">
                <div><strong>Mother discharged / newborn admitted</strong><small>Mother–newborn discharge coordination</small></div>
                <b>{(worklists.motherDischargedNewbornAdmitted || []).length}</b>
              </article>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Close</button>
            </div>
          </section>
        </div>
      )}

      {modal === "reports" && reportsData && (
        <div className="module-modal-backdrop">
          <section className="module-modal maternity-modal maternity-insights-modal maternity-reports-modal" style={{ borderRadius: "0px" }}>
            <div className="module-modal-header">
              <div>
                <h3>Maternity Operational &amp; Outcome Reports</h3>
                <p>Summary of deliveries, newborn outcomes, and safety activity.</p>
              </div>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="maternity-report-grid">
              <article className="maternity-report-card is-primary"><span>Total deliveries</span><strong>{reportsData.deliveryBreakdown?.totalDeliveries || 0}</strong><small>Multiples: {reportsData.deliveryBreakdown?.multipleBirths || 0}</small></article>
              <article className="maternity-report-card"><span>Delivery modes</span><strong>{(reportsData.deliveryBreakdown?.modes?.VAGINAL || 0) + (reportsData.deliveryBreakdown?.modes?.ASSISTED || 0) + (reportsData.deliveryBreakdown?.modes?.C_SECTION || 0)}</strong><small>Vaginal {reportsData.deliveryBreakdown?.modes?.VAGINAL || 0} · Assisted {reportsData.deliveryBreakdown?.modes?.ASSISTED || 0} · CS {reportsData.deliveryBreakdown?.modes?.C_SECTION || 0}</small></article>
              <article className="maternity-report-card"><span>Live births</span><strong>{reportsData.neonatalOutcomes?.liveBirths || 0}</strong><small>Stillbirths: {reportsData.neonatalOutcomes?.stillbirths || 0}</small></article>
              <article className="maternity-report-card"><span>NICU activity</span><strong>{reportsData.neonatalOutcomes?.nicuAdmissions || 0}</strong><small>Discharged babies: {reportsData.neonatalOutcomes?.dischargedNewborns || 0}</small></article>
              <article className="maternity-report-card"><span>Theatre requests</span><strong>{reportsData.safetyAndEscalations?.theatreRequestsTotal || 0}</strong><small>Safety and escalation activity</small></article>
              <article className="maternity-report-card is-alert"><span>Open escalations</span><strong>{reportsData.safetyAndEscalations?.openEscalations || 0}</strong><small>Requires clinical review</small></article>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" style={{ borderRadius: "0px" }} onClick={() => setModal("")}>Close</button>
            </div>
          </section>
        </div>
      )}
      <PatientQueueDialog
        open={queueDialogOpen}
        onClose={() => setQueueDialogOpen(false)}
        sourceModule="maternity"
        sourceLabel="Maternity"
        defaultDestination="MATERNITY"
        lockedPatient={
          pregnancyDetail?.patientId
            ? {
                id: String(pregnancyDetail.patientId),
                name: String(pregnancyDetail.motherName || "Maternity Patient"),
                mrn: pregnancyDetail.patientCode || "",
              }
            : null
        }
        patients={patients.map((p: any) => ({
          id: String(p.id || ""),
          name: [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ").trim() || p.name || "Patient",
          mrn: p.patientCode || p.mrn || "",
          phone: p.phonePrimary || p.phone || "",
        }))}
        onQueued={({ patient, destination }) => {
          setToast(`${patient.name} queued to ${destination.label}.`);
          void loadWaitingList();
        }}
      />
    </div>
  );
}

type MaternityFormStage = { label: string; description: string };

const MATERNITY_FORM_STAGES: Record<string, MaternityFormStage[]> = {
  "Enroll ANC Pregnancy": [
    { label: "Patient identity", description: "Select the registered mother" },
    { label: "Pregnancy profile", description: "Capture dates and obstetric history" },
    { label: "Risk assessment", description: "Review risk factors and overrides" },
    { label: "Review & enroll", description: "Confirm the ANC record" },
  ],
  "Record ANC Visit": [
    { label: "Visit context", description: "Date and gestational age" },
    { label: "Maternal observations", description: "Vitals and clinical measures" },
    { label: "Fetal assessment", description: "Growth and fetal wellbeing" },
    { label: "Plan & review", description: "Record notes and supplements" },
  ],
  "Record Partograph Observation": [
    { label: "Labor context", description: "Date and observation time" },
    { label: "Progress assessment", description: "Cervix and contractions" },
    { label: "Fetal monitoring", description: "Heart rate and safety checks" },
    { label: "Review & save", description: "Record the observation" },
  ],
  "Request Theatre / C-Section": [
    { label: "Request details", description: "Urgency and clinical indication" },
    { label: "Theatre readiness", description: "Anaesthesia and surgical team" },
    { label: "Blood planning", description: "Units and transfusion readiness" },
    { label: "Submit request", description: "Confirm theatre handoff" },
  ],
  "Emergency Escalation": [
    { label: "Escalation trigger", description: "Emergency type and severity" },
    { label: "Maternal status", description: "Blood loss and vital signs" },
    { label: "Response team", description: "Escalation targets and notes" },
    { label: "Acknowledge & save", description: "Record the urgent response" },
  ],
  "Neonatal Resuscitation Record": [
    { label: "Newborn status", description: "Initial condition at birth" },
    { label: "APGAR assessment", description: "Scores and resuscitation need" },
    { label: "Team response", description: "Interventions and team members" },
    { label: "Outcome & save", description: "Document the newborn outcome" },
  ],
  "Document Delivery & Newborn": [
    { label: "Delivery details", description: "Time, mode and attendants" },
    { label: "Maternal outcome", description: "Blood loss and complications" },
    { label: "Newborn records", description: "Birth details for each baby" },
    { label: "Complete delivery", description: "Review and save the record" },
  ],
  "Initiate Labour Admission": [
    { label: "Admission details", description: "Arrival and admission source" },
    { label: "Clinical indication", description: "Reason for labor admission" },
    { label: "Initial assessment", description: "Starting labor status" },
    { label: "Start labor record", description: "Confirm admission" },
  ],
  "Record Maternal Postnatal Assessment": [
    { label: "Maternal review", description: "Postnatal recovery assessment" },
    { label: "Vital recovery", description: "Bleeding, uterus and vitals" },
    { label: "Feeding & support", description: "Breastfeeding and follow-up" },
    { label: "Save assessment", description: "Complete the postnatal record" },
  ],
  "Log Maternal or Neonatal Complication": [
    { label: "Event details", description: "Subject, type and date" },
    { label: "Severity review", description: "Classify the complication" },
    { label: "Clinical notes", description: "Describe the event and response" },
    { label: "Log event", description: "Save the clinical record" },
  ],
  "Maternity Medication Order & MAR": [
    { label: "Medication details", description: "Name, indication and dose" },
    { label: "Route & priority", description: "Administration instructions" },
    { label: "MAR status", description: "Record administration state" },
    { label: "Save medication", description: "Confirm the order" },
  ],
  "Authorized Delivery Amendment": [
    { label: "Existing record", description: "Identify the delivery record" },
    { label: "Authorized change", description: "Update the delivery details" },
    { label: "Audit reason", description: "Explain the amendment" },
    { label: "Save amendment", description: "Confirm the audited change" },
  ],
  "Add Sequential Twin / Multiple Newborn": [
    { label: "Newborn identity", description: "Name and sex" },
    { label: "Birth details", description: "Weight and APGAR scores" },
    { label: "Delivery linkage", description: "Link the newborn to delivery" },
    { label: "Save twin record", description: "Complete the newborn entry" },
  ],
  "Amend Pregnancy Dating": [
    { label: "Dating update", description: "Set the revised EDD" },
    { label: "Clinical source", description: "Select the dating method" },
    { label: "Audit reason", description: "Explain the amendment" },
    { label: "Confirm change", description: "Save the audited update" },
  ],
  "Dispatch Maternity Clinical Order": [
    { label: "Order destination", description: "Choose the receiving service" },
    { label: "Test or item", description: "Specify the investigation" },
    { label: "Priority & indication", description: "Set urgency and reason" },
    { label: "Dispatch order", description: "Send the clinical handoff" },
  ],
  "Newborn Postnatal Check": [
    { label: "Baby identity", description: "Confirm the newborn record" },
    { label: "Clinical observations", description: "Vitals and physical checks" },
    { label: "Feeding & safety", description: "Feeding, jaundice and cord" },
    { label: "Save check", description: "Complete the postnatal review" },
  ],
  "Configure Maternity Policy": [
    { label: "ANC schedule", description: "Recommended visit weeks" },
    { label: "Clinical thresholds", description: "Safety and monitoring limits" },
    { label: "Tariff codes", description: "Delivery charge references" },
    { label: "Save policy", description: "Apply facility settings" },
  ],
};

function FormRailDetails({ action }: { action: string }) {
  const stages = MATERNITY_FORM_STAGES[action] || [
    { label: "Form data", description: "Complete the required details" },
    { label: "Required checks", description: "Review before saving" },
    { label: "Confirm & save", description: "Submit the clinical record" },
  ];

  return (
    <div className="maternity-stage-panel">
      <div className="maternity-stage-heading">
        <span>MATERNITY WORKFLOW</span>
        <strong>{action}</strong>
        <small>Complete the stages before saving.</small>
      </div>
      <div className="maternity-stage-list" aria-label={`${action} workflow stages`}>
        {stages.map((stage, index) => (
          <div className={`maternity-stage-item ${index === 0 ? "is-active" : ""}`} key={stage.label}>
            <span>{index + 1}</span>
            <div>
              <b>{stage.label}</b>
              <small>{stage.description}</small>
            </div>
          </div>
        ))}
      </div>
      <div className="maternity-stage-status">
        <span>FORM STATUS</span>
        <strong>READY TO COMPLETE</strong>
      </div>
    </div>
  );
}
