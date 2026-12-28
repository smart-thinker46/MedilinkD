import React, { FormEvent, useEffect, useMemo, useState } from "react";
import { OrderInbox } from "../components/layout/OrderInbox";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Award,
  Barcode,
  Calendar,
  CheckCircle2,
  Clock,
  Droplet,
  FileText,
  Flame,
  Heart,
  HelpCircle,
  History,
  Layers,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Thermometer,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";

const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const formatDate = (val?: string) => {
  if (!val) return "—";
  const d = new Date(val);
  return Number.isFinite(d.getTime()) ? d.toLocaleDateString() : "—";
};

const formatDateTime = (val?: string) => {
  if (!val) return "—";
  const d = new Date(val);
  return Number.isFinite(d.getTime()) ? d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
};

export default function BloodBankView() {
  const [activeTab, setActiveTab] = useState<"stock" | "donors" | "testing" | "requests" | "transfusion" | "quality">("stock");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"stock" | "donors" | "testing" | "requests" | "transfusion" | "quality">({
    moduleId: 12,
    validTabs: ["stock", "donors", "testing", "requests", "transfusion", "quality"],
    onTab: (next) => {
      setModal("");
      setWaitingListOpen(false);
      setShowOrdersWorklist(false);
      setActiveTab(next);
    },
    onOverview: () => {
      setModal("");
      setWaitingListOpen(false);
      setShowOrdersWorklist(false);
      setActiveTab("stock");
    },
    onAction: (actionId, modalKey) => {
      setWaitingListOpen(false);
      setShowOrdersWorklist(false);
      const key = modalKey || actionId;
      if (key === "emergencyRelease" || key === "reaction" || key === "config") {
        setModal(key);
        return;
      }
      if (key === "mass-casualty") {
        setMassCasualtyActive((prev) => {
          const nextState = !prev;
          void api
            .post("/blood-bank/mass-casualty", { active: nextState })
            .then(() => showToast(nextState ? "Disaster Mass Casualty protocol ACTIVATED." : "Mass Casualty deactivated."))
            .catch(() => {
              setMassCasualtyActive(prev);
              showToast("Failed to toggle Mass Casualty mode.");
            });
          return nextState;
        });
      }
    },
  });
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>(null);
  const [stock, setStock] = useState<any[]>([]);
  const [components, setComponents] = useState<any[]>([]);
  const [donors, setDonors] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [transfusions, setTransfusions] = useState<any[]>([]);
  const [reactions, setReactions] = useState<any[]>([]);
  const [tempLogs, setTempLogs] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [massCasualtyActive, setMassCasualtyActive] = useState(false);
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);
  const [waitingListOpen, setWaitingListOpen] = useState(false);
  const [waitingListLoading, setWaitingListLoading] = useState(false);
  const [waitingListRows, setWaitingListRows] = useState<any[]>([]);

  const loadWaitingList = async () => {
    setWaitingListLoading(true);
    try {
      const response = await api.get("/opd/queue/board", { params: { departmentId: "BLOOD_BANK" } });
      const payload = response.data?.data || response.data || {};
      setWaitingListRows(Array.isArray(payload?.tokens) ? payload.tokens : Array.isArray(payload) ? payload : []);
    } catch {
      setWaitingListRows([]);
      showToast("Blood Bank waiting list could not be loaded.");
    } finally {
      setWaitingListLoading(false);
    }
  };

  useEffect(() => {
    const onWaiting = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string; departmentId?: string }>).detail || {};
      if (detail.moduleKey !== "blood-bank" && detail.departmentId !== "BLOOD_BANK") return;
      setModal("");
      setShowOrdersWorklist(false);
      setWaitingListOpen(true);
      void loadWaitingList();
    };
    window.addEventListener("hmis:open-module-waiting-list", onWaiting);
    return () => window.removeEventListener("hmis:open-module-waiting-list", onWaiting);
  }, []);

  const [testingForm, setTestingForm] = useState({
    donationId: "",
    confirmedBloodGroup: "O+",
    HIV: "NON_REACTIVE",
    HEPATITIS_B: "NON_REACTIVE",
    HEPATITIS_C: "NON_REACTIVE",
    SYPHILIS: "NON_REACTIVE",
    MALARIA: "NON_REACTIVE",
  });
  const [splitForm, setSplitForm] = useState({
    donationId: "",
    componentType: "RBC",
    storageLocation: "FRIDGE_01",
    volumeMl: "280",
  });
  const [reserveForm, setReserveForm] = useState({
    requestId: "",
    patientId: "",
    patientBloodGroup: "O+",
    componentId: "",
    reservedHours: "24",
  });
  const [verifyForm, setVerifyForm] = useState({
    patientId: "",
    componentId: "",
    issueId: "",
    primaryVerifierId: "nurse-primary-1",
    secondaryVerifierId: "",
    patientIdentityChecked: true,
    productLabelChecked: true,
    compatibilityChecked: true,
    expiryChecked: true,
    consentOrEmergencyConfirmed: true,
  });
  const [obsForm, setObsForm] = useState({
    transfusionId: "",
    stage: "15_MIN",
    temperatureC: "36.9",
    bp: "118/76",
    pulseBpm: "80",
    respiratoryRate: "18",
    spo2Percent: "98",
    notes: "",
  });
  const [returnForm, setReturnForm] = useState({
    componentId: "",
    returningDepartment: "WARD_A",
    reason: "Transfusion cancelled by clinician",
    conditionOnReturn: "INTACT_SEALED",
    storageConditionsVerified: true,
  });
  const [recallForm, setRecallForm] = useState({
    componentId: "",
    donationId: "",
    donorId: "",
    reason: "",
    clinicalGuidance: "Quarantine unused units immediately and notify treating physicians.",
  });
  const [investigateForm, setInvestigateForm] = useState({
    reactionId: "",
    finalClassification: "FEBRILE_NON_HEMOLYTIC",
    investigationFindings: "",
    outcome: "RESOLVED",
  });
  const [configForm, setConfigForm] = useState({
    requireIndependentDoubleCheck: true,
    defaultReservationHours: "24",
    crossmatchValidityHours: "72",
    minHbLevel: "12.5",
    minIntervalDays: "90",
    crossmatchFee: "",
    rbcFee: "",
    plasmaFee: "",
    transfusionAdminFee: "",
  });

  // Forms
  const [donorForm, setDonorForm] = useState({
    firstName: "",
    lastName: "",
    bloodGroup: "O_POSITIVE",
    phone: "",
    email: "",
    nationalId: "",
    dateOfBirth: "",
    weightKg: "65",
    hbLevel: "14.0",
    systolicBp: "120",
    diastolicBp: "80",
    gender: "MALE",
  });

  const [donationForm, setDonationForm] = useState({
    donorId: "",
    unitsCollected: "1",
    componentType: "WHOLE_BLOOD",
    bagNumber: "",
    donationSite: "Main Blood Bank Clinic",
    screeningPassed: false,
  });

  const [requestForm, setRequestForm] = useState({
    patientId: "",
    patientName: "",
    productType: "WHOLE_BLOOD",
    unitsRequested: "2",
    indication: "",
    urgency: "ROUTINE",
    preTransfusionHb: "",
    requiredBy: "",
  });

  const [crossmatchForm, setCrossmatchForm] = useState({
    patientId: "",
    patientBloodGroup: "O_POSITIVE",
    unitNumber: "",
    unitBloodGroup: "O_POSITIVE",
    technique: "Indirect Antiglobulin Test (IAT)",
    result: "COMPATIBLE",
    antibodyScreen: "NEGATIVE",
    reservedHours: "24",
  });

  const [issueForm, setIssueForm] = useState({
    patientId: "",
    patientBarcode: "",
    unitBarcode: "",
    bloodGroup: "O_POSITIVE",
    units: "1",
    ward: "Ward 4B",
    receivingStaff: "",
  });

  const [transfusionForm, setTransfusionForm] = useState({
    patientId: "",
    unitNumber: "",
    startedAt: new Date().toISOString().slice(0, 16),
    temperatureStart: "36.8",
    bpStart: "120/80",
    pulseStart: "76",
    status: "IN_PROGRESS",
    notes: "",
  });

  const [reactionForm, setReactionForm] = useState({
    patientId: "",
    unitNumber: "",
    reactionType: "FEBRILE_NON_HEMOLYTIC",
    onsetTime: new Date().toISOString().slice(0, 16),
    symptoms: "Chills, rigor, fever elevation > 1C",
    vitalSigns: "BP 130/85, Pulse 98, Temp 38.5C",
    treatmentGiven: "Paracetamol 1g PO, IV normal saline, unit clamped",
    transfusionStopped: true,
    outcome: "RECOVERING",
  });

  const [temperatureForm, setTemperatureForm] = useState({
    equipmentId: "FRIDGE_01",
    equipmentName: "Main Blood Bank Refrigerator",
    temperatureCelsius: "4.0",
    minAllowed: "2.0",
    maxAllowed: "6.0",
    notes: "Daily calibrated sensor check",
  });

  const [emergencyReleaseForm, setEmergencyReleaseForm] = useState({
    patientId: "",
    patientName: "",
    bloodGroup: "O_NEGATIVE",
    units: "2",
    clinicalIndication: "Severe haemorrhagic shock",
    approvingClinician: "",
    emergencyJustification: "Immediate resuscitation before crossmatch completion",
  });

  const [deferralForm, setDeferralForm] = useState({
    donorId: "",
    deferralReason: "",
    deferralType: "TEMPORARY",
    deferralUntil: "",
    notes: "",
  });

  // Lookback query
  const [lookbackQuery, setLookbackQuery] = useState({ donorId: "", bloodGroup: "" });
  const [lookbackResult, setLookbackResult] = useState<any>(null);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 6000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashRes, stockRes, compRes, donorRes, reqRes, resvRes, issueRes, transRes, reactRes, tempRes, cfgRes] = await Promise.allSettled([
        api.get("/blood-bank/dashboard"),
        api.get("/blood-bank/stock"),
        api.get("/blood-bank/components"),
        api.get("/blood-bank/donors"),
        api.get("/blood-bank/requests"),
        api.get("/blood-bank/reservations"),
        api.get("/blood-bank/issues"),
        api.get("/blood-bank/transfusions"),
        api.get("/blood-bank/reactions"),
        api.get("/blood-bank/temperature-logs"),
        api.get("/blood-bank/config"),
      ]);

      if (dashRes.status === "fulfilled") setDashboard(dashRes.value.data);
      if (stockRes.status === "fulfilled") setStock(unwrapRows(stockRes.value.data));
      if (compRes.status === "fulfilled") setComponents(unwrapRows(compRes.value.data));
      if (donorRes.status === "fulfilled") setDonors(unwrapRows(donorRes.value.data));
      if (reqRes.status === "fulfilled") setRequests(unwrapRows(reqRes.value.data));
      if (resvRes.status === "fulfilled") setReservations(unwrapRows(resvRes.value.data));
      if (issueRes.status === "fulfilled") setIssues(unwrapRows(issueRes.value.data));
      if (transRes.status === "fulfilled") setTransfusions(unwrapRows(transRes.value.data));
      if (reactRes.status === "fulfilled") setReactions(unwrapRows(reactRes.value.data));
      if (tempRes.status === "fulfilled") setTempLogs(unwrapRows(tempRes.value.data));
      if (cfgRes.status === "fulfilled" && cfgRes.value.data) {
        const cfg = cfgRes.value.data;
        setConfig(cfg);
        setConfigForm({
          requireIndependentDoubleCheck: Boolean(cfg.transfusionPolicy?.requireIndependentDoubleCheck ?? true),
          defaultReservationHours: String(cfg.reservationPolicy?.defaultReservationHours ?? 24),
          crossmatchValidityHours: String(cfg.compatibilityPolicy?.crossmatchValidityHours ?? 72),
          minHbLevel: String(cfg.donorPolicy?.minHbLevel ?? 12.5),
          minIntervalDays: String(cfg.donorPolicy?.minIntervalDays ?? 90),
          crossmatchFee: cfg.tariffs?.BLOOD_CROSSMATCH !== undefined ? String(cfg.tariffs.BLOOD_CROSSMATCH) : "",
          rbcFee: cfg.tariffs?.BLOOD_COMPONENT_RBC !== undefined ? String(cfg.tariffs.BLOOD_COMPONENT_RBC) : "",
          plasmaFee: cfg.tariffs?.BLOOD_COMPONENT_PLASMA !== undefined ? String(cfg.tariffs.BLOOD_COMPONENT_PLASMA) : "",
          transfusionAdminFee: cfg.tariffs?.BLOOD_TRANSFUSION_ADMIN !== undefined ? String(cfg.tariffs.BLOOD_TRANSFUSION_ADMIN) : "",
        });
      }
    } catch {
      showToast("Could not load some Blood Bank datasets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useLiveRefresh(loadData, { intervalMs: 30000 });

  // Filtered donors
  const filteredDonors = useMemo(() => {
    if (!search.trim()) return donors;
    const q = search.toLowerCase();
    return donors.filter((d) =>
      `${d.firstName} ${d.lastName} ${d.bloodGroup} ${d.id}`.toLowerCase().includes(q)
    );
  }, [donors, search]);

  const stats = useMemo(() => {
    const totalUnits = stock.reduce((acc, s) => acc + (Number(s.unitsAvailable) || 0), 0);
    const lowStockGroups = stock.filter((s) => (Number(s.unitsAvailable) || 0) < 3).length;
    const statReqs = requests.filter((r) => r.urgency === "STAT" || r.urgency === "EMERGENCY").length;
    const totalDonors = donors.length;
    const totalReactions = reactions.length;
    return { totalUnits, lowStockGroups, statReqs, totalDonors, totalReactions };
  }, [stock, requests, donors, reactions]);

  // Submission Handlers
  const handleRegisterDonor = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/donor", {
        ...donorForm,
        weight_kg: Number(donorForm.weightKg),
        hb_level: Number(donorForm.hbLevel),
        systolic_bp: Number(donorForm.systolicBp),
        diastolic_bp: Number(donorForm.diastolicBp),
      });
      showToast("Donor registered and initial screening criteria evaluated.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to register donor.");
    } finally {
      setSaving(false);
    }
  };

  const handleRecordDonation = async (e: FormEvent) => {
    e.preventDefault();
    if (!donationForm.donorId) {
      showToast("Please select a registered donor.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/blood-bank/donation/${donationForm.donorId}`, {
        ...donationForm,
        units_collected: Number(donationForm.unitsCollected),
      });
      showToast("Donation record created. Units stored in quarantine pending mandatory tests.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to record donation.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRequest = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/request", {
        ...requestForm,
        unitsRequested: Number(requestForm.unitsRequested),
        preTransfusionHb: requestForm.preTransfusionHb ? Number(requestForm.preTransfusionHb) : undefined,
      });
      showToast("Clinical blood request submitted to Blood Bank.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to create blood request.");
    } finally {
      setSaving(false);
    }
  };

  const handleCrossmatch = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/crossmatch", {
        ...crossmatchForm,
        reservedUntil: new Date(Date.now() + Number(crossmatchForm.reservedHours) * 3600000).toISOString(),
      });
      showToast(`Crossmatch recorded as ${crossmatchForm.result}. Unit reserved.`);
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to save crossmatch.");
    } finally {
      setSaving(false);
    }
  };

  const handleIssueBlood = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/issue", {
        ...issueForm,
        units: Number(issueForm.units),
      });
      showToast("Blood units issued with chain-of-custody verification.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to issue blood.");
    } finally {
      setSaving(false);
    }
  };

  const handleTransfusion = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/transfusion", transfusionForm);
      showToast("Bedside transfusion documentation recorded.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to save transfusion record.");
    } finally {
      setSaving(false);
    }
  };

  const handleReaction = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/reaction", reactionForm);
      showToast("Transfusion reaction report logged. Donor and unit flagged for review.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to record reaction.");
    } finally {
      setSaving(false);
    }
  };

  const handleTemperature = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/temperature", {
        ...temperatureForm,
        temperatureCelsius: Number(temperatureForm.temperatureCelsius),
        minAllowed: Number(temperatureForm.minAllowed),
        maxAllowed: Number(temperatureForm.maxAllowed),
      });
      showToast("Storage temperature reading recorded.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to record temperature.");
    } finally {
      setSaving(false);
    }
  };

  const handleEmergencyRelease = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/emergency-release", {
        ...emergencyReleaseForm,
        units: Number(emergencyReleaseForm.units),
      });
      showToast("EMERGENCY uncrossmatched blood released. Resuscitation authorized.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Emergency release failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDonorDeferral = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/deferral", deferralForm);
      showToast("Donor deferral saved and enforced across system.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Deferral failed.");
    } finally {
      setSaving(false);
    }
  };

  const executeLookback = async () => {
    try {
      const res = await api.get("/blood-bank/traceability", {
        params: {
          donorId: lookbackQuery.donorId || undefined,
          componentId: lookbackQuery.bloodGroup || undefined,
        },
      });
      setLookbackResult(res.data);
    } catch (err: any) {
      showToast("Traceability query failed.");
    }
  };

  const handleRecordTesting = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/blood-bank/donation/${testingForm.donationId}/testing`, {
        confirmedBloodGroup: testingForm.confirmedBloodGroup,
        screeningResults: {
          HIV: testingForm.HIV,
          HEPATITIS_B: testingForm.HEPATITIS_B,
          HEPATITIS_C: testingForm.HEPATITIS_C,
          SYPHILIS: testingForm.SYPHILIS,
          MALARIA: testingForm.MALARIA,
        },
      });
      showToast("Donation infectious screening & blood group recorded.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to record testing.");
    } finally {
      setSaving(false);
    }
  };

  const handleProcessComponents = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/blood-bank/donation/${splitForm.donationId}/components`, {
        components: [
          {
            componentType: splitForm.componentType,
            storageLocation: splitForm.storageLocation,
            volumeMl: Number(splitForm.volumeMl || 280),
            units: 1,
          },
        ],
      });
      showToast(`Component ${splitForm.componentType} processed from donation ${splitForm.donationId}.`);
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to process component.");
    } finally {
      setSaving(false);
    }
  };

  const handleReserveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/reserve", {
        ...reserveForm,
        reservedHours: Number(reserveForm.reservedHours || 24),
      });
      showToast("Blood component reserved safely with concurrency lock.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Reservation blocked.");
    } finally {
      setSaving(false);
    }
  };

  const handlePreTransfusionVerify = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("/blood-bank/transfusion/verify", verifyForm);
      showToast(`Pre-transfusion verification ${res.data?.verificationId} completed.`);
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Verification failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddObservation = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/blood-bank/transfusion/${obsForm.transfusionId}/observation`, {
        ...obsForm,
        temperatureC: Number(obsForm.temperatureC),
        pulseBpm: Number(obsForm.pulseBpm),
        respiratoryRate: Number(obsForm.respiratoryRate),
        spo2Percent: Number(obsForm.spo2Percent),
      });
      showToast("Transfusion monitoring vitals appended.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Observation failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleReturnProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/return", returnForm);
      showToast("Returned product placed in RETURNED_PENDING_ASSESSMENT awaiting QA authorization.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Return failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleRecallProducts = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("/blood-bank/recall", recallForm);
      showToast(`Recall ${res.data?.recallId} executed: ${res.data?.affectedCount} component(s) blocked.`);
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Recall failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleInvestigateReaction = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/blood-bank/reaction/${investigateForm.reactionId}/investigate`, investigateForm);
      showToast("Haemovigilance reaction investigation finalized.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Investigation save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/config", {
        transfusionPolicy: {
          requireIndependentDoubleCheck: configForm.requireIndependentDoubleCheck,
        },
        reservationPolicy: {
          defaultReservationHours: Number(configForm.defaultReservationHours || 24),
        },
        compatibilityPolicy: {
          crossmatchValidityHours: Number(configForm.crossmatchValidityHours || 72),
        },
        donorPolicy: {
          minHbLevel: Number(configForm.minHbLevel || 12.5),
          minIntervalDays: Number(configForm.minIntervalDays || 90),
        },
        tariffs: {
          ...(configForm.crossmatchFee !== "" ? { BLOOD_CROSSMATCH: Number(configForm.crossmatchFee) } : {}),
          ...(configForm.rbcFee !== "" ? { BLOOD_COMPONENT_RBC: Number(configForm.rbcFee) } : {}),
          ...(configForm.plasmaFee !== "" ? { BLOOD_COMPONENT_PLASMA: Number(configForm.plasmaFee) } : {}),
          ...(configForm.transfusionAdminFee !== "" ? { BLOOD_TRANSFUSION_ADMIN: Number(configForm.transfusionAdminFee) } : {}),
        },
      });
      showToast("Blood Bank institutional configuration updated.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to update policy config.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="nursing-view blood-bank-view">
      {/* Header */}
      <div className="pv-header">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="pv-title flex items-center gap-2">
              <Droplet className="text-red-600" size={24} /> Blood Bank & Transfusion Safety
            </h2>
            {massCasualtyActive && (
              <span className="bg-red-600 text-white px-3 py-1 rounded text-xs font-bold animate-pulse flex items-center gap-1">
                <Siren size={14} /> MASS CASUALTY PROTOCOL ACTIVE
              </span>
            )}
          </div>
          <p className="pv-subtitle">
            Complete vein-to-vein donor tracking, compatibility crossmatch, cold-chain temperature surveillance, and haemovigilance.
          </p>
        </div>
        <div className="nursing-header-actions">
          {!inWorkspace ? (
            <button
              type="button"
              className="nursing-secondary-btn"
              style={{ background: '#059669', color: 'white', borderColor: '#059669' }}
              onClick={() => setShowOrdersWorklist(true)}
            >
              <Layers size={14} /> Blood Bank Orders Worklist
            </button>
          ) : null}
          <button type="button" className="nursing-secondary-btn" onClick={loadData}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            className="nursing-secondary-btn text-red-600 border-red-300 hover:bg-red-50"
            onClick={() => setModal("emergencyRelease")}
          >
            <AlertOctagon size={14} /> Emergency Release (STAT)
          </button>
          <button
            type="button"
            className={`nursing-secondary-btn ${massCasualtyActive ? "bg-red-700 text-white" : ""}`}
            onClick={async () => {
              const nextState = !massCasualtyActive;
              setMassCasualtyActive(nextState);
              await api.post("/blood-bank/mass-casualty", { active: nextState });
              showToast(nextState ? "Disaster Mass Casualty protocol ACTIVATED." : "Mass Casualty deactivated.");
            }}
          >
            <Siren size={14} /> {massCasualtyActive ? "Exit Disaster Mode" : "Mass Casualty Mode"}
          </button>
          <button
            type="button"
            className="nursing-secondary-btn"
            onClick={() => setModal("config")}
          >
            Policy Config {config?.bloodBankName ? "(Active)" : ""}
          </button>
        </div>
      </div>

      {/* Notice Toast */}
      {notice && (
        <div className="module-notice-toast is-warning" role="status">
          <div><strong>Blood Bank</strong><span>{notice}</span></div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")}>×</button>
        </div>
      )}

      {/* KPI Stats Bar */}
      <div className="pv-stats nursing-stats-grid bloodbank-kpi-grid">
        <div className="pv-stat-card bloodbank-kpi-card is-stock">
          <div className="bloodbank-kpi-head"><p className="pv-stat-label">Total Units Available</p><span><Droplet size={17} /></span></div>
          <p className="pv-stat-value">{loading ? "..." : stats.totalUnits}</p>
          <small>Across all blood groups</small>
        </div>
        <div className={`pv-stat-card bloodbank-kpi-card ${stats.lowStockGroups > 0 ? "is-low" : "is-safe"}`}>
          <div className="bloodbank-kpi-head"><p className="pv-stat-label">Low Stock Blood Groups</p><span><AlertTriangle size={17} /></span></div>
          <p className="pv-stat-value">{loading ? "..." : stats.lowStockGroups}</p>
          <small>{stats.lowStockGroups > 0 ? "Replenishment required" : "Stock within threshold"}</small>
        </div>
        <div className={`pv-stat-card bloodbank-kpi-card ${stats.statReqs > 0 ? "is-critical" : "is-demand"}`}>
          <div className="bloodbank-kpi-head"><p className="pv-stat-label">STAT / Urgent Requests</p><span><Flame size={17} /></span></div>
          <p className="pv-stat-value">{loading ? "..." : stats.statReqs}</p>
          <small>Requests needing priority handling</small>
        </div>
        <div className="pv-stat-card bloodbank-kpi-card is-donors">
          <div className="bloodbank-kpi-head"><p className="pv-stat-label">Registered Donors</p><span><Users size={17} /></span></div>
          <p className="pv-stat-value">{loading ? "..." : stats.totalDonors}</p>
          <small>Available donor records</small>
        </div>
        <div className={`pv-stat-card bloodbank-kpi-card ${stats.totalReactions > 0 ? "is-reaction" : "is-clear"}`}>
          <div className="bloodbank-kpi-head"><p className="pv-stat-label">Adverse Reactions</p><span><ShieldAlert size={17} /></span></div>
          <p className="pv-stat-value">{loading ? "..." : stats.totalReactions}</p>
          <small>Haemovigilance surveillance</small>
        </div>
      </div>

      {!inWorkspace ? (
      <div className="flex gap-2 border-b border-border mb-4 pb-2 bloodbank-tabs">
        <button
          type="button"
          className={`bloodbank-tab px-3 py-1.5 rounded text-sm font-medium ${activeTab === "stock" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("stock")}
        >
          <Droplet size={14} className="inline mr-1" /> Blood Stock & Cold Chain ({stock.length} groups)
        </button>
        <button
          type="button"
          className={`bloodbank-tab px-3 py-1.5 rounded text-sm font-medium ${activeTab === "donors" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("donors")}
        >
          <Users size={14} className="inline mr-1" /> Donors & Donations ({donors.length})
        </button>
        <button
          type="button"
          className={`bloodbank-tab px-3 py-1.5 text-sm font-medium ${activeTab === "testing" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("testing")}
        >
          <CheckCircle2 size={14} className="inline mr-1" /> Testing & Processing ({components.length})
        </button>
        <button
          type="button"
          className={`bloodbank-tab px-3 py-1.5 rounded text-sm font-medium ${activeTab === "requests" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("requests")}
        >
          <FileText size={14} className="inline mr-1" /> Requests & Crossmatch ({requests.length})
        </button>
        <button
          type="button"
          className={`bloodbank-tab px-3 py-1.5 rounded text-sm font-medium ${activeTab === "transfusion" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("transfusion")}
        >
          <Heart size={14} className="inline mr-1" /> Issue & Transfusion ({issues.length} issued)
        </button>
        <button
          type="button"
          className={`bloodbank-tab px-3 py-1.5 rounded text-sm font-medium ${activeTab === "quality" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("quality")}
        >
          <ShieldAlert size={14} className="inline mr-1" /> Haemovigilance & Lookback ({reactions.length} reactions)
        </button>
      </div>
      ) : null}

      {/* TAB 1: Stock & Cold Chain */}
      {activeTab === "stock" && (
        <div className="bloodbank-tab-panel">
          <div className="flex justify-between items-center mb-3 bloodbank-section-toolbar">
            <h3 className="font-semibold text-base">Blood Group Inventory (FEFO Prioritized)</h3>
            <div className="flex gap-2">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("temperature")}>
                <Thermometer size={14} /> Log Temperature
              </button>
            </div>
          </div>

          <div className="grid gap-3 mb-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(135px, 1fr))" }}>
            {[
              { code: "O+", label: "O POSITIVE" },
              { code: "O-", label: "O NEGATIVE" },
              { code: "A+", label: "A POSITIVE" },
              { code: "A-", label: "A NEGATIVE" },
              { code: "B+", label: "B POSITIVE" },
              { code: "B-", label: "B NEGATIVE" },
              { code: "AB+", label: "AB POSITIVE" },
              { code: "AB-", label: "AB NEGATIVE" },
            ].map((grp) => {
              const row = stock.find((s) => s.bloodGroup === grp.code);
              const units = Number(row?.unitsAvailable || 0);
              const isLow = units < 3;
              return (
                <div key={grp.code} className={`bloodbank-group-card ${isLow ? "is-low" : "is-adequate"}`}>
                  <p className="text-xs font-bold text-muted-foreground">{grp.label}</p>
                  <p className={`text-2xl font-bold my-1 ${isLow ? "text-red-600" : "text-foreground"}`}>{units}</p>
                  <span className={`pv-badge ${isLow ? "is-danger" : "is-success"}`}>
                    {isLow ? "LOW STOCK (<3)" : "ADEQUATE"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Temperature surveillance log */}
          <div className="mb-4">
            <h4 className="font-semibold text-sm mb-2 text-blue-700 flex items-center gap-1">
              <Thermometer size={16} /> Continuous Cold-Chain Temperature Readings (Safe: 2.0°C – 6.0°C)
            </h4>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Reading</th>
                  <th>Thresholds</th>
                  <th>Status</th>
                  <th>Action</th>
                  <th>Recorded At</th>
                </tr>
              </thead>
              <tbody>
                {tempLogs.length === 0 ? (
                  <tr><td colSpan={6} className="pv-empty">No temperature logs recorded today.</td></tr>
                ) : (
                  tempLogs.slice(0, 10).map((t, i) => (
                    <tr key={i}>
                      <td><strong>{t.equipmentName || t.equipmentId}</strong></td>
                      <td className={t.isExcursion ? "text-red-600 font-bold" : "text-green-700 font-semibold"}>
                        {t.temperatureCelsius}°C
                      </td>
                      <td>{t.minAllowed}°C – {t.maxAllowed}°C</td>
                      <td>
                        <span className={`pv-badge ${t.isExcursion ? "is-danger" : "is-success"}`}>
                          {t.isExcursion ? `EXCURSION ALERT (${t.quarantinedCount || 0} quarantined)` : "NORMAL"}
                        </span>
                      </td>
                      <td>{t.excursionAction || "—"} {t.source ? `· ${t.source}` : ""}</td>
                      <td>{formatDateTime(t.recordedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Donors & Donations */}
      {activeTab === "donors" && (
        <div className="bloodbank-tab-panel">
          <div className="flex justify-between items-center mb-3 bloodbank-section-toolbar">
            <div className="pv-search-wrap" style={{ width: 300 }}>
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="pv-search"
                placeholder="Search donors by name, MRN, group..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("deferral")}>
                <ShieldAlert size={14} /> Record Deferral
              </button>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("registerDonor")}>
                <UserPlus size={14} /> New Donor
              </button>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("recordDonation")}>
                <Droplet size={14} /> Record Donation
              </button>
            </div>
          </div>

          <table className="pv-table">
            <thead>
              <tr>
                <th>Donor Name</th>
                <th>Blood Group</th>
                <th>Eligibility</th>
                <th>Screening Parameters</th>
                <th>Donations</th>
                <th>Last Donation</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDonors.length === 0 ? (
                <tr><td colSpan={7} className="pv-empty">No blood donors found.</td></tr>
              ) : (
                filteredDonors.map((d) => {
                  const elig = d.eligibility || {};
                  const isEligible = elig.eligible !== false;
                  return (
                    <tr key={d.id}>
                      <td className="pv-name">{d.firstName} {d.lastName}</td>
                      <td><strong>{d.bloodGroup ? d.bloodGroup.replace("_", " ") : "—"}</strong></td>
                      <td>
                        <span className={`pv-badge ${isEligible ? "is-success" : "is-danger"}`}>
                          {isEligible ? "ELIGIBLE" : (elig.eligibilityStatus || "DEFERRED")}
                        </span>
                      </td>
                      <td className="text-xs">
                        {elig.hbLevel ? `Hb: ${elig.hbLevel} g/dL | Weight: ${elig.weightKg} kg` : "Screened during session"}
                      </td>
                      <td>{d.donationCount || 0}</td>
                      <td>{formatDate(d.lastDonation)}</td>
                      <td>
                        <button
                          type="button"
                          className="nursing-secondary-btn"
                          onClick={() => {
                            setDonationForm((f) => ({ ...f, donorId: d.id }));
                            setModal("recordDonation");
                          }}
                        >
                          <Droplet size={12} /> Donate
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2B: Testing & Component Processing */}
      {activeTab === "testing" && (
        <div className="bloodbank-tab-panel">
          <div className="flex justify-between items-center mb-3 bloodbank-section-toolbar">
            <h3 className="font-semibold text-base">Laboratory Screening, Component Processing & Release Queue</h3>
            <div className="flex gap-2">
              <button type="button" className="nursing-action-btn" onClick={() => setModal("donationTesting")}>
                <CheckCircle2 size={14} /> Record Donation Testing
              </button>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("splitComponents")}>
                <Layers size={14} /> Process Components
              </button>
              <button type="button" className="nursing-secondary-btn text-red-700 border-red-300" onClick={() => setModal("recallProducts")}>
                <ShieldAlert size={14} /> Recall Products
              </button>
            </div>
          </div>

          <table className="pv-table">
            <thead>
              <tr>
                <th>Unit / Component ID</th>
                <th>Donation ID</th>
                <th>Group</th>
                <th>Component</th>
                <th>Storage</th>
                <th>Expiry</th>
                <th>Safety Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {components.length === 0 ? (
                <tr><td colSpan={8} className="pv-empty">No blood components processed yet.</td></tr>
              ) : (
                components.map((c: any) => {
                  const st = String(c.status || "AWAITING_TESTING");
                  const isBlocked = ["QUARANTINED", "RECALLED", "EXPIRED", "DISCARDED", "REACTIVE", "RETURNED_PENDING_ASSESSMENT"].includes(st);
                  return (
                    <tr key={c.componentId}>
                      <td><strong>{c.unitNumber || c.componentId}</strong><div className="text-[11px] text-muted-foreground">{c.componentId}</div></td>
                      <td>{c.donationId || "—"}</td>
                      <td><strong>{c.bloodGroup}</strong></td>
                      <td>{c.componentType}</td>
                      <td>{c.storageLocation || "FRIDGE_01"}</td>
                      <td>{formatDate(c.expiryDate)}</td>
                      <td>
                        <span className={`pv-badge ${isBlocked ? "is-danger" : st === "AVAILABLE" ? "is-success" : "is-warning"}`}>
                          [{st}]
                        </span>
                      </td>
                      <td className="flex flex-wrap gap-1">
                        {(st === "AWAITING_TESTING" || st === "AWAITING_RELEASE") && (
                          <button
                            type="button"
                            className="nursing-secondary-btn"
                            onClick={async () => {
                              try {
                                await api.post("/blood-bank/component/release", { componentId: c.componentId });
                                showToast(`Component ${c.unitNumber || c.componentId} released.`);
                                await loadData();
                              } catch (err: any) {
                                showToast(err?.response?.data?.message || "Release blocked until testing completed.");
                              }
                            }}
                          >
                            Release
                          </button>
                        )}
                        {st === "RETURNED_PENDING_ASSESSMENT" && (
                          <button
                            type="button"
                            className="nursing-action-btn"
                            onClick={async () => {
                              try {
                                await api.post(`/blood-bank/return/${c.componentId}/assess`, {
                                  reentryApproved: true,
                                  coldChainVerified: true,
                                  visualInspectionPassed: true,
                                  notes: "Verified sealed and cold-chain compliant",
                                });
                                showToast(`Returned unit ${c.unitNumber || c.componentId} authorized for re-entry.`);
                                await loadData();
                              } catch (err: any) {
                                showToast(err?.response?.data?.message || "Assessment failed.");
                              }
                            }}
                          >
                            Approve Re-entry
                          </button>
                        )}
                        {!["DISCARDED", "TRANSFUSED", "RECALLED"].includes(st) && (
                          <button
                            type="button"
                            className="nursing-secondary-btn text-red-700"
                            onClick={async () => {
                              try {
                                await api.post("/blood-bank/component/status", {
                                  componentId: c.componentId,
                                  status: "QUARANTINED",
                                  reason: "Manual Blood Bank quality hold",
                                });
                                showToast(`Unit ${c.unitNumber || c.componentId} quarantined.`);
                                await loadData();
                              } catch (err: any) {
                                showToast(err?.response?.data?.message || "Quarantine failed.");
                              }
                            }}
                          >
                            Quarantine
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Clinical Blood Requests & Crossmatch */}
      {activeTab === "requests" && (
        <div className="bloodbank-tab-panel">
          <div className="flex justify-between items-center mb-3 bloodbank-section-toolbar">
            <h3 className="font-semibold text-base">Blood Requisitions & Compatibility Testing</h3>
            <div className="flex gap-2">
              <button type="button" className="nursing-action-btn" onClick={() => setModal("newRequest")}>
                <Plus size={14} /> New Blood Request
              </button>
              <button type="button" className="nursing-action-btn bg-purple-700 hover:bg-purple-800" onClick={() => setModal("crossmatch")}>
                <Award size={14} /> Perform Crossmatch
              </button>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("reserveProduct")}>
                <ShieldCheck size={14} /> Reserve Product ({reservations.filter((r) => r.status === "RESERVED").length})
              </button>
            </div>
          </div>

          <table className="pv-table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Product</th>
                <th>Units</th>
                <th>Indication</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Requested At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr><td colSpan={8} className="pv-empty">No active blood requests.</td></tr>
              ) : (
                requests.map((r, i) => (
                  <tr key={r.id || i}>
                    <td className="pv-name">{r.patientId || r.patient_id}</td>
                    <td>{r.productType || r.product_type || "WHOLE_BLOOD"}</td>
                    <td><strong>{r.unitsRequested || r.units_requested} unit(s)</strong></td>
                    <td>{r.indication || "—"}</td>
                    <td>
                      <span className={`pv-badge ${r.urgency === "STAT" || r.urgency === "EMERGENCY" ? "is-danger" : r.urgency === "URGENT" ? "is-warning" : "is-info"}`}>
                        {r.urgency || "ROUTINE"}
                      </span>
                    </td>
                    <td><span className="pv-badge">{r.status || "PENDING"}</span></td>
                    <td>{formatDateTime(r.requestedAt || r.requested_at)}</td>
                    <td className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        className="nursing-secondary-btn"
                        onClick={() => {
                          setCrossmatchForm((f) => ({ ...f, patientId: r.patientId || r.patient_id }));
                          setModal("crossmatch");
                        }}
                      >
                        Crossmatch
                      </button>
                      <button
                        type="button"
                        className="nursing-secondary-btn"
                        onClick={() => {
                          setReserveForm((f) => ({
                            ...f,
                            requestId: r.requestId || r.id,
                            patientId: r.patientId || r.patient_id,
                            patientBloodGroup: r.bloodGroup && r.bloodGroup !== "UNSPECIFIED" ? r.bloodGroup : "O+",
                          }));
                          setModal("reserveProduct");
                        }}
                      >
                        Reserve
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: Issue & Transfusion */}
      {activeTab === "transfusion" && (
        <div className="bloodbank-tab-panel">
          <div className="flex justify-between items-center mb-3 bloodbank-section-toolbar">
            <h3 className="font-semibold text-base">Chain-of-Custody Issue & Bedside Transfusion</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="nursing-action-btn" onClick={() => setModal("issueBlood")}>
                <Barcode size={14} /> Issue Blood
              </button>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("verifyTransfusion")}>
                <ShieldCheck size={14} /> 2-Person Verify
              </button>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("transfusion")}>
                <Heart size={14} /> Start Transfusion
              </button>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("returnBlood")}>
                ↩ Return Unused Unit
              </button>
              <button type="button" className="nursing-action-btn bg-red-700 hover:bg-red-800" onClick={() => setModal("reaction")}>
                <AlertTriangle size={14} /> Report Reaction
              </button>
            </div>
          </div>

          <div className="mb-4">
            <h4 className="font-semibold text-sm mb-2">Issued Blood Units (Chain of Custody)</h4>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Blood Group</th>
                  <th>Units Issued</th>
                  <th>Destination Ward</th>
                  <th>Issued At</th>
                </tr>
              </thead>
              <tbody>
                {issues.length === 0 ? (
                  <tr><td colSpan={5} className="pv-empty">No blood units issued recently.</td></tr>
                ) : (
                  issues.map((it, i) => (
                    <tr key={it.id || i}>
                      <td className="pv-name">{it.patientId}</td>
                      <td><strong>{it.bloodGroup}</strong></td>
                      <td>{it.unitsIssued} unit(s)</td>
                      <td>{it.ward || "Inpatient Ward"}</td>
                      <td>{formatDateTime(it.issuedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2 text-green-700">Bedside Transfusion Observations</h4>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Unit Number</th>
                  <th>Started At</th>
                  <th>Vitals at Onset</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transfusions.length === 0 ? (
                  <tr><td colSpan={5} className="pv-empty">No transfusions currently logged.</td></tr>
                ) : (
                  transfusions.map((tr, i) => (
                    <tr key={tr.transfusionId || i}>
                      <td>{tr.patientId}</td>
                      <td><strong>{tr.unitNumber || tr.componentId || "BU-10492"}</strong></td>
                      <td>{formatDateTime(tr.startedAt)}</td>
                      <td>{tr.bpStart ? `BP: ${tr.bpStart} | T: ${tr.temperatureStart}°C` : "Vitals tracked"}</td>
                      <td className="flex flex-wrap items-center gap-1">
                        <span className="pv-badge is-success">[{tr.status || "STARTED"}]</span>
                        {tr.transfusionId && tr.status !== "COMPLETED" && (
                          <>
                            <button
                              type="button"
                              className="nursing-secondary-btn"
                              onClick={() => {
                                setObsForm((f) => ({ ...f, transfusionId: tr.transfusionId }));
                                setModal("transfusionObs");
                              }}
                            >
                              + Vitals
                            </button>
                            <button
                              type="button"
                              className="nursing-action-btn"
                              onClick={async () => {
                                await api.patch(`/blood-bank/transfusion/${tr.transfusionId}/status`, { status: "COMPLETED" });
                                showToast(`Transfusion ${tr.transfusionId} completed.`);
                                await loadData();
                              }}
                            >
                              Complete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Haemovigilance & Lookback */}
      {activeTab === "quality" && (
        <div className="bloodbank-tab-panel">
          <div className="flex justify-between items-center mb-3 bloodbank-section-toolbar">
            <h3 className="font-semibold text-base text-red-700 flex items-center gap-2">
              <ShieldAlert size={18} /> Transfusion Adverse Reactions & Haemovigilance
            </h3>
            <button type="button" className="nursing-action-btn bg-red-700" onClick={() => setModal("reaction")}>
              <Plus size={14} /> Log Reaction
            </button>
          </div>

          <table className="pv-table mb-6">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Unit ID</th>
                <th>Reaction Type</th>
                <th>Onset</th>
                <th>Symptoms & Action</th>
                <th>Outcome</th>
              </tr>
            </thead>
            <tbody>
              {reactions.length === 0 ? (
                <tr><td colSpan={6} className="pv-empty">No transfusion adverse reactions reported.</td></tr>
              ) : (
                reactions.map((rx, i) => (
                  <tr key={rx.reactionId || i}>
                    <td>{rx.patientId}</td>
                    <td><strong>{rx.unitNumber || rx.componentId || "BU-10492"}</strong></td>
                    <td><span className="pv-badge is-danger">{rx.reactionType}</span></td>
                    <td>{formatDateTime(rx.onsetTime)}</td>
                    <td>{rx.symptoms} — {rx.treatmentGiven || rx.actionTaken}</td>
                    <td className="flex items-center gap-1">
                      <span className="pv-badge is-warning">[{rx.investigationStatus || rx.outcome || "INVESTIGATING"}]</span>
                      {rx.reactionId && rx.investigationStatus !== "COMPLETED" && (
                        <button
                          type="button"
                          className="nursing-secondary-btn"
                          onClick={() => {
                            setInvestigateForm({
                              reactionId: rx.reactionId,
                              finalClassification: rx.reactionType || "FEBRILE_NON_HEMOLYTIC",
                              investigationFindings: "",
                              outcome: "RESOLVED",
                            });
                            setModal("investigateReaction");
                          }}
                        >
                          Investigate
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Look-back search tool */}
          <div className="border border-border rounded-lg p-4 bg-muted/20">
            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <History size={16} /> Automated Donor Look-Back & Lineage Trace
            </h4>
            <p className="text-xs text-muted-foreground mb-3">
              Traces all donations, separated components, and recipients linked to a reactive or adverse unit.
            </p>
            <div className="flex flex-wrap gap-2 mb-3">
              <input
                className="border border-border px-3 py-1.5 text-sm w-60"
                placeholder="Donor ID..."
                value={lookbackQuery.donorId}
                onChange={(e) => setLookbackQuery({ ...lookbackQuery, donorId: e.target.value })}
              />
              <input
                className="border border-border px-3 py-1.5 text-sm w-60"
                placeholder="Component / Unit Barcode..."
                value={lookbackQuery.bloodGroup}
                onChange={(e) => setLookbackQuery({ ...lookbackQuery, bloodGroup: e.target.value })}
              />
              <button type="button" className="nursing-action-btn" onClick={executeLookback}>
                Trace Forward / Reverse Lineage
              </button>
              <button type="button" className="nursing-secondary-btn text-red-700" onClick={() => setModal("recallProducts")}>
                Initiate Recall
              </button>
            </div>
            {lookbackResult && (
              <div className="text-xs bg-white p-3 border border-border space-y-1">
                <p><strong>Donations Traced:</strong> {lookbackResult.donations?.length ?? 0} · <strong>Components:</strong> {lookbackResult.components?.length ?? 0}</p>
                <p><strong>Issues Traced:</strong> {lookbackResult.issues?.length ?? 0} · <strong>Transfusions:</strong> {lookbackResult.transfusions?.length ?? 0} · <strong>Reactions:</strong> {lookbackResult.reactions?.length ?? 0}</p>
                <p><strong>Recalls Matching Scope:</strong> {lookbackResult.recalls?.length ?? 0}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALS */}
      {modal ? (
        <StagedFormModal
          open={Boolean(modal)}
          onClose={() => setModal("")}
          moduleTitle="Blood Bank"
          moduleSubtitle="Vein-to-vein safety workflow"
          stages={[
            { key: "registerDonor", title: "Register Donor", subtitle: "Screening & vitals" },
            { key: "recordDonation", title: "Donation", subtitle: "Collect & barcode" },
            { key: "deferral", title: "Deferral", subtitle: "Temporary / perm." },
            { key: "donationTesting", title: "TTI Testing", subtitle: "Grouping & ELISA" },
            { key: "splitComponents", title: "Split Units", subtitle: "RBC / FFP / PLT" },
            { key: "temperature", title: "Cold Chain", subtitle: "Fridge temp log" },
            { key: "newRequest", title: "Blood Request", subtitle: "Clinical order" },
            { key: "crossmatch", title: "Crossmatch", subtitle: "Compatibility" },
            { key: "reserveProduct", title: "Reserve Unit", subtitle: "Hold window" },
            { key: "emergencyRelease", title: "STAT Release", subtitle: "Uncrossmatched O-" },
            { key: "issueBlood", title: "Issue Blood", subtitle: "Release unit" },
            { key: "verifyTransfusion", title: "Bedside Check", subtitle: "Dual verifier" },
            { key: "transfusion", title: "Transfusion", subtitle: "Start / track" },
            { key: "transfusionObs", title: "Vitals Obs", subtitle: "15-min checks" },
            { key: "returnBlood", title: "Return Unit", subtitle: "Unused blood" },
            { key: "reaction", title: "Reaction", subtitle: "Adverse event" },
            { key: "investigateReaction", title: "Investigation", subtitle: "Haemovigilance" },
            { key: "recallProducts", title: "Product Recall", subtitle: "Quarantine lot" },
            { key: "config", title: "Policy Config", subtitle: "SLAs & tariffs" },
          ]}
          activeStage={modal}
          onStageChange={(stage) => setModal(stage)}
          heading={
            modal === "registerDonor" ? "Register Blood Donor"
              : modal === "recordDonation" ? "Record Donation Session"
              : modal === "newRequest" ? "New Blood Request"
              : modal === "crossmatch" ? "Compatibility Crossmatch"
              : modal === "issueBlood" ? "Issue Blood Component"
              : modal === "temperature" ? "Cold-Chain Temperature Log"
              : modal === "emergencyRelease" ? "Emergency Uncrossmatched Release (STAT)"
              : modal === "deferral" ? "Donor Deferral"
              : modal === "transfusion" ? "Start Transfusion"
              : modal === "reaction" ? "Report Transfusion Reaction"
              : modal === "donationTesting" ? "Infectious Disease & Grouping Testing"
              : modal === "splitComponents" ? "Component Separation"
              : modal === "reserveProduct" ? "Reserve Compatible Product"
              : modal === "verifyTransfusion" ? "Bedside Pre-Transfusion Verification"
              : modal === "transfusionObs" ? "Transfusion Monitoring Observation"
              : modal === "returnBlood" ? "Return Unused Blood Product"
              : modal === "recallProducts" ? "Recall Blood Products"
              : modal === "investigateReaction" ? "Investigate Adverse Reaction"
              : "Blood Bank Policy & SLAs"
          }
          banner={{
            label: "BLOOD BANK",
            title: massCasualtyActive ? "MASS CASUALTY ACTIVE" : `${stats.totalUnits} units in stock`,
            line: `${stats.statReqs} STAT/Urgent requests`,
            chip: modal === "emergencyRelease" || modal === "reaction" || modal === "recallProducts" ? "URGENT" : "READY",
            chipTone: modal === "emergencyRelease" || modal === "reaction" || modal === "recallProducts" ? "bad" : "ok",
          }}
          hideFooter
        >
      {modal === "registerDonor" && (
        <form className="bloodbank-staged-form" onSubmit={handleRegisterDonor}>
            <div className="nursing-form-grid">
              <label><span>First Name</span><input required value={donorForm.firstName} onChange={(e) => setDonorForm({ ...donorForm, firstName: e.target.value })} /></label>
              <label><span>Last Name</span><input required value={donorForm.lastName} onChange={(e) => setDonorForm({ ...donorForm, lastName: e.target.value })} /></label>
              <label><span>Blood Group</span>
                <select value={donorForm.bloodGroup} onChange={(e) => setDonorForm({ ...donorForm, bloodGroup: e.target.value })}>
                  {["O_POSITIVE", "O_NEGATIVE", "A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE"].map((g) => (
                    <option key={g} value={g}>{g.replace("_", " ")}</option>
                  ))}
                </select>
              </label>
              <label><span>Phone</span><input required value={donorForm.phone} onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })} /></label>
              <label><span>National ID / Passport</span><input value={donorForm.nationalId} onChange={(e) => setDonorForm({ ...donorForm, nationalId: e.target.value })} /></label>
              <label><span>Hb Level (g/dL, min 12.5)</span><input type="number" step="0.1" required value={donorForm.hbLevel} onChange={(e) => setDonorForm({ ...donorForm, hbLevel: e.target.value })} /></label>
              <label><span>Weight (kg, min 50)</span><input type="number" step="0.5" required value={donorForm.weightKg} onChange={(e) => setDonorForm({ ...donorForm, weightKg: e.target.value })} /></label>
              <label><span>BP Systolic (90-180)</span><input type="number" required value={donorForm.systolicBp} onChange={(e) => setDonorForm({ ...donorForm, systolicBp: e.target.value })} /></label>
              <label><span>BP Diastolic (50-110)</span><input type="number" required value={donorForm.diastolicBp} onChange={(e) => setDonorForm({ ...donorForm, diastolicBp: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Donor"}</button>
            </div>
          </form>
      )}

      {modal === "recordDonation" && (
        <form className="bloodbank-staged-form" onSubmit={handleRecordDonation}>
            <div className="nursing-form-grid">
              <label className="wide"><span>Registered Donor</span>
                <select required value={donationForm.donorId} onChange={(e) => setDonationForm({ ...donationForm, donorId: e.target.value })}>
                  <option value="">Select donor</option>
                  {donors.map((d) => (
                    <option key={d.id} value={d.id}>{d.firstName} {d.lastName} ({d.bloodGroup})</option>
                  ))}
                </select>
              </label>
              <label><span>Bag Number / Barcode</span><input required value={donationForm.bagNumber} onChange={(e) => setDonationForm({ ...donationForm, bagNumber: e.target.value })} placeholder="BAG-2026-0041" /></label>
              <label><span>Units Collected</span><input type="number" min="1" max="2" value={donationForm.unitsCollected} onChange={(e) => setDonationForm({ ...donationForm, unitsCollected: e.target.value })} /></label>
              <label><span>Component Initialized</span>
                <select value={donationForm.componentType} onChange={(e) => setDonationForm({ ...donationForm, componentType: e.target.value })}>
                  <option value="WHOLE_BLOOD">Whole Blood</option>
                  <option value="PACKED_RBC">Packed Red Blood Cells (PRBC)</option>
                  <option value="PLATELETS">Platelets</option>
                  <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP)</option>
                  <option value="CRYOPRECIPITATE">Cryoprecipitate</option>
                </select>
              </label>
              <label className="wide flex items-center gap-2 py-2">
                <input type="checkbox" checked={donationForm.screeningPassed} onChange={(e) => setDonationForm({ ...donationForm, screeningPassed: e.target.checked })} />
                <span>Mandatory infectious screening (HIV, HBV, HCV, Syphilis, Malaria) verified NON-REACTIVE</span>
              </label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Record Donation"}</button>
            </div>
          </form>
      )}

      {modal === "newRequest" && (
        <form className="bloodbank-staged-form" onSubmit={handleCreateRequest}>
            <div className="nursing-form-grid">
              <label><span>Patient ID / MRN</span><input required value={requestForm.patientId} onChange={(e) => setRequestForm({ ...requestForm, patientId: e.target.value })} /></label>
              <label><span>Urgency</span>
                <select value={requestForm.urgency} onChange={(e) => setRequestForm({ ...requestForm, urgency: e.target.value })}>
                  <option value="ROUTINE">Routine (within 24h)</option>
                  <option value="URGENT">Urgent (within 4h)</option>
                  <option value="STAT">STAT (within 60m)</option>
                  <option value="EMERGENCY">Emergency (Immediate)</option>
                </select>
              </label>
              <label><span>Product Type</span>
                <select value={requestForm.productType} onChange={(e) => setRequestForm({ ...requestForm, productType: e.target.value })}>
                  <option value="WHOLE_BLOOD">Whole Blood</option>
                  <option value="PACKED_RBC">Packed Red Blood Cells</option>
                  <option value="PLATELETS">Platelets</option>
                  <option value="FRESH_FROZEN_PLASMA">FFP</option>
                  <option value="CRYOPRECIPITATE">Cryoprecipitate</option>
                </select>
              </label>
              <label><span>Units Requested</span><input type="number" min="1" max="10" value={requestForm.unitsRequested} onChange={(e) => setRequestForm({ ...requestForm, unitsRequested: e.target.value })} /></label>
              <label className="wide"><span>Clinical Indication</span><textarea required value={requestForm.indication} onChange={(e) => setRequestForm({ ...requestForm, indication: e.target.value })} placeholder="Severe acute anaemia, intraoperative blood loss..." /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Submitting..." : "Submit Request"}</button>
            </div>
          </form>
      )}

      {modal === "crossmatch" && (
        <form className="bloodbank-staged-form" onSubmit={handleCrossmatch}>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={crossmatchForm.patientId} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, patientId: e.target.value })} /></label>
              <label><span>Unit Barcode</span><input required value={crossmatchForm.unitNumber} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, unitNumber: e.target.value })} placeholder="BAG-0091" /></label>
              <label><span>Technique</span><input value={crossmatchForm.technique} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, technique: e.target.value })} /></label>
              <label><span>Result</span>
                <select value={crossmatchForm.result} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, result: e.target.value })}>
                  <option value="COMPATIBLE">Compatible (Proceed with Hold)</option>
                  <option value="INCOMPATIBLE">Incompatible (Do Not Issue)</option>
                </select>
              </label>
              <label><span>Hold Reservation Duration</span>
                <select value={crossmatchForm.reservedHours} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, reservedHours: e.target.value })}>
                  <option value="24">24 Hours (Standard)</option>
                  <option value="48">48 Hours</option>
                  <option value="72">72 Hours</option>
                </select>
              </label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Crossmatch"}</button>
            </div>
          </form>
      )}

      {modal === "issueBlood" && (
        <form className="bloodbank-staged-form" onSubmit={handleIssueBlood}>
            <div className="nursing-form-grid">
              <label><span>Patient ID / Barcode</span><input required value={issueForm.patientId} onChange={(e) => setIssueForm({ ...issueForm, patientId: e.target.value })} /></label>
              <label><span>Unit Barcode Scan</span><input required value={issueForm.unitBarcode} onChange={(e) => setIssueForm({ ...issueForm, unitBarcode: e.target.value })} placeholder="Scan unit barcode" /></label>
              <label><span>Blood Group</span>
                <select value={issueForm.bloodGroup} onChange={(e) => setIssueForm({ ...issueForm, bloodGroup: e.target.value })}>
                  {["O_POSITIVE", "O_NEGATIVE", "A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE"].map((g) => (
                    <option key={g} value={g}>{g.replace("_", " ")}</option>
                  ))}
                </select>
              </label>
              <label><span>Destination Ward</span><input required value={issueForm.ward} onChange={(e) => setIssueForm({ ...issueForm, ward: e.target.value })} /></label>
              <label className="wide"><span>Receiving Staff Name</span><input required value={issueForm.receivingStaff} onChange={(e) => setIssueForm({ ...issueForm, receivingStaff: e.target.value })} placeholder="Nurse / Clinician Name" /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Issuing..." : "Confirm & Issue"}</button>
            </div>
          </form>
      )}

      {modal === "temperature" && (
        <form className="bloodbank-staged-form" onSubmit={handleTemperature}>
            <div className="nursing-form-grid">
              <label><span>Equipment</span><input value={temperatureForm.equipmentName} onChange={(e) => setTemperatureForm({ ...temperatureForm, equipmentName: e.target.value })} /></label>
              <label><span>Temperature Reading (°C)</span><input type="number" step="0.1" required value={temperatureForm.temperatureCelsius} onChange={(e) => setTemperatureForm({ ...temperatureForm, temperatureCelsius: e.target.value })} /></label>
              <label><span>Min Threshold (°C)</span><input type="number" step="0.1" value={temperatureForm.minAllowed} onChange={(e) => setTemperatureForm({ ...temperatureForm, minAllowed: e.target.value })} /></label>
              <label><span>Max Threshold (°C)</span><input type="number" step="0.1" value={temperatureForm.maxAllowed} onChange={(e) => setTemperatureForm({ ...temperatureForm, maxAllowed: e.target.value })} /></label>
              <label className="wide"><span>Notes / Excursion Corrective Action</span><textarea value={temperatureForm.notes} onChange={(e) => setTemperatureForm({ ...temperatureForm, notes: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Reading"}</button>
            </div>
          </form>
      )}

      {modal === "emergencyRelease" && (
        <form className="bloodbank-staged-form" onSubmit={handleEmergencyRelease}>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={emergencyReleaseForm.patientId} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, patientId: e.target.value })} /></label>
              <label><span>Blood Group</span>
                <select value={emergencyReleaseForm.bloodGroup} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, bloodGroup: e.target.value })}>
                  <option value="O_NEGATIVE">O Negative (Universal RBC Donor)</option>
                  <option value="O_POSITIVE">O Positive</option>
                </select>
              </label>
              <label><span>Units</span><input type="number" min="1" max="4" value={emergencyReleaseForm.units} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, units: e.target.value })} /></label>
              <label><span>Authorizing Clinician</span><input required value={emergencyReleaseForm.approvingClinician} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, approvingClinician: e.target.value })} placeholder="Dr. Name" /></label>
              <label className="wide"><span>Emergency Clinical Justification</span><textarea required value={emergencyReleaseForm.emergencyJustification} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, emergencyJustification: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" style={{ background: "#dc2626" }} disabled={saving}>{saving ? "Releasing..." : "Authorize Emergency Release"}</button>
            </div>
          </form>
      )}

      {modal === "deferral" && (
        <form className="bloodbank-staged-form" onSubmit={handleDonorDeferral}>
            <div className="nursing-form-grid">
              <label className="wide"><span>Donor</span>
                <select required value={deferralForm.donorId} onChange={(e) => setDeferralForm({ ...deferralForm, donorId: e.target.value })}>
                  <option value="">Select donor</option>
                  {donors.map((d) => (
                    <option key={d.id} value={d.id}>{d.firstName} {d.lastName}</option>
                  ))}
                </select>
              </label>
              <label><span>Deferral Type</span>
                <select value={deferralForm.deferralType} onChange={(e) => setDeferralForm({ ...deferralForm, deferralType: e.target.value })}>
                  <option value="TEMPORARY">Temporary</option>
                  <option value="PERMANENT">Permanent</option>
                </select>
              </label>
              <label><span>Deferral Until (if temporary)</span><input type="date" value={deferralForm.deferralUntil} onChange={(e) => setDeferralForm({ ...deferralForm, deferralUntil: e.target.value })} /></label>
              <label className="wide"><span>Reason</span><input required value={deferralForm.deferralReason} onChange={(e) => setDeferralForm({ ...deferralForm, deferralReason: e.target.value })} placeholder="Low haemoglobin, recent travel, medical condition..." /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Record Deferral"}</button>
            </div>
          </form>
      )}

      {modal === "transfusion" && (
        <form className="bloodbank-staged-form" onSubmit={handleTransfusion}>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={transfusionForm.patientId} onChange={(e) => setTransfusionForm({ ...transfusionForm, patientId: e.target.value })} /></label>
              <label><span>Unit Number</span><input required value={transfusionForm.unitNumber} onChange={(e) => setTransfusionForm({ ...transfusionForm, unitNumber: e.target.value })} /></label>
              <label><span>BP at Start</span><input value={transfusionForm.bpStart} onChange={(e) => setTransfusionForm({ ...transfusionForm, bpStart: e.target.value })} /></label>
              <label><span>Temp at Start (°C)</span><input value={transfusionForm.temperatureStart} onChange={(e) => setTransfusionForm({ ...transfusionForm, temperatureStart: e.target.value })} /></label>
              <label className="wide"><span>Clinical Notes</span><textarea value={transfusionForm.notes} onChange={(e) => setTransfusionForm({ ...transfusionForm, notes: e.target.value })} placeholder="Infusion running at 2 mL/min for first 15m..." /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Transfusion"}</button>
            </div>
          </form>
      )}

      {modal === "reaction" && (
        <form className="bloodbank-staged-form" onSubmit={handleReaction}>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={reactionForm.patientId} onChange={(e) => setReactionForm({ ...reactionForm, patientId: e.target.value })} /></label>
              <label><span>Unit Number</span><input required value={reactionForm.unitNumber} onChange={(e) => setReactionForm({ ...reactionForm, unitNumber: e.target.value })} /></label>
              <label><span>Reaction Classification</span>
                <select value={reactionForm.reactionType} onChange={(e) => setReactionForm({ ...reactionForm, reactionType: e.target.value })}>
                  <option value="FEBRILE_NON_HEMOLYTIC">Febrile Non-Hemolytic</option>
                  <option value="ALLERGIC_URTICARIAL">Allergic / Urticarial</option>
                  <option value="ACUTE_HEMOLYTIC">Acute Hemolytic</option>
                  <option value="ANAPHYLACTIC">Anaphylactic</option>
                  <option value="TRALI">Transfusion-Related Acute Lung Injury (TRALI)</option>
                  <option value="TACO">Transfusion-Associated Circulatory Overload (TACO)</option>
                  <option value="BACTERIAL_SEPSIS">Bacterial Sepsis / Contamination</option>
                </select>
              </label>
              <label><span>Transfusion Stopped Immediately</span>
                <select value={reactionForm.transfusionStopped ? "YES" : "NO"} onChange={(e) => setReactionForm({ ...reactionForm, transfusionStopped: e.target.value === "YES" })}>
                  <option value="YES">Yes, immediately clamped</option>
                  <option value="NO">No</option>
                </select>
              </label>
              <label className="wide"><span>Symptoms Observed</span><textarea required value={reactionForm.symptoms} onChange={(e) => setReactionForm({ ...reactionForm, symptoms: e.target.value })} /></label>
              <label className="wide"><span>Treatment Given</span><textarea required value={reactionForm.treatmentGiven} onChange={(e) => setReactionForm({ ...reactionForm, treatmentGiven: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" style={{ background: "#dc2626" }} disabled={saving}>{saving ? "Submitting..." : "Submit Reaction Report"}</button>
            </div>
          </form>
      )}

      {modal === "donationTesting" && (
        <form className="bloodbank-staged-form" onSubmit={handleRecordTesting}>
            <div className="nursing-form-grid">
              <label><span>Donation ID *</span><input required value={testingForm.donationId} onChange={(e) => setTestingForm({ ...testingForm, donationId: e.target.value })} /></label>
              <label><span>Confirmed ABO/Rh</span>
                <select value={testingForm.confirmedBloodGroup} onChange={(e) => setTestingForm({ ...testingForm, confirmedBloodGroup: e.target.value })}>
                  {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </label>
              {(["HIV", "HEPATITIS_B", "HEPATITIS_C", "SYPHILIS", "MALARIA"] as const).map((m) => (
                <label key={m}><span>{m}</span>
                  <select value={(testingForm as any)[m]} onChange={(e) => setTestingForm({ ...testingForm, [m]: e.target.value })}>
                    <option value="NON_REACTIVE">NON_REACTIVE</option>
                    <option value="REACTIVE">REACTIVE</option>
                  </select>
                </label>
              ))}
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Save Testing</button>
            </div>
          </form>
      )}

      {modal === "splitComponents" && (
        <form className="bloodbank-staged-form" onSubmit={handleProcessComponents}>
            <div className="nursing-form-grid">
              <label><span>Source Donation ID *</span><input required value={splitForm.donationId} onChange={(e) => setSplitForm({ ...splitForm, donationId: e.target.value })} /></label>
              <label><span>Component Category</span>
                <select value={splitForm.componentType} onChange={(e) => setSplitForm({ ...splitForm, componentType: e.target.value })}>
                  <option value="RBC">Packed RBC</option>
                  <option value="PLASMA">Fresh Frozen Plasma (FFP)</option>
                  <option value="PLATELETS">Platelets</option>
                  <option value="CRYOPRECIPITATE">Cryoprecipitate</option>
                  <option value="WHOLE_BLOOD">Whole Blood</option>
                </select>
              </label>
              <label><span>Storage Location</span><input value={splitForm.storageLocation} onChange={(e) => setSplitForm({ ...splitForm, storageLocation: e.target.value })} /></label>
              <label><span>Volume (mL)</span><input type="number" value={splitForm.volumeMl} onChange={(e) => setSplitForm({ ...splitForm, volumeMl: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Create Component</button>
            </div>
          </form>
      )}

      {modal === "reserveProduct" && (
        <form className="bloodbank-staged-form" onSubmit={handleReserveProduct}>
            <div className="nursing-form-grid">
              <label><span>Request ID</span><input value={reserveForm.requestId} onChange={(e) => setReserveForm({ ...reserveForm, requestId: e.target.value })} /></label>
              <label><span>Patient ID *</span><input required value={reserveForm.patientId} onChange={(e) => setReserveForm({ ...reserveForm, patientId: e.target.value })} /></label>
              <label><span>Component / Unit ID *</span><input required value={reserveForm.componentId} onChange={(e) => setReserveForm({ ...reserveForm, componentId: e.target.value })} /></label>
              <label><span>Patient Blood Group</span>
                <select value={reserveForm.patientBloodGroup} onChange={(e) => setReserveForm({ ...reserveForm, patientBloodGroup: e.target.value })}>
                  {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Reserve Unit</button>
            </div>
          </form>
      )}

      {modal === "verifyTransfusion" && (
        <form className="bloodbank-staged-form" onSubmit={handlePreTransfusionVerify}>
            <div className="nursing-form-grid">
              <label><span>Patient ID *</span><input required value={verifyForm.patientId} onChange={(e) => setVerifyForm({ ...verifyForm, patientId: e.target.value })} /></label>
              <label><span>Component / Unit Number *</span><input required value={verifyForm.componentId} onChange={(e) => setVerifyForm({ ...verifyForm, componentId: e.target.value })} /></label>
              <label><span>Primary Verifier ID *</span><input required value={verifyForm.primaryVerifierId} onChange={(e) => setVerifyForm({ ...verifyForm, primaryVerifierId: e.target.value })} /></label>
              <label><span>Independent 2nd Verifier ID *</span><input required value={verifyForm.secondaryVerifierId} onChange={(e) => setVerifyForm({ ...verifyForm, secondaryVerifierId: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Confirm Dual Verification</button>
            </div>
          </form>
      )}

      {modal === "transfusionObs" && (
        <form className="bloodbank-staged-form" onSubmit={handleAddObservation}>
            <div className="nursing-form-grid">
              <label><span>Stage</span>
                <select value={obsForm.stage} onChange={(e) => setObsForm({ ...obsForm, stage: e.target.value })}>
                  <option value="15_MIN">15 Minutes Check</option>
                  <option value="30_MIN">30 Minutes Check</option>
                  <option value="HOURLY">Hourly Check</option>
                  <option value="POST_TRANSFUSION">Post-Transfusion Check</option>
                </select>
              </label>
              <label><span>Temp (°C)</span><input type="number" step="0.1" value={obsForm.temperatureC} onChange={(e) => setObsForm({ ...obsForm, temperatureC: e.target.value })} /></label>
              <label><span>BP (mmHg)</span><input value={obsForm.bp} onChange={(e) => setObsForm({ ...obsForm, bp: e.target.value })} /></label>
              <label><span>Pulse (bpm)</span><input type="number" value={obsForm.pulseBpm} onChange={(e) => setObsForm({ ...obsForm, pulseBpm: e.target.value })} /></label>
              <label><span>SpO2 (%)</span><input type="number" value={obsForm.spo2Percent} onChange={(e) => setObsForm({ ...obsForm, spo2Percent: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={obsForm.notes} onChange={(e) => setObsForm({ ...obsForm, notes: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Append Observation</button>
            </div>
          </form>
      )}

      {modal === "returnBlood" && (
        <form className="bloodbank-staged-form" onSubmit={handleReturnProduct}>
            <div className="nursing-form-grid">
              <label><span>Component / Unit Number *</span><input required value={returnForm.componentId} onChange={(e) => setReturnForm({ ...returnForm, componentId: e.target.value })} /></label>
              <label><span>Returning Dept</span><input value={returnForm.returningDepartment} onChange={(e) => setReturnForm({ ...returnForm, returningDepartment: e.target.value })} /></label>
              <label className="wide"><span>Reason & Transport History *</span><textarea required value={returnForm.reason} onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Submit Return (Pending QA)</button>
            </div>
          </form>
      )}

      {modal === "recallProducts" && (
        <form className="bloodbank-staged-form" onSubmit={handleRecallProducts}>
            <div className="nursing-form-grid">
              <label><span>Component / Unit ID</span><input value={recallForm.componentId} onChange={(e) => setRecallForm({ ...recallForm, componentId: e.target.value })} /></label>
              <label><span>Donation ID</span><input value={recallForm.donationId} onChange={(e) => setRecallForm({ ...recallForm, donationId: e.target.value })} /></label>
              <label><span>Donor ID</span><input value={recallForm.donorId} onChange={(e) => setRecallForm({ ...recallForm, donorId: e.target.value })} /></label>
              <label className="wide"><span>Recall Reason *</span><textarea required value={recallForm.reason} onChange={(e) => setRecallForm({ ...recallForm, reason: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" style={{ background: "#dc2626" }} disabled={saving}>Execute Recall & Block Issue</button>
            </div>
          </form>
      )}

      {modal === "investigateReaction" && (
        <form className="bloodbank-staged-form" onSubmit={handleInvestigateReaction}>
            <div className="nursing-form-grid">
              <label><span>Final Classification</span><input required value={investigateForm.finalClassification} onChange={(e) => setInvestigateForm({ ...investigateForm, finalClassification: e.target.value })} /></label>
              <label><span>Outcome</span><input required value={investigateForm.outcome} onChange={(e) => setInvestigateForm({ ...investigateForm, outcome: e.target.value })} /></label>
              <label className="wide"><span>Laboratory & Clinical Findings *</span><textarea required value={investigateForm.investigationFindings} onChange={(e) => setInvestigateForm({ ...investigateForm, investigationFindings: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Finalize Investigation</button>
            </div>
          </form>
      )}

      {modal === "config" && (
        <form className="bloodbank-staged-form" onSubmit={handleSaveConfig}>
            <div className="nursing-form-grid">
              <label><span>Default Reservation Hours</span><input type="number" value={configForm.defaultReservationHours} onChange={(e) => setConfigForm({ ...configForm, defaultReservationHours: e.target.value })} /></label>
              <label><span>Crossmatch Validity Hours</span><input type="number" value={configForm.crossmatchValidityHours} onChange={(e) => setConfigForm({ ...configForm, crossmatchValidityHours: e.target.value })} /></label>
              <label><span>Donor Min Hb (g/dL)</span><input type="number" step="0.1" value={configForm.minHbLevel} onChange={(e) => setConfigForm({ ...configForm, minHbLevel: e.target.value })} /></label>
              <label><span>Donor Min Interval (Days)</span><input type="number" value={configForm.minIntervalDays} onChange={(e) => setConfigForm({ ...configForm, minIntervalDays: e.target.value })} /></label>
              <label className="wide flex items-center gap-2">
                <input type="checkbox" checked={configForm.requireIndependentDoubleCheck} onChange={(e) => setConfigForm({ ...configForm, requireIndependentDoubleCheck: e.target.checked })} />
                <span>Require two distinct authorized verifiers prior to transfusion start</span>
              </label>
              <label><span>Crossmatch Tariff (KES)</span><input type="number" placeholder="Optional ChargeMaster sync" value={configForm.crossmatchFee} onChange={(e) => setConfigForm({ ...configForm, crossmatchFee: e.target.value })} /></label>
              <label><span>Packed RBC Tariff (KES)</span><input type="number" placeholder="Optional ChargeMaster sync" value={configForm.rbcFee} onChange={(e) => setConfigForm({ ...configForm, rbcFee: e.target.value })} /></label>
              <label><span>Plasma FFP Tariff (KES)</span><input type="number" placeholder="Optional ChargeMaster sync" value={configForm.plasmaFee} onChange={(e) => setConfigForm({ ...configForm, plasmaFee: e.target.value })} /></label>
              <label><span>Transfusion Admin Tariff (KES)</span><input type="number" placeholder="Optional ChargeMaster sync" value={configForm.transfusionAdminFee} onChange={(e) => setConfigForm({ ...configForm, transfusionAdminFee: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>Save Policy Config</button>
            </div>
          </form>
      )}

        </StagedFormModal>
      ) : null}

      {waitingListOpen ? (
        <div className="module-form-overlay" role="dialog" aria-modal="true" aria-labelledby="bloodbank-waiting-title">
          <section className="module-form-panel module-form-modal">
            <div className="module-form-header">
              <div>
                <p className="module-form-kicker">BLOOD BANK QUEUE</p>
                <h3 id="bloodbank-waiting-title" className="module-form-title">Waiting List</h3>
              </div>
              <button type="button" className="module-form-close" onClick={() => setWaitingListOpen(false)} aria-label="Close waiting list">×</button>
            </div>
            <div className="module-form-body">
              <p className="pv-subtitle">Patients currently queued for Blood Bank services.</p>
              <div className="pv-table-wrap">
                <table className="pv-table">
                  <thead><tr><th>Token</th><th>Patient</th><th>Priority</th><th>Queued</th><th>Status</th></tr></thead>
                  <tbody>
                    {waitingListLoading ? (
                      <tr><td colSpan={5} className="pv-empty">Loading Blood Bank waiting list...</td></tr>
                    ) : waitingListRows.length === 0 ? (
                      <tr><td colSpan={5} className="pv-empty">No patients are waiting in the Blood Bank queue.</td></tr>
                    ) : (
                      waitingListRows.map((row, index) => (
                        <tr key={row.tokenId || row.id || `${row.patientId}-${index}`}>
                          <td>{row.tokenNumber || "-"}</td>
                          <td>{row.patientName || row.name || row.patientCode || row.patientId || "Unnamed patient"}</td>
                          <td>{row.priority || "ROUTINE"}</td>
                          <td>{row.issuedAt ? formatDateTime(row.issuedAt) : "-"}</td>
                          <td>{row.status || "WAITING"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setWaitingListOpen(false)}>Close</button>
              <button type="button" className="form-btn form-btn-primary" onClick={() => void loadWaitingList()} disabled={waitingListLoading}>Refresh</button>
            </div>
          </section>
        </div>
      ) : null}
      {showOrdersWorklist && (
        <OrderInbox
          destinationModule="BLOOD_BANK"
          onClose={() => setShowOrdersWorklist(false)}
        />
      )}
    </div>
  );
}
