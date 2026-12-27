import React, { useEffect, useMemo, useState } from "react";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { OrderInbox } from "../components/layout/OrderInbox";
import { OpdWorkflowFormsModal, type OpdModal } from "../components/opd/OpdWorkflowFormsModal";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";

const CHECKED_IN_STATES_KEY = "hmis_patient_module_states";

const ICD_HINTS = [
  { code: "J18.1", label: "Lobar pneumonia, unspecified", terms: ["pneumon", "consolidation", "productive cough", "fever"] },
  { code: "J45.9", label: "Asthma, unspecified", terms: ["asthma", "wheeze", "shortness of breath"] },
  { code: "I10", label: "Essential hypertension", terms: ["hypertension", "high blood pressure", "bp"] },
  { code: "E11.9", label: "Type 2 diabetes mellitus without complications", terms: ["diabetes", "glucose", "hypergly"] },
  { code: "A09", label: "Infectious gastroenteritis and colitis, unspecified", terms: ["diarrhea", "vomiting", "gastro"] },
  { code: "R50.9", label: "Fever, unspecified", terms: ["fever", "pyrexia"] },
];

const defaultTriage = {
  chief_complaint: "",
  triage_level: "4-Non-urgent",
  temperature_c: "",
  pulse_bpm: "",
  blood_pressure: "",
  respiratory_rate: "",
  spo2: "",
  weight_kg: "",
  height_cm: "",
  pain_score: "",
  gcs_total: "",
  blood_glucose_mmol_l: "",
  pregnancy_status: "Not applicable",
  weeks_gestation: "",
  allergies_confirmed: "true",
  clinical_observations: "",
};

const defaultConsultation = {
  chief_complaint: "",
  history: "",
  pastMedicalHistory: "",
  surgicalHistory: "",
  medicationHistory: "",
  allergies: "",
  familyHistory: "",
  socialHistory: "",
  systemsReview: "",
  examination: "",
  assessment: "",
  additional_diagnoses: "",
  plan: "",
  prescription: "",
  labTestName: "",
  radiologyTestName: "",
  followUpInstructions: "",
  clinicalJustification: "",
  disposition: "Discharge home",
};

const defaultReferral = {
  referred_to_department: "SPECIALIST_CLINIC",
  referred_to_doctor: "",
  reason_for_referral: "",
  urgency: "Routine",
  clinical_summary: "",
  externalFacility: "",
};

const defaultOrder = {
  orderType: "LAB",
  destinationModule: "LABORATORY",
  priority: "ROUTINE",
  clinicalIndication: "",
  orderDetails: "",
};

const opdQueueDestinations = [
  { label: "Laboratory", departmentId: "LABORATORY", queueType: "LABORATORY", tokenPrefix: "LAB" },
  { label: "Radiology", departmentId: "RADIOLOGY", queueType: "RADIOLOGY", tokenPrefix: "RAD" },
  { label: "Pharmacy", departmentId: "PHARMACY", queueType: "PHARMACY", tokenPrefix: "PHR" },
  { label: "Inpatient", departmentId: "INPATIENT", queueType: "INPATIENT", tokenPrefix: "IPD" },
  { label: "Emergency", departmentId: "EMERGENCY", queueType: "EMERGENCY", tokenPrefix: "ER" },
];

const noticeTone = (message: string) => {
  const lower = message.toLowerCase();
  if (lower.includes("failed") || lower.includes("error")) return "error";
  if (lower.includes("select") || lower.includes("missing") || lower.includes("hard stop")) return "warning";
  if (lower.includes("calling")) return "info";
  return "success";
};

const apiErrorMessage = (error: any) => {
  if (error?.response?.status === 401) return "Your session has expired. Please sign in again to access the OPD queue.";
  if (error?.response?.status === 403) return "Your role is not permitted to access the OPD queue.";
  return error?.response?.data?.message || "OPD queue data could not be loaded.";
};

const looksLikeUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.trim());

const patientDisplay = (row: any) => {
  const value = String(
    row?.patientName ||
      row?.patient?.name ||
      [row?.patient?.firstName, row?.patient?.middleName, row?.patient?.lastName].filter(Boolean).join(" ") ||
      row?.patient?.patientCode ||
      row?.patientCode ||
      row?.mrn ||
      "",
  ).trim();
  if (value && !looksLikeUuid(value)) return value;
  return "Unknown patient";
};

const isoFollowUpFromText = (text: string) => {
  const lower = text.toLowerCase();
  const daysMatch = lower.match(/(\d+)\s*day/);
  const weeksMatch = lower.match(/(\d+)\s*week/);
  const date = new Date();
  if (daysMatch) date.setDate(date.getDate() + Number(daysMatch[1]));
  else if (weeksMatch) date.setDate(date.getDate() + Number(weeksMatch[1]) * 7);
  else if (lower.trim()) date.setDate(date.getDate() + 14);
  else return "";
  date.setHours(9, 0, 0, 0);
  return date.toISOString();
};

export function OpdDashboardView() {
  const [tokens, setTokens] = useState<any[]>([]);
  const [board, setBoard] = useState<any>({});
  const [analytics, setAnalytics] = useState<any>({});
  const [clinicalDashboard, setClinicalDashboard] = useState<any>({});
  const [resultsDashboard, setResultsDashboard] = useState<any>({});
  const [selectedToken, setSelectedToken] = useState<any>(null);
  const [modal, setModal] = useState<OpdModal>(null);
  const [triageForm, setTriageForm] = useState(defaultTriage);
  const [consultForm, setConsultForm] = useState(defaultConsultation);
  const [referralForm, setReferralForm] = useState(defaultReferral);
  const [orderForm, setOrderForm] = useState(defaultOrder);
  const [orderFlags, setOrderFlags] = useState({
    lab: false,
    radiology: false,
    pharmacy: false,
    followUp: false,
  });
  const [cdssWarning, setCdssWarning] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);
  const [checkedInPatient, setCheckedInPatient] = useState<any>(null);
  const [queuePatientId, setQueuePatientId] = useState("");
  const [queueDestination, setQueueDestination] = useState("LABORATORY");
  const [queuePriority, setQueuePriority] = useState("NORMAL");
  const [queueLane, setQueueLane] = useState("GENERAL");
  const [queueNotes, setQueueNotes] = useState("");
  const [waitingSearch, setWaitingSearch] = useState("");
  const [waitingCheckInDate, setWaitingCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState("");
  const [activeStat, setActiveStat] = useState<string | null>(null);
  const [patientContext, setPatientContext] = useState<any>(null);
  const [addendumText, setAddendumText] = useState("");
  const [showAddendumBox, setShowAddendumBox] = useState(false);
  const [readinessReport, setReadinessReport] = useState<any>(null);

  useEffect(() => {
    if (!notice) return;
    const tone = noticeTone(notice);
    const delay = tone === "error" || tone === "warning" ? 6000 : 3200;
    const timer = window.setTimeout(() => setNotice(""), delay);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useWorkspaceSectionSync({
    moduleId: 36,
    onOverview: () => {
      setModal(null);
      setShowOrdersWorklist(false);
    },
  });

  useEffect(() => {
    const syncCheckedInPatient = (event?: Event) => {
      try {
        const detail = (event as CustomEvent)?.detail;
        const states = JSON.parse(window.localStorage.getItem(CHECKED_IN_STATES_KEY) || "{}");
        const stored = states?.opd;
        setCheckedInPatient(detail?.moduleKey === "opd" ? detail.state : (stored || null));
      } catch {
        setCheckedInPatient(null);
      }
    };
    syncCheckedInPatient();
    const handleState = (event: Event) => syncCheckedInPatient(event);
    window.addEventListener("hmis:patient-module-state", handleState);
    window.addEventListener("storage", handleState);
    return () => {
      window.removeEventListener("hmis:patient-module-state", handleState);
      window.removeEventListener("storage", handleState);
    };
  }, []);

  useEffect(() => {
    const handleSidebarAction = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      if (action === "monitor-patient") {
        window.setTimeout(() => document.querySelector(".opd-table-wrap, .pv-table-wrap")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        setNotice("Patient monitoring view is ready. Select a patient row to continue.");
      }
      if (action === "queue-patient") {
        const candidates = tokens.filter((token) => token?.patientId);
        const currentPatientId = selectedToken?.patientId || checkedInPatient?.patientId || checkedInPatient?.id;
        setQueuePatientId(String(currentPatientId || candidates[0]?.patientId || ""));
        setQueueDestination("LABORATORY");
        setModal("queue");
      }
      if (action === "orders-worklist") setShowOrdersWorklist(true);
      if (action === "call-next") void handleCallNext();
      if (action === "open-waiting-list") setModal("waiting");
      if (action === "orders") openWorkflow("orders");
      if (action === "triage" || action === "consultation" || action === "referral") {
        openWorkflow(action);
      }
      if (action === "priority-override") {
        const targetId = String(selectedToken?.tokenId || selectedToken?.id || tokens[0]?.tokenId || tokens[0]?.id || "");
        if (!targetId) {
          setNotice("Select an active OPD queue token before applying priority override.");
          return;
        }
        void handleOverridePriority(targetId);
      }
    };
    window.addEventListener("hmis:opd-sidebar-action", handleSidebarAction);
    return () => window.removeEventListener("hmis:opd-sidebar-action", handleSidebarAction);
  }, [selectedToken, checkedInPatient, tokens]);

  const load = async () => {
    try {
      const [boardRes, analyticsRes, dashboardRes, resultsRes] = await Promise.allSettled([
        api.get("/opd/queue/board", { params: { departmentId: "OPD", includeCompleted: "true" } }),
        api.get("/opd/queue/analytics", { params: { departmentId: "OPD" } }),
        api.get("/opd/dashboard"),
        api.get("/opd/results"),
      ]);
      const boardData = boardRes.status === "fulfilled" ? (boardRes.value.data?.data || boardRes.value.data || {}) : {};
      if (boardRes.status === "fulfilled") {
        setBoard(boardData);
        const nextTokens = Array.isArray(boardData?.tokens) ? boardData.tokens : [];
        setTokens(nextTokens);
        const states = JSON.parse(window.localStorage.getItem(CHECKED_IN_STATES_KEY) || "{}");
        const activeRow = nextTokens.find((row: any) => String(row?.patientId || "") === String(states?.opd?.patientId || ""));
        if (states?.opd?.patientId && (!activeRow || String(activeRow.status || "").toUpperCase() === "COMPLETED")) {
          delete states.opd;
          window.localStorage.setItem(CHECKED_IN_STATES_KEY, JSON.stringify(states));
          window.localStorage.removeItem("hmis_patient_module_state");
          setCheckedInPatient(null);
          window.dispatchEvent(new CustomEvent("hmis:patient-module-state", { detail: { moduleKey: "opd", state: {} } }));
        }
      }
      if (analyticsRes.status === "fulfilled") setAnalytics(analyticsRes.value.data?.data || analyticsRes.value.data || {});
      if (dashboardRes.status === "fulfilled") setClinicalDashboard(dashboardRes.value.data?.data || dashboardRes.value.data || {});
      if (resultsRes.status === "fulfilled") setResultsDashboard(resultsRes.value.data?.data || resultsRes.value.data || {});
    } catch (err) {
      setNotice(apiErrorMessage(err));
    }
  };

  const checkInWaitingPatient = async (token: any) => {
    const tokenId = token?.tokenId || token?.id;
    if (!tokenId || saving) return;
    setSaving(true);
    try {
      await api.patch("/opd/queue/token/status", {
        tokenId,
        tokenNumber: token?.tokenNumber,
        patientId: token?.patientId,
        visitId: token?.visitId,
        status: "IN_SERVICE",
        checkInDate: waitingCheckInDate || new Date().toISOString().slice(0, 10),
        reason: "Checked in from OPD waiting list",
      });
      await load();
      setSelectedToken({ ...token, status: "IN_SERVICE" });
      const states = JSON.parse(window.localStorage.getItem(CHECKED_IN_STATES_KEY) || "{}");
      states.opd = {
        ...token,
        id: token.patientId,
        patientId: token.patientId,
        patientName: patientDisplay(token),
        patientCode: token.patientCode || token.mrn || "",
        hasCheckedInPatient: true,
        queueModule: "opd",
        isQueued: false,
        checkInDate: new Date().toISOString().slice(0, 10),
      };
      window.localStorage.setItem(CHECKED_IN_STATES_KEY, JSON.stringify(states));
      window.dispatchEvent(new CustomEvent("hmis:patient-module-state", { detail: { moduleKey: "opd", state: states.opd } }));
      setNotice(`${patientDisplay(token)} checked in successfully.`);
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "The patient could not be checked in.");
    } finally {
      setSaving(false);
    }
  };

  const checkOutWaitingPatient = async (token: any) => {
    const tokenId = token?.tokenId || token?.id;
    if (!tokenId || saving) return;
    setSaving(true);
    try {
      await api.patch("/opd/queue/token/status", {
        tokenId,
        tokenNumber: token?.tokenNumber,
        patientId: token?.patientId,
        visitId: token?.visitId,
        status: "COMPLETED",
        reason: "Checked out from OPD waiting list",
      });
      await load();
      setSelectedToken(null);
      if (String(checkedInPatient?.patientId || checkedInPatient?.id || "") === String(token?.patientId || "")) {
        setCheckedInPatient(null);
      }
      const states = JSON.parse(window.localStorage.getItem(CHECKED_IN_STATES_KEY) || "{}");
      delete states.opd;
      window.localStorage.setItem(CHECKED_IN_STATES_KEY, JSON.stringify(states));
      const legacyState = JSON.parse(window.localStorage.getItem("hmis_patient_module_state") || "null");
      if (!legacyState || legacyState.queueModule === "opd" || legacyState.queueModule === "Outpatient Management & OPD") {
        window.localStorage.removeItem("hmis_patient_module_state");
      }
      window.dispatchEvent(new CustomEvent("hmis:patient-module-state", { detail: { moduleKey: "opd", state: {} } }));
      setNotice(`${patientDisplay(token)} checked out successfully.`);
    } catch (error: any) {
      setNotice(error?.response?.data?.message || "The patient could not be checked out.");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useLiveRefresh(load, { intervalMs: 30000 });

  const checkedInPatientId = String(checkedInPatient?.patientId || checkedInPatient?.id || "").trim();
  const activeToken =
    selectedToken ||
    tokens.find((token) => String(token?.patientId || "") === checkedInPatientId) ||
    (checkedInPatientId
      ? {
          id: checkedInPatient?.tokenId || checkedInPatient?.id,
          tokenId: checkedInPatient?.tokenId || checkedInPatient?.id,
          tokenNumber: checkedInPatient?.tokenNumber || "",
          patientId: checkedInPatientId,
          visitId: checkedInPatient?.visitId || checkedInPatient?.activeVisitId || "",
          doctorId: checkedInPatient?.doctorId || "",
          doctorName: checkedInPatient?.doctorName || "",
          patientName: checkedInPatient?.patientName || checkedInPatient?.name,
          patientCode: checkedInPatient?.patientCode || checkedInPatient?.mrn,
          status: checkedInPatient?.status || "IN_SERVICE",
        }
      : null);

  useEffect(() => {
    if (modal === "consultation" && activeToken?.patientId) {
      api.get(`/patients/${activeToken.patientId}`).then((res) => {
        setPatientContext(res.data);
      }).catch(() => setPatientContext(null));
    }
  }, [modal, activeToken]);

  const icdSuggestions = useMemo(() => {
    const context = `${consultForm.assessment} ${consultForm.history} ${consultForm.examination}`.toLowerCase();
    return ICD_HINTS.filter((hint) => hint.terms.some((term) => context.includes(term))).slice(0, 4);
  }, [consultForm.assessment, consultForm.examination, consultForm.history]);

  const rows = useMemo(() => {
    return tokens.map((t) => ({
      id: t.tokenId || t.id,
      token: t.tokenNumber,
      patient: patientDisplay(t),
      doctor: t.doctorName || "Pending",
      status: t.status || "WAITING",
      priority: t.priority || "NORMAL",
      wait: `${t.estimatedWaitMinutes ?? 0} min`,
      room: t.counterId || t.doctorName || "Assigning",
      patientId: t.patientId,
      visitId: t.visitId,
      arrival: new Date(t.issuedAtIso || t.issuedAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      original: t,
    }));
  }, [tokens]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((r) =>
      `${r.token} ${r.patient} ${r.doctor} ${r.status} ${r.priority} ${r.room}`.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const openWorkflow = (workflow: OpdModal, token?: any) => {
    const resolvedToken = token?.original || token || activeToken;
    setCdssWarning("");
    if (resolvedToken?.patientId) {
      setSelectedToken(resolvedToken);
      if (workflow === "triage") {
        setTriageForm((previous) => ({
          ...previous,
          chief_complaint: resolvedToken.statusReason || previous.chief_complaint,
        }));
      }
      if (workflow === "consultation") {
        setConsultForm((previous) => ({
          ...previous,
          chief_complaint:
            previous.chief_complaint || triageForm.chief_complaint || resolvedToken.statusReason || "",
          assessment: previous.assessment || resolvedToken.statusReason || "",
        }));
      }
      if (workflow === "referral") {
        setReferralForm((previous) => ({
          ...previous,
          clinical_summary: previous.clinical_summary || resolvedToken.statusReason || "",
        }));
      }
    }
    setModal(workflow);
  };

  const handleFormStageChange = (stage: Exclude<OpdModal, null>) => {
    if (stage === "triage" || stage === "consultation" || stage === "referral") {
      openWorkflow(stage);
      return;
    }

    setModal(stage);
  };

  const handleCallNext = async () => {
    try {
      const res = await api.post("/opd/queue/call-next", { departmentId: "OPD" });
      if (res.data?.called === false) {
        setNotice(res.data?.message || "No waiting patient is currently available in the OPD queue.");
        return;
      }
      const calledToken = res.data?.details || res.data?.token;
      if (calledToken?.patientId) {
        setSelectedToken({ ...calledToken, status: "CALLED" });
      }
      setNotice(res.data?.voiceAnnouncement?.text || `Calling token ${res.data?.tokenNumber || "next"}`);
      void load();
    } catch (err: any) {
      setNotice(`Failed to call next patient: ${err?.response?.data?.message || err.message}`);
    }
  };

  const handleOverridePriority = async (tokenId: string) => {
    try {
      await api.patch("/opd/queue/token/priority", {
        tokenId,
        priority: "EMERGENCY",
        reason: "Clinical priority override from OPD",
      });
      setNotice("Priority overridden to EMERGENCY");
      void load();
    } catch (err: any) {
      setNotice(`Failed to override priority: ${err?.response?.data?.message || err.message}`);
    }
  };

  const queueCandidates = useMemo(() => {
    const seen = new Set<string>();
    const sourceRows = checkedInPatient?.hasCheckedInPatient
      ? [...tokens, { ...checkedInPatient, patientId: checkedInPatient.patientId || checkedInPatient.id }]
      : tokens;
    return sourceRows.filter((token) => {
      const patientId = String(token?.patientId || "").trim();
      if (!patientId || seen.has(patientId)) return false;
      seen.add(patientId);
      return true;
    });
  }, [tokens, checkedInPatient]);

  const submitQueuePatient = async () => {
    const patientId = String(queuePatientId || "").trim();
    const destination = opdQueueDestinations.find((item) => item.departmentId === queueDestination);
    const patientToken = queueCandidates.find((token) => String(token?.patientId) === patientId);
    if (!patientId || !destination || !patientToken) {
      setNotice("Select a patient and destination before queueing.");
      return;
    }
    setSaving(true);
    try {
      const priorityNum = queuePriority === "EMERGENCY" ? 1 : queuePriority === "URGENT" ? 2 : 3;
      const payload = {
        patientId,
        visitId: patientToken.visitId,
        departmentId: destination.departmentId,
        queueType: destination.queueType,
        tokenPrefix: destination.tokenPrefix,
        queueLane: queueLane || "GENERAL",
        priority: priorityNum,
        priorityLevel: queuePriority,
        source: "opd",
        notes: queueNotes.trim() || `Queued from Outpatient / OPD to ${destination.label}`,
      };
      await api.post("/opd/queue/token", payload).catch((error) => {
        if ([404, 405].includes(error?.response?.status)) return api.post("/queue/token", payload);
        throw error;
      });
      setNotice(`${patientDisplay(patientToken)} queued to ${destination.label}.`);
      setModal(null);
      window.dispatchEvent(new CustomEvent("hmis:patient-queued", { detail: { patient: patientToken, destination } }));
      void load();
    } catch (err: any) {
      setNotice(`Queue failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitTriage = async () => {
    if (!activeToken?.patientId) {
      setNotice("Select a queued patient before saving triage.");
      return;
    }
    const requiredTriageFields = [
      triageForm.chief_complaint,
      triageForm.temperature_c,
      triageForm.pulse_bpm,
      triageForm.blood_pressure,
      triageForm.respiratory_rate,
      triageForm.spo2,
      triageForm.weight_kg,
      triageForm.height_cm,
      triageForm.pain_score,
      triageForm.gcs_total,
    ];
    if (requiredTriageFields.some((value) => !String(value || "").trim())) {
      setNotice("Complete all triage observations before saving.");
      return;
    }
    setSaving(true);
    try {
      const res = await api.post("/opd/triage/assessment", {
        patientId: activeToken.patientId,
        visitId: activeToken.visitId,
        queueToken: activeToken.tokenNumber,
        symptoms: triageForm.chief_complaint,
        briefHistory: triageForm.clinical_observations,
        triageClassification: triageForm.triage_level,
        triageScore: triageForm.pain_score,
        nextQueueRoute: "Doctor queue",
        ...triageForm,
      });
      const alert = res.data?.triage?.alertMessage || res.data?.data?.triage?.alertMessage;
      setNotice(alert || "Triage saved and queue priority updated.");
      setModal(null);
      void load();
    } catch (err: any) {
      setNotice(`Triage failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const evaluatePrescription = async () => {
    const drugName = consultForm.prescription.trim();
    if (!drugName || !activeToken?.patientId) return "";
    const allergyHardStop = /penicillin|sulfa|aspirin/i.test(drugName) && !consultForm.clinicalJustification.trim();
    if (allergyHardStop) {
      return "HARD STOP: possible allergy-class risk. Document clinical justification or change the prescription.";
    }
    try {
      await api.post("/cdss/evaluate", {
        triggerEvent: "PRESCRIBE",
        patientId: activeToken.patientId,
        context: {
          encounterId: activeToken.visitId,
          drugName,
          diagnosis: consultForm.assessment,
          justification: consultForm.clinicalJustification,
        },
      });
    } catch {
      // CDSS audit best-effort
    }
    return "";
  };

  const submitConsultation = async () => {
    if (!activeToken?.patientId) {
      setNotice("Select a queued patient before completing consultation.");
      return;
    }
    if ([consultForm.history, consultForm.examination, consultForm.assessment, consultForm.plan].some((value) => !value.trim())) {
      setNotice("History, examination, assessment, and plan are required before completing consultation.");
      return;
    }
    const warning = await evaluatePrescription();
    if (warning) {
      setCdssWarning(warning);
      return;
    }
    setSaving(true);
    try {
      await api.post("/opd/consultations/complete", {
        patientId: activeToken.patientId,
        visitId: activeToken.visitId,
        queueToken: activeToken.tokenNumber,
        doctorId: activeToken.doctorId,
        chiefComplaint: consultForm.chief_complaint || triageForm.chief_complaint || activeToken.statusReason,
        clinicalExamination: consultForm.examination,
        diagnosis: consultForm.assessment,
        additionalDiagnoses: consultForm.additional_diagnoses,
        treatmentPlan: consultForm.plan,
        completionNotes: consultForm.history,
        notes: [
          `History of presenting illness: ${consultForm.history}`,
          `Past medical history: ${consultForm.pastMedicalHistory}`,
          `Surgical history: ${consultForm.surgicalHistory}`,
          `Medication history: ${consultForm.medicationHistory}`,
          `Allergies: ${consultForm.allergies}`,
          `Family history: ${consultForm.familyHistory}`,
          `Social history: ${consultForm.socialHistory}`,
          `Review of systems: ${consultForm.systemsReview}`,
        ].filter((item) => !item.endsWith(": ")).join("\n"),
        prescription: orderFlags.pharmacy ? consultForm.prescription : "",
        labRequest: orderFlags.lab,
        labTestName: consultForm.labTestName || "General Lab Panel",
        radiologyRequest: orderFlags.radiology,
        radiologyTestName: consultForm.radiologyTestName || "General Imaging",
        followUpDateTime: orderFlags.followUp ? isoFollowUpFromText(consultForm.followUpInstructions) : "",
        followUpNotes: consultForm.followUpInstructions,
        disposition: consultForm.disposition || "Discharge home",
        nextQueueRoute: orderFlags.lab ? "LAB" : orderFlags.radiology ? "RADIOLOGY" : consultForm.disposition === "Admit to Inpatient" ? "INPATIENT" : "COMPLETED",
      });
      setNotice("Consultation completed. Orders and follow-up request were routed.");
      setModal(null);
      void load();
    } catch (err: any) {
      setNotice(`Consultation failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSignEncounter = async () => {
    const encounterId = activeToken?.visitId;
    if (!encounterId) {
      setNotice("No active encounter selected to sign.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/opd/encounters/${encounterId}/sign`, {});
      setNotice("Clinical note electronically signed and locked.");
      void load();
    } catch (err: any) {
      setNotice(`Clinical sign-off failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddendum = async () => {
    const encounterId = activeToken?.visitId;
    if (!encounterId) {
      setNotice("No active encounter selected.");
      return;
    }
    if (!addendumText.trim()) {
      setNotice("Addendum narrative cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/opd/encounters/${encounterId}/addendum`, {
        note: addendumText.trim(),
      });
      setNotice("Signed addendum attached to patient encounter record.");
      setAddendumText("");
      setShowAddendumBox(false);
      void load();
    } catch (err: any) {
      setNotice(`Addendum failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const checkEncounterReadiness = async () => {
    const encounterId = activeToken?.visitId;
    if (!encounterId) {
      setNotice("No active encounter selected to validate.");
      return;
    }
    try {
      const res = await api.get(`/opd/encounters/${encounterId}/readiness`);
      setReadinessReport(res.data);
      if (res.data?.isReadyForClosure) {
        setNotice("Readiness check passed: Encounter is eligible for discharge/closure.");
      } else {
        setNotice(`Readiness check: ${res.data?.blockingIssues?.length || 0} blocking issue(s) detected.`);
      }
    } catch (err: any) {
      setNotice(`Readiness check failed: ${err?.response?.data?.message || err.message}`);
    }
  };

  const submitReferral = async () => {
    if (!activeToken?.patientId) {
      setNotice("Select a queued patient before creating referral.");
      return;
    }
    if (!referralForm.reason_for_referral.trim() || !referralForm.clinical_summary.trim()) {
      setNotice("Referral reason and clinical summary are required.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/module-actions", {
        module: "opd",
        action: "OPD Referral Form",
        data: {
          ...referralForm,
          patientId: activeToken.patientId,
          visitId: activeToken.visitId,
          tokenNumber: activeToken.tokenNumber,
          referralMode: referralForm.externalFacility ? "EXTERNAL_MEDILINK_RELAY" : "INTERNAL",
        },
      });
      const transferTokenId = activeToken.tokenId || activeToken.id;
      if (!referralForm.externalFacility && transferTokenId) {
        await api.patch("/opd/queue/token/transfer", {
          tokenId: transferTokenId,
          toDepartmentId: referralForm.referred_to_department,
          reason: referralForm.reason_for_referral,
          priority: referralForm.urgency,
        });
      }
      setNotice("Referral generated and routed to the receiving worklist.");
      setModal(null);
      void load();
    } catch (err: any) {
      setNotice(`Referral failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitOrder = async () => {
    if (!activeToken?.patientId || !activeToken?.visitId) {
      setNotice("Select a patient with an active OPD encounter before creating an order.");
      return;
    }
    if (!orderForm.orderDetails.trim() || !orderForm.clinicalIndication.trim()) {
      setNotice("Order details and clinical indication are required.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/opd/orders", {
        encounterId: activeToken.visitId,
        patientId: activeToken.patientId,
        orderType: orderForm.orderType,
        destinationModule: orderForm.destinationModule,
        priority: orderForm.priority,
        clinicalIndication: orderForm.clinicalIndication,
        metadata: { orderDetails: orderForm.orderDetails },
      });
      window.dispatchEvent(new CustomEvent("hmis:clinical-order-created"));
      setNotice("Order created and routed to the receiving worklist.");
      setModal(null);
      void load();
    } catch (err: any) {
      setNotice(`Order failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const waitingCount = tokens.filter((t) => ["WAITING", "CALLED"].includes(t.status)).length;
  const routedOrdersCount = tokens.filter((t) => ["ORDERED_LAB", "ORDERED_RADIOLOGY"].includes(t.status)).length;
  const waitingTokens = tokens
    .filter((token) => ["WAITING", "CALLED", "IN_SERVICE", "IN_CONSULTATION"].includes(String(token.status || "").toUpperCase()))
    .filter((token) => !waitingSearch.trim() || [patientDisplay(token), token.tokenNumber, token.priority, token.status]
      .some((value) => String(value || "").toLowerCase().includes(waitingSearch.trim().toLowerCase())));

  const stats = [
    {
      label: "Now Calling",
      value: board?.lastCalled?.tokenNumber || "None",
      color: "#0d9488",
      note: board?.lastCalled?.counterId || board?.lastCalled?.doctorName || "No patient has been called yet.",
    },
    {
      label: "Doctor Worklist",
      value: waitingCount,
      color: "#2563eb",
      note: waitingCount > 0 ? "Patients waiting for consultation." : "No patient currently waiting.",
    },
    {
      label: "Open Service Points",
      value: board?.activeCounters ?? 0,
      color: "#16a34a",
      note: `Average service time ${board?.averageServiceMinutes ?? 0} min.`,
    },
    {
      label: "Orders Routed",
      value: routedOrdersCount,
      color: "#7c3aed",
      note: routedOrdersCount > 0 ? "Lab or radiology orders are active." : `No routed orders. Delay watch ${analytics?.totals?.longestWaitingMinutes || 0} min.`,
    },
    { label: "Waiting", value: clinicalDashboard?.totals?.waiting ?? analytics?.totals?.waiting ?? tokens.filter((t) => t.status === "WAITING").length, color: "#dc2626" },
    { label: "In Consultation", value: clinicalDashboard?.totals?.inConsultation ?? tokens.filter((t) => ["CALLED", "IN_SERVICE", "IN_CONSULTATION"].includes(t.status)).length, color: "#2563eb" },
    { label: "Lab/Radiology Orders", value: tokens.filter((t) => ["ORDERED_LAB", "ORDERED_RADIOLOGY"].includes(t.status)).length, color: "#0d9488" },
    { label: "Pending Results", value: resultsDashboard?.pendingReview ?? 0, color: "#ea580c", note: resultsDashboard?.critical ? `${resultsDashboard.critical} critical result(s)` : "No critical results" },
    { label: "Avg Wait (mins)", value: clinicalDashboard?.totals?.averageWaitingMinutes ?? analytics?.totals?.averageWaitingMinutes ?? 0, color: "#7c3aed" },
  ];

  return (
    <div className="patients-view opd-hr-theme">
      {/* Module Header */}
      <div className="pv-header">
        <div>
          <div className="pv-title flex items-center gap-2">
            <ModuleIcon name="stethoscope" />
            Outpatient Management &amp; OPD
          </div>
          <div className="pv-subtitle">
            Triage, consultation, orders, prescriptions, follow-up, and referrals from one workbench.
          </div>
        </div>
        <div className="pv-header-actions">
          <button className="opd-header-action" type="button" onClick={() => setModal("waiting")}>
            <ModuleIcon name="clinical_clipboard" className="w-4 h-4" />
            <span>OPD Waiting List</span>
            <b>{waitingCount}</b>
          </button>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="pv-stats">
        {stats.map((stat) => (
          <button
            type="button"
            key={stat.label}
            className={`pv-stat-card is-clickable ${activeStat === stat.label ? "is-active" : ""}`}
            style={{ "--opd-stat-color": stat.color || "#1e3a8a" } as React.CSSProperties}
            data-stat-label={stat.label}
            aria-pressed={activeStat === stat.label}
            onClick={() => {
              setActiveStat(stat.label);
              document.querySelector(".pv-table-wrap")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <div className="opd-stat-heading">
              <span className="opd-stat-marker" aria-hidden="true" />
              <p className="pv-stat-label">{stat.label}</p>
            </div>
            <p className="pv-stat-value">{stat.value}</p>
            {stat.note ? <p className="pv-stat-note">{stat.note}</p> : null}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="pv-search-bar">
        <div className="pv-search-wrap">
          <ModuleIcon name="search" />
          <input
            className="pv-search"
            placeholder="Search OPD worklist (token, patient, doctor, status)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Active Patient Banner */}
      {activeToken?.patientId && (
        <div className="workflow-queue-active-banner">
          <strong>Active patient: {patientDisplay(activeToken)}</strong>
          <span>Token: {activeToken.tokenNumber || "In Consultation"} · Status: {activeToken.status || "IN_SERVICE"}</span>
        </div>
      )}

      {/* Worklist Table */}
      <div className="pv-table-wrap">
        <table className="pv-table">
          <thead>
            <tr>
              <th>Token</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Wait</th>
              <th>Room</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td className="pv-empty" colSpan={8}>
                  No patients in the OPD worklist right now.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => openWorkflow("triage", row.original || row)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="pv-code">#{row.token}</td>
                  <td><strong>{row.patient}</strong></td>
                  <td>{row.doctor}</td>
                  <td>
                    <span className={`pv-badge badge-${String(row.status).toLowerCase()}`}>
                      {row.status}
                    </span>
                  </td>
                  <td>
                    <span className={`pv-badge ${row.priority === "EMERGENCY" ? "badge-urgent" : ""}`}>
                      {row.priority}
                    </span>
                  </td>
                  <td>{row.wait}</td>
                  <td>{row.room}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="opd-row-actions">
                      <button
                        onClick={() => openWorkflow("triage", row)}
                        className="opd-row-btn is-triage"
                        type="button"
                      >
                        Triage
                      </button>
                      <button
                        onClick={() => openWorkflow("consultation", row)}
                        className="opd-row-btn is-consult"
                        type="button"
                      >
                        Consult
                      </button>
                      <button
                        onClick={() => openWorkflow("referral", row)}
                        className="opd-row-btn is-referral"
                        type="button"
                      >
                        Refer
                      </button>
                      <button
                        onClick={() => (row.id ? handleOverridePriority(row.id) : setNotice("Queue token is missing."))}
                        className="opd-row-btn is-priority"
                        type="button"
                      >
                        P1
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <OpdWorkflowFormsModal
        modal={modal}
        onClose={() => setModal(null)}
        onStageChange={handleFormStageChange}
        activeToken={activeToken}
        patientName={activeToken ? patientDisplay(activeToken) : "No patient selected"}
        saving={saving}
        queuePatientId={queuePatientId}
        onQueuePatientIdChange={setQueuePatientId}
        queueDestination={queueDestination}
        onQueueDestinationChange={setQueueDestination}
        queuePriority={queuePriority}
        onQueuePriorityChange={setQueuePriority}
        queueLane={queueLane}
        onQueueLaneChange={setQueueLane}
        queueNotes={queueNotes}
        onQueueNotesChange={setQueueNotes}
        queueCandidates={queueCandidates}
        queueDestinations={opdQueueDestinations}
        patientDisplayFn={patientDisplay}
        onSubmitQueue={() => void submitQueuePatient()}
        tokens={tokens}
        waitingTokens={waitingTokens}
        waitingCheckInDate={waitingCheckInDate}
        onWaitingCheckInDateChange={setWaitingCheckInDate}
        waitingSearch={waitingSearch}
        onWaitingSearchChange={setWaitingSearch}
        onRefreshWaiting={() => void load()}
        onSelectWaitingToken={(token) => {
          setSelectedToken(token);
          setModal(null);
        }}
        onCheckInWaiting={(token) => void checkInWaitingPatient(token)}
        onCheckOutWaiting={(token) => void checkOutWaitingPatient(token)}
        triageForm={triageForm}
        onTriageFieldChange={(key, val) => setTriageForm((p) => ({ ...p, [key]: val }))}
        onSubmitTriage={() => void submitTriage()}
        patientContext={patientContext}
        consultForm={consultForm}
        onConsultFieldChange={(key, val) => setConsultForm((p) => ({ ...p, [key]: val }))}
        orderFlags={orderFlags}
        onOrderFlagChange={(key, val) => setOrderFlags((p) => ({ ...p, [key]: val }))}
        icdSuggestions={icdSuggestions}
        cdssWarning={cdssWarning}
        readinessReport={readinessReport}
        showAddendumBox={showAddendumBox}
        onToggleAddendumBox={() => {
          setShowAddendumBox((p) => !p);
          if (showAddendumBox) setAddendumText("");
        }}
        addendumText={addendumText}
        onAddendumTextChange={setAddendumText}
        onSubmitAddendum={() => void handleAddAddendum()}
        onCheckReadiness={() => void checkEncounterReadiness()}
        onSignEncounter={() => void handleSignEncounter()}
        onSubmitConsultation={() => void submitConsultation()}
        orderForm={orderForm}
        onOrderFormChange={(patch) => setOrderForm((p) => ({ ...p, ...patch }))}
        onSubmitOrder={() => void submitOrder()}
        referralForm={referralForm}
        onReferralFieldChange={(key, val) => setReferralForm((p) => ({ ...p, [key]: val }))}
        onSubmitReferral={() => void submitReferral()}
      />

      {/* Action Toast */}
      {notice && (
        <div
          className={`module-toast patient-action-toast ${
            noticeTone(notice) === "error" ? "is-error" : noticeTone(notice) === "warning" ? "is-warning" : "is-success"
          }`}
          role="status"
          aria-live="polite"
        >
          <span className="patient-action-toast-icon" aria-hidden="true">
            {noticeTone(notice) === "success" ? "✓" : "!"}
          </span>
          <div className="patient-action-toast-content">
            <strong>
              {noticeTone(notice) === "error"
                ? "Action needs attention"
                : noticeTone(notice) === "warning"
                ? "Review required"
                : "Action completed"}
            </strong>
            <span>{notice}</span>
          </div>
          <button
            onClick={() => setNotice("")}
            className="patient-action-toast-close"
            type="button"
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      {showOrdersWorklist && (
        <OrderInbox
          destinationModule="OPD"
          onClose={() => setShowOrdersWorklist(false)}
        />
      )}
    </div>
  );
}
