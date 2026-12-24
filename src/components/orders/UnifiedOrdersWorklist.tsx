import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  fetchClinicalOrderById,
  fetchClinicalOrders,
  fetchDepartmentClinicalOrders,
  resolveOrderModuleAliases,
  transitionClinicalOrderStatus,
} from "../../lib/apiClient";
import {
  StatusBadge,
  WorkspaceErrorBanner,
  WorkspacePagination,
  WorkspaceStatCard,
} from "../workspace/WorkspaceUi";
import {
  getAllowedOrderTransitions,
  getOrderStatusTone,
  OrderTimelineDrawer,
} from "./OrderTimelineDrawer";

interface UnifiedOrdersWorklistProps {
  destinationModule?: string;
  sourceModule?: string;
  patientId?: string;
  encounterId?: string;
  title?: string;
  compact?: boolean;
  onOrderSelected?: (order: any) => void;
}

type StatusBucket =
  | "ACTIVE"
  | "ALL"
  | "NEW_ACK"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "RESULTS"
  | "COMPLETED"
  | "REJECTED_CANCELLED";

type DateWindow = "ALL" | "TODAY" | "7D" | "30D";
type SortMode = "NEWEST" | "PRIORITY" | "STATUS";
type ScopeMode = "INCOMING" | "OUTGOING" | "ALL";

const NEW_ACK_SET = new Set(["ORDERED", "SUBMITTED", "VALIDATING", "ROUTED", "RECEIVED"]);
const IN_PROGRESS_SET = new Set([
  "ACKNOWLEDGED",
  "ACCEPTED",
  "SCHEDULED",
  "READY",
  "IN_PROGRESS",
  "PARTIALLY_COMPLETED",
]);
const HOLD_SET = new Set(["ON_HOLD", "DEFERRED", "REQUIRES_CLARIFICATION", "CONSENT_REQUIRED", "AMENDED"]);
const RESULTS_SET = new Set(["RESULT_AVAILABLE", "OUTCOME_AVAILABLE", "RESULT_REVIEW_REQUIRED"]);
const COMPLETED_SET = new Set(["COMPLETED", "RESULT_REVIEWED", "CLOSED"]);
const REJECTED_CANCELLED_SET = new Set([
  "CANCELLED",
  "REJECTED",
  "FAILED",
  "UNABLE_TO_PERFORM",
  "EXPIRED",
  "PATIENT_REFUSED",
  "PATIENT_NO_SHOW",
]);

const PRIORITY_WEIGHT: Record<string, number> = {
  STAT: 5,
  URGENT: 4,
  ASAP: 3,
  ROUTINE: 2,
  SCHEDULED: 1,
};

function matchesBucket(statusRaw: string, bucket: StatusBucket): boolean {
  const s = String(statusRaw || "").toUpperCase();
  if (bucket === "ALL") return true;
  if (bucket === "ACTIVE") return !COMPLETED_SET.has(s) && !REJECTED_CANCELLED_SET.has(s);
  if (bucket === "NEW_ACK") return NEW_ACK_SET.has(s);
  if (bucket === "IN_PROGRESS") return IN_PROGRESS_SET.has(s);
  if (bucket === "ON_HOLD") return HOLD_SET.has(s);
  if (bucket === "RESULTS") return RESULTS_SET.has(s);
  if (bucket === "COMPLETED") return COMPLETED_SET.has(s);
  if (bucket === "REJECTED_CANCELLED") return REJECTED_CANCELLED_SET.has(s);
  return true;
}

function classifyOrderLoadError(message?: string | null, status?: number, denied?: boolean) {
  const msg = String(message || "");
  const lower = msg.toLowerCase();
  if (lower.includes("not licensed for the selected facility")) {
    return {
      kind: "facility_unlicensed" as const,
      title: "Facility Not Covered by Current License",
      description:
        "This HMIS installation is not licensed for the selected facility. Switch to a licensed facility or activate a license covering this facility code to view live orders.",
      badge: "License Mismatch",
      isError: false,
      retryable: true,
    };
  }
  if (lower.includes("offline verification grace period") || lower.includes("offline_grace_expired")) {
    return {
      kind: "license_offline_grace" as const,
      title: "Offline License Grace Period Expired",
      description:
        msg || "Reconnect to the licensing server to refresh and verify this facility license.",
      badge: "Re-verification Required",
      isError: false,
      retryable: true,
    };
  }
  if (lower.includes("clock rollback") || lower.includes("clock_tampered")) {
    return {
      kind: "license_clock_tampered" as const,
      title: "System Clock Verification Required",
      description:
        msg || "A system clock rollback was detected. Correct the server date/time and reconnect to verify the license.",
      badge: "Clock Check Required",
      isError: true,
      retryable: true,
    };
  }
  if (
    lower.includes("signature") ||
    lower.includes("unknown_signing_key") ||
    lower.includes("signature_invalid") ||
    lower.includes("signing key")
  ) {
    return {
      kind: "license_signature_invalid" as const,
      title: "License Verification Key or Signature Issue",
      description:
        msg || "The facility license signature could not be verified. Contact MediLink support to refresh the license or public verification keys.",
      badge: "Signature Verification",
      isError: true,
      retryable: true,
    };
  }
  if (lower.includes("module is not enabled for your license")) {
    return {
      kind: "module_unlicensed" as const,
      title: "Orders Module Not Enabled in License",
      description:
        "Your current license plan does not enable this clinical orders module. Contact your system administrator to review module entitlements.",
      badge: "Module Entitlement",
      isError: false,
      retryable: false,
    };
  }
  if (lower.includes("license") && (lower.includes("expired") || lower.includes("inactive") || lower.includes("revoked"))) {
    return {
      kind: "license_expired" as const,
      title: "Facility License Inactive or Expired",
      description:
        msg || "Renew or reactivate your facility license to resume clinical order processing.",
      badge: "License Expired",
      isError: false,
      retryable: true,
    };
  }
  if (status === 401 || lower.includes("session expired")) {
    return {
      kind: "auth_expired" as const,
      title: "Session Verification Required",
      description: "Your HMIS session has expired. Sign in again to access clinical orders.",
      badge: "HTTP 401",
      isError: true,
      retryable: true,
    };
  }
  if (denied || status === 403) {
    return {
      kind: "permission_denied" as const,
      title: "Orders Access Restricted by Role",
      description:
        msg || "Your assigned role does not have permission to view orders for this department.",
      badge: "Permission Required",
      isError: false,
      retryable: false,
    };
  }
  return {
    kind: "server_error" as const,
    title: "Orders Could Not Be Loaded",
    description: msg || "A server or connectivity error occurred while loading clinical orders.",
    badge: status ? `HTTP ${status}` : "Connection Issue",
    isError: true,
    retryable: true,
  };
}

export function UnifiedOrdersWorklist({
  destinationModule,
  sourceModule,
  patientId,
  encounterId,
  title = "Departmental Order Inbox",
  compact = false,
  onOrderSelected,
}: UnifiedOrdersWorklistProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadStatus, setLoadStatus] = useState<number | undefined>(undefined);
  const [loadDenied, setLoadDenied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const [scopeMode, setScopeMode] = useState<ScopeMode>("INCOMING");
  const [statusBucket, setStatusBucket] = useState<StatusBucket>("ACTIVE");
  const [orderTypeFilter, setOrderTypeFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [dateWindow, setDateWindow] = useState<DateWindow>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("PRIORITY");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const departmentAliases = useMemo(
    () => (destinationModule ? resolveOrderModuleAliases(destinationModule) : []),
    [destinationModule],
  );

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setLoadStatus(undefined);
    setLoadDenied(false);
    try {
      let result;
      if (patientId || encounterId) {
        result = await fetchClinicalOrders({
          patientId,
          encounterId,
          sourceModule,
          destinationModule,
          limit: 200,
        });
      } else if (scopeMode === "INCOMING" && destinationModule) {
        result = await fetchDepartmentClinicalOrders({
          destinationModule,
          sourceModule,
          limit: 200,
        });
      } else if (scopeMode === "OUTGOING" && (sourceModule || destinationModule)) {
        result = await fetchClinicalOrders({
          sourceModule: sourceModule || departmentAliases[0] || destinationModule,
          limit: 200,
        });
      } else {
        result = await fetchClinicalOrders({
          limit: 200,
        });
      }

      if (result.error) {
        setOrders([]);
        setLoadStatus(result.status);
        setLoadDenied(Boolean(result.denied));
        setLoadError(result.error);
        return;
      }

      setOrders(result.data);
      setLastSyncedAt(new Date());
      setSelectedOrder((current: any) => {
        if (!current) return null;
        return result.data.find((o: any) => o.id === current.id) || current;
      });
    } catch (err: any) {
      setOrders([]);
      setLoadError(String(err?.message || "Failed to load clinical orders."));
    } finally {
      setLoading(false);
    }
  }, [patientId, encounterId, scopeMode, destinationModule, sourceModule, departmentAliases]);

  useEffect(() => {
    void loadOrders();
    const timer = window.setInterval(() => {
      void loadOrders();
    }, 15000);
    const handleOrderEvent = () => {
      void loadOrders();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("hmis:clinical-order-created", handleOrderEvent);
      window.addEventListener("hmis:clinical-order-updated", handleOrderEvent);
    }
    return () => {
      window.clearInterval(timer);
      if (typeof window !== "undefined") {
        window.removeEventListener("hmis:clinical-order-created", handleOrderEvent);
        window.removeEventListener("hmis:clinical-order-updated", handleOrderEvent);
      }
    };
  }, [loadOrders]);

  // Non-double-counted mutually-exclusive lifecycle counters + STAT/critical overlay count
  const stats = useMemo(() => {
    let awaitingAck = 0;
    let inProgress = 0;
    let onHold = 0;
    let resultsReady = 0;
    let completed = 0;
    let rejectedCancelled = 0;
    let statOrCritical = 0;

    for (const o of orders) {
      const s = String(o?.status || "").toUpperCase();
      if (NEW_ACK_SET.has(s)) awaitingAck += 1;
      else if (IN_PROGRESS_SET.has(s)) inProgress += 1;
      else if (HOLD_SET.has(s)) onHold += 1;
      else if (RESULTS_SET.has(s)) resultsReady += 1;
      else if (COMPLETED_SET.has(s)) completed += 1;
      else if (REJECTED_CANCELLED_SET.has(s)) rejectedCancelled += 1;

      const isActive = !COMPLETED_SET.has(s) && !REJECTED_CANCELLED_SET.has(s);
      if (isActive && (String(o?.priority || "").toUpperCase() === "STAT" || Boolean(o?.isCritical))) {
        statOrCritical += 1;
      }
    }

    return {
      total: orders.length,
      awaitingAck,
      inProgress,
      onHold,
      resultsReady,
      completed,
      rejectedCancelled,
      statOrCritical,
    };
  }, [orders]);

  const orderTypeOptions = useMemo(() => {
    const types = new Set<string>();
    for (const o of orders) {
      if (o?.orderType) types.add(String(o.orderType).toUpperCase());
    }
    return Array.from(types).sort();
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const now = Date.now();

    const list = orders.filter((order) => {
      if (!matchesBucket(order.status, statusBucket)) return false;

      if (orderTypeFilter !== "ALL" && String(order.orderType || "").toUpperCase() !== orderTypeFilter) {
        return false;
      }

      if (priorityFilter === "CRITICAL_STAT") {
        const isCrit =
          String(order.priority || "").toUpperCase() === "STAT" || Boolean(order.isCritical);
        if (!isCrit) return false;
      } else if (priorityFilter !== "ALL" && String(order.priority || "").toUpperCase() !== priorityFilter) {
        return false;
      }

      if (dateWindow !== "ALL" && order.createdAt) {
        const createdMs = new Date(order.createdAt).getTime();
        if (dateWindow === "TODAY") {
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          if (createdMs < todayStart.getTime()) return false;
        } else if (dateWindow === "7D" && now - createdMs > 7 * 86400_000) {
          return false;
        } else if (dateWindow === "30D" && now - createdMs > 30 * 86400_000) {
          return false;
        }
      }

      if (!term) return true;
      const patientName = order.patient
        ? `${order.patient.firstName || ""} ${order.patient.lastName || ""}`.trim().toLowerCase()
        : String(order.patientName || "").toLowerCase();
      const mrn = String(order.patient?.mrn || order.patient?.patientCode || "").toLowerCase();
      const orderNum = String(order.orderNumber || order.id || "").toLowerCase();
      const itemNames = Array.isArray(order.items)
        ? order.items.map((i: any) => i.name || i.testName || "").join(" ").toLowerCase()
        : "";
      const indication = String(order.clinicalIndication || "").toLowerCase();
      const src = String(order.sourceModule || "").toLowerCase();
      const dst = String(order.destinationModule || "").toLowerCase();

      return (
        patientName.includes(term) ||
        mrn.includes(term) ||
        orderNum.includes(term) ||
        itemNames.includes(term) ||
        indication.includes(term) ||
        src.includes(term) ||
        dst.includes(term)
      );
    });

    list.sort((a, b) => {
      if (sortMode === "PRIORITY") {
        const ca = a.isCritical ? 10 : 0;
        const cb = b.isCritical ? 10 : 0;
        const pa = PRIORITY_WEIGHT[String(a.priority || "").toUpperCase()] || 0;
        const pb = PRIORITY_WEIGHT[String(b.priority || "").toUpperCase()] || 0;
        if (cb + pb !== ca + pa) return cb + pb - (ca + pa);
      } else if (sortMode === "STATUS") {
        const cmp = String(a.status || "").localeCompare(String(b.status || ""));
        if (cmp !== 0) return cmp;
      }
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });

    return list;
  }, [orders, statusBucket, orderTypeFilter, priorityFilter, dateWindow, searchTerm, sortMode]);

  useEffect(() => {
    setPage(1);
  }, [statusBucket, orderTypeFilter, priorityFilter, dateWindow, searchTerm, scopeMode]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedOrders = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, safePage, pageSize]);

  const handleQuickTransition = async (order: any, nextStatus: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBusyOrderId(order.id);
    setActionError(null);
    try {
      const updated = await transitionClinicalOrderStatus(order.id, nextStatus);
      setOrders((prev) => prev.map((row) => (row.id === order.id ? updated : row)));
      if (selectedOrder?.id === order.id) setSelectedOrder(updated);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("hmis:clinical-order-updated", { detail: updated }));
      }
    } catch (err: any) {
      setActionError(err?.message || `Could not transition order to ${nextStatus}`);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSelectRow = (order: any) => {
    setSelectedOrder(order);
    onOrderSelected?.(order);
    if (order?.id) {
      void fetchClinicalOrderById(String(order.id)).then((full) => {
        if (full && full.id === order.id) {
          setSelectedOrder((curr: any) => (curr?.id === full.id ? full : curr));
          setOrders((prev) => prev.map((row) => (row.id === full.id ? full : row)));
        }
      });
    }
  };

  const errorMeta = useMemo(
    () => (loadError ? classifyOrderLoadError(loadError, loadStatus, loadDenied) : null),
    [loadError, loadStatus, loadDenied],
  );
  const isAccessBlocked = Boolean(
    errorMeta &&
      ["facility_unlicensed", "module_unlicensed", "license_expired", "permission_denied", "auth_expired"].includes(
        errorMeta.kind,
      ),
  );
  const activeFilterCount =
    (statusBucket !== "ACTIVE" ? 1 : 0) +
    (orderTypeFilter !== "ALL" ? 1 : 0) +
    (priorityFilter !== "ALL" ? 1 : 0) +
    (dateWindow !== "ALL" ? 1 : 0) +
    (searchTerm.trim() ? 1 : 0);

  const resetFilters = () => {
    setStatusBucket("ACTIVE");
    setOrderTypeFilter("ALL");
    setPriorityFilter("ALL");
    setDateWindow("ALL");
    setSearchTerm("");
    setSortMode("PRIORITY");
    setPage(1);
  };

  return (
    <div className="ml-orders-workbench">
      {/* Compact Header Strip */}
      <div className="ml-orders-topbar">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <Activity size={17} style={{ color: "var(--ml-brand)" }} />
            <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 800, color: "var(--ml-text)" }}>
              {title}
            </h3>
            {destinationModule && departmentAliases.length > 1 ? (
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: "999px",
                  background: "var(--ml-brand-soft)",
                  color: "var(--ml-brand)",
                }}
              >
                Routing: {departmentAliases.join(" + ")}
              </span>
            ) : null}
          </div>
          <p style={{ margin: "2px 0 0", fontSize: "0.74rem", color: "var(--ml-text-muted)" }}>
            Cross-module clinical order queue, SLA tracking, fulfilment transitions, and result sign-off.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span className="ml-orders-sync-pill" title="Auto-refreshes every 15 seconds">
            <span className="ml-orders-sync-dot" aria-hidden="true" />
            <span>
              {lastSyncedAt
                ? `Live · ${lastSyncedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                : "Live · 15s"}
            </span>
          </span>
          {!patientId && !encounterId && destinationModule ? (
            <div style={{ display: "inline-flex", borderRadius: "10px", border: "1px solid var(--ml-border)", padding: "2px", background: "var(--ml-surface-2)" }}>
              {(
                [
                  ["INCOMING", "Dept Inbox"],
                  ["OUTGOING", "Sent Orders"],
                  ["ALL", "Facility All"],
                ] as Array<[ScopeMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setScopeMode(mode)}
                  className={
                    scopeMode === mode ? "ml-btn ml-btn-sm ml-btn-primary" : "ml-btn ml-btn-sm ml-btn-ghost"
                  }
                  style={{ height: "28px", fontSize: "0.72rem" }}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className="ml-btn ml-btn-sm ml-btn-secondary"
            onClick={() => void loadOrders()}
            disabled={loading}
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {actionError ? (
        <WorkspaceErrorBanner
          title="Order Action Failed"
          message={actionError}
          onRetry={() => setActionError(null)}
          retryLabel="Dismiss"
        />
      ) : null}

      {/* When blocked by license or RBAC, render an informative restriction panel instead of fake "Restricted" KPI counts */}
      {isAccessBlocked && errorMeta ? (
        <section
          className={`ml-license-gate ${errorMeta.isError ? "is-error" : ""}`}
          role="alert"
          aria-label={errorMeta.title}
        >
          <div className="ml-license-gate-icon">
            {errorMeta.kind.includes("license") ? (
              <KeyRound size={22} />
            ) : errorMeta.kind === "auth_expired" ? (
              <ShieldAlert size={22} />
            ) : (
              <Lock size={22} />
            )}
          </div>
          <h4>{errorMeta.title}</h4>
          <p>{errorMeta.description}</p>
          <div className="ml-license-gate-meta">
            <StatusBadge label={errorMeta.badge} tone={errorMeta.isError ? "danger" : "warning"} />
            {destinationModule ? (
              <StatusBadge label={`Queue: ${departmentAliases.join(" / ") || destinationModule}`} tone="neutral" />
            ) : null}
            <StatusBadge label={`Scope: ${scopeMode}`} tone="neutral" />
          </div>
          <div className="ml-license-gate-actions">
            {errorMeta.retryable ? (
              <button
                type="button"
                className="ml-btn ml-btn-sm ml-btn-primary"
                onClick={() => void loadOrders()}
                disabled={loading}
              >
                <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
                <span>Retry Verification</span>
              </button>
            ) : null}
          </div>
        </section>
      ) : (
        <>
          {loadError && errorMeta ? (
            <WorkspaceErrorBanner
              title={errorMeta.title}
              message={errorMeta.description}
              denied={false}
              onRetry={() => void loadOrders()}
            />
          ) : null}

          {/* Summary KPIs (clickable filters, mutually exclusive lifecycle counts) */}
          {!compact ? (
            <div className="ml-orders-kpi-grid">
              <WorkspaceStatCard
                label="Awaiting Ack / New"
                value={loadError ? "—" : stats.awaitingAck}
                hint="Ordered / Routed"
                tone={stats.awaitingAck > 0 ? "warning" : "neutral"}
                active={statusBucket === "NEW_ACK"}
                loading={loading && orders.length === 0}
                error={Boolean(loadError)}
                onClick={() => setStatusBucket((prev) => (prev === "NEW_ACK" ? "ACTIVE" : "NEW_ACK"))}
              />
              <WorkspaceStatCard
                label="In Progress"
                value={loadError ? "—" : stats.inProgress}
                hint="Accepted / Active"
                tone="info"
                active={statusBucket === "IN_PROGRESS"}
                loading={loading && orders.length === 0}
                error={Boolean(loadError)}
                onClick={() =>
                  setStatusBucket((prev) => (prev === "IN_PROGRESS" ? "ACTIVE" : "IN_PROGRESS"))
                }
              />
              <WorkspaceStatCard
                label="STAT / Critical"
                value={loadError ? "—" : stats.statOrCritical}
                hint="Priority escalation"
                tone={stats.statOrCritical > 0 ? "danger" : "neutral"}
                active={priorityFilter === "CRITICAL_STAT"}
                loading={loading && orders.length === 0}
                error={Boolean(loadError)}
                onClick={() => {
                  setStatusBucket("ACTIVE");
                  setPriorityFilter((prev) => (prev === "CRITICAL_STAT" ? "ALL" : "CRITICAL_STAT"));
                }}
              />
              <WorkspaceStatCard
                label="On Hold / Deferred"
                value={loadError ? "—" : stats.onHold}
                hint="Clarification / Hold"
                tone={stats.onHold > 0 ? "warning" : "neutral"}
                active={statusBucket === "ON_HOLD"}
                loading={loading && orders.length === 0}
                error={Boolean(loadError)}
                onClick={() => setStatusBucket((prev) => (prev === "ON_HOLD" ? "ACTIVE" : "ON_HOLD"))}
              />
              <WorkspaceStatCard
                label="Results Ready"
                value={loadError ? "—" : stats.resultsReady}
                hint="Needs review"
                tone={stats.resultsReady > 0 ? "info" : "neutral"}
                active={statusBucket === "RESULTS"}
                loading={loading && orders.length === 0}
                error={Boolean(loadError)}
                onClick={() => setStatusBucket((prev) => (prev === "RESULTS" ? "ACTIVE" : "RESULTS"))}
              />
              <WorkspaceStatCard
                label="Completed / Closed"
                value={loadError ? "—" : stats.completed}
                hint={`Cancelled: ${stats.rejectedCancelled}`}
                tone="success"
                active={statusBucket === "COMPLETED"}
                loading={loading && orders.length === 0}
                error={Boolean(loadError)}
                onClick={() =>
                  setStatusBucket((prev) => (prev === "COMPLETED" ? "ACTIVE" : "COMPLETED"))
                }
              />
            </div>
          ) : null}

          {/* Compact Horizontal Adaptive Filter Toolbar */}
          <div className="ml-orders-filter-bar">
            <div style={{ position: "relative", minWidth: 0 }}>
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--ml-text-muted)",
                }}
              />
              <input
                type="text"
                className="pv-input"
                style={{ width: "100%", paddingLeft: "30px" }}
                placeholder="Search order #, patient, MRN, item..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="pv-select"
              value={statusBucket}
              onChange={(e) => setStatusBucket(e.target.value as StatusBucket)}
              aria-label="Filter by order status"
            >
              <option value="ACTIVE">Open & Active</option>
              <option value="NEW_ACK">Awaiting Ack ({stats.awaitingAck})</option>
              <option value="IN_PROGRESS">In Progress ({stats.inProgress})</option>
              <option value="ON_HOLD">On Hold ({stats.onHold})</option>
              <option value="RESULTS">Results Ready ({stats.resultsReady})</option>
              <option value="COMPLETED">Completed ({stats.completed})</option>
              <option value="REJECTED_CANCELLED">Cancelled ({stats.rejectedCancelled})</option>
              <option value="ALL">All ({stats.total})</option>
            </select>

            <select
              className="pv-select"
              value={orderTypeFilter}
              onChange={(e) => setOrderTypeFilter(e.target.value)}
              aria-label="Filter by order type"
            >
              <option value="ALL">All Types</option>
              {orderTypeOptions.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              className="pv-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL_STAT">STAT / Critical</option>
              <option value="STAT">STAT</option>
              <option value="URGENT">URGENT</option>
              <option value="ASAP">ASAP</option>
              <option value="ROUTINE">ROUTINE</option>
            </select>

            <select
              className="pv-select"
              value={dateWindow}
              onChange={(e) => setDateWindow(e.target.value as DateWindow)}
              aria-label="Filter by date range"
            >
              <option value="ALL">Any Date</option>
              <option value="TODAY">Today</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
            </select>

            <select
              className="pv-select"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort orders"
            >
              <option value="PRIORITY">STAT First</option>
              <option value="NEWEST">Newest First</option>
              <option value="STATUS">By Status</option>
            </select>

            <button
              type="button"
              className="ml-btn ml-btn-sm ml-btn-secondary"
              disabled={activeFilterCount === 0}
              onClick={resetFilters}
              title="Reset all filters to default open queue"
            >
              <RotateCcw size={13} />
              <span>Reset{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            </button>
          </div>

          {/* Split Master-Detail Worklist + Inline Order Inspector */}
          <div className={`ml-orders-split ${selectedOrder ? "" : "is-full"}`}>
        <div className="ml-orders-list-pane">
          <div className="ml-orders-table-scroll">
            <table className="pv-table" style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th>Order &amp; Time</th>
                  <th>Patient</th>
                  <th>Items / Clinical Indication</th>
                  <th>Route</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="ml-orders-empty-cell">
                      Loading clinical orders...
                    </td>
                  </tr>
                ) : pagedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="ml-orders-empty-cell">
                      <div className="ml-orders-empty-state">
                        <strong>
                          {loadError
                            ? "Unable to display orders due to the error shown above."
                            : "No orders match the active filter criteria."}
                        </strong>
                        {!loadError && activeFilterCount > 0 ? (
                          <button
                            type="button"
                            className="ml-btn ml-btn-sm ml-btn-secondary"
                            onClick={resetFilters}
                          >
                            <RotateCcw size={12} />
                            <span>Clear {activeFilterCount} active filter{activeFilterCount === 1 ? "" : "s"}</span>
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ) : (
                  pagedOrders.map((order) => {
                    const statusUpper = String(order.status || "").toUpperCase();
                    const allowed = new Set(getAllowedOrderTransitions(statusUpper));
                    const patientName = order.patient
                      ? `${order.patient.firstName || ""} ${order.patient.lastName || ""}`.trim()
                      : order.patientName || "Unknown Patient";
                    const mrn = order.patient?.mrn || order.patient?.patientCode || order.patientId || "";
                    const itemsSummary = Array.isArray(order.items) && order.items.length > 0
                      ? order.items.map((i: any) => i.name || i.testName).filter(Boolean).join(", ")
                      : order.orderType || "Order item";
                    const isSelected = selectedOrder?.id === order.id;
                    const isStatOrCrit =
                      String(order.priority || "").toUpperCase() === "STAT" || Boolean(order.isCritical);

                    // Choose the most appropriate non-reason quick next-step based on Backend ORDER_TRANSITIONS
                    const quickAckTarget = allowed.has("ACKNOWLEDGED")
                      ? "ACKNOWLEDGED"
                      : allowed.has("RECEIVED")
                        ? "RECEIVED"
                        : null;
                    const quickProgressTarget = allowed.has("IN_PROGRESS")
                      ? "IN_PROGRESS"
                      : allowed.has("COMPLETED")
                        ? "COMPLETED"
                        : allowed.has("RESULT_REVIEWED")
                          ? "RESULT_REVIEWED"
                          : allowed.has("SUBMITTED")
                            ? "SUBMITTED"
                            : null;

                    return (
                      <tr
                        key={order.id}
                        className={[
                          isSelected ? "is-selected" : "",
                          isStatOrCrit ? "ml-orders-row-stat" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        style={{ cursor: "pointer" }}
                        onClick={() => handleSelectRow(order)}
                      >
                        <td>
                          <div style={{ fontWeight: 800, color: "var(--ml-brand)", fontSize: "0.81rem" }}>
                            {order.orderNumber || String(order.id || "").slice(0, 8)}
                          </div>
                          <div style={{ fontSize: "0.71rem", color: "var(--ml-text-muted)", display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                            <Clock size={11} />
                            {order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: "var(--ml-text)", fontSize: "0.81rem" }}>
                            {patientName}
                          </div>
                          <div style={{ fontSize: "0.71rem", color: "var(--ml-text-muted)" }}>
                            {mrn ? `MRN ${mrn}` : "No MRN"}
                          </div>
                        </td>
                        <td style={{ maxWidth: "280px" }}>
                          <div
                            style={{
                              fontWeight: 600,
                              color: "var(--ml-text)",
                              fontSize: "0.81rem",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={itemsSummary}
                          >
                            {itemsSummary}
                          </div>
                          {order.clinicalIndication ? (
                            <div
                              style={{
                                fontSize: "0.71rem",
                                color: "var(--ml-text-muted)",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={order.clinicalIndication}
                            >
                              {order.clinicalIndication}
                            </div>
                          ) : null}
                        </td>
                        <td>
                          <div className="ml-orders-route-pill">
                            <span>{order.sourceModule || "CLINICAL"}</span>
                            <ArrowRight size={11} />
                            <strong>{order.destinationModule || "DEPT"}</strong>
                          </div>
                          <div style={{ fontSize: "0.69rem", color: "var(--ml-text-muted)", marginTop: "2px" }}>
                            {order.orderType || "GENERAL"}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "4px", flexWrap: "wrap" }}>
                            <StatusBadge
                              label={String(order.priority || "ROUTINE")}
                              tone={
                                String(order.priority || "").toUpperCase() === "STAT"
                                  ? "danger"
                                  : String(order.priority || "").toUpperCase() === "URGENT"
                                    ? "warning"
                                    : "neutral"
                              }
                            />
                            {order.isCritical ? (
                              <span title="Critical alert" style={{ color: "var(--ml-danger)", display: "inline-flex" }}>
                                <AlertTriangle size={13} />
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          <StatusBadge
                            label={statusUpper.replace(/_/g, " ") || "ORDERED"}
                            tone={getOrderStatusTone(statusUpper)}
                          />
                        </td>
                        <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: "inline-flex", gap: "5px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            {quickAckTarget ? (
                              <button
                                type="button"
                                disabled={busyOrderId === order.id}
                                className="ml-btn ml-btn-sm ml-btn-primary"
                                onClick={(e) => void handleQuickTransition(order, quickAckTarget, e)}
                              >
                                {quickAckTarget === "RECEIVED" ? "Receive" : "Ack"}
                              </button>
                            ) : null}
                            {quickProgressTarget ? (
                              <button
                                type="button"
                                disabled={busyOrderId === order.id}
                                className="ml-btn ml-btn-sm ml-btn-secondary"
                                onClick={(e) => void handleQuickTransition(order, quickProgressTarget, e)}
                              >
                                {quickProgressTarget === "IN_PROGRESS"
                                  ? "Start"
                                  : quickProgressTarget === "COMPLETED"
                                    ? "Complete"
                                    : quickProgressTarget === "RESULT_REVIEWED"
                                      ? "Review"
                                      : "Resume"}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              className={`ml-btn ml-btn-sm ${isSelected ? "ml-btn-primary" : "ml-btn-ghost"}`}
                              onClick={() => handleSelectRow(order)}
                            >
                              {isSelected ? "Viewing" : "Inspect"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <WorkspacePagination
            page={safePage}
            pageSize={pageSize}
            totalItems={filteredOrders.length}
            onPageChange={setPage}
            onPageSizeChange={(next) => {
              setPageSize(next);
              setPage(1);
            }}
            itemLabel="orders"
          />
        </div>

        {selectedOrder ? (
          <div className="ml-orders-detail-pane">
            <OrderTimelineDrawer
              inline
              order={selectedOrder}
              isOpen={Boolean(selectedOrder)}
              onClose={() => setSelectedOrder(null)}
              onOrderUpdated={(updated) => {
                setOrders((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
                setSelectedOrder(updated);
              }}
              canPerformFulfilment
              canAcknowledgeResult
            />
          </div>
        ) : null}
      </div>
        </>
      )}
    </div>
  );
}
