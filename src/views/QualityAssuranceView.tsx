import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileArchive,
  FileCheck2,
  FileSearch,
  FileText,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";

const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  for (const candidate of [data?.items, data?.rows, data?.results, data?.responses, data?.data]) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested: any[] = unwrapRows(candidate);
      if (nested.length) return nested;
    }
  }
  return [];
};
const unwrapObject = (value: any) => value?.data?.data || value?.data || value || {};
const todayValue = () => new Date().toISOString().slice(0, 10);
const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const dateTimeValue = () => new Date().toISOString().slice(0, 16);
const formatDate = (value: any) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};
const formatDateTime = (value: any) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};
const patientName = (row: any) => [row?.firstName, row?.lastName].filter(Boolean).join(" ") || row?.patientCode || row?.mrn || "Unnamed patient";
const toneFromNotice = (notice: string) => (/failed|required|overdue|alert|high|blocked|denied|error|cannot/i.test(notice) ? "warning" : "success");

export default function QualityAssuranceView() {
  const [activeTab, setActiveTab] = useState<"incidents" | "rca" | "risks" | "capa_audits" | "governance" | "safety_mm" | "indicators">("incidents");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"incidents" | "rca" | "risks" | "capa_audits" | "governance" | "safety_mm" | "indicators">({
    moduleId: 33,
    validTabs: ["incidents", "rca", "risks", "capa_audits", "governance", "safety_mm", "indicators"],
    onTab: (next) => {
      setModal("");
      setActiveTab(next);
    },
    onOverview: () => {
      setModal("");
      setActiveTab("incidents");
    },
    onAction: (actionId, modalKey) => {
      const action = modalKey || actionId;
      if (action === "incident" || action === "risk" || action === "audit") {
        setModal(action);
        return;
      }
      if (action === "export") {
        void exportManagementReport();
      }
    },
  });
  const [dashboard, setDashboard] = useState<any>({});
  const [enterpriseDash, setEnterpriseDash] = useState<any>({});
  const [taxonomy, setTaxonomy] = useState<any>({});
  const [incidents, setIncidents] = useState<any[]>([]);
  const [chronology, setChronology] = useState<any>(null);
  const [rcas, setRcas] = useState<any[]>([]);
  const [rcaVersions, setRcaVersions] = useState<any[]>([]);
  const [actions, setActions] = useState<any[]>([]);
  const [auditTemplates, setAuditTemplates] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [reAudits, setReAudits] = useState<any>({ dueOrOverdueReaudits: [], longitudinalComparisons: [] });
  const [standards, setStandards] = useState<any[]>([]);
  const [safetyIndicators, setSafetyIndicators] = useState<any[]>([]);
  const [indicators, setIndicators] = useState<any[]>([]);
  const [risks, setRisks] = useState<any[]>([]);
  const [riskHeatmap, setRiskHeatmap] = useState<any>({ totalActiveRisks: 0, matrix: {} });
  const [meetings, setMeetings] = useState<any[]>([]);
  const [qips, setQips] = useState<any[]>([]);
  const [feedbackData, setFeedbackData] = useState<any>({ responses: [], escalations: [], links: [] });
  const [medicationSafety, setMedicationSafety] = useState<any>({});
  const [mortalityReviews, setMortalityReviews] = useState<any[]>([]);
  const [qaNotifications, setQaNotifications] = useState<any[]>([]);
  const [crossModuleSignals, setCrossModuleSignals] = useState<any>({});
  const [documents, setDocuments] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const toggleMultiId = (items: string[], id: string) => (items.includes(id) ? items.filter((entry) => entry !== id) : [...items, id]);

  const [selectedIncidentId, setSelectedIncidentId] = useState("");
  const [selectedStandardId, setSelectedStandardId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [expandedTable, setExpandedTable] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [selectedRecordTitle, setSelectedRecordTitle] = useState("");

  const [incidentForm, setIncidentForm] = useState({
    incidentDate: dateTimeValue(),
    departmentId: "OPD",
    wardId: "",
    location: "",
    categoryCode: "MEDICATION_SAFETY",
    subtype: "Administration Error",
    incidentType: "MEDICATION_ERROR",
    severity: "2",
    actualHarm: "LOW",
    potentialHarm: "MODERATE",
    likelihoodScore: "2",
    patientId: "",
    reporterMode: "IDENTIFIED",
    isConfidential: false,
    confidentialNotes: "",
    evidenceDocIds: [] as string[],
    involvedStaffIds: [] as string[],
    witnessRefsText: "",
    description: "",
    immediateActions: "",
  });
  const [amendForm, setAmendForm] = useState({ incidentId: "", departmentId: "", location: "", description: "", immediateActions: "", reason: "" });
  const [dupForm, setDupForm] = useState({ incidentId: "", targetIncidentId: "", markAsDuplicate: true, reason: "" });
  const [pdsaForm, setPdsaForm] = useState({ projectId: "", plan: "", doAction: "", studyFindings: "", actDecision: "ADOPT", outcomeMeasure: "", processMeasure: "", balancingMeasure: "" });
  const [mmForm, setMmForm] = useState({ patientId: "", departmentId: "", outcomeCategory: "CLINICAL_REVIEW", deathDate: todayValue(), caseSummary: "", recommendations: "", actionItems: "" });
  const [classifyForm, setClassifyForm] = useState({
    incidentId: "",
    categoryCode: "MEDICATION_SAFETY",
    severity: "3",
    actualHarm: "MODERATE",
    potentialHarm: "SEVERE",
    likelihoodScore: "3",
    investigationRequired: true,
    seriousIncident: false,
    reason: "",
  });
  const [escalateForm, setEscalateForm] = useState({
    incidentId: "",
    escalationLevel: "EXECUTIVE_GOVERNANCE",
    reason: "",
    escalationDeadline: addDays(1),
  });
  const [rcaForm, setRcaForm] = useState({
    incidentId: "",
    teamMembers: "Quality Officer, Department Head, Clinical Lead",
    methodType: "FIVE_WHYS",
    methodology: "Fishbone + 5 Whys",
    problemStatement: "",
    contributingFactors: '{"humanFactors":"","communicationFactors":"","processFactors":"","equipmentFactors":"","environmentalFactors":""}',
    rootCauses: "",
    recommendations: "",
    lessonsLearned: "",
  });
  const [rcaReviewForm, setRcaReviewForm] = useState({
    rcaId: "",
    decision: "SUBMIT_REVIEW",
    reviewComments: "",
    reopenReason: "",
  });
  const [actionForm, setActionForm] = useState({
    sourceType: "INCIDENT",
    sourceId: "",
    actionDescription: "",
    responsiblePersonId: "",
    departmentId: "GENERAL",
    priority: "HIGH",
    dueDate: addDays(14),
    verificationCriteria: "",
  });
  const [verifyForm, setVerifyForm] = useState({
    actionId: "",
    isEffective: true,
    evidenceNotes: "Re-audit confirmed sustained compliance.",
    residualRiskRating: "LOW",
  });
  const [templateForm, setTemplateForm] = useState({
    title: "",
    domain: "PATIENT_SAFETY",
    frequency: "QUARTERLY",
    objectives: "",
    criteria: "",
  });
  const [auditForm, setAuditForm] = useState({
    templateId: "",
    previousAuditId: "",
    auditTitle: "",
    auditTopic: "Medication Safety",
    departmentId: "GENERAL",
    standardOrCriteria: "",
    sampleSize: "30",
    nonconformitiesCount: "0",
    auditPeriodStart: todayValue(),
    auditPeriodEnd: todayValue(),
    overallCompliancePercent: "85",
    recommendations: "",
    reAuditDate: addDays(90),
  });
  const [standardForm, setStandardForm] = useState({
    id: "",
    standardCode: "",
    standardDescription: "",
    domain: "Patient Safety",
    complianceStatus: "PARTIAL",
    evidence: "",
    evidenceDocumentUrl: "",
    gapDescription: "",
    targetComplianceDate: addDays(90),
  });
  const [riskForm, setRiskForm] = useState({
    title: "",
    category: "CLINICAL_SAFETY",
    departmentId: "GENERAL",
    likelihood: "3",
    consequence: "4",
    sourceIncidentIds: [] as string[],
    existingControls: "",
    proposedControls: "",
    mitigationPlan: "",
    ownerId: "Quality Officer",
    nextReviewDate: addDays(60),
  });
  const [riskReviewForm, setRiskReviewForm] = useState({
    riskId: "",
    decision: "MITIGATED",
    residualLikelihood: "2",
    residualConsequence: "3",
    controlEffectiveness: "PARTIALLY_EFFECTIVE",
    notes: "",
    closureReason: "",
  });
  const [meetingForm, setMeetingForm] = useState({
    committeeName: "Hospital Quality & Patient Safety Committee",
    meetingType: "QUALITY_COMMITTEE",
    meetingDate: todayValue(),
    participants: "Medical Director, Lead Pharmacist, Nursing Lead, Quality Officer",
    agendaItems: "1. Serious Events Review\n2. Overdue CAPA Escalation\n3. Clinical Risk Updates",
    linkedIncidents: [] as string[],
    linkedRisks: [] as string[],
    linkedAudits: [] as string[],
    evidenceDocIds: [] as string[],
    deliberations: "",
    decisions: "",
  });
  const [qipForm, setQipForm] = useState({
    title: "",
    objective: "",
    problemStatement: "",
    departmentId: "GENERAL",
    methodology: "PDSA",
    baselineValue: "0",
    targetValue: "95",
    unit: "%",
    targetDate: addDays(90),
  });
  const [indicatorForm, setIndicatorForm] = useState({
    name: "",
    category: "PATIENT_SAFETY",
    definition: "",
    numeratorSpec: "",
    denominatorSpec: "",
    dataSource: "HMIS Clinical Audit",
    targetValue: "95",
    benchmarkDirection: "HIGHER_BETTER",
  });
  const [measureForm, setMeasureForm] = useState({
    indicatorId: "",
    periodLabel: new Date().toISOString().slice(0, 7),
    numeratorValue: "",
    denominatorValue: "",
    notes: "",
  });
  const [feedbackLinkForm, setFeedbackLinkForm] = useState({
    feedbackId: "",
    recordKind: "COMPLAINT",
    incidentId: "",
    notes: "",
  });
  const [externalReportForm, setExternalReportForm] = useState({
    incidentId: "",
    authorityName: "Ministry of Health / Patient Safety Authority",
    externalReportRef: "",
    narrative: "",
  });
  const [rcaEditForm, setRcaEditForm] = useState({
    rcaId: "",
    methodType: "FIVE_WHYS",
    problemStatement: "",
    contributingFactors: "{}",
    rootCauses: "",
    recommendations: "",
    lessonsLearned: "",
    changeReason: "",
  });
  const [qipMeasureForm, setQipMeasureForm] = useState({
    projectId: "",
    periodLabel: new Date().toISOString().slice(0, 7),
    value: "",
    notes: "",
  });
  const [taxCategoryInput, setTaxCategoryInput] = useState("");

  const setToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? "" : current)), 6500);
  };

  const safeGet = async (url: string, label: string) => {
    try {
      return await api.get(url);
    } catch (error: any) {
      return { data: [], __label: label, __error: error?.response?.data?.message || error?.message || "Request failed", __status: error?.response?.status };
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [
        dashRes,
        entDashRes,
        taxRes,
        incidentRes,
        rcaRes,
        actionRes,
        tmplRes,
        auditRes,
        reAuditRes,
        standardRes,
        safetyIndRes,
        indRes,
        patientRes,
        riskRes,
        heatmapRes,
        meetingRes,
        qipRes,
        fbRes,
        medSafetyRes,
        mmRes,
        notifRes,
        crossRes,
        docRes,
        staffRes,
      ] = await Promise.all([
        safeGet("/quality-assurance/dashboard", "dashboard"),
        safeGet("/quality-assurance/enterprise-dashboard", "enterprise dashboard"),
        safeGet("/quality-assurance/taxonomy", "taxonomy"),
        safeGet("/quality-assurance/incidents", "incidents"),
        safeGet("/quality-assurance/rca", "RCA workflows"),
        safeGet("/quality-assurance/actions", "CAPA actions"),
        safeGet("/quality-assurance/audit-templates", "audit templates"),
        safeGet("/quality-assurance/clinical-audits", "clinical audits"),
        safeGet("/quality-assurance/clinical-audits/re-audits", "re-audits"),
        safeGet("/quality-assurance/standards", "KQMH standards"),
        safeGet("/quality-assurance/safety-indicators", "safety indicators"),
        safeGet("/quality-assurance/indicators", "quality indicators"),
        safeGet("/patients", "patients"),
        safeGet("/quality-assurance/risks", "risk register"),
        safeGet("/quality-assurance/risks-heatmap", "risk heatmap"),
        safeGet("/quality-assurance/meetings", "governance meetings"),
        safeGet("/quality-assurance/qip", "QIP projects"),
        safeGet("/quality-assurance/feedback-links", "feedback links"),
        safeGet("/quality-assurance/medication-safety", "medication safety"),
        safeGet("/quality-assurance/mortality-reviews", "mortality reviews"),
        safeGet("/quality-assurance/notifications", "notifications"),
        safeGet("/quality-assurance/cross-module-signals", "cross-module signals"),
        safeGet("/documents", "documents"),
        safeGet("/staff", "staff"),
      ]);
      const incidentRows = unwrapRows(incidentRes.data);
      const standardRows = unwrapRows(standardRes.data);
      setDashboard(unwrapObject(dashRes.data));
      setEnterpriseDash(unwrapObject(entDashRes.data));
      setTaxonomy(unwrapObject(taxRes.data));
      setIncidents(incidentRows);
      setRcas(unwrapRows(rcaRes.data));
      setActions(unwrapRows(actionRes.data));
      setAuditTemplates(unwrapRows(tmplRes.data));
      setAudits(unwrapRows(auditRes.data));
      setReAudits(unwrapObject(reAuditRes.data));
      setStandards(standardRows);
      setSafetyIndicators(unwrapRows(safetyIndRes.data));
      setIndicators(unwrapRows(indRes.data));
      setPatients(unwrapRows(patientRes.data));
      setRisks(unwrapRows(riskRes.data));
      setRiskHeatmap(unwrapObject(heatmapRes.data));
      setMeetings(unwrapRows(meetingRes.data));
      setQips(unwrapRows(qipRes.data));
      setFeedbackData(unwrapObject(fbRes.data));
      setMedicationSafety(unwrapObject(medSafetyRes.data));
      setMortalityReviews(unwrapRows(mmRes.data));
      setQaNotifications(unwrapRows(notifRes.data));
      setCrossModuleSignals(unwrapObject(crossRes.data));
      setDocuments(unwrapRows(docRes.data));
      setStaff(unwrapRows(staffRes.data));
      setSelectedIncidentId((current) => current || incidentRows[0]?.id || "");
      setSelectedStandardId((current) => current || standardRows[0]?.id || "");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Quality assurance data could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);
  useLiveRefresh(load, { intervalMs: 60000 });

  const selectedIncident = incidents.find((row) => row.id === selectedIncidentId) || null;
  const selectedStandard = standards.find((row) => row.id === selectedStandardId) || standards[0] || null;
  const patientLabel = (patientId: string) => {
    const patient = patients.find((row) => row.id === patientId);
    return patient ? `${patientName(patient)} | ${patient.patientCode || patient.mrn || "No MRN"}` : patientId || "Non-patient / Staff";
  };

  const loadChronology = async (incidentId: string) => {
    if (!incidentId) return;
    setSaving("chronology");
    try {
      const res = await api.get(`/quality-assurance/incidents/${incidentId}/chronology`);
      setChronology(unwrapObject(res.data));
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Could not load cross-module chronology.");
    } finally {
      setSaving("");
    }
  };

  const loadRcaHistory = async (rcaId: string) => {
    try {
      const res = await api.get(`/quality-assurance/rca/${rcaId}/versions`);
      setRcaVersions(unwrapRows(res.data));
      setSelectedRecordTitle("Investigation Immutable Version History");
      setSelectedRecord({ versions: unwrapRows(res.data) });
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Could not load RCA version history.");
    }
  };

  const loadRiskHistory = async (riskId: string) => {
    try {
      const res = await api.get(`/quality-assurance/risks/${riskId}/history`);
      setSelectedRecordTitle("Clinical Risk Assessment & Review History");
      setSelectedRecord(unwrapObject(res.data));
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Could not load risk history.");
    }
  };

  const departmentOptions = useMemo(() => Array.from(new Set(incidents.map((r) => r.departmentId).filter(Boolean))), [incidents]);
  const categoryOptions = useMemo(() => Array.from(new Set(incidents.map((r) => r.categoryCode || r.incidentType).filter(Boolean))), [incidents]);

  const filteredIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((row) => {
      if (filter === "HIGH" && !String(row.severity || "").match(/[3-5]/)) return false;
      if (filter === "OPEN" && row.status === "CLOSED") return false;
      if (filter === "SERIOUS" && !row.seriousIncident) return false;
      if (filter === "RCA" && !String(row.status || "").includes("RCA")) return false;
      if (deptFilter !== "ALL" && row.departmentId !== deptFilter) return false;
      if (categoryFilter !== "ALL" && (row.categoryCode || row.incidentType) !== categoryFilter) return false;
      if (fromDate && row.reportedAt && new Date(row.reportedAt) < new Date(fromDate)) return false;
      if (toDate && row.reportedAt && new Date(row.reportedAt) > new Date(`${toDate}T23:59:59`)) return false;
      if (!q) return true;
      return `${row.incidentNumber} ${row.departmentId} ${row.categoryCode || ""} ${row.incidentType} ${row.severity} ${row.description} ${patientLabel(row.patientId)}`.toLowerCase().includes(q);
    });
  }, [incidents, search, filter, deptFilter, categoryFilter, fromDate, toDate, patients]);

  const totals = dashboard?.totals || {};
  const entInc = enterpriseDash?.incidents || {};
  const entRisks = enterpriseDash?.risks || {};
  const entCapa = enterpriseDash?.capa || {};

  const statCards = [
    { label: "Open Incidents", value: entInc.open ?? totals.openIncidents ?? 0, color: "#dc2626", icon: Siren, action: () => { setActiveTab("incidents"); setFilter("OPEN"); } },
    { label: "Serious Escalations", value: entInc.seriousIncidents ?? 0, color: "#991b1b", icon: ShieldAlert, action: () => { setActiveTab("incidents"); setFilter("SERIOUS"); } },
    { label: "High/Critical Risks", value: entRisks.highOrCritical ?? 0, color: "#d97706", icon: AlertTriangle, action: () => setActiveTab("risks") },
    { label: "Open / Overdue CAPA", value: `${entCapa.open ?? totals.openCapa ?? 0} (${entCapa.overdue ?? 0} overdue)`, color: "#2563eb", icon: Target, action: () => setActiveTab("capa_audits") },
    { label: "KQMH Score", value: `${totals.kqmhScore || 0}%`, color: "#16a34a", icon: ShieldCheck, action: () => setActiveTab("indicators") },
    { label: "Missing Indicator Data", value: enterpriseDash?.indicatorsSummary?.missingOrNoData ?? 0, color: "#7c3aed", icon: BarChart3, action: () => setActiveTab("indicators") },
  ];

  const runAction = async (key: string, promise: Promise<any>, successMsg: string, closeModal = true) => {
    setSaving(key);
    try {
      const res = await promise;
      if (closeModal) setModal("");
      setToast(successMsg);
      await load();
      return res;
    } catch (error: any) {
      setToast(error?.response?.data?.message || error?.message || "Action blocked or failed.");
      return null;
    } finally {
      setSaving("");
    }
  };

  const saveIncident = (e: FormEvent) => {
    e.preventDefault();
    const witnessRefs = incidentForm.witnessRefsText.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
    void runAction("incident", api.post("/quality-assurance/incidents", { ...incidentForm, witnessRefs }).then((res) => { if (res?.data?.id) setSelectedIncidentId(res.data.id); return res; }), "Patient safety incident submitted and routed.");
  };
  const saveClassification = (e: FormEvent) => {
    e.preventDefault();
    void runAction("classify", api.patch(`/quality-assurance/incidents/${classifyForm.incidentId}/classify`, classifyForm), "Incident classification & triage saved.");
  };
  const saveEscalation = (e: FormEvent) => {
    e.preventDefault();
    void runAction("escalate", api.post(`/quality-assurance/incidents/${escalateForm.incidentId}/escalate`, escalateForm), "Serious incident escalated to governance authorities.");
  };
  const acknowledgeEscalation = (id: string) => {
    void runAction(`ack-${id}`, api.post(`/quality-assurance/incidents/${id}/acknowledge-escalation`, { notes: "Escalation acknowledged in Quality Governance workspace" }), "Serious incident escalation acknowledged.", false);
  };
  const saveRca = (e: FormEvent) => {
    e.preventDefault();
    try {
      const contributingFactors = JSON.parse(rcaForm.contributingFactors || "{}");
      void runAction("rca", api.post("/quality-assurance/rca", { ...rcaForm, contributingFactors, teamMembers: rcaForm.teamMembers.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean) }), "Investigation / RCA workflow opened.");
    } catch {
      setToast("Contributing factors must be valid JSON.");
    }
  };
  const saveRcaReview = (e: FormEvent) => {
    e.preventDefault();
    void runAction("rcaReview", api.post(`/quality-assurance/rca/${rcaReviewForm.rcaId}/review`, rcaReviewForm), `Investigation transition (${rcaReviewForm.decision}) recorded.`);
  };
  const saveAction = (e: FormEvent) => {
    e.preventDefault();
    void runAction("action", api.post("/quality-assurance/actions", actionForm), "CAPA action assigned with verification criteria.");
  };
  const saveVerifyCapa = (e: FormEvent) => {
    e.preventDefault();
    void runAction("verifyCapa", api.post(`/quality-assurance/actions/${verifyForm.actionId}/verify`, verifyForm), "CAPA verification outcome recorded.");
  };
  const saveTemplate = (e: FormEvent) => {
    e.preventDefault();
    void runAction("template", api.post("/quality-assurance/audit-templates", { ...templateForm, sections: [{ title: "Core Standards", questions: [{ code: "Q1", prompt: templateForm.criteria || "Compliance check", required: true }] }] }), "Versioned audit template created.");
  };
  const saveAudit = (e: FormEvent) => {
    e.preventDefault();
    void runAction("audit", api.post("/quality-assurance/clinical-audits", { ...auditForm, findings: { compliancePercent: Number(auditForm.overallCompliancePercent) } }), "Clinical quality audit executed.");
  };
  const saveStandard = (e: FormEvent) => {
    e.preventDefault();
    void runAction("standard", api.post("/quality-assurance/standards", standardForm), "KQMH standard assessment saved.");
  };
  const saveRisk = (e: FormEvent) => {
    e.preventDefault();
    void runAction("risk", api.post("/quality-assurance/risks", riskForm), "Clinical risk registered with matrix scoring.");
  };
  const saveRiskReview = (e: FormEvent) => {
    e.preventDefault();
    void runAction("riskReview", api.patch(`/quality-assurance/risks/${riskReviewForm.riskId}`, riskReviewForm), "Risk review & residual assessment saved.");
  };
  const saveMeeting = (e: FormEvent) => {
    e.preventDefault();
    void runAction("meeting", api.post("/quality-assurance/meetings", { ...meetingForm, participants: meetingForm.participants.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean), agendaItems: meetingForm.agendaItems.split("\n").map((s) => s.trim()).filter(Boolean), decisions: meetingForm.decisions.split("\n").map((s) => s.trim()).filter(Boolean) }), "Governance committee meeting recorded.");
  };
  const saveQip = (e: FormEvent) => {
    e.preventDefault();
    void runAction("qip", api.post("/quality-assurance/qip", qipForm), "Quality improvement (QIP) project created.");
  };
  const saveIndicator = (e: FormEvent) => {
    e.preventDefault();
    void runAction("indicator", api.post("/quality-assurance/indicators", indicatorForm), "Configurable quality indicator registered.");
  };
  const saveMeasurement = (e: FormEvent) => {
    e.preventDefault();
    void runAction("measure", api.post(`/quality-assurance/indicators/${measureForm.indicatorId}/measure`, measureForm), "Indicator measurement recorded.");
  };
  const saveFeedbackLink = (e: FormEvent) => {
    e.preventDefault();
    void runAction("fbLink", api.post("/quality-assurance/feedback-links", feedbackLinkForm), "Patient feedback/complaint linked to Quality Governance.");
  };
  const saveExternalReport = (e: FormEvent) => {
    e.preventDefault();
    void runAction("extReport", api.post(`/quality-assurance/incidents/${externalReportForm.incidentId}/external-report`, externalReportForm), "External statutory report reference logged.");
  };
  const saveRcaEdit = (e: FormEvent) => {
    e.preventDefault();
    try {
      const contributingFactors = JSON.parse(rcaEditForm.contributingFactors || "{}");
      void runAction("rcaEdit", api.patch(`/quality-assurance/rca/${rcaEditForm.rcaId}`, { ...rcaEditForm, contributingFactors }), "RCA investigation updated & new immutable snapshot saved.");
    } catch {
      setToast("Contributing factors must be valid JSON.");
    }
  };
  const saveQipMeasurement = (e: FormEvent) => {
    e.preventDefault();
    void runAction("qipMeasure", api.post(`/quality-assurance/qip/${qipMeasureForm.projectId}/measurements`, qipMeasureForm), "QIP periodic measurement logged.");
  };
  const exportManagementReport = async () => {
    setSaving("mgmtExport");
    try {
      const res = await api.get("/quality-assurance/reports/export");
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `qa-management-report-${todayValue()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setToast("Quality management analytics report exported.");
    } catch (error: any) {
      setToast(error?.response?.data?.message || "Failed to export quality report.");
    } finally {
      setSaving("");
    }
  };

  const handleStageSwitch = (stage: string) => {
    setSelectedRecord(null);
    if ((stage === "classify" || stage === "escalate") && !selectedIncident) {
      setToast("Select a safety incident first before classifying or escalating.");
      return;
    }
    if (stage === "verifyCapa" && !actions.length) {
      setToast("Create a CAPA action first before verifying effectiveness.");
      return;
    }
    if (stage === "classify" && selectedIncident) {
      setClassifyForm((current: any) => ({ ...current, incidentId: selectedIncident.id }));
    }
    if (stage === "escalate" && selectedIncident) {
      setEscalateForm((current: any) => ({ ...current, incidentId: selectedIncident.id }));
    }
    if (stage === "verifyCapa" && actions[0]?.id) {
      setVerifyForm((current: any) => ({ ...current, actionId: current.actionId || actions[0].id }));
    }
    setModal(stage);
  };

  return (
    <div className="nursing-view qa-view">
      <div className="pv-header qa-hero">
        <div>
          <h1 className="pv-title">Quality Assurance, Patient Safety &amp; Clinical Risk</h1>
          <p className="pv-subtitle">Patient safety incidents, RCA investigations, risk register, verified CAPA, configurable audits, governance, QIP &amp; indicators.</p>
        </div>
        <div className="pv-header-actions">
          <button type="button" className="nursing-action-btn is-muted" onClick={load}><RefreshCw size={15} /> Refresh</button>
          <button type="button" className="nursing-action-btn is-muted qa-export-report-btn" disabled={saving === "mgmtExport"} onClick={() => void exportManagementReport()}><FileArchive size={15} /> Export Report</button>
          {!inWorkspace ? (
            <>
              <button type="button" className="nursing-action-btn is-danger" onClick={() => setModal("incident")}><Siren size={15} /> Report Incident</button>
              <button type="button" className="nursing-action-btn is-warning" onClick={() => setModal("risk")}><AlertTriangle size={15} /> Log Risk</button>
              <button type="button" className="nursing-action-btn is-primary" onClick={() => setModal("audit")}><ClipboardCheck size={15} /> Execute Audit</button>
              <button type="button" className="nursing-action-btn is-info" onClick={() => setModal("meeting")}><FileText size={15} /> Governance Meeting</button>
            </>
          ) : null}
        </div>
      </div>

      {notice ? (
        <div className={`module-notice-toast is-${toneFromNotice(notice)}`} role="status" aria-live="polite">
          <div><strong>Quality &amp; Safety</strong><span>{notice}</span></div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")}>x</button>
        </div>
      ) : null}

      {!inWorkspace ? (
        <div className="flex flex-wrap gap-2 my-3">
          <button type="button" className={`nursing-secondary-btn ${activeTab === "incidents" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("incidents")}>Incidents &amp; Triage</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "rca" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("rca")}>Investigations &amp; RCA</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "risks" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("risks")}>Clinical Risk Register</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "capa_audits" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("capa_audits")}>CAPA &amp; Clinical Audits</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "governance" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("governance")}>Governance, QIP &amp; Feedback</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "safety_mm" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("safety_mm")}>Medication Safety &amp; M&amp;M</button>
          <button type="button" className={`nursing-secondary-btn ${activeTab === "indicators" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveTab("indicators")}>Indicators, KQMH &amp; Taxonomy</button>
        </div>
      ) : null}

      {qaNotifications.length > 0 || crossModuleSignals ? (
        <div className="qa-signal-strip flex flex-wrap justify-between items-center gap-2 px-3 py-2 mb-3 rounded border bg-slate-50 text-xs">
          <div className="flex flex-wrap gap-3">
            <span><strong>Unread QA Alerts:</strong> {qaNotifications.filter((n) => n.status === "UNREAD").length}</span>
            <span><strong>IPC HAI:</strong> {crossModuleSignals?.ipcHaiCases ?? 0}</span>
            <span><strong>OHS Incidents:</strong> {crossModuleSignals?.occupationalSafetyIncidentsAggregate ?? 0}</span>
            <span><strong>Lab QC Alerts:</strong> {crossModuleSignals?.labQcFailures ?? 0}</span>
            <span><strong>Theatre Swab Flags:</strong> {crossModuleSignals?.theatreSwabDiscrepancies ?? 0}</span>
            <span><strong>Asset Calibrations:</strong> {crossModuleSignals?.equipmentCalibrationAlerts ?? 0}</span>
          </div>
          <button type="button" className="underline text-blue-700 font-medium" onClick={() => void runAction("sweep-overdue", api.post("/quality-assurance/escalations/check-overdue", {}), "Overdue QA escalations, CAPAs, risks & re-audits swept.", false)}>Sweep Overdue Escalations</button>
        </div>
      ) : null}

      {activeTab === "incidents" ? (
        <div className="qa-top-controls">
          <label className="qa-control-field qa-control-search">
            <span>Find an incident</span>
            <div className="pv-search-wrap">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input className="pv-search" placeholder="Search incident, category, department, patient..." value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
          </label>
          <label className="qa-control-field"><span>Status</span><select className="nursing-filter-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="ALL">All statuses</option><option value="OPEN">Open</option><option value="SERIOUS">Serious / Escalated</option><option value="HIGH">High severity</option><option value="RCA">RCA required</option></select></label>
          <label className="qa-control-field"><span>Department</span><select className="nursing-filter-select" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}><option value="ALL">All departments</option>{departmentOptions.map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
          <label className="qa-control-field"><span>Category</span><select className="nursing-filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="ALL">All categories</option>{categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label className="qa-control-field"><span>From</span><input type="date" className="nursing-filter-select" aria-label="From date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></label>
          <label className="qa-control-field"><span>To</span><input type="date" className="nursing-filter-select" aria-label="To date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></label>
        </div>
      ) : null}

      <div className="pv-stats nursing-stats-grid qa-kpi-grid">
        {statCards.map(({ label, value, color, icon: Icon, action }) => (
          <button key={label} type="button" className="pv-stat-card qa-stat-card" style={{ borderLeftColor: color }} onClick={action}>
            <p className="pv-stat-label">{label}</p>
            <p className="pv-stat-value">{loading ? "..." : value}</p>
            <Icon className="qa-stat-icon" size={19} style={{ color }} />
          </button>
        ))}
      </div>

      {activeTab === "incidents" ? (
        <div className="qa-layout">
          <section className={`nursing-worklist qa-worklist ${expandedTable === "incidents" ? "is-expanded" : ""}`}>
            <div className="pv-table-wrap qa-incidents-table-wrap">
              <button type="button" className="qa-table-expand-btn qa-table-inline-expand" onClick={() => setExpandedTable((current) => current === "incidents" ? "" : "incidents")} aria-label={expandedTable === "incidents" ? "Collapse incidents table" : "Expand incidents table"}>
                {expandedTable === "incidents" ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
              <table className="pv-table">
                <thead><tr><th>Incident</th><th>Dept / Patient</th><th>Harm / Severity</th><th>Escalation</th><th>Status</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5} className="pv-empty">Loading incidents...</td></tr> : filteredIncidents.length === 0 ? <tr><td colSpan={5} className="pv-empty">No incident reports found.</td></tr> : filteredIncidents.map((row) => (
                    <tr key={row.id} className={row.id === selectedIncident?.id ? "nursing-selected-row" : ""} onClick={() => { setSelectedIncidentId(row.id); setChronology(null); }}>
                      <td>
                        <strong>{row.incidentNumber} {row.isConfidential ? <Lock size={12} className="inline text-amber-600" /> : null}</strong>
                        <small>{row.categoryCode || row.incidentType} {row.subtype ? `| ${row.subtype}` : ""}</small>
                      </td>
                      <td>{row.departmentId}<small className="block">{patientLabel(row.patientId)}</small></td>
                      <td><span className={`pv-badge ${String(row.severity).match(/[3-5]/) ? "is-danger" : "is-warning"}`}>{row.severity} | Harm: {row.actualHarm || "NONE"}</span></td>
                      <td>{row.seriousIncident ? <span className="pv-badge is-danger">{row.escalationStatus || "SERIOUS"}</span> : "Routine"}</td>
                      <td><span className={`pv-badge ${row.status === "CLOSED" ? "is-success" : "is-info"}`}>{row.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <StagedFormModal
            open={Boolean(selectedIncident)}
            onClose={() => { setSelectedIncidentId(""); setChronology(null); }}
            moduleTitle="Patient Safety Case"
            moduleSubtitle="Incident triage, RCA & governance"
            stages={[{ key: "case", title: "Case Details", subtitle: selectedIncident?.status || "Review" }]}
            activeStage="case"
            heading={selectedIncident ? `${selectedIncident.incidentNumber} | ${selectedIncident.categoryCode || selectedIncident.incidentType}` : "Patient Safety Case"}
            description={selectedIncident ? `Status: ${selectedIncident.status} · Risk Score: ${selectedIncident.riskScore ?? "-"}` : ""}
            banner={{
              label: "SAFETY CASE",
              title: selectedIncident?.incidentNumber || "Incident",
              line: selectedIncident?.categoryCode || selectedIncident?.incidentType || "",
              chip: selectedIncident?.status || "OPEN",
              chipTone: selectedIncident?.seriousIncident ? "bad" : selectedIncident?.status === "CLOSED" ? "ok" : "warn",
            }}
            cancelLabel="Close"
            hidePrevNext
          >
            {selectedIncident ? (
              <div style={{ display: "grid", gap: "14px" }}>
                <div className="qa-action-row">
                  <button type="button" className="qa-action-btn is-warning" onClick={() => { setClassifyForm({ incidentId: selectedIncident.id, categoryCode: selectedIncident.categoryCode || "MEDICATION_SAFETY", severity: String(selectedIncident.severity || "2").replace(/\D/g, "") || "2", actualHarm: selectedIncident.actualHarm || "NONE", potentialHarm: selectedIncident.potentialHarm || "MODERATE", likelihoodScore: String(selectedIncident.likelihoodScore || 2), investigationRequired: true, seriousIncident: Boolean(selectedIncident.seriousIncident), reason: "" }); setModal("classify"); }}>Classify / Triage</button>
                  <button type="button" className="qa-action-btn is-danger" onClick={() => { setEscalateForm({ incidentId: selectedIncident.id, escalationLevel: "EXECUTIVE_GOVERNANCE", reason: "", escalationDeadline: addDays(1) }); setModal("escalate"); }}><ShieldAlert size={14} /> Escalate</button>
                  {selectedIncident.escalationStatus === "ESCALATED" ? <button type="button" className="qa-action-btn is-success" onClick={() => acknowledgeEscalation(selectedIncident.id)}>Acknowledge Escalation</button> : null}
                  {selectedIncident.seriousIncident ? <button type="button" className="qa-action-btn is-muted" onClick={() => { setExternalReportForm({ incidentId: selectedIncident.id, authorityName: "Ministry of Health / Patient Safety Authority", externalReportRef: selectedIncident.externalReportRef || "", narrative: "" }); setModal("externalReport"); }}>Log External Report</button> : null}
                  <button type="button" className="qa-action-btn is-blue" onClick={() => { setRcaForm((f) => ({ ...f, incidentId: selectedIncident.id })); setModal("rca"); }}><FileSearch size={14} /> Open RCA</button>
                  <button type="button" className="qa-action-btn is-blue" onClick={() => { setActionForm((f) => ({ ...f, sourceType: "INCIDENT", sourceId: selectedIncident.id })); setModal("action"); }}><Target size={14} /> Assign CAPA</button>
                  <button type="button" className="qa-action-btn is-muted" onClick={() => { setAmendForm({ incidentId: selectedIncident.id, departmentId: selectedIncident.departmentId || "", location: selectedIncident.location || "", description: selectedIncident.description || "", immediateActions: selectedIncident.immediateActions || "", reason: "" }); setModal("amend"); }}>Amend Report</button>
                  <button type="button" className="qa-action-btn is-muted" onClick={() => { setDupForm({ incidentId: selectedIncident.id, targetIncidentId: "", markAsDuplicate: true, reason: "" }); setModal("duplicate"); }}>Link / Duplicate</button>
                  <button type="button" className="qa-action-btn is-success" onClick={() => void loadChronology(selectedIncident.id)}><Activity size={14} /> Load Cross-Module Chronology</button>
                  {selectedIncident.status !== "CLOSED" ? <button type="button" className="qa-action-btn is-muted" onClick={() => void runAction(`close-${selectedIncident.id}`, api.patch(`/quality-assurance/incidents/${selectedIncident.id}/status`, { status: "CLOSED", closureReason: "Governance review and verification complete" }), "Incident closed.", false)}>Close Case</button> : null}
                </div>

                <div className="qa-summary-grid">
                  <QaInfo title="Classification & Harm" rows={[["Actual harm", selectedIncident.actualHarm || "-"], ["Potential harm", selectedIncident.potentialHarm || "-"], ["Risk score", selectedIncident.riskScore ?? "-"]]} />
                  <QaInfo title="Reporter Privacy" rows={[["Mode", selectedIncident.reporterMode || "IDENTIFIED"], ["Reported by", selectedIncident.reportedBy || "Protected"], ["Confidential redacted", selectedIncident.redacted ? "Yes (Restricted)" : "Authorized view"]]} />
                  <QaInfo title="Description" rows={[["Event", String(selectedIncident.description || "").slice(0, 140)], ["Immediate action", selectedIncident.immediateActions || "None recorded"], ["Deadline", formatDate(selectedIncident.escalationDeadline)]]} />
                  <QaInfo title="Department & Distribution" rows={[["Departments impacted", Object.keys(enterpriseDash?.departmentBreakdown || {}).length || 0], ["Severity spread", Object.entries(enterpriseDash?.distributions?.severity || {}).map(([k, v]) => `${k}:${v}`).join(", ") || "No data"], ["Harm spread", Object.entries(enterpriseDash?.distributions?.harm || {}).map(([k, v]) => `${k}:${v}`).join(", ") || "No data"]]} />
                </div>

                {chronology ? (
                  <div className="mt-4 pv-table-wrap p-3 border rounded">
                    <h3 className="text-sm font-semibold mb-1">Read-Only Authoritative Source Chronology</h3>
                    <p className="text-xs text-slate-600 mb-2">{chronology.readOnlyNotice}</p>
                    <table className="pv-table">
                      <thead><tr><th>Timestamp</th><th>Authoritative Domain</th><th>Event Summary</th><th>Source Ref</th></tr></thead>
                      <tbody>
                        {chronology.timeline?.length ? chronology.timeline.map((ev: any, idx: number) => (
                          <tr key={idx}><td>{formatDateTime(ev.timestamp)}</td><td>{ev.domain}</td><td>{ev.summary}</td><td>{ev.sourceId}</td></tr>
                        )) : <tr><td colSpan={4} className="pv-empty">No cross-module clinical or audit events recorded for this case.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                ) : null}

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-2 border rounded">
                    <h4 className="font-semibold mb-1">Departmental Incident Comparison</h4>
                    {Object.entries(enterpriseDash?.departmentBreakdown || {}).length ? Object.entries(enterpriseDash.departmentBreakdown).map(([dept, stats]: [string, any]) => (
                      <div key={dept} className="flex justify-between py-0.5 border-t"><span>{dept}</span><span>{stats.incidents} total ({stats.highSeverity} high severity)</span></div>
                    )) : <p className="text-slate-500">No departmental data yet.</p>}
                  </div>
                  <div className="p-2 border rounded">
                    <h4 className="font-semibold mb-1">Monthly Incident Trend</h4>
                    {Object.entries(enterpriseDash?.distributions?.monthlyTrend || {}).length ? Object.entries(enterpriseDash.distributions.monthlyTrend).map(([month, count]: [string, any]) => (
                      <div key={month} className="flex justify-between py-0.5 border-t"><span>{month}</span><span>{count} events</span></div>
                    )) : <p className="text-slate-500">No monthly trend data yet.</p>}
                  </div>
                </div>
              </div>
            ) : null}
          </StagedFormModal>
        </div>
      ) : null}

      {activeTab === "rca" ? (
        <section className="nursing-care-panel">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold">Root-Cause Analysis &amp; Structured Investigations</h2>
            <button type="button" className="qa-action-btn is-warning" onClick={() => setModal("rca")}><Plus size={14} /> Open Investigation</button>
          </div>
          <table className="pv-table">
            <thead><tr><th>RCA #</th><th>Incident</th><th>Method</th><th>Version</th><th>Root Causes (System Focus)</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rcas.length === 0 ? <tr><td colSpan={7} className="pv-empty">No RCA investigations opened.</td></tr> : rcas.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.rcaNumber}</strong></td>
                  <td>{row.incidentId}</td>
                  <td>{row.methodType || row.methodology}</td>
                  <td>v{row.version || 1}</td>
                  <td>{String(row.rootCauses || "").slice(0, 90)}</td>
                  <td><span className={`pv-badge ${row.status === "APPROVED" ? "is-success" : "is-warning"}`}>{row.status}</span></td>
                  <td className="flex gap-2">
                    {row.status !== "APPROVED" ? <button type="button" className="pv-link-btn" onClick={() => { setRcaEditForm({ rcaId: row.id, methodType: row.methodType || "FIVE_WHYS", problemStatement: row.problemStatement || "", contributingFactors: JSON.stringify(row.contributingFactors || {}, null, 2), rootCauses: row.rootCauses || "", recommendations: typeof row.recommendations === "string" ? row.recommendations : JSON.stringify(row.recommendations || {}), lessonsLearned: row.lessonsLearned || "", changeReason: "" }); setModal("rcaEdit"); }}>Edit Findings</button> : null}
                    <button type="button" className="pv-link-btn" onClick={() => { setRcaReviewForm({ rcaId: row.id, decision: row.status === "APPROVED" ? "REOPEN" : "APPROVE_FINAL", reviewComments: "", reopenReason: "" }); setModal("rcaReview"); }}>{row.status === "APPROVED" ? "Reopen" : "Review / Approve"}</button>
                    <button type="button" className="pv-link-btn" onClick={() => void loadRcaHistory(row.id)}>Versions</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {activeTab === "risks" ? (
        <div className="grid grid-cols-1 gap-4">
          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">5x5 Clinical Risk Heatmap ({riskHeatmap?.totalActiveRisks ?? 0} Active Risks)</h2>
            </div>
            <div className="grid grid-cols-5 gap-1 text-xs text-center max-w-xl">
              {[5, 4, 3, 2, 1].map((l) =>
                [1, 2, 3, 4, 5].map((c) => {
                  const score = l * c;
                  const count = riskHeatmap?.matrix?.[`${l}x${c}`] || 0;
                  const bg = score >= 16 ? "bg-red-100 text-red-900 border-red-300" : score >= 10 ? "bg-orange-100 text-orange-900 border-orange-300" : score >= 5 ? "bg-amber-50 text-amber-900 border-amber-200" : "bg-emerald-50 text-emerald-900 border-emerald-200";
                  return (
                    <div key={`${l}x${c}`} className={`p-2 border rounded ${bg}`}>
                      <div className="font-semibold">L{l}×C{c} ({score})</div>
                      <div>{count} risk{count === 1 ? "" : "s"}</div>
                    </div>
                  );
                }),
              )}
            </div>
          </section>
          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">Institutional Clinical &amp; Operational Risk Register</h2>
              <button type="button" className="qa-action-btn is-warning" onClick={() => setModal("risk")}><AlertTriangle size={14} /> Register Risk</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Code</th><th>Risk Title</th><th>Inherent</th><th>Residual</th><th>Owner</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {risks.length === 0 ? <tr><td colSpan={7} className="pv-empty">No risks logged in register.</td></tr> : risks.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.riskCode}</strong><small className="block">{row.category}</small></td>
                    <td>{row.title}<small className="block text-slate-600">{row.mitigationPlan || row.existingControls || "-"}</small></td>
                    <td><span className="pv-badge is-warning">{row.inherentScore} ({row.riskBand})</span></td>
                    <td>{row.residualScore ? `${row.residualScore} (${row.residualBand})` : "Pending review"}</td>
                    <td>{row.ownerId}</td>
                    <td><span className={`pv-badge ${row.status === "CLOSED" ? "is-success" : "is-info"}`}>{row.status}</span></td>
                    <td className="flex gap-2">
                      <button type="button" className="pv-link-btn" onClick={() => { setRiskReviewForm({ riskId: row.id, decision: "MITIGATED", residualLikelihood: String(row.residualLikelihood || row.likelihood || 2), residualConsequence: String(row.residualConsequence || row.consequence || 2), controlEffectiveness: "EFFECTIVE", notes: "", closureReason: "" }); setModal("riskReview"); }}>Review / Mitigate</button>
                      <button type="button" className="pv-link-btn" onClick={() => void loadRiskHistory(row.id)}>History</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {activeTab === "capa_audits" ? (
        <div className="grid grid-cols-1 gap-4">
          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">Corrective &amp; Preventive Actions (Independent Verification Required)</h2>
              <button type="button" className="qa-action-btn is-blue" onClick={() => setModal("action")}><Target size={14} /> New CAPA</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Action</th><th>Source</th><th>Owner / Due</th><th>Verification / Repeats</th><th>Status</th><th>Workflow</th></tr></thead>
              <tbody>
                {actions.length === 0 ? <tr><td colSpan={6} className="pv-empty">No CAPA actions created.</td></tr> : actions.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.actionDescription}</strong></td>
                    <td>{row.sourceType} ({row.priority})</td>
                    <td>{row.responsiblePersonId} | {formatDate(row.dueDate)}</td>
                    <td>{row.verifiedBy ? `Verified by ${row.verifiedBy}` : "Awaiting verification"} {row.repeatFindingCount ? `(Repeats: ${row.repeatFindingCount})` : ""}</td>
                    <td><span className={`pv-badge ${row.status === "CLOSED" || row.status === "VERIFIED" ? "is-success" : row.overdue ? "is-danger" : "is-info"}`}>{row.status}</span></td>
                    <td className="flex gap-2">
                      {row.status === "OPEN" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`comp-${row.id}`, api.patch(`/quality-assurance/actions/${row.id}`, { status: "VERIFICATION_PENDING" }), "Submitted for verification.", false)}>Submit for Verify</button> : null}
                      <button type="button" className="pv-link-btn" onClick={() => { setVerifyForm({ actionId: row.id, isEffective: true, evidenceNotes: "", residualRiskRating: "LOW" }); setModal("verifyCapa"); }}>Verify / Reopen</button>
                      {row.status === "VERIFIED" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`cls-${row.id}`, api.patch(`/quality-assurance/actions/${row.id}`, { status: "CLOSED" }), "Verified CAPA closed.", false)}>Close</button> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">Clinical Quality Audits &amp; Configurable Templates ({auditTemplates.length} Templates)</h2>
              <div className="flex gap-2">
                <button type="button" className="qa-action-btn is-muted" onClick={() => setModal("template")}><Plus size={14} /> New Audit Template</button>
                <button type="button" className="qa-action-btn is-primary" onClick={() => setModal("audit")}><ClipboardCheck size={14} /> Execute Audit</button>
              </div>
            </div>
            <table className="pv-table mb-4">
              <thead><tr><th>Audit Title</th><th>Topic / Dept</th><th>Sample Size</th><th>Score</th><th>Nonconformities</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {audits.length === 0 ? <tr><td colSpan={7} className="pv-empty">No clinical audits recorded.</td></tr> : audits.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.auditTitle}</strong></td>
                    <td>{row.auditTopic} {row.departmentId ? `(${row.departmentId})` : ""}</td>
                    <td>{row.sampleSize}</td>
                    <td>{row.overallCompliancePercent ?? 0}% {row.sampleRefs?.complianceDelta !== undefined && row.sampleRefs?.complianceDelta !== null ? `(${row.sampleRefs.complianceDelta >= 0 ? "+" : ""}${row.sampleRefs.complianceDelta}%)` : ""}</td>
                    <td>{row.nonconformitiesCount ?? 0}</td>
                    <td><span className={`pv-badge ${row.status === "APPROVED" ? "is-success" : "is-info"}`}>{row.status}</span></td>
                    <td>{row.status !== "APPROVED" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`app-aud-${row.id}`, api.post(`/quality-assurance/clinical-audits/${row.id}/approve`, { status: "APPROVED", reviewerComments: "Approved by Quality Committee" }), "Audit report approved.", false)}>Approve</button> : "Approved"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-xs text-slate-700 border-t pt-2 mb-2">
              <strong>Due / Scheduled Re-Audits:</strong> {reAudits?.dueOrOverdueReaudits?.length || 0} | <strong>Longitudinal Re-Audit Comparisons:</strong> {reAudits?.longitudinalComparisons?.length || 0}
            </div>
            {(reAudits?.longitudinalComparisons || []).length ? (
              <table className="pv-table">
                <thead><tr><th>Re-Audit Title</th><th>Baseline Score</th><th>Current Score</th><th>Compliance Delta</th></tr></thead>
                <tbody>
                  {reAudits.longitudinalComparisons.map((cmp: any) => (
                    <tr key={cmp.auditId}>
                      <td>{cmp.auditTitle}</td>
                      <td>{cmp.previousScore ?? "-"}%</td>
                      <td>{cmp.currentScore ?? "-"}%</td>
                      <td><span className={`pv-badge ${Number(cmp.complianceDelta || 0) >= 0 ? "is-success" : "is-warning"}`}>{Number(cmp.complianceDelta || 0) >= 0 ? `+${cmp.complianceDelta}` : cmp.complianceDelta}%</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </section>
        </div>
      ) : null}

      {activeTab === "governance" ? (
        <div className="grid grid-cols-1 gap-4">
          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">Clinical Governance &amp; Patient Safety Committees</h2>
              <button type="button" className="qa-action-btn is-info" onClick={() => setModal("meeting")}><FileText size={14} /> Log Meeting</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Meeting #</th><th>Committee</th><th>Date</th><th>Approval</th><th>Action</th></tr></thead>
              <tbody>
                {meetings.length === 0 ? <tr><td colSpan={5} className="pv-empty">No governance meetings logged.</td></tr> : meetings.map((row) => (
                  <tr key={row.id}>
                    <td>{row.meetingNumber}</td>
                    <td><strong>{row.committeeName}</strong><small className="block">{row.deliberations || "-"}</small></td>
                    <td>{formatDate(row.meetingDate)}</td>
                    <td><span className={`pv-badge ${row.approvalStatus === "APPROVED" ? "is-success" : "is-warning"}`}>{row.approvalStatus}</span></td>
                    <td>{row.approvalStatus !== "APPROVED" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`mtg-app-${row.id}`, api.post(`/quality-assurance/meetings/${row.id}/approve`, {}), "Governance minutes approved.", false)}>Approve</button> : "Approved"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">Continuous Quality Improvement (QIP / PDSA) &amp; Patient Complaints Integration</h2>
              <div className="flex gap-2">
                <button type="button" className="qa-action-btn is-success" onClick={() => setModal("qip")}><TrendingUp size={14} /> New QIP Project</button>
                <button type="button" className="qa-action-btn is-muted" onClick={() => setModal("feedbackLink")}>Link Patient Complaint</button>
              </div>
            </div>
            <div className="qa-subgrid">
              <DataPanel id="qip" title="QIP Projects & PDSA Cycles" expanded={false} onToggle={() => {}}>
                <table className="pv-table">
                  <thead><tr><th>Project</th><th>Methodology</th><th>Baseline -&gt; Target</th><th>Data / PDSA</th><th>Action</th></tr></thead>
                  <tbody>
                    {qips.length === 0 ? <tr><td colSpan={5} className="pv-empty">No QIP projects recorded.</td></tr> : qips.map((q) => (
                      <tr key={q.id}>
                        <td><strong>{q.title}</strong><small className="block">{q.status}</small></td>
                        <td>{q.methodology}</td>
                        <td>{q.baselineValue ?? "-"} -&gt; {q.targetValue ?? "-"} {q.unit}</td>
                        <td>{Array.isArray(q.measurements) ? q.measurements.length : 0} periods / {Array.isArray(q.interventions) ? q.interventions.length : 0} PDSA</td>
                        <td className="flex flex-wrap gap-2">
                          <button type="button" className="pv-link-btn" onClick={() => { setPdsaForm({ projectId: q.id, plan: "", doAction: "", studyFindings: "", actDecision: "ADOPT", outcomeMeasure: "", processMeasure: "", balancingMeasure: "" }); setModal("pdsa"); }}>+ PDSA</button>
                          <button type="button" className="pv-link-btn" onClick={() => { setQipMeasureForm({ projectId: q.id, periodLabel: new Date().toISOString().slice(0, 7), value: "", notes: "" }); setModal("qipMeasure"); }}>Log Data</button>
                          {q.status !== "COMPLETED" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`qip-cmp-${q.id}`, api.post(`/quality-assurance/qip/${q.id}/measurements`, { status: "COMPLETED" }), "QIP project completed with measurement evidence.", false)}>Complete</button> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataPanel>
              <DataPanel id="feedback" title={`Authoritative Complaints (${feedbackData.responses?.length || 0}) & QA Links (${feedbackData.links?.length || 0})`} expanded={false} onToggle={() => {}}>
                <table className="pv-table">
                  <thead><tr><th>Feedback / Complaint</th><th>Comments / Link</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {(feedbackData.links || []).map((l: any) => (
                      <tr key={l.id}><td>Link: {l.feedbackId}</td><td>{l.incidentId || l.capaId || "Governance"}</td><td>{l.recordKind}</td><td>{formatDate(l.createdAt)}</td></tr>
                    ))}
                    {(feedbackData.responses || []).slice(0, 8).map((r: any) => (
                      <tr key={r.id}>
                        <td>{r.feedbackType}</td>
                        <td>{String(r.comments || "-").slice(0, 70)}</td>
                        <td>{r.status || "OPEN"}</td>
                        <td className="flex gap-2 text-xs">
                          {r.status === "OPEN" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`fb-ack-${r.id}`, api.patch(`/quality-assurance/feedback-links/${r.id}/status`, { status: "ACKNOWLEDGED" }), "Complaint acknowledged.", false)}>Acknowledge</button> : null}
                          {!["RESOLVED", "CLOSED"].includes(r.status) ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`fb-res-${r.id}`, api.patch(`/quality-assurance/feedback-links/${r.id}/status`, { status: "RESOLVED", resolutionNotes: "Resolved via Quality Governance review" }), "Complaint marked resolved.", false)}>Resolve</button> : "Resolved"}
                        </td>
                      </tr>
                    ))}
                    {!(feedbackData.links?.length || feedbackData.responses?.length) ? <tr><td colSpan={4} className="pv-empty">No patient complaints or feedback links recorded.</td></tr> : null}
                  </tbody>
                </table>
              </DataPanel>
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "safety_mm" ? (
        <div className="grid grid-cols-1 gap-4">
          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <div>
                <h2 className="text-lg font-semibold">Medication Safety Dashboard (Read-Only MAR &amp; Prescribing Signals)</h2>
                <p className="text-xs text-slate-600">{medicationSafety?.readOnlyNotice || "Integrates read-only MAR and prescribing signals without altering orders."}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-3 text-xs">
              <div className="p-2 border rounded"><span>Med Incidents</span><strong className="block text-base">{medicationSafety?.totalMedicationIncidents ?? 0}</strong></div>
              <div className="p-2 border rounded"><span>Serious Med Events</span><strong className="block text-base text-red-700">{medicationSafety?.seriousMedicationEvents ?? 0}</strong></div>
              <div className="p-2 border rounded"><span>Near Misses</span><strong className="block text-base">{medicationSafety?.nearMissMedicationEvents ?? 0}</strong></div>
              <div className="p-2 border rounded"><span>MAR Exceptions</span><strong className="block text-base">{medicationSafety?.marExceptionsCount ?? 0}</strong></div>
              <div className="p-2 border rounded"><span>Open Med CAPAs</span><strong className="block text-base">{medicationSafety?.openMedicationCapas ?? 0}</strong></div>
            </div>
            <table className="pv-table">
              <thead><tr><th>Incident #</th><th>Department</th><th>Severity / Harm</th><th>Description</th><th>Status</th></tr></thead>
              <tbody>
                {(medicationSafety?.incidents || []).length ? medicationSafety.incidents.map((i: any) => (
                  <tr key={i.id}><td>{i.incidentNumber}</td><td>{i.departmentId}</td><td>{i.severity} ({i.actualHarm})</td><td>{String(i.description || "").slice(0, 80)}</td><td>{i.status}</td></tr>
                )) : <tr><td colSpan={5} className="pv-empty">No medication safety incidents recorded.</td></tr>}
              </tbody>
            </table>
          </section>

          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">Mortality &amp; Morbidity (M&amp;M) Clinical Governance Reviews</h2>
              <button type="button" className="qa-action-btn is-warning" onClick={() => setModal("mm")}><Plus size={14} /> Open M&amp;M Review</button>
            </div>
            <table className="pv-table">
              <thead><tr><th>Patient / Dept</th><th>Outcome Category</th><th>Case Summary</th><th>Recommendations</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {mortalityReviews.length === 0 ? <tr><td colSpan={6} className="pv-empty">No mortality &amp; morbidity reviews opened.</td></tr> : mortalityReviews.map((m) => (
                  <tr key={m.id}>
                    <td>{m.patient ? `${m.patient.firstName} ${m.patient.lastName}` : m.departmentId || "Governance Case"}</td>
                    <td>{m.outcomeCategory || "CLINICAL_REVIEW"}</td>
                    <td>{String(m.caseSummary || "").slice(0, 90)}</td>
                    <td>{m.recommendations || "-"}</td>
                    <td><span className={`pv-badge ${m.reviewStatus === "CLOSED" ? "is-success" : "is-warning"}`}>{m.reviewStatus}</span></td>
                    <td>
                      {m.reviewStatus === "OPEN" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`mm-rev-${m.id}`, api.patch(`/quality-assurance/mortality-reviews/${m.id}`, { reviewStatus: "UNDER_REVIEW" }), "M&M case moved to Under Review.", false)}>Review</button> : null}
                      {m.reviewStatus === "UNDER_REVIEW" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`mm-cls-${m.id}`, api.patch(`/quality-assurance/mortality-reviews/${m.id}`, { reviewStatus: "COMMITTEE_REVIEWED" }), "Marked Committee Reviewed.", false)}>Committee Sign-off</button> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {activeTab === "indicators" ? (
        <div className="grid grid-cols-1 gap-4">
          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">Configurable Quality Indicators &amp; Data Availability</h2>
              <div className="flex gap-2">
                <button type="button" className="qa-action-btn is-blue" onClick={() => setModal("indicator")}><Plus size={14} /> Define Indicator</button>
                <button type="button" className="qa-action-btn is-muted" onClick={() => setModal("taxonomy")}><Settings size={14} /> Taxonomy &amp; Matrix Settings</button>
              </div>
            </div>
            <table className="pv-table">
              <thead><tr><th>Code &amp; Name</th><th>Numerator / Denominator</th><th>Target</th><th>Data Status / Latest Value</th><th>Actions</th></tr></thead>
              <tbody>
                {indicators.length === 0 ? <tr><td colSpan={5} className="pv-empty">No custom indicators defined yet.</td></tr> : indicators.map((ind) => (
                  <tr key={ind.id}>
                    <td><strong>{ind.indicatorCode} — {ind.name}</strong><small className="block">{ind.category} | {ind.approvalStatus}</small></td>
                    <td><small>{ind.numeratorSpec} / {ind.denominatorSpec}</small></td>
                    <td>{ind.targetValue ?? "-"}</td>
                    <td><span className={`pv-badge ${["MEASURED", "ZERO_INCIDENTS"].includes(ind.dataStatus) ? "is-success" : "is-warning"}`}>{ind.dataStatus} {ind.currentValue !== null && ind.currentValue !== undefined ? `(${ind.currentValue})` : ""}</span></td>
                    <td className="flex gap-2">
                      {ind.approvalStatus !== "APPROVED" ? <button type="button" className="pv-link-btn" onClick={() => void runAction(`ind-app-${ind.id}`, api.post(`/quality-assurance/indicators/${ind.id}/approve`, {}), "Indicator approved.", false)}>Approve</button> : null}
                      <button type="button" className="pv-link-btn" onClick={() => { setMeasureForm({ indicatorId: ind.id, periodLabel: new Date().toISOString().slice(0, 7), numeratorValue: "", denominatorValue: "", notes: "" }); setModal("measure"); }}>Record Period</button>
                      <button type="button" className="pv-link-btn" onClick={() => void runAction(`ind-comp-${ind.id}`, api.post(`/quality-assurance/indicators/${ind.id}/compute`, {}), "Computed indicator from live HMIS records.", false)}>Compute HMIS</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3 className="text-sm font-semibold mt-4 mb-2">Core Safety Indicators (Distinguishing Zero Incidents vs Unavailable Data)</h3>
            <table className="pv-table">
              <thead><tr><th>Indicator</th><th>Source</th><th>Status</th><th>Measured Value</th><th>Benchmark</th></tr></thead>
              <tbody>
                {safetyIndicators.map((row) => (
                  <tr key={row.indicator}>
                    <td><strong>{row.indicator}</strong></td>
                    <td>{row.source}</td>
                    <td><span className={`pv-badge ${row.dataStatus === "UNAVAILABLE" || row.dataStatus === "NO_DATA" ? "is-warning" : "is-info"}`}>{row.dataStatus || "MEASURED"}</span></td>
                    <td>{row.value === null || row.value === undefined ? "No data / Unavailable" : row.value}</td>
                    <td>{row.benchmark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="nursing-care-panel">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold">KQMH Accreditation Standards &amp; Evidence Portfolio</h2>
              <div className="flex gap-2">
                <button type="button" className="qa-action-btn is-success" onClick={() => setModal("standard")}><ShieldCheck size={14} /> Assess Standard</button>
                <button type="button" className="qa-action-btn is-muted" onClick={() => void runAction("export", api.post("/quality-assurance/standards/export", {}), "KQMH evidence portfolio exported.", false)}><FileArchive size={14} /> Export Portfolio</button>
              </div>
            </div>
            <table className="pv-table">
              <thead><tr><th>Code</th><th>Domain</th><th>Description</th><th>Status</th></tr></thead>
              <tbody>
                {standards.map((row) => (
                  <tr key={row.id}><td><strong>{row.standardCode}</strong></td><td>{row.domain}</td><td>{row.standardDescription}</td><td><span className={`pv-badge ${row.complianceStatus === "COMPLIANT" ? "is-success" : "is-warning"}`}>{row.complianceStatus}</span></td></tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {/* MODALS */}
      {modal === "incident" ? (
        <QaModal title="Report Patient Safety or Operational Incident" icon={<Siren size={18} />} tone="red" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveIncident}>
            <div className="qa-form-grid">
              <Field label="Incident Date/Time"><input type="datetime-local" value={incidentForm.incidentDate} onChange={(e) => setIncidentForm({ ...incidentForm, incidentDate: e.target.value })} /></Field>
              <Field label="Department"><input value={incidentForm.departmentId} onChange={(e) => setIncidentForm({ ...incidentForm, departmentId: e.target.value })} required /></Field>
              <Field label="Category"><select value={incidentForm.categoryCode} onChange={(e) => setIncidentForm({ ...incidentForm, categoryCode: e.target.value })}>{(taxonomy?.categories || []).map((c: any) => <option key={c.code} value={c.code}>{c.label}</option>)}<option value="MEDICATION_SAFETY">Medication &amp; MAR Safety</option><option value="PATIENT_FALL">Patient Falls</option><option value="OTHER">Other</option></select></Field>
              <Field label="Severity Grade (1-5)"><select value={incidentForm.severity} onChange={(e) => setIncidentForm({ ...incidentForm, severity: e.target.value })}><option value="1">Grade 1</option><option value="2">Grade 2</option><option value="3">Grade 3</option><option value="4">Grade 4</option><option value="5">Grade 5</option></select></Field>
              <Field label="Actual Harm"><select value={incidentForm.actualHarm} onChange={(e) => setIncidentForm({ ...incidentForm, actualHarm: e.target.value })}><option>NONE</option><option>NEAR_MISS</option><option>LOW</option><option>MODERATE</option><option>SEVERE</option><option>DEATH</option></select></Field>
              <Field label="Patient (Optional for non-patient events)"><select value={incidentForm.patientId} onChange={(e) => setIncidentForm({ ...incidentForm, patientId: e.target.value })}><option value="">Non-patient / Staff / Environmental</option>{patients.map((p) => <option key={p.id} value={p.id}>{patientName(p)}</option>)}</select></Field>
              <Field label="Reporting Mode"><select value={incidentForm.reporterMode} onChange={(e) => setIncidentForm({ ...incidentForm, reporterMode: e.target.value })}><option value="IDENTIFIED">Identified Staff</option><option value="CONFIDENTIAL">Confidential (Restricted Access)</option>{taxonomy?.allowAnonymousReports ? <option value="ANONYMOUS">Anonymous (Policy Permitted)</option> : null}</select></Field>
              <Field label="Location / Ward"><input value={incidentForm.location} onChange={(e) => setIncidentForm({ ...incidentForm, location: e.target.value })} placeholder="e.g. Ward B Room 4" /></Field>
              <Field label="Witness References (comma separated)"><input value={incidentForm.witnessRefsText} onChange={(e) => setIncidentForm({ ...incidentForm, witnessRefsText: e.target.value })} placeholder="e.g. Nurse On-Duty, Ward Clerk" /></Field>
            </div>
            {documents.length ? (
              <div className="text-xs border rounded p-2">
                <span className="font-semibold block mb-1">Attach Evidence Documents (Multi-Select):</span>
                <div className="flex flex-wrap gap-2 max-h-24 overflow-auto">
                  {documents.map((d) => (
                    <label key={d.id} className="flex items-center gap-1"><input type="checkbox" checked={incidentForm.evidenceDocIds.includes(d.id)} onChange={() => setIncidentForm({ ...incidentForm, evidenceDocIds: toggleMultiId(incidentForm.evidenceDocIds, d.id) })} /> {d.title}</label>
                  ))}
                </div>
              </div>
            ) : null}
            {staff.length ? (
              <div className="text-xs border rounded p-2">
                <span className="font-semibold block mb-1">Staff Involved (Multi-Select):</span>
                <div className="flex flex-wrap gap-2 max-h-24 overflow-auto">
                  {staff.map((s) => (
                    <label key={s.id} className="flex items-center gap-1"><input type="checkbox" checked={incidentForm.involvedStaffIds.includes(s.id)} onChange={() => setIncidentForm({ ...incidentForm, involvedStaffIds: toggleMultiId(incidentForm.involvedStaffIds, s.id) })} /> {s.firstName} {s.lastName}</label>
                  ))}
                </div>
              </div>
            ) : null}
            <Field label="Description"><textarea value={incidentForm.description} onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })} required /></Field>
            <Field label="Immediate Response / Safety Controls"><textarea value={incidentForm.immediateActions} onChange={(e) => setIncidentForm({ ...incidentForm, immediateActions: e.target.value })} /></Field>
            {incidentForm.reporterMode !== "IDENTIFIED" ? <Field label="Confidential Notes (Redacted from general staff)"><textarea value={incidentForm.confidentialNotes} onChange={(e) => setIncidentForm({ ...incidentForm, confidentialNotes: e.target.value })} /></Field> : null}
            <button type="submit" className="qa-submit is-red" disabled={saving === "incident"}><Siren size={15} /> Submit Safety Incident</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "classify" ? (
        <QaModal title="Classify & Triage Safety Incident" icon={<ShieldAlert size={18} />} tone="orange" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveClassification}>
            <div className="qa-form-grid">
              <Field label="Severity Grade"><select value={classifyForm.severity} onChange={(e) => setClassifyForm({ ...classifyForm, severity: e.target.value })}><option value="1">Grade 1</option><option value="2">Grade 2</option><option value="3">Grade 3</option><option value="4">Grade 4</option><option value="5">Grade 5</option></select></Field>
              <Field label="Actual Harm"><select value={classifyForm.actualHarm} onChange={(e) => setClassifyForm({ ...classifyForm, actualHarm: e.target.value })}><option>NONE</option><option>NEAR_MISS</option><option>LOW</option><option>MODERATE</option><option>SEVERE</option><option>DEATH</option></select></Field>
              <Field label="Potential Harm"><select value={classifyForm.potentialHarm} onChange={(e) => setClassifyForm({ ...classifyForm, potentialHarm: e.target.value })}><option>NONE</option><option>LOW</option><option>MODERATE</option><option>SEVERE</option><option>DEATH</option></select></Field>
              <Field label="Likelihood (1-5)"><input type="number" min="1" max="5" value={classifyForm.likelihoodScore} onChange={(e) => setClassifyForm({ ...classifyForm, likelihoodScore: e.target.value })} /></Field>
            </div>
            <Field label="Classification Rationale"><textarea value={classifyForm.reason} onChange={(e) => setClassifyForm({ ...classifyForm, reason: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-orange" disabled={saving === "classify"}>Save Classification</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "escalate" ? (
        <QaModal title="Serious Incident Governance Escalation" icon={<ShieldAlert size={18} />} tone="red" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveEscalation}>
            <div className="qa-form-grid">
              <Field label="Escalation Level"><select value={escalateForm.escalationLevel} onChange={(e) => setEscalateForm({ ...escalateForm, escalationLevel: e.target.value })}><option value="EXECUTIVE_GOVERNANCE">Executive Governance</option><option value="MEDICAL_DIRECTOR">Medical Director</option><option value="BOARD_SAFETY">Board Patient Safety Committee</option></select></Field>
              <Field label="Review Deadline"><input type="date" value={escalateForm.escalationDeadline} onChange={(e) => setEscalateForm({ ...escalateForm, escalationDeadline: e.target.value })} /></Field>
            </div>
            <Field label="Escalation Reason & Immediate Notification Brief"><textarea value={escalateForm.reason} onChange={(e) => setEscalateForm({ ...escalateForm, reason: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-red" disabled={saving === "escalate"}>Escalate Incident</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "rca" ? (
        <QaModal title="Open Structured Investigation / RCA" icon={<FileSearch size={18} />} tone="orange" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveRca}>
            <div className="qa-form-grid">
              <Field label="Incident"><select value={rcaForm.incidentId} onChange={(e) => setRcaForm({ ...rcaForm, incidentId: e.target.value })} required>{incidents.map((r) => <option key={r.id} value={r.id}>{r.incidentNumber} | {r.incidentType}</option>)}</select></Field>
              <Field label="RCA Method"><select value={rcaForm.methodType} onChange={(e) => setRcaForm({ ...rcaForm, methodType: e.target.value })}><option value="FIVE_WHYS">Five Whys</option><option value="FISHBONE">Fishbone (Ishikawa)</option><option value="CONTRIBUTING_FACTORS">Contributing Factors Analysis</option><option value="STRUCTURED_REVIEW">Structured Review</option></select></Field>
              <Field label="Investigation Team"><input value={rcaForm.teamMembers} onChange={(e) => setRcaForm({ ...rcaForm, teamMembers: e.target.value })} /></Field>
            </div>
            <Field label="Problem Statement (Fair & System-Focused)"><textarea value={rcaForm.problemStatement} onChange={(e) => setRcaForm({ ...rcaForm, problemStatement: e.target.value })} /></Field>
            <Field label="Root Causes"><textarea value={rcaForm.rootCauses} onChange={(e) => setRcaForm({ ...rcaForm, rootCauses: e.target.value })} required /></Field>
            <Field label="System Improvement Recommendations"><textarea value={rcaForm.recommendations} onChange={(e) => setRcaForm({ ...rcaForm, recommendations: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-orange" disabled={saving === "rca"}>Save Investigation</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "rcaReview" ? (
        <QaModal title="Review, Approve or Reopen Investigation" icon={<FileCheck2 size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveRcaReview}>
            <Field label="Governance Decision"><select value={rcaReviewForm.decision} onChange={(e) => setRcaReviewForm({ ...rcaReviewForm, decision: e.target.value })}><option value="SUBMIT_REVIEW">Submit for Review</option><option value="REQUEST_REVISION">Request Revision</option><option value="APPROVE_FINAL">Approve &amp; Finalize (Immutable Snapshot)</option><option value="REOPEN">Reopen Finalized Investigation</option></select></Field>
            {rcaReviewForm.decision === "REOPEN" ? <Field label="Mandatory Reopen Justification"><textarea value={rcaReviewForm.reopenReason} onChange={(e) => setRcaReviewForm({ ...rcaReviewForm, reopenReason: e.target.value })} required /></Field> : <Field label="Reviewer Comments"><textarea value={rcaReviewForm.reviewComments} onChange={(e) => setRcaReviewForm({ ...rcaReviewForm, reviewComments: e.target.value })} required /></Field>}
            <button type="submit" className="qa-submit is-blue" disabled={saving === "rcaReview"}>Submit Decision</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "action" ? (
        <QaModal title="Assign CAPA Action" icon={<Target size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveAction}>
            <div className="qa-form-grid">
              <Field label="Source Type"><select value={actionForm.sourceType} onChange={(e) => setActionForm({ ...actionForm, sourceType: e.target.value })}><option>INCIDENT</option><option>RCA</option><option>AUDIT</option><option>RISK</option><option>COMPLAINT</option></select></Field>
              <Field label="Source ID"><input value={actionForm.sourceId} onChange={(e) => setActionForm({ ...actionForm, sourceId: e.target.value })} /></Field>
              <Field label="Owner"><input value={actionForm.responsiblePersonId} onChange={(e) => setActionForm({ ...actionForm, responsiblePersonId: e.target.value })} required /></Field>
              <Field label="Due Date"><input type="date" value={actionForm.dueDate} onChange={(e) => setActionForm({ ...actionForm, dueDate: e.target.value })} /></Field>
            </div>
            <Field label="Corrective / Preventive Action"><textarea value={actionForm.actionDescription} onChange={(e) => setActionForm({ ...actionForm, actionDescription: e.target.value })} required /></Field>
            <Field label="Required Verification Criteria"><textarea value={actionForm.verificationCriteria} onChange={(e) => setActionForm({ ...actionForm, verificationCriteria: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-blue" disabled={saving === "action"}>Assign CAPA</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "verifyCapa" ? (
        <QaModal title="Independent CAPA Effectiveness Verification" icon={<Target size={18} />} tone="green" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveVerifyCapa}>
            <div className="qa-form-grid">
              <Field label="Verification Outcome"><select value={verifyForm.isEffective ? "true" : "false"} onChange={(e) => setVerifyForm({ ...verifyForm, isEffective: e.target.value === "true" })}><option value="true">Effective — Verified</option><option value="false">Ineffective — Reopen &amp; Increment Repeat Counter</option></select></Field>
              <Field label="Residual Risk Rating"><select value={verifyForm.residualRiskRating} onChange={(e) => setVerifyForm({ ...verifyForm, residualRiskRating: e.target.value })}><option>LOW</option><option>MODERATE</option><option>HIGH</option></select></Field>
            </div>
            <Field label="Verification Evidence"><textarea value={verifyForm.evidenceNotes} onChange={(e) => setVerifyForm({ ...verifyForm, evidenceNotes: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-green" disabled={saving === "verifyCapa"}>Save Verification</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "template" ? (
        <QaModal title="Create Configurable Audit Template" icon={<ClipboardCheck size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveTemplate}>
            <div className="qa-form-grid">
              <Field label="Title"><input value={templateForm.title} onChange={(e) => setTemplateForm({ ...templateForm, title: e.target.value })} required /></Field>
              <Field label="Quality Domain"><select value={templateForm.domain} onChange={(e) => setTemplateForm({ ...templateForm, domain: e.target.value })}><option value="PATIENT_SAFETY">Patient Identification &amp; Safety</option><option value="MEDICATION_MANAGEMENT">Medication &amp; MAR</option><option value="SURGICAL_SAFETY">Surgical Safety Checklist</option><option value="DISCHARGE_PROCESS">Discharge Documentation</option></select></Field>
              <Field label="Frequency"><select value={templateForm.frequency} onChange={(e) => setTemplateForm({ ...templateForm, frequency: e.target.value })}><option>MONTHLY</option><option>QUARTERLY</option><option>ANNUAL</option></select></Field>
            </div>
            <Field label="Audit Criteria"><textarea value={templateForm.criteria} onChange={(e) => setTemplateForm({ ...templateForm, criteria: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-blue" disabled={saving === "template"}>Save Audit Template</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "audit" ? (
        <QaModal title="Execute Clinical Quality Audit" icon={<ClipboardCheck size={18} />} tone="purple" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveAudit}>
            <div className="qa-form-grid">
              <Field label="Audit Template (Optional)"><select value={auditForm.templateId} onChange={(e) => setAuditForm({ ...auditForm, templateId: e.target.value })}><option value="">Ad-hoc / Custom Criteria</option>{auditTemplates.map((t) => <option key={t.id} value={t.id}>{t.title} (v{t.version})</option>)}</select></Field>
              <Field label="Re-Audit Baseline (Optional)"><select value={auditForm.previousAuditId} onChange={(e) => setAuditForm({ ...auditForm, previousAuditId: e.target.value })}><option value="">Baseline / Standalone audit</option>{audits.map((a) => <option key={a.id} value={a.id}>{a.auditTitle} ({a.overallCompliancePercent ?? 0}%)</option>)}</select></Field>
              <Field label="Audit Title"><input value={auditForm.auditTitle} onChange={(e) => setAuditForm({ ...auditForm, auditTitle: e.target.value })} required /></Field>
              <Field label="Department"><input value={auditForm.departmentId} onChange={(e) => setAuditForm({ ...auditForm, departmentId: e.target.value })} /></Field>
              <Field label="Sample Size"><input type="number" min="1" value={auditForm.sampleSize} onChange={(e) => setAuditForm({ ...auditForm, sampleSize: e.target.value })} /></Field>
              <Field label="Compliance %"><input type="number" min="0" max="100" value={auditForm.overallCompliancePercent} onChange={(e) => setAuditForm({ ...auditForm, overallCompliancePercent: e.target.value })} /></Field>
              <Field label="Nonconformities Count"><input type="number" min="0" value={auditForm.nonconformitiesCount} onChange={(e) => setAuditForm({ ...auditForm, nonconformitiesCount: e.target.value })} /></Field>
              <Field label="Scheduled Re-Audit Date"><input type="date" value={auditForm.reAuditDate} onChange={(e) => setAuditForm({ ...auditForm, reAuditDate: e.target.value })} /></Field>
            </div>
            <Field label="Standards &amp; Criteria Checked"><textarea value={auditForm.standardOrCriteria} onChange={(e) => setAuditForm({ ...auditForm, standardOrCriteria: e.target.value })} required /></Field>
            <Field label="Recommendations"><textarea value={auditForm.recommendations} onChange={(e) => setAuditForm({ ...auditForm, recommendations: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-purple" disabled={saving === "audit"}>Submit Audit</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "risk" ? (
        <QaModal title="Register Clinical or Operational Risk" icon={<AlertTriangle size={18} />} tone="orange" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveRisk}>
            <div className="qa-form-grid">
              <Field label="Category"><select value={riskForm.category} onChange={(e) => setRiskForm({ ...riskForm, category: e.target.value })}><option value="CLINICAL_SAFETY">Clinical Safety</option><option value="MEDICATION_SAFETY">Medication Safety</option><option value="PATIENT_FALLS">Patient Falls</option><option value="EQUIPMENT_SAFETY">Equipment Safety</option><option value="OPERATIONAL_RISK">Operational Risk</option></select></Field>
              <Field label="Likelihood (1-5)"><input type="number" min="1" max="5" value={riskForm.likelihood} onChange={(e) => setRiskForm({ ...riskForm, likelihood: e.target.value })} /></Field>
              <Field label="Consequence (1-5)"><input type="number" min="1" max="5" value={riskForm.consequence} onChange={(e) => setRiskForm({ ...riskForm, consequence: e.target.value })} /></Field>
              <Field label="Owner"><input value={riskForm.ownerId} onChange={(e) => setRiskForm({ ...riskForm, ownerId: e.target.value })} required /></Field>
            </div>
            <Field label="Risk Title"><textarea value={riskForm.title} onChange={(e) => setRiskForm({ ...riskForm, title: e.target.value })} required /></Field>
            {incidents.length ? (
              <div className="text-xs border rounded p-2">
                <span className="font-semibold block mb-1">Linked Source Safety Incidents (Multi-Select):</span>
                <div className="flex flex-wrap gap-2 max-h-24 overflow-auto">
                  {incidents.slice(0, 12).map((inc) => (
                    <label key={inc.id} className="flex items-center gap-1"><input type="checkbox" checked={riskForm.sourceIncidentIds.includes(inc.id)} onChange={() => setRiskForm({ ...riskForm, sourceIncidentIds: toggleMultiId(riskForm.sourceIncidentIds, inc.id) })} /> {inc.incidentNumber}</label>
                  ))}
                </div>
              </div>
            ) : null}
            <Field label="Existing Controls"><textarea value={riskForm.existingControls} onChange={(e) => setRiskForm({ ...riskForm, existingControls: e.target.value })} /></Field>
            <Field label="Mitigation Plan"><textarea value={riskForm.mitigationPlan} onChange={(e) => setRiskForm({ ...riskForm, mitigationPlan: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-orange" disabled={saving === "risk"}>Register Risk</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "riskReview" ? (
        <QaModal title="Review & Reassess Clinical Risk" icon={<AlertTriangle size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveRiskReview}>
            <div className="qa-form-grid">
              <Field label="Review Decision"><select value={riskReviewForm.decision} onChange={(e) => setRiskReviewForm({ ...riskReviewForm, decision: e.target.value })}><option value="REVIEWED">Reviewed — Keep Active</option><option value="MITIGATED">Mitigated — Residual Reduced</option><option value="ESCALATED">Escalate to Executive Governance</option><option value="ACCEPTED">Risk Accepted (Executive Auth)</option><option value="CLOSED">Close Risk</option></select></Field>
              <Field label="Residual Likelihood (1-5)"><input type="number" min="1" max="5" value={riskReviewForm.residualLikelihood} onChange={(e) => setRiskReviewForm({ ...riskReviewForm, residualLikelihood: e.target.value })} /></Field>
              <Field label="Residual Consequence (1-5)"><input type="number" min="1" max="5" value={riskReviewForm.residualConsequence} onChange={(e) => setRiskReviewForm({ ...riskReviewForm, residualConsequence: e.target.value })} /></Field>
            </div>
            {riskReviewForm.decision === "CLOSED" ? <Field label="Mandatory Closure Justification"><textarea value={riskReviewForm.closureReason} onChange={(e) => setRiskReviewForm({ ...riskReviewForm, closureReason: e.target.value })} required /></Field> : <Field label="Review Notes"><textarea value={riskReviewForm.notes} onChange={(e) => setRiskReviewForm({ ...riskReviewForm, notes: e.target.value })} /></Field>}
            <button type="submit" className="qa-submit is-blue" disabled={saving === "riskReview"}>Save Risk Review</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "meeting" ? (
        <QaModal title="Record Governance Committee Meeting" icon={<FileText size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveMeeting}>
            <div className="qa-form-grid">
              <Field label="Committee"><input value={meetingForm.committeeName} onChange={(e) => setMeetingForm({ ...meetingForm, committeeName: e.target.value })} required /></Field>
              <Field label="Date"><input type="date" value={meetingForm.meetingDate} onChange={(e) => setMeetingForm({ ...meetingForm, meetingDate: e.target.value })} /></Field>
            </div>
            <Field label="Participants"><input value={meetingForm.participants} onChange={(e) => setMeetingForm({ ...meetingForm, participants: e.target.value })} /></Field>
            <Field label="Deliberations"><textarea value={meetingForm.deliberations} onChange={(e) => setMeetingForm({ ...meetingForm, deliberations: e.target.value })} required /></Field>
            <Field label="Governance Decisions"><textarea value={meetingForm.decisions} onChange={(e) => setMeetingForm({ ...meetingForm, decisions: e.target.value })} /></Field>
            {incidents.length || risks.length || audits.length || documents.length ? (
              <div className="text-xs border rounded p-2 space-y-1 max-h-36 overflow-auto">
                {incidents.length ? <div><strong>Linked Incidents:</strong> <span className="flex flex-wrap gap-2">{incidents.slice(0, 8).map((i) => <label key={i.id} className="inline-flex items-center gap-1"><input type="checkbox" checked={meetingForm.linkedIncidents.includes(i.id)} onChange={() => setMeetingForm({ ...meetingForm, linkedIncidents: toggleMultiId(meetingForm.linkedIncidents, i.id) })} />{i.incidentNumber}</label>)}</span></div> : null}
                {risks.length ? <div><strong>Linked Risks:</strong> <span className="flex flex-wrap gap-2">{risks.slice(0, 8).map((r) => <label key={r.id} className="inline-flex items-center gap-1"><input type="checkbox" checked={meetingForm.linkedRisks.includes(r.id)} onChange={() => setMeetingForm({ ...meetingForm, linkedRisks: toggleMultiId(meetingForm.linkedRisks, r.id) })} />{r.riskCode}</label>)}</span></div> : null}
                {audits.length ? <div><strong>Linked Audits:</strong> <span className="flex flex-wrap gap-2">{audits.slice(0, 8).map((a) => <label key={a.id} className="inline-flex items-center gap-1"><input type="checkbox" checked={meetingForm.linkedAudits.includes(a.id)} onChange={() => setMeetingForm({ ...meetingForm, linkedAudits: toggleMultiId(meetingForm.linkedAudits, a.id) })} />{a.auditTitle}</label>)}</span></div> : null}
                {documents.length ? <div><strong>Minutes / Evidence Docs:</strong> <span className="flex flex-wrap gap-2">{documents.slice(0, 8).map((d) => <label key={d.id} className="inline-flex items-center gap-1"><input type="checkbox" checked={meetingForm.evidenceDocIds.includes(d.id)} onChange={() => setMeetingForm({ ...meetingForm, evidenceDocIds: toggleMultiId(meetingForm.evidenceDocIds, d.id) })} />{d.title}</label>)}</span></div> : null}
              </div>
            ) : null}
            <button type="submit" className="qa-submit is-blue" disabled={saving === "meeting"}>Save Committee Record</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "qip" ? (
        <QaModal title="New Quality Improvement Project (QIP)" icon={<TrendingUp size={18} />} tone="green" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveQip}>
            <div className="qa-form-grid">
              <Field label="Project Title"><input value={qipForm.title} onChange={(e) => setQipForm({ ...qipForm, title: e.target.value })} required /></Field>
              <Field label="Methodology"><select value={qipForm.methodology} onChange={(e) => setQipForm({ ...qipForm, methodology: e.target.value })}><option value="PDSA">PDSA Cycle</option><option value="LEAN">Lean Process Redesign</option><option value="STRUCTURED_QI">Structured QI</option></select></Field>
              <Field label="Baseline Value"><input type="number" step="0.1" value={qipForm.baselineValue} onChange={(e) => setQipForm({ ...qipForm, baselineValue: e.target.value })} /></Field>
              <Field label="Target Value"><input type="number" step="0.1" value={qipForm.targetValue} onChange={(e) => setQipForm({ ...qipForm, targetValue: e.target.value })} /></Field>
            </div>
            <Field label="Improvement Objective"><textarea value={qipForm.objective} onChange={(e) => setQipForm({ ...qipForm, objective: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-green" disabled={saving === "qip"}>Create QIP Project</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "indicator" ? (
        <QaModal title="Define Configurable Quality Indicator" icon={<BarChart3 size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveIndicator}>
            <div className="qa-form-grid">
              <Field label="Indicator Name"><input value={indicatorForm.name} onChange={(e) => setIndicatorForm({ ...indicatorForm, name: e.target.value })} required /></Field>
              <Field label="Category"><input value={indicatorForm.category} onChange={(e) => setIndicatorForm({ ...indicatorForm, category: e.target.value })} /></Field>
              <Field label="Target"><input type="number" step="0.1" value={indicatorForm.targetValue} onChange={(e) => setIndicatorForm({ ...indicatorForm, targetValue: e.target.value })} /></Field>
              <Field label="Direction"><select value={indicatorForm.benchmarkDirection} onChange={(e) => setIndicatorForm({ ...indicatorForm, benchmarkDirection: e.target.value })}><option value="HIGHER_BETTER">Higher is Better</option><option value="LOWER_BETTER">Lower is Better</option></select></Field>
            </div>
            <Field label="Numerator Formula Spec"><input value={indicatorForm.numeratorSpec} onChange={(e) => setIndicatorForm({ ...indicatorForm, numeratorSpec: e.target.value })} required /></Field>
            <Field label="Denominator Formula Spec"><input value={indicatorForm.denominatorSpec} onChange={(e) => setIndicatorForm({ ...indicatorForm, denominatorSpec: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-blue" disabled={saving === "indicator"}>Save Indicator Draft</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "measure" ? (
        <QaModal title="Record Quality Indicator Measurement" icon={<BarChart3 size={18} />} tone="green" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveMeasurement}>
            <div className="qa-form-grid">
              <Field label="Period (YYYY-MM)"><input value={measureForm.periodLabel} onChange={(e) => setMeasureForm({ ...measureForm, periodLabel: e.target.value })} required /></Field>
              <Field label="Numerator (Blank if No Data)"><input type="number" step="0.1" value={measureForm.numeratorValue} onChange={(e) => setMeasureForm({ ...measureForm, numeratorValue: e.target.value })} /></Field>
              <Field label="Denominator"><input type="number" step="0.1" value={measureForm.denominatorValue} onChange={(e) => setMeasureForm({ ...measureForm, denominatorValue: e.target.value })} /></Field>
            </div>
            <Field label="Notes"><textarea value={measureForm.notes} onChange={(e) => setMeasureForm({ ...measureForm, notes: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-green" disabled={saving === "measure"}>Record Measurement</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "standard" ? (
        <QaModal title="KQMH Standard Assessment" icon={<ShieldCheck size={18} />} tone="green" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveStandard}>
            <div className="qa-form-grid">
              <Field label="Code"><input value={standardForm.standardCode} onChange={(e) => setStandardForm({ ...standardForm, standardCode: e.target.value })} required /></Field>
              <Field label="Domain"><input value={standardForm.domain} onChange={(e) => setStandardForm({ ...standardForm, domain: e.target.value })} /></Field>
              <Field label="Status"><select value={standardForm.complianceStatus} onChange={(e) => setStandardForm({ ...standardForm, complianceStatus: e.target.value })}><option>COMPLIANT</option><option>PARTIAL</option><option>NON_COMPLIANT</option><option>NOT_ASSESSED</option></select></Field>
            </div>
            <Field label="Description"><textarea value={standardForm.standardDescription} onChange={(e) => setStandardForm({ ...standardForm, standardDescription: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-green" disabled={saving === "standard"}>Save Standard</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "feedbackLink" ? (
        <QaModal title="Link Patient Complaint to Quality Governance" icon={<FileText size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveFeedbackLink}>
            <Field label="Feedback / Complaint ID"><select value={feedbackLinkForm.feedbackId} onChange={(e) => setFeedbackLinkForm({ ...feedbackLinkForm, feedbackId: e.target.value })} required><option value="">Select authoritative feedback record</option>{(feedbackData?.responses || []).map((r: any) => <option key={r.id} value={r.id}>{r.feedbackType} — {String(r.comments || r.id).slice(0, 60)}</option>)}</select></Field>
            <Field label="Classification Kind"><select value={feedbackLinkForm.recordKind} onChange={(e) => setFeedbackLinkForm({ ...feedbackLinkForm, recordKind: e.target.value })}><option value="COMPLAINT">Patient Complaint</option><option value="SAFETY_INCIDENT">Patient Safety Incident</option><option value="ADVERSE_EVENT">Clinical Adverse Event</option><option value="SUGGESTION">Service Suggestion</option></select></Field>
            <Field label="Link to Incident ID (Optional)"><input value={feedbackLinkForm.incidentId} onChange={(e) => setFeedbackLinkForm({ ...feedbackLinkForm, incidentId: e.target.value })} /></Field>
            <Field label="Notes"><textarea value={feedbackLinkForm.notes} onChange={(e) => setFeedbackLinkForm({ ...feedbackLinkForm, notes: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-blue" disabled={saving === "fbLink"}>Link Record</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "taxonomy" ? (
        <QaModal title="Taxonomy & Institutional Escalation Rules" icon={<Settings size={18} />} tone="blue" onClose={() => setModal("")}>
          <div className="qa-form space-y-3">
            <p className="text-xs text-slate-600">Current Version: <b>{taxonomy?.version || "1.0"}</b> | Anonymous Reports Permitted: <b>{taxonomy?.allowAnonymousReports ? "Yes" : "No (Confidential Only)"}</b></p>
            <Field label="Add Institutional Incident Category">
              <div className="flex gap-2">
                <input value={taxCategoryInput} onChange={(e) => setTaxCategoryInput(e.target.value)} placeholder="e.g. Restraint Safety / Cold Chain" />
                <button type="button" className="qa-action-btn is-blue" onClick={() => {
                  const label = taxCategoryInput.trim();
                  if (!label) return;
                  const code = label.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
                  const nextCategories = [...(taxonomy?.categories || []), { code, label, subtypes: ["General"] }];
                  setTaxCategoryInput("");
                  void runAction("tax-cat", api.post("/quality-assurance/taxonomy", { version: taxonomy?.version || "1.2", categories: nextCategories }), `Added category ${label}.`, false);
                }}>Add</button>
              </div>
            </Field>
            <div className="flex gap-2">
              <button type="button" className="qa-action-btn is-blue" onClick={() => void runAction("tax-toggle", api.post("/quality-assurance/taxonomy", { version: taxonomy?.version || "1.1", allowAnonymousReports: !taxonomy?.allowAnonymousReports }), "Taxonomy settings updated.", false)}>
                Toggle Anonymous Reporting Policy
              </button>
            </div>
          </div>
        </QaModal>
      ) : null}

      {modal === "externalReport" ? (
        <QaModal title="Record External Statutory Incident Submission" icon={<FileText size={18} />} tone="orange" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveExternalReport}>
            <Field label="Designated Regulatory / External Body"><input value={externalReportForm.authorityName} onChange={(e) => setExternalReportForm({ ...externalReportForm, authorityName: e.target.value })} required /></Field>
            <Field label="Official Submission Reference"><input value={externalReportForm.externalReportRef} onChange={(e) => setExternalReportForm({ ...externalReportForm, externalReportRef: e.target.value })} placeholder="e.g. MOH-PSI-2026-019" required /></Field>
            <Field label="Submission Summary"><textarea value={externalReportForm.narrative} onChange={(e) => setExternalReportForm({ ...externalReportForm, narrative: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-orange" disabled={saving === "extReport"}>Log Statutory Submission</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "rcaEdit" ? (
        <QaModal title="Edit Investigation & System Contributing Factors" icon={<FileSearch size={18} />} tone="orange" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveRcaEdit}>
            <div className="qa-form-grid">
              <Field label="Method"><select value={rcaEditForm.methodType} onChange={(e) => setRcaEditForm({ ...rcaEditForm, methodType: e.target.value })}><option value="FIVE_WHYS">Five Whys</option><option value="FISHBONE">Fishbone (Ishikawa)</option><option value="CONTRIBUTING_FACTORS">Contributing Factors Analysis</option><option value="STRUCTURED_REVIEW">Structured Review</option></select></Field>
              <Field label="Revision Summary"><input value={rcaEditForm.changeReason} onChange={(e) => setRcaEditForm({ ...rcaEditForm, changeReason: e.target.value })} required /></Field>
            </div>
            <Field label="Problem Statement"><textarea value={rcaEditForm.problemStatement} onChange={(e) => setRcaEditForm({ ...rcaEditForm, problemStatement: e.target.value })} /></Field>
            <Field label="Contributing Factors (JSON)"><textarea className="qa-code-area" value={rcaEditForm.contributingFactors} onChange={(e) => setRcaEditForm({ ...rcaEditForm, contributingFactors: e.target.value })} /></Field>
            <Field label="Root Causes"><textarea value={rcaEditForm.rootCauses} onChange={(e) => setRcaEditForm({ ...rcaEditForm, rootCauses: e.target.value })} required /></Field>
            <Field label="Lessons Learned"><textarea value={rcaEditForm.lessonsLearned} onChange={(e) => setRcaEditForm({ ...rcaEditForm, lessonsLearned: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-orange" disabled={saving === "rcaEdit"}>Save Revision &amp; Version Snapshot</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "qipMeasure" ? (
        <QaModal title="Log QIP / PDSA Cycle Measurement" icon={<TrendingUp size={18} />} tone="green" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={saveQipMeasurement}>
            <div className="qa-form-grid">
              <Field label="Period (YYYY-MM)"><input value={qipMeasureForm.periodLabel} onChange={(e) => setQipMeasureForm({ ...qipMeasureForm, periodLabel: e.target.value })} required /></Field>
              <Field label="Measured Value"><input type="number" step="0.1" value={qipMeasureForm.value} onChange={(e) => setQipMeasureForm({ ...qipMeasureForm, value: e.target.value })} required /></Field>
            </div>
            <Field label="PDSA Observation / Study Notes"><textarea value={qipMeasureForm.notes} onChange={(e) => setQipMeasureForm({ ...qipMeasureForm, notes: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-green" disabled={saving === "qipMeasure"}>Save QIP Measurement</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "amend" ? (
        <QaModal title="Auditable Incident Amendment" icon={<FileText size={18} />} tone="orange" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={(e) => { e.preventDefault(); void runAction("amend", api.patch(`/quality-assurance/incidents/${amendForm.incidentId}/amend`, amendForm), "Incident amended with immutable history snapshot."); }}>
            <Field label="Amendment Reason (Mandatory)"><input value={amendForm.reason} onChange={(e) => setAmendForm({ ...amendForm, reason: e.target.value })} required /></Field>
            <Field label="Updated Location"><input value={amendForm.location} onChange={(e) => setAmendForm({ ...amendForm, location: e.target.value })} /></Field>
            <Field label="Amended Description"><textarea value={amendForm.description} onChange={(e) => setAmendForm({ ...amendForm, description: e.target.value })} required /></Field>
            <Field label="Immediate Actions"><textarea value={amendForm.immediateActions} onChange={(e) => setAmendForm({ ...amendForm, immediateActions: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-orange" disabled={saving === "amend"}>Save Auditable Amendment</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "duplicate" ? (
        <QaModal title="Link Related / Mark Duplicate Incident" icon={<FileText size={18} />} tone="blue" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={(e) => { e.preventDefault(); void runAction("dup", api.post(`/quality-assurance/incidents/${dupForm.incidentId}/link-duplicate`, dupForm), "Incident linkage recorded."); }}>
            <Field label="Target Incident"><select value={dupForm.targetIncidentId} onChange={(e) => setDupForm({ ...dupForm, targetIncidentId: e.target.value })} required><option value="">Select primary / related incident</option>{incidents.filter((i) => i.id !== dupForm.incidentId).map((i) => <option key={i.id} value={i.id}>{i.incidentNumber} — {i.categoryCode || i.incidentType}</option>)}</select></Field>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={dupForm.markAsDuplicate} onChange={(e) => setDupForm({ ...dupForm, markAsDuplicate: e.target.checked })} /> Mark selected incident status as DUPLICATE</label>
            <Field label="Justification"><textarea value={dupForm.reason} onChange={(e) => setDupForm({ ...dupForm, reason: e.target.value })} required /></Field>
            <button type="submit" className="qa-submit is-blue" disabled={saving === "dup"}>Link Incident</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "pdsa" ? (
        <QaModal title="Log PDSA Improvement Cycle" icon={<TrendingUp size={18} />} tone="green" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={(e) => { e.preventDefault(); void runAction("pdsa", api.post(`/quality-assurance/qip/${pdsaForm.projectId}/pdsa`, pdsaForm), "PDSA cycle logged."); }}>
            <Field label="Plan (Hypothesis & Change Idea)"><textarea value={pdsaForm.plan} onChange={(e) => setPdsaForm({ ...pdsaForm, plan: e.target.value })} required /></Field>
            <Field label="Do (Execution & Observations)"><textarea value={pdsaForm.doAction} onChange={(e) => setPdsaForm({ ...pdsaForm, doAction: e.target.value })} required /></Field>
            <Field label="Study (Data Analysis & Learning)"><textarea value={pdsaForm.studyFindings} onChange={(e) => setPdsaForm({ ...pdsaForm, studyFindings: e.target.value })} /></Field>
            <div className="qa-form-grid">
              <Field label="Act Decision"><select value={pdsaForm.actDecision} onChange={(e) => setPdsaForm({ ...pdsaForm, actDecision: e.target.value })}><option value="ADOPT">Adopt</option><option value="ADAPT">Adapt</option><option value="ABANDON">Abandon</option></select></Field>
              <Field label="Outcome Measure"><input value={pdsaForm.outcomeMeasure} onChange={(e) => setPdsaForm({ ...pdsaForm, outcomeMeasure: e.target.value })} /></Field>
            </div>
            <button type="submit" className="qa-submit is-green" disabled={saving === "pdsa"}>Save PDSA Cycle</button>
          </form>
        </QaModal>
      ) : null}

      {modal === "mm" ? (
        <QaModal title="Open Mortality & Morbidity (M&M) Review" icon={<ShieldAlert size={18} />} tone="orange" onClose={() => setModal("")}>
          <form className="qa-form" onSubmit={(e) => { e.preventDefault(); void runAction("mm", api.post("/quality-assurance/mortality-reviews", mmForm), "Mortality & Morbidity review opened."); }}>
            <div className="qa-form-grid">
              <Field label="Patient (Optional)"><select value={mmForm.patientId} onChange={(e) => setMmForm({ ...mmForm, patientId: e.target.value })}><option value="">Select patient...</option>{patients.map((p) => <option key={p.id} value={p.id}>{patientName(p)}</option>)}</select></Field>
              <Field label="Outcome Category"><select value={mmForm.outcomeCategory} onChange={(e) => setMmForm({ ...mmForm, outcomeCategory: e.target.value })}><option value="CLINICAL_REVIEW">Clinical Governance Review</option><option value="MATERNAL_MORBIDITY">Maternal / Neonatal Review</option><option value="PERIOPERATIVE">Perioperative Review</option><option value="UNEXPECTED_COMPLICATION">Unexpected Complication</option></select></Field>
            </div>
            <Field label="Clinical Summary (Non-Punitive Review)"><textarea value={mmForm.caseSummary} onChange={(e) => setMmForm({ ...mmForm, caseSummary: e.target.value })} required /></Field>
            <Field label="Learning & Recommendations"><textarea value={mmForm.recommendations} onChange={(e) => setMmForm({ ...mmForm, recommendations: e.target.value })} /></Field>
            <button type="submit" className="qa-submit is-orange" disabled={saving === "mm"}>Open M&amp;M Review</button>
          </form>
        </QaModal>
      ) : null}

      {selectedRecord ? (
        <QaModal title={selectedRecordTitle} icon={<FileCheck2 size={18} />} tone="blue" onClose={() => setSelectedRecord(null)}>
          <div className="qa-record-detail">
            <pre className="text-xs bg-slate-50 p-3 rounded max-h-96 overflow-auto">{JSON.stringify(selectedRecord, null, 2)}</pre>
          </div>
        </QaModal>
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="qa-field"><span>{label}</span>{children}</label>;
}

function QaInfo({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  return (
    <div className="qa-info-card">
      <h3>{title}</h3>
      {rows.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
  );
}

function DataPanel({ id, title, expanded, onToggle, children }: { id: string; title: string; expanded: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className={`qa-data-panel qa-table-${id} ${expanded ? "is-expanded" : ""}`}>
      <div className="qa-data-panel-header"><h3>{title}</h3><button type="button" className="qa-table-expand-btn" onClick={onToggle} aria-label={expanded ? `Collapse ${title} table` : `Expand ${title} table`}>{expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button></div>
      <div className="pv-table-wrap">{children}</div>
    </section>
  );
}

function QaModal({ title, icon, tone, onClose, onStageChange, children }: { title: string; icon: ReactNode; tone: string; onClose: () => void; onStageChange?: (stage: string) => void; children: ReactNode }) {
  void icon;
  const stageKey =
    title.includes("Report Patient Safety") ? "incident"
      : title.includes("Classify") ? "classify"
      : title.includes("Escalation") ? "escalate"
      : title.includes("Review, Approve") ? "rcaReview"
      : title.includes("Edit Investigation") ? "rcaEdit"
      : title.includes("Investigation") ? "rca"
      : title.includes("Verification") ? "verifyCapa"
      : title.includes("CAPA") ? "action"
      : title.includes("Template") ? "template"
      : title.includes("Execute Clinical Quality") ? "audit"
      : title.includes("Register Clinical") ? "risk"
      : title.includes("Reassess") ? "riskReview"
      : title.includes("Meeting") ? "meeting"
      : title.includes("PDSA") ? "qipMeasure"
      : title.includes("QIP") ? "qip"
      : title.includes("Define Configurable") ? "indicator"
      : title.includes("Measurement") ? "measure"
      : title.includes("KQMH") ? "standard"
      : title.includes("Complaint") ? "feedbackLink"
      : title.includes("Taxonomy") ? "taxonomy"
      : title.includes("Statutory") ? "externalReport"
      : title.includes("M&M") ? "mm"
      : "detail";
  const chipTone = tone === "red" ? "bad" : tone === "orange" ? "warn" : "ok";
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Quality Assurance"
      moduleSubtitle="Patient safety & governance"
      stages={[
        { key: "incident", title: "Incident", subtitle: "Report & log" },
        { key: "classify", title: "Classify", subtitle: "Severity & harm" },
        { key: "escalate", title: "Escalate", subtitle: "Leadership alert" },
        { key: "rca", title: "RCA / Inv.", subtitle: "Root cause" },
        { key: "action", title: "CAPA Action", subtitle: "Assign & track" },
        { key: "verifyCapa", title: "Verify CAPA", subtitle: "Effectiveness" },
        { key: "risk", title: "Risk Register", subtitle: "Likelihood × impact" },
        { key: "audit", title: "Quality Audit", subtitle: "Checklist run" },
        { key: "meeting", title: "Governance", subtitle: "Committee log" },
        { key: "qip", title: "QIP / PDSA", subtitle: "Improvement" },
        { key: "indicator", title: "Indicators", subtitle: "KPI & KQMH" },
        { key: "mm", title: "M&M Review", subtitle: "Peer review" },
      ]}
      activeStage={stageKey}
      onStageChange={onStageChange}
      heading={title}
      description="Complete the quality governance details below before saving."
      banner={{ label: "QUALITY & SAFETY", title, chip: tone === "red" ? "URGENT" : "ACTIVE", chipTone }}
      hideFooter
    >
      {children}
    </StagedFormModal>
  );
}
