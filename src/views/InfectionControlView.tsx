import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Biohazard,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Hand,
  Maximize2,
  Minimize2,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";

const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  for (const candidate of [data?.items, data?.rows, data?.results, data?.tokens, data?.data]) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = unwrapRows(candidate);
      if (nested.length) return nested;
    }
  }
  return [];
};
const unwrapObject = (value: any) => value?.data?.data || value?.data || value || {};
const todayValue = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toTimeString().slice(0, 5);
const dateTimeValue = (date: string, time = "00:00") => `${date}T${time || "00:00"}:00`;
const formatDate = (value: any) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};
const patientName = (row: any) => [row?.firstName, row?.lastName].filter(Boolean).join(" ") || row?.patientCode || row?.mrn || "Unnamed patient";
const toneFromNotice = (notice: string) => (/failed|could not|required|alert|quarantine|below|select|denied|blocked/i.test(notice) ? "warning" : "success");

export default function InfectionControlView() {
  const [activeTab, setActiveTab] = useState<"surveillance" | "outbreaks" | "audits" | "environment" | "safety">("surveillance");
  const [dashboard, setDashboard] = useState<any>({});
  const [enterpriseDash, setEnterpriseDash] = useState<any>({});
  const [hai, setHai] = useState<any[]>([]);
  const [labSignals, setLabSignals] = useState<any[]>([]);
  const [isolations, setIsolations] = useState<any[]>([]);
  const [handAudits, setHandAudits] = useState<any[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);
  const [antibiograms, setAntibiograms] = useState<any[]>([]);
  const [outbreaks, setOutbreaks] = useState<any[]>([]);
  const [outbreakRules, setOutbreakRules] = useState<any[]>([]);
  const [investigations, setInvestigations] = useState<any[]>([]);
  const [contactRecords, setContactRecords] = useState<any[]>([]);
  const [auditTemplates, setAuditTemplates] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [ppeStock, setPpeStock] = useState<any>({ items: [], lowStockItems: [] });
  const [capas, setCapas] = useState<any[]>([]);
  const [cleanings, setCleanings] = useState<any[]>([]);
  const [wastes, setWastes] = useState<any[]>([]);
  const [envLogs, setEnvLogs] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [occIncidents, setOccIncidents] = useState<any[]>([]);
  const [trainingCompliance, setTrainingCompliance] = useState<any>({ total: 0, completed: 0, pending: 0, items: [] });
  const [staff, setStaff] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [modal, setModal] = useState("");
  const [saving, setSaving] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [workflowPopup, setWorkflowPopup] = useState<"monitor" | "waiting" | "queue" | "">("");
  const [waitingRows, setWaitingRows] = useState<any[]>([]);
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [queuePatientId, setQueuePatientId] = useState("");
  const [waitingCheckInDate, setWaitingCheckInDate] = useState(todayValue());

  const [haiForm, setHaiForm] = useState({ patientId: "", admissionId: "", wardId: "GENERAL", source: "PASSIVE", haiType: "SUSPECTED_HAI", organism: "", specimenHoursAfterAdmission: "48", diagnosisDate: todayValue(), implicatedDevice: "", treatment: "", investigationResults: "" });
  const [classifyForm, setClassifyForm] = useState({ caseId: "", classification: "CONFIRMED_HAI", investigationStatus: "CLASSIFIED", caseDefinitionVersion: "1.0", labResultId: "", riskFactors: "", investigationResults: "" });
  const [isolationForm, setIsolationForm] = useState({ patientId: "", admissionId: "", precautionType: "CONTACT", organism: "", reason: "", roomType: "", ppeRequired: "", visitorRestrictions: "", createTransferRequest: false, authorizeImmediately: true, startedDate: todayValue(), startedTime: nowTime() });
  const [handForm, setHandForm] = useState({ wardId: "GENERAL", staffRole: "NURSE", moment: "BEFORE_PATIENT_CONTACT", totalOpportunities: "1", opportunitiesTaken: "1", observationPeriodMin: "15", productAvailable: true, sinkFunctional: true, feedbackGiven: true });
  const [cycleForm, setCycleForm] = useState({ autoclaveId: "AUTOCLAVE-1", cycleNumber: "", cycleType: "STEAM", temperatureC: "134", pressureBar: "2.1", holdTimeMin: "4", cycleDate: todayValue(), cycleStartTime: nowTime(), cycleEndTime: nowTime(), chemicalIndicatorResult: "PASS", bowieDickResult: "PASS", biologicalIndicatorResult: "", trays: "", failureAction: "" });
  const [antibiogramForm, setAntibiogramForm] = useState({ organism: "E. coli", periodStart: todayValue(), periodEnd: todayValue(), isolateCount: "30", ciprofloxacin: "67", ceftriaxone: "72", meropenem: "94", vancomycin: "0", notes: "" });
  const [outbreakForm, setOutbreakForm] = useState({ organism: "MRSA", syndrome: "MRSA cluster", wardId: "GENERAL", threshold: "3" });
  const [actionForm, setActionForm] = useState({ outbreakId: "", actionType: "Enhanced cleaning", responsiblePerson: "", actionDate: todayValue(), notes: "", closeOutbreak: false });
  const [ruleForm, setRuleForm] = useState({ ruleName: "", organism: "MRSA", wardId: "", thresholdCases: "3", windowDays: "14" });
  const [contactRecForm, setContactRecForm] = useState({ contactType: "PATIENT", contactLabel: "", wardId: "", inclusionReason: "", followUpAction: "Nasal swab screening" });
  const [auditRunForm, setAuditRunForm] = useState({ auditType: "PPE", wardId: "", scorePercent: "90", riskLevel: "LOW", findingsSummary: "" });
  const [capaForm, setCapaForm] = useState({ sourceType: "AUDIT", findingSummary: "", rootCause: "", correctiveAction: "", preventiveAction: "", responsibleStaff: "", priority: "HIGH", dueDate: todayValue() });
  const [cleanForm, setCleanForm] = useState({ wardId: "", roomLocation: "", cleaningType: "ISOLATION_DISINFECTION", protocolRef: "IPC-CLN-01" });
  const [wasteForm, setWasteForm] = useState({ wasteCategory: "INFECTIOUS", departmentId: "", containerCount: "1", weightKg: "", segregationCompliant: true, contractorName: "", disposalReference: "" });
  const [envForm, setEnvForm] = useState({ category: "WATER_QUALITY", location: "", measuredValue: "", status: "WITHIN_LIMITS", findings: "" });
  const [policyForm, setPolicyForm] = useState({ policyCode: "", title: "", category: "IPC", version: "1.0", description: "", requiresAcknowledgement: true });
  const [occForm, setOccForm] = useState({ category: "NEEDLESTICK_INJURY", departmentId: "", publicSummary: "", staffName: "", affectedStaffId: "", immediateActions: "", sourcePatientId: "", sourceHivStatus: "UNKNOWN", pepInitiated: true, riskLevel: "HIGH" });
  const [trainForm, setTrainForm] = useState({ staffId: "", trainingType: "IPC_HAND_HYGIENE", status: "COMPLETED", notes: "" });
  const [cssdForm, setCssdForm] = useState({ trayBarcode: "", trayName: "Major Surgery Set", stage: "PACKAGING", department: "THEATRE", operator: "", cycleNumber: "", notes: "" });
  const [recallForm, setRecallForm] = useState({ cycleNumber: "", reason: "Biological indicator failed after distribution", urgency: "CRITICAL", affectedTrays: "TRAY-01, TRAY-02" });
  const [exposureForm, setExposureForm] = useState({ staffName: "", staffRole: "Nurse", department: "Emergency", exposureType: "NEEDLESTICK_INJURY", sourcePatientId: "", sourceHivStatus: "UNKNOWN", pepInitiated: true, notes: "" });
  const [contactQuery, setContactQuery] = useState({ ward: "GENERAL", organism: "MRSA" });
  const [contactResults, setContactResults] = useState<any>(null);

  const setToast = (message: string) => {
    setNotice(message);
    if (typeof window !== "undefined") {
      window.setTimeout(() => setNotice((current) => (current === message ? "" : current)), 6500);
    }
  };

  const safeGet = async (url: string, label: string, fallback: any, config?: Record<string, any>) => {
    try {
      return await api.get(url, config);
    } catch (error: any) {
      return { data: fallback, __label: label, __error: error?.response?.data?.message || error?.message || "Request failed", __status: error?.response?.status };
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [
        dashRes,
        entRes,
        haiRes,
        labRes,
        isoRes,
        handRes,
        cycleRes,
        antiRes,
        outRes,
        ruleRes,
        invRes,
        ctRes,
        tmplRes,
        audRes,
        ppeRes,
        capaRes,
        clnRes,
        wstRes,
        envRes,
        polRes,
        occRes,
        trnRes,
        staffRes,
        patientRes,
      ] = await Promise.all([
        safeGet("/infection-control/dashboard", "dashboard", {}),
        safeGet("/infection-control/enterprise-dashboard", "enterprise metrics", {}),
        safeGet("/infection-control/hai", "HAI surveillance", []),
        safeGet("/infection-control/lab-signals", "lab signals", []),
        safeGet("/infection-control/isolations", "isolation precautions", []),
        safeGet("/infection-control/hand-hygiene", "hand hygiene audits", []),
        safeGet("/infection-control/sterilisation-cycles", "CSSD cycles", []),
        safeGet("/infection-control/antibiograms", "antibiograms", []),
        safeGet("/infection-control/outbreaks", "outbreak investigations", []),
        safeGet("/infection-control/outbreak-rules", "outbreak rules", []),
        safeGet("/infection-control/outbreak-investigations", "signal investigations", []),
        safeGet("/infection-control/contact-records", "contact tracing", []),
        safeGet("/infection-control/audit-templates", "audit templates", []),
        safeGet("/infection-control/audits", "audits", []),
        safeGet("/infection-control/ppe-stock", "PPE stock", { items: [], lowStockItems: [] }),
        safeGet("/infection-control/capa", "CAPA", []),
        safeGet("/infection-control/cleaning", "cleaning", []),
        safeGet("/infection-control/waste", "waste", []),
        safeGet("/infection-control/environmental", "environmental", []),
        safeGet("/infection-control/policies", "policies", []),
        safeGet("/infection-control/occupational-incidents", "occupational incidents", []),
        safeGet("/infection-control/training", "training", { total: 0, completed: 0, pending: 0, items: [] }),
        safeGet("/staff", "staff", []),
        safeGet("/patients", "patients", [], { params: { limit: 500 } }),
      ]);
      const haiRows = unwrapRows(haiRes.data);
      setDashboard(unwrapObject(dashRes.data));
      setEnterpriseDash(unwrapObject(entRes.data));
      setHai(haiRows);
      setLabSignals(unwrapRows(labRes.data));
      setIsolations(unwrapRows(isoRes.data));
      setHandAudits(unwrapRows(handRes.data));
      setCycles(unwrapRows(cycleRes.data));
      setAntibiograms(unwrapRows(antiRes.data));
      setOutbreaks(unwrapRows(outRes.data));
      setOutbreakRules(unwrapRows(ruleRes.data));
      setInvestigations(unwrapRows(invRes.data));
      setContactRecords(unwrapRows(ctRes.data));
      setAuditTemplates(unwrapRows(tmplRes.data));
      setAudits(unwrapRows(audRes.data));
      setPpeStock(unwrapObject(ppeRes.data));
      setCapas(unwrapRows(capaRes.data));
      setCleanings(unwrapRows(clnRes.data));
      setWastes(unwrapRows(wstRes.data));
      setEnvLogs(unwrapRows(envRes.data));
      setPolicies(unwrapRows(polRes.data));
      setOccIncidents(unwrapRows(occRes.data));
      setTrainingCompliance(unwrapObject(trnRes.data));
      setStaff(unwrapRows(staffRes.data));
      setPatients(unwrapRows(patientRes.data));
      setSelectedPatientId((current) => current || haiRows[0]?.patientId || "");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Infection control data could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);
  useLiveRefresh(load, { intervalMs: 45000 });

  useEffect(() => {
    const handleSidebarAction = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      if (action === "monitor-patient") setWorkflowPopup("monitor");
      if (action === "queue-patient") setWorkflowPopup("queue");
    };
    const handleWaitingList = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string }>).detail;
      if (detail?.moduleKey !== "infection-control") return;
      setWorkflowPopup("waiting");
      setWorkflowLoading(true);
      api.get("/opd/queue/board", { params: { departmentId: "INFECTION_CONTROL" } })
        .then((response) => setWaitingRows(unwrapRows(response.data)))
        .catch(() => { setWaitingRows([]); setToast("Infection Control waiting list could not be loaded."); })
        .finally(() => setWorkflowLoading(false));
    };
    window.addEventListener("hmis:infection-control-sidebar-action", handleSidebarAction);
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    return () => {
      window.removeEventListener("hmis:infection-control-sidebar-action", handleSidebarAction);
      window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
    };
  }, []);

  const patientLabel = (patientId: string) => {
    const patient = patients.find((row) => row.id === patientId);
    return patient ? `${patientName(patient)} | ${patient.patientCode || patient.mrn || "No MRN"}` : patientId || "-";
  };
  const selectedHai = hai.filter((row) => row.patientId === selectedPatientId);
  const selectedIsolation = isolations.find((row) => row.patientId === selectedPatientId && !row.endedAt);
  const selectedActivityRows = [
    ...isolations.slice(0, 5).map((row) => ({ area: "Isolation", measure: `${patientLabel(row.patientId)} | ${row.precautionType}`, status: row.endedAt ? "ENDED" : row.authorizationStatus || "ACTIVE", date: row.startedAt })),
    ...handAudits.slice(0, 5).map((row) => ({ area: "Hand hygiene", measure: `${row.wardId} | ${row.complianceRate}%`, status: row.complianceRate >= 80 ? "PASS" : "BELOW_TARGET", date: row.auditDate })),
    ...cycles.slice(0, 5).map((row) => ({ area: "CSSD", measure: `${row.autoclaveId} | ${row.cycleNumber}`, status: row.cyclePassed ? "CLEARED" : "QUARANTINED", date: row.cycleStartedAt })),
    ...antibiograms.slice(0, 5).map((row) => ({ area: "Antibiogram", measure: `${row.organism} | ${row.isolateCount} isolates`, status: "PUBLISHED", date: row.periodEnd })),
    ...investigations.slice(0, 5).map((row) => ({ area: "Signal / Outbreak", measure: `${row.organism || row.title} | ${row.wardId || "-"}`, status: row.status, date: row.createdAt })),
  ];

  const filteredHai = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hai.filter((row) => {
      if (filter === "MDRO" && !row.isMultiDrugResistant) return false;
      if (filter === "OPEN" && String(row.outcome || "").toUpperCase() !== "OPEN") return false;
      if (!q) return true;
      return `${patientLabel(row.patientId)} ${row.organism} ${row.haiType} ${row.wardId} ${row.classification}`.toLowerCase().includes(q);
    });
  }, [hai, patients, search, filter]);

  const loadedTotals = dashboard?.totals || {};
  const derivedHandCompliance = handAudits.length
    ? Math.round((handAudits.reduce((sum, row) => sum + Number(row.complianceRate || 0), 0) / handAudits.length) * 10) / 10
    : 0;
  const totals = {
    haiFlags: loadedTotals.haiFlags ?? hai.length,
    activeIsolations: loadedTotals.activeIsolations ?? isolations.filter((row) => !row.endedAt).length,
    handHygieneCompliance: loadedTotals.handHygieneCompliance ?? derivedHandCompliance,
    failedCycles: loadedTotals.failedCycles ?? cycles.filter((row) => !row.cyclePassed).length,
    antibiograms: loadedTotals.antibiograms ?? antibiograms.length,
    openOutbreaks: enterpriseDash?.outbreaks?.officiallyDeclaredOutbreaks ?? loadedTotals.openOutbreaks ?? outbreaks.filter((row) => String(row.status || "").toUpperCase() !== "CLOSED").length,
    sterilisationPassRate: loadedTotals.sterilisationPassRate ?? (cycles.length ? Math.round((cycles.filter((row) => row.cyclePassed).length / cycles.length) * 1000) / 10 : 0),
  };

  const statCards = [
    { label: "HAI Flags", value: totals.haiFlags || 0, color: "#dc2626", icon: Biohazard, action: () => { setActiveTab("surveillance"); setFilter("ALL"); } },
    { label: "Active Isolation", value: totals.activeIsolations || 0, color: "#d97706", icon: ShieldAlert, action: () => openIsolation() },
    { label: "Hand Hygiene", value: `${totals.handHygieneCompliance || 0}%`, color: "#16a34a", icon: Hand, action: () => setModal("hand") },
    { label: "Failed CSSD / PPE Low", value: `${totals.failedCycles || 0} / ${ppeStock?.lowStockItems?.length || 0}`, color: "#991b1b", icon: AlertTriangle, action: () => setActiveTab("audits") },
    { label: "Open CAPA / Signals", value: `${enterpriseDash?.auditsAndCapa?.openCapas ?? capas.filter((c) => c.status !== "CLOSED").length} / ${enterpriseDash?.outbreaks?.signalsPendingReview ?? 0}`, color: "#7c3aed", icon: ClipboardCheck, action: () => setActiveTab("outbreaks") },
    { label: "OHS Incidents", value: enterpriseDash?.occupationalSafetyAggregate?.totalIncidents ?? occIncidents.length, color: "#0891b2", icon: UserCheck, action: () => setActiveTab("safety") },
  ];

  const closeAfter = async (message: string) => {
    setToast(message);
    setModal("");
    await load();
  };
  const openHai = () => {
    setHaiForm((current) => ({ ...current, patientId: selectedPatientId || current.patientId }));
    setModal("hai");
  };
  const openIsolation = () => {
    setIsolationForm((current) => ({ ...current, patientId: selectedPatientId || current.patientId }));
    setModal("isolation");
  };
  const openOutbreakAction = () => {
    if (!outbreaks.length) {
      setToast("Create an outbreak investigation first.");
      return;
    }
    const openOutbreak = outbreaks.find((row) => row.status !== "CLOSED") || outbreaks[0];
    setActionForm((current) => ({ ...current, outbreakId: openOutbreak?.outbreakId || "" }));
    setModal("outbreak-action");
  };

  const runAction = async (key: string, promise: Promise<any>, message: string, close = true) => {
    setSaving(key);
    try {
      const res = await promise;
      if (close) setModal("");
      setToast(message);
      await load();
      return res;
    } catch (error: any) {
      setToast(error?.response?.data?.message || error?.message || "Action blocked or failed.");
      return null;
    } finally {
      setSaving("");
    }
  };

  const saveHai = (event: FormEvent) => {
    event.preventDefault();
    void runAction("hai", api.post("/infection-control/hai", haiForm).then((res) => { setSelectedPatientId(res.data?.patientId || selectedPatientId); return res; }), "HAI surveillance case saved.");
  };
  const saveIsolation = (event: FormEvent) => {
    event.preventDefault();
    void runAction("isolation", api.post("/infection-control/isolations/coordinate", { ...isolationForm }), "Isolation coordinated with Bed Management & Movement.");
  };
  const endIsolation = () => {
    if (!selectedIsolation?.id) {
      setToast("No active isolation is selected for this patient.");
      return;
    }
    void runAction("end-isolation", api.patch(`/infection-control/isolations/${selectedIsolation.id}/review`, { decision: "DISCONTINUE", endedReason: "Clinically cleared by infection control" }), "Isolation precautions discontinued.", false);
  };
  const saveHand = (event: FormEvent) => {
    event.preventDefault();
    void runAction("hand", api.post("/infection-control/hand-hygiene", handForm), "Hand hygiene audit saved.");
  };
  const saveCycle = (event: FormEvent) => {
    event.preventDefault();
    void runAction("cycle", api.post("/infection-control/sterilisation-cycles", { ...cycleForm, cycleStartedAt: dateTimeValue(cycleForm.cycleDate, cycleForm.cycleStartTime), cycleEndedAt: dateTimeValue(cycleForm.cycleDate, cycleForm.cycleEndTime) }), "CSSD sterilisation cycle saved.");
  };
  const saveAntibiogram = (event: FormEvent) => {
    event.preventDefault();
    void runAction("antibiogram", api.post("/infection-control/antibiograms", antibiogramForm), "Antibiogram published for stewardship/CDSS reference.");
  };
  const saveOutbreak = (event: FormEvent) => {
    event.preventDefault();
    void runAction("outbreak", api.post("/infection-control/outbreaks", outbreakForm), "Outbreak investigation opened.");
  };
  const saveOutbreakAction = (event: FormEvent) => {
    event.preventDefault();
    if (!actionForm.outbreakId) return setToast("Select an outbreak first.");
    void runAction("outbreak-action", api.post(`/infection-control/outbreaks/${actionForm.outbreakId}/actions`, actionForm), "Outbreak response action saved.");
  };
  const saveCssdProcessing = (event: FormEvent) => {
    event.preventDefault();
    void runAction("cssd-processing", api.post("/infection-control/cssd-processing", cssdForm), `CSSD Tray ${cssdForm.trayBarcode || "tray"} updated.`);
  };
  const saveRecall = (event: FormEvent) => {
    event.preventDefault();
    void runAction("recall", api.post("/infection-control/recalls", recallForm), "CSSD Recall initiated.");
  };
  const saveExposure = (event: FormEvent) => {
    event.preventDefault();
    void runAction("exposure", api.post("/infection-control/exposures", exposureForm), "Occupational exposure incident logged.");
  };
  const runContactTracing = async () => {
    try {
      const res = await api.get("/infection-control/contact-tracing", { params: contactQuery });
      setContactResults(res.data);
      setToast(`Contact tracing complete: ${res.data?.exposedContactsCount || 0} exposed patient contacts mapped.`);
    } catch {
      setToast("Failed to run contact tracing query.");
    }
  };

  const queueSelectedPatient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!queuePatientId) return setToast("Select a registered patient before queueing.");
    await runAction("queue-patient", api.post("/opd/queue/token", { patientId: queuePatientId, departmentId: "INFECTION_CONTROL", queueType: "INFECTION_CONTROL", priority: "NORMAL" }), "Patient added to Infection Control waiting list.");
    setWorkflowPopup("");
    setQueuePatientId("");
  };

  const checkInQueuedPatient = async (row: any) => {
    const tokenNumber = String(row?.tokenNumber || row?.token || "").trim();
    if (!tokenNumber || !row?.patientId) return setToast("Missing queue token or patient identifier.");
    const checkingOut = String(row?.status || "").toUpperCase() === "IN_SERVICE";
    await runAction("check-in", api.patch("/opd/queue/token/status", { tokenNumber, status: checkingOut ? "COMPLETED" : "IN_SERVICE", checkInDate: waitingCheckInDate, reason: checkingOut ? "Checked out" : "Checked in" }), `Patient status updated.`, false);
    setWaitingRows((cur) => checkingOut ? cur.filter((i) => i.tokenNumber !== tokenNumber) : cur.map((i) => i.tokenNumber === tokenNumber ? { ...i, status: "IN_SERVICE" } : i));
  };

  return (
    <div className="nursing-view infection-view">
      <div className="pv-header">
        <div>
          <h2 className="pv-title">Infection Prevention &amp; Control, Environmental Health &amp; Occupational Safety</h2>
          <p className="pv-subtitle">HAI surveillance, lab signal review, isolation &amp; bed coordination, outbreak signals, audits, CAPA, CSSD, waste, env monitoring &amp; confidential OHS.</p>
        </div>
        <div className="nursing-header-actions">
          <button type="button" className="nursing-secondary-btn" onClick={load}><RefreshCw size={15} /> Refresh</button>
          <button type="button" className="nursing-secondary-btn" onClick={() => setModal("cssd")}><Sparkles size={14} /> CSSD Trays</button>
          <button type="button" className="nursing-secondary-btn text-red-600 border-red-300" onClick={() => setModal("recall")}><AlertTriangle size={14} /> CSSD Recall</button>
          <button type="button" className="nursing-secondary-btn" onClick={() => setModal("occ")}><Biohazard size={14} /> Report Occ Incident</button>
          <button type="button" className="nursing-secondary-btn" onClick={() => setModal("contactTracing")}><Hand size={14} /> Contact Tracing</button>
          <button type="button" className="nursing-action-btn" onClick={openHai}><Plus size={15} /> HAI Flag</button>
          <button type="button" className="nursing-action-btn is-blue" onClick={openIsolation}><ShieldAlert size={15} /> Coordinate Isolation</button>
        </div>
      </div>

      {notice ? (
        <div className={`module-notice-toast is-${toneFromNotice(notice)}`} role="status" aria-live="polite">
          <div><strong>Infection Control</strong><span>{notice}</span></div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")}>×</button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 my-3">
        <button type="button" className={`nursing-secondary-btn ${activeTab === "surveillance" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("surveillance")}>Surveillance &amp; Isolations</button>
        <button type="button" className={`nursing-secondary-btn ${activeTab === "outbreaks" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("outbreaks")}>Outbreak Signals &amp; Contact Tracing</button>
        <button type="button" className={`nursing-secondary-btn ${activeTab === "audits" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("audits")}>Audits, PPE, Cleaning &amp; CSSD</button>
        <button type="button" className={`nursing-secondary-btn ${activeTab === "environment" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("environment")}>CAPA, Waste, Env Health &amp; Policies</button>
        <button type="button" className={`nursing-secondary-btn ${activeTab === "safety" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("safety")}>Occupational Safety &amp; Training</button>
      </div>

      {workflowPopup ? (
        <div className="infection-workflow-backdrop" role="presentation" onClick={() => setWorkflowPopup("")}>
          <section className="infection-workflow-modal" role="dialog" aria-modal="true" aria-labelledby="infection-workflow-title" onClick={(event) => event.stopPropagation()}>
            <header>
              <div><span>INFECTION CONTROL WORKSPACE</span><h2 id="infection-workflow-title">{workflowPopup === "monitor" ? "Monitor infection-control patients" : workflowPopup === "waiting" ? "Infection Control waiting list" : "Queue a patient"}</h2><p>Coordinate isolation precautions and active IPC reviews.</p></div>
              <button type="button" aria-label="Close" onClick={() => setWorkflowPopup("")}><X size={17} /></button>
            </header>
            <div className="infection-workflow-body">
              {workflowPopup === "monitor" ? <div className="infection-workflow-list">{patients.filter((patient) => hai.some((row) => row.patientId === patient.id) || isolations.some((row) => row.patientId === patient.id)).slice(0, 100).map((patient) => <button key={patient.id} type="button" onClick={() => { setSelectedPatientId(patient.id); setWorkflowPopup(""); }}><strong>{patientName(patient)}</strong><span>{patientLabel(patient.id)}</span></button>)}</div> : null}
              {workflowPopup === "waiting" ? <div><label className="infection-workflow-date"><span>Check-in date</span><input type="date" value={waitingCheckInDate} onChange={(event) => setWaitingCheckInDate(event.target.value)} /></label>{workflowLoading ? <p className="infection-workflow-note">Loading...</p> : waitingRows.map((row, index) => <div className="infection-workflow-list-item" key={row.id || index}><button type="button" onClick={() => { if (row.patientId) setSelectedPatientId(row.patientId); setWorkflowPopup(""); }}><strong>{row.patientName || patientLabel(row.patientId)}</strong></button><button type="button" className="infection-workflow-checkin" onClick={() => void checkInQueuedPatient(row)}>Update</button></div>)}</div> : null}
              {workflowPopup === "queue" ? <form className="infection-workflow-form" onSubmit={queueSelectedPatient}><label><span>Registered patient</span><select required value={queuePatientId} onChange={(event) => setQueuePatientId(event.target.value)}><option value="">Select a patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patientName(patient)}</option>)}</select></label><footer><button type="button" className="nursing-secondary-btn" onClick={() => setWorkflowPopup("")}>Cancel</button><button type="submit" className="nursing-action-btn">Queue Patient</button></footer></form> : null}
            </div>
          </section>
        </div>
      ) : null}

      <div className="pv-stats nursing-stats-grid">
        {statCards.map(({ label, value, color, icon: Icon, action }) => (
          <button key={label} type="button" className="pv-stat-card infection-stat-card" style={{ borderLeftColor: color }} onClick={action}>
            <p className="pv-stat-label">{label}</p>
            <p className="pv-stat-value">{loading ? "..." : value}</p>
            <Icon className="infection-stat-icon" size={19} style={{ color }} />
          </button>
        ))}
      </div>

      {activeTab === "surveillance" ? (
        <div className="infection-layout">
          <section className="nursing-worklist">
            <div className="pv-search-bar infection-filter-bar">
              <div className="pv-search-wrap">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input className="pv-search" placeholder="Search patient, organism, ward..." value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <select className="nursing-filter-select" value={filter} onChange={(event) => setFilter(event.target.value)}>
                <option value="ALL">All HAI</option>
                <option value="OPEN">Open</option>
                <option value="MDRO">MDRO</option>
              </select>
            </div>
            <div className="pv-table-wrap">
              <table className="pv-table">
                <thead><tr><th>Patient</th><th>Organism</th><th>Class / Type</th><th>Ward</th><th>Action</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5} className="pv-empty">Loading HAI worklist...</td></tr> : filteredHai.length === 0 ? <tr><td colSpan={5} className="pv-empty">No HAI flags found.</td></tr> : filteredHai.map((row) => (
                    <tr key={row.id} className={row.patientId === selectedPatientId ? "nursing-selected-row" : ""} onClick={() => setSelectedPatientId(row.patientId)}>
                      <td className="pv-name">{patientLabel(row.patientId)}</td>
                      <td>{row.organism || "-"}</td>
                      <td>{row.classification || row.haiType}</td>
                      <td>{row.wardId || "-"}</td>
                      <td><button type="button" className="text-xs underline text-blue-700" onClick={(e) => { e.stopPropagation(); setClassifyForm({ caseId: row.id, classification: row.classification || "CONFIRMED_HAI", investigationStatus: "CLASSIFIED", caseDefinitionVersion: "1.0", labResultId: row.labResultId || "", riskFactors: row.riskFactors || "", investigationResults: row.investigationResults || "" }); setModal("classify"); }}>Classify</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pv-table-wrap">
              <h3 className="text-sm font-semibold px-3 py-2 border-b">Validated Laboratory Microbiology Signals</h3>
              <table className="pv-table">
                <thead><tr><th>Patient</th><th>Test / Analyte</th><th>Result</th><th>Critical</th></tr></thead>
                <tbody>
                  {labSignals.length ? labSignals.slice(0, 8).map((s) => (
                    <tr key={s.labResultId}><td>{s.patientName || s.patientId || "-"}</td><td>{s.testName}</td><td>{s.resultValue}</td><td>{s.isCritical ? "CRITICAL" : "Verified"}</td></tr>
                  )) : <tr><td colSpan={4} className="pv-empty">No validated microbiology lab signals pending review.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section className="nursing-care-panel">
            <div className="nursing-care-header">
              <div><span>Selected Patient</span><strong>{selectedPatientId ? patientLabel(selectedPatientId) : "No patient selected"}</strong></div>
              <span className={`pv-badge ${selectedIsolation ? "is-warning" : "is-success"}`}>{selectedIsolation ? selectedIsolation.precautionType : "No isolation"}</span>
            </div>
            <div className="infection-action-row">
              <button type="button" className="infection-action-btn is-danger" onClick={openHai}><Biohazard size={14} /> HAI Report</button>
              <button type="button" className="infection-action-btn is-warning" onClick={openIsolation}><ShieldAlert size={14} /> Isolation</button>
              <button type="button" className="infection-action-btn is-info" onClick={() => setModal("hand")}><Hand size={14} /> Hand Audit</button>
              <button type="button" className="infection-action-btn is-purple" onClick={() => setModal("cycle")}><FlaskConical size={14} /> CSSD Cycle</button>
              <button type="button" className="infection-action-btn is-teal" onClick={() => setModal("antibiogram")}><Pill size={14} /> Antibiogram</button>
              <button type="button" className="infection-action-btn is-blue" onClick={() => setModal("outbreak")}><Sparkles size={14} /> Outbreak</button>
              <button type="button" className="infection-action-btn is-success" onClick={openOutbreakAction}><CheckCircle2 size={14} /> Response</button>
            </div>
            <div className="infection-detail-grid">
              <InfoCard title="Isolation Banner" rows={[["Precaution", selectedIsolation?.precautionType || "-"], ["Status", selectedIsolation?.authorizationStatus || "-"], ["PPE", selectedIsolation?.ppeRequired?.join?.(", ") || "-"]]} />
              <InfoCard title="HAI Investigation" rows={[["Flags", selectedHai.length], ["Latest class", selectedHai[0]?.classification || "-"], ["MDRO", selectedHai.some((row) => row.isMultiDrugResistant) ? "Yes" : "No"]]} />
              <InfoCard title="CSSD Validation" rows={[["Cycles", cycles.length], ["Pass rate", `${totals.sterilisationPassRate || 0}%`], ["Failed", totals.failedCycles || 0]]} />
              <InfoCard title="Stewardship" rows={[["Antibiograms", antibiograms.length], ["Latest organism", antibiograms[0]?.organism || "-"], ["CDSS", antibiograms.length ? "Published" : "-"]]} />
            </div>
            {selectedIsolation ? <div className="infection-isolation-banner"><ShieldAlert size={18} /><strong>{selectedIsolation.precautionType} precautions</strong><span>{selectedIsolation.ppeRequired?.join?.(", ")} | {selectedIsolation.visitorRestrictions}</span><button type="button" onClick={endIsolation} disabled={saving === "end-isolation"}>Discontinue</button></div> : null}
            <div className="pv-table-wrap infection-table">
              <table className="pv-table">
                <thead><tr><th>Area</th><th>Measure</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {selectedActivityRows.length === 0 ? <tr><td colSpan={4} className="pv-empty">No recent activity.</td></tr> : selectedActivityRows.map((row) => (
                    <tr key={`${row.area}-${row.measure}-${row.date}`}><td>{row.area}</td><td>{row.measure}</td><td><span className={`pv-badge ${/PASS|CLEARED|CLOSED|PUBLISHED|ENDED|RESOLVED/.test(row.status) ? "is-success" : /QUARANTINED|BELOW|ACTIVE|OUTBREAK/.test(row.status) ? "is-warning" : "is-info"}`}>{row.status}</span></td><td>{formatDate(row.date)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "outbreaks" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="nursing-worklist p-3">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
              <h3 className="font-semibold">Configurable Signal Rules &amp; Cluster Investigations</h3>
              <div className="flex gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("rule")}>+ Signal Rule</button>
                <button type="button" className="nursing-action-btn" onClick={() => void runAction("eval", api.post("/infection-control/outbreak-rules/evaluate", {}), "Outbreak signal rules evaluated.", false)}>Evaluate Signals</button>
              </div>
            </div>
            <table className="pv-table">
              <thead><tr><th>Signal / Code</th><th>Organism / Ward</th><th>Cases</th><th>Status</th><th>Decision</th></tr></thead>
              <tbody>
                {investigations.length ? investigations.map((inv) => (
                  <tr key={inv.id}>
                    <td><strong>{inv.investigationCode}</strong><small className="block">{inv.title}</small></td>
                    <td>{inv.organism || "-"} / {inv.wardId || "-"}</td>
                    <td>{inv.signalCaseCount} / {inv.thresholdCases}</td>
                    <td><span className="pv-badge is-warning">{inv.status}</span></td>
                    <td>
                      <div className="flex flex-wrap gap-1 text-xs">
                        {inv.status === "SIGNAL_GENERATED" ? <button type="button" className="underline text-blue-700" onClick={() => void runAction("ob-rev", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "UNDER_REVIEW" }), "Signal moved to Under Review.", false)}>Review</button> : null}
                        {["UNDER_REVIEW", "INVESTIGATION_OPEN"].includes(inv.status) ? <button type="button" className="underline text-red-700" onClick={() => void runAction("ob-dec", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "OUTBREAK_DECLARED" }), "Outbreak formally declared by authority.", false)}>Declare</button> : null}
                        {inv.status === "OUTBREAK_DECLARED" ? <button type="button" className="underline text-emerald-700" onClick={() => void runAction("ob-res", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "RESOLVED" }), "Investigation resolved.", false)}>Resolve</button> : null}
                      </div>
                    </td>
                  </tr>
                )) : <tr><td colSpan={5} className="pv-empty">No cluster signals generated yet. Rules count {outbreakRules.length}.</td></tr>}
              </tbody>
            </table>
          </section>

          <section className="nursing-worklist p-3">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold">Contact Tracing &amp; Exposure Mapping</h3>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("contactRec")}>+ Add Exposed Contact</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Contact</th><th>Type</th><th>Inclusion Reason</th><th>Follow-Up</th><th>Status</th></tr></thead>
              <tbody>
                {contactRecords.length ? contactRecords.map((c) => (
                  <tr key={c.id}><td>{c.contactLabel}</td><td>{c.contactType}</td><td>{c.inclusionReason}</td><td>{c.followUpAction || "-"}</td><td>{c.status}</td></tr>
                )) : <tr><td colSpan={5} className="pv-empty">No contact tracing records logged yet.</td></tr>}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {activeTab === "audits" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="nursing-worklist p-3">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold">IPC Rounds, PPE Stock &amp; Hand Hygiene Audits</h3>
              <div className="flex gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("audit")}>+ Log IPC Audit</button>
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("clean")}>+ Request Cleaning</button>
              </div>
            </div>
            <table className="pv-table mb-4">
              <thead><tr><th>Audit Type</th><th>Ward</th><th>Score</th><th>Risk</th><th>Status</th></tr></thead>
              <tbody>
                {audits.length ? audits.map((a) => (
                  <tr key={a.id}><td>{a.auditType}</td><td>{a.wardId || "-"}</td><td>{a.scorePercent ?? "-"}%</td><td>{a.riskLevel}</td><td>{a.status}</td></tr>
                )) : <tr><td colSpan={5} className="pv-empty">No IPC audit runs logged yet. Templates: {auditTemplates.length}.</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm mb-2">Live PPE Inventory Availability (Shared Inventory Ledger)</h4>
            <table className="pv-table">
              <thead><tr><th>Supply / PPE Item</th><th>Category</th><th>Available</th><th>Status</th></tr></thead>
              <tbody>
                {(ppeStock?.items || []).length ? ppeStock.items.slice(0, 8).map((p: any) => (
                  <tr key={p.itemId}><td>{p.name}</td><td>{p.category}</td><td>{p.quantityAvailable}</td><td><span className={`pv-badge ${p.status === "ADEQUATE" ? "is-success" : "is-danger"}`}>{p.status}</span></td></tr>
                )) : <tr><td colSpan={4} className="pv-empty">No PPE stock items in Inventory yet.</td></tr>}
              </tbody>
            </table>
          </section>

          <section className="nursing-worklist p-3">
            <h3 className="font-semibold mb-3">Environmental Cleaning Verification &amp; CSSD Oversight</h3>
            <table className="pv-table mb-4">
              <thead><tr><th>Ward / Room</th><th>Cleaning Type</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {cleanings.length ? cleanings.map((c) => (
                  <tr key={c.id}>
                    <td>{c.wardId || c.roomLocation || "-"}</td>
                    <td>{c.cleaningType}</td>
                    <td>{c.status}</td>
                    <td>
                      {!["VERIFIED", "FAILED"].includes(c.status) ? (
                        <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("cln-ver", api.post(`/infection-control/cleaning/${c.id}/verify`, { passed: true, inspectionNotes: "Surface & disinfection verified" }), "Cleaning verified.", false)}>Verify</button>
                      ) : "-"}
                    </td>
                  </tr>
                )) : <tr><td colSpan={4} className="pv-empty">No IPC cleaning oversight tasks yet.</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm mb-2">CSSD Sterilisation Cycles</h4>
            <table className="pv-table">
              <thead><tr><th>Cycle #</th><th>Autoclave</th><th>Temp / Hold</th><th>Passed</th></tr></thead>
              <tbody>
                {cycles.length ? cycles.slice(0, 8).map((c) => (
                  <tr key={c.id}><td>{c.cycleNumber}</td><td>{c.autoclaveId}</td><td>{c.temperatureC}C / {c.holdTimeMin}m</td><td>{c.cyclePassed ? "CLEARED" : "QUARANTINED"}</td></tr>
                )) : <tr><td colSpan={4} className="pv-empty">No sterilisation cycles recorded.</td></tr>}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {activeTab === "environment" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="nursing-worklist p-3">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold">CAPA &amp; Independent Verification</h3>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("capa")}>+ New CAPA</button>
            </div>
            <table className="pv-table mb-4">
              <thead><tr><th>CAPA #</th><th>Finding &amp; Action</th><th>Priority</th><th>Status</th><th>Workflow</th></tr></thead>
              <tbody>
                {capas.length ? capas.map((c) => (
                  <tr key={c.id}>
                    <td>{c.capaNumber}</td>
                    <td><strong>{c.findingSummary}</strong><small className="block">{c.correctiveAction}</small></td>
                    <td>{c.priority}</td>
                    <td>{c.status}</td>
                    <td>
                      <div className="flex gap-1 text-xs">
                        {c.status === "OPEN" ? <button type="button" className="underline text-blue-700" onClick={() => void runAction("cp-pv", api.patch(`/infection-control/capa/${c.id}/status`, { status: "PENDING_VERIFICATION" }), "CAPA marked pending verification.", false)}>Complete</button> : null}
                        {c.status === "PENDING_VERIFICATION" ? <button type="button" className="underline text-emerald-700" onClick={() => void runAction("cp-ver", api.patch(`/infection-control/capa/${c.id}/status`, { status: "VERIFIED", verificationNotes: "Verified effective" }), "CAPA verified.", false)}>Verify</button> : null}
                        {c.status === "VERIFIED" ? <button type="button" className="underline text-emerald-700" onClick={() => void runAction("cp-cls", api.patch(`/infection-control/capa/${c.id}/status`, { status: "CLOSED" }), "CAPA closed cleanly.", false)}>Close</button> : null}
                      </div>
                    </td>
                  </tr>
                )) : <tr><td colSpan={5} className="pv-empty">No CAPA actions open.</td></tr>}
              </tbody>
            </table>

            <div className="flex justify-between items-center mb-2">
              <h4 className="font-semibold text-sm">Versioned IPC &amp; OHS Policies</h4>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("policy")}>+ Draft Policy</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Code</th><th>Title (Ver)</th><th>Category</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {policies.length ? policies.map((p) => (
                  <tr key={p.id}>
                    <td>{p.policyCode}</td>
                    <td>{p.title} (v{p.version})</td>
                    <td>{p.category}</td>
                    <td>{p.status}</td>
                    <td>{p.status === "DRAFT" ? <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("pol-app", api.post(`/infection-control/policies/${p.id}/approve`, {}), "Policy approved.", false)}>Approve</button> : `Acks: ${p.acknowledgementCount || 0}`}</td>
                  </tr>
                )) : <tr><td colSpan={5} className="pv-empty">No IPC policies drafted yet.</td></tr>}
              </tbody>
            </table>
          </section>

          <section className="nursing-worklist p-3">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold">Healthcare Waste &amp; Environmental Monitoring</h3>
              <div className="flex gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("waste")}><Trash2 size={14} /> Log Waste</button>
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("env")}>+ Env Sample</button>
              </div>
            </div>
            <table className="pv-table mb-4">
              <thead><tr><th>Manifest #</th><th>Category</th><th>Weight</th><th>Compliance</th><th>Status</th></tr></thead>
              <tbody>
                {wastes.length ? wastes.map((w) => (
                  <tr key={w.id}><td>{w.manifestNumber}</td><td>{w.wasteCategory}</td><td>{w.weightKg ? `${w.weightKg} kg` : "-"}</td><td>{w.segregationCompliant ? "Compliant" : "NONCOMPLIANT"}</td><td>{w.status}</td></tr>
                )) : <tr><td colSpan={5} className="pv-empty">No waste manifests logged.</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm mb-2">Water, Air, Ventilation &amp; Surface Monitoring</h4>
            <table className="pv-table">
              <thead><tr><th>Sample Ref</th><th>Category</th><th>Location</th><th>Measured</th><th>Status</th></tr></thead>
              <tbody>
                {envLogs.length ? envLogs.map((e) => (
                  <tr key={e.id}><td>{e.sampleReference}</td><td>{e.category}</td><td>{e.location}</td><td>{e.measuredValue || "-"}</td><td>{e.status}</td></tr>
                )) : <tr><td colSpan={5} className="pv-empty">No environmental monitoring logs yet.</td></tr>}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {activeTab === "safety" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="nursing-worklist p-3">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold">Confidential Occupational Exposure &amp; Safety Incidents</h3>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("occ")}>+ Report Occ Incident</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Incident #</th><th>Category</th><th>Summary</th><th>Occ-Health</th><th>Action</th></tr></thead>
              <tbody>
                {occIncidents.length ? occIncidents.map((o) => (
                  <tr key={o.id}>
                    <td>{o.incidentNumber}</td>
                    <td>{o.category}</td>
                    <td>{o.publicSummary}{o.redacted ? " [Confidential PII Protected]" : ""}</td>
                    <td>{o.occHealthStatus}</td>
                    <td>
                      {o.occHealthStatus !== "REFERRED" ? (
                        <button type="button" className="underline text-blue-700 text-xs" onClick={() => void runAction("occ-ref", api.post(`/infection-control/occupational-incidents/${o.id}/refer`, {}), "Referred confidentially to Occupational Health.", false)}>Refer Occ-Health</button>
                      ) : o.occHealthReferralRef || "Referred"}
                    </td>
                  </tr>
                )) : <tr><td colSpan={5} className="pv-empty">No occupational safety incidents recorded.</td></tr>}
              </tbody>
            </table>
          </section>

          <section className="nursing-worklist p-3">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold">Staff IPC Competency &amp; Training ({trainingCompliance?.completed || 0}/{trainingCompliance?.total || 0})</h3>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("train")}>+ Assign Training</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Staff Member</th><th>Program</th><th>Status</th><th>Completed</th></tr></thead>
              <tbody>
                {(trainingCompliance?.items || []).length ? trainingCompliance.items.map((t: any) => (
                  <tr key={t.id}><td>{t.staff ? `${t.staff.firstName} ${t.staff.lastName}` : t.staffId}</td><td>{t.trainingType}</td><td>{t.status}</td><td>{t.completedDate ? formatDate(t.completedDate) : "Pending"}</td></tr>
                )) : <tr><td colSpan={4} className="pv-empty">No IPC training records assigned.</td></tr>}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {/* Core & Governance Modals */}
      {modal === "hai" ? <InfectionModal tone="danger" title="HAI Surveillance Flag" subtitle="Link patient, encounter, organism & implicated device." onSubmit={saveHai} onClose={() => setModal("")} saving={saving === "hai"} saveText="Save HAI"><div className="infection-form-grid">
        <Field label="Patient" wide><select required value={haiForm.patientId} onChange={(e) => setHaiForm({ ...haiForm, patientId: e.target.value })}><option value="">Select patient</option>{patients.map((p) => <option key={p.id} value={p.id}>{patientName(p)}</option>)}</select></Field>
        <Field label="HAI type"><input value={haiForm.haiType} onChange={(e) => setHaiForm({ ...haiForm, haiType: e.target.value })} /></Field>
        <Field label="Organism"><input value={haiForm.organism} onChange={(e) => setHaiForm({ ...haiForm, organism: e.target.value })} /></Field>
        <Field label="Ward"><input value={haiForm.wardId} onChange={(e) => setHaiForm({ ...haiForm, wardId: e.target.value })} /></Field>
        <Field label="Diagnosis date"><input type="date" value={haiForm.diagnosisDate} onChange={(e) => setHaiForm({ ...haiForm, diagnosisDate: e.target.value })} /></Field>
      </div></InfectionModal> : null}

      {modal === "classify" ? <InfectionModal tone="info" title="Classify & Investigate HAI Case" subtitle="Apply approved institutional case definition & preserve history." onSubmit={(e) => { e.preventDefault(); void runAction("cls", api.patch(`/infection-control/hai/${classifyForm.caseId}/investigate`, classifyForm), "Case classification & history saved."); }} onClose={() => setModal("")} saving={saving === "cls"} saveText="Save Classification"><div className="infection-form-grid">
        <Field label="Classification"><select value={classifyForm.classification} onChange={(e) => setClassifyForm({ ...classifyForm, classification: e.target.value })}><option value="COMMUNITY_ACQUIRED">Community Acquired</option><option value="SUSPECTED_HAI">Suspected HAI</option><option value="CONFIRMED_HAI">Confirmed HAI</option><option value="UNDETERMINED">Undetermined</option></select></Field>
        <Field label="Status"><select value={classifyForm.investigationStatus} onChange={(e) => setClassifyForm({ ...classifyForm, investigationStatus: e.target.value })}><option value="OPEN">Open</option><option value="UNDER_INVESTIGATION">Under Investigation</option><option value="CLASSIFIED">Classified</option><option value="CLOSED">Closed</option></select></Field>
        <Field label="Definition Version"><input value={classifyForm.caseDefinitionVersion} onChange={(e) => setClassifyForm({ ...classifyForm, caseDefinitionVersion: e.target.value })} /></Field>
        <Field label="Investigation Findings" wide><textarea value={classifyForm.investigationResults} onChange={(e) => setClassifyForm({ ...classifyForm, investigationResults: e.target.value })} /></Field>
      </div></InfectionModal> : null}

      {modal === "isolation" ? <InfectionModal tone="warning" title="Coordinate Isolation Precautions" subtitle="Checks isolation bed compatibility & optionally creates a Patient Movement transfer." onSubmit={saveIsolation} onClose={() => setModal("")} saving={saving === "isolation"} saveText="Coordinate Isolation"><div className="infection-form-grid">
        <Field label="Patient" wide><select required value={isolationForm.patientId} onChange={(e) => setIsolationForm({ ...isolationForm, patientId: e.target.value })}><option value="">Select patient</option>{patients.map((p) => <option key={p.id} value={p.id}>{patientName(p)}</option>)}</select></Field>
        <Field label="Precaution type"><select value={isolationForm.precautionType} onChange={(e) => setIsolationForm({ ...isolationForm, precautionType: e.target.value })}><option>STANDARD</option><option>CONTACT</option><option>DROPLET</option><option>AIRBORNE</option><option>PROTECTIVE</option></select></Field>
        <Field label="Organism"><input value={isolationForm.organism} onChange={(e) => setIsolationForm({ ...isolationForm, organism: e.target.value })} /></Field>
        <Field label="Reason" wide><textarea required value={isolationForm.reason} onChange={(e) => setIsolationForm({ ...isolationForm, reason: e.target.value })} /></Field>
        <Check label="Create Patient Movement transfer request to isolation ward" checked={isolationForm.createTransferRequest} onChange={(v) => setIsolationForm({ ...isolationForm, createTransferRequest: v })} />
      </div></InfectionModal> : null}

      {modal === "hand" ? <InfectionModal tone="info" title="WHO Hand Hygiene Audit" subtitle="Record direct hand hygiene observations." onSubmit={saveHand} onClose={() => setModal("")} saving={saving === "hand"} saveText="Save Audit"><div className="infection-form-grid"><Field label="Ward"><input value={handForm.wardId} onChange={(e) => setHandForm({ ...handForm, wardId: e.target.value })} /></Field><Field label="Opportunities"><input type="number" value={handForm.totalOpportunities} onChange={(e) => setHandForm({ ...handForm, totalOpportunities: e.target.value })} /></Field><Field label="Taken"><input type="number" value={handForm.opportunitiesTaken} onChange={(e) => setHandForm({ ...handForm, opportunitiesTaken: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "cycle" ? <InfectionModal tone="purple" title="CSSD Sterilisation Cycle" subtitle="Validate physical & biological indicators." onSubmit={saveCycle} onClose={() => setModal("")} saving={saving === "cycle"} saveText="Save Cycle"><div className="infection-form-grid"><Field label="Autoclave"><input value={cycleForm.autoclaveId} onChange={(e) => setCycleForm({ ...cycleForm, autoclaveId: e.target.value })} /></Field><Field label="Temperature C"><input type="number" value={cycleForm.temperatureC} onChange={(e) => setCycleForm({ ...cycleForm, temperatureC: e.target.value })} /></Field><Field label="Pressure Bar"><input type="number" value={cycleForm.pressureBar} onChange={(e) => setCycleForm({ ...cycleForm, pressureBar: e.target.value })} /></Field><Field label="Hold Min"><input type="number" value={cycleForm.holdTimeMin} onChange={(e) => setCycleForm({ ...cycleForm, holdTimeMin: e.target.value })} /></Field><Field label="Chemical"><select value={cycleForm.chemicalIndicatorResult} onChange={(e) => setCycleForm({ ...cycleForm, chemicalIndicatorResult: e.target.value })}><option>PASS</option><option>FAIL</option></select></Field></div></InfectionModal> : null}
      {modal === "antibiogram" ? <InfectionModal tone="teal" title="Antibiogram Publication" subtitle="Publish susceptibility trends." onSubmit={saveAntibiogram} onClose={() => setModal("")} saving={saving === "antibiogram"} saveText="Publish"><div className="infection-form-grid"><Field label="Organism"><input required value={antibiogramForm.organism} onChange={(e) => setAntibiogramForm({ ...antibiogramForm, organism: e.target.value })} /></Field><Field label="Isolates"><input type="number" value={antibiogramForm.isolateCount} onChange={(e) => setAntibiogramForm({ ...antibiogramForm, isolateCount: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "outbreak" ? <InfectionModal tone="blue" title="Open Outbreak Investigation" subtitle="Track cluster line lists." onSubmit={saveOutbreak} onClose={() => setModal("")} saving={saving === "outbreak"} saveText="Open"><div className="infection-form-grid"><Field label="Organism"><input value={outbreakForm.organism} onChange={(e) => setOutbreakForm({ ...outbreakForm, organism: e.target.value })} /></Field><Field label="Ward"><input value={outbreakForm.wardId} onChange={(e) => setOutbreakForm({ ...outbreakForm, wardId: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "outbreak-action" ? <InfectionModal tone="success" title="Outbreak Response Action" subtitle="Record intervention." onSubmit={saveOutbreakAction} onClose={() => setModal("")} saving={saving === "outbreak-action"} saveText="Save"><div className="infection-form-grid"><Field label="Notes" wide><textarea value={actionForm.notes} onChange={(e) => setActionForm({ ...actionForm, notes: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "cssd" ? <InfectionModal tone="purple" title="CSSD Tray Processing" subtitle="Log instrument stage." onSubmit={saveCssdProcessing} onClose={() => setModal("")} saving={saving === "cssd-processing"} saveText="Save"><div className="infection-form-grid"><Field label="Tray Barcode"><input required value={cssdForm.trayBarcode} onChange={(e) => setCssdForm({ ...cssdForm, trayBarcode: e.target.value })} /></Field><Field label="Stage"><select value={cssdForm.stage} onChange={(e) => setCssdForm({ ...cssdForm, stage: e.target.value })}><option>DECONTAMINATION</option><option>PACKAGING</option><option>ISSUED</option></select></Field></div></InfectionModal> : null}
      {modal === "recall" ? <InfectionModal tone="danger" title="CSSD Recall Enforcement" subtitle="Quarantine distributed trays from failed cycle." onSubmit={saveRecall} onClose={() => setModal("")} saving={saving === "recall"} saveText="Enforce Recall"><div className="infection-form-grid"><Field label="Cycle #"><input required value={recallForm.cycleNumber} onChange={(e) => setRecallForm({ ...recallForm, cycleNumber: e.target.value })} /></Field><Field label="Reason" wide><textarea required value={recallForm.reason} onChange={(e) => setRecallForm({ ...recallForm, reason: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "exposure" ? <InfectionModal tone="warning" title="Legacy Exposure Log" subtitle="Log exposure." onSubmit={saveExposure} onClose={() => setModal("")} saving={saving === "exposure"} saveText="Save"><div className="infection-form-grid"><Field label="Staff Name"><input required value={exposureForm.staffName} onChange={(e) => setExposureForm({ ...exposureForm, staffName: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "rule" ? <InfectionModal tone="blue" title="Configure Outbreak Signal Rule" subtitle="Signals require human IPC authority review." onSubmit={(e) => { e.preventDefault(); void runAction("rule", api.post("/infection-control/outbreak-rules", { ...ruleForm, thresholdCases: Number(ruleForm.thresholdCases || 3), windowDays: Number(ruleForm.windowDays || 14) }), "Signal rule saved."); }} onClose={() => setModal("")} saving={saving === "rule"} saveText="Save Rule"><div className="infection-form-grid"><Field label="Rule Name" wide><input required value={ruleForm.ruleName} onChange={(e) => setRuleForm({ ...ruleForm, ruleName: e.target.value })} /></Field><Field label="Organism"><input value={ruleForm.organism} onChange={(e) => setRuleForm({ ...ruleForm, organism: e.target.value })} /></Field><Field label="Ward"><input value={ruleForm.wardId} onChange={(e) => setRuleForm({ ...ruleForm, wardId: e.target.value })} /></Field><Field label="Threshold Cases"><input type="number" value={ruleForm.thresholdCases} onChange={(e) => setRuleForm({ ...ruleForm, thresholdCases: e.target.value })} /></Field><Field label="Window (Days)"><input type="number" value={ruleForm.windowDays} onChange={(e) => setRuleForm({ ...ruleForm, windowDays: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "contactRec" ? <InfectionModal tone="info" title="Record Exposed Contact" subtitle="Document investigation inclusion reason without presuming infection." onSubmit={(e) => { e.preventDefault(); void runAction("ctr", api.post("/infection-control/contact-records", contactRecForm), "Contact tracing record saved."); }} onClose={() => setModal("")} saving={saving === "ctr"} saveText="Save Contact"><div className="infection-form-grid"><Field label="Type"><select value={contactRecForm.contactType} onChange={(e) => setContactRecForm({ ...contactRecForm, contactType: e.target.value })}><option>PATIENT</option><option>STAFF</option><option>VISITOR</option></select></Field><Field label="Contact Label"><input required value={contactRecForm.contactLabel} onChange={(e) => setContactRecForm({ ...contactRecForm, contactLabel: e.target.value })} /></Field><Field label="Ward"><input value={contactRecForm.wardId} onChange={(e) => setContactRecForm({ ...contactRecForm, wardId: e.target.value })} /></Field><Field label="Inclusion Reason" wide><textarea required value={contactRecForm.inclusionReason} onChange={(e) => setContactRecForm({ ...contactRecForm, inclusionReason: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "audit" ? <InfectionModal tone="info" title="Submit IPC Inspection Audit" subtitle="Record PPE, hand hygiene, ward or environmental inspection." onSubmit={(e) => { e.preventDefault(); void runAction("aud", api.post("/infection-control/audits", { ...auditRunForm, scorePercent: Number(auditRunForm.scorePercent || 0) }), "IPC audit saved."); }} onClose={() => setModal("")} saving={saving === "aud"} saveText="Submit Audit"><div className="infection-form-grid"><Field label="Category"><select value={auditRunForm.auditType} onChange={(e) => setAuditRunForm({ ...auditRunForm, auditType: e.target.value })}><option>WARD_IPC</option><option>HAND_HYGIENE</option><option>PPE</option><option>ISOLATION</option><option>CLEANING</option><option>WASTE</option><option>STERILIZATION</option></select></Field><Field label="Ward / Dept"><input value={auditRunForm.wardId} onChange={(e) => setAuditRunForm({ ...auditRunForm, wardId: e.target.value })} /></Field><Field label="Score %"><input type="number" value={auditRunForm.scorePercent} onChange={(e) => setAuditRunForm({ ...auditRunForm, scorePercent: e.target.value })} /></Field><Field label="Findings" wide><textarea value={auditRunForm.findingsSummary} onChange={(e) => setAuditRunForm({ ...auditRunForm, findingsSummary: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "clean" ? <InfectionModal tone="teal" title="Request IPC Terminal / Isolation Disinfection" subtitle="Dispatches to Housekeeping / Beds cleaning workflow." onSubmit={(e) => { e.preventDefault(); void runAction("cln", api.post("/infection-control/cleaning", cleanForm), "Cleaning oversight request logged."); }} onClose={() => setModal("")} saving={saving === "cln"} saveText="Request Cleaning"><div className="infection-form-grid"><Field label="Ward"><input value={cleanForm.wardId} onChange={(e) => setCleanForm({ ...cleanForm, wardId: e.target.value })} /></Field><Field label="Room / Bay"><input value={cleanForm.roomLocation} onChange={(e) => setCleanForm({ ...cleanForm, roomLocation: e.target.value })} /></Field><Field label="Cleaning Type"><select value={cleanForm.cleaningType} onChange={(e) => setCleanForm({ ...cleanForm, cleaningType: e.target.value })}><option>ROUTINE</option><option>TERMINAL</option><option>ISOLATION_DISINFECTION</option><option>SPILL_RESPONSE</option></select></Field></div></InfectionModal> : null}
      {modal === "capa" ? <InfectionModal tone="warning" title="Create CAPA Action" subtitle="Closure requires independent verification." onSubmit={(e) => { e.preventDefault(); void runAction("cp", api.post("/infection-control/capa", capaForm), "CAPA action created."); }} onClose={() => setModal("")} saving={saving === "cp"} saveText="Create CAPA"><div className="infection-form-grid"><Field label="Finding" wide><input required value={capaForm.findingSummary} onChange={(e) => setCapaForm({ ...capaForm, findingSummary: e.target.value })} /></Field><Field label="Corrective Action" wide><textarea required value={capaForm.correctiveAction} onChange={(e) => setCapaForm({ ...capaForm, correctiveAction: e.target.value })} /></Field><Field label="Root Cause" wide><textarea value={capaForm.rootCause} onChange={(e) => setCapaForm({ ...capaForm, rootCause: e.target.value })} /></Field><Field label="Priority"><select value={capaForm.priority} onChange={(e) => setCapaForm({ ...capaForm, priority: e.target.value })}><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option></select></Field></div></InfectionModal> : null}
      {modal === "policy" ? <InfectionModal tone="blue" title="Draft Versioned IPC Policy / Protocol" subtitle="Approve to activate and supersede prior version." onSubmit={(e) => { e.preventDefault(); void runAction("pol", api.post("/infection-control/policies", policyForm), "IPC policy drafted."); }} onClose={() => setModal("")} saving={saving === "pol"} saveText="Save Draft Policy"><div className="infection-form-grid"><Field label="Title" wide><input required value={policyForm.title} onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })} /></Field><Field label="Code"><input value={policyForm.policyCode} onChange={(e) => setPolicyForm({ ...policyForm, policyCode: e.target.value })} /></Field><Field label="Category"><select value={policyForm.category} onChange={(e) => setPolicyForm({ ...policyForm, category: e.target.value })}><option>IPC</option><option>ISOLATION</option><option>PPE</option><option>CLEANING</option><option>WASTE</option><option>OHS</option></select></Field><Field label="Description" wide><textarea required value={policyForm.description} onChange={(e) => setPolicyForm({ ...policyForm, description: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "waste" ? <InfectionModal tone="warning" title="Healthcare Waste Manifest" subtitle="Track segregated waste collection & contractor disposal." onSubmit={(e) => { e.preventDefault(); void runAction("wst", api.post("/infection-control/waste", { ...wasteForm, containerCount: Number(wasteForm.containerCount || 1), weightKg: wasteForm.weightKg ? Number(wasteForm.weightKg) : undefined }), "Waste manifest recorded."); }} onClose={() => setModal("")} saving={saving === "wst"} saveText="Save Manifest"><div className="infection-form-grid"><Field label="Category"><select value={wasteForm.wasteCategory} onChange={(e) => setWasteForm({ ...wasteForm, wasteCategory: e.target.value })}><option>GENERAL</option><option>INFECTIOUS</option><option>SHARPS</option><option>PHARMACEUTICAL</option><option>CHEMICAL</option><option>PATHOLOGICAL</option></select></Field><Field label="Department"><input value={wasteForm.departmentId} onChange={(e) => setWasteForm({ ...wasteForm, departmentId: e.target.value })} /></Field><Field label="Weight (kg)"><input type="number" value={wasteForm.weightKg} onChange={(e) => setWasteForm({ ...wasteForm, weightKg: e.target.value })} /></Field><Field label="Contractor"><input value={wasteForm.contractorName} onChange={(e) => setWasteForm({ ...wasteForm, contractorName: e.target.value })} /></Field><Check label="Segregation compliant" checked={wasteForm.segregationCompliant} onChange={(v) => setWasteForm({ ...wasteForm, segregationCompliant: v })} /></div></InfectionModal> : null}
      {modal === "env" ? <InfectionModal tone="teal" title="Environmental Health Sample" subtitle="Water, air, ventilation & surface monitoring." onSubmit={(e) => { e.preventDefault(); void runAction("env", api.post("/infection-control/environmental", envForm), "Environmental sample recorded."); }} onClose={() => setModal("")} saving={saving === "env"} saveText="Save Sample"><div className="infection-form-grid"><Field label="Category"><select value={envForm.category} onChange={(e) => setEnvForm({ ...envForm, category: e.target.value })}><option>WATER_QUALITY</option><option>AIR_QUALITY</option><option>VENTILATION</option><option>TEMPERATURE</option><option>SURFACE_SAMPLING</option></select></Field><Field label="Location"><input required value={envForm.location} onChange={(e) => setEnvForm({ ...envForm, location: e.target.value })} /></Field><Field label="Measured Value"><input value={envForm.measuredValue} onChange={(e) => setEnvForm({ ...envForm, measuredValue: e.target.value })} /></Field><Field label="Status"><select value={envForm.status} onChange={(e) => setEnvForm({ ...envForm, status: e.target.value })}><option>WITHIN_LIMITS</option><option>ACTION_REQUIRED</option><option>NONCOMPLIANT</option></select></Field></div></InfectionModal> : null}
      {modal === "occ" ? <InfectionModal tone="danger" title="Report Confidential Occupational Incident" subtitle="Confidential staff medical details are segregated by RBAC." onSubmit={(e) => { e.preventDefault(); void runAction("occ", api.post("/infection-control/occupational-incidents", occForm), "Occupational safety incident reported confidentially."); }} onClose={() => setModal("")} saving={saving === "occ"} saveText="Submit Report"><div className="infection-form-grid"><Field label="Category"><select value={occForm.category} onChange={(e) => setOccForm({ ...occForm, category: e.target.value })}><option>NEEDLESTICK_INJURY</option><option>SHARPS_INJURY</option><option>BLOOD_EXPOSURE</option><option>BODY_FLUID_SPLASH</option><option>RESPIRATORY_EXPOSURE</option><option>CHEMICAL_EXPOSURE</option><option>NEAR_MISS</option></select></Field><Field label="Department"><input value={occForm.departmentId} onChange={(e) => setOccForm({ ...occForm, departmentId: e.target.value })} /></Field><Field label="Non-Identifying Public Summary" wide><input required value={occForm.publicSummary} onChange={(e) => setOccForm({ ...occForm, publicSummary: e.target.value })} /></Field><Field label="Confidential Staff Member"><select value={occForm.affectedStaffId} onChange={(e) => setOccForm({ ...occForm, affectedStaffId: e.target.value, staffName: staff.find((s) => s.id === e.target.value)?.firstName || "" })}><option value="">Select staff...</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></Field><Check label="PEP initiated" checked={occForm.pepInitiated} onChange={(v) => setOccForm({ ...occForm, pepInitiated: v })} /></div></InfectionModal> : null}
      {modal === "train" ? <InfectionModal tone="info" title="Assign IPC Training Record" subtitle="Updates institutional TrainingRecord." onSubmit={(e) => { e.preventDefault(); void runAction("trn", api.post("/infection-control/training", trainForm), "IPC training record saved."); }} onClose={() => setModal("")} saving={saving === "trn"} saveText="Save Training"><div className="infection-form-grid"><Field label="Staff" wide><select required value={trainForm.staffId} onChange={(e) => setTrainForm({ ...trainForm, staffId: e.target.value })}><option value="">Select staff...</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></Field><Field label="Program"><select value={trainForm.trainingType} onChange={(e) => setTrainForm({ ...trainForm, trainingType: e.target.value })}><option>IPC_HAND_HYGIENE</option><option>IPC_PPE_DONNING</option><option>IPC_ISOLATION_PRECAUTIONS</option><option>IPC_WASTE_SEGREGATION</option><option>IPC_EXPOSURE_RESPONSE</option></select></Field><Field label="Status"><select value={trainForm.status} onChange={(e) => setTrainForm({ ...trainForm, status: e.target.value })}><option>COMPLETED</option><option>PENDING</option></select></Field></div></InfectionModal> : null}
      {modal === "contactTracing" ? <InfectionModal tone="info" title="Ward Contact Tracing Line List" subtitle="Inspect exposed roommates or unit contacts." onSubmit={(e) => { e.preventDefault(); void runContactTracing(); }} onClose={() => setModal("")} saving={false} saveText="Generate Line List"><div className="infection-form-grid"><Field label="Ward"><input value={contactQuery.ward} onChange={(e) => setContactQuery({ ...contactQuery, ward: e.target.value })} /></Field><Field label="Organism"><input value={contactQuery.organism} onChange={(e) => setContactQuery({ ...contactQuery, organism: e.target.value })} /></Field>{contactResults ? <div className="wide text-xs p-2 border rounded"><strong>Mapped Contacts:</strong> {contactResults.exposedContactsCount}</div> : null}</div></InfectionModal> : null}
    </div>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return <label className={wide ? "wide" : ""}><span>{label}</span>{children}</label>;
}
function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="infection-check"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /> {label}</label>;
}
function InfoCard({ title, rows }: { title: string; rows: Array<[string, ReactNode]> }) {
  return <div className="infection-info-card"><h3>{title}</h3>{rows.map(([label, value]) => <p key={label}><span>{label}</span><strong>{value}</strong></p>)}</div>;
}
function InfectionModal({ tone = "success", title, subtitle, onClose, onSubmit, saving, saveText, children }: { tone?: "success" | "info" | "blue" | "purple" | "warning" | "teal" | "danger"; title: string; subtitle: string; onClose: () => void; onSubmit: (event: FormEvent) => void; saving: boolean; saveText: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="module-modal-backdrop" onClick={onClose}>
      <form className={`module-modal infection-modal tone-${tone}${expanded ? " is-expanded" : ""}`} onSubmit={onSubmit} onClick={(event) => event.stopPropagation()}>
        <div className="module-modal-header">
          <div><h3><Biohazard size={18} /> {title}</h3><p>{subtitle}</p></div>
          <div className="infection-modal-header-tools"><button type="button" className="infection-modal-expand" aria-label={expanded ? `Restore ${title}` : `Expand ${title}`} onClick={() => setExpanded((current) => !current)}>{expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button><button type="button" className="module-modal-close" aria-label={`Close ${title}`} onClick={onClose}><X size={18} /></button></div>
        </div>
        {children}
        <div className="module-modal-footer">
          <button type="button" className="nursing-secondary-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="nursing-action-btn" disabled={saving}><CheckCircle2 size={15} /> {saving ? "Saving..." : saveText}</button>
        </div>
      </form>
    </div>
  );
}
