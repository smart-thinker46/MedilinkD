import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { hmisConfirm, hmisPrompt } from "../components/workspace/ConfirmDialogProvider";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { useLiveRefresh } from "../lib/liveRefresh";
import { StagedFormModal, StagedFormPanel } from "../components/workspace/StagedFormModal";

import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowLeft,
  Bot,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  FlaskConical,
  HeartPulse,
  PenTool,
  Pill,
  PlusCircle,
  Printer,
  Radio,
  Save,
  Search,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { SimpleModulePlaceholder } from "../components/layout/SimpleModulePlaceholder";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { api } from "../lib/api";
import { PrescriptionForm } from "../components/clinical/PrescriptionForm";
import { LabRequestForm } from "../components/clinical/LabRequestForm";
import { AdmissionForm } from "../components/clinical/AdmissionForm";

type TabKey = "timeline" | "notes" | "documents" | "forms" | "consent" | "orders" | "vitals" | "ai";

const NOTE_TEMPLATES = [
  {
    id: "general",
    name: "General OPD Review",
    chiefComplaint: "",
    history: "History of presenting illness:\nPast medical history:\nMedication history:\nSocial history:",
    examination: "General condition:\nCardiovascular:\nRespiratory:\nAbdomen:\nNeurological:",
    assessment: "",
    plan: "Investigations:\nTreatment:\nPatient education:\nFollow-up:",
  },
  {
    id: "hypertension",
    name: "Hypertension Review",
    chiefComplaint: "Hypertension follow-up",
    history: "BP control since last visit:\nMedication adherence:\nSymptoms: headache, chest pain, dyspnoea, visual symptoms:\nLifestyle review:",
    examination: "BP both arms:\nPulse:\nCardiovascular exam:\nFundoscopy if indicated:\nPeripheral oedema:",
    assessment: "Hypertension review",
    plan: "Continue/adjust antihypertensives:\nRenal function/electrolytes:\nLifestyle counselling:\nReview interval:",
  },
  {
    id: "wound",
    name: "Wound Care Note",
    chiefComplaint: "Wound review",
    history: "Wound site:\nPain/discharge/odour:\nDressing history:\nSystemic symptoms:",
    examination: "Size:\nDepth:\nExudate:\nSurrounding skin:\nSigns of infection:",
    assessment: "Wound review",
    plan: "Dressing plan:\nAntibiotics if indicated:\nOffloading/elevation:\nNext review:",
  },
];

const ICD_HINTS = [
  { code: "I50.0", label: "Congestive heart failure", terms: ["raised jvp", "leg swelling", "dyspnoea", "orthopnoea", "heart failure"] },
  { code: "J18.9", label: "Pneumonia, unspecified", terms: ["pneumonia", "productive cough", "fever", "crepitations", "consolidation"] },
  { code: "E11.9", label: "Type 2 diabetes mellitus without complications", terms: ["diabetes", "hba1c", "hyperglycaemia", "polyuria"] },
  { code: "I10", label: "Essential hypertension", terms: ["hypertension", "high blood pressure", "bp"] },
  { code: "N39.0", label: "Urinary tract infection", terms: ["dysuria", "urinary frequency", "suprapubic", "uti"] },
];

const emptyNote = {
  chiefComplaint: "",
  history: "",
  examination: "",
  assessment: "",
  plan: "",
  diagnosisLabel: "",
  icd10: "",
  addToProblemList: false,
  temperature: "",
  bloodPressure: "",
  pulseRate: "",
  respiratoryRate: "",
  oxygenSaturation: "",
  weight: "",
  height: "",
  painScore: "",
};

const formatDate = (value?: string) => {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleString();
};

const fullName = (patient: any) =>
  String(patient?.fullName || [patient?.firstName, patient?.lastName].filter(Boolean).join(" ") || "Unknown patient");

const splitList = (value?: string | null) =>
  String(value || "")
    .split(/;|,|\n/g)
    .map((item) => item.trim())
    .filter(Boolean);

const vitalValue = (row: any, key: string) => {
  if (key === "bp") return Number(row?.bpSystolic || 0);
  if (key === "spo2") return Number(row?.spo2Percent || row?.oxygenSaturation || 0);
  if (key === "temp") return Number(row?.temperatureC || row?.temperature || 0);
  if (key === "pulse") return Number(row?.pulseBpm || row?.heartRate || row?.pulseRate || 0);
  if (key === "weight") return Number(row?.weightKg || row?.weight || 0);
  return 0;
};

const vitalSeverity = (key: string, value: number) => {
  if (!value) return "normal";
  if (key === "spo2" && value < 90) return "critical";
  if (key === "temp" && (value >= 39 || value < 35)) return "critical";
  if (key === "bp" && value >= 180) return "critical";
  if (key === "pulse" && (value >= 130 || value < 45)) return "critical";
  if (key === "spo2" && value < 94) return "abnormal";
  if (key === "temp" && (value >= 37.8 || value < 36)) return "abnormal";
  if (key === "bp" && value >= 140) return "abnormal";
  if (key === "pulse" && (value >= 100 || value < 60)) return "abnormal";
  return "normal";
};

function EhrPatientDetail({
  patientId,
  initialTab,
  onTabChange,
  onBack,
}: {
  patientId: string;
  initialTab?: TabKey;
  onTabChange?: (tab: TabKey) => void;
  onBack: () => void;
}) {
  const [patient, setPatient] = useState<any>(null);
  const [timelineBundle, setTimelineBundle] = useState<any>({});
  const [timeline, setTimeline] = useState<any[]>([]);
  const [centralOrders, setCentralOrders] = useState<any[]>([]);
  const [movementTimeline, setMovementTimeline] = useState<any[]>([]);
  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [vitals, setVitals] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab || "timeline");
  const { inWorkspace } = useWorkspaceShell();

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useWorkspaceSectionSync<TabKey>({
    moduleId: 6,
    validTabs: ["timeline", "notes", "documents", "forms", "consent", "orders", "vitals", "ai"],
    onTab: (next) => {
      setActiveTab(next);
      onTabChange?.(next);
      if (next !== "forms") setShowFormBuilder(false);
    },
    onOverview: () => {
      setActiveTab("timeline");
      onTabChange?.("timeline");
      setShowFormBuilder(false);
    },
  });
  const [timelineTypeFilter, setTimelineTypeFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [templateId, setTemplateId] = useState("general");
  const [note, setNote] = useState({ ...emptyNote });
  const [savingNote, setSavingNote] = useState(false);
  const [activeVisitId, setActiveVisitId] = useState("");
  const [visitVersions, setVisitVersions] = useState<any[]>([]);
  const [finalizingVisit, setFinalizingVisit] = useState(false);
  const [amendingNote, setAmendingNote] = useState(false);
  const [radiology, setRadiology] = useState({ procedureName: "", urgency: "ROUTINE", notes: "" });
  const [savingRadiology, setSavingRadiology] = useState(false);
  const [acceptedAiCode, setAcceptedAiCode] = useState("");
  const [timelineSearch, setTimelineSearch] = useState("");

  // Structured Clinical Documents State
  const [clinicalDocForm, setClinicalDocForm] = useState({
    documentType: "PROGRESS_NOTE",
    title: "",
    content: "",
    status: "DRAFT",
  });

  // Patient Documents Upload & Preview State
  const [docUpload, setDocUpload] = useState({
    documentType: "External Investigation Report",
    title: "",
    department: "OPD",
    accessLevel: "CLINICAL",
    fileName: "",
    mimeType: "application/pdf",
    fileSizeBytes: "",
    fileContentBase64: "",
    ocrText: "",
    idempotencyKey: "",
  });
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const previewUrlRef = useRef("");

  // Dynamic Forms State
  const [formTemplates, setFormTemplates] = useState<any[]>([]);
  const [selectedFormTplId, setSelectedFormTplId] = useState("");
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [showFormBuilder, setShowFormBuilder] = useState(false);
  const [builderForm, setBuilderForm] = useState({
    specialty: "OPD",
    category: "OPD Forms",
    title: "",
    fieldsJson: JSON.stringify(
      [
        { key: "chiefConcern", label: "Primary Concern", type: "text", required: true },
        { key: "severityScore", label: "Severity (1-10)", type: "number", required: true, validation: { min: 1, max: 10 } },
        { key: "followUpRequired", label: "Follow-up Required?", type: "select", options: ["YES", "NO"], required: true },
        { key: "followUpDays", label: "Follow-up Interval (days)", type: "number", visibleWhen: { field: "followUpRequired", equals: "YES" } },
      ],
      null,
      2,
    ),
  });

  // Consent Capture State
  const [consentForm, setConsentForm] = useState({
    consentType: "PROCEDURE_SPECIFIC_CONSENT",
    sourceModule: "CLINICAL",
    consentGivenBy: "",
    relationshipToPatient: "SELF",
    witnessName: "",
    patientSignature: "",
    witnessSignature: "",
    decision: "CONSENTED",
    notes: "",
  });

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const fetchPatientData = async () => {
    setLoading(true);
    try {
      const [patientRes, timelineRes, vitalsRes, orderRes, movementRes, locationRes, tplRes] = await Promise.all([
        api.get(`/patients/${patientId}`),
        api.get(`/medical-records/patient/${patientId}/timeline`).catch(() => ({ data: { timeline: [] } })),
        api.get(`/vitals/patient/${patientId}`).catch(() => ({ data: [] })),
        api.get(`/orchestration/orders`, { params: { patientId, limit: 200 } }).catch(() => ({ data: { data: [] } })),
        api.get(`/orchestration/movements/patient/${patientId}/timeline`).catch(() => ({ data: { data: [] } })),
        api.get(`/orchestration/movements/patient/${patientId}/location`).catch(() => ({ data: null })),
        api.get(`/specialty-forms`, { params: { active: "true" } }).catch(() => ({ data: [] })),
      ]);
      setPatient(patientRes.data);
      const bundle = timelineRes.data || {};
      setTimelineBundle(bundle);
      const rows = Array.isArray(bundle?.timeline) ? bundle.timeline : [];
      setTimeline(rows);
      setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
      setCentralOrders(Array.isArray(orderRes.data?.data) ? orderRes.data.data : Array.isArray(orderRes.data) ? orderRes.data : []);
      setMovementTimeline(Array.isArray(movementRes.data?.data) ? movementRes.data.data : []);
      setCurrentLocation(locationRes.data || null);
      const tpls = Array.isArray(tplRes.data) ? tplRes.data : [];
      setFormTemplates(tpls);
      if (tpls[0]?.id && !selectedFormTplId) setSelectedFormTplId(tpls[0].id);
      setActiveVisitId((current) => (current && rows.some((row: any) => row.id === current) ? current : rows[0]?.id || ""));
    } catch (err: any) {
      setNotice(`Failed to load EMR: ${err?.response?.data?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (patientId) void fetchPatientData();
  }, [patientId]);

  useLiveRefresh(() => void fetchPatientData(), { enabled: Boolean(patientId), intervalMs: 30000 });

  const currentVisitId = activeVisitId || timeline[0]?.id || "";

  useEffect(() => {
    if (!currentVisitId) {
      setVisitVersions([]);
      return;
    }
    let active = true;
    void api
      .get(`/medical-records/visit/${currentVisitId}/versions`)
      .then((response) => {
        if (active) setVisitVersions(Array.isArray(response.data?.versions) ? response.data.versions : []);
      })
      .catch(() => {
        if (active) setVisitVersions([]);
      });
    return () => {
      active = false;
    };
  }, [currentVisitId]);

  const allergies = useMemo(() => {
    const structured = (timelineBundle?.activeAllergies || []).map((a: any) => `${a.allergenName} (${a.severity})`);
    return Array.from(new Set([...structured, ...splitList(patient?.allergies)]));
  }, [patient?.allergies, timelineBundle]);

  const chronicProfileProblems = splitList(patient?.chronicConditions);

  const problemList = useMemo(() => {
    const map = new Map<string, any>();
    chronicProfileProblems.forEach((label) => map.set(label.toLowerCase(), { label, status: "ACTIVE", source: "Patient profile" }));
    timeline.forEach((visit) => {
      (visit.diagnoses || []).forEach((diagnosis: any) => {
        if (diagnosis?.chronic) {
          const label = diagnosis.label || diagnosis.name || diagnosis.code;
          if (label) map.set(String(label).toLowerCase(), { label, code: diagnosis.code, status: "ACTIVE", source: formatDate(visit.visitDate) });
        }
      });
    });
    return Array.from(map.values());
  }, [timeline, patient?.chronicConditions]);

  const activeMedications = useMemo(() => {
    const meds = new Set<string>();
    timeline.forEach((visit) => {
      (visit.orders?.prescriptions || []).forEach((row: any) => {
        if (String(row.status || "").toUpperCase() !== "CANCELLED" && row.medication) meds.add(row.medication);
      });
    });
    return Array.from(meds);
  }, [timeline]);

  const orders = useMemo(() => {
    const rows: any[] = [];
    timeline.forEach((visit) => {
      (visit.orders?.lab || []).forEach((order: any) => rows.push({ ...order, type: "Lab", visitDate: visit.visitDate }));
      (visit.orders?.radiology || []).forEach((order: any) => rows.push({ ...order, type: "Radiology", visitDate: visit.visitDate }));
      (visit.orders?.prescriptions || []).forEach((order: any) => rows.push({ ...order, type: "Prescription", name: order.medication, visitDate: visit.visitDate }));
    });
    centralOrders.forEach((order) =>
      rows.push({
        ...order,
        id: order.id,
        type: order.orderType || "Clinical order",
        name: order.orderNumber || order.destinationModule || order.orderType,
        status: order.status,
        createdAt: order.orderedAt,
        central: true,
      }),
    );
    return rows.sort((a, b) => new Date(b.createdAt || b.visitDate || 0).getTime() - new Date(a.createdAt || a.visitDate || 0).getTime());
  }, [timeline, centralOrders]);

  const criticalResults = useMemo(
    () =>
      centralOrders.flatMap((order) =>
        (order.results || [])
          .filter((result: any) => result.critical && !(order.acknowledgements || []).some((ack: any) => ack.resultId === result.id))
          .map((result: any) => ({ order, result })),
      ),
    [centralOrders],
  );

  // Unified Cross-Module Timeline Events (reusing authoritative references)
  const timelineEvents = useMemo(() => {
    const events: any[] = [];
    timeline.forEach((visit) => {
      events.push({
        type: "Visit",
        title: `${visit.visitType || "Visit"} encounter`,
        date: visit.visitDate,
        description: visit.soap?.chiefComplaint || visit.status || "Clinical encounter",
      });
      if (visit.soap?.history || visit.soap?.assessment || visit.soap?.plan) {
        events.push({
          type: "Note",
          title: "Encounter SOAP Clinical Note",
          date: visit.visitDate,
          description: [visit.soap?.history, visit.soap?.examination, visit.soap?.assessment, visit.soap?.plan].filter(Boolean).join("\n\n"),
        });
      }
      (visit.diagnoses || []).forEach((diagnosis: any) =>
        events.push({
          type: "Diagnosis",
          title: diagnosis.code ? `${diagnosis.code} - ${diagnosis.label}` : diagnosis.label,
          date: visit.visitDate,
          description: diagnosis.chronic ? "Added to problem list" : diagnosis.type || "Encounter diagnosis",
        }),
      );
      (visit.vitals || []).forEach((row: any) =>
        events.push({
          type: "Vitals",
          title: "Vital signs recorded",
          date: row.recordedAt,
          description: `BP ${row.bpSystolic || "-"}/${row.bpDiastolic || "-"} · HR ${row.pulseBpm || row.heartRate || "-"} · SpO2 ${row.spo2Percent || row.oxygenSaturation || "-"}% · Temp ${row.temperatureC || row.temperature || "-"}C`,
        }),
      );
      (visit.nursingNotes || []).forEach((n: any) =>
        events.push({
          type: "Nursing",
          title: `Nursing Note${n.nurseName ? ` · ${n.nurseName}` : ""}`,
          date: n.recordedAt,
          description: n.note,
        }),
      );
      (visit.medicationAdministrations || []).forEach((m: any) =>
        events.push({
          type: "MAR",
          title: `Medication Admin: ${m.medication || "Drug"}`,
          date: m.administeredAt,
          description: m.notes || "Administered",
        }),
      );
      (visit.orders?.lab || []).forEach((row: any) =>
        events.push({ type: "Lab", title: row.name, date: row.createdAt, description: `Status: ${row.status}${row.resultCount ? ` · ${row.resultCount} result(s)` : ""}` }),
      );
      (visit.orders?.radiology || []).forEach((row: any) =>
        events.push({ type: "Radiology", title: row.name, date: row.createdAt, description: `Status: ${row.status}${row.reportCount ? ` · ${row.reportCount} report(s)` : ""}` }),
      );
      (visit.orders?.prescriptions || []).forEach((row: any) =>
        events.push({ type: "Prescription", title: row.medication, date: row.createdAt, description: `${row.dosage || ""} ${row.frequency || ""} · ${row.status || "PENDING"}` }),
      );
      (visit.otProcedures || []).forEach((ot: any) =>
        events.push({ type: "Operative", title: `OT: ${ot.procedure}`, date: ot.scheduledDate, description: `Theatre status: ${ot.status}` }),
      );
    });

    (timelineBundle?.clinicalDocuments || []).forEach((doc: any) =>
      events.push({
        type: "ClinicalDoc",
        title: `${doc.title} [${doc.status}] v${doc.currentVersion || 1}`,
        date: doc.createdAt,
        description: `${doc.documentType} · By ${doc.authorName}: ${doc.content?.slice(0, 180)}`,
      }),
    );
    (timelineBundle?.documents || []).forEach((doc: any) =>
      events.push({
        type: "Document",
        title: `Uploaded: ${doc.title} (${doc.documentType})`,
        date: doc.uploadedAt,
        description: `v${doc.version} · ${doc.accessLevel} · ${doc.fileName}`,
      }),
    );
    (timelineBundle?.consents || []).forEach((c: any) =>
      events.push({
        type: "Consent",
        title: `Consent: ${c.consentType} [${c.decision || c.status}]`,
        date: c.completedAt || c.createdAt,
        description: `Given by ${c.consentGivenBy || "Patient"} · Module ${c.sourceModule || "CLINICAL"}`,
      }),
    );
    (timelineBundle?.formEntries || []).forEach((f: any) =>
      events.push({
        type: "Form",
        title: `Form: ${f.template?.title || "Clinical Form"} [${f.status || "SUBMITTED"}]`,
        date: f.createdAt,
        description: `${f.template?.specialty || "General"} · v${f.templateVersion || 1}`,
      }),
    );
    (timelineBundle?.inpatientAdmissions || []).forEach((adm: any) =>
      events.push({
        type: "Admission",
        title: `Inpatient Admission [${adm.status}]`,
        date: adm.admissionDate,
        description: `Ward ${adm.bedAllocations?.[0]?.bed?.ward?.name || "-"} · Bed ${adm.bedAllocations?.[0]?.bed?.bedNumber || "-"}`,
      }),
    );
    (timelineBundle?.signatures || []).forEach((sig: any) =>
      events.push({
        type: "Signature",
        title: `Signed by ${sig.signatoryName} (${sig.signatoryRole})`,
        date: sig.signedAt,
        description: `Version v${sig.documentVersion} · Method ${sig.signatureMethod} · Hash ${String(sig.entityHash || "").slice(0, 12)}...`,
      }),
    );
    movementTimeline.forEach((event: any) =>
      events.push({
        type: "Movement",
        title: `${event.originModule || "Care"} → ${event.destinationModule || "Destination"}`,
        date: event.occurredAt,
        description: `${event.toStatus || "Movement update"}${event.reason ? ` · ${event.reason}` : ""}`,
      }),
    );
    return events.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  }, [timeline, movementTimeline, timelineBundle]);

  const filteredTimelineEvents = useMemo(() => {
    const query = timelineSearch.trim().toLowerCase();
    return timelineEvents.filter((event) => {
      if (timelineTypeFilter !== "ALL" && event.type !== timelineTypeFilter) return false;
      if (!query) return true;
      return [event.type, event.title, event.description, formatDate(event.date)].join(" ").toLowerCase().includes(query);
    });
  }, [timelineEvents, timelineSearch, timelineTypeFilter]);

  const aiSuggestions = useMemo(() => {
    const context = `${note.chiefComplaint} ${note.history} ${note.examination} ${note.assessment} ${note.plan}`.toLowerCase();
    return ICD_HINTS.filter((hint) => hint.terms.some((term) => context.includes(term))).slice(0, 4);
  }, [note]);

  const dischargeDraft = useMemo(() => {
    const latest = timeline[0];
    return [
      `Patient: ${fullName(patient)} (${patient?.patientCode || "No MRN"})`,
      `Admission/encounter summary: ${latest?.soap?.chiefComplaint || latest?.visitType || "Clinical encounter"}.`,
      `Key diagnoses: ${timeline.flatMap((visit) => visit.diagnoses || []).map((d: any) => (d.code ? `${d.code} ${d.label}` : d.label)).slice(0, 5).join("; ") || "Not documented"}.`,
      `Treatment/orders: ${orders.slice(0, 6).map((order) => `${order.type}: ${order.name} (${order.status})`).join("; ") || "No orders recorded"}.`,
      `Follow-up plan: ${latest?.soap?.plan || "Doctor to review, edit, and sign."}`,
    ].join("\n");
  }, [patient, timeline, orders]);

  const applyTemplate = (id: string) => {
    const template = NOTE_TEMPLATES.find((row) => row.id === id) || NOTE_TEMPLATES[0];
    setTemplateId(id);
    setNote((prev) => ({
      ...prev,
      chiefComplaint: template.chiefComplaint,
      history: template.history,
      examination: template.examination,
      assessment: template.assessment,
      plan: template.plan,
    }));
  };

  const saveClinicalNote = async () => {
    const clinicalText = [
      note.chiefComplaint,
      note.history,
      note.examination,
      note.assessment,
      note.plan,
      note.diagnosisLabel,
      note.icd10,
      acceptedAiCode,
    ].some((value) => String(value || "").trim());
    const vitalsPayload = {
      temperature: note.temperature.trim(),
      bloodPressure: note.bloodPressure.trim(),
      pulseRate: note.pulseRate.trim(),
      respiratoryRate: note.respiratoryRate.trim(),
      oxygenSaturation: note.oxygenSaturation.trim(),
      weight: note.weight.trim(),
      height: note.height.trim(),
      painScore: note.painScore.trim(),
    };
    const hasVitals = Object.values(vitalsPayload).some(Boolean);
    if (!clinicalText && !hasVitals) {
      setNotice("Enter a clinical note, diagnosis, or vital signs before saving.");
      return;
    }

    setSavingNote(true);
    try {
      if (amendingNote) {
        const reason = (await hmisPrompt("Reason for this formal amendment:", "", { title: "Formal Clinical Amendment" }))?.trim();
        if (!reason) {
          setNotice("An amendment reason is required; the original signed note was not changed.");
          return;
        }
        await api.post(`/medical-records/amend/${currentVisitId}`, {
          reason,
          chiefComplaint: note.chiefComplaint,
          history: note.history,
          examination: note.examination,
          assessment: note.assessment,
          plan: note.plan,
        });
        setAmendingNote(false);
        setNote({ ...emptyNote });
        setNotice("Formal amendment saved. Prior signed note remains preserved.");
        await fetchPatientData();
        return;
      }
      const res = await api.post("/medical-records/visit-entry", {
        patientId,
        visitId: currentVisitId || undefined,
        visitType: "OPD",
        chiefComplaint: note.chiefComplaint || "EMR documentation",
        history: note.history,
        examination: note.examination,
        assessment: note.assessment || note.diagnosisLabel,
        plan: note.plan,
        diagnosis: note.diagnosisLabel
          ? [{ label: note.diagnosisLabel, code: note.icd10 || acceptedAiCode || undefined, chronic: note.addToProblemList }]
          : [],
        vitals: vitalsPayload,
      });
      setActiveVisitId(res.data?.visitId || currentVisitId);
      setNotice("Clinical note saved. Timeline, problem list, and vital trends refreshed.");
      setNote({ ...emptyNote });
      setAcceptedAiCode("");
      setActiveTab("timeline");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(`Clinical note failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSavingNote(false);
    }
  };

  const beginAmendment = () => {
    const visit = timeline.find((row) => row.id === currentVisitId);
    const diagnosis = (visit?.diagnoses || [])[0] || {};
    setNote({
      ...emptyNote,
      chiefComplaint: visit?.soap?.chiefComplaint || "",
      history: visit?.soap?.history || "",
      examination: visit?.soap?.examination || "",
      assessment: visit?.soap?.assessment || "",
      plan: visit?.soap?.plan || "",
      diagnosisLabel: diagnosis.label || diagnosis.name || "",
      icd10: diagnosis.code || "",
    });
    setAmendingNote(true);
    setActiveTab("notes");
    setNotice("Amendment mode enabled. Edit the note, then save with a documented reason.");
  };

  const createVisit = async () => {
    setSavingNote(true);
    try {
      const res = await api.post("/medical-records/visit-entry", {
        patientId,
        visitType: "OPD",
        chiefComplaint: "EMR documentation encounter",
      });
      setActiveVisitId(res.data?.visitId || "");
      setNotice("EMR encounter opened for ordering and documentation.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(`Could not open EMR encounter: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSavingNote(false);
    }
  };

  const finalizeEncounter = async () => {
    if (!currentVisitId) return setNotice("Open an EMR encounter before finalizing.");
    if (!(await hmisConfirm("Finalize this encounter? It will become read-only and require a formal amendment for corrections.", { title: "Finalize Encounter", danger: true, confirmLabel: "Finalize" }))) return;
    setFinalizingVisit(true);
    try {
      await api.post(`/medical-records/finalize/${currentVisitId}`, { reason: "Clinician reviewed and finalized EMR encounter" });
      setNotice("Encounter finalized and locked.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(`Encounter could not be finalized: ${err?.response?.data?.message || err.message}`);
    } finally {
      setFinalizingVisit(false);
    }
  };

  const signEncounter = async () => {
    if (!currentVisitId) return setNotice("Select an encounter before signing.");
    try {
      const res = await api.post(`/medical-records/sign/${currentVisitId}`, {
        signatureMethod: "AUTHENTICATED_SESSION",
        attestation: "Attending clinician encounter sign-off",
      });
      setNotice(`Encounter signed (${res.data?.signature?.signatureId || "VERIFIED"}).`);
      await fetchPatientData();
    } catch (err: any) {
      setNotice(`Encounter sign-off failed: ${err?.response?.data?.message || err.message}`);
    }
  };

  const saveStructuredDoc = async (status: "DRAFT" | "FINALIZED") => {
    if (!clinicalDocForm.title.trim() || !clinicalDocForm.content.trim()) {
      return setNotice("Enter clinical document title and body.");
    }
    try {
      await api.post("/medical-records/clinical-documents", {
        patientId,
        visitId: currentVisitId || undefined,
        documentType: clinicalDocForm.documentType,
        title: clinicalDocForm.title.trim(),
        content: clinicalDocForm.content.trim(),
        status,
      });
      setClinicalDocForm({ documentType: "PROGRESS_NOTE", title: "", content: "", status: "DRAFT" });
      setNotice(`Clinical document saved as ${status}.`);
      await fetchPatientData();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to save clinical document.");
    }
  };

  const amendStructuredDoc = async (doc: any) => {
    const reason = (await hmisPrompt("Amendment reason (required):", "", { title: "Amend Clinical Document" }))?.trim();
    if (!reason) return;
    const addition = (await hmisPrompt("Addendum / corrected content:", doc.content || "", { title: "Document Addendum" }))?.trim();
    if (!addition) return;
    try {
      await api.post(`/medical-records/clinical-documents/${doc.docId}/amend`, { reason, content: addition });
      setNotice("Clinical document amended; prior version preserved.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Amendment failed.");
    }
  };

  const handleUploadFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const fileContentBase64 = typeof reader.result === "string" ? reader.result : "";
      setDocUpload((prev) => ({
        ...prev,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeBytes: String(file.size),
        fileContentBase64,
        idempotencyKey: `ehr-doc-${patientId}-${file.name}-${file.size}-${Date.now()}`,
      }));
    };
    reader.readAsDataURL(file);
  };

  const uploadPatientDocument = async (e: FormEvent) => {
    e.preventDefault();
    if (!docUpload.title.trim()) return setNotice("Enter document title.");
    try {
      await api.post("/documents/documents", {
        ...docUpload,
        patientId,
        encounterId: currentVisitId || undefined,
      });
      setDocUpload({
        documentType: "External Investigation Report",
        title: "",
        department: "OPD",
        accessLevel: "CLINICAL",
        fileName: "",
        mimeType: "application/pdf",
        fileSizeBytes: "",
        fileContentBase64: "",
        ocrText: "",
        idempotencyKey: "",
      });
      setNotice("Document uploaded and linked to patient medical record.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Document upload failed.");
    }
  };

  const previewPatientDoc = async (doc: any) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setPreviewUrl("");
    try {
      const res = await api.get(`/documents/documents/${doc.id}/content`);
      const data = res.data?.data ?? res.data;
      setPreviewDoc(data);
      if (data?.contentBase64 && data?.mimeType) {
        const bin = atob(data.contentBase64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([bytes], { type: data.mimeType }));
        previewUrlRef.current = url;
        setPreviewUrl(url);
      }
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Document preview failed.");
    }
  };

  const submitDynamicForm = async (status: "DRAFT" | "SUBMITTED" | "FINALIZED") => {
    const tpl = formTemplates.find((t) => t.id === selectedFormTplId);
    if (!tpl) return setNotice("Select a clinical form template first.");
    try {
      await api.post(`/specialty-forms/${encodeURIComponent(tpl.specialty)}/entries`, {
        templateId: tpl.id,
        patientId,
        visitId: currentVisitId || undefined,
        status,
        data: formValues,
      });
      setFormValues({});
      setNotice(`Clinical form "${tpl.title}" saved as ${status}.`);
      await fetchPatientData();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Form submission validation failed.");
    }
  };

  const saveFormTemplateDefinition = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const fields = JSON.parse(builderForm.fieldsJson);
      await api.post("/specialty-forms", {
        specialty: builderForm.specialty,
        category: builderForm.category,
        title: builderForm.title,
        fields,
      });
      setShowFormBuilder(false);
      setNotice("New declarative clinical form template created.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to save form template definition.");
    }
  };

  const submitConsentWorkflow = async (e: FormEvent) => {
    e.preventDefault();
    const isConsented = consentForm.decision === "CONSENTED";
    if (isConsented && (!consentForm.patientSignature.trim() || !consentForm.witnessName.trim() || !consentForm.witnessSignature.trim())) {
      return setNotice("Witness name, patient/guardian signature, and witness signature are required when recording consent.");
    }
    try {
      await api.post("/consent/templates/seed-defaults").catch(() => null);
      await api.post("/consent/workflows/complete", {
        patientId,
        encounterId: currentVisitId || undefined,
        sourceModule: consentForm.sourceModule,
        consentType: consentForm.consentType,
        consentGivenBy: consentForm.consentGivenBy.trim() || fullName(patient),
        relationshipToPatient: consentForm.relationshipToPatient,
        witnessName: consentForm.witnessName.trim() || undefined,
        patientSignature: consentForm.patientSignature.trim() || undefined,
        witnessSignature: consentForm.witnessSignature.trim() || undefined,
        decision: consentForm.decision,
        consented: isConsented,
        decisionDocumented: true,
        capacityConfirmed: true,
        procedureExplained: true,
        risksExplained: true,
        alternativesExplained: true,
        questionsAllowed: true,
        notes: consentForm.notes,
      });
      setNotice("Consent decision recorded and linked to patient medical record.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Consent recording failed.");
    }
  };

  const exportMedicalRecordJson = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...timelineBundle }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medical-record-${patient?.patientCode || patientId}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setNotice("Authorised medical record export downloaded (reference copy).");
  };

  const createRadiologyRequest = async () => {
    if (!currentVisitId) return setNotice("Open an EMR encounter before placing radiology orders.");
    if (!radiology.procedureName.trim()) return setNotice("Enter a radiology procedure before routing the order.");
    setSavingRadiology(true);
    try {
      await api.post("/radiology/request", {
        patientId,
        visitId: currentVisitId,
        procedureName: radiology.procedureName.trim(),
        imagingType: radiology.procedureName.trim(),
        urgency: radiology.urgency,
        clinicalIndication: radiology.notes.trim(),
        specialInstructions: radiology.notes.trim(),
        orderSource: "EMR",
        status: "REQUESTED",
      });
      setRadiology({ procedureName: "", urgency: "ROUTINE", notes: "" });
      setNotice("Radiology request routed and added to clinical orders.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(`Radiology order failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSavingRadiology(false);
    }
  };

  const acknowledgeCriticalResult = async (orderId: string, resultId: string) => {
    try {
      await api.post(`/orchestration/orders/${orderId}/acknowledge`, { resultId, action: "REVIEWED", notes: "Reviewed in EMR result inbox." });
      setNotice("Critical result acknowledgement recorded.");
      await fetchPatientData();
    } catch (err: any) {
      setNotice(`Result acknowledgement failed: ${err?.response?.data?.message || err.message}`);
    }
  };

  if (loading) return <div className="emr-shell"><div className="emr-empty">Loading Unified Medical Record...</div></div>;
  if (!patient) return <div className="emr-shell"><div className="emr-empty">Patient not found.</div></div>;

  const selectedFormTemplate = formTemplates.find((t) => t.id === selectedFormTplId) || null;
  const activeVisitFinalized = visitVersions.some((v) => v.eventName === "emr.record.finalized");

  return (
    <div className="emr-shell">
      <div className="emr-header">
        <button onClick={() => onBack()} className="emr-back" type="button"><ArrowLeft size={18} /></button>
        <div>
          <h1>{fullName(patient)} <span>{patient.patientCode || patient.mrn || "No MRN"}</span></h1>
          <p>{patient.gender || "Gender N/A"} · DOB {patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : "N/A"} · {patient.phone || patient.phonePrimary || "No phone"}</p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          {timeline.length > 0 ? (
            <select
              value={currentVisitId}
              onChange={(e) => setActiveVisitId(e.target.value)}
              style={{ padding: "8px", border: "1px solid #cbd5e1", borderRadius: "0px", fontSize: "12px" }}
            >
              {timeline.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.visitType} · {new Date(v.visitDate).toLocaleDateString()} ({v.status})
                </option>
              ))}
            </select>
          ) : null}
          <button type="button" className="emr-primary-btn" onClick={createVisit} disabled={savingNote}>
            <PlusCircle size={16} /> Open Encounter
          </button>
          <button type="button" className="emr-finalize-btn" onClick={exportMedicalRecordJson}>
            <Download size={16} /> Export JSON
          </button>
          <button type="button" className="emr-finalize-btn" onClick={() => window.print()}>
            <Printer size={16} /> Print Record
          </button>
        </div>
      </div>

      {allergies.length > 0 ? (
        <div className="emr-allergy-banner">
          <AlertTriangle size={18} />
          <strong>Allergies:</strong>
          <span>{allergies.join(" · ")}</span>
        </div>
      ) : (
        <div className="emr-safe-banner"><CheckCircle2 size={18} /> No allergies documented. Confirm allergy status during prescribing.</div>
      )}
      {currentLocation ? <div className="emr-safe-banner"><Activity size={18} /><strong>Current location:</strong><span>{currentLocation.module} · {currentLocation.location}{currentLocation.responsibleTeam ? ` · ${currentLocation.responsibleTeam}` : ""}</span></div> : null}

      {notice ? <div className={`module-notice-toast is-${notice.toLowerCase().includes("failed") || notice.toLowerCase().includes("could not") ? "error" : "success"}`} role="status"><div><strong>EMR &amp; Clinical Notes</strong><span>{notice}</span></div><button type="button" className="module-notice-close" onClick={() => setNotice("")}>×</button></div> : null}

      <div className="emr-layout">
        <aside className="emr-side">
          <section>
            <h2><ClipboardList size={16} /> Problem List</h2>
            {problemList.length === 0 ? <p className="emr-muted">No chronic problems recorded.</p> : problemList.map((problem) => (
              <div key={`${problem.code || ""}-${problem.label}`} className="emr-problem">
                <strong>{problem.code ? `${problem.code} ` : ""}{problem.label}</strong>
                <span>{problem.status} · {problem.source}</span>
              </div>
            ))}
          </section>
          <section>
            <h2><Pill size={16} /> Active Medications</h2>
            {activeMedications.length === 0 ? <p className="emr-muted">No active medication orders.</p> : activeMedications.map((med) => <div key={med} className="emr-med">{med}</div>)}
          </section>
          <section>
            <h2><Activity size={16} /> Cross-Module Links</h2>
            <div className="emr-vitals-mini">
              <span>Admissions: {(timelineBundle?.inpatientAdmissions || []).length}</span>
              <span>Operative OT: {(timelineBundle?.otProcedures || []).length}</span>
              <span>Maternity: {(timelineBundle?.maternityRecords || []).length}</span>
              <span>NICU / Newborn: {(timelineBundle?.nicuRecords || []).length}</span>
              <span>Consents: {(timelineBundle?.consents || []).length}</span>
              <span>Uploads: {(timelineBundle?.documents || []).length}</span>
            </div>
          </section>
        </aside>

        <main className="emr-main">
          <div className="emr-stat-row">
            {[
              { label: "Timeline Events", value: timelineEvents.length, tab: "timeline", icon: Calendar },
              { label: "Documents & Media", value: (timelineBundle?.documents || []).length, tab: "documents", icon: FileText },
              { label: "Forms Completed", value: (timelineBundle?.formEntries || []).length, tab: "forms", icon: ClipboardCheck },
              { label: "Consents & Signatures", value: (timelineBundle?.consents || []).length + (timelineBundle?.signatures || []).length, tab: "consent", icon: ShieldCheck },
            ].map(({ label, value, tab, icon: Icon }) => (
              <button key={label} type="button" className="emr-stat-card" onClick={() => setActiveTab(tab as TabKey)}>
                <Icon size={17} />
                <span>{label}</span>
                <strong>{value}</strong>
              </button>
            ))}
          </div>

          {!inWorkspace ? (
          <div className="emr-tabs">
            {[
              ["timeline", "Unified Timeline", Calendar],
              ["notes", "Clinical Notes & Sign-Off", FileText],
              ["documents", "Documents & Upload", UploadCloud],
              ["forms", "Dynamic Forms", ClipboardCheck],
              ["consent", "Consents & Signatures", ShieldCheck],
              ["orders", "Orders", FlaskConical],
              ["vitals", "Vital Trends", HeartPulse],
              ["ai", "AI Assist", Bot],
            ].map(([key, label, Icon]: any) => (
              <button key={key} type="button" className={activeTab === key ? "active" : ""} onClick={() => setActiveTab(key)}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
          ) : null}

          {/* 1. UNIFIED TIMELINE */}
          {activeTab === "timeline" ? (
            <section className="emr-card">
              <div className="emr-card-head">
                <h2>Unified Cross-Module Patient Timeline</h2>
                <span>{filteredTimelineEvents.length} of {timelineEvents.length} events</span>
              </div>
              <div style={{ display: "flex", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
                <label className="emr-search" style={{ flex: 1 }}>
                  <Search size={16} />
                  <input value={timelineSearch} onChange={(e) => setTimelineSearch(e.target.value)} placeholder="Search visits, notes, nursing, lab, radiology, consent, documents..." />
                </label>
                <select value={timelineTypeFilter} onChange={(e) => setTimelineTypeFilter(e.target.value)} style={{ padding: "6px 10px", border: "1px solid #cbd5e1", borderRadius: "0px" }}>
                  {["ALL", "Visit", "Note", "ClinicalDoc", "Document", "Consent", "Form", "Nursing", "MAR", "Lab", "Radiology", "Prescription", "Operative", "Admission", "Signature", "Movement"].map((t) => (
                    <option key={t} value={t}>{t === "ALL" ? "All Categories" : t}</option>
                  ))}
                </select>
              </div>
              {filteredTimelineEvents.length === 0 ? <div className="emr-empty">No timeline events match current filter.</div> : (
                <div className="emr-timeline">
                  {filteredTimelineEvents.map((event, index) => (
                    <article key={`${event.type}-${event.date}-${index}`}>
                      <div className="emr-timeline-dot" />
                      <div>
                        <header><strong>{event.title || event.type}</strong><span>{formatDate(event.date)}</span></header>
                        <p>{event.description || "No details recorded."}</p>
                        <small>{event.type}</small>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {/* 2. CLINICAL NOTES, STRUCTURED DOCUMENTS & SIGNATURES */}
          {activeTab === "notes" ? (
            <section className="emr-card ml-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="emr-card-head">
                <div><h2>Encounter SOAP &amp; Clinical Notes</h2><span className="emr-card-subtitle">{currentVisitId ? "Encounter linked" : "New encounter will be created"}</span></div>
                <span className="emr-lock-state">{activeVisitFinalized ? "FINAL · LOCKED" : "DRAFT"}</span>
              </div>
              <div className="ml-form-section">
                <div className="ml-form-grid-2">
                  <label className="ml-form-field"><span>Template</span><select className="ml-form-input" value={templateId} onChange={(event) => applyTemplate(event.target.value)}>{NOTE_TEMPLATES.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}</select></label>
                  <label className="ml-form-field"><span>Diagnosis / problem</span><input className="ml-form-input" value={note.diagnosisLabel} onChange={(event) => setNote({ ...note, diagnosisLabel: event.target.value })} placeholder="e.g. Type 2 diabetes mellitus" /></label>
                  <label className="ml-form-field"><span>ICD-10 code</span><input className="ml-form-input" value={note.icd10 || acceptedAiCode} onChange={(event) => setNote({ ...note, icd10: event.target.value })} placeholder="e.g. E11.9" /></label>
                  <label className="ml-form-check-row" style={{ alignSelf: "end", paddingBottom: "8px" }}><input type="checkbox" checked={note.addToProblemList} onChange={(event) => setNote({ ...note, addToProblemList: event.target.checked })} /> <span>Add to problem list</span></label>
                  {[
                    ["chiefComplaint", "Chief complaint"],
                    ["history", "History"],
                    ["examination", "Examination"],
                    ["assessment", "Assessment"],
                    ["plan", "Plan"],
                  ].map(([key, label]) => (
                    <label key={key} className="ml-form-field" style={{ gridColumn: "1 / -1" }}><span>{label}</span><textarea className="ml-form-input" value={(note as any)[key]} onChange={(event) => setNote({ ...note, [key]: event.target.value })} /></label>
                  ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "8px", marginTop: "14px", paddingTop: "12px", borderTop: "1px solid var(--ml-divider)" }}>
                  {activeVisitFinalized && !amendingNote ? <button type="button" className="ml-btn ml-btn-secondary" onClick={beginAmendment}>Create Formal Amendment</button> : null}
                  <button type="button" className="ml-btn ml-btn-primary" onClick={saveClinicalNote} disabled={savingNote || (!amendingNote && activeVisitFinalized)}>
                    <Save size={15} /> {savingNote ? "Saving..." : amendingNote ? "Save Amendment" : "Save Note"}
                  </button>
                  <button type="button" className="ml-btn ml-btn-secondary" onClick={finalizeEncounter} disabled={finalizingVisit || !currentVisitId || amendingNote || activeVisitFinalized}>
                    {finalizingVisit ? "Finalizing..." : "Finalize & Lock"}
                  </button>
                  <button type="button" className="ml-btn ml-btn-success" onClick={signEncounter} disabled={!currentVisitId}>
                    <PenTool size={15} /> Clinician Sign-Off
                  </button>
                </div>
              </div>

              {/* Structured Clinical Document (Progress / Discharge Summary / Referral / Operative) */}
              <div className="ml-form-section">
                <div className="ml-form-section-head">
                  <h4>Structured Clinical Document</h4>
                  <p>Discharge Summary, Referral Letter, Progress, Admission, or Operative Note.</p>
                </div>
                <div className="ml-form-grid-2">
                  <label className="ml-form-field">
                    <span>Document Type</span>
                    <select className="ml-form-input" value={clinicalDocForm.documentType} onChange={(e) => setClinicalDocForm({ ...clinicalDocForm, documentType: e.target.value })}>
                      <option value="PROGRESS_NOTE">Progress Note</option>
                      <option value="DISCHARGE_SUMMARY">Discharge Summary</option>
                      <option value="REFERRAL_LETTER">Referral Letter</option>
                      <option value="PROCEDURE_NOTE">Procedure Note</option>
                      <option value="ADMISSION_NOTE">Admission Note</option>
                      <option value="OPERATIVE_NOTE">Operative Note</option>
                    </select>
                  </label>
                  <label className="ml-form-field"><span>Title</span><input className="ml-form-input" value={clinicalDocForm.title} onChange={(e) => setClinicalDocForm({ ...clinicalDocForm, title: e.target.value })} placeholder="e.g. Ward Discharge Summary" /></label>
                  <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}><span>Content</span><textarea className="ml-form-input" value={clinicalDocForm.content} onChange={(e) => setClinicalDocForm({ ...clinicalDocForm, content: e.target.value })} /></label>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                  <button type="button" className="ml-btn ml-btn-secondary" onClick={() => void saveStructuredDoc("DRAFT")}>Save Draft</button>
                  <button type="button" className="ml-btn ml-btn-primary" onClick={() => void saveStructuredDoc("FINALIZED")}>Finalize Document</button>
                </div>
                {(timelineBundle?.clinicalDocuments || []).map((doc: any) => (
                  <div key={doc.docId} style={{ marginTop: "10px", padding: "10px 12px", border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", background: "var(--ml-surface-2)", fontSize: "0.78rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                      <strong>{doc.title} ({doc.documentType}) · [{doc.status}] · v{doc.currentVersion || 1}</strong>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button type="button" className="ml-btn ml-btn-sm ml-btn-success" onClick={() => void api.post(`/medical-records/clinical-documents/${doc.docId}/sign`, {}).then(() => { setNotice("Clinical doc signed."); void fetchPatientData(); })}>Sign</button>
                        <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void amendStructuredDoc(doc)}>Amend</button>
                      </div>
                    </div>
                    <p style={{ margin: "4px 0 0", color: "var(--ml-text-secondary)" }}>{doc.content}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* 3. UPLOADED DOCUMENTS & PREVIEW */}
          {activeTab === "documents" ? (
            <section className="emr-card ml-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="emr-card-head"><h2>Patient Uploaded Documents &amp; External Records</h2><span>{(timelineBundle?.documents || []).length} authorised record(s)</span></div>
              <StagedFormPanel
                moduleTitle="EMR Documents"
                moduleSubtitle="Record attachment workflow"
                stages={[
                  { key: "documents", title: "Upload Document", subtitle: "Category & file" },
                  { key: "forms", title: "Dynamic Forms", subtitle: "Specialty templates" },
                  { key: "consent", title: "Consent & Sign", subtitle: "Signatures & witness" },
                ]}
                activeStage="documents"
                onStageChange={(stage) => setActiveTab(stage as any)}
                heading="Upload External or Scanned Record"
                description="Attach a document to the longitudinal patient record with access clearance."
                banner={{ label: "EMR PATIENT", title: fullName(patient), chip: "DOCUMENTS", chipTone: "ok" }}
                onSubmit={uploadPatientDocument}
                submitLabel="Upload to Patient Record"
              >
                <div className="ml-form-grid-2">
                  <label className="ml-form-field"><span>Category</span><select className="ml-form-input" value={docUpload.documentType} onChange={(e) => setDocUpload({ ...docUpload, documentType: e.target.value })}><option>External Investigation Report</option><option>Referral Letter</option><option>Consent Form</option><option>Scanned Paper Record</option><option>Discharge Summary</option><option>Insurance Pre-auth</option></select></label>
                  <label className="ml-form-field"><span>Title <em className="ml-form-required">*</em></span><input className="ml-form-input" value={docUpload.title} onChange={(e) => setDocUpload({ ...docUpload, title: e.target.value })} required /></label>
                  <label className="ml-form-field"><span>Access Clearance</span><select className="ml-form-input" value={docUpload.accessLevel} onChange={(e) => setDocUpload({ ...docUpload, accessLevel: e.target.value })}><option value="CLINICAL">CLINICAL</option><option value="RESTRICTED">RESTRICTED</option><option value="CONFIDENTIAL">CONFIDENTIAL</option></select></label>
                  <label className="ml-form-field"><span>Select File</span><input type="file" className="ml-form-input" accept=".pdf,.jpg,.jpeg,.png,.tif,.txt,.csv,.docx,.xlsx" onChange={handleUploadFileChange} /></label>
                  <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}><span>Notes / Extracted Text</span><textarea className="ml-form-input" value={docUpload.ocrText} onChange={(e) => setDocUpload({ ...docUpload, ocrText: e.target.value })} /></label>
                </div>
              </StagedFormPanel>
              {(timelineBundle?.documents || []).map((doc: any) => (
                <div key={doc.id} style={{ padding: "10px 12px", border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", background: "var(--ml-surface-2)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem" }}>
                  <div>
                    <strong>{doc.title}</strong> ({doc.documentType}) · v{doc.version} · [{doc.accessLevel}]
                    <div style={{ color: "var(--ml-text-muted)" }}>{doc.fileName} · Uploaded {formatDate(doc.uploadedAt)}</div>
                  </div>
                  <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => void previewPatientDoc(doc)}><Eye size={13} /> Preview</button>
                </div>
              ))}
            </section>
          ) : null}

          {/* 4. DYNAMIC CLINICAL FORMS & BUILDER */}
          {activeTab === "forms" ? (
            <section className="emr-card ml-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="emr-card-head">
                <h2>Dynamic Clinical Forms</h2>
                <button type="button" className="ml-btn ml-btn-sm ml-btn-secondary" onClick={() => setShowFormBuilder((v) => !v)}>
                  <FilePlus2 size={14} /> {showFormBuilder ? "Close Form Builder" : "New Form Definition"}
                </button>
              </div>
              {showFormBuilder ? (
                <StagedFormPanel
                  moduleTitle="EMR Form Builder"
                  moduleSubtitle="Declarative templates"
                  stages={[
                    { key: "documents", title: "Upload Document", subtitle: "Category & file" },
                    { key: "forms", title: "Form Builder", subtitle: "Specialty schema" },
                    { key: "consent", title: "Consent & Sign", subtitle: "Signatures & witness" },
                  ]}
                  activeStage="forms"
                  onStageChange={(stage) => setActiveTab(stage as any)}
                  heading="Publish Declarative Form Template"
                  description="Define structured JSON clinical form fields for specialty workflows."
                  banner={{ label: "FORM BUILDER", title: builderForm.title || "New Template", chip: "DRAFT", chipTone: "mid" }}
                  onSubmit={saveFormTemplateDefinition}
                  submitLabel="Publish Declarative Form"
                >
                  <div className="ml-form-grid-2">
                    <label className="ml-form-field"><span>Form Title <em className="ml-form-required">*</em></span><input className="ml-form-input" value={builderForm.title} onChange={(e) => setBuilderForm({ ...builderForm, title: e.target.value })} required /></label>
                    <label className="ml-form-field"><span>Department / Specialty <em className="ml-form-required">*</em></span><input className="ml-form-input" value={builderForm.specialty} onChange={(e) => setBuilderForm({ ...builderForm, specialty: e.target.value })} required /></label>
                    <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}><span>Declarative Fields Schema (JSON)</span><textarea rows={6} className="ml-form-input" value={builderForm.fieldsJson} onChange={(e) => setBuilderForm({ ...builderForm, fieldsJson: e.target.value })} /></label>
                  </div>
                </StagedFormPanel>
              ) : null}

              <div className="ml-form-section">
                <div className="ml-form-grid-2">
                  <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
                    <span>Select Active Clinical Form</span>
                    <select className="ml-form-input" value={selectedFormTplId} onChange={(e) => { setSelectedFormTplId(e.target.value); setFormValues({}); }}>
                      <option value="">Choose form template...</option>
                      {formTemplates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>{tpl.title} ({tpl.specialty} · v{tpl.version || 1})</option>
                      ))}
                    </select>
                  </label>
                  {selectedFormTemplate && Array.isArray(selectedFormTemplate.fields)
                    ? selectedFormTemplate.fields.map((field: any) => {
                        if (field.visibleWhen?.field && String(formValues[field.visibleWhen.field] ?? "") !== String(field.visibleWhen.equals ?? "")) {
                          return null;
                        }
                        const val = formValues[field.key] ?? "";
                        return (
                          <label key={field.key} className="ml-form-field">
                            <span>{field.label} {field.required ? <em className="ml-form-required">*</em> : null}</span>
                            {field.type === "select" || field.type === "dropdown" ? (
                              <select className="ml-form-input" value={val} onChange={(e) => setFormValues({ ...formValues, [field.key]: e.target.value })}>
                                <option value="">Select...</option>
                                {(field.options || []).map((opt: any) => <option key={String(opt)} value={String(opt)}>{String(opt)}</option>)}
                              </select>
                            ) : field.type === "longtext" || field.type === "textarea" ? (
                              <textarea className="ml-form-input" value={val} onChange={(e) => setFormValues({ ...formValues, [field.key]: e.target.value })} />
                            ) : field.type === "checkbox" ? (
                              <span className="ml-form-check-row"><input type="checkbox" checked={Boolean(val)} onChange={(e) => setFormValues({ ...formValues, [field.key]: e.target.checked })} /><span>{field.placeholder || "Yes"}</span></span>
                            ) : (
                              <input
                                type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                                className="ml-form-input"
                                value={val}
                                placeholder={field.placeholder || ""}
                                onChange={(e) => setFormValues({ ...formValues, [field.key]: e.target.value })}
                              />
                            )}
                          </label>
                        );
                      })
                    : null}
                </div>
                {selectedFormTemplate ? (
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--ml-divider)" }}>
                    <button type="button" className="ml-btn ml-btn-secondary" onClick={() => void submitDynamicForm("DRAFT")}>Save Draft</button>
                    <button type="button" className="ml-btn ml-btn-primary" onClick={() => void submitDynamicForm("SUBMITTED")}>Submit Form</button>
                    <button type="button" className="ml-btn ml-btn-success" onClick={() => void submitDynamicForm("FINALIZED")}>Finalize Form</button>
                  </div>
                ) : null}
              </div>

              <div>
                <h4>Completed Patient Form Submissions ({(timelineBundle?.formEntries || []).length})</h4>
                {(timelineBundle?.formEntries || []).map((entry: any) => (
                  <div key={entry.id} style={{ padding: "8px 12px", border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", background: "var(--ml-surface-2)", marginBottom: "6px", fontSize: "0.78rem" }}>
                    <strong>{entry.template?.title} (v{entry.templateVersion || 1})</strong> · [{entry.status || "SUBMITTED"}] · {formatDate(entry.createdAt)}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* 5. CONSENT & CLINICAL SIGNATURES */}
          {activeTab === "consent" ? (
            <section className="emr-card ml-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="emr-card-head"><h2>Consent Workflows &amp; Clinician Signatures</h2></div>
              <StagedFormPanel
                moduleTitle="EMR Consent"
                moduleSubtitle="Informed consent workflow"
                stages={[
                  { key: "documents", title: "Upload Document", subtitle: "Category & file" },
                  { key: "forms", title: "Dynamic Forms", subtitle: "Specialty templates" },
                  { key: "consent", title: "Consent & Sign", subtitle: "Signatures & witness" },
                ]}
                activeStage="consent"
                onStageChange={(stage) => setActiveTab(stage as any)}
                heading="Record Informed Consent"
                description="Capture informed consent, witness attestation, and signature references."
                banner={{ label: "EMR PATIENT", title: fullName(patient), chip: consentForm.decision, chipTone: consentForm.decision === "DECLINED" ? "warn" : "ok" }}
                onSubmit={submitConsentWorkflow}
                submitLabel="Record Informed Consent"
              >
                <div className="ml-form-grid-2">
                  <label className="ml-form-field"><span>Consent Type</span><select className="ml-form-input" value={consentForm.consentType} onChange={(e) => setConsentForm({ ...consentForm, consentType: e.target.value })}><option value="PROCEDURE_SPECIFIC_CONSENT">Procedure Consent</option><option value="SURGICAL_CONSENT">Surgical Consent</option><option value="ANAESTHESIA_CONSENT">Anaesthesia Consent</option><option value="BLOOD_TRANSFUSION_CONSENT">Blood Transfusion Consent</option><option value="HIV_TESTING_CONSENT">HIV Testing Consent</option></select></label>
                  <label className="ml-form-field"><span>Consented / Declined By</span><input className="ml-form-input" value={consentForm.consentGivenBy} onChange={(e) => setConsentForm({ ...consentForm, consentGivenBy: e.target.value })} placeholder={fullName(patient)} /></label>
                  <label className="ml-form-field"><span>Relationship</span><select className="ml-form-input" value={consentForm.relationshipToPatient} onChange={(e) => setConsentForm({ ...consentForm, relationshipToPatient: e.target.value })}><option value="SELF">SELF</option><option value="PARENT">PARENT</option><option value="LEGAL_GUARDIAN">LEGAL_GUARDIAN</option><option value="HEALTHCARE_PROXY">HEALTHCARE_PROXY</option></select></label>
                  <label className="ml-form-field"><span>Witness Name</span><input className="ml-form-input" value={consentForm.witnessName} onChange={(e) => setConsentForm({ ...consentForm, witnessName: e.target.value })} placeholder="Clinical witness full name" /></label>
                  <label className="ml-form-field"><span>Patient / Guardian Signature Reference</span><input className="ml-form-input" value={consentForm.patientSignature} onChange={(e) => setConsentForm({ ...consentForm, patientSignature: e.target.value })} placeholder="Signed attestation / ref" /></label>
                  <label className="ml-form-field"><span>Witness Signature Reference</span><input className="ml-form-input" value={consentForm.witnessSignature} onChange={(e) => setConsentForm({ ...consentForm, witnessSignature: e.target.value })} placeholder="Witness attestation / ref" /></label>
                  <label className="ml-form-field"><span>Decision</span><select className="ml-form-input" value={consentForm.decision} onChange={(e) => setConsentForm({ ...consentForm, decision: e.target.value })}><option value="CONSENTED">ACCEPTED / CONSENTED</option><option value="DECLINED">DECLINED</option></select></label>
                </div>
              </StagedFormPanel>
              <h4>Recorded Patient Consents ({(timelineBundle?.consents || []).length})</h4>
              {(timelineBundle?.consents || []).map((c: any) => (
                <div key={c.id || c.consentId} style={{ padding: "8px 12px", border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", background: "var(--ml-surface-2)", marginBottom: "6px", fontSize: "0.78rem" }}>
                  <strong>{c.consentType}</strong> [{c.decision || c.status}] · By {c.consentGivenBy} ({c.relationshipToPatient}) · {formatDate(c.completedAt || c.createdAt)}
                </div>
              ))}
              <h4>Verified Clinician Signatures ({(timelineBundle?.signatures || []).length})</h4>
              {(timelineBundle?.signatures || []).map((s: any) => (
                <div key={s.signatureId} style={{ padding: "8px 12px", border: "1px solid var(--ml-success-border)", borderRadius: "var(--ml-radius-md)", background: "var(--ml-success-soft)", marginBottom: "6px", fontSize: "0.78rem" }}>
                  <strong>{s.signatoryName} ({s.signatoryRole})</strong> · v{s.documentVersion} · Method {s.signatureMethod} · {formatDate(s.signedAt)}
                </div>
              ))}
            </section>
          ) : null}

          {activeTab === "orders" ? (
            <section className="emr-card">
              <div className="emr-card-head"><h2>Clinical Order Management</h2><span>{orders.length} tracked orders</span></div>
              {criticalResults.length > 0 ? <div className="emr-allergy-banner"><AlertTriangle size={18} /><strong>Critical result inbox:</strong><span>{criticalResults.length} result(s) require acknowledgement.</span></div> : null}
              {criticalResults.map(({ order, result }) => <div key={result.id} className="emr-problem"><strong>{order.orderNumber || order.orderType} · Critical result</strong><span>{result.criticalReason || result.interpretation || "Immediate clinical review required."} <button type="button" className="emr-primary-btn" onClick={() => acknowledgeCriticalResult(order.id, result.id)}>Acknowledge</button></span></div>)}
              <div className="emr-order-list">
                {orders.length === 0 ? <div className="emr-empty">No orders placed yet.</div> : orders.map((order) => (
                  <div key={`${order.type}-${order.id}`}><strong>{order.type}: {order.name}</strong><span>{order.status || "PENDING"} · {formatDate(order.createdAt || order.visitDate)}</span></div>
                ))}
              </div>
              {!currentVisitId ? <button type="button" className="emr-primary-btn" onClick={createVisit}>Open encounter before ordering</button> : (
                <div className="emr-order-forms">
                  <PrescriptionForm visitId={currentVisitId} patientId={patientId} activeMedications={activeMedications} allergies={patient?.allergies || ""} onSuccess={fetchPatientData} />
                  <LabRequestForm visitId={currentVisitId} patientId={patientId} onSuccess={fetchPatientData} />
                  <div className="emr-rad-form">
                    <h3><Radio size={17} /> Radiology Request</h3>
                    <input className="module-form-input" value={radiology.procedureName} onChange={(event) => setRadiology({ ...radiology, procedureName: event.target.value })} placeholder="Procedure name, e.g. Chest X-ray" />
                    <select className="module-form-input" value={radiology.urgency} onChange={(event) => setRadiology({ ...radiology, urgency: event.target.value })}><option>ROUTINE</option><option>URGENT</option><option>STAT</option></select>
                    <textarea className="module-form-input" value={radiology.notes} onChange={(event) => setRadiology({ ...radiology, notes: event.target.value })} placeholder="Clinical indication" />
                    <button type="button" className="emr-primary-btn" disabled={savingRadiology || !radiology.procedureName.trim()} onClick={createRadiologyRequest}>{savingRadiology ? "Routing..." : "Order Radiology"}</button>
                  </div>
                  <AdmissionForm visitId={currentVisitId} patientId={patientId} onSuccess={fetchPatientData} />
                </div>
              )}
            </section>
          ) : null}

          {activeTab === "vitals" ? (
            <section className="emr-card">
              <div className="emr-card-head"><h2>Vital Signs Trending</h2><span>{vitals.length} recordings</span></div>
              <div className="emr-chart-grid">
                <VitalTrend title="Blood pressure systolic" metric="bp" rows={vitals} unit="mmHg" />
                <VitalTrend title="SpO2" metric="spo2" rows={vitals} unit="%" />
                <VitalTrend title="Temperature" metric="temp" rows={vitals} unit="C" />
                <VitalTrend title="Pulse" metric="pulse" rows={vitals} unit="bpm" />
                <VitalTrend title="Weight" metric="weight" rows={vitals} unit="kg" />
              </div>
            </section>
          ) : null}

          {activeTab === "ai" ? (
            <section className="emr-card">
              <div className="emr-card-head"><h2>AI-Assisted Documentation</h2><span>Suggestions require clinician review</span></div>
              <div className="emr-ai-panel">
                <div>
                  <h3>ICD-10 Coding Suggestions</h3>
                  {aiSuggestions.length === 0 ? <p>No AI coding suggestion yet. Type clinical context in the note screen.</p> : aiSuggestions.map((suggestion) => (
                    <button key={suggestion.code} type="button" onClick={() => { setAcceptedAiCode(suggestion.code); setActiveTab("notes"); }}>
                      Approve {suggestion.code} - {suggestion.label}
                    </button>
                  ))}
                </div>
                <div>
                  <h3>Draft Discharge Summary</h3>
                  <textarea className="module-form-input" readOnly value={dischargeDraft} />
                  <button
                    type="button"
                    className="emr-primary-btn"
                    style={{ marginTop: "8px", borderRadius: "0px" }}
                    onClick={() => {
                      setClinicalDocForm({
                        documentType: "DISCHARGE_SUMMARY",
                        title: `Discharge Summary - ${fullName(patient)}`,
                        content: dischargeDraft,
                        status: "DRAFT",
                      });
                      setActiveTab("notes");
                    }}
                  >
                    Open Draft in Clinical Documents
                  </button>
                </div>
              </div>
            </section>
          ) : null}
        </main>
      </div>

      {/* Inline Patient Document Preview Overlay */}
      <StagedFormModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        moduleTitle="EMR Document Viewer"
        moduleSubtitle="Authorized medical record preview"
        stages={[{ key: "preview", title: "Document Preview", subtitle: previewDoc ? `Version ${previewDoc.version}` : "Protected record" }]}
        activeStage="preview"
        heading={previewDoc?.title || "Document Preview"}
        description={previewDoc ? `Authorised Medical Record Document · v${previewDoc.version}` : ""}
        banner={{
          label: "MEDICAL RECORD",
          title: previewDoc?.title || "Document",
          line: previewDoc?.mimeType || "Authorised attachment",
          chip: previewDoc?.version ? `V${previewDoc.version}` : "LOCKED",
          chipTone: "ok",
        }}
        cancelLabel="Close"
        hidePrevNext
      >
        {previewDoc ? (
          <div style={{ display: "grid", gap: "12px" }}>
            {previewDoc.printedCopyDisclaimer ? (
              <div style={{ padding: "10px 12px", background: "#fffbeb", fontSize: "12px", border: "1px solid #fde68a", borderRadius: "7px", color: "#92400e" }}>
                {previewDoc.printedCopyDisclaimer}
              </div>
            ) : null}
            <div style={{ maxHeight: "65vh", overflow: "auto" }}>
              {previewUrl && previewDoc.mimeType === "application/pdf" ? (
                <iframe title={previewDoc.title} src={previewUrl} style={{ width: "100%", height: "500px", border: "1px solid #cbd5e1", borderRadius: "6px" }} />
              ) : previewUrl && String(previewDoc.mimeType || "").startsWith("image/") ? (
                <img src={previewUrl} alt={previewDoc.title} style={{ maxWidth: "100%", borderRadius: "6px" }} />
              ) : (
                <pre style={{ whiteSpace: "pre-wrap", fontSize: "13px" }}>{previewDoc.contentText || previewDoc.ocrText || "Binary attachment stored safely."}</pre>
              )}
            </div>
          </div>
        ) : null}
      </StagedFormModal>
    </div>
  );
}

function VitalTrend({ title, metric, rows, unit }: { title: string; metric: string; rows: any[]; unit: string }) {
  const ordered = [...rows].filter((row) => vitalValue(row, metric) > 0).sort((a, b) => new Date(a.recordedAt || 0).getTime() - new Date(b.recordedAt || 0).getTime()).slice(-12);
  const values = ordered.map((row) => vitalValue(row, metric));
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  return (
    <div className="emr-chart">
      <h3>{title}</h3>
      {ordered.length === 0 ? <p>No data</p> : (
        <svg viewBox="0 0 320 120" role="img" aria-label={title}>
          <polyline
            fill="none"
            stroke="#2563eb"
            strokeWidth="3"
            points={ordered.map((row, index) => {
              const x = ordered.length === 1 ? 160 : 20 + (index * 280) / (ordered.length - 1);
              const y = 100 - ((vitalValue(row, metric) - min) / Math.max(1, max - min)) * 80;
              return `${x},${y}`;
            }).join(" ")}
          />
          {ordered.map((row, index) => {
            const value = vitalValue(row, metric);
            const x = ordered.length === 1 ? 160 : 20 + (index * 280) / (ordered.length - 1);
            const y = 100 - ((value - min) / Math.max(1, max - min)) * 80;
            const severity = vitalSeverity(metric, value);
            return <circle key={`${row.id || index}-${metric}`} cx={x} cy={y} r="5" className={`emr-dot-${severity}`} />;
          })}
        </svg>
      )}
      <span>{values.at(-1) || "-"} {unit}</span>
    </div>
  );
}

function EhrIndexList({ onSelectPatient }: { onSelectPatient: (id: string) => void }) {
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const extractPatientRows = (payload: any) => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.patients)) return payload.patients;
    if (Array.isArray(payload?.items)) return payload.items;
    return [];
  };

  const mergePatientRows = (...groups: any[][]) => {
    const seen = new Set<string>();
    const merged: any[] = [];
    groups.flat().forEach((patient) => {
      const key = String(patient?.id || patient?.patientCode || patient?.mrn || "").trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      merged.push(patient);
    });
    return merged;
  };

  const responseStatus = (result: PromiseSettledResult<any>) =>
    result.status === "rejected" ? Number(result.reason?.response?.status || 0) : 0;

  const patientName = (row: any) =>
    String(
      row.fullName ||
        [row.firstName, row.middleName, row.lastName].filter(Boolean).join(" ") ||
        row.name ||
        "Unknown patient",
    ).trim();

  const patientMrn = (row: any) => String(row.patientCode || row.mrn || row.patient_code || "N/A").trim() || "N/A";
  const patientPhone = (row: any) => String(row.phonePrimary || row.phone || row.phone_secondary || row.phoneSecondary || "N/A").trim() || "N/A";
  const patientNationalId = (row: any) => String(row.nationalId || row.idNumber || row.national_id || row.id_number || "N/A").trim() || "N/A";
  const patientStatus = (row: any) => (row.isDeceased ? "DECEASED" : String(row.status || "").trim() || "ACTIVE");

  const patientRegistrationDateValue = (patient: any) =>
    patient?.patient?.registeredAt ||
    patient?.patient?.createdAt ||
    patient?.registeredAt ||
    patient?.createdAt ||
    "";

  const parseRegistrationDate = (patient: any) => {
    const value = patientRegistrationDateValue(patient);
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(String(value));
    return Number.isFinite(date.getTime()) ? date : null;
  };

  const formatRegistrationDate = (patient: any) => {
    const date = parseRegistrationDate(patient);
    return date ? date.toLocaleDateString() : "N/A";
  };

  const loadPatients = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [tenantList, legacyList] = await Promise.allSettled([api.get("/tenant/patients"), api.get("/patients")]);
      const rows = mergePatientRows(
        tenantList.status === "fulfilled" ? extractPatientRows(tenantList.value.data) : [],
        legacyList.status === "fulfilled" ? extractPatientRows(legacyList.value.data) : [],
      );
      setPatients(rows);

      const statuses = [responseStatus(tenantList), responseStatus(legacyList)].filter(Boolean);
      if (rows.length === 0 && statuses.every((status) => status === 401)) {
        setLoadError("Your session has expired. Please login again to view EMR patient records.");
      } else if (rows.length === 0 && statuses.length > 0) {
        setLoadError("Patient records could not be loaded from the backend. Check the backend service and retry.");
      }
    } catch {
      setPatients([]);
      setLoadError("Patient records could not be loaded from the backend. Check the backend service and retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPatients();
  }, []);

  useLiveRefresh(() => void loadPatients(), { intervalMs: 30000 });

  const summary = useMemo(
    () => ({
      total: patients.length,
      active: patients.filter((patient) => patientStatus(patient).toUpperCase() === "ACTIVE").length,
      deceased: patients.filter((patient) => patientStatus(patient).toUpperCase() === "DECEASED").length,
      allergies: patients.filter((row) => String(row.allergies || "").trim().length > 0).length,
      vulnerable: patients.filter((patient) => Array.isArray(patient.vulnerabilityFlags) && patient.vulnerabilityFlags.length > 0).length,
      registeredToday: patients.filter((row) => {
        const created = parseRegistrationDate(row);
        return Boolean(created && created.toDateString() === new Date().toDateString());
      }).length,
    }),
    [patients],
  );

  const tableRows = patients.map((row) => ({
    id: row.id,
    patient: patientName(row),
    mrn: patientMrn(row),
    gender: row.gender || "N/A",
    phone: patientPhone(row),
    nationalId: patientNationalId(row),
    allergies: row.allergies || "None documented",
    nextOfKin: row.nextOfKinName || "N/A",
    status: patientStatus(row),
    registered: formatRegistrationDate(row),
    action: (
      <button type="button" onClick={() => onSelectPatient(row.id)} className="emr-view-btn">
        <Eye size={15} /> View Medical Record
      </button>
    ),
  }));

  return (
    <SimpleModulePlaceholder
      className="emr-index-view"
      title="EMR & Clinical Records"
      subtitle="Search for a patient to open their unified medical record, timeline, uploaded documents, forms, consents, and signatures."
      icon={<ModuleIcon name="description" />}
      stats={[
        { label: "Total Patients", value: summary.total, color: "#1e3a8a" },
        { label: "Active Records", value: summary.active, color: "#16a34a" },
        { label: "Allergy Alerts", value: summary.allergies, color: "#dc2626" },
        { label: "Vulnerable Patients", value: summary.vulnerable, color: "#d97706" },
        { label: "Registered Today", value: summary.registeredToday, color: "#2563eb" },
        { label: "Deceased Records", value: summary.deceased, color: "#64748b" },
      ]}
      columns={[
        { label: "Patient", key: "patient", className: "pv-name" },
        { label: "MRN", key: "mrn" },
        { label: "Gender", key: "gender" },
        { label: "Phone", key: "phone" },
        { label: "National ID", key: "nationalId" },
        { label: "Status", key: "status" },
        { label: "Registered", key: "registered" },
        { label: "Action", key: "action" },
      ]}
      rows={tableRows}
      useProvidedRows
      useProvidedStats
      searchPlaceholder="Search patient name, MRN, phone, national ID, allergy, or next of kin"
      searchKeys={["patient", "mrn", "gender", "status", "phone", "nationalId", "allergies", "nextOfKin"]}
      afterSearchContent={
        loadError ? (
          <div className="auth-error mb-3">{loadError}</div>
        ) : loading ? (
          <div className="pv-subtitle mb-3">Loading patient records...</div>
        ) : null
      }
      actions={
        <button
          className="topbar-logout-btn"
          type="button"
         
          onClick={() => {
            const firstPatient = patients[0];
            if (firstPatient?.id) onSelectPatient(firstPatient.id);
          }}
          disabled={patients.length === 0}
        >
          <ModuleIcon name="description" /> Open First EMR
        </button>
      }
    />
  );
}

export default function EHRView({ initialPatientId }: { initialPatientId?: string }) {
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(initialPatientId || null);
  const [preferredTab, setPreferredTab] = useState<TabKey>("timeline");
  const [sidebarHint, setSidebarHint] = useState("");

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useWorkspaceSectionSync<TabKey>({
    moduleId: 6,
    validTabs: ["timeline", "notes", "documents", "forms", "consent", "orders", "vitals", "ai"],
    onTab: (next) => {
      setPreferredTab(next);
      if (!selectedPatientId) {
        setSidebarHint(`Select a patient below to open their ${next.toUpperCase()} tab.`);
        window.setTimeout(() => setSidebarHint(""), 4500);
      }
    },
    onOverview: () => {
      setPreferredTab("timeline");
      setSidebarHint("");
      setSelectedPatientId(null);
    },
  });

  if (selectedPatientId) {
    return (
      <EhrPatientDetail
        patientId={selectedPatientId}
        initialTab={preferredTab}
        onTabChange={setPreferredTab}
        onBack={() => setSelectedPatientId(null)}
      />
    );
  }

  return (
    <>
      {sidebarHint ? (
        <div className="module-notice-toast is-info" role="status" aria-live="polite">
          <div>
            <strong>EMR &amp; Clinical Records</strong>
            <span>{sidebarHint}</span>
          </div>
          <button type="button" className="module-notice-close" onClick={() => setSidebarHint("")} aria-label="Dismiss hint">×</button>
        </div>
      ) : null}
      <EhrIndexList onSelectPatient={(id) => { setSidebarHint(""); setSelectedPatientId(id); }} />
    </>
  );
}

export { EHRView, EHRView as EhrView };
