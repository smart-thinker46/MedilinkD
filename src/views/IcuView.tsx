import type { FormEvent } from "react";
import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Brain,
  ClipboardCheck,
  FileText,
  HeartPulse,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Thermometer,
  UserPlus,
  Wind,
  X,
} from "lucide-react";
import { OrderInbox } from "../components/layout/OrderInbox";
import { StagedFormModal, type StagedFormStage } from "../components/workspace/StagedFormModal";
import { PatientQueueDialog } from "../components/queue/PatientQueueDialog";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";
import { LoadingSpinner } from "../components/loading/LoadingSpinner";

const unwrapRows = (value: any) => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const apiErrorMessage = (error: any, fallback: string) => {
  if (error?.response?.status === 401) return "Your session has expired. Sign in again to access ICU records.";
  if (error?.response?.status === 403) return "Your role is not permitted to access ICU records.";
  return error?.response?.data?.message || fallback;
};

const todayValue = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toTimeString().slice(0, 5);
const dateTimeValue = (date: string, time: string) => `${date}T${time || "00:00"}:00`;
const patientName = (row: any) => {
  const patient = row?.patient || row;
  return row?.patientName || [patient?.firstName, patient?.lastName].filter(Boolean).join(" ") || patient?.patientCode || row?.patientId || "Unknown patient";
};
const fmt = (value: any) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};
const statusClass = (value: any) => String(value || "ACTIVE").toLowerCase();

export default function IcuView() {
  const [dashboard, setDashboard] = useState<any>({});
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [modal, setModal] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [notice, setNotice] = useState("");
  const [waitingListOpen, setWaitingListOpen] = useState(false);
  const [waitingListLoading, setWaitingListLoading] = useState(false);
  const [waitingListRows, setWaitingListRows] = useState<any[]>([]);
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);
  const [queueDialogOpen, setQueueDialogOpen] = useState<boolean>(false);

  const [admissionForm, setAdmissionForm] = useState({
    patientId: "",
    source: "ER",
    primaryDiagnosis: "",
    reasonForAdmission: "",
    bedLocation: "",
    infectionStatus: "",
    isolationRequired: false,
    mechanicalVentilation: false,
    ventilationStatus: "OFF",
    ventilationMode: "VCV",
    fio2: "40",
    peep: "5",
    tidalVolume: "450",
    respiratoryRate: "16",
    peakPressure: "0",
    plateauPressure: "0",
  });
  const [scoreForm, setScoreForm] = useState({
    scoreType: "SOFA",
    age: "50",
    temperature: "37",
    meanArterialPressure: "80",
    heartRate: "90",
    respiratoryRate: "18",
    gcs: "15",
    pao2Fio2: "400",
    platelets: "200",
    bilirubin: "1",
    creatinine: "1",
    urineOutput: "1200",
    sodium: "140",
    potassium: "4",
    hematocrit: "40",
    wbc: "8",
    vasopressors: false,
    vasopressorDose: "0",
    chronicHealthPoints: "0",
    notes: "",
  });
  const [ventForm, setVentForm] = useState({ ventilationStatus: "INTUBATED", device: "", mode: "VCV", fio2: "40", peep: "5", tidalVolume: "450", respiratoryRate: "16", peakPressure: "0", plateauPressure: "0", meanAirwayPressure: "0", pressureSupport: "0", measuredRespiratoryRate: "0", minuteVentilation: "0", compliance: "0", airwayResistance: "0", bloodGas: "", alarmSummary: "", changeReason: "", weaningPlan: "", highFio2Justification: "", notes: "" });
  const [satForm, setSatForm] = useState({ satPerformed: false, satResult: "PASSED", sbtPerformed: false, sbtResult: "PASSED", deferredReason: "", extubationReady: false, notes: "" });
  const [camForm, setCamForm] = useState({ acuteChange: false, inattention: false, alteredConsciousness: false, disorganizedThinking: false, rassScore: "0", carePlanAdjustment: "", notes: "" });
  const [vitalForm, setVitalForm] = useState({ heartRate: "90", bpSystolic: "120", bpDiastolic: "70", meanArterialPressure: "0", respiratoryRate: "18", oxygenSaturation: "96", temperature: "37", cvp: "0", icp: "0", urineOutput: "0", bloodGlucose: "0", painScore: "0", neurologicalStatus: "", source: "CLINICIAN", notes: "" });
  const [infusionForm, setInfusionForm] = useState({ medication: "", infusionType: "VASOPRESSOR", rate: "0", unit: "ml/hr", doseChangeReason: "", pumpType: "", notes: "" });
  const [noteForm, setNoteForm] = useState({ progressNote: "", labSummary: "", organReview: "", medicationChanges: "", nutritionPlan: "", codeStatus: "FULL_CODE" });
  const [dispositionForm, setDispositionForm] = useState({ outcome: "WARD", conditionAtDischarge: "", finalDiagnosis: "", transferDestination: "", notes: "" });
  const [fluidForm, setFluidForm] = useState({ hourInterval: "12:00 - 13:00", intakeOralNgMl: "0", intakeIvMl: "100", intakeBloodProductsMl: "0", intakeInfusionsMl: "20", outputUrineMl: "60", outputDrainsMl: "0", outputNgAspirateMl: "0", outputStoolMl: "0", outputDialysisMl: "0", insensibleLossMl: "30", notes: "" });
  const [procForm, setProcForm] = useState({ procedureType: "CENTRAL_LINE", operatorName: "", supervisorName: "", indication: "", anatomicalSite: "Right Internal Jugular", ultrasoundGuidance: true, sterileChecklistVerified: true, attempts: "1", complications: "NONE", verificationNotes: "", notes: "" });
  const [deviceForm, setDeviceForm] = useState({ deviceType: "CVC", anatomicalSite: "Right Internal Jugular", insertedBy: "", insertionDate: todayValue(), bundleCompliance: true, dressingStatus: "CLEAN_INTACT", notes: "" });
  const [resuscForm, setResuscForm] = useState({ cprStartTime: `${todayValue()}T${nowTime()}:00`, cprEndTime: `${todayValue()}T${nowTime()}:00`, durationMinutes: "12", initialRhythm: "VF", shocksDeliveredCount: "2", adrenalineRoundsCount: "2", amiodaroneGiven: true, airwaySecuredType: "ETT", reversibleCausesConsidered: "4Hs and 4Ts reviewed", outcome: "ROSC_ACHIEVED", postRoscPupils: "EQUAL_REACTIVE", teamLeaderName: "", notes: "" });
  const [devices, setDevices] = useState<any[]>([]);

  const setToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? "" : current)), 6000);
  };

  const load = async () => {
    setLoading(true);
    try {
      const [dashRes, admRes, patientRes] = await Promise.allSettled([
        api.get("/icu/dashboard"),
        api.get("/icu/admissions", { params: { status } }),
        api.get("/patients").catch((error) => {
          if ([404, 405].includes(error?.response?.status)) return api.get("/tenant/patients");
          throw error;
        }),
      ]);
      const rows = admRes.status === "fulfilled" ? unwrapRows(admRes.value.data) : [];
      if (dashRes.status === "fulfilled") setDashboard(dashRes.value.data?.data || dashRes.value.data || {});
      if (admRes.status === "fulfilled") setAdmissions(rows);
      if (patientRes.status === "fulfilled") setPatients(unwrapRows(patientRes.value.data));
      setSelectedId((current) => rows.some((row: any) => row.icuAdmissionId === current) ? current : (rows[0]?.icuAdmissionId || ""));
      const failed = [dashRes, admRes, patientRes].find((result) => result.status === "rejected");
      if (failed?.status === "rejected") setToast(apiErrorMessage(failed.reason, "Some ICU data could not be loaded."));
    } catch (error: any) {
      setToast(apiErrorMessage(error, "ICU data could not be loaded."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [status]);

  useLiveRefresh(load, { intervalMs: 45000 });

  const loadWaitingList = async () => {
    setWaitingListLoading(true);
    try {
      const response = await api.get("/opd/queue/board", { params: { departmentId: "ICU" } });
      const payload = response.data?.data || response.data || {};
      setWaitingListRows(Array.isArray(payload?.tokens) ? payload.tokens : Array.isArray(payload) ? payload : []);
    } catch (error: any) {
      setWaitingListRows([]);
      setToast(apiErrorMessage(error, "ICU waiting list could not be loaded."));
    } finally {
      setWaitingListLoading(false);
    }
  };

  useEffect(() => {
    const handleSidebarAction = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      if (action === "monitor-patient") {
        window.setTimeout(() => document.querySelector(".icu-table-wrap")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        setToast("ICU patient monitoring is ready. Select an admission to open its critical-care workspace.");
      }
      if (action === "queue-patient") setQueueDialogOpen(true);
    };
    window.addEventListener("hmis:icu-sidebar-action", handleSidebarAction);
    const handleWaitingList = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string }>).detail;
      if (detail?.moduleKey !== "icu") return;
      setWaitingListOpen(true);
      void loadWaitingList();
    };
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    return () => {
      window.removeEventListener("hmis:icu-sidebar-action", handleSidebarAction);
      window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
    };
  }, []);

  const selected = useMemo(() => admissions.find((row) => row.icuAdmissionId === selectedId) || null, [admissions, selectedId]);
  useEffect(() => {
    if (!selectedId) {
      setTimeline([]);
      return;
    }
    api.get(`/icu/timeline/${selectedId}`).then((res) => {
      const payload = res.data?.data || res.data || {};
      setTimeline(Array.isArray(payload?.timeline) ? payload.timeline : Array.isArray(payload) ? payload : []);
    }).catch((error) => {
      setTimeline([]);
      setToast(apiErrorMessage(error, "ICU timeline could not be loaded."));
    });
    api.get("/icu/invasive-devices", { params: { icuAdmissionId: selectedId } }).then((res) => {
      setDevices(Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : []);
    }).catch(() => setDevices([]));
  }, [selectedId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admissions.filter((row) => !q || `${patientName(row)} ${row.patientCode} ${row.primaryDiagnosis} ${row.reasonForAdmission} ${row.bedLocation} ${row.status}`.toLowerCase().includes(q));
  }, [admissions, search]);

  const totals = dashboard?.totals || {};
  const statCards = [
    { label: "Active", value: totals.activeAdmissions || 0, icon: Activity, color: "#16a34a" },
    { label: "Ventilated", value: totals.ventilatedPatients || 0, icon: Wind, color: "#2563eb" },
    { label: "Critical Alerts", value: totals.criticalAlerts || 0, icon: AlertTriangle, color: "#dc2626" },
    { label: "SAT/SBT Due", value: totals.satSbtDue || 0, icon: ClipboardCheck, color: "#d97706" },
    { label: "CAM Due", value: totals.camIcuDue || 0, icon: Brain, color: "#7c3aed" },
    { label: "Avg LOS", value: `${Number(totals.avgLosHours || 0).toFixed(1)}h`, icon: BarChart3, color: "#0f766e" },
  ];

  const requireSelected = () => {
    if (selectedId) return true;
    setToast("Select an ICU admission first.");
    return false;
  };

  useWorkspaceSectionSync({
    moduleId: 38,
    onOverview: () => {
      setModal("");
      setWaitingListOpen(false);
      setShowOrdersWorklist(false);
      setQueueDialogOpen(false);
    },
    onAction: (action) => {
      setWaitingListOpen(false);
      setShowOrdersWorklist(false);
      setQueueDialogOpen(false);
      if (action === "admission") {
        setModal("admission");
        return;
      }
      const normalized =
        action === "scores" ? "score"
          : action === "infusions" ? "infusion"
            : action;
      const selectedActions = new Set([
        "ventilator",
        "score",
        "infusion",
        "disposition",
        "vital",
        "sat",
        "cam",
        "fluid",
        "procedure",
        "device",
        "resuscitation",
        "note",
      ]);
      if (selectedActions.has(normalized) && requireSelected()) {
        setModal(normalized);
      }
    },
  });
  const closeAfter = (message: string) => {
    setToast(message);
    setModal("");
    return load();
  };

  const saveAdmission = (event: FormEvent) => {
    event.preventDefault();
    setSaving("admission");
    api.post("/icu/admission", {
      ...admissionForm,
      mechanicalVentilation: admissionForm.mechanicalVentilation,
      fio2: Number(admissionForm.fio2),
      peep: Number(admissionForm.peep),
      tidalVolume: Number(admissionForm.tidalVolume),
      respiratoryRate: Number(admissionForm.respiratoryRate),
      peakPressure: Number(admissionForm.peakPressure),
      plateauPressure: Number(admissionForm.plateauPressure),
      admittedAt: dateTimeValue(todayValue(), nowTime()),
    }).then((res: any) => {
      setSelectedId(res.data?.icuAdmissionId || "");
      return closeAfter("ICU admission created and ventilator baseline recorded if applicable.");
    }).catch((error: any) => setToast(error?.response?.data?.message || "ICU admission failed.")).finally(() => setSaving(""));
  };

  const saveScore = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("score");
    api.post("/icu/score", { icuAdmissionId: selectedId, ...scoreForm })
      .then((res: any) => closeAfter(`${res.data?.scoreType || scoreForm.scoreType} calculated: ${res.data?.scoreValue ?? ""}${res.data?.mortalityProbability ? `, mortality ${(res.data.mortalityProbability * 100).toFixed(0)}%` : ""}.`))
      .catch((error: any) => setToast(error?.response?.data?.message || "ICU score failed."))
      .finally(() => setSaving(""));
  };

  const saveVentilator = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("ventilator");
    api.post("/icu/ventilator-setting", { icuAdmissionId: selectedId, ...ventForm })
      .then((res: any) => closeAfter(res.data?.generatedAlerts?.length ? "Ventilator settings saved with safety alert generated." : "Ventilator settings saved."))
      .catch((error: any) => setToast(error?.response?.data?.message || "Ventilator record failed."))
      .finally(() => setSaving(""));
  };

  const saveSatSbt = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("sat");
    api.post("/icu/sat-sbt", { icuAdmissionId: selectedId, ...satForm, trialDate: dateTimeValue(todayValue(), nowTime()) })
      .then(() => closeAfter("SAT/SBT trial documented."))
      .catch((error: any) => setToast(error?.response?.data?.message || "SAT/SBT documentation failed."))
      .finally(() => setSaving(""));
  };

  const saveCam = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("cam");
    api.post("/icu/cam-icu", { icuAdmissionId: selectedId, ...camForm, rassScore: Number(camForm.rassScore) })
      .then((res: any) => closeAfter(res.data?.camPositive ? "CAM-ICU positive: care plan and physician alert created." : "CAM-ICU screen saved."))
      .catch((error: any) => setToast(error?.response?.data?.message || "CAM-ICU screen failed."))
      .finally(() => setSaving(""));
  };

  const saveVital = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("vital");
    api.post("/icu/vital", { icuAdmissionId: selectedId, ...vitalForm })
      .then((res: any) => closeAfter(res.data?.generatedAlerts?.length ? "Vitals saved with critical alert generated." : "Vitals saved."))
      .catch((error: any) => setToast(error?.response?.data?.message || "Vital record failed."))
      .finally(() => setSaving(""));
  };

  const saveInfusion = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("infusion");
    api.post("/icu/infusion", { icuAdmissionId: selectedId, ...infusionForm, rate: Number(infusionForm.rate), startedAt: dateTimeValue(todayValue(), nowTime()) })
      .then(() => closeAfter("ICU infusion recorded."))
      .catch((error: any) => setToast(error?.response?.data?.message || "Infusion record failed."))
      .finally(() => setSaving(""));
  };

  const saveNote = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("note");
    api.post("/icu/progress-note", { icuAdmissionId: selectedId, ...noteForm })
      .then(() => closeAfter("ICU progress note saved."))
      .catch((error: any) => setToast(error?.response?.data?.message || "Progress note failed."))
      .finally(() => setSaving(""));
  };

  const saveDisposition = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("disposition");
    api.post("/icu/disposition", { icuAdmissionId: selectedId, ...dispositionForm, disposedAt: dateTimeValue(todayValue(), nowTime()) })
      .then(() => closeAfter("ICU disposition saved and admission status updated."))
      .catch((error: any) => setToast(error?.response?.data?.message || "Disposition failed."))
      .finally(() => setSaving(""));
  };

  const saveFluidBalance = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("fluid");
    api.post("/icu/fluid-balance", { icuAdmissionId: selectedId, recordedAt: new Date().toISOString(), ...Object.fromEntries(Object.entries(fluidForm).map(([k, v]) => [k, typeof v === "string" && k !== "hourInterval" && k !== "notes" ? Number(v) : v])) })
      .then((res: any) => closeAfter(`Fluid balance recorded. Net balance: ${res.data?.netBalanceMl ?? ""}ml. ${res.data?.status === "POSITIVE_FLUID_OVERLOAD_RISK" ? "⚠ Positive balance — fluid overload risk." : res.data?.status === "NEGATIVE_DEFICIT_RISK" ? "⚠ Negative balance — deficit risk." : "Balance within normal range."}`))
      .catch((error: any) => setToast(error?.response?.data?.message || "Fluid balance record failed."))
      .finally(() => setSaving(""));
  };

  const saveProcedure = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("procedure");
    api.post("/icu/procedures", { icuAdmissionId: selectedId, performedAt: new Date().toISOString(), ...procForm, attempts: Number(procForm.attempts) })
      .then((res: any) => closeAfter(res.data?.safetyFlag ? "Procedure recorded — safety flag raised. Review complications." : "Bedside procedure documented with sterile checklist."))
      .catch((error: any) => setToast(error?.response?.data?.message || "Procedure record failed."))
      .finally(() => setSaving(""));
  };

  const saveDevice = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("device");
    api.post("/icu/invasive-devices", { icuAdmissionId: selectedId, ...deviceForm })
      .then(() => closeAfter("Invasive device registered with bundle compliance tracking."))
      .catch((error: any) => setToast(error?.response?.data?.message || "Device registration failed."))
      .finally(() => setSaving(""));
  };

  const saveResuscitation = (event: FormEvent) => {
    event.preventDefault();
    if (!requireSelected()) return;
    setSaving("resuscitation");
    api.post("/icu/resuscitation", { icuAdmissionId: selectedId, ...resuscForm, shocksDeliveredCount: Number(resuscForm.shocksDeliveredCount), adrenalineRoundsCount: Number(resuscForm.adrenalineRoundsCount), durationMinutes: Number(resuscForm.durationMinutes) })
      .then((res: any) => closeAfter(`CPR event documented. Outcome: ${res.data?.outcome || resuscForm.outcome}.`))
      .catch((error: any) => setToast(error?.response?.data?.message || "Resuscitation record failed."))
      .finally(() => setSaving(""));
  };

  const modalTitle: Record<string, string> = {
    admission: "ICU Admission",
    score: "APACHE II / SOFA Score",
    ventilator: "Ventilator Parameters",
    sat: "SAT/SBT Trial",
    cam: "CAM-ICU Screening",
    vital: "ICU Vitals",
    infusion: "Infusion / Sedation",
    note: "Progress Note",
    disposition: "Disposition",
    fluid: "Fluid Balance (Hourly)",
    procedure: "Bedside Procedure Record",
    device: "Invasive Device Registry",
    resuscitation: "Resuscitation / CPR Event",
  };

  return (
    <div className="nursing-view icu-view">
      <div className="pv-header icu-header">
        <div>
          <h2 className="pv-title">ICU</h2>
          <p className="pv-subtitle">Severity scoring, ventilator safety, SAT/SBT tracking, CAM-ICU screening, and critical care alerts.</p>
        </div>
        <div className="nursing-header-actions">
          <button
            className="icu-btn"
            style={{ background: '#059669', color: 'white', borderColor: '#059669' }}
            onClick={() => setShowOrdersWorklist(true)}
            type="button"
          >
            <Layers size={15} /> ICU Orders Worklist
          </button>
          <button className="icu-btn is-neutral" onClick={() => void load()} type="button"><RefreshCw size={15} /> Refresh</button>
          <button className="icu-btn is-primary" onClick={() => setModal("admission")} type="button"><UserPlus size={15} /> ICU Admission</button>
          <button className="icu-btn is-info" onClick={() => requireSelected() && setModal("score")} type="button"><BarChart3 size={15} /> APACHE/SOFA</button>
        </div>
      </div>

      {notice ? (
        <div className={`module-notice-toast icu-notification is-${/failed|required|critical|positive|alert|not permitted|not licensed|restricted|unavailable|denied|unauthorized|403|401|error/i.test(notice) ? "warning" : "success"}`} role="status" aria-live="polite">
          <div className="icu-notification-content"><span className="icu-notification-icon"><HeartPulse size={18} /></span><span><strong>ICU Update</strong><span>{notice}</span></span></div>
          <button type="button" className="module-notice-close icu-notification-close" aria-label="Dismiss ICU notification" onClick={() => setNotice("")}><X size={16} /></button>
        </div>
      ) : null}

      {waitingListOpen ? (
        <div className="module-form-overlay">
          <section className="module-form-panel icu-modal" role="dialog" aria-modal="true" aria-labelledby="icu-waiting-title">
            <div className="module-form-header"><div className="module-form-icon"><ClipboardCheck size={20} /></div><div><p className="module-form-kicker">ICU QUEUE</p><h3 id="icu-waiting-title" className="module-form-title">Open Waiting List</h3></div><button type="button" className="module-form-close" onClick={() => setWaitingListOpen(false)}><X size={18} /></button></div>
            <div className="module-form-body">
              <p className="pv-subtitle">Patients currently queued to the ICU service point.</p>
              <div className="pv-table-wrap"><table className="pv-table"><thead><tr><th>Token</th><th>Patient</th><th>Priority</th><th>Queued</th><th>Status</th></tr></thead><tbody>
                {waitingListLoading ? <tr><td colSpan={5} className="pv-empty">Loading ICU waiting list...</td></tr> : waitingListRows.length === 0 ? <tr><td colSpan={5} className="pv-empty">No patients are waiting for ICU.</td></tr> : waitingListRows.map((row, index) => <tr key={row.tokenId || row.id || `${row.patientId}-${index}`}><td>{row.tokenNumber || "-"}</td><td>{row.patientName || row.name || row.patientCode || row.patientId || "Unnamed patient"}</td><td>{row.priority || "GENERAL"}</td><td>{row.issuedAt ? fmt(row.issuedAt) : "-"}</td><td>{row.status || "WAITING"}</td></tr>)}
              </tbody></table></div>
            </div>
            <div className="module-form-footer"><button type="button" className="icu-btn is-neutral" onClick={() => setWaitingListOpen(false)}>Close</button><button type="button" className="icu-btn is-info" onClick={loadWaitingList} disabled={waitingListLoading}><RefreshCw size={15} /> Refresh</button></div>
          </section>
        </div>
      ) : null}

      <div className="icu-stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;
          return <article key={card.label} className="pv-stat-card icu-stat" style={{ borderLeftColor: card.color }}><div className="icu-stat-copy"><p className="pv-stat-label">{card.label}</p><p className="pv-stat-value">{card.value}</p><span>Current ICU overview</span></div><span className="icu-stat-icon" style={{ color: card.color, backgroundColor: `${card.color}14` }}><Icon size={19} /></span></article>;
        })}
      </div>

      <div className="icu-workspace">
        <div className="icu-list-stack">
        <section className="icu-panel icu-toolbar-panel">
          <div className="icu-toolbar">
            <div className="icu-toolbar-heading"><span>ICU admissions</span><strong>{filtered.length} {filtered.length === 1 ? "patient" : "patients"}</strong></div>
            <div className="icu-filter-field icu-search-field"><Search size={16} aria-hidden="true" /><input aria-label="Search ICU admissions" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patient, MRN, diagnosis, or bed..." />{search ? <button type="button" onClick={() => setSearch("")} aria-label="Clear ICU search"><X size={15} /></button> : null}</div>
            <label className="icu-filter-field icu-status-field"><span>Status</span><select aria-label="Filter ICU admissions by status" value={status} onChange={(e) => setStatus(e.target.value)}><option>ACTIVE</option><option>ALL</option><option>DISCHARGED</option><option>DECEASED</option><option>TRANSFERRED</option></select></label>
          </div>
        </section>
        <section className="icu-panel icu-list-panel">
          <div className="pv-table-wrap icu-table-wrap">
            <table className="pv-table icu-table">
              <thead><tr><th scope="col">Patient</th><th scope="col">Bed</th><th scope="col">Primary diagnosis</th><th scope="col">Ventilation</th><th scope="col">Status</th><th scope="col">Admitted</th></tr></thead>
              <tbody>
                {filtered.map((row) => <tr key={row.icuAdmissionId} className={selectedId === row.icuAdmissionId ? "selected" : ""} onClick={() => setSelectedId(row.icuAdmissionId)}>
                  <td className="icu-patient-cell"><strong>{patientName(row)}</strong><span>{row.patientCode || row.patientId || "No patient code"}</span></td>
                  <td><span className="icu-bed-chip">{row.bedLocation || "Unassigned"}</span></td>
                  <td className="icu-diagnosis-cell">{row.primaryDiagnosis || row.reasonForAdmission || "ICU care"}</td>
                  <td><span className={`icu-ventilation-chip ${String(row.ventilationStatus || "OFF").toLowerCase()}`}>{row.ventilationStatus || "OFF"}</span></td>
                  <td><span className={`icu-status ${statusClass(row.status)}`}>{row.status || "ACTIVE"}</span></td>
                  <td><time className="icu-admitted-time">{fmt(row.admittedAt || row.createdAt)}</time></td>
                </tr>)}
                {!filtered.length ? <tr><td colSpan={6} className="pv-empty">{loading ? <><LoadingSpinner size="md" /> Loading ICU admissions…</> : "No ICU admissions match this filter."}</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
        </div>

        <aside className="icu-panel icu-case-panel">
          <div className="icu-case-head">
            <div><span>Selected patient</span><strong>{selected ? patientName(selected) : "No patient selected"}</strong><p>{selected ? `${selected.bedLocation || "No bed"} | ${selected.primaryDiagnosis || "No diagnosis"}` : "Select a patient from the ICU table."}</p></div>
            {selected ? <span className={`icu-status ${statusClass(selected.status)}`}>{selected.status}</span> : null}
          </div>
          <div className="icu-action-grid">
            <button onClick={() => requireSelected() && setModal("score")} type="button"><BarChart3 size={16} /> APACHE/SOFA</button>
            <button onClick={() => requireSelected() && setModal("ventilator")} type="button"><Wind size={16} /> Ventilator</button>
            <button onClick={() => requireSelected() && setModal("sat")} type="button"><ClipboardCheck size={16} /> SAT/SBT</button>
            <button onClick={() => requireSelected() && setModal("cam")} type="button"><Brain size={16} /> CAM-ICU</button>
            <button onClick={() => requireSelected() && setModal("vital")} type="button"><Thermometer size={16} /> Vitals</button>
            <button onClick={() => requireSelected() && setModal("infusion")} type="button"><Activity size={16} /> Infusion</button>
            <button onClick={() => requireSelected() && setModal("note")} type="button"><FileText size={16} /> Note</button>
            <button onClick={() => requireSelected() && setModal("disposition")} type="button"><Stethoscope size={16} /> Disposition</button>
            <button onClick={() => requireSelected() && setModal("fluid")} type="button"><Activity size={16} /> Fluid Balance</button>
            <button onClick={() => requireSelected() && setModal("procedure")} type="button"><Plus size={16} /> Procedure</button>
            <button onClick={() => requireSelected() && setModal("device")} type="button"><HeartPulse size={16} /> Inv. Device</button>
            <button onClick={() => requireSelected() && setModal("resuscitation")} type="button"><AlertTriangle size={16} /> CPR / Resus</button>
          </div>
          <div className="icu-safety-strip">
            <div><span>SAT/SBT Due</span><strong>{(dashboard?.satSbtDue || []).some((row: any) => row.icuAdmissionId === selectedId) ? "YES" : "NO"}</strong></div>
            <div><span>CAM Due</span><strong>{(dashboard?.camIcuDue || []).some((row: any) => row.icuAdmissionId === selectedId) ? "YES" : "NO"}</strong></div>
            <div><span>Alerts</span><strong>{(dashboard?.recentAlerts || []).filter((row: any) => row.icuAdmissionId === selectedId).length}</strong></div>
            <div><span>Devices</span><strong>{devices.filter((d) => d.icuAdmissionId === selectedId || !d.icuAdmissionId).length}</strong></div>
            <div><span>Device &gt;72h</span><strong style={{ color: devices.some((d) => (d.daysInPlace || 0) >= 3) ? "#dc2626" : "inherit" }}>{devices.some((d) => (d.daysInPlace || 0) >= 3) ? "REVIEW" : "OK"}</strong></div>
          </div>
          <div className="icu-timeline">
            <h3><Activity size={16} /> ICU Timeline</h3>
            {timeline.slice(-9).reverse().map((row) => <article key={row.id}><span>{fmt(row.createdAt)}</span><strong>{String(row.type).replace(/ICU_/g, "").replace(/_/g, " ")}</strong></article>)}
            {!timeline.length ? <p className="pv-empty">Timeline appears after ICU records are saved.</p> : null}
          </div>
          <div className="icu-alert-list">
            <h3><AlertTriangle size={16} /> Recent Alerts</h3>
            {(dashboard?.recentAlerts || []).filter((row: any) => row.icuAdmissionId === selectedId).slice(0, 4).map((row: any) => <article key={row.icuAlertId || row.id}><span>{row.severity}</span><strong>{row.message}</strong></article>)}
            {!(dashboard?.recentAlerts || []).filter((row: any) => row.icuAdmissionId === selectedId).length ? <p className="pv-empty">No active alerts for selected patient.</p> : null}
          </div>
        </aside>
      </div>

      {modal ? (
        <StagedFormModal
          open={Boolean(modal)}
          onClose={() => setModal("")}
          moduleTitle="ICU & Critical Care"
          moduleSubtitle="Clinical workflow stages"
          stages={[
            { key: "admission", title: "Admission", subtitle: "Admit & ventilation" },
            { key: "vital", title: "Vitals", subtitle: "Serial bedside obs", disabled: !selectedId, requiresSelection: true },
            { key: "score", title: "SOFA / APACHE", subtitle: "Severity scoring", disabled: !selectedId, requiresSelection: true },
            { key: "ventilator", title: "Ventilator", subtitle: "Mode & settings", disabled: !selectedId, requiresSelection: true },
            { key: "sat", title: "SAT / SBT", subtitle: "Weaning trial", disabled: !selectedId, requiresSelection: true },
            { key: "cam", title: "CAM-ICU", subtitle: "Delirium screen", disabled: !selectedId, requiresSelection: true },
            { key: "infusion", title: "Infusions", subtitle: "Vasopressors & pump", disabled: !selectedId, requiresSelection: true },
            { key: "fluid", title: "Fluid Balance", subtitle: "Intake & output", disabled: !selectedId, requiresSelection: true },
            { key: "procedure", title: "Procedures", subtitle: "Lines & airway", disabled: !selectedId, requiresSelection: true },
            { key: "device", title: "Devices", subtitle: "Lines & bundles", disabled: !selectedId, requiresSelection: true },
            { key: "resuscitation", title: "CPR / Code", subtitle: "Resuscitation log", disabled: !selectedId, requiresSelection: true },
            { key: "note", title: "Progress Note", subtitle: "ICU round note", disabled: !selectedId, requiresSelection: true },
            { key: "disposition", title: "Disposition", subtitle: "Step-down / exit", disabled: !selectedId, requiresSelection: true },
          ] as StagedFormStage[]}
          activeStage={modal}
          onStageChange={(stage) => setModal(stage as any)}
          heading={modalTitle[modal]}
          description="Complete the clinical parameters below and review before saving to the ICU record."
          banner={{
            label: "SELECTED ICU PATIENT",
            title: selected ? patientName(selected) : "New ICU Admission",
            line: selected ? `${selected.bedLocation || "ICU Bed"} · ${selected.primaryDiagnosis || "Critical Care"}` : "Select or admit a patient",
            chip: selected ? (selected.mechanicalVentilation ? "VENTILATED" : "MONITORED") : "ADMIT",
            chipTone: selected?.mechanicalVentilation ? "warn" : "ok",
          }}
          saving={Boolean(saving)}
          onSubmit={
            modal === "admission" ? saveAdmission
              : modal === "score" ? saveScore
              : modal === "ventilator" ? saveVentilator
              : modal === "sat" ? saveSatSbt
              : modal === "cam" ? saveCam
              : modal === "vital" ? saveVital
              : modal === "infusion" ? saveInfusion
              : modal === "note" ? saveNote
              : modal === "disposition" ? saveDisposition
              : modal === "fluid" ? saveFluidBalance
              : modal === "procedure" ? saveProcedure
              : modal === "device" ? saveDevice
              : saveResuscitation
          }
          submitLabel={modalTitle[modal]}
        >
          <div className="icu-form-grid">
            {modal === "admission" ? <>
              <label><span>Patient *</span><select required value={admissionForm.patientId} onChange={(e) => setAdmissionForm({ ...admissionForm, patientId: e.target.value })}><option value="">Select patient</option>{patients.map((row) => <option key={row.id} value={row.id}>{patientName(row)} {row.patientCode ? `(${row.patientCode})` : ""}</option>)}</select></label>
              <label><span>Source</span><select value={admissionForm.source} onChange={(e) => setAdmissionForm({ ...admissionForm, source: e.target.value })}><option>ER</option><option>WARD</option><option>OT</option><option>REFERRAL</option></select></label>
              <label><span>Primary diagnosis *</span><input required value={admissionForm.primaryDiagnosis} onChange={(e) => setAdmissionForm({ ...admissionForm, primaryDiagnosis: e.target.value })} /></label>
              <label><span>Bed location</span><input value={admissionForm.bedLocation} onChange={(e) => setAdmissionForm({ ...admissionForm, bedLocation: e.target.value })} /></label>
              <label className="wide"><span>Reason for admission *</span><textarea required value={admissionForm.reasonForAdmission} onChange={(e) => setAdmissionForm({ ...admissionForm, reasonForAdmission: e.target.value })} /></label>
              <label><span>Infection status</span><input value={admissionForm.infectionStatus} onChange={(e) => setAdmissionForm({ ...admissionForm, infectionStatus: e.target.value })} /></label>
              <label className="icu-check"><input type="checkbox" checked={admissionForm.isolationRequired} onChange={(e) => setAdmissionForm({ ...admissionForm, isolationRequired: e.target.checked })} /> Isolation required</label>
              <label className="icu-check wide"><input type="checkbox" checked={admissionForm.mechanicalVentilation} onChange={(e) => setAdmissionForm({ ...admissionForm, mechanicalVentilation: e.target.checked, ventilationStatus: e.target.checked ? "INTUBATED" : "OFF" })} /> Mechanically ventilated</label>
              {admissionForm.mechanicalVentilation ? <>
                <label><span>Ventilation status</span><select value={admissionForm.ventilationStatus} onChange={(e) => setAdmissionForm({ ...admissionForm, ventilationStatus: e.target.value })}><option>INTUBATED</option><option>WEANING</option><option>EXTUBATED</option><option>OFF</option></select></label>
                <label><span>Mode</span><select value={admissionForm.ventilationMode} onChange={(e) => setAdmissionForm({ ...admissionForm, ventilationMode: e.target.value })}><option>VCV</option><option>PCV</option><option>SIMV</option><option>PSV</option><option>CPAP</option></select></label>
                <label><span>FiO2 %</span><input value={admissionForm.fio2} onChange={(e) => setAdmissionForm({ ...admissionForm, fio2: e.target.value })} /></label>
                <label><span>PEEP</span><input value={admissionForm.peep} onChange={(e) => setAdmissionForm({ ...admissionForm, peep: e.target.value })} /></label>
                <label><span>Tidal volume</span><input value={admissionForm.tidalVolume} onChange={(e) => setAdmissionForm({ ...admissionForm, tidalVolume: e.target.value })} /></label>
                <label><span>Ventilator rate</span><input value={admissionForm.respiratoryRate} onChange={(e) => setAdmissionForm({ ...admissionForm, respiratoryRate: e.target.value })} /></label>
                <label><span>Peak pressure</span><input value={admissionForm.peakPressure} onChange={(e) => setAdmissionForm({ ...admissionForm, peakPressure: e.target.value })} /></label>
                <label><span>Plateau pressure</span><input value={admissionForm.plateauPressure} onChange={(e) => setAdmissionForm({ ...admissionForm, plateauPressure: e.target.value })} /></label>
              </> : null}
            </> : null}

            {modal === "score" ? <>
              <label><span>Score type</span><select value={scoreForm.scoreType} onChange={(e) => setScoreForm({ ...scoreForm, scoreType: e.target.value })}><option>SOFA</option><option>APACHE_II</option></select></label>
              {Object.entries(scoreForm).filter(([key]) => !["scoreType", "notes", "vasopressors"].includes(key)).map(([key, value]) => <label key={key}><span>{key.replace(/([A-Z])/g, " $1")}</span><input value={String(value)} onChange={(e) => setScoreForm({ ...scoreForm, [key]: e.target.value })} /></label>)}
              <label className="icu-check wide"><input type="checkbox" checked={scoreForm.vasopressors} onChange={(e) => setScoreForm({ ...scoreForm, vasopressors: e.target.checked })} /> On vasopressors</label>
              <label className="wide"><span>Notes</span><textarea value={scoreForm.notes} onChange={(e) => setScoreForm({ ...scoreForm, notes: e.target.value })} /></label>
            </> : null}

            {modal === "ventilator" ? <>
              {Object.entries(ventForm).map(([key, value]) => key === "ventilationStatus" || key === "mode" ? <label key={key}><span>{key}</span><select value={String(value)} onChange={(e) => setVentForm({ ...ventForm, [key]: e.target.value })}>{key === "ventilationStatus" ? ["INTUBATED", "WEANING", "EXTUBATED", "OFF"].map((v) => <option key={v}>{v}</option>) : ["VCV", "PCV", "SIMV", "PSV", "CPAP"].map((v) => <option key={v}>{v}</option>)}</select></label> : <label key={key} className={key.includes("Justification") || key === "notes" || key === "weaningPlan" ? "wide" : ""}><span>{key.replace(/([A-Z])/g, " $1")}</span>{key.includes("Justification") || key === "notes" || key === "weaningPlan" ? <textarea value={String(value)} onChange={(e) => setVentForm({ ...ventForm, [key]: e.target.value })} /> : <input value={String(value)} onChange={(e) => setVentForm({ ...ventForm, [key]: e.target.value })} />}</label>)}
            </> : null}

            {modal === "sat" ? <>
              <label className="icu-check"><input type="checkbox" checked={satForm.satPerformed} onChange={(e) => setSatForm({ ...satForm, satPerformed: e.target.checked })} /> SAT performed</label>
              <label><span>SAT result</span><select value={satForm.satResult} onChange={(e) => setSatForm({ ...satForm, satResult: e.target.value })}><option>PASSED</option><option>FAILED</option></select></label>
              <label className="icu-check"><input type="checkbox" checked={satForm.sbtPerformed} onChange={(e) => setSatForm({ ...satForm, sbtPerformed: e.target.checked })} /> SBT performed</label>
              <label><span>SBT result</span><select value={satForm.sbtResult} onChange={(e) => setSatForm({ ...satForm, sbtResult: e.target.value })}><option>PASSED</option><option>FAILED</option></select></label>
              <label className="icu-check wide"><input type="checkbox" checked={satForm.extubationReady} onChange={(e) => setSatForm({ ...satForm, extubationReady: e.target.checked })} /> Extubation ready</label>
              <label className="wide"><span>Deferred reason</span><textarea value={satForm.deferredReason} onChange={(e) => setSatForm({ ...satForm, deferredReason: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={satForm.notes} onChange={(e) => setSatForm({ ...satForm, notes: e.target.value })} /></label>
            </> : null}

            {modal === "cam" ? <>
              {(["acuteChange", "inattention", "alteredConsciousness", "disorganizedThinking"] as const).map((key) => <label key={key} className="icu-check"><input type="checkbox" checked={camForm[key]} onChange={(e) => setCamForm({ ...camForm, [key]: e.target.checked })} /> {key.replace(/([A-Z])/g, " $1")}</label>)}
              <label><span>RASS score</span><input value={camForm.rassScore} onChange={(e) => setCamForm({ ...camForm, rassScore: e.target.value })} /></label>
              <label className="wide"><span>Care plan adjustment</span><textarea value={camForm.carePlanAdjustment} onChange={(e) => setCamForm({ ...camForm, carePlanAdjustment: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={camForm.notes} onChange={(e) => setCamForm({ ...camForm, notes: e.target.value })} /></label>
            </> : null}

            {modal === "vital" ? <>
              {Object.entries(vitalForm).map(([key, value]) => <label key={key} className={key === "notes" ? "wide" : ""}><span>{key.replace(/([A-Z])/g, " $1")}</span>{key === "notes" ? <textarea value={String(value)} onChange={(e) => setVitalForm({ ...vitalForm, [key]: e.target.value })} /> : <input value={String(value)} onChange={(e) => setVitalForm({ ...vitalForm, [key]: e.target.value })} />}</label>)}
            </> : null}

            {modal === "infusion" ? <>
              <label><span>Medication *</span><input required value={infusionForm.medication} onChange={(e) => setInfusionForm({ ...infusionForm, medication: e.target.value })} /></label>
              <label><span>Infusion type</span><select value={infusionForm.infusionType} onChange={(e) => setInfusionForm({ ...infusionForm, infusionType: e.target.value })}><option>VASOPRESSOR</option><option>SEDATION</option><option>ANALGESIA</option><option>INSULIN</option><option>FLUID</option><option>OTHER</option></select></label>
              <label><span>Rate</span><input value={infusionForm.rate} onChange={(e) => setInfusionForm({ ...infusionForm, rate: e.target.value })} /></label>
              <label><span>Unit</span><input value={infusionForm.unit} onChange={(e) => setInfusionForm({ ...infusionForm, unit: e.target.value })} /></label>
              <label><span>Pump type</span><input value={infusionForm.pumpType} onChange={(e) => setInfusionForm({ ...infusionForm, pumpType: e.target.value })} /></label>
              <label className="wide"><span>Dose change reason</span><textarea value={infusionForm.doseChangeReason} onChange={(e) => setInfusionForm({ ...infusionForm, doseChangeReason: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={infusionForm.notes} onChange={(e) => setInfusionForm({ ...infusionForm, notes: e.target.value })} /></label>
            </> : null}

            {modal === "note" ? <>
              {Object.entries(noteForm).map(([key, value]) => <label key={key} className="wide"><span>{key.replace(/([A-Z])/g, " $1")}</span><textarea value={String(value)} onChange={(e) => setNoteForm({ ...noteForm, [key]: e.target.value })} /></label>)}
            </> : null}

            {modal === "disposition" ? <>
              <label><span>Outcome</span><select value={dispositionForm.outcome} onChange={(e) => setDispositionForm({ ...dispositionForm, outcome: e.target.value })}><option>WARD</option><option>STEP_DOWN</option><option>HOME</option><option>TRANSFERRED</option><option>MORTUARY</option><option>DECEASED</option></select></label>
              <label><span>Transfer destination</span><input value={dispositionForm.transferDestination} onChange={(e) => setDispositionForm({ ...dispositionForm, transferDestination: e.target.value })} /></label>
              <label className="wide"><span>Condition at discharge</span><textarea value={dispositionForm.conditionAtDischarge} onChange={(e) => setDispositionForm({ ...dispositionForm, conditionAtDischarge: e.target.value })} /></label>
              <label className="wide"><span>Final diagnosis</span><textarea value={dispositionForm.finalDiagnosis} onChange={(e) => setDispositionForm({ ...dispositionForm, finalDiagnosis: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={dispositionForm.notes} onChange={(e) => setDispositionForm({ ...dispositionForm, notes: e.target.value })} /></label>
            </> : null}

            {modal === "fluid" ? <>
              <label><span>Hour interval *</span><input required value={fluidForm.hourInterval} onChange={(e) => setFluidForm({ ...fluidForm, hourInterval: e.target.value })} placeholder="e.g. 08:00 - 09:00" /></label>
              <label><span>Oral / NG intake (ml)</span><input type="number" min="0" value={fluidForm.intakeOralNgMl} onChange={(e) => setFluidForm({ ...fluidForm, intakeOralNgMl: e.target.value })} /></label>
              <label><span>IV intake (ml)</span><input type="number" min="0" value={fluidForm.intakeIvMl} onChange={(e) => setFluidForm({ ...fluidForm, intakeIvMl: e.target.value })} /></label>
              <label><span>Blood products (ml)</span><input type="number" min="0" value={fluidForm.intakeBloodProductsMl} onChange={(e) => setFluidForm({ ...fluidForm, intakeBloodProductsMl: e.target.value })} /></label>
              <label><span>Infusions (ml)</span><input type="number" min="0" value={fluidForm.intakeInfusionsMl} onChange={(e) => setFluidForm({ ...fluidForm, intakeInfusionsMl: e.target.value })} /></label>
              <label><span>Urine output (ml)</span><input type="number" min="0" value={fluidForm.outputUrineMl} onChange={(e) => setFluidForm({ ...fluidForm, outputUrineMl: e.target.value })} /></label>
              <label><span>Drain output (ml)</span><input type="number" min="0" value={fluidForm.outputDrainsMl} onChange={(e) => setFluidForm({ ...fluidForm, outputDrainsMl: e.target.value })} /></label>
              <label><span>NG aspirate (ml)</span><input type="number" min="0" value={fluidForm.outputNgAspirateMl} onChange={(e) => setFluidForm({ ...fluidForm, outputNgAspirateMl: e.target.value })} /></label>
              <label><span>Stool (ml)</span><input type="number" min="0" value={fluidForm.outputStoolMl} onChange={(e) => setFluidForm({ ...fluidForm, outputStoolMl: e.target.value })} /></label>
              <label><span>Dialysis output (ml)</span><input type="number" min="0" value={fluidForm.outputDialysisMl} onChange={(e) => setFluidForm({ ...fluidForm, outputDialysisMl: e.target.value })} /></label>
              <label><span>Insensible loss (ml)</span><input type="number" min="0" value={fluidForm.insensibleLossMl} onChange={(e) => setFluidForm({ ...fluidForm, insensibleLossMl: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={fluidForm.notes} onChange={(e) => setFluidForm({ ...fluidForm, notes: e.target.value })} /></label>
            </> : null}

            {modal === "procedure" ? <>
              <label><span>Procedure type</span><select value={procForm.procedureType} onChange={(e) => setProcForm({ ...procForm, procedureType: e.target.value })}><option>CENTRAL_LINE</option><option>ARTERIAL_LINE</option><option>THORACOCENTESIS</option><option>PARACENTESIS</option><option>INTUBATION</option><option>TRACHEOSTOMY</option><option>LUMBAR_PUNCTURE</option><option>PERICARDIOCENTESIS</option><option>OTHER</option></select></label>
              <label><span>Operator name *</span><input required value={procForm.operatorName} onChange={(e) => setProcForm({ ...procForm, operatorName: e.target.value })} /></label>
              <label><span>Supervisor name</span><input value={procForm.supervisorName} onChange={(e) => setProcForm({ ...procForm, supervisorName: e.target.value })} /></label>
              <label><span>Anatomical site</span><input value={procForm.anatomicalSite} onChange={(e) => setProcForm({ ...procForm, anatomicalSite: e.target.value })} /></label>
              <label className="wide"><span>Indication *</span><textarea required value={procForm.indication} onChange={(e) => setProcForm({ ...procForm, indication: e.target.value })} /></label>
              <label><span>Attempts</span><input type="number" min="1" value={procForm.attempts} onChange={(e) => setProcForm({ ...procForm, attempts: e.target.value })} /></label>
              <label><span>Complications</span><select value={procForm.complications} onChange={(e) => setProcForm({ ...procForm, complications: e.target.value })}><option>NONE</option><option>ARTERIAL_PUNCTURE</option><option>HAEMATOMA</option><option>PNEUMOTHORAX</option><option>INFECTION</option><option>HAEMORRHAGE</option><option>CARDIAC_ARREST</option><option>OTHER</option></select></label>
              <label className="icu-check"><input type="checkbox" checked={procForm.ultrasoundGuidance} onChange={(e) => setProcForm({ ...procForm, ultrasoundGuidance: e.target.checked })} /> Ultrasound guidance used</label>
              <label className="icu-check"><input type="checkbox" checked={procForm.sterileChecklistVerified} onChange={(e) => setProcForm({ ...procForm, sterileChecklistVerified: e.target.checked })} /> Sterile checklist verified</label>
              <label className="wide"><span>Verification notes</span><textarea value={procForm.verificationNotes} onChange={(e) => setProcForm({ ...procForm, verificationNotes: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={procForm.notes} onChange={(e) => setProcForm({ ...procForm, notes: e.target.value })} /></label>
            </> : null}

            {modal === "device" ? <>
              <label><span>Device type</span><select value={deviceForm.deviceType} onChange={(e) => setDeviceForm({ ...deviceForm, deviceType: e.target.value })}><option>CVC</option><option>ARTERIAL_LINE</option><option>URINARY_CATHETER</option><option>PERIPHERAL_IV</option><option>PICC</option><option>DIALYSIS_CATHETER</option><option>CHEST_DRAIN</option><option>ETT</option><option>OTHER</option></select></label>
              <label><span>Anatomical site</span><input value={deviceForm.anatomicalSite} onChange={(e) => setDeviceForm({ ...deviceForm, anatomicalSite: e.target.value })} /></label>
              <label><span>Inserted by *</span><input required value={deviceForm.insertedBy} onChange={(e) => setDeviceForm({ ...deviceForm, insertedBy: e.target.value })} /></label>
              <label><span>Insertion date</span><input type="date" value={deviceForm.insertionDate} onChange={(e) => setDeviceForm({ ...deviceForm, insertionDate: e.target.value })} /></label>
              <label><span>Dressing status</span><select value={deviceForm.dressingStatus} onChange={(e) => setDeviceForm({ ...deviceForm, dressingStatus: e.target.value })}><option>CLEAN_INTACT</option><option>SOILED</option><option>CHANGED</option><option>DUE_FOR_CHANGE</option></select></label>
              <label className="icu-check"><input type="checkbox" checked={deviceForm.bundleCompliance} onChange={(e) => setDeviceForm({ ...deviceForm, bundleCompliance: e.target.checked })} /> Bundle compliance verified</label>
              <label className="wide"><span>Notes</span><textarea value={deviceForm.notes} onChange={(e) => setDeviceForm({ ...deviceForm, notes: e.target.value })} /></label>
              {devices.length > 0 ? <div className="wide" style={{ background: "var(--sheet)", borderRadius: 7, padding: "9px 12px", fontSize: 12.5, border: "1px solid var(--line)" }}><strong>Active devices:</strong><ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{devices.slice(0, 5).map((d, i) => <li key={i}>{d.deviceType} — {d.anatomicalSite} ({d.daysInPlace ?? "?"}d){(d.daysInPlace || 0) >= 3 ? " ⚠ Review" : ""}</li>)}</ul></div> : null}
            </> : null}

            {modal === "resuscitation" ? <>
              <label><span>CPR start time</span><input type="datetime-local" value={resuscForm.cprStartTime} onChange={(e) => setResuscForm({ ...resuscForm, cprStartTime: e.target.value })} /></label>
              <label><span>CPR end time</span><input type="datetime-local" value={resuscForm.cprEndTime} onChange={(e) => setResuscForm({ ...resuscForm, cprEndTime: e.target.value })} /></label>
              <label><span>Duration (minutes)</span><input type="number" min="1" value={resuscForm.durationMinutes} onChange={(e) => setResuscForm({ ...resuscForm, durationMinutes: e.target.value })} /></label>
              <label><span>Initial rhythm</span><select value={resuscForm.initialRhythm} onChange={(e) => setResuscForm({ ...resuscForm, initialRhythm: e.target.value })}><option>VF</option><option>VT</option><option>PEA</option><option>ASYSTOLE</option></select></label>
              <label><span>Shocks delivered</span><input type="number" min="0" value={resuscForm.shocksDeliveredCount} onChange={(e) => setResuscForm({ ...resuscForm, shocksDeliveredCount: e.target.value })} /></label>
              <label><span>Adrenaline rounds</span><input type="number" min="0" value={resuscForm.adrenalineRoundsCount} onChange={(e) => setResuscForm({ ...resuscForm, adrenalineRoundsCount: e.target.value })} /></label>
              <label className="icu-check"><input type="checkbox" checked={resuscForm.amiodaroneGiven} onChange={(e) => setResuscForm({ ...resuscForm, amiodaroneGiven: e.target.checked })} /> Amiodarone given</label>
              <label><span>Airway secured</span><select value={resuscForm.airwaySecuredType} onChange={(e) => setResuscForm({ ...resuscForm, airwaySecuredType: e.target.value })}><option>ETT</option><option>LMA</option><option>BAGMASK</option><option>NONE</option></select></label>
              <label><span>Outcome</span><select value={resuscForm.outcome} onChange={(e) => setResuscForm({ ...resuscForm, outcome: e.target.value })}><option>ROSC_ACHIEVED</option><option>DIED</option><option>ONGOING</option><option>TRANSFERRED</option></select></label>
              {resuscForm.outcome === "ROSC_ACHIEVED" ? <label><span>Post-ROSC pupils</span><select value={resuscForm.postRoscPupils} onChange={(e) => setResuscForm({ ...resuscForm, postRoscPupils: e.target.value })}><option>EQUAL_REACTIVE</option><option>UNEQUAL</option><option>FIXED_DILATED</option><option>PINPOINT</option></select></label> : null}
              <label><span>Team leader *</span><input required value={resuscForm.teamLeaderName} onChange={(e) => setResuscForm({ ...resuscForm, teamLeaderName: e.target.value })} /></label>
              <label className="wide"><span>Reversible causes considered (4Hs / 4Ts)</span><textarea value={resuscForm.reversibleCausesConsidered} onChange={(e) => setResuscForm({ ...resuscForm, reversibleCausesConsidered: e.target.value })} /></label>
              <label className="wide"><span>Notes</span><textarea value={resuscForm.notes} onChange={(e) => setResuscForm({ ...resuscForm, notes: e.target.value })} /></label>
            </> : null}
          </div>
        </StagedFormModal>
      ) : null}

      {showOrdersWorklist && (
        <OrderInbox
          destinationModule="ICU"
          onClose={() => setShowOrdersWorklist(false)}
        />
      )}

      <PatientQueueDialog
        open={queueDialogOpen}
        onClose={() => setQueueDialogOpen(false)}
        sourceModule="icu"
        sourceLabel="ICU / Critical Care"
        defaultDestination="INPATIENT"
        lockedPatient={
          selected?.patientId
            ? {
                id: String(selected.patientId),
                name: patientName(selected),
                mrn: selected.patientCode || "",
              }
            : null
        }
        onQueued={({ patient, destination }) => {
          setToast(`${patient.name} queued to ${destination.label}.`);
          void loadWaitingList();
        }}
      />
    </div>
  );
}
