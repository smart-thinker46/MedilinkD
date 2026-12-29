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
  Pill,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";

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
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"surveillance" | "outbreaks" | "audits" | "environment" | "safety">({
    moduleId: 53,
    validTabs: ["surveillance", "outbreaks", "audits", "environment", "safety"],
    onTab: (next) => {
      setWorkflowPopup("");
      setModal("");
      setActiveTab(next);
    },
    onAction: (action) => {
      setWorkflowPopup("");
      if (action === "hai") {
        setActiveTab("surveillance");
        setModal("hai");
      } else if (action === "isolation") {
        setActiveTab("surveillance");
        setModal("isolation");
      } else if (action === "hand" || action === "audit" || action === "template" || action === "clean") {
        setActiveTab("audits");
        setModal(action);
      } else if (action === "cycle" || action === "cssd" || action === "recall") {
        setActiveTab("audits");
        setModal(action);
      } else if (action === "antibiogram") {
        setActiveTab("surveillance");
        setModal("antibiogram");
      } else if (action === "outbreak" || action === "rule" || action === "contactRec" || action === "contactTracing") {
        setActiveTab("outbreaks");
        setModal(action);
      } else if (action === "capa" || action === "waste" || action === "env" || action === "policy") {
        setActiveTab("environment");
        setModal(action);
      } else if (action === "occ" || action === "train" || action === "clearance") {
        setActiveTab("safety");
        setModal(action);
      } else if (action === "monitor" || action === "waiting" || action === "queue") {
        setWorkflowPopup(action);
      }
    },
    onOverview: () => {
      setWorkflowPopup("");
      setModal("");
      setActiveTab("surveillance");
    },
  });
  const [dashboard, setDashboard] = useState<any>({});
  const [enterpriseDash, setEnterpriseDash] = useState<any>({});
  const [hai, setHai] = useState<any[]>([]);
  const [labSignals, setLabSignals] = useState<any[]>([]);
  const [surveillanceAlerts, setSurveillanceAlerts] = useState<any[]>([]);
  const [deviceSurveillance, setDeviceSurveillance] = useState<any>({ totalDeviceCases: 0, summaryByDevice: [], cases: [] });
  const [ssiSurveillance, setSsiSurveillance] = useState<any>({ totalSsiCases: 0, confirmedSsi: 0, recentTheatreProcedures: [], ssiCases: [] });
  const [stewardship, setStewardship] = useState<any>({ antibiogramCount: 0, activeAntimicrobialOrdersCount: 0, activeAntimicrobialOrders: [] });
  const [isolations, setIsolations] = useState<any[]>([]);
  const [handAudits, setHandAudits] = useState<any[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);
  const [cssdProcessing, setCssdProcessing] = useState<any[]>([]);
  const [recalls, setRecalls] = useState<any[]>([]);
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
  const [documents, setDocuments] = useState<any[]>([]);
  const [occIncidents, setOccIncidents] = useState<any[]>([]);
  const [trainingCompliance, setTrainingCompliance] = useState<any>({ total: 0, completed: 0, pending: 0, items: [] });
  const [clearances, setClearances] = useState<any[]>([]);
  const [selectedCaseHistory, setSelectedCaseHistory] = useState<any>(null);
  const [selectedLineList, setSelectedLineList] = useState<any>(null);
  const [selectedConfidentialOcc, setSelectedConfidentialOcc] = useState<any>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [wardFilter, setWardFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const toggleMultiId = (items: string[], id: string) => (items.includes(id) ? items.filter((e) => e !== id) : [...items, id]);
  const [modal, setModal] = useState("");
  const [saving, setSaving] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [workflowPopup, setWorkflowPopup] = useState<"monitor" | "waiting" | "queue" | "">("");
  const [waitingRows, setWaitingRows] = useState<any[]>([]);
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [queuePatientId, setQueuePatientId] = useState("");
  const [waitingCheckInDate, setWaitingCheckInDate] = useState(todayValue());

  const [haiForm, setHaiForm] = useState({ patientId: "", admissionId: "", wardId: "GENERAL", source: "PASSIVE", haiType: "SUSPECTED_HAI", infectionCategory: "SSI", organism: "", specimenHoursAfterAdmission: "48", onsetDate: todayValue(), diagnosisDate: todayValue(), implicatedDevice: "", deviceInsertionDate: "", deviceRemovalDate: "", procedureRef: "", labResultId: "", riskFactors: "", treatment: "", investigationResults: "" });
  const [classifyForm, setClassifyForm] = useState({ caseId: "", classification: "CONFIRMED_HAI", investigationStatus: "CLASSIFIED", caseDefinitionVersion: "1.0", labResultId: "", riskFactors: "", investigationResults: "" });
  const [isolationForm, setIsolationForm] = useState({ patientId: "", admissionId: "", bedId: "", precautionType: "CONTACT", organism: "", reason: "", roomType: "", ppeRequired: "", visitorRestrictions: "", blockIncompatibleBed: true, createTransferRequest: false, authorizeImmediately: true, startedDate: todayValue(), startedTime: nowTime() });
  const [handForm, setHandForm] = useState({ wardId: "GENERAL", staffRole: "NURSE", moment: "BEFORE_PATIENT_CONTACT", totalOpportunities: "10", opportunitiesTaken: "9", observationPeriodMin: "15", productAvailable: true, sinkFunctional: true, feedbackGiven: true });
  const [cycleForm, setCycleForm] = useState({ autoclaveId: "AUTOCLAVE-1", cycleNumber: "", cycleType: "STEAM", temperatureC: "134", pressureBar: "2.1", holdTimeMin: "4", cycleDate: todayValue(), cycleStartTime: nowTime(), cycleEndTime: nowTime(), chemicalIndicatorResult: "PASS", bowieDickResult: "PASS", biologicalIndicatorResult: "", trays: "", failureAction: "" });
  const [antibiogramForm, setAntibiogramForm] = useState({ organism: "E. coli", periodStart: todayValue(), periodEnd: todayValue(), isolateCount: "30", ciprofloxacin: "67", ceftriaxone: "72", meropenem: "94", vancomycin: "0", notes: "" });
  const [outbreakForm, setOutbreakForm] = useState({ title: "", organism: "MRSA", syndrome: "MRSA cluster", wardId: "GENERAL", thresholdCases: "3", findings: "" });
  const [actionForm, setActionForm] = useState({ investigationId: "", actionType: "Enhanced cleaning", responsiblePerson: "", actionDate: todayValue(), notes: "" });
  const [ruleForm, setRuleForm] = useState({ ruleName: "", organism: "MRSA", wardId: "", thresholdCases: "3", windowDays: "14" });
  const [contactRecForm, setContactRecForm] = useState({ outbreakId: "", contactType: "PATIENT", contactLabel: "", wardId: "", inclusionReason: "", followUpAction: "Nasal swab screening" });
  const [templateForm, setTemplateForm] = useState({ title: "", category: "WARD_IPC", frequency: "MONTHLY" });
  const [auditRunForm, setAuditRunForm] = useState({ templateId: "", auditType: "PPE", wardId: "", scorePercent: "90", riskLevel: "LOW", findingsSummary: "" });
  const [capaForm, setCapaForm] = useState({ sourceType: "AUDIT", findingSummary: "", rootCause: "", correctiveAction: "", preventiveAction: "", responsibleStaff: "", priority: "HIGH", dueDate: todayValue() });
  const [cleanForm, setCleanForm] = useState({ wardId: "", roomLocation: "", cleaningType: "ISOLATION_DISINFECTION", protocolRef: "IPC-CLN-01" });
  const [wasteForm, setWasteForm] = useState({ wasteCategory: "INFECTIOUS", departmentId: "", generationLocation: "", storageLocation: "", containerCount: "1", weightKg: "", segregationCompliant: true, nonconformityNotes: "", contractorName: "", disposalMethod: "AUTOCLAVE", disposalReference: "" });
  const [envForm, setEnvForm] = useState({ category: "WATER_QUALITY", location: "", monitoringMethod: "MICROBIOLOGY_SWAB", measuredValue: "", status: "WITHIN_LIMITS", findings: "" });
  const [policyForm, setPolicyForm] = useState({ policyCode: "", title: "", category: "IPC", version: "1.0", documentId: "", applicableDepartments: [] as string[], description: "", requiresAcknowledgement: true });
  const [occForm, setOccForm] = useState({ category: "NEEDLESTICK_INJURY", departmentId: "", publicSummary: "", staffName: "", affectedStaffId: "", witnessStaffIds: [] as string[], immediateActions: "", sourcePatientId: "", sourceHivStatus: "UNKNOWN", pepInitiated: true, riskLevel: "HIGH" });
  const [occUpdateForm, setOccUpdateForm] = useState({ incidentId: "", investigationStatus: "FOLLOWUP", occHealthStatus: "ATTENDED", followUpDate: todayValue(), confidentialNotes: "" });
  const [trainForm, setTrainForm] = useState({ staffId: "", trainingType: "IPC_HAND_HYGIENE", status: "COMPLETED", notes: "" });
  const [clearanceForm, setClearanceForm] = useState({ staffId: "", clearanceType: "HEPATITIS_B", verificationStatus: "VERIFIED", notes: "" });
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
        alertRes,
        devRes,
        ssiRes,
        stewRes,
        isoRes,
        handRes,
        cycleRes,
        cssdRes,
        recallRes,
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
        docRes,
        occRes,
        trnRes,
        clrRes,
        staffRes,
        patientRes,
      ] = await Promise.all([
        safeGet("/infection-control/dashboard", "dashboard", {}),
        safeGet("/infection-control/enterprise-dashboard", "enterprise metrics", {}),
        safeGet("/infection-control/hai", "HAI surveillance", []),
        safeGet("/infection-control/lab-signals", "lab signals", []),
        safeGet("/infection-control/surveillance-alerts", "surveillance alerts", []),
        safeGet("/infection-control/device-surveillance", "device surveillance", { totalDeviceCases: 0, summaryByDevice: [], cases: [] }),
        safeGet("/infection-control/ssi-surveillance", "SSI surveillance", { totalSsiCases: 0, confirmedSsi: 0, recentTheatreProcedures: [], ssiCases: [] }),
        safeGet("/infection-control/antimicrobial-stewardship", "antimicrobial stewardship", { antibiogramCount: 0, activeAntimicrobialOrdersCount: 0, activeAntimicrobialOrders: [] }),
        safeGet("/infection-control/isolations", "isolation precautions", []),
        safeGet("/infection-control/hand-hygiene", "hand hygiene audits", []),
        safeGet("/infection-control/sterilisation-cycles", "CSSD cycles", []),
        safeGet("/infection-control/cssd-processing", "CSSD trays", []),
        safeGet("/infection-control/recalls", "CSSD recalls", []),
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
        safeGet("/documents", "documents", []),
        safeGet("/infection-control/occupational-incidents", "occupational incidents", []),
        safeGet("/infection-control/training", "training", { total: 0, completed: 0, pending: 0, items: [] }),
        safeGet("/infection-control/clearances", "staff clearances", []),
        safeGet("/staff", "staff", []),
        safeGet("/patients", "patients", [], { params: { limit: 500 } }),
      ]);
      const haiRows = unwrapRows(haiRes.data);
      setDashboard(unwrapObject(dashRes.data));
      setEnterpriseDash(unwrapObject(entRes.data));
      setHai(haiRows);
      setLabSignals(unwrapRows(labRes.data));
      setSurveillanceAlerts(unwrapRows(alertRes.data));
      setDeviceSurveillance(unwrapObject(devRes.data));
      setSsiSurveillance(unwrapObject(ssiRes.data));
      setStewardship(unwrapObject(stewRes.data));
      setIsolations(unwrapRows(isoRes.data));
      setHandAudits(unwrapRows(handRes.data));
      setCycles(unwrapRows(cycleRes.data));
      setCssdProcessing(unwrapRows(cssdRes.data));
      setRecalls(unwrapRows(recallRes.data));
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
      setDocuments(unwrapRows(docRes.data));
      setOccIncidents(unwrapRows(occRes.data));
      setTrainingCompliance(unwrapObject(trnRes.data));
      setClearances(unwrapRows(clrRes.data));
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

  const wardOptions = useMemo(() => Array.from(new Set(hai.map((r) => r.wardId).filter(Boolean))), [hai]);

  const filteredHai = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hai.filter((row) => {
      if (filter === "MDRO" && !row.isMultiDrugResistant) return false;
      if (filter === "OPEN" && String(row.outcome || "").toUpperCase() !== "OPEN") return false;
      if (wardFilter !== "ALL" && row.wardId !== wardFilter) return false;
      if (fromDate && row.diagnosisDate && new Date(row.diagnosisDate) < new Date(fromDate)) return false;
      if (toDate && row.diagnosisDate && new Date(row.diagnosisDate) > new Date(`${toDate}T23:59:59`)) return false;
      if (!q) return true;
      return `${patientLabel(row.patientId)} ${row.organism} ${row.haiType} ${row.wardId} ${row.classification}`.toLowerCase().includes(q);
    });
  }, [hai, patients, search, filter, wardFilter, fromDate, toDate]);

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
    const activeInv = investigations.find((row) => !["FALSE_POSITIVE_DISMISSED", "POST_EVENT_REVIEW"].includes(row.status)) || investigations[0];
    if (!activeInv) {
      setToast("Open or generate an outbreak investigation first.");
      return;
    }
    setActionForm((current) => ({ ...current, investigationId: activeInv.id }));
    setModal("outbreak-action");
  };

  const inspectCaseHistory = async (caseId: string) => {
    try {
      const res = await api.get(`/infection-control/hai/${caseId}/history`);
      setSelectedCaseHistory(unwrapObject(res.data));
      setModal("case-history");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Could not load case history.");
    }
  };

  const inspectLineList = async (investigationId: string) => {
    try {
      const res = await api.get(`/infection-control/outbreak-investigations/${investigationId}/line-list`);
      setSelectedLineList(unwrapObject(res.data));
      setModal("line-list");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Could not load outbreak line list.");
    }
  };

  const inspectConfidentialIncident = async (incidentId: string) => {
    try {
      const res = await api.get(`/infection-control/occupational-incidents/${incidentId}`);
      const rec = unwrapObject(res.data);
      setSelectedConfidentialOcc(rec);
      setOccUpdateForm({
        incidentId: rec.id,
        investigationStatus: rec.investigationStatus || "FOLLOWUP",
        occHealthStatus: rec.occHealthStatus || "ATTENDED",
        followUpDate: rec.followUpDate ? String(rec.followUpDate).slice(0, 10) : todayValue(),
        confidentialNotes: rec?.confidentialDetails?.followUpClinicalNotes || rec?.confidentialDetails?.clinicalNotes || "",
      });
      setModal("occ-detail");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Access denied: Confidential Occupational Health incident details are restricted.");
    }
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
    void runAction("outbreak", api.post("/infection-control/outbreak-investigations", { ...outbreakForm, thresholdCases: Number(outbreakForm.thresholdCases || 3) }), "Outbreak investigation opened under review.");
  };
  const saveOutbreakAction = (event: FormEvent) => {
    event.preventDefault();
    if (!actionForm.investigationId) return setToast("Select an investigation first.");
    void runAction("outbreak-action", api.post(`/infection-control/outbreak-investigations/${actionForm.investigationId}/actions`, actionForm), "Outbreak response intervention saved.");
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
          {!inWorkspace ? (
            <>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("cssd")}><Sparkles size={14} /> CSSD Trays</button>
              <button type="button" className="nursing-secondary-btn text-red-600 border-red-300" onClick={() => setModal("recall")}><AlertTriangle size={14} /> CSSD Recall</button>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("occ")}><Biohazard size={14} /> Report Occ Incident</button>
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("contactTracing")}><Hand size={14} /> Contact Tracing</button>
              <button type="button" className="nursing-action-btn" onClick={openHai}><Plus size={15} /> HAI Flag</button>
              <button type="button" className="nursing-action-btn is-blue" onClick={openIsolation}><ShieldAlert size={15} /> Coordinate Isolation</button>
            </>
          ) : null}
        </div>
      </div>

      {notice ? (
        <div className={`module-notice-toast is-${toneFromNotice(notice)}`} role="status" aria-live="polite">
          <div><strong>Infection Control</strong><span>{notice}</span></div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")}>×</button>
        </div>
      ) : null}

      {!inWorkspace ? (
        <div className="flex flex-wrap gap-2 my-3">
          <button type="button" className={`nursing-secondary-btn ${activeTab === "surveillance" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("surveillance")}>Surveillance &amp; Isolations</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "outbreaks" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("outbreaks")}>Outbreak Signals &amp; Contact Tracing</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "audits" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("audits")}>Audits, PPE, Cleaning &amp; CSSD</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "environment" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("environment")}>CAPA, Waste, Env Health &amp; Policies</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "safety" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("safety")}>Occupational Safety &amp; Training</button>
        </div>
      ) : null}

      <StagedFormModal
        open={Boolean(workflowPopup)}
        onClose={() => setWorkflowPopup("")}
        moduleTitle="Infection Control & CSSD"
        moduleSubtitle="Patient movement, isolation & queue coordination"
        stages={[
          { key: "monitor", title: "Monitored Patients", subtitle: "Active HAI / isolation" },
          { key: "waiting", title: "Waiting List", subtitle: "IPC queue board" },
          { key: "queue", title: "Queue Patient", subtitle: "Issue IPC token" },
        ]}
        activeStage={workflowPopup || "monitor"}
        onStageChange={(stage) => setWorkflowPopup(stage as "monitor" | "waiting" | "queue")}
        heading={workflowPopup === "monitor" ? "Monitor infection-control patients" : workflowPopup === "waiting" ? "Infection Control waiting list" : "Queue a patient"}
        description="Coordinate isolation precautions and active IPC reviews."
        onSubmit={workflowPopup === "queue" ? queueSelectedPatient : undefined}
        submitLabel="Queue Patient"
        hideFooter={workflowPopup !== "queue"}
        hidePrevNext
      >
        <div className="infection-workflow-body" style={{ padding: 0 }}>
          {workflowPopup === "monitor" ? <div className="infection-workflow-list">{patients.filter((patient) => hai.some((row) => row.patientId === patient.id) || isolations.some((row) => row.patientId === patient.id)).slice(0, 100).map((patient) => <button key={patient.id} type="button" onClick={() => { setSelectedPatientId(patient.id); setWorkflowPopup(""); }}><strong>{patientName(patient)}</strong><span>{patientLabel(patient.id)}</span></button>)}</div> : null}
          {workflowPopup === "waiting" ? <div><label className="infection-workflow-date"><span>Check-in date</span><input type="date" value={waitingCheckInDate} onChange={(event) => setWaitingCheckInDate(event.target.value)} /></label>{workflowLoading ? <p className="infection-workflow-note">Loading...</p> : waitingRows.map((row, index) => <div className="infection-workflow-list-item" key={row.id || index}><button type="button" onClick={() => { if (row.patientId) setSelectedPatientId(row.patientId); setWorkflowPopup(""); }}><strong>{row.patientName || patientLabel(row.patientId)}</strong></button><button type="button" className="infection-workflow-checkin" onClick={() => void checkInQueuedPatient(row)}>Update</button></div>)}</div> : null}
          {workflowPopup === "queue" ? <div className="infection-workflow-form" style={{ padding: 0 }}><label><span>Registered patient</span><select required value={queuePatientId} onChange={(event) => setQueuePatientId(event.target.value)}><option value="">Select a patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patientName(patient)}</option>)}</select></label></div> : null}
        </div>
      </StagedFormModal>

      {activeTab === "surveillance" ? (
        <div className="pv-search-bar infection-filter-bar infection-top-filter-bar">
          <div className="pv-search-wrap">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input className="pv-search" placeholder="Search patient, organism, ward..." value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select className="nursing-filter-select" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="ALL">All HAI</option>
            <option value="OPEN">Open</option>
            <option value="MDRO">MDRO</option>
          </select>
          <select className="nursing-filter-select" value={wardFilter} onChange={(event) => setWardFilter(event.target.value)}>
            <option value="ALL">All Wards</option>
            {wardOptions.map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
          <input type="date" className="nursing-filter-select" aria-label="From date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          <input type="date" className="nursing-filter-select" aria-label="To date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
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

      <ChartRow>
        <DonutChartCard
          title="HAI Cases by Category"
          subtitle="Active surveillance flags grouped by infection type"
          centerLabel="HAI Flags"
          data={Object.entries(
            hai.reduce((acc: Record<string, number>, row: any) => {
              const key = String(row.infectionCategory || row.haiType || "OTHER").replace(/_/g, " ");
              acc[key] = (acc[key] || 0) + 1;
              return acc;
            }, {} as Record<string, number>),
          ).map(([label, value], idx) => ({
            label,
            value: Number(value),
            color: ["#dc2626", "#f59e0b", "#7c3aed", "#2563eb", "#0d9488", "#ea580c"][idx % 6],
          }))}
          emptyText="No HAI surveillance flags recorded yet."
        />
        <BarChartCard
          title="IPC & CSSD Operational Load"
          subtitle="Active records across isolations, audits, CSSD, CAPA & OHS"
          data={[
            { label: "Isolations", value: isolations.length, color: "#f59e0b" },
            { label: "Hand Audits", value: handAudits.length, color: "#16a34a" },
            { label: "CSSD Cycles", value: cycles.length, color: "#7c3aed" },
            { label: "Outbreaks", value: investigations.length + outbreaks.length, color: "#dc2626" },
            { label: "Open CAPA", value: capas.filter((c) => c.status !== "CLOSED").length, color: "#2563eb" },
            { label: "OHS Incidents", value: occIncidents.length, color: "#0d9488" },
          ]}
        />
      </ChartRow>

      {activeTab === "surveillance" ? (
        <section className="nursing-care-panel infection-selected-patient-panel">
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
          {selectedIsolation ? (
            <div className="infection-isolation-banner">
              <ShieldAlert size={18} />
              <strong>{selectedIsolation.precautionType} precautions</strong>
              <span>{selectedIsolation.ppeRequired?.join?.(", ")} | {selectedIsolation.visitorRestrictions}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => void runAction("cont-isolation", api.patch(`/infection-control/isolations/${selectedIsolation.id}/review`, { decision: "CONTINUE" }), "Isolation clinical review documented.", false)}>Review / Continue</button>
                <button type="button" onClick={endIsolation} disabled={saving === "end-isolation"}>Discontinue</button>
              </div>
            </div>
          ) : null}
          <div className="pv-table-wrap infection-table" data-table-expansion-only="true">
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
      ) : null}

      {activeTab === "surveillance" ? (
        <div className="infection-layout">
          <section className="nursing-worklist">
            <div className="pv-table-wrap" data-table-expansion-only="true">
              <table className="pv-table">
                <thead><tr><th>Patient</th><th>Organism</th><th>Class / Type</th><th>Ward</th><th>Action</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5} className="pv-empty">Loading HAI worklist...</td></tr> : filteredHai.length === 0 ? <tr><td colSpan={5} className="pv-empty">No HAI flags found.</td></tr> : filteredHai.map((row) => (
                    <tr key={row.id} className={row.patientId === selectedPatientId ? "nursing-selected-row" : ""} onClick={() => setSelectedPatientId(row.patientId)}>
                      <td className="pv-name">{patientLabel(row.patientId)}</td>
                      <td>{row.organism || "-"}</td>
                      <td>{row.classification || row.haiType}</td>
                      <td>{row.wardId || "-"}</td>
                      <td>
                        <div className="flex gap-2">
                          <button type="button" className="text-xs underline text-blue-700" onClick={(e) => { e.stopPropagation(); setClassifyForm({ caseId: row.id, classification: row.classification || "CONFIRMED_HAI", investigationStatus: "CLASSIFIED", caseDefinitionVersion: row.caseDefinitionVersion || "1.0", labResultId: row.labResultId || "", riskFactors: row.riskFactors || "", investigationResults: row.investigationResults || "" }); setModal("classify"); }}>Classify</button>
                          <button type="button" className="text-xs underline text-slate-700" onClick={(e) => { e.stopPropagation(); void inspectCaseHistory(row.id); }}>History</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pv-table-wrap" data-table-expansion-only="true">
              <div className="flex justify-between items-center px-3 py-2 border-b">
                <h3 className="text-sm font-semibold">Real-Time Surveillance Alerts ({surveillanceAlerts.filter((a) => a.status === "NEW").length} New)</h3>
                <button type="button" className="text-xs underline text-blue-700" onClick={() => void runAction("eval-alerts", api.post("/infection-control/surveillance-alerts/evaluate", {}), "Surveillance alerts evaluated (deduplicated).", false)}>Evaluate Alerts</button>
              </div>
              <table className="pv-table">
                <thead><tr><th>Code / Source</th><th>Summary</th><th>Severity</th><th>Status</th><th>Disposition</th></tr></thead>
                <tbody>
                  {surveillanceAlerts.length ? surveillanceAlerts.slice(0, 8).map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.alertCode}</strong><small className="block">{a.sourceModule}</small></td>
                      <td>{a.summary}</td>
                      <td><span className={`pv-badge ${["CRITICAL", "HIGH"].includes(a.severity) ? "is-danger" : "is-warning"}`}>{a.severity}</span></td>
                      <td>{a.status}</td>
                      <td>
                        <div className="flex flex-wrap gap-1 text-xs">
                          {a.status === "NEW" ? <button type="button" className="underline text-blue-700" onClick={() => void runAction("al-ack", api.patch(`/infection-control/surveillance-alerts/${a.id}`, { status: "ACKNOWLEDGED" }), "Alert acknowledged.", false)}>Ack</button> : null}
                          {["NEW", "ACKNOWLEDGED"].includes(a.status) ? <button type="button" className="underline text-amber-700" onClick={() => void runAction("al-inv", api.patch(`/infection-control/surveillance-alerts/${a.id}`, { status: "UNDER_INVESTIGATION" }), "Alert placed under investigation.", false)}>Investigate</button> : null}
                          {!["FALSE_POSITIVE", "CLOSED"].includes(a.status) ? <button type="button" className="underline text-slate-600" onClick={() => void runAction("al-fp", api.patch(`/infection-control/surveillance-alerts/${a.id}`, { status: "FALSE_POSITIVE", dispositionNotes: "Dismissed on clinical review" }), "Marked false positive.", false)}>Dismiss</button> : null}
                        </div>
                      </td>
                    </tr>
                  )) : <tr><td colSpan={5} className="pv-empty">No real-time surveillance alerts generated yet.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pv-table-wrap" data-table-expansion-only="true">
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
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="pv-table-wrap p-2" data-table-expansion-only="true">
                <h4 className="text-xs font-semibold mb-1">Device-Associated &amp; SSI Surveillance</h4>
                <p className="text-xs text-slate-600">Device-associated flags: <strong>{deviceSurveillance?.totalDeviceCases ?? 0}</strong> | SSI flags: <strong>{ssiSurveillance?.totalSsiCases ?? 0}</strong> (Theatre ops: {ssiSurveillance?.recentTheatreProcedures?.length ?? 0})</p>
                {(deviceSurveillance?.summaryByDevice || []).slice(0, 4).map((d: any) => (
                  <div key={d.device} className="text-xs flex justify-between border-t pt-1 mt-1"><span>{d.device}</span><span>{d.cases} cases ({d.totalDeviceDays} device-days)</span></div>
                ))}
              </div>
              <div className="pv-table-wrap p-2" data-table-expansion-only="true">
                <h4 className="text-xs font-semibold mb-1">Antimicrobial Stewardship (Read-Only Consumer)</h4>
                <p className="text-xs text-slate-600">Published Antibiograms: <strong>{stewardship?.antibiogramCount ?? antibiograms.length}</strong> | Active Antimicrobial Orders: <strong>{stewardship?.activeAntimicrobialOrdersCount ?? 0}</strong></p>
                {(stewardship?.activeAntimicrobialOrders || []).slice(0, 4).map((o: any) => (
                  <div key={o.prescriptionId} className="text-xs flex justify-between border-t pt-1 mt-1"><span>{o.medication} ({o.patientName})</span><span>{o.status}</span></div>
                ))}
              </div>
            </div>
          </section>

        </div>
      ) : null}

      {activeTab === "outbreaks" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="nursing-worklist p-3">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
              <h3 className="font-semibold">Configurable Signal Rules &amp; Cluster Investigations</h3>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("rule")}>+ Signal Rule</button>
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("outbreak")}>+ Open Investigation</button>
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
                        <button type="button" className="underline text-slate-700" onClick={() => void inspectLineList(inv.id)}>Line List</button>
                        <button type="button" className="underline text-indigo-700" onClick={() => { setActionForm((c) => ({ ...c, investigationId: inv.id })); setModal("outbreak-action"); }}>+ Action</button>
                        {inv.status === "SIGNAL_GENERATED" ? <button type="button" className="underline text-blue-700" onClick={() => void runAction("ob-rev", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "UNDER_REVIEW" }), "Signal moved to Under Review.", false)}>Review</button> : null}
                        {["SIGNAL_GENERATED", "UNDER_REVIEW", "INVESTIGATION_OPEN"].includes(inv.status) ? <button type="button" className="underline text-slate-600" onClick={() => void runAction("ob-fp", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "FALSE_POSITIVE_DISMISSED", findings: "Dismissed after IPC cluster review" }), "Signal dismissed as false positive.", false)}>Dismiss</button> : null}
                        {["UNDER_REVIEW", "INVESTIGATION_OPEN"].includes(inv.status) ? <button type="button" className="underline text-red-700" onClick={() => void runAction("ob-dec", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "OUTBREAK_DECLARED" }), "Outbreak formally declared by authority.", false)}>Declare</button> : null}
                        {inv.status === "OUTBREAK_DECLARED" ? <button type="button" className="underline text-emerald-700" onClick={() => void runAction("ob-res", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "RESOLVED" }), "Investigation resolved.", false)}>Resolve</button> : null}
                        {inv.status === "RESOLVED" ? <button type="button" className="underline text-emerald-700" onClick={() => void runAction("ob-per", api.patch(`/infection-control/outbreak-investigations/${inv.id}/status`, { status: "POST_EVENT_REVIEW", postEventNotes: "After-action review completed" }), "Post-event review closed.", false)}>Post-Event</button> : null}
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
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
              <h3 className="font-semibold">IPC Rounds, Audit Templates &amp; PPE Stock ({auditTemplates.length} Templates)</h3>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("template")}>+ Template</button>
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("audit")}>+ Log IPC Audit</button>
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("clean")}>+ Request Cleaning</button>
              </div>
            </div>
            <table className="pv-table mb-4">
              <thead><tr><th>Audit Type</th><th>Ward</th><th>Score</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {audits.length ? audits.map((a) => (
                  <tr key={a.id}>
                    <td>{a.auditType}</td>
                    <td>{a.wardId || "-"}</td>
                    <td>{a.scorePercent ?? "-"}% ({a.riskLevel})</td>
                    <td>{a.status}</td>
                    <td>{a.status === "SUBMITTED" ? <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("aud-app", api.patch(`/infection-control/audits/${a.id}/approve`, {}), "Audit run approved.", false)}>Approve</button> : "-"}</td>
                  </tr>
                )) : <tr><td colSpan={5} className="pv-empty">No IPC audit runs logged yet. Templates: {auditTemplates.length}.</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm mb-2">Live PPE Inventory Availability (Shared Inventory Ledger)</h4>
            <table className="pv-table mb-4">
              <thead><tr><th>Supply / PPE Item</th><th>Category</th><th>Available</th><th>Status</th></tr></thead>
              <tbody>
                {(ppeStock?.items || []).length ? ppeStock.items.slice(0, 8).map((p: any) => (
                  <tr key={p.itemId}><td>{p.name}</td><td>{p.category}</td><td>{p.quantityAvailable}</td><td><span className={`pv-badge ${p.status === "ADEQUATE" ? "is-success" : "is-danger"}`}>{p.status}</span></td></tr>
                )) : <tr><td colSpan={4} className="pv-empty">No PPE stock items in Inventory yet.</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm mb-2">CSSD Tray Traceability ({cssdProcessing.length}) &amp; Active Recalls ({recalls.filter((r) => r.status !== "RESOLVED").length})</h4>
            <table className="pv-table">
              <thead><tr><th>Tray / Recall Ref</th><th>Cycle #</th><th>Stage / Reason</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {recalls.map((r) => (
                  <tr key={r.recallId}>
                    <td><strong>{r.recallId}</strong></td>
                    <td>{r.cycleNumber || "-"}</td>
                    <td>{r.reason}</td>
                    <td><span className={`pv-badge ${r.status === "RESOLVED" ? "is-success" : "is-danger"}`}>{r.status}</span></td>
                    <td>{r.status !== "RESOLVED" ? <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("rcl-res", api.patch(`/infection-control/recalls/${r.recallId}/resolve`, { resolutionNotes: "All affected trays retrieved & re-sterilised" }), "CSSD recall resolved.", false)}>Resolve</button> : "Cleared"}</td>
                  </tr>
                ))}
                {cssdProcessing.slice(0, 6).map((t: any) => (
                  <tr key={t.recordId}><td>{t.trayBarcode} ({t.trayName})</td><td>{t.cycleNumber || "-"}</td><td>{t.stage} ({t.department})</td><td>{t.integrityCheckPassed ? "PASS" : "FAIL"}</td><td>-</td></tr>
                ))}
                {recalls.length === 0 && cssdProcessing.length === 0 ? <tr><td colSpan={5} className="pv-empty">No CSSD tray movements or recalls recorded.</td></tr> : null}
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
                      <div className="flex flex-wrap gap-2 text-xs">
                        {["REQUESTED", "IN_PROGRESS"].includes(c.status) ? (
                          <button type="button" className="underline text-blue-700" onClick={() => void runAction("cln-qc", api.patch(`/infection-control/cleaning/${c.id}/mark-completed`, {}), "Marked completed pending independent IPC QC.", false)}>Mark Cleaned</button>
                        ) : null}
                        {!["VERIFIED", "FAILED"].includes(c.status) ? (
                          <>
                            <button type="button" className="underline text-emerald-700" onClick={() => void runAction("cln-ver", api.post(`/infection-control/cleaning/${c.id}/verify`, { passed: true, inspectionNotes: "Surface & disinfection verified" }), "Cleaning verified.", false)}>Verify Pass</button>
                            <button type="button" className="underline text-red-700" onClick={() => void runAction("cln-fail", api.post(`/infection-control/cleaning/${c.id}/verify`, { passed: false, inspectionNotes: "Failed ATP / visual inspection" }), "Cleaning failed inspection — CAPA triggered.", false)}>Fail</button>
                          </>
                        ) : "-"}
                      </div>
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
                      <div className="flex flex-wrap gap-1 text-xs">
                        {c.status === "OPEN" ? <button type="button" className="underline text-blue-700" onClick={() => void runAction("cp-ip", api.patch(`/infection-control/capa/${c.id}/status`, { status: "IN_PROGRESS" }), "CAPA marked in progress.", false)}>Start</button> : null}
                        {["OPEN", "IN_PROGRESS", "REOPENED"].includes(c.status) ? <button type="button" className="underline text-blue-700" onClick={() => void runAction("cp-pv", api.patch(`/infection-control/capa/${c.id}/status`, { status: "PENDING_VERIFICATION" }), "CAPA marked pending verification.", false)}>Complete</button> : null}
                        {c.status === "PENDING_VERIFICATION" ? <button type="button" className="underline text-emerald-700" onClick={() => void runAction("cp-ver", api.patch(`/infection-control/capa/${c.id}/status`, { status: "VERIFIED", verificationNotes: "Verified effective" }), "CAPA verified.", false)}>Verify</button> : null}
                        {c.status === "VERIFIED" ? <button type="button" className="underline text-emerald-700" onClick={() => void runAction("cp-cls", api.patch(`/infection-control/capa/${c.id}/status`, { status: "CLOSED" }), "CAPA closed cleanly.", false)}>Close</button> : null}
                        {c.status === "CLOSED" ? <button type="button" className="underline text-amber-700" onClick={() => void runAction("cp-reo", api.patch(`/infection-control/capa/${c.id}/status`, { status: "REOPENED" }), "CAPA reopened.", false)}>Reopen</button> : null}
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
                    <td>
                      {p.status === "DRAFT" ? (
                        <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("pol-app", api.post(`/infection-control/policies/${p.id}/approve`, {}), "Policy approved.", false)}>Approve</button>
                      ) : p.status === "APPROVED" ? (
                        <div className="flex items-center gap-2 text-xs">
                          <span>Acks: {p.acknowledgementCount || 0}</span>
                          <button type="button" className="underline text-blue-700" onClick={() => void runAction("pol-ack", api.post(`/infection-control/policies/${p.id}/acknowledge`, {}), "Policy acknowledged.", false)}>Acknowledge</button>
                        </div>
                      ) : `Acks: ${p.acknowledgementCount || 0}`}
                    </td>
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
              <thead><tr><th>Manifest #</th><th>Category</th><th>Compliance</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {wastes.length ? wastes.map((w) => (
                  <tr key={w.id}>
                    <td>{w.manifestNumber}</td>
                    <td>{w.wasteCategory}{w.weightKg ? ` (${w.weightKg} kg)` : ""}</td>
                    <td>{w.segregationCompliant ? "Compliant" : "NONCOMPLIANT"}</td>
                    <td>{w.status}</td>
                    <td>{w.status !== "DISPOSED" ? <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("wst-disp", api.patch(`/infection-control/waste/${w.id}/status`, { status: "DISPOSED", disposalReference: `DISP-${Date.now().toString(36).toUpperCase()}` }), "Waste manifest marked disposed.", false)}>Mark Disposed</button> : w.disposalReference || "Disposed"}</td>
                  </tr>
                )) : <tr><td colSpan={5} className="pv-empty">No waste manifests logged.</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm mb-2">Water, Air, Ventilation &amp; Surface Monitoring</h4>
            <table className="pv-table">
              <thead><tr><th>Sample Ref</th><th>Category</th><th>Location / Value</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {envLogs.length ? envLogs.map((e) => (
                  <tr key={e.id}>
                    <td>{e.sampleReference}</td>
                    <td>{e.category}</td>
                    <td>{e.location} ({e.measuredValue || "-"})</td>
                    <td>{e.status}</td>
                    <td>{["ACTION_REQUIRED", "NONCOMPLIANT"].includes(e.status) ? <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("env-cls", api.patch(`/infection-control/environmental/${e.id}/status`, { status: "CLOSED", findings: "Remediated & verified within institutional limits" }), "Environmental exception closed.", false)}>Close Alert</button> : "-"}</td>
                  </tr>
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
                      <div className="flex flex-wrap gap-2 text-xs">
                        <button type="button" className="underline text-slate-700" onClick={() => void inspectConfidentialIncident(o.id)}>Details / Follow-Up</button>
                        {o.occHealthStatus !== "REFERRED" ? (
                          <button type="button" className="underline text-blue-700" onClick={() => void runAction("occ-ref", api.post(`/infection-control/occupational-incidents/${o.id}/refer`, {}), "Referred confidentially to Occupational Health.", false)}>Refer Occ-Health</button>
                        ) : <span>{o.occHealthReferralRef || "Referred"}</span>}
                      </div>
                    </td>
                  </tr>
                )) : <tr><td colSpan={5} className="pv-empty">No occupational safety incidents recorded.</td></tr>}
              </tbody>
            </table>
          </section>

          <section className="nursing-worklist p-3">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
              <h3 className="font-semibold">Staff IPC Training ({trainingCompliance?.completed || 0}/{trainingCompliance?.total || 0}) &amp; OHS Clearances ({clearances.length})</h3>
              <div className="flex gap-2">
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("clearance")}>+ OHS Clearance</button>
                <button type="button" className="nursing-secondary-btn" onClick={() => setModal("train")}>+ Assign Training</button>
              </div>
            </div>
            <table className="pv-table mb-4">
              <thead><tr><th>Staff Member</th><th>Program</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {(trainingCompliance?.items || []).length ? trainingCompliance.items.map((t: any) => (
                  <tr key={t.id}>
                    <td>{t.staff ? `${t.staff.firstName} ${t.staff.lastName}` : t.staffId}</td>
                    <td>{t.trainingType}</td>
                    <td>{t.status}</td>
                    <td>{t.status !== "COMPLETED" ? <button type="button" className="underline text-emerald-700 text-xs" onClick={() => void runAction("trn-cmp", api.patch(`/infection-control/training/${t.id}`, { status: "COMPLETED" }), "Training marked completed.", false)}>Complete</button> : formatDate(t.completedDate)}</td>
                  </tr>
                )) : <tr><td colSpan={4} className="pv-empty">No IPC training records assigned.</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm mb-2">Occupational Safety &amp; Immunization Clearances</h4>
            <table className="pv-table">
              <thead><tr><th>Staff</th><th>Clearance</th><th>Status</th><th>Privacy</th></tr></thead>
              <tbody>
                {clearances.length ? clearances.map((c) => (
                  <tr key={c.id}><td>{c.staffName}</td><td>{c.clearanceType}</td><td>{c.verificationStatus}</td><td>{c.redacted ? "Protected" : "OHS Verified"}</td></tr>
                )) : <tr><td colSpan={4} className="pv-empty">No staff occupational clearances logged yet.</td></tr>}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {/* Core & Governance Modals */}
      {modal === "hai" ? <InfectionModal tone="danger" title="HAI Surveillance Flag" subtitle="Link patient, encounter, organism, lab signal & implicated device/procedure." onSubmit={saveHai} onClose={() => setModal("")} saving={saving === "hai"} saveText="Save HAI"><div className="infection-form-grid">
        <Field label="Patient" wide><select required value={haiForm.patientId} onChange={(e) => setHaiForm({ ...haiForm, patientId: e.target.value })}><option value="">Select patient</option>{patients.map((p) => <option key={p.id} value={p.id}>{patientName(p)}</option>)}</select></Field>
        <Field label="Infection Category"><select value={haiForm.infectionCategory} onChange={(e) => setHaiForm({ ...haiForm, infectionCategory: e.target.value, haiType: e.target.value })}><option value="SSI">Surgical Site (SSI)</option><option value="CAUTI">Urinary Catheter (CAUTI)</option><option value="CLABSI">Central Line (CLABSI)</option><option value="VAP">Ventilator (VAP)</option><option value="CDI">C. difficile (CDI)</option><option value="MDRO_ALERT">MDRO Alert</option><option value="OTHER">Other</option></select></Field>
        <Field label="Organism"><input value={haiForm.organism} onChange={(e) => setHaiForm({ ...haiForm, organism: e.target.value })} /></Field>
        <Field label="Ward"><input value={haiForm.wardId} onChange={(e) => setHaiForm({ ...haiForm, wardId: e.target.value })} /></Field>
        <Field label="Onset Date"><input type="date" value={haiForm.onsetDate} onChange={(e) => setHaiForm({ ...haiForm, onsetDate: e.target.value })} /></Field>
        <Field label="Diagnosis date"><input type="date" value={haiForm.diagnosisDate} onChange={(e) => setHaiForm({ ...haiForm, diagnosisDate: e.target.value })} /></Field>
        <Field label="Implicated Device"><input placeholder="e.g. Urinary catheter, Central line" value={haiForm.implicatedDevice} onChange={(e) => setHaiForm({ ...haiForm, implicatedDevice: e.target.value })} /></Field>
        <Field label="Device Insertion"><input type="date" value={haiForm.deviceInsertionDate} onChange={(e) => setHaiForm({ ...haiForm, deviceInsertionDate: e.target.value })} /></Field>
        <Field label="Device Removal"><input type="date" value={haiForm.deviceRemovalDate} onChange={(e) => setHaiForm({ ...haiForm, deviceRemovalDate: e.target.value })} /></Field>
        <Field label="Lab Result Ref"><select value={haiForm.labResultId} onChange={(e) => setHaiForm({ ...haiForm, labResultId: e.target.value })}><option value="">Optional lab signal...</option>{labSignals.map((s) => <option key={s.labResultId} value={s.labResultId}>{s.testName}: {s.resultValue}</option>)}</select></Field>
        <Field label="Procedure Ref (SSI)"><input placeholder="OT booking/procedure ref" value={haiForm.procedureRef} onChange={(e) => setHaiForm({ ...haiForm, procedureRef: e.target.value })} /></Field>
        <Field label="Risk Factors" wide><textarea value={haiForm.riskFactors} onChange={(e) => setHaiForm({ ...haiForm, riskFactors: e.target.value })} /></Field>
      </div></InfectionModal> : null}

      {modal === "classify" ? <InfectionModal tone="info" title="Classify & Investigate HAI Case" subtitle="Apply approved institutional case definition & preserve history." onSubmit={(e) => { e.preventDefault(); void runAction("cls", api.patch(`/infection-control/hai/${classifyForm.caseId}/investigate`, classifyForm), "Case classification & history saved."); }} onClose={() => setModal("")} saving={saving === "cls"} saveText="Save Classification"><div className="infection-form-grid">
        <Field label="Classification"><select value={classifyForm.classification} onChange={(e) => setClassifyForm({ ...classifyForm, classification: e.target.value })}><option value="COMMUNITY_ACQUIRED">Community Acquired</option><option value="SUSPECTED_HAI">Suspected HAI</option><option value="CONFIRMED_HAI">Confirmed HAI</option><option value="UNDETERMINED">Undetermined</option></select></Field>
        <Field label="Status"><select value={classifyForm.investigationStatus} onChange={(e) => setClassifyForm({ ...classifyForm, investigationStatus: e.target.value })}><option value="OPEN">Open</option><option value="UNDER_INVESTIGATION">Under Investigation</option><option value="CLASSIFIED">Classified</option><option value="CLOSED">Closed</option></select></Field>
        <Field label="Definition Version"><input value={classifyForm.caseDefinitionVersion} onChange={(e) => setClassifyForm({ ...classifyForm, caseDefinitionVersion: e.target.value })} /></Field>
        <Field label="Investigation Findings" wide><textarea value={classifyForm.investigationResults} onChange={(e) => setClassifyForm({ ...classifyForm, investigationResults: e.target.value })} /></Field>
      </div></InfectionModal> : null}

      {modal === "case-history" ? <InfectionModal tone="info" title="HAI Investigation & Classification History" subtitle="Immutable audit trail of case definition versions and classification updates." onSubmit={(e) => { e.preventDefault(); setModal(""); }} onClose={() => setModal("")} saving={false} saveText="Done"><div className="space-y-2 text-xs max-h-72 overflow-auto">
        {(selectedCaseHistory?.history || []).length ? selectedCaseHistory.history.map((h: any) => (
          <div key={h.id} className="p-2 border rounded"><strong>{h.previousClass} → {h.newClass}</strong> ({h.previousStatus} → {h.newStatus})<p>{h.findings || "-"}</p><small>{formatDate(h.recordedAt)} by {h.actorId}</small></div>
        )) : <p>No historical changes logged yet for this case.</p>}
      </div></InfectionModal> : null}

      {modal === "isolation" ? <InfectionModal tone="warning" title="Coordinate Isolation Precautions" subtitle="Checks isolation bed compatibility & optionally creates a Patient Movement transfer + handover." onSubmit={saveIsolation} onClose={() => setModal("")} saving={saving === "isolation"} saveText="Coordinate Isolation"><div className="infection-form-grid">
        <Field label="Patient" wide><select required value={isolationForm.patientId} onChange={(e) => setIsolationForm({ ...isolationForm, patientId: e.target.value })}><option value="">Select patient</option>{patients.map((p) => <option key={p.id} value={p.id}>{patientName(p)}</option>)}</select></Field>
        <Field label="Precaution type"><select value={isolationForm.precautionType} onChange={(e) => setIsolationForm({ ...isolationForm, precautionType: e.target.value })}><option>STANDARD</option><option>CONTACT</option><option>DROPLET</option><option>AIRBORNE</option><option>PROTECTIVE</option></select></Field>
        <Field label="Organism"><input value={isolationForm.organism} onChange={(e) => setIsolationForm({ ...isolationForm, organism: e.target.value })} /></Field>
        <Field label="Target Bed ID (Optional)"><input placeholder="Optional bed UUID" value={isolationForm.bedId} onChange={(e) => setIsolationForm({ ...isolationForm, bedId: e.target.value })} /></Field>
        <Field label="Reason" wide><textarea required value={isolationForm.reason} onChange={(e) => setIsolationForm({ ...isolationForm, reason: e.target.value })} /></Field>
        <Check label="Block incompatible non-isolation beds" checked={isolationForm.blockIncompatibleBed} onChange={(v) => setIsolationForm({ ...isolationForm, blockIncompatibleBed: v })} />
        <Check label="Create Patient Movement transfer request & precaution handover" checked={isolationForm.createTransferRequest} onChange={(v) => setIsolationForm({ ...isolationForm, createTransferRequest: v })} />
      </div></InfectionModal> : null}

      {modal === "hand" ? <InfectionModal tone="info" title="WHO Hand Hygiene Audit" subtitle="Record direct hand hygiene observations by moment and staff cadre." onSubmit={saveHand} onClose={() => setModal("")} saving={saving === "hand"} saveText="Save Audit"><div className="infection-form-grid"><Field label="Ward"><input value={handForm.wardId} onChange={(e) => setHandForm({ ...handForm, wardId: e.target.value })} /></Field><Field label="Staff Cadre"><select value={handForm.staffRole} onChange={(e) => setHandForm({ ...handForm, staffRole: e.target.value })}><option>NURSE</option><option>DOCTOR</option><option>ALLIED_HEALTH</option><option>HOUSEKEEPING</option></select></Field><Field label="WHO Moment"><select value={handForm.moment} onChange={(e) => setHandForm({ ...handForm, moment: e.target.value })}><option>BEFORE_PATIENT_CONTACT</option><option>BEFORE_ASEPTIC</option><option>AFTER_BODY_FLUID</option><option>AFTER_PATIENT_CONTACT</option><option>AFTER_SURROUNDINGS</option></select></Field><Field label="Opportunities"><input type="number" value={handForm.totalOpportunities} onChange={(e) => setHandForm({ ...handForm, totalOpportunities: e.target.value })} /></Field><Field label="Taken"><input type="number" value={handForm.opportunitiesTaken} onChange={(e) => setHandForm({ ...handForm, opportunitiesTaken: e.target.value })} /></Field><Check label="Handrub / Soap Available" checked={handForm.productAvailable} onChange={(v) => setHandForm({ ...handForm, productAvailable: v })} /><Check label="Sink Functional" checked={handForm.sinkFunctional} onChange={(v) => setHandForm({ ...handForm, sinkFunctional: v })} /></div></InfectionModal> : null}
      {modal === "cycle" ? <InfectionModal tone="purple" title="CSSD Sterilisation Cycle" subtitle="Validate physical & biological indicators." onSubmit={saveCycle} onClose={() => setModal("")} saving={saving === "cycle"} saveText="Save Cycle"><div className="infection-form-grid"><Field label="Autoclave"><input value={cycleForm.autoclaveId} onChange={(e) => setCycleForm({ ...cycleForm, autoclaveId: e.target.value })} /></Field><Field label="Cycle #"><input value={cycleForm.cycleNumber} onChange={(e) => setCycleForm({ ...cycleForm, cycleNumber: e.target.value })} /></Field><Field label="Temperature C"><input type="number" value={cycleForm.temperatureC} onChange={(e) => setCycleForm({ ...cycleForm, temperatureC: e.target.value })} /></Field><Field label="Pressure Bar"><input type="number" value={cycleForm.pressureBar} onChange={(e) => setCycleForm({ ...cycleForm, pressureBar: e.target.value })} /></Field><Field label="Hold Min"><input type="number" value={cycleForm.holdTimeMin} onChange={(e) => setCycleForm({ ...cycleForm, holdTimeMin: e.target.value })} /></Field><Field label="Chemical"><select value={cycleForm.chemicalIndicatorResult} onChange={(e) => setCycleForm({ ...cycleForm, chemicalIndicatorResult: e.target.value })}><option>PASS</option><option>FAIL</option></select></Field><Field label="Bowie-Dick"><select value={cycleForm.bowieDickResult} onChange={(e) => setCycleForm({ ...cycleForm, bowieDickResult: e.target.value })}><option>PASS</option><option>FAIL</option></select></Field><Field label="Trays"><input placeholder="TRAY-01, TRAY-02" value={cycleForm.trays} onChange={(e) => setCycleForm({ ...cycleForm, trays: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "antibiogram" ? <InfectionModal tone="teal" title="Antibiogram Publication" subtitle="Publish susceptibility trends." onSubmit={saveAntibiogram} onClose={() => setModal("")} saving={saving === "antibiogram"} saveText="Publish"><div className="infection-form-grid"><Field label="Organism"><input required value={antibiogramForm.organism} onChange={(e) => setAntibiogramForm({ ...antibiogramForm, organism: e.target.value })} /></Field><Field label="Isolates"><input type="number" value={antibiogramForm.isolateCount} onChange={(e) => setAntibiogramForm({ ...antibiogramForm, isolateCount: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "outbreak" ? <InfectionModal tone="blue" title="Open Cluster Investigation" subtitle="Starts in UNDER_REVIEW / INVESTIGATION_OPEN (never auto-declares outbreak)." onSubmit={saveOutbreak} onClose={() => setModal("")} saving={saving === "outbreak"} saveText="Open Investigation"><div className="infection-form-grid"><Field label="Title" wide><input value={outbreakForm.title} onChange={(e) => setOutbreakForm({ ...outbreakForm, title: e.target.value })} /></Field><Field label="Organism"><input value={outbreakForm.organism} onChange={(e) => setOutbreakForm({ ...outbreakForm, organism: e.target.value })} /></Field><Field label="Ward"><input value={outbreakForm.wardId} onChange={(e) => setOutbreakForm({ ...outbreakForm, wardId: e.target.value })} /></Field><Field label="Findings" wide><textarea value={outbreakForm.findings} onChange={(e) => setOutbreakForm({ ...outbreakForm, findings: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "outbreak-action" ? <InfectionModal tone="success" title="Outbreak Response Intervention" subtitle="Record response action on cluster investigation." onSubmit={saveOutbreakAction} onClose={() => setModal("")} saving={saving === "outbreak-action"} saveText="Save Intervention"><div className="infection-form-grid"><Field label="Action Type"><input value={actionForm.actionType} onChange={(e) => setActionForm({ ...actionForm, actionType: e.target.value })} /></Field><Field label="Responsible"><input value={actionForm.responsiblePerson} onChange={(e) => setActionForm({ ...actionForm, responsiblePerson: e.target.value })} /></Field><Field label="Notes" wide><textarea value={actionForm.notes} onChange={(e) => setActionForm({ ...actionForm, notes: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "line-list" ? <InfectionModal tone="blue" title="Outbreak Line List & Contact Records" subtitle="Authoritative HAI surveillance cases and contact tracing records linked to this cluster." onSubmit={(e) => { e.preventDefault(); setModal(""); }} onClose={() => setModal("")} saving={false} saveText="Close"><div className="space-y-2 text-xs max-h-72 overflow-auto">
        <p><strong>Investigation:</strong> {selectedLineList?.investigation?.investigationCode} ({selectedLineList?.investigation?.status})</p>
        <p><strong>Linked Cases:</strong> {selectedLineList?.lineListCases?.length || 0} | <strong>Contacts Traced:</strong> {selectedLineList?.contactRecords?.length || 0}</p>
        {(selectedLineList?.lineListCases || []).map((c: any) => <div key={c.id} className="p-2 border rounded">{c.haiType} | {c.organism || "-"} | {c.classification}</div>)}
        {(selectedLineList?.contactRecords || []).map((r: any) => <div key={r.id} className="p-2 border rounded">Contact: {r.contactLabel} ({r.contactType}) — {r.inclusionReason}</div>)}
      </div></InfectionModal> : null}
      {modal === "cssd" ? <InfectionModal tone="purple" title="CSSD Tray Processing" subtitle="Issuing a tray enforces safety hard stops against failed cycles & active recalls." onSubmit={saveCssdProcessing} onClose={() => setModal("")} saving={saving === "cssd-processing"} saveText="Save"><div className="infection-form-grid"><Field label="Tray Barcode"><input required value={cssdForm.trayBarcode} onChange={(e) => setCssdForm({ ...cssdForm, trayBarcode: e.target.value })} /></Field><Field label="Tray Name"><input value={cssdForm.trayName} onChange={(e) => setCssdForm({ ...cssdForm, trayName: e.target.value })} /></Field><Field label="Cycle #"><input value={cssdForm.cycleNumber} onChange={(e) => setCssdForm({ ...cssdForm, cycleNumber: e.target.value })} /></Field><Field label="Stage"><select value={cssdForm.stage} onChange={(e) => setCssdForm({ ...cssdForm, stage: e.target.value })}><option>DECONTAMINATION</option><option>CLEANING</option><option>INSPECTION</option><option>PACKAGING</option><option>STERILE_STORAGE</option><option>ISSUED</option></select></Field></div></InfectionModal> : null}
      {modal === "recall" ? <InfectionModal tone="danger" title="CSSD Recall Enforcement" subtitle="Quarantine distributed trays from failed cycle." onSubmit={saveRecall} onClose={() => setModal("")} saving={saving === "recall"} saveText="Enforce Recall"><div className="infection-form-grid"><Field label="Cycle #"><input required value={recallForm.cycleNumber} onChange={(e) => setRecallForm({ ...recallForm, cycleNumber: e.target.value })} /></Field><Field label="Affected Trays"><input value={recallForm.affectedTrays} onChange={(e) => setRecallForm({ ...recallForm, affectedTrays: e.target.value })} /></Field><Field label="Reason" wide><textarea required value={recallForm.reason} onChange={(e) => setRecallForm({ ...recallForm, reason: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "exposure" ? <InfectionModal tone="warning" title="Legacy Exposure Log" subtitle="Log exposure." onSubmit={saveExposure} onClose={() => setModal("")} saving={saving === "exposure"} saveText="Save"><div className="infection-form-grid"><Field label="Staff Name"><input required value={exposureForm.staffName} onChange={(e) => setExposureForm({ ...exposureForm, staffName: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "rule" ? <InfectionModal tone="blue" title="Configure Outbreak Signal Rule" subtitle="Signals require human IPC authority review." onSubmit={(e) => { e.preventDefault(); void runAction("rule", api.post("/infection-control/outbreak-rules", { ...ruleForm, thresholdCases: Number(ruleForm.thresholdCases || 3), windowDays: Number(ruleForm.windowDays || 14) }), "Signal rule saved."); }} onClose={() => setModal("")} saving={saving === "rule"} saveText="Save Rule"><div className="infection-form-grid"><Field label="Rule Name" wide><input required value={ruleForm.ruleName} onChange={(e) => setRuleForm({ ...ruleForm, ruleName: e.target.value })} /></Field><Field label="Organism"><input value={ruleForm.organism} onChange={(e) => setRuleForm({ ...ruleForm, organism: e.target.value })} /></Field><Field label="Ward"><input value={ruleForm.wardId} onChange={(e) => setRuleForm({ ...ruleForm, wardId: e.target.value })} /></Field><Field label="Threshold Cases"><input type="number" value={ruleForm.thresholdCases} onChange={(e) => setRuleForm({ ...ruleForm, thresholdCases: e.target.value })} /></Field><Field label="Window (Days)"><input type="number" value={ruleForm.windowDays} onChange={(e) => setRuleForm({ ...ruleForm, windowDays: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "contactRec" ? <InfectionModal tone="info" title="Record Exposed Contact" subtitle="Document investigation inclusion reason without presuming infection." onSubmit={(e) => { e.preventDefault(); void runAction("ctr", api.post("/infection-control/contact-records", contactRecForm), "Contact tracing record saved."); }} onClose={() => setModal("")} saving={saving === "ctr"} saveText="Save Contact"><div className="infection-form-grid"><Field label="Investigation"><select value={contactRecForm.outbreakId} onChange={(e) => setContactRecForm({ ...contactRecForm, outbreakId: e.target.value })}><option value="">Optional investigation...</option>{investigations.map((i) => <option key={i.id} value={i.id}>{i.investigationCode}</option>)}</select></Field><Field label="Type"><select value={contactRecForm.contactType} onChange={(e) => setContactRecForm({ ...contactRecForm, contactType: e.target.value })}><option>PATIENT</option><option>STAFF</option><option>VISITOR</option></select></Field><Field label="Contact Label"><input required value={contactRecForm.contactLabel} onChange={(e) => setContactRecForm({ ...contactRecForm, contactLabel: e.target.value })} /></Field><Field label="Ward"><input value={contactRecForm.wardId} onChange={(e) => setContactRecForm({ ...contactRecForm, wardId: e.target.value })} /></Field><Field label="Inclusion Reason" wide><textarea required value={contactRecForm.inclusionReason} onChange={(e) => setContactRecForm({ ...contactRecForm, inclusionReason: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "template" ? <InfectionModal tone="info" title="Create IPC Audit Template" subtitle="Define reusable checklists for wards, PPE, cleaning & CSSD." onSubmit={(e) => { e.preventDefault(); void runAction("tmpl", api.post("/infection-control/audit-templates", { ...templateForm, sections: [{ title: "Core IPC Compliance", items: ["PPE availability", "Hand hygiene points", "Segregated waste bins"] }] }), "Audit template created."); }} onClose={() => setModal("")} saving={saving === "tmpl"} saveText="Create Template"><div className="infection-form-grid"><Field label="Title" wide><input required value={templateForm.title} onChange={(e) => setTemplateForm({ ...templateForm, title: e.target.value })} /></Field><Field label="Category"><select value={templateForm.category} onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}><option>WARD_IPC</option><option>HAND_HYGIENE</option><option>PPE</option><option>ISOLATION</option><option>CLEANING</option><option>WASTE</option><option>STERILIZATION</option></select></Field><Field label="Frequency"><select value={templateForm.frequency} onChange={(e) => setTemplateForm({ ...templateForm, frequency: e.target.value })}><option>DAILY</option><option>WEEKLY</option><option>MONTHLY</option><option>QUARTERLY</option></select></Field></div></InfectionModal> : null}
      {modal === "audit" ? <InfectionModal tone="info" title="Submit IPC Inspection Audit" subtitle="Record PPE, hand hygiene, ward or environmental inspection." onSubmit={(e) => { e.preventDefault(); void runAction("aud", api.post("/infection-control/audits", { ...auditRunForm, scorePercent: Number(auditRunForm.scorePercent || 0) }), "IPC audit saved."); }} onClose={() => setModal("")} saving={saving === "aud"} saveText="Submit Audit"><div className="infection-form-grid"><Field label="Template"><select value={auditRunForm.templateId} onChange={(e) => setAuditRunForm({ ...auditRunForm, templateId: e.target.value })}><option value="">Ad-hoc / No template</option>{auditTemplates.map((t) => <option key={t.id} value={t.id}>{t.title} (v{t.version})</option>)}</select></Field><Field label="Category"><select value={auditRunForm.auditType} onChange={(e) => setAuditRunForm({ ...auditRunForm, auditType: e.target.value })}><option>WARD_IPC</option><option>HAND_HYGIENE</option><option>PPE</option><option>ISOLATION</option><option>CLEANING</option><option>WASTE</option><option>STERILIZATION</option></select></Field><Field label="Ward / Dept"><input value={auditRunForm.wardId} onChange={(e) => setAuditRunForm({ ...auditRunForm, wardId: e.target.value })} /></Field><Field label="Score %"><input type="number" value={auditRunForm.scorePercent} onChange={(e) => setAuditRunForm({ ...auditRunForm, scorePercent: e.target.value })} /></Field><Field label="Findings" wide><textarea value={auditRunForm.findingsSummary} onChange={(e) => setAuditRunForm({ ...auditRunForm, findingsSummary: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "clean" ? <InfectionModal tone="teal" title="Request IPC Terminal / Isolation Disinfection" subtitle="Dispatches to Housekeeping / Beds cleaning workflow." onSubmit={(e) => { e.preventDefault(); void runAction("cln", api.post("/infection-control/cleaning", cleanForm), "Cleaning oversight request logged."); }} onClose={() => setModal("")} saving={saving === "cln"} saveText="Request Cleaning"><div className="infection-form-grid"><Field label="Ward"><input value={cleanForm.wardId} onChange={(e) => setCleanForm({ ...cleanForm, wardId: e.target.value })} /></Field><Field label="Room / Bay"><input value={cleanForm.roomLocation} onChange={(e) => setCleanForm({ ...cleanForm, roomLocation: e.target.value })} /></Field><Field label="Cleaning Type"><select value={cleanForm.cleaningType} onChange={(e) => setCleanForm({ ...cleanForm, cleaningType: e.target.value })}><option>ROUTINE</option><option>TERMINAL</option><option>ISOLATION_DISINFECTION</option><option>SPILL_RESPONSE</option></select></Field></div></InfectionModal> : null}
      {modal === "capa" ? <InfectionModal tone="warning" title="Create CAPA Action" subtitle="Closure requires independent verification." onSubmit={(e) => { e.preventDefault(); void runAction("cp", api.post("/infection-control/capa", capaForm), "CAPA action created."); }} onClose={() => setModal("")} saving={saving === "cp"} saveText="Create CAPA"><div className="infection-form-grid"><Field label="Finding" wide><input required value={capaForm.findingSummary} onChange={(e) => setCapaForm({ ...capaForm, findingSummary: e.target.value })} /></Field><Field label="Corrective Action" wide><textarea required value={capaForm.correctiveAction} onChange={(e) => setCapaForm({ ...capaForm, correctiveAction: e.target.value })} /></Field><Field label="Preventive Action" wide><textarea value={capaForm.preventiveAction} onChange={(e) => setCapaForm({ ...capaForm, preventiveAction: e.target.value })} /></Field><Field label="Root Cause" wide><textarea value={capaForm.rootCause} onChange={(e) => setCapaForm({ ...capaForm, rootCause: e.target.value })} /></Field><Field label="Priority"><select value={capaForm.priority} onChange={(e) => setCapaForm({ ...capaForm, priority: e.target.value })}><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option></select></Field><Field label="Due Date"><input type="date" value={capaForm.dueDate} onChange={(e) => setCapaForm({ ...capaForm, dueDate: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "policy" ? <InfectionModal tone="blue" title="Draft Versioned IPC Policy / Protocol" subtitle="Approve to activate and supersede prior version." onSubmit={(e) => { e.preventDefault(); void runAction("pol", api.post("/infection-control/policies", policyForm), "IPC policy drafted."); }} onClose={() => setModal("")} saving={saving === "pol"} saveText="Save Draft Policy"><div className="infection-form-grid"><Field label="Title" wide><input required value={policyForm.title} onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })} /></Field><Field label="Code"><input value={policyForm.policyCode} onChange={(e) => setPolicyForm({ ...policyForm, policyCode: e.target.value })} /></Field><Field label="Category"><select value={policyForm.category} onChange={(e) => setPolicyForm({ ...policyForm, category: e.target.value })}><option>IPC</option><option>ISOLATION</option><option>PPE</option><option>CLEANING</option><option>WASTE</option><option>OHS</option></select></Field><Field label="Linked Document"><select value={policyForm.documentId} onChange={(e) => setPolicyForm({ ...policyForm, documentId: e.target.value })}><option value="">Optional Document Management link...</option>{documents.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select></Field><div className="wide text-xs border rounded p-2"><strong className="block mb-1">Applicable Departments (Multi-Select):</strong><div className="flex flex-wrap gap-2">{["ICU", "THEATRE", "EMERGENCY", "MEDICAL_WARD", "MATERNITY", "LAB", "CSSD"].map((d) => <label key={d} className="inline-flex items-center gap-1"><input type="checkbox" checked={policyForm.applicableDepartments.includes(d)} onChange={() => setPolicyForm({ ...policyForm, applicableDepartments: toggleMultiId(policyForm.applicableDepartments, d) })} />{d}</label>)}</div></div><Field label="Description" wide><textarea required value={policyForm.description} onChange={(e) => setPolicyForm({ ...policyForm, description: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "waste" ? <InfectionModal tone="warning" title="Healthcare Waste Manifest" subtitle="Track segregated waste collection & contractor disposal." onSubmit={(e) => { e.preventDefault(); void runAction("wst", api.post("/infection-control/waste", { ...wasteForm, containerCount: Number(wasteForm.containerCount || 1), weightKg: wasteForm.weightKg ? Number(wasteForm.weightKg) : undefined }), "Waste manifest recorded."); }} onClose={() => setModal("")} saving={saving === "wst"} saveText="Save Manifest"><div className="infection-form-grid"><Field label="Category"><select value={wasteForm.wasteCategory} onChange={(e) => setWasteForm({ ...wasteForm, wasteCategory: e.target.value })}><option>GENERAL</option><option>INFECTIOUS</option><option>SHARPS</option><option>PHARMACEUTICAL</option><option>CHEMICAL</option><option>PATHOLOGICAL</option></select></Field><Field label="Department"><input value={wasteForm.departmentId} onChange={(e) => setWasteForm({ ...wasteForm, departmentId: e.target.value })} /></Field><Field label="Generation Point"><input value={wasteForm.generationLocation} onChange={(e) => setWasteForm({ ...wasteForm, generationLocation: e.target.value })} /></Field><Field label="Weight (kg)"><input type="number" value={wasteForm.weightKg} onChange={(e) => setWasteForm({ ...wasteForm, weightKg: e.target.value })} /></Field><Field label="Contractor"><input value={wasteForm.contractorName} onChange={(e) => setWasteForm({ ...wasteForm, contractorName: e.target.value })} /></Field><Field label="Disposal Method"><input value={wasteForm.disposalMethod} onChange={(e) => setWasteForm({ ...wasteForm, disposalMethod: e.target.value })} /></Field><Check label="Segregation compliant" checked={wasteForm.segregationCompliant} onChange={(v) => setWasteForm({ ...wasteForm, segregationCompliant: v })} /></div></InfectionModal> : null}
      {modal === "env" ? <InfectionModal tone="teal" title="Environmental Health Sample" subtitle="Water, air, ventilation & surface monitoring." onSubmit={(e) => { e.preventDefault(); void runAction("env", api.post("/infection-control/environmental", envForm), "Environmental sample recorded."); }} onClose={() => setModal("")} saving={saving === "env"} saveText="Save Sample"><div className="infection-form-grid"><Field label="Category"><select value={envForm.category} onChange={(e) => setEnvForm({ ...envForm, category: e.target.value })}><option>WATER_QUALITY</option><option>AIR_QUALITY</option><option>VENTILATION</option><option>TEMPERATURE</option><option>SURFACE_SAMPLING</option></select></Field><Field label="Location"><input required value={envForm.location} onChange={(e) => setEnvForm({ ...envForm, location: e.target.value })} /></Field><Field label="Method"><input value={envForm.monitoringMethod} onChange={(e) => setEnvForm({ ...envForm, monitoringMethod: e.target.value })} /></Field><Field label="Measured Value"><input value={envForm.measuredValue} onChange={(e) => setEnvForm({ ...envForm, measuredValue: e.target.value })} /></Field><Field label="Status"><select value={envForm.status} onChange={(e) => setEnvForm({ ...envForm, status: e.target.value })}><option>WITHIN_LIMITS</option><option>ACTION_REQUIRED</option><option>NONCOMPLIANT</option></select></Field><Field label="Findings" wide><textarea value={envForm.findings} onChange={(e) => setEnvForm({ ...envForm, findings: e.target.value })} /></Field></div></InfectionModal> : null}
      {modal === "occ" ? <InfectionModal tone="danger" title="Report Confidential Occupational Incident" subtitle="Confidential staff medical details are segregated by RBAC." onSubmit={(e) => { e.preventDefault(); void runAction("occ", api.post("/infection-control/occupational-incidents", occForm), "Occupational safety incident reported confidentially."); }} onClose={() => setModal("")} saving={saving === "occ"} saveText="Submit Report"><div className="infection-form-grid"><Field label="Category"><select value={occForm.category} onChange={(e) => setOccForm({ ...occForm, category: e.target.value })}><option>NEEDLESTICK_INJURY</option><option>SHARPS_INJURY</option><option>BLOOD_EXPOSURE</option><option>BODY_FLUID_SPLASH</option><option>RESPIRATORY_EXPOSURE</option><option>CHEMICAL_EXPOSURE</option><option>NEAR_MISS</option></select></Field><Field label="Department"><input value={occForm.departmentId} onChange={(e) => setOccForm({ ...occForm, departmentId: e.target.value })} /></Field><Field label="Non-Identifying Public Summary" wide><input required value={occForm.publicSummary} onChange={(e) => setOccForm({ ...occForm, publicSummary: e.target.value })} /></Field><Field label="Confidential Staff Member"><select value={occForm.affectedStaffId} onChange={(e) => setOccForm({ ...occForm, affectedStaffId: e.target.value, staffName: staff.find((s) => s.id === e.target.value)?.firstName || "" })}><option value="">Select staff...</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></Field>{staff.length ? <div className="wide text-xs border rounded p-2"><strong className="block mb-1">Witness Staff (Multi-Select):</strong><div className="flex flex-wrap gap-2 max-h-20 overflow-auto">{staff.map((s) => <label key={s.id} className="inline-flex items-center gap-1"><input type="checkbox" checked={occForm.witnessStaffIds.includes(s.id)} onChange={() => setOccForm({ ...occForm, witnessStaffIds: toggleMultiId(occForm.witnessStaffIds, s.id) })} />{s.firstName} {s.lastName}</label>)}</div></div> : null}<Check label="PEP initiated" checked={occForm.pepInitiated} onChange={(v) => setOccForm({ ...occForm, pepInitiated: v })} /></div></InfectionModal> : null}
      {modal === "occ-detail" ? <InfectionModal tone="danger" title="Confidential Occupational Health Follow-Up" subtitle="Restricted OHS clinical record & follow-up updates." onSubmit={(e) => { e.preventDefault(); void runAction("occ-upd", api.patch(`/infection-control/occupational-incidents/${occUpdateForm.incidentId}`, occUpdateForm), "Confidential OHS follow-up updated."); }} onClose={() => setModal("")} saving={saving === "occ-upd"} saveText="Update OHS Follow-Up"><div className="infection-form-grid">
        <Field label="Incident #"><input readOnly value={selectedConfidentialOcc?.incidentNumber || ""} /></Field>
        <Field label="Staff Ref"><input readOnly value={selectedConfidentialOcc?.affectedStaffId || "-"} /></Field>
        <Field label="Investigation Status"><select value={occUpdateForm.investigationStatus} onChange={(e) => setOccUpdateForm({ ...occUpdateForm, investigationStatus: e.target.value })}><option>REPORTED</option><option>UNDER_INVESTIGATION</option><option>REFERRED_OCC_HEALTH</option><option>FOLLOWUP</option><option>CLOSED</option></select></Field>
        <Field label="Occ-Health Outcome"><select value={occUpdateForm.occHealthStatus} onChange={(e) => setOccUpdateForm({ ...occUpdateForm, occHealthStatus: e.target.value })}><option>REFERRED</option><option>ATTENDED</option><option>CLEARED</option></select></Field>
        <Field label="Follow-Up Date"><input type="date" value={occUpdateForm.followUpDate} onChange={(e) => setOccUpdateForm({ ...occUpdateForm, followUpDate: e.target.value })} /></Field>
        <Field label="Confidential Clinical Notes" wide><textarea value={occUpdateForm.confidentialNotes} onChange={(e) => setOccUpdateForm({ ...occUpdateForm, confidentialNotes: e.target.value })} /></Field>
      </div></InfectionModal> : null}
      {modal === "train" ? <InfectionModal tone="info" title="Assign IPC Training Record" subtitle="Updates institutional TrainingRecord." onSubmit={(e) => { e.preventDefault(); void runAction("trn", api.post("/infection-control/training", trainForm), "IPC training record saved."); }} onClose={() => setModal("")} saving={saving === "trn"} saveText="Save Training"><div className="infection-form-grid"><Field label="Staff" wide><select required value={trainForm.staffId} onChange={(e) => setTrainForm({ ...trainForm, staffId: e.target.value })}><option value="">Select staff...</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></Field><Field label="Program"><select value={trainForm.trainingType} onChange={(e) => setTrainForm({ ...trainForm, trainingType: e.target.value })}><option>IPC_HAND_HYGIENE</option><option>IPC_PPE_DONNING</option><option>IPC_ISOLATION_PRECAUTIONS</option><option>IPC_WASTE_SEGREGATION</option><option>IPC_EXPOSURE_RESPONSE</option></select></Field><Field label="Status"><select value={trainForm.status} onChange={(e) => setTrainForm({ ...trainForm, status: e.target.value })}><option>COMPLETED</option><option>PENDING</option></select></Field></div></InfectionModal> : null}
      {modal === "clearance" ? <InfectionModal tone="info" title="Record Occupational Safety Clearance" subtitle="Tracks Hepatitis B, TB screening & N95 fit-test clearances via StaffCredential." onSubmit={(e) => { e.preventDefault(); void runAction("clr", api.post("/infection-control/clearances", clearanceForm), "Occupational safety clearance recorded."); }} onClose={() => setModal("")} saving={saving === "clr"} saveText="Save Clearance"><div className="infection-form-grid"><Field label="Staff" wide><select required value={clearanceForm.staffId} onChange={(e) => setClearanceForm({ ...clearanceForm, staffId: e.target.value })}><option value="">Select staff...</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></Field><Field label="Clearance Type"><select value={clearanceForm.clearanceType} onChange={(e) => setClearanceForm({ ...clearanceForm, clearanceType: e.target.value })}><option>HEPATITIS_B</option><option>TB_SCREENING</option><option>N95_FIT_TEST</option><option>INFLUENZA</option></select></Field><Field label="Status"><select value={clearanceForm.verificationStatus} onChange={(e) => setClearanceForm({ ...clearanceForm, verificationStatus: e.target.value })}><option>VERIFIED</option><option>PENDING_VERIFICATION</option><option>EXPIRED</option></select></Field><Field label="Confidential Notes" wide><textarea value={clearanceForm.notes} onChange={(e) => setClearanceForm({ ...clearanceForm, notes: e.target.value })} /></Field></div></InfectionModal> : null}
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
const INFECTION_MODAL_STAGES = [
  { key: "hai", title: "HAI Flag", subtitle: "Surveillance case" },
  { key: "isolation", title: "Isolation", subtitle: "Precautions & bed" },
  { key: "antibiogram", title: "Antibiogram", subtitle: "Susceptibility data" },
  { key: "outbreak", title: "Outbreak", subtitle: "Cluster investigation" },
  { key: "contactTracing", title: "Contact Tracing", subtitle: "Ward line list" },
  { key: "hand", title: "Hand Hygiene", subtitle: "WHO 5 moments" },
  { key: "cycle", title: "CSSD Cycle", subtitle: "Autoclave validation" },
  { key: "cssd", title: "CSSD Trays", subtitle: "Processing & issue" },
  { key: "recall", title: "CSSD Recall", subtitle: "Quarantine trays" },
  { key: "capa", title: "CAPA Action", subtitle: "Corrective action" },
  { key: "waste", title: "Waste Manifest", subtitle: "Segregation & disposal" },
  { key: "env", title: "Env Sample", subtitle: "Water, air & surfaces" },
  { key: "policy", title: "IPC Policy", subtitle: "Versioned protocol" },
  { key: "occ", title: "OHS Incident", subtitle: "Exposure reporting" },
] as const;

function InfectionModal({ tone = "success", title, subtitle, onClose, onSubmit, saving, saveText, children }: { tone?: "success" | "info" | "blue" | "purple" | "warning" | "teal" | "danger"; title: string; subtitle: string; onClose: () => void; onSubmit: (event: FormEvent) => void; saving: boolean; saveText: string; children: ReactNode }) {
  const stageKey =
    /classify/i.test(title) || /history/i.test(title) ? "hai"
    : /isolation/i.test(title) ? "isolation"
    : /antibiogram/i.test(title) ? "antibiogram"
    : /recall/i.test(title) ? "recall"
    : /tray processing/i.test(title) ? "cssd"
    : /sterilisation/i.test(title) ? "cycle"
    : /hand hygiene/i.test(title) ? "hand"
    : /contact tracing/i.test(title) ? "contactTracing"
    : /outbreak|cluster|signal rule|exposed contact|line list/i.test(title) ? "outbreak"
    : /capa/i.test(title) ? "capa"
    : /waste/i.test(title) ? "waste"
    : /environmental/i.test(title) ? "env"
    : /policy/i.test(title) ? "policy"
    : /occupational|exposure|training|clearance/i.test(title) ? "occ"
    : "hai";
  const chipTone = tone === "danger" ? "bad" : tone === "warning" ? "warn" : tone === "success" ? "ok" : "mid";
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Infection Control & CSSD"
      moduleSubtitle="IPC, sterilisation, environmental health & OHS"
      stages={INFECTION_MODAL_STAGES}
      activeStage={stageKey}
      onStageChange={(next) => {
        window.dispatchEvent(new CustomEvent("hmis:workspace-action-select", { detail: { moduleId: 53, actionId: next } }));
      }}
      banner={{ label: "IPC & CSSD", title, line: subtitle, chip: tone.toUpperCase(), chipTone }}
      heading={title}
      description={subtitle}
      onSubmit={onSubmit}
      submitLabel={saving ? "Saving..." : saveText}
      saving={saving}
      hidePrevNext
      maxWidthClass="max-w-4xl"
    >
      <div className={`infection-modal-stage tone-${tone}`}>{children}</div>
    </StagedFormModal>
  );
}
