import { useEffect, useState } from "react";
import { ArrowLeft, Activity, ClipboardList, Stethoscope, TestTube2, CheckCircle2, Calendar } from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { navigateToPath } from "../lib/navigation";
import { VitalsForm } from "../components/clinical/VitalsForm";
import { NursingNoteForm } from "../components/clinical/NursingNoteForm";

const SELECTED_ADMISSION_KEY = "hmis_ipd_workspace_admission";

type WorkspaceTab = "vitals" | "rounds" | "orders" | "discharge";

export default function InpatientWardWorkspaceView() {
  const [admission, setAdmission] = useState<any>(null);
  const [activeAdmissions, setActiveAdmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("vitals");
  const [notice, setNotice] = useState("");
  const [savingReadiness, setSavingReadiness] = useState(false);

  // Ward round state
  const [wardRounds, setWardRounds] = useState<any[]>([]);
  const [roundForm, setRoundForm] = useState({
    subjective: "",
    objective: "",
    assessment: "",
    plan: "",
    doctorId: "",
  });
  const [savingRound, setSavingRound] = useState(false);

  // Orders state
  const [orders, setOrders] = useState<any[]>([]);
  const [orderForm, setOrderForm] = useState({
    orderType: "LABORATORY",
    clinicalIndication: "",
    priority: "ROUTINE",
  });
  const [savingOrder, setSavingOrder] = useState(false);

  // Discharge readiness & outcome
  const [edd, setEdd] = useState("");
  const [readiness, setReadiness] = useState({
    clinicalClearance: false,
    medicationReconciliation: false,
    nursingEducation: false,
    billingClearance: false,
  });
  const [dischargeOutcome, setDischargeOutcome] = useState("ROUTINE");
  const [dischargeNotes, setDischargeNotes] = useState("");
  const [processingDischarge, setProcessingDischarge] = useState(false);

  const loadAdmissionDetails = async (current: any) => {
    setAdmission(current);
    if (current?.id) {
      sessionStorage.setItem(SELECTED_ADMISSION_KEY, String(current.id));
    }
    const [roundsRes, ordersRes] = await Promise.all([
      api.get(`/ipd/${current.id}/ward-rounds`).catch(() => ({ data: [] })),
      api.get(`/ipd/${current.id}/orders`).catch(() => ({ data: [] })),
    ]);
    const roundsPayload = roundsRes.data?.data ?? roundsRes.data;
    const ordersPayload = ordersRes.data?.data ?? ordersRes.data;
    setWardRounds(Array.isArray(roundsPayload) ? roundsPayload : []);
    setOrders(Array.isArray(ordersPayload) ? ordersPayload : []);
  };

  const fetchAdmission = async () => {
    const admissionId =
      sessionStorage.getItem(SELECTED_ADMISSION_KEY) ||
      new URLSearchParams(window.location.search).get("admissionId") ||
      "";

    try {
      setLoading(true);
      const res = await api.get("/ipd/active");
      const raw = res.data?.data ?? res.data;
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
      setActiveAdmissions(list);
      const current = list.find((a: any) => String(a.id) === String(admissionId));
      if (current) {
        await loadAdmissionDetails(current);
      } else {
        setAdmission(null);
      }
    } catch (err) {
      console.error("Failed to load admission workspace", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAdmission();
  }, []);

  useLiveRefresh(() => void fetchAdmission(), { intervalMs: 30000 });

  const goBack = () => {
    sessionStorage.removeItem(SELECTED_ADMISSION_KEY);
    navigateToPath("/ipd");
  };

  const submitWardRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admission?.id) return;
    if (!roundForm.subjective || !roundForm.assessment || !roundForm.plan) {
      setNotice("Subjective, assessment, and plan are required for a ward round.");
      return;
    }
    setSavingRound(true);
    try {
      await api.post(`/ipd/${admission.id}/ward-rounds`, {
        ...roundForm,
        doctorId: roundForm.doctorId || admission.admittingClinician || "Attending Physician",
      });
      setNotice("Ward round progress note saved successfully.");
      setRoundForm({ subjective: "", objective: "", assessment: "", plan: "", doctorId: "" });
      const roundsRes = await api.get(`/ipd/${admission.id}/ward-rounds`);
      setWardRounds(Array.isArray(roundsRes.data) ? roundsRes.data : []);
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to record ward round.");
    } finally {
      setSavingRound(false);
    }
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admission?.id) return;
    if (!orderForm.clinicalIndication) {
      setNotice("Clinical indication is required.");
      return;
    }
    setSavingOrder(true);
    try {
      await api.post(`/ipd/${admission.id}/orders`, {
        ...orderForm,
        destinationModule:
          orderForm.orderType === "LABORATORY"
            ? "LABORATORY"
            : orderForm.orderType === "RADIOLOGY"
              ? "RADIOLOGY"
              : "PHARMACY",
      });
      setNotice(`${orderForm.orderType} order submitted to receiving department.`);
      setOrderForm({ orderType: "LABORATORY", clinicalIndication: "", priority: "ROUTINE" });
      const ordersRes = await api.get(`/ipd/${admission.id}/orders`);
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to submit clinical order.");
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDischargeAction = async () => {
    if (!admission?.id) return;
    setProcessingDischarge(true);
    try {
      if (dischargeOutcome === "LAMA") {
        await api.patch(`/ipd/${admission.id}/lifecycle`, {
          status: "LEFT_AGAINST_MEDICAL_ADVICE",
          reason: dischargeNotes || "Patient left against medical advice with risks explained",
        });
        setNotice("Admission recorded as Left Against Medical Advice (LAMA).");
      } else if (dischargeOutcome === "ABSCONDED") {
        await api.patch(`/ipd/${admission.id}/lifecycle`, {
          status: "ABSCONDED",
          reason: dischargeNotes || "Patient absconded from ward. Security notified.",
        });
        setNotice("Admission recorded as Absconded.");
      } else if (dischargeOutcome === "DIED") {
        await api.patch(`/ipd/${admission.id}/lifecycle`, {
          status: "DIED",
          reason: dischargeNotes || "Clinical death verified. Mortuary notified.",
        });
        setNotice("Clinical death recorded. Mortuary handover initiated.");
      } else {
        await api.patch(`/ipd/${admission.id}/discharge`, {
          outcome: "Routine discharge",
          finalDiagnosis: admission.initialDiagnosis || "Treated inpatient",
          notes: dischargeNotes,
        });
        setNotice("Patient officially discharged. Bed released.");
      }
      setTimeout(() => goBack(), 1500);
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Discharge action failed.");
    } finally {
      setProcessingDischarge(false);
    }
  };

  const handleSaveReadiness = async () => {
    if (!admission?.id) return;
    setSavingReadiness(true);
    try {
      const res = await api.patch(`/ipd/${admission.id}/discharge-readiness`, {
        clinicalClearance: readiness.clinicalClearance,
        nursingClearance: readiness.nursingEducation,
        medicationReconciled: readiness.medicationReconciliation,
        billingCleared: readiness.billingClearance,
        educationCompleted: readiness.nursingEducation,
        notes: edd ? `Expected discharge date: ${edd}` : undefined,
      });
      setNotice(
        res.data?.ready
          ? "All discharge readiness gates cleared."
          : "Discharge readiness checklist saved.",
      );
    } catch (err: any) {
      setNotice(err?.response?.data?.message || "Failed to save discharge readiness.");
    } finally {
      setSavingReadiness(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading Ward Workspace...</div>;
  }

  if (!admission) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h1 className="text-xl font-bold">Inpatient Ward Workspace</h1>
            <p className="text-sm text-muted-foreground">
              Select an active inpatient admission to open vitals, ward rounds, orders, and discharge readiness.
            </p>
          </div>
          <button type="button" className="ml-btn ml-btn-secondary ml-btn-sm" onClick={goBack}>
            Back to Inpatient
          </button>
        </div>
        {activeAdmissions.length === 0 ? (
          <div className="p-6 rounded-lg border text-center space-y-3">
            <p className="text-sm text-muted-foreground">No active inpatient admissions were found for this facility.</p>
            <button type="button" className="ml-btn ml-btn-primary ml-btn-sm" onClick={goBack}>
              Go to Inpatient Census
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeAdmissions.map((row: any) => {
              const name =
                [row?.patient?.firstName, row?.patient?.lastName].filter(Boolean).join(" ") ||
                row?.patientName ||
                "Unknown patient";
              const bed = row?.currentBed
                ? `${row.currentBed.ward?.name || "Ward"} · ${row.currentBed.bedNumber}`
                : "No bed assigned";
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => void loadAdmissionDetails(row)}
                  className="text-left p-4 rounded-lg border hover:border-blue-500 transition bg-white dark:bg-slate-900 space-y-1"
                >
                  <div className="font-bold text-sm">{name}</div>
                  <div className="text-xs text-muted-foreground">{bed} · {row.status}</div>
                  <div className="text-xs text-muted-foreground">{row.initialDiagnosis || row.admissionNumber || row.id}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const patient = admission.patient;
  const bedInfo = admission.currentBed
    ? `${admission.currentBed.bedNumber} (${admission.currentBed.ward?.name})`
    : "No Bed Assigned";

  return (
    <div className="ipd-ward-workspace max-w-6xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4 flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={goBack}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition"
            aria-label="Back to Inpatient"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              {patient?.firstName} {patient?.lastName}
              <span className="text-sm font-normal px-2.5 py-0.5 bg-green-100 text-green-700 rounded-full border border-green-200">
                Ward: {bedInfo}
              </span>
              <span className="text-sm font-normal px-2.5 py-0.5 bg-blue-100 text-blue-700 rounded-full border border-blue-200">
                MRN: {patient?.patientCode || "—"}
              </span>
            </h1>
            <p className="text-sm text-slate-500 flex gap-4 mt-1 flex-wrap">
              <span>Admission ID: {admission.admissionNumber}</span>
              <span>Admitted: {admission.admissionDate ? new Date(admission.admissionDate).toLocaleDateString() : "—"}</span>
              <span>LOS: {admission.lengthOfStayDays || 1} Days</span>
              <span>Payer: {admission.insuranceScheme || "Cash / Self-Pay"}</span>
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${activeTab === "vitals" ? "bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400" : "text-slate-600"}`}
            onClick={() => setActiveTab("vitals")}
          >
            Vitals & Nursing
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${activeTab === "rounds" ? "bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400" : "text-slate-600"}`}
            onClick={() => setActiveTab("rounds")}
          >
            Ward Rounds ({wardRounds.length})
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${activeTab === "orders" ? "bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400" : "text-slate-600"}`}
            onClick={() => setActiveTab("orders")}
          >
            Orders & Results ({orders.length})
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${activeTab === "discharge" ? "bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400" : "text-slate-600"}`}
            onClick={() => setActiveTab("discharge")}
          >
            Discharge & Outflow
          </button>
        </div>
      </div>

      {notice ? <div className="workflow-notice is-success">{notice}</div> : null}

      {/* Tab 1: Vitals & Nursing */}
      {activeTab === "vitals" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-4">
            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border">
              <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-blue-500" /> Daily Vitals Observation
              </h4>
              <p className="text-sm text-slate-500 mb-4">
                Record round vitals and clinical observations.
              </p>
              <VitalsForm
                visitId={admission.visitId}
                patientId={admission.patientId}
                onSuccess={() => setNotice("Vitals saved successfully for this admission.")}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border">
              <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2">
                <ClipboardList className="w-4 h-4 text-purple-500" /> Ward Nursing Notes & MAR
              </h4>
              <p className="text-sm text-slate-500 mb-4">
                Document daily nursing care, fluid balance, and medication administrations.
              </p>
              <NursingNoteForm
                visitId={admission.visitId}
                onSuccess={() => setNotice("Nursing note saved successfully.")}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Ward Rounds */}
      {activeTab === "rounds" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-xl border space-y-4">
            <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-emerald-600" /> Record Daily Ward Round
            </h4>
            <form onSubmit={submitWardRound} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Subjective (Patient Progress)</label>
                <textarea
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-900"
                  rows={2}
                  value={roundForm.subjective}
                  onChange={(e) => setRoundForm((p) => ({ ...p, subjective: e.target.value }))}
                  placeholder="Patient overnight progress, symptoms, sleep..."
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Objective (Examination & Labs)</label>
                <textarea
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-900"
                  rows={2}
                  value={roundForm.objective}
                  onChange={(e) => setRoundForm((p) => ({ ...p, objective: e.target.value }))}
                  placeholder="Chest, abdomen, surgical site, lab trends..."
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Assessment</label>
                <input
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-900"
                  value={roundForm.assessment}
                  onChange={(e) => setRoundForm((p) => ({ ...p, assessment: e.target.value }))}
                  placeholder="Current clinical status & differential"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Plan</label>
                <textarea
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-900"
                  rows={2}
                  value={roundForm.plan}
                  onChange={(e) => setRoundForm((p) => ({ ...p, plan: e.target.value }))}
                  placeholder="Medication changes, investigations, fluid management..."
                  required
                />
              </div>
              <button
                type="submit"
                disabled={savingRound}
                className="w-full py-2 bg-emerald-600 text-white rounded-md text-sm font-semibold hover:bg-emerald-700 transition"
              >
                {savingRound ? "Recording..." : "Save Ward Round Note"}
              </button>
            </form>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-xl border space-y-3">
            <h4 className="font-bold text-slate-700 dark:text-slate-200">Previous Ward Rounds</h4>
            {wardRounds.length === 0 ? (
              <p className="text-xs text-muted-foreground">No ward round entries recorded yet.</p>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto">
                {wardRounds.map((round) => (
                  <div key={round.id} className="p-3 bg-white dark:bg-slate-900 border rounded-lg text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
                      <span>{round.doctorId || "Clinician"}</span>
                      <span>{new Date(round.encounterDate || round.createdAt).toLocaleDateString()}</span>
                    </div>
                    {round.hpi && <p><strong>S:</strong> {round.hpi}</p>}
                    {round.examinationFindings && <p><strong>O:</strong> {round.examinationFindings}</p>}
                    {round.assessment && <p><strong>A:</strong> {round.assessment}</p>}
                    {round.plan && <p><strong>P:</strong> {round.plan}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Orders & Results */}
      {activeTab === "orders" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-xl border space-y-4">
            <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <TestTube2 className="w-4 h-4 text-blue-600" /> Order Inpatient Investigation
            </h4>
            <form onSubmit={submitOrder} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Order Category</label>
                <select
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-900"
                  value={orderForm.orderType}
                  onChange={(e) => setOrderForm((p) => ({ ...p, orderType: e.target.value }))}
                >
                  <option value="LABORATORY">Laboratory Investigation</option>
                  <option value="RADIOLOGY">Radiology & Imaging</option>
                  <option value="PHYSIOTHERAPY">Physiotherapy Referral</option>
                  <option value="NUTRITION">Dietary / Clinical Nutrition</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Clinical Indication & Specific Tests</label>
                <textarea
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-900"
                  rows={3}
                  value={orderForm.clinicalIndication}
                  onChange={(e) => setOrderForm((p) => ({ ...p, clinicalIndication: e.target.value }))}
                  placeholder="e.g. Full Blood Count, Serum Electrolytes, CXR, urgent..."
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Urgency</label>
                <select
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-900"
                  value={orderForm.priority}
                  onChange={(e) => setOrderForm((p) => ({ ...p, priority: e.target.value }))}
                >
                  <option value="ROUTINE">Routine</option>
                  <option value="URGENT">Urgent</option>
                  <option value="STAT">STAT (Immediate Emergency)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={savingOrder}
                className="w-full py-2 bg-blue-600 text-white rounded-md text-sm font-semibold hover:bg-blue-700 transition"
              >
                {savingOrder ? "Submitting..." : "Submit Order to Department"}
              </button>
            </form>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-xl border space-y-3">
            <h4 className="font-bold text-slate-700 dark:text-slate-200">Active Inpatient Orders</h4>
            {orders.length === 0 ? (
              <p className="text-xs text-muted-foreground">No active orders found.</p>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto">
                {orders.map((order) => (
                  <div key={order.id} className="p-3 bg-white dark:bg-slate-900 border rounded-lg text-xs space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{order.orderType} · {order.orderNumber}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] ${order.status === "COMPLETED" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                        {order.status}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{order.clinicalIndication}</p>
                    {order.results && order.results.length > 0 && (
                      <div className="mt-2 p-2 bg-slate-50 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
                        <strong>Result:</strong> {order.results[0].interpretation || JSON.stringify(order.results[0].value)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Discharge & Outflow */}
      {activeTab === "discharge" && (
        <div className="bg-slate-50 dark:bg-slate-800 p-6 rounded-xl border space-y-6">
          <div className="border-b pb-4">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Multidisciplinary Discharge Readiness
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Verify clinical clearance, medication reconciliation, and select the appropriate discharge outflow.
            </p>
          </div>

          {/* Expected Date of Discharge */}
          <div className="flex items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-lg border">
            <Calendar className="w-5 h-5 text-blue-500" />
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Expected Date of Discharge (EDD)</label>
              <input
                type="date"
                value={edd}
                onChange={(e) => setEdd(e.target.value)}
                className="mt-1 p-1.5 border rounded text-sm bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Readiness Checklist */}
          <div className="space-y-3 bg-white dark:bg-slate-900 p-4 rounded-lg border">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">Readiness Gates</h4>
              <button
                type="button"
                disabled={savingReadiness}
                onClick={() => void handleSaveReadiness()}
                className="px-3 py-1.5 rounded-md border text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {savingReadiness ? "Saving..." : "Save Checklist"}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={readiness.clinicalClearance}
                  onChange={(e) => setReadiness((p) => ({ ...p, clinicalClearance: e.target.checked }))}
                />
                <span>Attending Doctor Clinical Clearance</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={readiness.medicationReconciliation}
                  onChange={(e) => setReadiness((p) => ({ ...p, medicationReconciliation: e.target.checked }))}
                />
                <span>Medication Reconciliation & Discharge Meds</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={readiness.nursingEducation}
                  onChange={(e) => setReadiness((p) => ({ ...p, nursingEducation: e.target.checked }))}
                />
                <span>Nursing & Family Wound/Care Education</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={readiness.billingClearance}
                  onChange={(e) => setReadiness((p) => ({ ...p, billingClearance: e.target.checked }))}
                />
                <span>Billing & Insurance Financial Clearance</span>
              </label>
            </div>
          </div>

          {/* Outflow Selection */}
          <div className="space-y-3 bg-white dark:bg-slate-900 p-4 rounded-lg border">
            <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">Discharge Outflow & Disposition</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">Discharge Destination / Outcome</label>
                <select
                  value={dischargeOutcome}
                  onChange={(e) => setDischargeOutcome(e.target.value)}
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-800"
                >
                  <option value="ROUTINE">Routine Discharge (Discharged Home)</option>
                  <option value="LAMA">Left Against Medical Advice (LAMA / AMA)</option>
                  <option value="ABSCONDED">Patient Absconded (Ward Alert)</option>
                  <option value="DIED">Deceased (Initiate Mortuary Handover)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">Clinical Notes & Discharge Summary</label>
                <textarea
                  value={dischargeNotes}
                  onChange={(e) => setDischargeNotes(e.target.value)}
                  placeholder="Summary of hospitalization, follow-up instructions, risks explained..."
                  rows={2}
                  className="w-full p-2 border rounded text-sm bg-white dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Execution Button */}
          <button
            type="button"
            onClick={handleDischargeAction}
            disabled={processingDischarge}
            className={`w-full py-3 rounded-lg text-white font-bold transition flex items-center justify-center gap-2 ${
              dischargeOutcome === "DIED"
                ? "bg-slate-900 hover:bg-black"
                : dischargeOutcome === "LAMA" || dischargeOutcome === "ABSCONDED"
                ? "bg-amber-600 hover:bg-amber-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {processingDischarge ? (
              "Processing..."
            ) : dischargeOutcome === "DIED" ? (
              "Record Clinical Death & Notify Mortuary"
            ) : dischargeOutcome === "LAMA" ? (
              "Authorize Left Against Medical Advice (LAMA)"
            ) : dischargeOutcome === "ABSCONDED" ? (
              "Record Absconded Patient & Notify Security"
            ) : (
              "Complete Official Inpatient Discharge"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
