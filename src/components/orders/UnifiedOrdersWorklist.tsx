import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Filter,
  RefreshCw,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Eye,
  ChevronRight,
  Layers,
  ArrowUpDown,
} from "lucide-react";
import { fetchClinicalOrders } from "../../lib/apiClient";
import { OrderTimelineDrawer } from "./OrderTimelineDrawer";
import { UnifiedOrderEntryModal } from "./UnifiedOrderEntryModal";

interface UnifiedOrdersWorklistProps {
  destinationModule?: string;
  sourceModule?: string;
  patientId?: string;
  encounterId?: string;
  orderType?: string;
  title?: string;
  subtitle?: string;
  allowCreateOrder?: boolean;
  canPerformFulfilment?: boolean;
}

const TABS = [
  { id: "ALL", label: "All Orders" },
  { id: "PENDING", label: "Pending Receipt", statuses: "ORDERED,SUBMITTED,ROUTED" },
  { id: "PROCESSING", label: "In Progress", statuses: "RECEIVED,ACKNOWLEDGED,ACCEPTED,SCHEDULED,READY,IN_PROGRESS" },
  { id: "RESULTS", label: "Results Available", statuses: "RESULT_AVAILABLE,OUTCOME_AVAILABLE,RESULT_REVIEW_REQUIRED" },
  { id: "COMPLETED", label: "Completed & Closed", statuses: "RESULT_REVIEWED,CLOSED" },
  { id: "REJECTED", label: "Rejected / Cancelled", statuses: "REJECTED,CANCELLED,FAILED" },
];

export function UnifiedOrdersWorklist({
  destinationModule,
  sourceModule,
  patientId,
  encounterId,
  orderType,
  title = "Departmental Orders Worklist",
  subtitle = "Authoritative unified orders tracking and service fulfilment",
  allowCreateOrder = true,
  canPerformFulfilment = true,
}: UnifiedOrdersWorklistProps) {
  const [activeTab, setActiveTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const tabObj = TABS.find((t) => t.id === activeTab);
      const res = await fetchClinicalOrders({
        destinationModule,
        sourceModule,
        patientId,
        encounterId,
        orderType,
        status: tabObj?.statuses || undefined,
        priority: priorityFilter || undefined,
        limit: 100,
      });
      setOrders(res.data);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, destinationModule, sourceModule, patientId, encounterId, orderType, priorityFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const handleRefresh = () => {
      void loadOrders();
    };
    window.addEventListener("hmis:clinical-order-updated", handleRefresh);
    return () => window.removeEventListener("hmis:clinical-order-updated", handleRefresh);
  }, [loadOrders]);

  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const orderNo = String(o.orderNumber || "").toLowerCase();
    const pName = `${o.patient?.firstName || ""} ${o.patient?.lastName || ""}`.toLowerCase();
    const mrn = String(o.patient?.mrn || "").toLowerCase();
    const ind = String(o.clinicalIndication || "").toLowerCase();
    const itemStr = Array.isArray(o.metadata?.items)
      ? o.metadata.items.map((i: any) => i.name).join(" ").toLowerCase()
      : "";
    return (
      orderNo.includes(q) ||
      pName.includes(q) ||
      mrn.includes(q) ||
      ind.includes(q) ||
      itemStr.includes(q)
    );
  });

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "STAT":
        return "bg-red-600 text-white font-black";
      case "URGENT":
        return "bg-amber-500 text-white font-bold";
      default:
        return "bg-slate-200 text-slate-700 font-medium";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "CLOSED":
      case "RESULT_REVIEWED":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "RESULT_AVAILABLE":
      case "COMPLETED":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "IN_PROGRESS":
      case "ACCEPTED":
      case "RECEIVED":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "REJECTED":
      case "CANCELLED":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-slate-100 text-slate-700 border-slate-300";
    }
  };

  return (
    <div className="flex h-full flex-col bg-slate-50 border border-slate-200" style={{ borderRadius: "0px" }}>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-200 bg-white p-4 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-emerald-600" />
            <h1 className="text-base font-bold text-slate-900 tracking-tight">{title}</h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => void loadOrders()}
            className="flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            style={{ borderRadius: "0px" }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : ""}`} />
            Refresh
          </button>

          {allowCreateOrder && (
            <button
              onClick={() => setIsEntryModalOpen(true)}
              className="flex items-center gap-1.5 bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm"
              style={{ borderRadius: "0px" }}
            >
              <Plus className="h-4 w-4" />
              New Clinical Order
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-100 px-4">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap py-2.5 px-4 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
              activeTab === tab.id
                ? "border-emerald-600 bg-white text-emerald-900 shadow-sm"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
            style={{ borderRadius: "0px" }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-200 bg-white p-3 gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order #, patient, MRN, items..."
            className="w-full border border-slate-300 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-600 focus:outline-none"
            style={{ borderRadius: "0px" }}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="border border-slate-300 px-2.5 py-1.5 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none bg-white"
            style={{ borderRadius: "0px" }}
          >
            <option value="">All Priorities</option>
            <option value="STAT">STAT / Critical</option>
            <option value="URGENT">Urgent</option>
            <option value="ROUTINE">Routine</option>
          </select>
          <span className="text-xs text-slate-500 font-medium">
            Showing {filteredOrders.length} order{filteredOrders.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Table Content */}
      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 bg-slate-900 text-white font-bold tracking-wider uppercase text-[10px]">
            <tr>
              <th className="py-2.5 px-3 border-r border-slate-800">Order #</th>
              <th className="py-2.5 px-3 border-r border-slate-800">Priority</th>
              <th className="py-2.5 px-3 border-r border-slate-800">Service Type</th>
              <th className="py-2.5 px-3 border-r border-slate-800">Patient & MRN</th>
              <th className="py-2.5 px-3 border-r border-slate-800">Requested Items</th>
              <th className="py-2.5 px-3 border-r border-slate-800">Source Module</th>
              <th className="py-2.5 px-3 border-r border-slate-800">Ordered At</th>
              <th className="py-2.5 px-3 border-r border-slate-800">Status</th>
              <th className="py-2.5 px-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-500">
                  <div className="flex items-center justify-center gap-2">
                    <Clock className="h-4 w-4 animate-spin text-emerald-600" />
                    <span>Loading orders from central engine...</span>
                  </div>
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-400">
                  No orders found matching the current criteria.
                </td>
              </tr>
            ) : (
              filteredOrders.map((ord) => {
                const itemsList = Array.isArray(ord.metadata?.items) ? ord.metadata.items : [];
                const patientName = ord.patient
                  ? `${ord.patient.firstName || ""} ${ord.patient.lastName || ""}`.trim()
                  : "Patient";

                return (
                  <tr
                    key={ord.id}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => setSelectedOrder(ord)}
                  >
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                      {ord.orderNumber || ord.id.slice(0, 8)}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] uppercase ${getPriorityBadge(
                          ord.priority,
                        )}`}
                        style={{ borderRadius: "0px" }}
                      >
                        {ord.priority}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {ord.orderType}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{patientName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        MRN: {ord.patient?.mrn || ord.patientId.slice(0, 8)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 max-w-xs truncate text-slate-700">
                      {itemsList.length > 0 ? (
                        <span>
                          {itemsList.map((i: any) => i.name).join(", ")}
                        </span>
                      ) : (
                        <span className="italic text-slate-400">No item details</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 font-medium">
                      {ord.sourceModule || "EMR"}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                      {new Date(ord.orderedAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(
                          ord.status,
                        )}`}
                        style={{ borderRadius: "0px" }}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(ord);
                        }}
                        className="inline-flex items-center gap-1 border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        style={{ borderRadius: "0px" }}
                      >
                        <Eye className="h-3 w-3 text-emerald-600" />
                        Track
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Drawer for Timeline & Actions */}
      {selectedOrder && (
        <OrderTimelineDrawer
          order={selectedOrder}
          isOpen={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          onOrderUpdated={() => void loadOrders()}
          canPerformFulfilment={canPerformFulfilment}
        />
      )}

      {/* Modal for New Unified Order */}
      {isEntryModalOpen && (
        <UnifiedOrderEntryModal
          isOpen={isEntryModalOpen}
          onClose={() => setIsEntryModalOpen(false)}
          patientId={patientId || "default-patient"}
          encounterId={encounterId || "default-encounter"}
          sourceModule={sourceModule || "EMR"}
          defaultOrderType={orderType || "LABORATORY"}
          onOrderCreated={() => void loadOrders()}
        />
      )}
    </div>
  );
}
