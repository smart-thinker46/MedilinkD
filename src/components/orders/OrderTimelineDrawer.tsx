import React, { useState } from "react";
import {
  X,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  FileText,
  User,
  ArrowRight,
  ShieldCheck,
  Building,
  RotateCcw,
  CornerDownRight,
} from "lucide-react";
import {
  transitionClinicalOrderStatus,
  addClinicalOrderResult,
  acknowledgeClinicalOrderResult,
} from "../../lib/apiClient";

interface OrderTimelineDrawerProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
  onOrderUpdated?: () => void;
  canPerformFulfilment?: boolean;
}

const LIFECYCLE_STEPS = [
  { key: "SUBMITTED", label: "Ordered & Submitted" },
  { key: "ROUTED", label: "Routed to Department" },
  { key: "RECEIVED", label: "Received & Acknowledged" },
  { key: "ACCEPTED", label: "Accepted by Service" },
  { key: "IN_PROGRESS", label: "Service In Progress" },
  { key: "RESULT_AVAILABLE", label: "Result / Dispense Returned" },
  { key: "RESULT_REVIEWED", label: "Clinician Reviewed" },
  { key: "CLOSED", label: "Fulfilled & Closed" },
];

export function OrderTimelineDrawer({
  order,
  isOpen,
  onClose,
  onOrderUpdated,
  canPerformFulfilment = true,
}: OrderTimelineDrawerProps) {
  const [activeTab, setActiveTab] = useState<"timeline" | "results" | "actions">("timeline");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Result entry state
  const [resultValue, setResultValue] = useState("");
  const [resultInterpretation, setResultInterpretation] = useState("NORMAL");
  const [isCritical, setIsCritical] = useState(false);
  const [criticalReason, setCriticalReason] = useState("");

  // Reject / Cancel reason
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);

  if (!isOpen || !order) return null;

  const currentStatus = String(order.status || "SUBMITTED").toUpperCase();
  const items = Array.isArray(order.metadata?.items) ? order.metadata.items : [];
  const statusHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const results = Array.isArray(order.results) ? order.results : [];
  const acknowledgements = Array.isArray(order.acknowledgements) ? order.acknowledgements : [];

  const handleTransition = async (nextStatus: string, reason?: string) => {
    setActionLoading(true);
    setActionError(null);
    try {
      await transitionClinicalOrderStatus(order.id, nextStatus, reason);
      window.dispatchEvent(new CustomEvent("hmis:clinical-order-updated"));
      if (onOrderUpdated) onOrderUpdated();
    } catch (err: any) {
      setActionError(err?.message || `Failed to transition order to ${nextStatus}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultValue.trim()) {
      setActionError("Please provide a result finding, dispensing note, or outcome value.");
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      await addClinicalOrderResult(order.id, {
        value: { finding: resultValue.trim() },
        interpretation: resultInterpretation,
        status: "FINAL",
        critical: isCritical,
        criticalReason: isCritical ? criticalReason : undefined,
      });
      setResultValue("");
      setIsCritical(false);
      setCriticalReason("");
      window.dispatchEvent(new CustomEvent("hmis:clinical-order-updated"));
      if (onOrderUpdated) onOrderUpdated();
      setActiveTab("results");
    } catch (err: any) {
      setActionError(err?.message || "Failed to record service outcome/result.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcknowledgeResult = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      await acknowledgeClinicalOrderResult(order.id, "REVIEWED", "Clinician verified findings");
      window.dispatchEvent(new CustomEvent("hmis:clinical-order-updated"));
      if (onOrderUpdated) onOrderUpdated();
    } catch (err: any) {
      setActionError(err?.message || "Failed to acknowledge result.");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CLOSED":
      case "RESULT_REVIEWED":
        return "bg-emerald-600 text-white";
      case "RESULT_AVAILABLE":
      case "COMPLETED":
        return "bg-blue-600 text-white";
      case "IN_PROGRESS":
      case "ACCEPTED":
      case "RECEIVED":
        return "bg-amber-600 text-white";
      case "REJECTED":
      case "CANCELLED":
        return "bg-red-600 text-white";
      default:
        return "bg-slate-700 text-white";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
      style={{ borderRadius: "0px" }}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col bg-white border-l border-slate-300 shadow-2xl animate-in slide-in-from-right duration-200"
        style={{ borderRadius: "0px" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <span
              className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${getStatusColor(
                currentStatus,
              )}`}
              style={{ borderRadius: "0px" }}
            >
              {currentStatus}
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                Order #{order.orderNumber || order.id?.slice(0, 8)}
              </h2>
              <p className="text-xs text-slate-300">
                {order.orderType} • {order.priority} • Destination: {order.destinationModule}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            style={{ borderRadius: "0px" }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-100 px-6">
          <button
            onClick={() => setActiveTab("timeline")}
            className={`py-3 px-4 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
              activeTab === "timeline"
                ? "border-emerald-600 bg-white text-emerald-900"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
            style={{ borderRadius: "0px" }}
          >
            Lifecycle Timeline
          </button>
          <button
            onClick={() => setActiveTab("results")}
            className={`py-3 px-4 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
              activeTab === "results"
                ? "border-emerald-600 bg-white text-emerald-900"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
            style={{ borderRadius: "0px" }}
          >
            Results & Outcomes ({results.length})
          </button>
          {canPerformFulfilment && (
            <button
              onClick={() => setActiveTab("actions")}
              className={`py-3 px-4 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                activeTab === "actions"
                  ? "border-emerald-600 bg-white text-emerald-900"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
              style={{ borderRadius: "0px" }}
            >
              Service Actions & Fulfilment
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {actionError && (
            <div
              className="flex items-center gap-3 border border-red-300 bg-red-50 p-4 text-xs text-red-800"
              style={{ borderRadius: "0px" }}
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Patient and Order Summary Card */}
          <div className="border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
            <div className="flex justify-between items-center text-slate-700">
              <span>
                <strong>Patient:</strong> {order.patient?.firstName || "Patient"}{" "}
                {order.patient?.lastName || ""} (MRN: {order.patient?.mrn || order.patientId?.slice(0, 8)})
              </span>
              <span>
                <strong>Encounter:</strong> {order.encounterId?.slice(0, 8)}...
              </span>
            </div>
            <div className="flex justify-between items-center text-slate-700">
              <span>
                <strong>Ordering Clinician:</strong> {order.orderedBy || "Clinician"}
              </span>
              <span>
                <strong>Ordered At:</strong>{" "}
                {order.orderedAt ? new Date(order.orderedAt).toLocaleString() : "Recently"}
              </span>
            </div>
            {order.clinicalIndication && (
              <div className="pt-2 border-t border-slate-200 text-slate-800">
                <strong>Clinical Indication:</strong> {order.clinicalIndication}
              </div>
            )}
            {order.diagnosis?.primary && (
              <div className="text-slate-800">
                <strong>Diagnosis:</strong> {order.diagnosis.primary}
              </div>
            )}
          </div>

          {/* Requested Items */}
          {items.length > 0 && (
            <div className="border border-slate-200 p-4 bg-white">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-3">
                Requested Items / Analytes
              </span>
              <div className="divide-y divide-slate-100">
                {items.map((it: any, idx: number) => (
                  <div key={idx} className="py-2 flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-800">{it.name}</span>
                    <span className="text-slate-500">
                      {it.dosage && `${it.dosage} `}
                      {it.frequency && `${it.frequency} `}
                      {it.duration && `for ${it.duration}`}
                      {it.specimenType && `(${it.specimenType})`}
                      {it.instructions && ` - ${it.instructions}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: TIMELINE */}
          {activeTab === "timeline" && (
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Order Lifecycle Progression
              </span>
              <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
                {LIFECYCLE_STEPS.map((step, idx) => {
                  const isPassed =
                    order.status === step.key ||
                    statusHistory.some((h: any) => h.toStatus === step.key);
                  const isCurrent = order.status === step.key;

                  return (
                    <div key={step.key} className="relative">
                      <div
                        className={`absolute -left-[31px] top-0 flex h-6 w-6 items-center justify-center border-2 bg-white ${
                          isCurrent
                            ? "border-emerald-600 text-emerald-600 font-bold"
                            : isPassed
                            ? "border-emerald-500 bg-emerald-50 text-emerald-600"
                            : "border-slate-300 text-slate-300"
                        }`}
                        style={{ borderRadius: "0px" }}
                      >
                        {isPassed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <span className="text-[10px]">{idx + 1}</span>
                        )}
                      </div>
                      <div className="pl-2">
                        <div className="text-xs font-bold text-slate-800">{step.label}</div>
                        {statusHistory
                          .filter((h: any) => h.toStatus === step.key)
                          .map((hist: any, hIdx: number) => (
                            <div key={hIdx} className="text-[11px] text-slate-500 mt-0.5">
                              {new Date(hist.changedAt).toLocaleString()} by {hist.changedBy || "System"}{" "}
                              {hist.reason && `• ${hist.reason}`}
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: RESULTS */}
          {activeTab === "results" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Documented Service Outcomes
                </span>
                {results.length > 0 &&
                  currentStatus === "RESULT_AVAILABLE" && (
                    <button
                      onClick={handleAcknowledgeResult}
                      disabled={actionLoading}
                      className="bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                      style={{ borderRadius: "0px" }}
                    >
                      Acknowledge & Sign-off Findings
                    </button>
                  )}
              </div>

              {results.length === 0 ? (
                <div className="border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  No laboratory findings, dispensing events, or procedure notes recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {results.map((res: any, idx: number) => (
                    <div
                      key={idx}
                      className={`border p-4 text-xs ${
                        res.critical ? "border-red-400 bg-red-50" : "border-slate-200 bg-white"
                      }`}
                      style={{ borderRadius: "0px" }}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-slate-900">
                          {res.resultType || order.orderType} Result #{idx + 1}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold ${
                            res.critical
                              ? "bg-red-600 text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {res.critical ? "CRITICAL ALERT" : res.interpretation || "FINAL"}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 border border-slate-100 font-mono text-slate-800 whitespace-pre-wrap mb-2">
                        {typeof res.value === "object"
                          ? res.value.finding || JSON.stringify(res.value, null, 2)
                          : String(res.value)}
                      </div>
                      {res.criticalReason && (
                        <div className="text-red-700 font-medium mb-1">
                          Critical Reason: {res.criticalReason}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-400">
                        Reported {new Date(res.producedAt).toLocaleString()} by{" "}
                        {res.producedBy || "Specialist"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: ACTIONS & FULFILMENT */}
          {activeTab === "actions" && canPerformFulfilment && (
            <div className="space-y-6">
              {/* Departmental Progression Actions */}
              <div className="border border-slate-200 p-4 bg-slate-50 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  Workflow Progression
                </span>
                <div className="flex flex-wrap gap-2">
                  {["SUBMITTED", "ROUTED"].includes(currentStatus) && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleTransition("RECEIVED", "Received by worklist")}
                      className="bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      style={{ borderRadius: "0px" }}
                    >
                      Receive & Acknowledge Order
                    </button>
                  )}

                  {["RECEIVED"].includes(currentStatus) && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleTransition("ACCEPTED", "Service request accepted")}
                      className="bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      style={{ borderRadius: "0px" }}
                    >
                      Accept Service Request
                    </button>
                  )}

                  {["ACCEPTED", "RECEIVED"].includes(currentStatus) && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleTransition("IN_PROGRESS", "Fulfilment commenced")}
                      className="bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      style={{ borderRadius: "0px" }}
                    >
                      Start Service Execution (In Progress)
                    </button>
                  )}

                  {!["CLOSED", "CANCELLED", "REJECTED"].includes(currentStatus) && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setShowRejectBox(!showRejectBox)}
                      className="border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      style={{ borderRadius: "0px" }}
                    >
                      {showRejectBox ? "Hide Rejection" : "Reject / Decline Order"}
                    </button>
                  )}
                </div>

                {showRejectBox && (
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <label className="block text-xs font-semibold text-red-700">
                      Reason for Rejection / Return
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g. Specimen hemolyzed, medication out of stock, contraindicated..."
                      className="w-full border border-red-300 p-2 text-xs focus:outline-none"
                      style={{ borderRadius: "0px" }}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={actionLoading || !rejectionReason.trim()}
                        onClick={() => handleTransition("REJECTED", rejectionReason)}
                        className="bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
                        style={{ borderRadius: "0px" }}
                      >
                        Confirm Rejection
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Record Service Outcome / Result Form */}
              <form onSubmit={handleAddResult} className="border border-slate-200 p-4 bg-white space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  Return Service Outcome / Diagnostic Result
                </span>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Findings, Measurements, or Dispensing Records
                  </label>
                  <textarea
                    rows={4}
                    value={resultValue}
                    onChange={(e) => setResultValue(e.target.value)}
                    placeholder="Enter diagnostic report, qualitative findings, dispensing batch/quantity, or procedure summary..."
                    className="w-full border border-slate-300 p-2.5 text-xs text-slate-800 font-mono focus:border-emerald-600 focus:outline-none"
                    style={{ borderRadius: "0px" }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Clinical Interpretation
                    </label>
                    <select
                      value={resultInterpretation}
                      onChange={(e) => setResultInterpretation(e.target.value)}
                      className="w-full border border-slate-300 p-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                      style={{ borderRadius: "0px" }}
                    >
                      <option value="NORMAL">Normal / Expected</option>
                      <option value="ABNORMAL">Abnormal / Pathological</option>
                      <option value="CRITICAL">Critical Alert (Immediate Action Required)</option>
                      <option value="INCONCLUSIVE">Inconclusive / Repeat Advised</option>
                      <option value="COMPLETED">Completed Task</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 pt-5">
                    <input
                      type="checkbox"
                      id="isCrit"
                      checked={isCritical}
                      onChange={(e) => setIsCritical(e.target.checked)}
                      className="h-4 w-4 text-red-600 border-slate-300"
                    />
                    <label htmlFor="isCrit" className="text-xs font-semibold text-red-700">
                      Flag as Critical Urgent Alert
                    </label>
                  </div>
                </div>

                {isCritical && (
                  <div>
                    <label className="block text-xs font-semibold text-red-700 mb-1">
                      Critical Notification Reason
                    </label>
                    <input
                      type="text"
                      value={criticalReason}
                      onChange={(e) => setCriticalReason(e.target.value)}
                      placeholder="e.g. Potassium 6.8 mmol/L, Tension Pneumothorax"
                      className="w-full border border-red-300 p-2 text-xs text-red-800 focus:outline-none"
                      style={{ borderRadius: "0px" }}
                    />
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                    style={{ borderRadius: "0px" }}
                  >
                    {actionLoading ? "Saving Result..." : "Submit & Return Outcome"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3">
          <span className="text-[11px] text-slate-500">
            Medilink Unified Orders Engine • Version {order.version || 1}
          </span>
          <button
            onClick={onClose}
            className="border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            style={{ borderRadius: "0px" }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
