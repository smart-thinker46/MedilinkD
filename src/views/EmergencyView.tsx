import { useEffect, useState, useMemo, useRef } from "react";
const useRouter = () => ({ push: (path: string) => window.dispatchEvent(new CustomEvent("hmis:navigate", { detail: { path } })) });
import { SimpleModulePlaceholder } from "../components/layout/SimpleModulePlaceholder";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { OrderInbox } from "../components/layout/OrderInbox";
import { Layers } from "lucide-react";
import { api } from "../lib/api";

type ViewMode = "list" | "bay_board";

const ED_BAYS = [
  { id: "RESUS_BAY_1", name: "Resus Bay 1 (Red)", type: "RESUS", color: "#ef4444" },
  { id: "RESUS_BAY_2", name: "Resus Bay 2 (Red)", type: "RESUS", color: "#ef4444" },
  { id: "ACUTE_BAY_1", name: "Acute Bay 1 (Yellow)", type: "ACUTE", color: "#f59e0b" },
  { id: "ACUTE_BAY_2", name: "Acute Bay 2 (Yellow)", type: "ACUTE", color: "#f59e0b" },
  { id: "ACUTE_BAY_3", name: "Acute Bay 3 (Yellow)", type: "ACUTE", color: "#f59e0b" },
  { id: "PROCEDURE_ROOM", name: "Procedure / Trauma Room", type: "PROCEDURE", color: "#8b5cf6" },
  { id: "OBSERVATION_1", name: "Observation Bed 1", type: "OBS", color: "#3b82f6" },
  { id: "OBSERVATION_2", name: "Observation Bed 2", type: "OBS", color: "#3b82f6" },
  { id: "AWAITING_LAB_RAD", name: "Awaiting Lab / Rad", type: "HOLDING", color: "#64748b" },
  { id: "READY_FOR_DISPO", name: "Ready for Disposition", type: "HOLDING", color: "#10b981" },
];

export default function EmergencyView() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<any>(null);
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);

  // Modals
  const [registerModal, setRegisterModal] = useState(false);
  const [resusModal, setResusModal] = useState(false);
  const [traumaModal, setTraumaModal] = useState(false);
  const [statOrderModal, setStatOrderModal] = useState(false);
  const [dispositionModal, setDispositionModal] = useState(false);
  const [bayModal, setBayModal] = useState(false);
  const [selectedCase, setSelectedCase] = useState<any>(null);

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

  const loadData = async () => {
    try {
      setLoading(true);
      const [dashRes, boardRes] = await Promise.all([
        api.get("/emergency/dashboard"),
        api.get("/emergency/board"),
      ]);
      setDashboard(dashRes.data);
      setCases(boardRes.data || []);
    } catch (err) {
      console.error("Failed to load ER data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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

  // Full Register Form Submit
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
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
  const handleAddResusEvent = async (e: React.FormEvent) => {
    e.preventDefault();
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
  const handleTraumaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
  const handleStatOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
  const handleDispositionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
  const handleBayTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const filteredCases = useMemo(() => {
    if (!search) return cases;
    const q = search.toLowerCase();
    return cases.filter(
      (c: any) =>
        c.patientName?.toLowerCase().includes(q) ||
        c.patientCode?.toLowerCase().includes(q) ||
        c.id?.toLowerCase().includes(q) ||
        c.temporaryId?.toLowerCase().includes(q) ||
        c.status?.toLowerCase().includes(q) ||
        c.bedLocation?.toLowerCase().includes(q)
    );
  }, [cases, search]);

  const tableRows = filteredCases.map((row: any) => {
    let colorClass = "bg-slate-100 text-slate-700";
    if (row.triageColor === "RED" || row.triageLevel === "LEVEL_1") colorClass = "bg-red-100 text-red-700 border-red-200";
    if (row.triageColor === "ORANGE" || row.triageLevel === "LEVEL_2") colorClass = "bg-orange-100 text-orange-700 border-orange-200";
    if (row.triageColor === "YELLOW" || row.triageLevel === "LEVEL_3") colorClass = "bg-yellow-100 text-yellow-700 border-yellow-200";
    if (row.triageColor === "GREEN" || row.triageLevel === "LEVEL_4") colorClass = "bg-green-100 text-green-700 border-green-200";

    return {
      id: row.id,
      patient: `${row.patientName || "Unknown Patient"} (${row.patientCode || row.temporaryId || "Temporary"})`,
      arrival: row.arrivedAt ? new Date(row.arrivedAt).toLocaleTimeString() : "-",
      complaint: row.chiefComplaint || "-",
      wait: row.waitingMinutes != null ? `${row.waitingMinutes} min` : "—",
      location: (
        <button
          onClick={() => {
            setSelectedCase(row);
            setTransferBay(row.bedLocation || "ACUTE_BAY_1");
            setBayModal(true);
          }}
          className="text-xs px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium border"
        >
          📍 {row.bedLocation || "Unassigned Bay"} ✎
        </button>
      ),
      vitals: row.vitalsSummary || (row.criticalFlags?.length ? row.criticalFlags.join(", ") : "Pending"),
      alerts: row.criticalFlags?.length ? row.criticalFlags.join(", ") : "—",
      triage: (
        <span className={`px-2 py-1 rounded text-xs font-bold border ${colorClass}`}>
          {row.triageLevel || "PENDING"}
        </span>
      ),
      status: row.status,
      actions: (
        <div className="flex items-center gap-1">
          <button
            title="Resuscitation Timeline"
            onClick={() => {
              setSelectedCase(row);
              setResusModal(true);
            }}
            className="p-1.5 text-xs rounded bg-red-50 text-red-700 hover:bg-red-100 font-bold border border-red-200"
          >
            ⚡ Resus
          </button>
          <button
            title="Trauma Assessment"
            onClick={() => {
              setSelectedCase(row);
              setTraumaModal(true);
            }}
            className="p-1.5 text-xs rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold border border-amber-200"
          >
            🩹 Trauma
          </button>
          <button
            title="STAT Order"
            onClick={() => {
              setSelectedCase(row);
              setStatOrderModal(true);
            }}
            className="p-1.5 text-xs rounded bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold border border-purple-200"
          >
            🧪 STAT
          </button>
          <button
            title="Formal Disposition"
            onClick={() => {
              setSelectedCase(row);
              setDispositionModal(true);
            }}
            className="p-1.5 text-xs rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold border border-emerald-200"
          >
            🚪 Dispo
          </button>
        </div>
      ),
    };
  });

  return (
    <>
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
      <div className="p-4 bg-white border-b flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-800">Emergency Department (ED)</h1>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-800 border border-red-200 animate-pulse">
              LIVE RESUS
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Real-time trauma intake, resuscitation milestones, STAT pathways, and bed bay tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="inline-flex rounded-lg border bg-slate-100 p-0.5 text-xs">
            <button
              onClick={() => setViewMode("list")}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                viewMode === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              📋 Patient List
            </button>
            <button
              onClick={() => setViewMode("bay_board")}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                viewMode === "bay_board" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🏥 Bay Tracker Board
            </button>
          </div>

          <button
            onClick={() => setShowOrdersWorklist(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm bg-emerald-600 hover:bg-emerald-700"
          >
            <Layers size={14} /> Orders Worklist
          </button>

          <button
            onClick={handleQuickUnknown}
            disabled={registering}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm bg-red-700 hover:bg-red-800"
          >
            🚨 Quick Unknown (ER Mode)
          </button>

          <button
            onClick={() => setRegisterModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm bg-rose-600 hover:bg-rose-700"
          >
            + Register Case
          </button>
        </div>
      </div>

      {/* Content View: Bay Board or Standard Table */}
      {viewMode === "bay_board" ? (
        <div className="p-4 bg-slate-50 min-h-[calc(100vh-140px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {ED_BAYS.map((bay) => {
              const bayPatients = cases.filter(
                (c) =>
                  (c.bedLocation === bay.id || c.bedLocation === bay.name) &&
                  !["DISCHARGED", "DECEASED", "ABSCONDED", "LEFT_WITHOUT_BEING_SEEN"].includes(c.status)
              );

              return (
                <div key={bay.id} className="bg-white rounded-xl border shadow-sm flex flex-col overflow-hidden">
                  <div className="p-3 border-b flex items-center justify-between" style={{ borderTop: `4px solid ${bay.color}` }}>
                    <div className="font-bold text-xs text-slate-800">{bay.name}</div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-slate-600">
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
                          className="p-2.5 rounded-lg border bg-slate-50 hover:bg-slate-100 transition space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {pat.patientName || "Unknown"}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-black ${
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
                          </div>

                          <div className="text-[11px] text-slate-500 line-clamp-1 italic">
                            "{pat.chiefComplaint || "Emergency case"}"
                          </div>

                          <div className="pt-1 flex items-center gap-1 border-t">
                            <button
                              onClick={() => {
                                setSelectedCase(pat);
                                setResusModal(true);
                              }}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-semibold"
                            >
                              Resus
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCase(pat);
                                setTraumaModal(true);
                              }}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-semibold"
                            >
                              Trauma
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCase(pat);
                                setStatOrderModal(true);
                              }}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-semibold"
                            >
                              STAT
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCase(pat);
                                setDispositionModal(true);
                              }}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold ml-auto"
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
          title="Emergency Room (ER) Active Cases"
          subtitle="Live tracking of critical cases, triage levels, and rapid care workflows"
          icon={<ModuleIcon name="warning" />}
          stats={[
            { label: "Active ER Cases", value: dashboard?.totals?.activeCases || cases.length, color: "#1e3a8a" },
            { label: "Red / Resus (L1)", value: dashboard?.totals?.level1 || 0, color: "#dc2626" },
            { label: "Orange / Emergent (L2)", value: dashboard?.totals?.level2 || 0, color: "#ea580c" },
            { label: "Yellow / Urgent (L3)", value: dashboard?.totals?.level3 || 0, color: "#f59e0b" },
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
          searchPlaceholder="Search ER cases by patient name or MRN..."
          searchKeys={["patient"]}
        />
      )}

      {/* MODAL 1: Resuscitation Timeline Manager */}
      {resusModal && selectedCase && (
        <div className="module-form-overlay" onClick={() => setResusModal(false)}>
          <div
            className="module-form-panel emergency-modal max-w-3xl"
            onClick={(e) => e.stopPropagation()}
            style={{ '--module-form-accent': '#dc2626' } as any}
          >
            <div className="module-form-head border-b p-4 bg-red-900 text-white flex justify-between items-center">
              <div>
                <span className="text-xs uppercase tracking-wider text-red-200">Resuscitation Room Protocol</span>
                <h3 className="text-lg font-bold">
                  ⚡ Resuscitation Timeline · {selectedCase.patientName} ({selectedCase.patientCode || selectedCase.temporaryId})
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-red-200">Elapsed Time</div>
                  <div className="text-xl font-mono font-bold">
                    {String(Math.floor(resusSeconds / 60)).padStart(2, "0")}:{String(resusSeconds % 60).padStart(2, "0")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResusTimerActive(!resusTimerActive)}
                  className={`px-3 py-1 rounded text-xs font-bold ${
                    resusTimerActive ? "bg-amber-400 text-slate-900" : "bg-emerald-500 text-white"
                  }`}
                >
                  {resusTimerActive ? "Pause Timer" : "Start Timer"}
                </button>
                <button type="button" className="text-white text-xl font-bold ml-2" onClick={() => setResusModal(false)}>
                  ×
                </button>
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[75vh] overflow-y-auto">
              {/* Event Entry Form */}
              <form onSubmit={handleAddResusEvent} className="space-y-3 bg-slate-50 p-4 rounded-xl border">
                <div className="font-bold text-xs text-slate-700 uppercase">Log Resuscitation Milestone</div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Milestone Event Type</label>
                  <select
                    className="w-full text-xs p-2 rounded border bg-white mt-1"
                    value={resusForm.eventType}
                    onChange={(e) => setResusForm({ ...resusForm, eventType: e.target.value })}
                  >
                    <option value="CPR_CYCLE_START">⏱️ CPR Cycle Started (2 min)</option>
                    <option value="CPR_CYCLE_STOP">⏹️ CPR Cycle Completed / Rhythm Check</option>
                    <option value="DEFIBRILLATION">⚡ Defibrillation Delivered</option>
                    <option value="EPINEPHRINE_1MG">💉 Epinephrine 1mg IV/IO</option>
                    <option value="AMIODARONE_300MG">💉 Amiodarone 300mg IV/IO</option>
                    <option value="AIRWAY_INTUBATION">🫁 Endotracheal Intubation (ETT)</option>
                    <option value="AIRWAY_BVM">🫁 Bag-Valve-Mask Ventilation</option>
                    <option value="VASCULAR_ACCESS">🩸 IV / Intraosseous (IO) Access</option>
                    <option value="FLUID_BLOOD_BOLUS">🩸 Normal Saline / Packed RBCs Bolus</option>
                    <option value="ROSC_ACHIEVED">💓 ROSC Achieved (Return of Spontaneous Circulation)</option>
                  </select>
                </div>

                {resusForm.eventType === "DEFIBRILLATION" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Joules</label>
                      <select
                        className="w-full text-xs p-2 rounded border bg-white mt-1"
                        value={resusForm.dose}
                        onChange={(e) => setResusForm({ ...resusForm, dose: e.target.value })}
                      >
                        <option value="200J Biphasic">200 Joules (Biphasic)</option>
                        <option value="150J Biphasic">150 Joules</option>
                        <option value="360J Monophasic">360 Joules</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Rhythm</label>
                      <select
                        className="w-full text-xs p-2 rounded border bg-white mt-1"
                        value={resusForm.rhythm}
                        onChange={(e) => setResusForm({ ...resusForm, rhythm: e.target.value })}
                      >
                        <option value="VF">Ventricular Fibrillation (VF)</option>
                        <option value="pVT">Pulseless VT</option>
                        <option value="PEA">PEA</option>
                        <option value="Asystole">Asystole</option>
                      </select>
                    </div>
                  </div>
                )}

                {(resusForm.eventType === "EPINEPHRINE_1MG" || resusForm.eventType === "AMIODARONE_300MG") && (
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Dose & Route</label>
                    <input
                      type="text"
                      className="w-full text-xs p-2 rounded border bg-white mt-1"
                      value={resusForm.dose || (resusForm.eventType === "EPINEPHRINE_1MG" ? "1mg IV push + 20ml flush" : "300mg IV")}
                      onChange={(e) => setResusForm({ ...resusForm, dose: e.target.value })}
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-slate-700">Clinical Notes / Response</label>
                  <textarea
                    rows={2}
                    className="w-full text-xs p-2 rounded border bg-white mt-1"
                    placeholder="Patient reaction, ETCO2 value, pupillary response..."
                    value={resusForm.notes}
                    onChange={(e) => setResusForm({ ...resusForm, notes: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="roscCheck"
                    checked={resusForm.rosc}
                    onChange={(e) => setResusForm({ ...resusForm, rosc: e.target.checked })}
                  />
                  <label htmlFor="roscCheck" className="text-xs font-bold text-emerald-800">
                    Palpable Carotid Pulse Detected (ROSC)
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submittingAction}
                  className="w-full py-2 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg text-xs"
                >
                  {submittingAction ? "Recording..." : "Record Milestone Event"}
                </button>
              </form>

              {/* Event Feed */}
              <div className="bg-slate-900 text-white p-4 rounded-xl flex flex-col">
                <div className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-2">
                  Timestamped Resuscitation Log
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 max-h-[340px]">
                  {resusEvents.length === 0 ? (
                    <div className="text-xs text-slate-500 italic py-8 text-center">
                      No resuscitation events logged yet. Log the first milestone above.
                    </div>
                  ) : (
                    resusEvents.map((evt, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-800 border border-slate-700 text-xs">
                        <div className="flex justify-between items-center font-bold text-red-400">
                          <span>{evt.eventType}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{evt.elapsedTime}</span>
                        </div>
                        {evt.dose && <div className="text-[11px] text-slate-300">Dose: {evt.dose} ({evt.rhythm})</div>}
                        {evt.notes && <div className="text-[11px] text-slate-400 italic">"{evt.notes}"</div>}
                        {evt.rosc && <div className="text-[11px] font-bold text-emerald-400">✓ ROSC Achieved</div>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Trauma Assessment & ISS Calculator */}
      {traumaModal && selectedCase && (
        <div className="module-form-overlay" onClick={() => setTraumaModal(false)}>
          <div
            className="module-form-panel emergency-modal max-w-2xl"
            onClick={(e) => e.stopPropagation()}
            style={{ '--module-form-accent': '#f59e0b' } as any}
          >
            <div className="module-form-head border-b p-4 bg-amber-800 text-white flex justify-between items-center">
              <div>
                <span className="text-xs uppercase tracking-wider text-amber-200">Advanced Trauma Life Support (ATLS)</span>
                <h3 className="text-lg font-bold">
                  Trauma Assessment & ISS Calculator · {selectedCase.patientName}
                </h3>
              </div>
              <button type="button" className="text-white text-xl font-bold" onClick={() => setTraumaModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleTraumaSubmit} className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex justify-between items-center">
                <div>
                  <div className="text-xs font-semibold text-slate-600">Calculated Injury Severity Score (ISS)</div>
                  <div className="text-2xl font-black" style={{ color: issSeverityLabel.color }}>
                    {calculatedIss}
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className="px-3 py-1 rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: issSeverityLabel.color }}
                  >
                    {issSeverityLabel.text}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Mechanism of Injury</label>
                <select
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  value={traumaForm.mechanism}
                  onChange={(e) => setTraumaForm({ ...traumaForm, mechanism: e.target.value })}
                >
                  <option value="RTA_HIGH_SPEED">Motor Vehicle Crash (High Speed / Rollover)</option>
                  <option value="RTA_PEDESTRIAN">Pedestrian vs Automobile</option>
                  <option value="FALL_FROM_HEIGHT">Fall from Height (&gt; 3 meters)</option>
                  <option value="ASSAULT_BLUNT">Blunt Force Assault</option>
                  <option value="GUNSHOT_PENETRATING">Penetrating Trauma / Gunshot Wound</option>
                  <option value="STAB_WOUND">Penetrating Trauma / Stab Wound</option>
                  <option value="CRUSH_INDUSTRIAL">Industrial / Crush Injury</option>
                  <option value="BLAST_BURN">Thermal / Chemical / Blast Injury</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase">
                  Abbreviated Injury Scale (AIS 0-6 per Region)
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { label: "Head & Neck", key: "headAis" },
                    { label: "Face", key: "faceAis" },
                    { label: "Chest / Thorax", key: "chestAis" },
                    { label: "Abdomen / Pelvic Contents", key: "abdomenAis" },
                    { label: "Extremities / Pelvic Girdle", key: "extremitiesAis" },
                    { label: "External / Burn", key: "externalAis" },
                  ].map((field) => (
                    <div key={field.key} className="p-2 border rounded-lg bg-slate-50">
                      <label className="text-[11px] font-semibold text-slate-700">{field.label}</label>
                      <select
                        className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                        value={(traumaForm as any)[field.key]}
                        onChange={(e) =>
                          setTraumaForm({ ...traumaForm, [field.key]: Number(e.target.value) })
                        }
                      >
                        <option value="0">0 - No Injury</option>
                        <option value="1">1 - Minor</option>
                        <option value="2">2 - Moderate</option>
                        <option value="3">3 - Serious</option>
                        <option value="4">4 - Severe</option>
                        <option value="5">5 - Critical</option>
                        <option value="6">6 - Maximal (Fatal)</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 border rounded-xl bg-slate-50 space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase">Medico-Legal / Police Case Data</div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-600">Police Station</label>
                    <input
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      placeholder="e.g. Central Police"
                      value={traumaForm.policeStation}
                      onChange={(e) => setTraumaForm({ ...traumaForm, policeStation: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600">Officer Name / Number</label>
                    <input
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      placeholder="e.g. Cpl. Mwangi"
                      value={traumaForm.officerName}
                      onChange={(e) => setTraumaForm({ ...traumaForm, officerName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600">Occurrence Book (OB) No.</label>
                    <input
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      placeholder="e.g. OB 42/23/11/2026"
                      value={traumaForm.obNumber}
                      onChange={(e) => setTraumaForm({ ...traumaForm, obNumber: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingAction}
                className="w-full py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-lg text-xs"
              >
                {submittingAction ? "Saving ATLS Assessment..." : "Save Trauma Assessment"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: STAT Order Pathway */}
      {statOrderModal && selectedCase && (
        <div className="module-form-overlay" onClick={() => setStatOrderModal(false)}>
          <div
            className="module-form-panel emergency-modal max-w-lg"
            onClick={(e) => e.stopPropagation()}
            style={{ '--module-form-accent': '#8b5cf6' } as any}
          >
            <div className="module-form-head border-b p-4 bg-purple-900 text-white flex justify-between items-center">
              <div>
                <span className="text-xs uppercase tracking-wider text-purple-200">Emergency Priority Order</span>
                <h3 className="text-lg font-bold">🧪 STAT Diagnostics · {selectedCase.patientName}</h3>
              </div>
              <button type="button" className="text-white text-xl font-bold" onClick={() => setStatOrderModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleStatOrderSubmit} className="p-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Target Department</label>
                <select
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  value={statForm.serviceType}
                  onChange={(e) => setStatForm({ ...statForm, serviceType: e.target.value })}
                >
                  <option value="LABORATORY">Emergency Laboratory (STAT)</option>
                  <option value="RADIOLOGY">Emergency Imaging / Radiology (STAT)</option>
                  <option value="PHARMACY">Emergency Pharmacy / Crash Cart Replenishment</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Pre-configured Emergency Protocol</label>
                <select
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  value={statForm.testPreset}
                  onChange={(e) => {
                    const val = e.target.value;
                    const presets: Record<string, string> = {
                      ABG_LACTATE: "Arterial Blood Gas (ABG) + Blood Lactate & Electrolytes",
                      STAT_CARDIAC: "STAT High-Sensitivity Troponin I + ECG + D-Dimer",
                      TRAUMA_PANEL: "Trauma Panel: Type & Crossmatch (4U PRBC), CBC, Coagulation (PT/INR, aPTT)",
                      EFAST_US: "Bedside Extended Focused Assessment with Sonography for Trauma (eFAST)",
                      PORTABLE_CXR: "STAT Portable Chest & Pelvis X-Ray",
                      PAN_SCAN_CT: "Polytrauma Whole-Body CT Pan-Scan (Head, Neck, Thorax, Abdo-Pelvis)",
                    };
                    setStatForm({
                      ...statForm,
                      testPreset: val,
                      orderDetails: presets[val] || "Custom STAT order",
                    });
                  }}
                >
                  <option value="ABG_LACTATE">🩸 ABG + Lactate + Electrolytes (Point-of-Care)</option>
                  <option value="STAT_CARDIAC">💓 STAT Cardiac Panel (Troponin I + ECG + D-Dimer)</option>
                  <option value="TRAUMA_PANEL">🩸 Trauma Panel (Crossmatch 4U PRBC, CBC, Coagulation)</option>
                  <option value="EFAST_US">📻 Bedside eFAST Ultrasound</option>
                  <option value="PORTABLE_CXR">📻 STAT Portable CXR & Pelvis X-Ray</option>
                  <option value="PAN_SCAN_CT">📻 Polytrauma Whole-Body CT Pan-Scan</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Order Description</label>
                <input
                  type="text"
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  value={statForm.orderDetails}
                  onChange={(e) => setStatForm({ ...statForm, orderDetails: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Clinical Indication / Emergency Justification</label>
                <textarea
                  rows={2}
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  value={statForm.clinicalNotes}
                  onChange={(e) => setStatForm({ ...statForm, clinicalNotes: e.target.value })}
                />
              </div>

              <div className="p-2.5 rounded bg-purple-50 text-[11px] text-purple-900 border border-purple-200">
                ⚡ STAT orders bypass regular queues and are assigned top-priority tokens with immediate SMS/Pusher notification to on-duty staff.
              </div>

              <button
                type="submit"
                disabled={submittingAction}
                className="w-full py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-lg text-xs"
              >
                {submittingAction ? "Dispatching STAT Order..." : "Send STAT Priority Order"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Formal Disposition Matrix */}
      {dispositionModal && selectedCase && (
        <div className="module-form-overlay" onClick={() => setDispositionModal(false)}>
          <div
            className="module-form-panel emergency-modal max-w-xl"
            onClick={(e) => e.stopPropagation()}
            style={{ '--module-form-accent': '#10b981' } as any}
          >
            <div className="module-form-head border-b p-4 bg-emerald-900 text-white flex justify-between items-center">
              <div>
                <span className="text-xs uppercase tracking-wider text-emerald-200">Emergency Outcome Gateway</span>
                <h3 className="text-lg font-bold">🚪 Formal ED Disposition · {selectedCase.patientName}</h3>
              </div>
              <button type="button" className="text-white text-xl font-bold" onClick={() => setDispositionModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleDispositionSubmit} className="p-4 space-y-3 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-slate-700">Formal Outcome Disposition</label>
                <select
                  className="w-full text-xs p-2 rounded border bg-white mt-1 font-semibold"
                  value={dispoForm.outcome}
                  onChange={(e) => setDispoForm({ ...dispoForm, outcome: e.target.value })}
                >
                  <option value="DISCHARGED">🏠 Discharged Home (Routine / Follow-up)</option>
                  <option value="ADMITTED">🛏️ Admitted to Inpatient Ward</option>
                  <option value="TRANSFERRED_TO_ICU">🫁 Transferred to Intensive Care Unit (ICU)</option>
                  <option value="TRANSFERRED_TO_OT">🔪 Emergency Transfer to Operating Theatre</option>
                  <option value="REFERRED">🚑 External Referral / Inter-Hospital Transfer</option>
                  <option value="LEFT_WITHOUT_BEING_SEEN">🚶 Left Without Being Seen (LWBS)</option>
                  <option value="ABSCONDED">⚠️ Patient Absconded from Care</option>
                  <option value="DECEASED">✝️ Pronounced Deceased / Mortuary Transfer</option>
                </select>
              </div>

              {dispoForm.outcome === "DISCHARGED" && (
                <div className="space-y-2 border-t pt-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Final Diagnosis</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      placeholder="e.g. Acute Gastroenteritis, Mild Concussion"
                      value={dispoForm.finalDiagnosis}
                      onChange={(e) => setDispoForm({ ...dispoForm, finalDiagnosis: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Treatment Summary & Meds</label>
                    <textarea
                      required
                      rows={2}
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      placeholder="e.g. IV rehydration given, prescribed Oral Ciprofloxacin 500mg BD x 5d"
                      value={dispoForm.treatmentProvided}
                      onChange={(e) => setDispoForm({ ...dispoForm, treatmentProvided: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Red-Flag Return Precautions</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      value={dispoForm.returnPrecautions}
                      onChange={(e) => setDispoForm({ ...dispoForm, returnPrecautions: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {dispoForm.outcome === "ADMITTED" && (
                <div className="space-y-2 border-t pt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Destination Ward</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      value={dispoForm.destinationWard}
                      onChange={(e) => setDispoForm({ ...dispoForm, destinationWard: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Admitting Consultant</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      placeholder="Dr. Specialist"
                      value={dispoForm.responsibleClinician}
                      onChange={(e) => setDispoForm({ ...dispoForm, responsibleClinician: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {(dispoForm.outcome === "LEFT_WITHOUT_BEING_SEEN" || dispoForm.outcome === "ABSCONDED") && (
                <div className="space-y-2 border-t pt-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Last Known Location</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      value={dispoForm.lastKnownLocation}
                      onChange={(e) => setDispoForm({ ...dispoForm, lastKnownLocation: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Staff / Security Notified</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      value={dispoForm.staffNotified}
                      onChange={(e) => setDispoForm({ ...dispoForm, staffNotified: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {dispoForm.outcome === "DECEASED" && (
                <div className="space-y-2 border-t pt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Time of Pronouncement</label>
                    <input
                      required
                      type="datetime-local"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      value={dispoForm.deathTime}
                      onChange={(e) => setDispoForm({ ...dispoForm, deathTime: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Pronouncing Physician</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-1.5 rounded border bg-white mt-1"
                      value={dispoForm.pronouncingDoctor}
                      onChange={(e) => setDispoForm({ ...dispoForm, pronouncingDoctor: e.target.value })}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingAction}
                className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs"
              >
                {submittingAction ? "Processing Disposition..." : "Confirm Formal Disposition"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Bay Transfer & Tracking */}
      {bayModal && selectedCase && (
        <div className="module-form-overlay" onClick={() => setBayModal(false)}>
          <div
            className="module-form-panel emergency-modal max-w-sm"
            onClick={(e) => e.stopPropagation()}
            style={{ '--module-form-accent': '#3b82f6' } as any}
          >
            <div className="module-form-head border-b p-4 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-400">Bay Management</span>
                <h3 className="text-base font-bold">Transfer ED Bay</h3>
              </div>
              <button type="button" className="text-white text-xl font-bold" onClick={() => setBayModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleBayTransfer} className="p-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Select Target ED Bay</label>
                <select
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  value={transferBay}
                  onChange={(e) => setTransferBay(e.target.value)}
                >
                  {ED_BAYS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Transfer Reason / Notes</label>
                <input
                  type="text"
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  placeholder="e.g. Stepped down from Resus to Observation"
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={submittingAction}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs"
              >
                {submittingAction ? "Transferring..." : "Confirm Bay Relocation"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: Full ER Admission / Registration */}
      {registerModal && (
        <div className="module-form-overlay" onClick={() => setRegisterModal(false)}>
          <div
            className="module-form-panel emergency-modal max-w-2xl"
            onClick={(e) => e.stopPropagation()}
            style={{ '--module-form-accent': '#dc2626' } as any}
          >
            <div className="module-form-head border-b p-4 bg-rose-900 text-white flex justify-between items-center">
              <div>
                <span className="text-xs uppercase tracking-wider text-rose-200">Emergency Department Intake</span>
                <h3 className="text-lg font-bold">Admit Emergency Patient</h3>
              </div>
              <button type="button" className="text-white text-xl font-bold" onClick={() => setRegisterModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleRegister} className="p-4 space-y-3 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Identity Pathway</label>
                  <select
                    className="w-full text-xs p-2 rounded border bg-white mt-1"
                    value={formData.identityType}
                    onChange={(e) => setFormData({ ...formData, identityType: e.target.value })}
                  >
                    <option value="REGISTERED">Registered Patient (MRN Lookup)</option>
                    <option value="TEMPORARY">Temporary / Unknown Patient</option>
                  </select>
                </div>

                {formData.identityType === "REGISTERED" ? (
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Patient ID / MRN *</label>
                    <input
                      required
                      type="text"
                      className="w-full text-xs p-2 rounded border bg-white mt-1"
                      placeholder="Scan or enter MRN"
                      value={formData.patientId}
                      onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Estimated Gender / Age</label>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <select
                        className="text-xs p-2 rounded border bg-white"
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      >
                        <option value="UNKNOWN">Unknown</option>
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                      <input
                        type="text"
                        className="text-xs p-2 rounded border bg-white"
                        placeholder="Age ~35"
                        value={formData.estimatedAge}
                        onChange={(e) => setFormData({ ...formData, estimatedAge: e.target.value })}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Triage Priority</label>
                  <select
                    className="w-full text-xs p-2 rounded border bg-white mt-1 font-bold"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="RED">🔴 Red (Resuscitation / Immediate)</option>
                    <option value="ORANGE">🟠 Orange (Emergent &lt;10m)</option>
                    <option value="YELLOW">🟡 Yellow (Urgent &lt;60m)</option>
                    <option value="GREEN">🟢 Green (Non-Urgent)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Arrival Mode</label>
                  <select
                    className="w-full text-xs p-2 rounded border bg-white mt-1"
                    value={formData.modeOfArrival}
                    onChange={(e) => setFormData({ ...formData, modeOfArrival: e.target.value })}
                  >
                    <option value="AMBULANCE">Ambulance Dispatch</option>
                    <option value="WALK_IN">Walk-in</option>
                    <option value="POLICE">Police Escort</option>
                    <option value="REFERRAL">Inter-facility Referral</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Initial Bay Assignment</label>
                  <select
                    className="w-full text-xs p-2 rounded border bg-white mt-1"
                    value={formData.initialBay}
                    onChange={(e) => setFormData({ ...formData, initialBay: e.target.value })}
                  >
                    {ED_BAYS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Chief Complaint *</label>
                <textarea
                  required
                  rows={2}
                  className="w-full text-xs p-2 rounded border bg-white mt-1"
                  placeholder="Primary emergency presenting symptom..."
                  value={formData.chiefComplaint}
                  onChange={(e) => setFormData({ ...formData, chiefComplaint: e.target.value })}
                />
              </div>

              {/* Baseline Vitals */}
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                <div>
                  <label className="text-[11px] text-slate-600">Temp (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full text-xs p-1.5 rounded border bg-white mt-0.5"
                    value={formData.temperatureC}
                    onChange={(e) => setFormData({ ...formData, temperatureC: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600">Pulse (bpm)</label>
                  <input
                    type="number"
                    className="w-full text-xs p-1.5 rounded border bg-white mt-0.5"
                    value={formData.pulseBpm}
                    onChange={(e) => setFormData({ ...formData, pulseBpm: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600">BP (mmHg)</label>
                  <input
                    type="text"
                    placeholder="120/80"
                    className="w-full text-xs p-1.5 rounded border bg-white mt-0.5"
                    value={formData.bloodPressure}
                    onChange={(e) => setFormData({ ...formData, bloodPressure: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600">SpO2 (%)</label>
                  <input
                    type="number"
                    className="w-full text-xs p-1.5 rounded border bg-white mt-0.5"
                    value={formData.spo2}
                    onChange={(e) => setFormData({ ...formData, spo2: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600">Resp Rate</label>
                  <input
                    type="number"
                    className="w-full text-xs p-1.5 rounded border bg-white mt-0.5"
                    value={formData.respiratoryRate}
                    onChange={(e) => setFormData({ ...formData, respiratoryRate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600">GCS (3-15)</label>
                  <input
                    type="number"
                    min="3"
                    max="15"
                    className="w-full text-xs p-1.5 rounded border bg-white mt-0.5"
                    value={formData.gcsTotal}
                    onChange={(e) => setFormData({ ...formData, gcsTotal: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={registering}
                className="w-full py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-lg text-xs"
              >
                {registering ? "Admitting Case..." : "Admit Patient to Emergency"}
              </button>
            </form>
          </div>
        </div>
      )}

      {showOrdersWorklist && (
        <OrderInbox
          destinationModule="EMERGENCY"
          onClose={() => setShowOrdersWorklist(false)}
        />
      )}
    </>
  );
}
