import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  History,
  PauseCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  User,
  X,
  XCircle,
} from "lucide-react";
import {
  acknowledgeClinicalOrderResult,
  addClinicalOrderResult,
  amendClinicalOrder,
  transitionClinicalOrderStatus,
} from "../../lib/apiClient";
import { StatusBadge } from "../workspace/WorkspaceUi";

interface OrderTimelineDrawerProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
  onOrderUpdated?: (updated: any) => void;
  canPerformFulfilment?: boolean;
  canAcknowledgeResult?: boolean;
  inline?: boolean;
}

/**
 * Authoritative clinical order state machine matching
 * Medilink-Backend `ORDER_TRANSITIONS` (`orchestration.service.ts`).
 */
export const CLINICAL_ORDER_TRANSITIONS: Record<string, string[]> = {
  ORDERED: [
    "SUBMITTED",
    "ACCEPTED",
    "RECEIVED",
    "ACKNOWLEDGED",
    "IN_PROGRESS",
    "CANCELLED",
    "REJECTED",
    "ON_HOLD",
    "AMENDED",
  ],
  SUBMITTED: [
    "VALIDATING",
    "ROUTED",
    "RECEIVED",
    "ACCEPTED",
    "REJECTED",
    "CANCELLED",
    "ON_HOLD",
    "CONSENT_REQUIRED",
    "AMENDED",
  ],
  VALIDATING: [
    "ACCEPTED",
    "ROUTED",
    "RECEIVED",
    "REJECTED",
    "REQUIRES_CLARIFICATION",
    "ON_HOLD",
    "AMENDED",
  ],
  ROUTED: [
    "RECEIVED",
    "ACKNOWLEDGED",
    "ACCEPTED",
    "IN_PROGRESS",
    "REJECTED",
    "CANCELLED",
    "ON_HOLD",
    "AMENDED",
  ],
  RECEIVED: [
    "ACKNOWLEDGED",
    "ACCEPTED",
    "IN_PROGRESS",
    "REJECTED",
    "CANCELLED",
    "ON_HOLD",
    "AMENDED",
  ],
  ACKNOWLEDGED: [
    "SCHEDULED",
    "READY",
    "IN_PROGRESS",
    "CANCELLED",
    "REJECTED",
    "DEFERRED",
    "AMENDED",
  ],
  ACCEPTED: [
    "ROUTED",
    "RECEIVED",
    "ACKNOWLEDGED",
    "IN_PROGRESS",
    "REJECTED",
    "CANCELLED",
    "ON_HOLD",
    "AMENDED",
  ],
  SCHEDULED: [
    "READY",
    "IN_PROGRESS",
    "CANCELLED",
    "REJECTED",
    "PATIENT_NO_SHOW",
    "DEFERRED",
  ],
  READY: [
    "IN_PROGRESS",
    "CANCELLED",
    "REJECTED",
    "PATIENT_REFUSED",
    "PATIENT_NO_SHOW",
  ],
  IN_PROGRESS: [
    "COMPLETED",
    "PARTIALLY_COMPLETED",
    "RESULT_AVAILABLE",
    "OUTCOME_AVAILABLE",
    "FAILED",
    "UNABLE_TO_PERFORM",
    "CANCELLED",
    "AMENDED",
  ],
  COMPLETED: [
    "RESULT_AVAILABLE",
    "OUTCOME_AVAILABLE",
    "RESULT_REVIEW_REQUIRED",
    "RESULT_REVIEWED",
    "CLOSED",
    "AMENDED",
  ],
  RESULT_AVAILABLE: [
    "RESULT_REVIEW_REQUIRED",
    "RESULT_REVIEWED",
    "CLOSED",
    "AMENDED",
  ],
  OUTCOME_AVAILABLE: [
    "RESULT_REVIEW_REQUIRED",
    "RESULT_REVIEWED",
    "CLOSED",
    "AMENDED",
  ],
  RESULT_REVIEW_REQUIRED: ["RESULT_REVIEWED", "CLOSED"],
  RESULT_REVIEWED: ["CLOSED", "REOPENED"],
  ON_HOLD: ["SUBMITTED", "CANCELLED", "EXPIRED"],
  DEFERRED: ["SUBMITTED", "CANCELLED", "EXPIRED"],
  REOPENED: ["IN_PROGRESS", "CANCELLED", "CLOSED"],
};

export function getAllowedOrderTransitions(status?: string): string[] {
  const key = String(status || "").trim().toUpperCase();
  return CLINICAL_ORDER_TRANSITIONS[key] || [];
}

export function getOrderStatusTone(
  status?: string,
): "neutral" | "info" | "success" | "warning" | "danger" {
  const s = String(status || "").toUpperCase();
  if (["COMPLETED", "RESULT_REVIEWED", "CLOSED"].includes(s)) return "success";
  if (["RESULT_AVAILABLE", "OUTCOME_AVAILABLE", "RESULT_REVIEW_REQUIRED"].includes(s)) {
    return "info";
  }
  if (
    ["CANCELLED", "REJECTED", "FAILED", "UNABLE_TO_PERFORM", "EXPIRED", "PATIENT_REFUSED", "PATIENT_NO_SHOW"].includes(
      s,
    )
  ) {
    return "danger";
  }
  if (["ON_HOLD", "DEFERRED", "REQUIRES_CLARIFICATION", "CONSENT_REQUIRED", "AMENDED"].includes(s)) {
    return "warning";
  }
  if (["IN_PROGRESS", "ACKNOWLEDGED", "ACCEPTED", "SCHEDULED", "READY", "PARTIALLY_COMPLETED"].includes(s)) {
    return "info";
  }
  return "neutral";
}

const REASON_REQUIRED_STATUSES = new Set([
  "REJECTED",
  "CANCELLED",
  "ON_HOLD",
  "DEFERRED",
  "FAILED",
  "UNABLE_TO_PERFORM",
  "REQUIRES_CLARIFICATION",
  "PATIENT_REFUSED",
  "PATIENT_NO_SHOW",
]);

const ACTION_CATALOG: Array<{
  status: string;
  label: string;
  tone: "primary" | "secondary" | "warning" | "danger";
}> = [
  { status: "RECEIVED", label: "Mark Received", tone: "secondary" },
  { status: "ACCEPTED", label: "Accept Order", tone: "primary" },
  { status: "ACKNOWLEDGED", label: "Acknowledge", tone: "primary" },
  { status: "SCHEDULED", label: "Schedule", tone: "secondary" },
  { status: "READY", label: "Mark Ready", tone: "secondary" },
  { status: "SUBMITTED", label: "Resume / Resubmit", tone: "primary" },
  { status: "IN_PROGRESS", label: "Start Work", tone: "primary" },
  { status: "PARTIALLY_COMPLETED", label: "Partial Complete", tone: "secondary" },
  { status: "COMPLETED", label: "Complete Order", tone: "primary" },
  { status: "ON_HOLD", label: "Place On Hold", tone: "warning" },
  { status: "DEFERRED", label: "Defer", tone: "warning" },
  { status: "REQUIRES_CLARIFICATION", label: "Request Clarification", tone: "warning" },
  { status: "CLOSED", label: "Close Order", tone: "secondary" },
  { status: "REOPENED", label: "Reopen", tone: "warning" },
  { status: "REJECTED", label: "Reject", tone: "danger" },
  { status: "CANCELLED", label: "Cancel", tone: "danger" },
  { status: "FAILED", label: "Mark Failed", tone: "danger" },
  { status: "UNABLE_TO_PERFORM", label: "Unable to Perform", tone: "danger" },
];

function buttonClassForTone(tone: "primary" | "secondary" | "warning" | "danger") {
  if (tone === "primary") return "ml-btn ml-btn-sm ml-btn-primary";
  if (tone === "warning") return "ml-btn ml-btn-sm ml-btn-secondary";
  if (tone === "danger") return "ml-btn ml-btn-sm ml-btn-danger";
  return "ml-btn ml-btn-sm ml-btn-secondary";
}

export function OrderTimelineDrawer({
  order,
  isOpen,
  onClose,
  onOrderUpdated,
  canPerformFulfilment = true,
  canAcknowledgeResult = true,
  inline = false,
}: OrderTimelineDrawerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Reason prompt state (inline form inside panel — no window.prompt)
  const [pendingReasonStatus, setPendingReasonStatus] = useState<string>("");
  const [reasonText, setReasonText] = useState("");

  // Result entry state
  const [showResultForm, setShowResultForm] = useState(false);
  const [resultVal, setResultVal] = useState("");
  const [resultInterpretation, setResultInterpretation] = useState("NORMAL");
  const [resultStatus, setResultStatus] = useState<"PRELIMINARY" | "FINAL" | "CORRECTED">("FINAL");
  const [resultCritical, setResultCritical] = useState(false);
  const [criticalReason, setCriticalReason] = useState("");

  // Amend form state
  const [showAmendForm, setShowAmendForm] = useState(false);
  const [amendReason, setAmendReason] = useState("");
  const [amendIndication, setAmendIndication] = useState("");

  // Acknowledge / review notes
  const [ackNotes, setAckNotes] = useState("");

  const currentStatus = String(order?.status || "").toUpperCase();
  const allowedNext = useMemo(() => getAllowedOrderTransitions(currentStatus), [currentStatus]);
  const allowedSet = useMemo(() => new Set(allowedNext), [allowedNext]);

  const visibleActions = useMemo(
    () => ACTION_CATALOG.filter((action) => allowedSet.has(action.status)),
    [allowedSet],
  );

  if (!isOpen || !order) return null;

  const canAmend = allowedSet.has("AMENDED");
  const canRecordResult =
    canPerformFulfilment &&
    ["IN_PROGRESS", "PARTIALLY_COMPLETED", "COMPLETED", "RESULT_AVAILABLE", "OUTCOME_AVAILABLE"].includes(
      currentStatus,
    );
  const canReviewResult =
    canAcknowledgeResult &&
    (allowedSet.has("RESULT_REVIEWED") ||
      allowedSet.has("CLOSED") ||
      ["RESULT_AVAILABLE", "OUTCOME_AVAILABLE", "RESULT_REVIEW_REQUIRED"].includes(currentStatus));

  const patientFullName = order.patient
    ? `${order.patient.firstName || ""} ${order.patient.lastName || ""}`.trim()
    : order.patientName || "Unknown Patient";

  const notifyOrderChange = (updated: any) => {
    onOrderUpdated?.(updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hmis:clinical-order-updated", { detail: updated }));
    }
  };

  const executeTransition = async (nextStatus: string, reason?: string) => {
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await transitionClinicalOrderStatus(order.id, nextStatus, reason || undefined);
      setPendingReasonStatus("");
      setReasonText("");
      setSuccessMsg(`Order transitioned to ${nextStatus.replace(/_/g, " ")}.`);
      notifyOrderChange(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || `Failed to transition order to ${nextStatus}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleActionClick = (nextStatus: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (REASON_REQUIRED_STATUSES.has(nextStatus)) {
      setPendingReasonStatus(nextStatus);
      setReasonText("");
      return;
    }
    void executeTransition(nextStatus);
  };

  const handleConfirmReasonTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingReasonStatus) return;
    if (!reasonText.trim()) {
      setErrorMsg("Please provide a clinical or operational reason for this action.");
      return;
    }
    await executeTransition(pendingReasonStatus, reasonText.trim());
  };

  const handleRecordResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultVal.trim()) {
      setErrorMsg("Result value or outcome summary is required.");
      return;
    }
    if (resultCritical && !criticalReason.trim()) {
      setErrorMsg("Critical alert reason is required when marking a critical result.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await addClinicalOrderResult(order.id, {
        value: { text: resultVal.trim(), interpretation: resultInterpretation },
        resultType: String(order.orderType || "CLINICAL_OBSERVATION"),
        interpretation: resultInterpretation,
        status: resultStatus,
        critical: resultCritical,
        criticalReason: resultCritical ? criticalReason.trim() : undefined,
      });
      setShowResultForm(false);
      setResultVal("");
      setResultCritical(false);
      setCriticalReason("");
      setSuccessMsg("Result posted to order record.");
      notifyOrderChange(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to record order result.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcknowledge = async (action: "REVIEWED" | "ACKNOWLEDGED" | "CLOSED") => {
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await acknowledgeClinicalOrderResult(
        order.id,
        action,
        ackNotes.trim() || undefined,
      );
      setAckNotes("");
      setSuccessMsg(`Order marked ${action.replace(/_/g, " ")}.`);
      notifyOrderChange(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to sign off result.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAmend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendReason.trim()) {
      setErrorMsg("Amendment reason is required.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await amendClinicalOrder(order.id, {
        reason: amendReason.trim(),
        clinicalIndication: amendIndication.trim() || order.clinicalIndication,
      });
      setShowAmendForm(false);
      setAmendReason("");
      setSuccessMsg("Order amendment recorded.");
      notifyOrderChange(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to amend order.");
    } finally {
      setSubmitting(false);
    }
  };

  const events = Array.isArray(order.events) ? order.events : [];
  const items = Array.isArray(order.items) ? order.items : [];
  const results = Array.isArray(order.results) ? order.results : [];

  const bodyContent = (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "12px",
          padding: inline ? "14px 16px" : "18px 20px",
          borderBottom: "1px solid var(--ml-border)",
          background: "var(--ml-surface-muted)",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <strong style={{ fontSize: "0.98rem", color: "var(--ml-text)" }}>
              Order #{order.orderNumber || String(order.id || "").slice(0, 8)}
            </strong>
            <StatusBadge
              label={currentStatus.replace(/_/g, " ") || "UNKNOWN"}
              tone={getOrderStatusTone(currentStatus)}
            />
            {String(order.priority || "").toUpperCase() === "STAT" ? (
              <StatusBadge label="STAT" tone="danger" />
            ) : order.priority ? (
              <StatusBadge label={String(order.priority)} tone="warning" />
            ) : null}
            {order.isCritical ? <StatusBadge label="CRITICAL" tone="danger" /> : null}
          </div>
          <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "var(--ml-text-muted)" }}>
            {order.orderType || "CLINICAL"} · {order.sourceModule || "CLINICAL"} →{" "}
            {order.destinationModule || "DEPT"}
            {order.createdAt ? ` · Placed ${new Date(order.createdAt).toLocaleString()}` : ""}
          </p>
        </div>
        <button
          type="button"
          className="ml-btn ml-btn-sm ml-btn-secondary"
          onClick={onClose}
          aria-label="Close order details"
        >
          <X size={15} />
          {inline ? "Close" : null}
        </button>
      </div>

      {/* Scrollable Body */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          padding: inline ? "14px 16px" : "18px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        {errorMsg ? (
          <div
            role="alert"
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid rgba(185, 28, 28, 0.25)",
              background: "var(--ml-danger-soft)",
              color: "var(--ml-danger)",
              fontSize: "0.8rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertTriangle size={15} />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {successMsg ? (
          <div
            role="status"
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid rgba(22, 101, 52, 0.25)",
              background: "var(--ml-success-soft)",
              color: "var(--ml-success)",
              fontSize: "0.8rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={15} />
            <span>{successMsg}</span>
          </div>
        ) : null}

        {/* Patient & Clinical Metadata */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "10px",
            padding: "12px",
            borderRadius: "12px",
            border: "1px solid var(--ml-border)",
            background: "var(--ml-surface-subtle)",
          }}
        >
          <div>
            <span style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", color: "var(--ml-text-muted)" }}>
              <User size={12} /> Patient
            </span>
            <strong style={{ display: "block", fontSize: "0.85rem", color: "var(--ml-text)", marginTop: "2px" }}>
              {patientFullName}
            </strong>
            <span style={{ fontSize: "0.74rem", color: "var(--ml-text-muted)" }}>
              MRN: {order.patient?.mrn || order.patient?.patientCode || order.patientId || "—"}
            </span>
          </div>
          <div>
            <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", color: "var(--ml-text-muted)" }}>
              Ordering Clinician & Origin
            </span>
            <strong style={{ display: "block", fontSize: "0.83rem", color: "var(--ml-text)", marginTop: "2px" }}>
              {order.orderedBy || order.requestedByName || "Clinician"}
            </strong>
            <span style={{ fontSize: "0.74rem", color: "var(--ml-text-muted)" }}>
              Encounter: {order.encounterId ? String(order.encounterId).slice(0, 12) : "—"} · Source: {order.sourceModule || "—"}
            </span>
          </div>
        </div>

        {/* Ordered Items & Clinical Indication */}
        <div
          style={{
            padding: "12px",
            borderRadius: "12px",
            border: "1px solid var(--ml-border)",
            background: "var(--ml-surface)",
          }}
        >
          <h4 style={{ margin: "0 0 8px", fontSize: "0.76rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ml-text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
            <FileText size={13} /> Requested Items ({items.length})
          </h4>
          {items.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {items.map((item: any, idx: number) => (
                <div
                  key={item.id || idx}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    background: "var(--ml-surface-subtle)",
                    border: "1px solid var(--ml-border)",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "10px",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "0.83rem", color: "var(--ml-text)" }}>
                      {item.name || item.testName || "Clinical Item"}
                    </strong>
                    {item.code ? (
                      <span style={{ marginLeft: "6px", fontSize: "0.72rem", color: "var(--ml-text-muted)" }}>
                        ({item.code})
                      </span>
                    ) : null}
                    {item.dosage || item.frequency || item.duration || item.instructions ? (
                      <div style={{ fontSize: "0.75rem", color: "var(--ml-text-muted)", marginTop: "2px" }}>
                        {[item.dosage, item.frequency, item.duration, item.instructions].filter(Boolean).join(" · ")}
                      </div>
                    ) : null}
                  </div>
                  <div style={{ textAlign: "right", fontSize: "0.75rem", color: "var(--ml-text-muted)" }}>
                    {item.quantity ? <div>Qty: {item.quantity}</div> : null}
                    {item.specimenType ? <div>{item.specimenType}</div> : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--ml-text-muted)" }}>
              No line items attached to this order.
            </p>
          )}
          {order.clinicalIndication ? (
            <div
              style={{
                marginTop: "10px",
                paddingTop: "8px",
                borderTop: "1px dashed var(--ml-border)",
                fontSize: "0.78rem",
                color: "var(--ml-text)",
              }}
            >
              <strong>Clinical Indication:</strong> {order.clinicalIndication}
            </div>
          ) : null}
        </div>

        {/* Workflow Actions */}
        {canPerformFulfilment && (visibleActions.length > 0 || canRecordResult || canAmend) ? (
          <div
            style={{
              padding: "12px",
              borderRadius: "12px",
              border: "1px solid var(--ml-border)",
              background: "var(--ml-surface-subtle)",
            }}
          >
            <h4 style={{ margin: "0 0 8px", fontSize: "0.76rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ml-text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
              <Activity size={13} /> Order Workflow Actions
            </h4>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {visibleActions.map((act) => (
                <button
                  key={act.status}
                  type="button"
                  disabled={submitting}
                  className={buttonClassForTone(act.tone)}
                  onClick={() => handleActionClick(act.status)}
                >
                  {act.status === "IN_PROGRESS" ? <Play size={12} /> : null}
                  {act.status === "ON_HOLD" || act.status === "DEFERRED" ? <PauseCircle size={12} /> : null}
                  {act.status === "COMPLETED" ? <CheckCircle2 size={12} /> : null}
                  {act.status === "REJECTED" || act.status === "CANCELLED" ? <XCircle size={12} /> : null}
                  {act.status === "REOPENED" ? <RotateCcw size={12} /> : null}
                  <span>{act.label}</span>
                </button>
              ))}
              {canRecordResult ? (
                <button
                  type="button"
                  disabled={submitting}
                  className="ml-btn ml-btn-sm ml-btn-primary"
                  onClick={() => {
                    setShowResultForm((prev) => !prev);
                    setShowAmendForm(false);
                    setPendingReasonStatus("");
                  }}
                >
                  <FileText size={12} />
                  {showResultForm ? "Hide Result Form" : "Record Result"}
                </button>
              ) : null}
              {canAmend ? (
                <button
                  type="button"
                  disabled={submitting}
                  className="ml-btn ml-btn-sm ml-btn-secondary"
                  onClick={() => {
                    setShowAmendForm((prev) => !prev);
                    setAmendIndication(order.clinicalIndication || "");
                    setShowResultForm(false);
                    setPendingReasonStatus("");
                  }}
                >
                  <Edit3 size={12} />
                  Amend Order
                </button>
              ) : null}
            </div>

            {pendingReasonStatus ? (
              <form
                onSubmit={handleConfirmReasonTransition}
                style={{
                  marginTop: "10px",
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid var(--ml-border)",
                  background: "var(--ml-surface)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ml-text)" }}>
                  Reason for {pendingReasonStatus.replace(/_/g, " ")} *
                </label>
                <input
                  type="text"
                  className="pv-input"
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  placeholder={`Enter clinical/operational reason for ${pendingReasonStatus.toLowerCase().replace(/_/g, " ")}`}
                  required
                />
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    type="button"
                    className="ml-btn ml-btn-sm ml-btn-secondary"
                    onClick={() => {
                      setPendingReasonStatus("");
                      setReasonText("");
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className={
                      ["REJECTED", "CANCELLED", "FAILED", "UNABLE_TO_PERFORM"].includes(pendingReasonStatus)
                        ? "ml-btn ml-btn-sm ml-btn-danger"
                        : "ml-btn ml-btn-sm ml-btn-primary"
                    }
                  >
                    Confirm {pendingReasonStatus.replace(/_/g, " ")}
                  </button>
                </div>
              </form>
            ) : null}

            {showAmendForm ? (
              <form
                onSubmit={handleSubmitAmend}
                style={{
                  marginTop: "10px",
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid var(--ml-border)",
                  background: "var(--ml-surface)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ml-text)" }}>
                  Amendment Reason *
                </label>
                <input
                  type="text"
                  className="pv-input"
                  value={amendReason}
                  onChange={(e) => setAmendReason(e.target.value)}
                  placeholder="Clinical justification for amending order"
                  required
                />
                <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ml-text)" }}>
                  Updated Clinical Indication
                </label>
                <input
                  type="text"
                  className="pv-input"
                  value={amendIndication}
                  onChange={(e) => setAmendIndication(e.target.value)}
                  placeholder="Updated indication"
                />
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    type="button"
                    className="ml-btn ml-btn-sm ml-btn-secondary"
                    onClick={() => setShowAmendForm(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="ml-btn ml-btn-sm ml-btn-primary">
                    Save Amendment
                  </button>
                </div>
              </form>
            ) : null}

            {showResultForm ? (
              <form
                onSubmit={handleRecordResult}
                style={{
                  marginTop: "10px",
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid var(--ml-border)",
                  background: "var(--ml-surface)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <textarea
                  rows={3}
                  className="pv-input"
                  style={{ height: "auto", padding: "8px 10px" }}
                  value={resultVal}
                  onChange={(e) => setResultVal(e.target.value)}
                  placeholder="Enter quantitative result, clinical narrative, or outcome..."
                  required
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <select
                    className="pv-select"
                    value={resultInterpretation}
                    onChange={(e) => setResultInterpretation(e.target.value)}
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="ABNORMAL">Abnormal</option>
                    <option value="CRITICAL_HIGH">Critical High</option>
                    <option value="CRITICAL_LOW">Critical Low</option>
                    <option value="POSITIVE">Positive</option>
                    <option value="NEGATIVE">Negative</option>
                  </select>
                  <select
                    className="pv-select"
                    value={resultStatus}
                    onChange={(e) => setResultStatus(e.target.value as any)}
                  >
                    <option value="PRELIMINARY">Preliminary</option>
                    <option value="FINAL">Final Verified</option>
                    <option value="CORRECTED">Corrected</option>
                  </select>
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.78rem", fontWeight: 700, color: "var(--ml-danger)" }}>
                  <input
                    type="checkbox"
                    checked={resultCritical}
                    onChange={(e) => setResultCritical(e.target.checked)}
                  />
                  Critical Result (triggers immediate alert)
                </label>
                {resultCritical ? (
                  <input
                    type="text"
                    className="pv-input"
                    value={criticalReason}
                    onChange={(e) => setCriticalReason(e.target.value)}
                    placeholder="Critical panic value reason *"
                  />
                ) : null}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    type="button"
                    className="ml-btn ml-btn-sm ml-btn-secondary"
                    onClick={() => setShowResultForm(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="ml-btn ml-btn-sm ml-btn-primary">
                    {submitting ? "Posting..." : "Post Result"}
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        ) : null}

        {/* Clinical Results & Sign-off */}
        {results.length > 0 ? (
          <div
            style={{
              padding: "12px",
              borderRadius: "12px",
              border: "1px solid var(--ml-border)",
              background: "var(--ml-surface)",
            }}
          >
            <h4 style={{ margin: "0 0 8px", fontSize: "0.76rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ml-text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
              <ShieldCheck size={13} /> Clinical Results ({results.length})
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {results.map((res: any) => (
                <div
                  key={res.id || res.createdAt}
                  style={{
                    padding: "9px 10px",
                    borderRadius: "8px",
                    border: res.isCritical
                      ? "1px solid rgba(185, 28, 28, 0.35)"
                      : "1px solid var(--ml-border)",
                    background: res.isCritical ? "var(--ml-danger-soft)" : "var(--ml-surface-subtle)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", marginBottom: "4px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                      <StatusBadge label={res.status || "FINAL"} tone="info" />
                      {res.isCritical ? <StatusBadge label="CRITICAL VALUE" tone="danger" /> : null}
                    </div>
                    <span style={{ fontSize: "0.72rem", color: "var(--ml-text-muted)" }}>
                      {res.recordedAt ? new Date(res.recordedAt).toLocaleString() : ""}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.81rem", color: "var(--ml-text)", whiteSpace: "pre-wrap" }}>
                    {typeof res.value === "string"
                      ? res.value
                      : res.value?.text || JSON.stringify(res.value)}
                  </div>
                  {res.interpretation ? (
                    <div style={{ fontSize: "0.74rem", color: "var(--ml-text-muted)", marginTop: "4px" }}>
                      Interpretation: <strong>{res.interpretation}</strong>
                    </div>
                  ) : null}
                  {res.acknowledgedBy ? (
                    <div style={{ fontSize: "0.74rem", color: "var(--ml-success)", fontWeight: 700, marginTop: "4px" }}>
                      Signed off by {res.acknowledgedBy}
                      {res.acknowledgedAt ? ` · ${new Date(res.acknowledgedAt).toLocaleString()}` : ""}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            {canReviewResult ? (
              <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
                <input
                  type="text"
                  className="pv-input"
                  value={ackNotes}
                  onChange={(e) => setAckNotes(e.target.value)}
                  placeholder="Optional clinician sign-off note"
                />
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {allowedSet.has("RESULT_REVIEWED") ? (
                    <button
                      type="button"
                      disabled={submitting}
                      className="ml-btn ml-btn-sm ml-btn-primary"
                      onClick={() => void handleAcknowledge("REVIEWED")}
                    >
                      Mark Reviewed & Acknowledge
                    </button>
                  ) : null}
                  {allowedSet.has("CLOSED") ? (
                    <button
                      type="button"
                      disabled={submitting}
                      className="ml-btn ml-btn-sm ml-btn-secondary"
                      onClick={() => void handleAcknowledge("CLOSED")}
                    >
                      Sign-Off & Close Order
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Audit Timeline */}
        <div
          style={{
            padding: "12px",
            borderRadius: "12px",
            border: "1px solid var(--ml-border)",
            background: "var(--ml-surface)",
          }}
        >
          <h4 style={{ margin: "0 0 8px", fontSize: "0.76rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ml-text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
            <History size={13} /> Lifecycle & Audit Timeline ({events.length})
          </h4>
          {events.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {events.map((ev: any, idx: number) => (
                <div
                  key={ev.id || idx}
                  style={{
                    paddingLeft: "10px",
                    borderLeft: "2px solid var(--ml-primary-light)",
                    fontSize: "0.78rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                    <strong style={{ color: "var(--ml-text)" }}>
                      {String(ev.eventType || ev.status || "EVENT").replace(/_/g, " ")}
                    </strong>
                    <span style={{ fontSize: "0.72rem", color: "var(--ml-text-muted)" }}>
                      {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : ""}
                    </span>
                  </div>
                  {ev.notes || ev.reason ? (
                    <div style={{ color: "var(--ml-text-muted)", marginTop: "2px" }}>
                      {ev.notes || ev.reason}
                    </div>
                  ) : null}
                  {ev.actorName ? (
                    <div style={{ fontSize: "0.71rem", color: "var(--ml-text-muted)", marginTop: "1px" }}>
                      By: {ev.actorName}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.78rem", color: "var(--ml-text-muted)" }}>
              <Clock size={13} />
              <span>Order created {order.createdAt ? new Date(order.createdAt).toLocaleString() : "recently"}.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (inline) {
    return bodyContent;
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 55,
        display: "flex",
        justifyContent: "flex-end",
        background: "rgba(15, 23, 42, 0.45)",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${order.orderNumber || order.id || ""}`}
    >
      <div
        style={{
          width: "min(560px, 100vw)",
          height: "100%",
          background: "var(--ml-surface)",
          boxShadow: "var(--ml-shadow-xl)",
          borderLeft: "1px solid var(--ml-border)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {bodyContent}
      </div>
    </div>
  );
}
