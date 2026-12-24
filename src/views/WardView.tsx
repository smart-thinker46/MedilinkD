import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { ModuleReferenceForms } from "../components/ModuleReferenceForms";
import { OrderInbox } from "../components/layout/OrderInbox";
import { Layers } from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";

type BedStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "CLEANING"
  | "RESERVED"
  | "MAINTENANCE"
  | "BLOCKED"
  | "OUT_OF_SERVICE"
  | "TRANSFER_PENDING";

type BedRecord = {
  id?: string;
  bedNumber?: string;
  status?: string;
  bedType?: string;
  dailyRate?: number;
  genderDesignation?: string;
  lastCleanedAt?: string;
  allocations?: Array<{
    allocatedAt?: string;
    inpatient?: AdmissionRecord;
  }>;
  ward?: WardRecord;
};

type WardRecord = {
  id?: string;
  name: string;
  type?: string;
  wardType?: string;
  floor?: string;
  capacity?: number;
  totalBeds?: number;
  beds?: BedRecord[];
};

type AdmissionRecord = {
  id?: string;
  admissionDate?: string;
  status?: string;
  lengthOfStayDays?: number;
  patient?: {
    id?: string;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    patientCode?: string;
    gender?: string;
  };
  visit?: {
    chiefComplaint?: string;
  };
  currentBed?: BedRecord & { ward?: WardRecord };
  initialDiagnosis?: string;
  admissionReason?: string;
};

type TransferRow = {
  id?: string;
  transferDate?: string;
  reason?: string;
  fromBed?: BedRecord & { ward?: WardRecord };
  toBed?: BedRecord & { ward?: WardRecord };
};

type BedRequestRecord = {
  id: string;
  facilityId?: string;
  patientId?: string;
  patientName: string;
  mrn?: string;
  admittingDept: string;
  priority: "P1_STAT" | "P2_URGENT" | "P3_ROUTINE" | string;
  requestedWardType?: string;
  requestedBedType?: string;
  gender?: string;
  isolationRequired?: boolean;
  clinicalIndication?: string;
  notes?: string;
  status: "PENDING" | "FULFILLED" | "CANCELLED";
  requestedBy?: string;
  requestedAt: string;
  allocatedBedNumber?: string;
  allocatedWardName?: string;
};

type OccupancyDashboardData = {
  summary: {
    licensedCapacity: number;
    physicalBeds: number;
    operationalCapacity: number;
    occupiedBeds: number;
    reservedBeds: number;
    cleaningBeds: number;
    maintenanceBeds: number;
    availableBeds: number;
    occupancyRate: number;
    surgeAlert: string;
    evaluatedAt: string;
  };
  wardBreakdown: Array<{
    id: string;
    name: string;
    type: string;
    floor?: string;
    licensed: number;
    physical: number;
    operational: number;
    occupied: number;
    reserved: number;
    cleaning: number;
    maintenance: number;
    available: number;
    occupancyRate: number;
    statusLevel: string;
  }>;
};

type ModalState =
  | { type: "assign"; bed?: BedRecord; ward?: WardRecord }
  | { type: "status"; bed: BedRecord; ward: WardRecord }
  | { type: "reserve"; bed: BedRecord; ward: WardRecord }
  | { type: "cleaning_dispatch"; bed: BedRecord; ward: WardRecord }
  | { type: "cleaning_inspect"; bed: BedRecord; ward: WardRecord }
  | { type: "maintenance_start"; bed: BedRecord; ward: WardRecord }
  | { type: "maintenance_complete"; bed: BedRecord; ward: WardRecord }
  | { type: "new_request" };

const normalizeStatus = (status?: string): BedStatus => {
  const value = String(status || "AVAILABLE").toUpperCase();
  if (value === "OCCUPIED") return "OCCUPIED";
  if (value === "CLEANING" || value === "DIRTY" || value === "CLEANING_PENDING") return "CLEANING";
  if (value === "RESERVED") return "RESERVED";
  if (value === "MAINTENANCE" || value === "CLOSED") return "MAINTENANCE";
  if (value === "BLOCKED") return "BLOCKED";
  if (value === "OUT_OF_SERVICE" || value === "DECOMMISSIONED") return "OUT_OF_SERVICE";
  if (value === "TRANSFER_PENDING") return "TRANSFER_PENDING";
  return "AVAILABLE";
};

const statusLabel = (status?: string) =>
  ({
    AVAILABLE: "Available",
    OCCUPIED: "Occupied",
    CLEANING: "Cleaning",
    RESERVED: "Reserved",
    MAINTENANCE: "Maintenance",
    BLOCKED: "Blocked",
    OUT_OF_SERVICE: "Out of service",
    TRANSFER_PENDING: "Transfer pending",
  })[normalizeStatus(status)];

const patientName = (row?: AdmissionRecord) => {
  const name = [row?.patient?.firstName, row?.patient?.middleName, row?.patient?.lastName]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(" ");
  return name || "Unknown patient";
};

const bedPatient = (bed: BedRecord) => bed.allocations?.find((item) => item.inpatient)?.inpatient;
const hasActivePatient = (bed: BedRecord) => normalizeStatus(bed.status) === "OCCUPIED" && Boolean(bedPatient(bed));

const diagnosisText = (row?: AdmissionRecord) =>
  String(row?.initialDiagnosis || row?.admissionReason || row?.visit?.chiefComplaint || "Diagnosis not recorded");

const daysOccupied = (bed: BedRecord) => {
  const allocation = bed.allocations?.[0];
  const raw = allocation?.allocatedAt || allocation?.inpatient?.admissionDate;
  if (!raw) return 0;
  const start = new Date(raw).getTime();
  if (!Number.isFinite(start)) return 0;
  return Math.max(1, Math.ceil((Date.now() - start) / 86400000));
};

const bedLabel = (bed?: BedRecord & { ward?: WardRecord }) => {
  if (!bed) return "Unassigned";
  return `${bed.ward?.name || "Ward"} / ${bed.bedNumber || "Bed"}`;
};

const noticeTone = (message: string) => {
  const lower = message.toLowerCase();
  if (lower.includes("failed") || lower.includes("error")) return "error";
  if (lower.includes("warning") || lower.includes("90%") || lower.includes("100%") || lower.includes("surge")) return "warning";
  if (lower.includes("updated") || lower.includes("assigned") || lower.includes("available") || lower.includes("fulfilled")) return "success";
  return "info";
};

const noticeIcon = (message: string) => {
  const tone = noticeTone(message);
  if (tone === "error") return "error";
  if (tone === "warning") return "warning";
  if (tone === "success") return "check_circle";
  return "notifications_active";
};

const isRealId = (id?: string) => Boolean(id && !id.startsWith("demo-"));

export default function WardView() {
  const [activeTab, setActiveTab] = useState<"map" | "requests" | "housekeeping" | "maintenance" | "dashboard">("dashboard");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"map" | "requests" | "housekeeping" | "maintenance" | "dashboard">({
    moduleId: 5,
    validTabs: ["map", "requests", "housekeeping", "maintenance", "dashboard"],
    onTab: (next) => setActiveTab(next),
    onOverview: () => setActiveTab("dashboard"),
  });
  const [wards, setWards] = useState<WardRecord[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [transferHistory, setTransferHistory] = useState<TransferRow[]>([]);
  const [bedRequests, setBedRequests] = useState<BedRequestRecord[]>([]);
  const [occupancyMetrics, setOccupancyMetrics] = useState<OccupancyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);
  const [filter, setFilter] = useState<"all" | BedStatus>("all");
  const [wardFilter, setWardFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [capabilityFilter, setCapabilityFilter] = useState("all");

  // Selection & Modals
  const [selectedAdmissionId, setSelectedAdmissionId] = useState("");
  const [statusValue, setStatusValue] = useState<BedStatus>("AVAILABLE");
  const [statusNote, setStatusNote] = useState("");
  const [modal, setModal] = useState<ModalState | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const openOrdersWorklist = () => {
    if (inWorkspace && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("hmis:open-module-orders", {
          detail: { destinationModule: "INPATIENT" },
        }),
      );
      return;
    }
    setShowOrdersWorklist(true);
  };

  // Reservation form
  const [reservationForm, setReservationForm] = useState({
    patientName: "",
    mrn: "",
    admittingDept: "EMERGENCY",
    durationMinutes: 120,
    notes: "",
  });

  // Cleaning form
  const [cleaningForm, setCleaningForm] = useState({
    housekeeperName: "",
    cleaningType: "STANDARD",
    priority: "ROUTINE",
    notes: "",
    inspectorName: "",
    linenChanged: true,
    surfacesDisinfected: true,
    equipmentSanitized: true,
    floorMopped: true,
    bathroomSanitized: true,
    suppliesRestocked: true,
  });

  // Maintenance form
  const [maintenanceForm, setMaintenanceForm] = useState({
    issueDescription: "",
    priority: "MEDIUM",
    technician: "",
    workOrderNumber: "",
    resolutionNotes: "",
    signoffBy: "",
    requiresCleaning: true,
  });

  // New Request form
  const [newRequestForm, setNewRequestForm] = useState({
    patientName: "",
    mrn: "",
    admittingDept: "EMERGENCY",
    priority: "P2_URGENT",
    requestedWardType: "GENERAL",
    requestedBedType: "STANDARD",
    gender: "UNISEX",
    isolationRequired: false,
    clinicalIndication: "",
    notes: "",
  });

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), noticeTone(notice) === "error" ? 7000 : 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [wardRes, admissionRes, transferRes, requestsRes, occupancyRes] = await Promise.allSettled([
        api.get("/wards"),
        api.get("/ipd/active"),
        api.get("/wards/transfer-history"),
        api.get("/beds/requests"),
        api.get("/wards/occupancy-dashboard"),
      ]);

      if (wardRes.status === "fulfilled") {
        const payload = wardRes.value.data;
        const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.rows) ? payload.rows : Array.isArray(payload?.data) ? payload.data : [];
        setWards(rows);
      } else {
        setWards([]);
        const status = Number(wardRes.reason?.response?.status || 0);
        const serverMessage = String(wardRes.reason?.response?.data?.message || "").trim();
        if (status === 401) {
          setNotice("Your HMIS session has expired. Please log in again to load live ward and bed data.");
        } else if (status === 403) {
          setNotice("You do not have permission to view Bed & Ward data.");
        } else {
          setNotice(`Ward data failed to load${serverMessage ? `: ${serverMessage}` : ""}.`);
        }
      }

      if (admissionRes.status === "fulfilled") {
        const payload = admissionRes.value.data;
        setAdmissions(Array.isArray(payload) ? payload : Array.isArray(payload?.rows) ? payload.rows : Array.isArray(payload?.data) ? payload.data : []);
      } else {
        setAdmissions([]);
      }

      if (transferRes.status === "fulfilled") {
        const payload = transferRes.value.data;
        setTransferHistory(Array.isArray(payload) ? payload : Array.isArray(payload?.rows) ? payload.rows : Array.isArray(payload?.data) ? payload.data : []);
      } else {
        setTransferHistory([]);
      }

      if (requestsRes.status === "fulfilled") {
        const payload = requestsRes.value.data;
        setBedRequests(Array.isArray(payload) ? payload : []);
      } else {
        setBedRequests([]);
      }

      if (occupancyRes.status === "fulfilled") {
        setOccupancyMetrics(occupancyRes.value.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useLiveRefresh(loadData, { intervalMs: 30000 });

  const allBeds = useMemo(
    () => wards.flatMap((ward) => (ward.beds || []).map((bed) => ({ ...bed, ward }))),
    [wards],
  );

  const stats = useMemo(() => {
    const total = allBeds.length || wards.reduce((sum, ward) => sum + Number(ward.totalBeds || ward.capacity || 0), 0);
    const occupied = allBeds.filter((bed) => normalizeStatus(bed.status) === "OCCUPIED").length;
    const available = allBeds.filter((bed) => normalizeStatus(bed.status) === "AVAILABLE").length;
    const cleaning = allBeds.filter((bed) => normalizeStatus(bed.status) === "CLEANING").length;
    const reserved = allBeds.filter((bed) => normalizeStatus(bed.status) === "RESERVED").length;
    const maintenance = allBeds.filter((bed) => normalizeStatus(bed.status) === "MAINTENANCE").length;
    const blocked = allBeds.filter((bed) => ["BLOCKED", "OUT_OF_SERVICE"].includes(normalizeStatus(bed.status))).length;
    const operational = Math.max(1, total - (maintenance + blocked));
    const occupancy = Math.round((occupied / operational) * 100);
    return { total, operational, occupied, available, cleaning, reserved, maintenance, blocked, occupancy };
  }, [allBeds, wards]);

  const assignableAdmissions = useMemo(
    () => admissions.filter((row) => !row.currentBed && ["ADMITTED", "UNDER_TREATMENT", "TRANSFERRED", "DISCHARGE_REQUESTED"].includes(String(row.status || "ADMITTED").toUpperCase())),
    [admissions],
  );

  const filteredWards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wards
      .map((ward) => {
        const beds = ward.beds || [];
        const nextBeds = beds.filter((bed) => {
          const patient = bedPatient(bed);
          const text = `${ward.name} ${ward.type || ""} ${ward.wardType || ""} ${bed.bedNumber || ""} ${statusLabel(bed.status)} ${patientName(patient)} ${diagnosisText(patient)}`.toLowerCase();
          const statusMatch = filter === "all" || normalizeStatus(bed.status) === filter;
          const wardMatch = wardFilter === "all" || String(ward.id || ward.name) === wardFilter;
          const categoryMatch = categoryFilter === "all" || String(bed.bedType || "").toUpperCase() === categoryFilter;
          const genderMatch =
            genderFilter === "all" ||
            !bed.genderDesignation ||
            bed.genderDesignation.toUpperCase() === genderFilter ||
            bed.genderDesignation.toUpperCase() === "UNISEX";
          const capabilityMatch = capabilityFilter === "all" || Boolean((bed as any)?.[capabilityFilter] || (bed as any)?.capabilities?.[capabilityFilter]);
          return statusMatch && wardMatch && categoryMatch && genderMatch && capabilityMatch && (!q || text.includes(q));
        });
        return { ...ward, beds: nextBeds };
      })
      .filter((ward) => (ward.beds || []).length > 0 || !q);
  }, [wards, search, filter, wardFilter, categoryFilter, genderFilter, capabilityFilter]);

  const bedCategories = useMemo(() => Array.from(new Set(allBeds.map((bed) => String(bed.bedType || "").trim().toUpperCase()).filter(Boolean))).sort(), [allBeds]);

  const availableBeds = allBeds.filter((bed) => normalizeStatus(bed.status) === "AVAILABLE");
  const cleaningBeds = allBeds.filter((bed) => normalizeStatus(bed.status) === "CLEANING");
  const maintenanceBeds = allBeds.filter((bed) => ["MAINTENANCE", "OUT_OF_SERVICE"].includes(normalizeStatus(bed.status)));

  // Actions
  const openStatusModal = (ward: WardRecord, bed: BedRecord) => {
    setStatusValue(normalizeStatus(bed.status));
    setStatusNote("");
    setModal({ type: "status", ward, bed });
  };

  const openAssignModal = (ward?: WardRecord, bed?: BedRecord) => {
    setSelectedAdmissionId(assignableAdmissions[0]?.id || "");
    setModal({ type: "assign", ward, bed });
  };

  const openReserveModal = (ward: WardRecord, bed: BedRecord) => {
    setReservationForm({
      patientName: "",
      mrn: "",
      admittingDept: "EMERGENCY",
      durationMinutes: 120,
      notes: "",
    });
    setModal({ type: "reserve", ward, bed });
  };

  const openCleaningDispatch = (ward: WardRecord, bed: BedRecord) => {
    setCleaningForm((prev) => ({ ...prev, housekeeperName: "", cleaningType: "STANDARD", priority: "ROUTINE", notes: "" }));
    setModal({ type: "cleaning_dispatch", ward, bed });
  };

  const openCleaningInspect = (ward: WardRecord, bed: BedRecord) => {
    setCleaningForm((prev) => ({ ...prev, inspectorName: "" }));
    setModal({ type: "cleaning_inspect", ward, bed });
  };

  const openMaintenanceStart = (ward: WardRecord, bed: BedRecord) => {
    setMaintenanceForm({
      issueDescription: "",
      priority: "MEDIUM",
      technician: "",
      workOrderNumber: `WO-${Date.now().toString().slice(-6)}`,
      resolutionNotes: "",
      signoffBy: "",
      requiresCleaning: true,
    });
    setModal({ type: "maintenance_start", ward, bed });
  };

  const openMaintenanceComplete = (ward: WardRecord, bed: BedRecord) => {
    setMaintenanceForm((prev) => ({
      ...prev,
      resolutionNotes: "",
      signoffBy: "",
      requiresCleaning: true,
    }));
    setModal({ type: "maintenance_complete", ward, bed });
  };

  const handleSaveStatus = async (event: FormEvent) => {
    event.preventDefault();
    if (!modal || modal.type !== "status") return;
    if (hasActivePatient(modal.bed) && statusValue !== "OCCUPIED") {
      setNotice("Occupied beds must be released through inpatient discharge or bed transfer.");
      return;
    }
    setSaving(true);
    try {
      if (isRealId(modal.bed.id)) {
        await api.patch(`/beds/${modal.bed.id}/status`, { status: statusValue });
      }
      setNotice(`Bed status updated to ${statusLabel(statusValue)}.`);
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Bed status update failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignBed = async (event: FormEvent) => {
    event.preventDefault();
    if (!modal || modal.type !== "assign" || !modal.bed?.id || !selectedAdmissionId) {
      setNotice("Select an admission and an available bed before assigning.");
      return;
    }
    setSaving(true);
    try {
      if (!isRealId(modal.bed.id)) throw new Error("Bed cannot be assigned.");
      await api.post(`/ipd/${selectedAdmissionId}/allocate-bed`, { bedId: modal.bed.id });
      setNotice("Bed allocated successfully.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Bed assignment failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleReserveBed = async (event: FormEvent) => {
    event.preventDefault();
    if (!modal || modal.type !== "reserve" || !modal.bed?.id) return;
    setSaving(true);
    try {
      await api.post(`/beds/${modal.bed.id}/reserve`, reservationForm);
      setNotice(`Bed ${modal.bed.bedNumber} reserved for ${reservationForm.patientName || "patient"} (${reservationForm.durationMinutes} min).`);
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Reservation failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelReservation = async (bed: BedRecord) => {
    if (!bed.id) return;
    try {
      await api.post(`/beds/${bed.id}/cancel-reservation`, { reason: "Cancelled by bed coordinator" });
      setNotice(`Reservation on bed ${bed.bedNumber} cancelled. Bed is now Available.`);
      await loadData();
    } catch (err: any) {
      setNotice(`Failed to cancel reservation: ${err?.response?.data?.message || err.message}`);
    }
  };

  const handleDispatchCleaning = async (event: FormEvent) => {
    event.preventDefault();
    if (!modal || modal.type !== "cleaning_dispatch" || !modal.bed?.id) return;
    setSaving(true);
    try {
      await api.post(`/beds/${modal.bed.id}/cleaning-start`, {
        housekeeperName: cleaningForm.housekeeperName,
        cleaningType: cleaningForm.cleaningType,
        priority: cleaningForm.priority,
        notes: cleaningForm.notes,
      });
      setNotice(`Housekeeping task dispatched for Bed ${modal.bed.bedNumber}.`);
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Cleaning dispatch failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteCleaning = async (event: FormEvent) => {
    event.preventDefault();
    if (!modal || modal.type !== "cleaning_inspect" || !modal.bed?.id) return;
    setSaving(true);
    try {
      await api.post(`/beds/${modal.bed.id}/cleaning-complete`, {
        inspectorName: cleaningForm.inspectorName,
        checklist: {
          linenChanged: cleaningForm.linenChanged,
          surfacesDisinfected: cleaningForm.surfacesDisinfected,
          equipmentSanitized: cleaningForm.equipmentSanitized,
          floorMopped: cleaningForm.floorMopped,
          bathroomSanitized: cleaningForm.bathroomSanitized,
          suppliesRestocked: cleaningForm.suppliesRestocked,
        },
        notes: cleaningForm.notes,
      });
      setNotice(`Bed ${modal.bed.bedNumber} verified and returned to Available status.`);
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Inspection signoff failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleStartMaintenance = async (event: FormEvent) => {
    event.preventDefault();
    if (!modal || modal.type !== "maintenance_start" || !modal.bed?.id) return;
    setSaving(true);
    try {
      await api.post(`/beds/${modal.bed.id}/maintenance-start`, maintenanceForm);
      setNotice(`Bed ${modal.bed.bedNumber} placed under maintenance (${maintenanceForm.workOrderNumber}).`);
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Maintenance logging failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteMaintenance = async (event: FormEvent) => {
    event.preventDefault();
    if (!modal || modal.type !== "maintenance_complete" || !modal.bed?.id) return;
    setSaving(true);
    try {
      await api.post(`/beds/${modal.bed.id}/maintenance-complete`, maintenanceForm);
      setNotice(
        maintenanceForm.requiresCleaning
          ? `Work order closed. Bed ${modal.bed.bedNumber} moved to Housekeeping for cleaning.`
          : `Work order closed. Bed ${modal.bed.bedNumber} returned directly to Available.`,
      );
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Maintenance signoff failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRequest = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post("/beds/requests", newRequestForm);
      setNotice(`Bed request submitted for ${newRequestForm.patientName} (${newRequestForm.priority}).`);
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Bed request submission failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleFulfillRequest = async (request: BedRequestRecord) => {
    if (availableBeds.length === 0) {
      setNotice("No available beds right now to fulfill this request. Release or clean a bed first.");
      return;
    }
    const targetBed = availableBeds[0];
    try {
      await api.post(`/beds/requests/${request.id}/fulfill`, { bedId: targetBed.id });
      setNotice(`Request ${request.id} fulfilled with Bed ${targetBed.bedNumber} (${targetBed.ward?.name}).`);
      await loadData();
    } catch (err: any) {
      setNotice(`Fulfillment failed: ${err?.response?.data?.message || err.message}`);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    try {
      await api.post(`/beds/requests/${requestId}/cancel`, { reason: "Cancelled by requesting clinician" });
      setNotice(`Bed request ${requestId} cancelled.`);
      await loadData();
    } catch (err: any) {
      setNotice(`Cancel failed: ${err?.response?.data?.message || err.message}`);
    }
  };

  return (
    <div className="patients-view bed-ward-view">
      {/* Header */}
      <div className="pv-header">
        <div>
          <div className="pv-title flex items-center gap-2">
            <ModuleIcon name="hotel" />
            Bed & Ward Management
          </div>
          <div className="pv-subtitle">
            Physical & operational capacity, admission bed requests, cleaning SLAs, maintenance work orders, and partograph-linked ward allocations
          </div>
        </div>
        <div className="module-actions">
          <button
            type="button"
            style={{ background: '#059669', color: 'white', borderColor: '#059669' }}
            onClick={openOrdersWorklist}
          >
            <Layers size={14} /> Orders Worklist
          </button>
          <button type="button" onClick={() => setModal({ type: "new_request" })}>
            <ModuleIcon name="add_circle" /> New Bed Request
          </button>
          <button type="button" onClick={() => openAssignModal(undefined, availableBeds[0])} disabled={availableBeds.length === 0}>
            <ModuleIcon name="check_circle" /> Direct Allocate
          </button>
          <button type="button" onClick={loadData}>
            <ModuleIcon name="sync_alt" /> Refresh Live
          </button>
          <ModuleReferenceForms moduleKey="wards" moduleTitle="Bed & Ward Control" onSaved={loadData} />
        </div>
      </div>

      {/* Hospital Surge Alert Banners */}
      {stats.occupancy >= 100 ? (
        <div className="bed-occupancy-alert is-critical" role="alert" style={{ background: "#fef2f2", borderColor: "#ef4444", color: "#991b1b", padding: "12px 16px", borderRadius: "8px", marginBottom: "16px", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}>
          <ModuleIcon name="warning" />
          CRITICAL SURGE PROTOCOL: Hospital occupancy is at {stats.occupancy}%. Escalated to Medical Superintendent and Emergency Operations. Non-elective admissions gated.
        </div>
      ) : stats.occupancy >= 90 ? (
        <div className="bed-occupancy-alert" role="alert" style={{ background: "#fffbeb", borderColor: "#f59e0b", color: "#92400e", padding: "12px 16px", borderRadius: "8px", marginBottom: "16px", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}>
          <ModuleIcon name="notifications_active" />
          HIGH CAPACITY WARNING: Ward occupancy is at {stats.occupancy}%. Bed Coordinator review required. Accelerate discharge rounds and expedite housekeeping turnover.
        </div>
      ) : null}

      {/* KPI Bar */}
      <div className="pv-stats bed-occupancy-stats">
        <div className="pv-stat-card" style={{ borderLeftColor: "#0f766e" }}>
          <p className="pv-stat-label">Physical Beds</p>
          <p className="pv-stat-value">{stats.total}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#0284c7" }}>
          <p className="pv-stat-label">Operational Capacity</p>
          <p className="pv-stat-value">{stats.operational}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#dc2626" }}>
          <p className="pv-stat-label">Occupied</p>
          <p className="pv-stat-value">{stats.occupied}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#16a34a" }}>
          <p className="pv-stat-label">Available</p>
          <p className="pv-stat-value">{stats.available}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#f59e0b" }}>
          <p className="pv-stat-label">Cleaning</p>
          <p className="pv-stat-value">{stats.cleaning}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#8b5cf6" }}>
          <p className="pv-stat-label">Reserved</p>
          <p className="pv-stat-value">{stats.reserved}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#64748b" }}>
          <p className="pv-stat-label">Maintenance / OOS</p>
          <p className="pv-stat-value">{stats.maintenance + stats.blocked}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: stats.occupancy >= 90 ? "#dc2626" : "#16a34a" }}>
          <p className="pv-stat-label">Occupancy Rate</p>
          <p className="pv-stat-value">{stats.occupancy}%</p>
        </div>
      </div>

      {!inWorkspace ? (
      <div className="flex gap-2 border-b border-border pb-2 mb-4">
        {[
          ["map", "hotel", "Real-Time Bed Map"],
          ["requests", "receipt_long", `Bed Request Queue (${bedRequests.filter((r) => r.status === "PENDING").length})`],
          ["housekeeping", "cleaning_services", `Housekeeping Turnover (${cleaningBeds.length})`],
          ["maintenance", "build", `Maintenance & Engineering (${maintenanceBeds.length})`],
          ["dashboard", "analytics", "Capacity Analytics"],
        ].map(([tabKey, iconName, label]) => (
          <button
            key={tabKey}
            type="button"
            className={`px-3 py-1.5 rounded text-sm font-medium flex items-center gap-2 ${
              activeTab === tabKey ? "bg-primary text-white" : "bg-muted hover:bg-muted/80"
            }`}
            onClick={() => setActiveTab(tabKey as any)}
          >
            <ModuleIcon name={iconName} /> {label}
          </button>
        ))}
      </div>
      ) : null}

      {/* Tab 1: Real-Time Bed Map */}
      {activeTab === "map" && (
        <>
          <div className="pv-search-bar">
            <div className="pv-search-wrap">
              <ModuleIcon name="search" />
              <input
                className="pv-search"
                placeholder="Search wards, beds, patient names, diagnoses"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="bed-map-filters" aria-label="Filter bed status">
              {[
                ["all", "All"],
                ["AVAILABLE", "Available"],
                ["OCCUPIED", "Occupied"],
                ["CLEANING", "Cleaning"],
                ["RESERVED", "Reserved"],
                ["MAINTENANCE", "Maintenance"],
                ["BLOCKED", "Blocked"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={filter === key ? "active" : ""}
                  onClick={() => setFilter(key as typeof filter)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="bed-map-advanced-filters">
              <select value={wardFilter} onChange={(event) => setWardFilter(event.target.value)} aria-label="Filter by ward">
                <option value="all">All wards</option>
                {wards.map((ward) => (
                  <option key={ward.id || ward.name} value={String(ward.id || ward.name)}>
                    {ward.name}
                  </option>
                ))}
              </select>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by bed category">
                <option value="all">All categories</option>
                {bedCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <select value={genderFilter} onChange={(event) => setGenderFilter(event.target.value)} aria-label="Filter by gender">
                <option value="all">All genders</option>
                <option value="MALE">Male designation</option>
                <option value="FEMALE">Female designation</option>
                <option value="UNISEX">Unisex / Isolation</option>
              </select>
              <select value={capabilityFilter} onChange={(event) => setCapabilityFilter(event.target.value)} aria-label="Filter by capability">
                <option value="all">All capabilities</option>
                <option value="oxygenPort">Oxygen Port</option>
                <option value="suction">Suction Unit</option>
                <option value="cardiacMonitor">Telemetry / Monitor</option>
                <option value="isolation">Isolation Capability</option>
              </select>
            </div>
          </div>

          <section className="bed-map-board">
            <div className="bed-map-toolbar">
              <div className="bed-map-legend">
                <span><i className="bed-dot empty" /> Available</span>
                <span><i className="bed-dot occupied" /> Occupied</span>
                <span><i className="bed-dot cleaning" /> Cleaning</span>
                <span><i className="bed-dot reserved" /> Reserved</span>
                <span><i className="bed-dot maintenance" /> Maintenance</span>
                <span><i className="bed-dot blocked" /> Blocked</span>
              </div>
              <div className="bed-map-live">
                <ModuleIcon name="my_location" /> Live sync active (30s)
              </div>
            </div>

            <div className="bed-map-wards">
              {filteredWards.map((ward) => {
                const beds = ward.beds || [];
                return (
                  <article key={ward.id || ward.name} className="bed-map-ward">
                    <div className="bed-map-ward-head">
                      <div>
                        <h3>{ward.name}</h3>
                        <p>{ward.type || ward.wardType || "General ward"} {ward.floor ? `(Floor ${ward.floor})` : ""}</p>
                      </div>
                      <div className="bed-map-ward-actions">
                        <span>
                          {beds.filter((bed) => normalizeStatus(bed.status) === "OCCUPIED").length}/{beds.length || ward.totalBeds || ward.capacity || 0} occupied
                        </span>
                      </div>
                    </div>
                    <div className="bed-map-grid">
                      {beds.length === 0 ? (
                        <div className="bed-map-empty">No beds match this filter.</div>
                      ) : (
                        beds.map((bed) => {
                          const status = normalizeStatus(bed.status);
                          const patient = bedPatient(bed);
                          return (
                            <div key={bed.id || bed.bedNumber} className={`bed-tile ${status.toLowerCase()}`}>
                              <button type="button" className="bed-tile-main" onClick={() => openStatusModal(ward, bed)}>
                                <div className="bed-tile-top">
                                  <strong>
                                    <ModuleIcon name="hotel" /> {bed.bedNumber || "Bed"}
                                  </strong>
                                  <span>{statusLabel(status)}</span>
                                </div>
                                {status === "OCCUPIED" ? (
                                  <div className="bed-occupant">
                                    <b>{patientName(patient)}</b>
                                    <small>{diagnosisText(patient)}</small>
                                    <small>{daysOccupied(bed)} day{daysOccupied(bed) === 1 ? "" : "s"} admitted</small>
                                  </div>
                                ) : status === "CLEANING" ? (
                                  <div className="bed-occupant muted">
                                    <b>Housekeeping Turnover</b>
                                    <small>Cleaning in progress</small>
                                  </div>
                                ) : status === "RESERVED" ? (
                                  <div className="bed-occupant muted">
                                    <b>Reserved Admission</b>
                                    <small>Locked for incoming patient</small>
                                  </div>
                                ) : status === "MAINTENANCE" ? (
                                  <div className="bed-occupant muted">
                                    <b>Maintenance & Engineering</b>
                                    <small>Work order open</small>
                                  </div>
                                ) : (
                                  <div className="bed-occupant muted">
                                    <b>Available</b>
                                    <small>Ready for allocation</small>
                                  </div>
                                )}
                              </button>
                              <div className="bed-tile-actions flex flex-wrap gap-1">
                                {status === "AVAILABLE" && (
                                  <>
                                    <button type="button" onClick={() => openAssignModal(ward, bed)}>
                                      <ModuleIcon name="add_circle" /> Assign
                                    </button>
                                    <button type="button" onClick={() => openReserveModal(ward, bed)}>
                                      <ModuleIcon name="lock" /> Reserve
                                    </button>
                                    <button type="button" onClick={() => openMaintenanceStart(ward, bed)}>
                                      <ModuleIcon name="build" /> Repair
                                    </button>
                                  </>
                                )}
                                {status === "CLEANING" && (
                                  <button type="button" onClick={() => openCleaningInspect(ward, bed)}>
                                    <ModuleIcon name="cleaning_services" /> Inspect & Sign
                                  </button>
                                )}
                                {status === "RESERVED" && (
                                  <button type="button" onClick={() => handleCancelReservation(bed)}>
                                    <ModuleIcon name="lock_open" /> Cancel Hold
                                  </button>
                                )}
                                {status === "MAINTENANCE" && (
                                  <button type="button" onClick={() => openMaintenanceComplete(ward, bed)}>
                                    <ModuleIcon name="check" /> Return Service
                                  </button>
                                )}
                                {status === "OCCUPIED" && (
                                  <button type="button" onClick={() => openStatusModal(ward, bed)}>
                                    <ModuleIcon name="info" /> Details
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Tab 2: Bed Request Queue */}
      {activeTab === "requests" && (
        <div className="pv-table-wrap bed-request-worklist">
          <div className="bed-request-head">
            <div className="bed-request-title">
              <ModuleIcon name="receipt_long" />
              <div>
                <strong>Incoming Bed Requests (ER, OPD, OT, ICU, Maternity)</strong>
                <span>Review admission demand and allocate available beds by priority.</span>
              </div>
            </div>
            <button
              type="button"
              className="bed-request-create-btn"
              onClick={() => setModal({ type: "new_request" })}
            >
              <ModuleIcon name="add" /> Raise Admission Request
            </button>
          </div>
          <table className="pv-table bed-request-table">
            <thead>
              <tr>
                <th>Priority</th>
                <th>Request ID</th>
                <th>Patient</th>
                <th>MRN</th>
                <th>Source Dept</th>
                <th>Requested Bed Type</th>
                <th>Isolation</th>
                <th>Clinical Indication</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bedRequests.length === 0 ? (
                <tr>
                  <td colSpan={10} className="pv-empty bed-request-empty">
                    <div>
                      <strong>No active bed requests</strong>
                      <span>New admission requests from clinical departments will appear here.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                bedRequests.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <span
                        className={`pv-badge bed-request-priority ${
                          req.priority === "P1_STAT"
                            ? "bg-red-500 text-white"
                            : req.priority === "P2_URGENT"
                              ? "bg-amber-500 text-white"
                              : "bg-blue-500 text-white"
                        }`}
                      >
                        {req.priority}
                      </span>
                    </td>
                    <td className="font-mono text-xs">{req.id}</td>
                    <td className="font-medium">{req.patientName}</td>
                    <td className="text-xs">{req.mrn || "N/A"}</td>
                    <td>{req.admittingDept}</td>
                    <td>{req.requestedBedType || "STANDARD"}</td>
                    <td>{req.isolationRequired ? <span className="text-red-600 font-bold">YES</span> : "No"}</td>
                    <td className="bed-request-indication">{req.clinicalIndication || "General admission"}</td>
                    <td>
                      <span
                        className={`pv-badge bed-request-status ${
                          req.status === "PENDING"
                            ? "bg-yellow-100 text-yellow-800"
                            : req.status === "FULFILLED"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td>
                      {req.status === "PENDING" ? (
                        <div className="bed-request-actions">
                          <button
                            type="button"
                            className="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                            onClick={() => handleFulfillRequest(req)}
                          >
                            Allocate Bed
                          </button>
                          <button
                            type="button"
                            className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded hover:bg-red-200"
                            onClick={() => handleCancelRequest(req.id)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span className="bed-request-allocation-note">
                          {req.allocatedBedNumber ? `${req.allocatedWardName} / ${req.allocatedBedNumber}` : req.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Housekeeping Turnover */}
      {activeTab === "housekeeping" && (
        <div className="pv-table-wrap">
          <div className="bed-table-title mb-4">
            <ModuleIcon name="cleaning_services" /> Housekeeping & Bed Turnover Dashboard
          </div>
          <table className="pv-table">
            <thead>
              <tr>
                <th>Ward</th>
                <th>Bed</th>
                <th>Status</th>
                <th>Last Cleaned</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {cleaningBeds.length === 0 ? (
                <tr>
                  <td colSpan={5} className="pv-empty text-center py-6">
                    All beds are clean and ready. No turnover backlog.
                  </td>
                </tr>
              ) : (
                cleaningBeds.map((bed) => (
                  <tr key={bed.id}>
                    <td className="font-medium">{bed.ward?.name}</td>
                    <td>{bed.bedNumber}</td>
                    <td>
                      <span className="pv-badge bg-amber-100 text-amber-800">Cleaning Required</span>
                    </td>
                    <td>{bed.lastCleanedAt ? new Date(bed.lastCleanedAt).toLocaleString() : "Pending clean"}</td>
                    <td>
                      <button
                        type="button"
                        className="px-3 py-1 bg-primary text-white text-xs rounded hover:bg-primary/90"
                        onClick={() => openCleaningInspect(bed.ward!, bed)}
                      >
                        Inspect & Signoff
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Maintenance Work Orders */}
      {activeTab === "maintenance" && (
        <div className="pv-table-wrap">
          <div className="bed-table-title mb-4">
            <ModuleIcon name="build" /> Biomedical & Facilities Maintenance Work Orders
          </div>
          <table className="pv-table">
            <thead>
              <tr>
                <th>Ward</th>
                <th>Bed</th>
                <th>Status</th>
                <th>Bed Type</th>
                <th>Daily Rate</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {maintenanceBeds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="pv-empty text-center py-6">
                    No beds currently under maintenance or out of service.
                  </td>
                </tr>
              ) : (
                maintenanceBeds.map((bed) => (
                  <tr key={bed.id}>
                    <td className="font-medium">{bed.ward?.name}</td>
                    <td>{bed.bedNumber}</td>
                    <td>
                      <span className="pv-badge bg-red-100 text-red-800">{bed.status}</span>
                    </td>
                    <td>{bed.bedType}</td>
                    <td>KES {bed.dailyRate?.toLocaleString() || 0}</td>
                    <td>
                      <button
                        type="button"
                        className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                        onClick={() => openMaintenanceComplete(bed.ward!, bed)}
                      >
                        Return to Service
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 5: Capacity Analytics Dashboard */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          <div className="pv-table-wrap">
            <div className="bed-table-title mb-4">
              <ModuleIcon name="analytics" /> Operational Ward Capacity Breakdown
            </div>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Ward</th>
                  <th>Floor</th>
                  <th>Type</th>
                  <th>Licensed Beds</th>
                  <th>Operational</th>
                  <th>Occupied</th>
                  <th>Available</th>
                  <th>Cleaning</th>
                  <th>Reserved</th>
                  <th>Occupancy</th>
                  <th>Alert Level</th>
                </tr>
              </thead>
              <tbody>
                {occupancyMetrics?.wardBreakdown.map((row) => (
                  <tr key={row.id}>
                    <td className="pv-name font-medium">{row.name}</td>
                    <td>{row.floor || "Ground"}</td>
                    <td>{row.type}</td>
                    <td>{row.licensed}</td>
                    <td>{row.operational}</td>
                    <td>{row.occupied}</td>
                    <td>{row.available}</td>
                    <td>{row.cleaning}</td>
                    <td>{row.reserved}</td>
                    <td>
                      <span className={`pv-badge ${row.occupancyRate >= 90 ? "is-critical" : ""}`}>
                        {row.occupancyRate}%
                      </span>
                    </td>
                    <td>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded ${
                          row.statusLevel === "SURGE_CRITICAL"
                            ? "bg-red-200 text-red-900"
                            : row.statusLevel === "HIGH_CAPACITY_WARNING"
                              ? "bg-amber-200 text-amber-900"
                              : "bg-green-100 text-green-800"
                        }`}
                      >
                        {row.statusLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pv-table-wrap">
            <div className="bed-table-title mb-4">
              <ModuleIcon name="route" /> Historical Bed Transfers
            </div>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>From Bed</th>
                  <th>To Bed</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {transferHistory.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="pv-empty text-center py-4">
                      No transfer history recorded yet.
                    </td>
                  </tr>
                ) : (
                  transferHistory.slice(0, 15).map((row) => (
                    <tr key={row.id || `${row.fromBed?.id}-${row.toBed?.id}-${row.transferDate}`}>
                      <td>{row.transferDate ? new Date(row.transferDate).toLocaleString() : "Not recorded"}</td>
                      <td>{bedLabel(row.fromBed)}</td>
                      <td>{bedLabel(row.toBed)}</td>
                      <td>{row.reason || "Clinical transfer"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Modals */}
      {/* ========================================================================= */}

      {/* 1. Direct Assignment Modal */}
      {modal?.type === "assign" ? (
        <div className="module-form-overlay">
          <form className="module-form-panel modal-panel module-form-panel-wards" onSubmit={handleAssignBed}>
            <div className="module-form-header">
              <div className="module-form-heading">
                <div className="module-form-icon">
                  <ModuleIcon name="add_circle" />
                </div>
                <div>
                  <div className="module-form-kicker">Bed request and allocation</div>
                  <h2 className="module-form-title">{modal.ward?.name || "Available beds"}</h2>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setModal(null)} aria-label="Close">
                x
              </button>
            </div>
            <div className="module-form-body">
              <div className="module-form-grid">
                <label className="module-form-field">
                  <span className="form-label">Admission awaiting bed</span>
                  <select
                    className="module-form-input"
                    value={selectedAdmissionId}
                    onChange={(event) => setSelectedAdmissionId(event.target.value)}
                    required
                  >
                    <option value="">Select admission</option>
                    {assignableAdmissions.map((row) => (
                      <option key={row.id} value={row.id}>
                        {patientName(row)} - {diagnosisText(row)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="module-form-field">
                  <span className="form-label">Available bed</span>
                  <select
                    className="module-form-input"
                    value={modal.bed?.id || ""}
                    onChange={(event) => {
                      const next = availableBeds.find((bed) => bed.id === event.target.value);
                      if (next) setModal({ type: "assign", bed: next, ward: next.ward });
                    }}
                    required
                  >
                    <option value="">Select bed</option>
                    {availableBeds.map((bed) => (
                      <option key={bed.id} value={bed.id}>
                        {bedLabel(bed)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button
                type="submit"
                className="form-btn form-btn-primary module-form-submit"
                disabled={saving || assignableAdmissions.length === 0}
              >
                {saving ? "Assigning..." : "Assign Bed"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* 2. Status Modal */}
      {modal?.type === "status" ? (
        <div className="module-form-overlay">
          <form className="module-form-panel modal-panel module-form-panel-wards" onSubmit={handleSaveStatus}>
            <div className="module-form-header">
              <div className="module-form-heading">
                <div className="module-form-icon">
                  <ModuleIcon name="hotel" />
                </div>
                <div>
                  <div className="module-form-kicker">{modal.ward.name}</div>
                  <h2 className="module-form-title">Bed {modal.bed.bedNumber || ""} Status</h2>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setModal(null)} aria-label="Close">
                x
              </button>
            </div>
            <div className="module-form-body">
              {hasActivePatient(modal.bed) ? (
                <div className="bed-occupancy-alert">
                  <ModuleIcon name="description" />
                  {patientName(bedPatient(modal.bed))} is currently assigned to this bed. Use IPD discharge or transfer to release it.
                </div>
              ) : null}
              <div className="module-form-grid">
                <label className="module-form-field">
                  <span className="form-label">Status</span>
                  <select
                    className="module-form-input"
                    value={statusValue}
                    onChange={(event) => setStatusValue(event.target.value as BedStatus)}
                    required
                    disabled={hasActivePatient(modal.bed)}
                  >
                    {hasActivePatient(modal.bed) && <option value="OCCUPIED">Occupied</option>}
                    {!hasActivePatient(modal.bed) && (
                      <>
                        <option value="AVAILABLE">Available</option>
                        <option value="CLEANING">Cleaning</option>
                        <option value="RESERVED">Reserved</option>
                        <option value="MAINTENANCE">Maintenance</option>
                        <option value="BLOCKED">Blocked</option>
                        <option value="OUT_OF_SERVICE">Out of service</option>
                      </>
                    )}
                  </select>
                </label>
                <label className="module-form-field is-wide">
                  <span className="form-label">Notes</span>
                  <textarea
                    className="module-form-input min-h-[90px]"
                    value={statusNote}
                    onChange={(event) => setStatusNote(event.target.value)}
                    placeholder="Status notes..."
                  />
                </label>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>
                {saving ? "Saving..." : "Save Status"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* 3. Bed Reservation Modal */}
      {modal?.type === "reserve" ? (
        <div className="module-form-overlay">
          <form className="module-form-panel modal-panel module-form-panel-wards" onSubmit={handleReserveBed}>
            <div className="module-form-header">
              <div className="module-form-heading">
                <div className="module-form-icon">
                  <ModuleIcon name="lock" />
                </div>
                <div>
                  <div className="module-form-kicker">{modal.ward.name}</div>
                  <h2 className="module-form-title">Reserve Bed {modal.bed.bedNumber}</h2>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setModal(null)} aria-label="Close">
                x
              </button>
            </div>
            <div className="module-form-body">
              <div className="module-form-grid">
                <label className="module-form-field">
                  <span className="form-label">Patient Name</span>
                  <input
                    className="module-form-input"
                    value={reservationForm.patientName}
                    onChange={(e) => setReservationForm({ ...reservationForm, patientName: e.target.value })}
                    placeholder="Patient full name"
                    required
                  />
                </label>
                <label className="module-form-field">
                  <span className="form-label">Patient MRN (Optional)</span>
                  <input
                    className="module-form-input"
                    value={reservationForm.mrn}
                    onChange={(e) => setReservationForm({ ...reservationForm, mrn: e.target.value })}
                    placeholder="MRN / Patient ID"
                  />
                </label>
                <label className="module-form-field">
                  <span className="form-label">Admitting Department</span>
                  <select
                    className="module-form-input"
                    value={reservationForm.admittingDept}
                    onChange={(e) => setReservationForm({ ...reservationForm, admittingDept: e.target.value })}
                  >
                    <option value="EMERGENCY">Emergency (ED)</option>
                    <option value="OPD">Outpatient (OPD)</option>
                    <option value="THEATRE">Operating Theatre (OT)</option>
                    <option value="ICU">ICU Transfer</option>
                    <option value="MATERNITY">Maternity & Labour</option>
                  </select>
                </label>
                <label className="module-form-field">
                  <span className="form-label">Hold Duration (Minutes)</span>
                  <input
                    type="number"
                    min="15"
                    max="1440"
                    className="module-form-input"
                    value={reservationForm.durationMinutes}
                    onChange={(e) => setReservationForm({ ...reservationForm, durationMinutes: Number(e.target.value) })}
                    required
                  />
                </label>
                <label className="module-form-field is-wide">
                  <span className="form-label">Reservation Notes</span>
                  <textarea
                    className="module-form-input"
                    value={reservationForm.notes}
                    onChange={(e) => setReservationForm({ ...reservationForm, notes: e.target.value })}
                    placeholder="Reason for hold, expected ETA, clinical requirements..."
                  />
                </label>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>
                {saving ? "Reserving..." : "Confirm Reservation"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* 4. Cleaning Inspection Modal */}
      {modal?.type === "cleaning_inspect" ? (
        <div className="module-form-overlay">
          <form className="module-form-panel modal-panel module-form-panel-wards" onSubmit={handleCompleteCleaning}>
            <div className="module-form-header">
              <div className="module-form-heading">
                <div className="module-form-icon">
                  <ModuleIcon name="cleaning_services" />
                </div>
                <div>
                  <div className="module-form-kicker">{modal.ward.name}</div>
                  <h2 className="module-form-title">Bed {modal.bed.bedNumber} Cleaning Inspection & Signoff</h2>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setModal(null)} aria-label="Close">
                x
              </button>
            </div>
            <div className="module-form-body space-y-4">
              <label className="module-form-field">
                <span className="form-label">Inspector / Supervisor Name</span>
                <input
                  className="module-form-input"
                  value={cleaningForm.inspectorName}
                  onChange={(e) => setCleaningForm({ ...cleaningForm, inspectorName: e.target.value })}
                  placeholder="e.g. Nurse In-Charge / Housekeeping Supervisor"
                  required
                />
              </label>

              <div className="border border-border rounded p-3 space-y-2">
                <span className="font-semibold text-sm">Disinfection & Turnover Checklist</span>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={cleaningForm.linenChanged}
                    onChange={(e) => setCleaningForm({ ...cleaningForm, linenChanged: e.target.checked })}
                  />
                  Bed stripped, freshly laundered linen & pillows fitted
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={cleaningForm.surfacesDisinfected}
                    onChange={(e) => setCleaningForm({ ...cleaningForm, surfacesDisinfected: e.target.checked })}
                  />
                  Mattress, bed rails, headboard disinfected with hospital-grade agent
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={cleaningForm.equipmentSanitized}
                    onChange={(e) => setCleaningForm({ ...cleaningForm, equipmentSanitized: e.target.checked })}
                  />
                  IV poles, call bell, oxygen flowmeter, suction canisters sanitized
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={cleaningForm.floorMopped}
                    onChange={(e) => setCleaningForm({ ...cleaningForm, floorMopped: e.target.checked })}
                  />
                  Floor mopped with neutral detergent / chlorine solution
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={cleaningForm.suppliesRestocked}
                    onChange={(e) => setCleaningForm({ ...cleaningForm, suppliesRestocked: e.target.checked })}
                  />
                  Bedside cabinet cleaned and hygiene supplies restocked
                </label>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>
                {saving ? "Verifying..." : "Signoff & Set Available"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* 5. Maintenance Start Modal */}
      {modal?.type === "maintenance_start" ? (
        <div className="module-form-overlay">
          <form className="module-form-panel modal-panel module-form-panel-wards" onSubmit={handleStartMaintenance}>
            <div className="module-form-header">
              <div className="module-form-heading">
                <div className="module-form-icon">
                  <ModuleIcon name="build" />
                </div>
                <div>
                  <div className="module-form-kicker">{modal.ward.name}</div>
                  <h2 className="module-form-title">Take Bed {modal.bed.bedNumber} Out for Maintenance</h2>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setModal(null)} aria-label="Close">
                x
              </button>
            </div>
            <div className="module-form-body">
              <div className="module-form-grid">
                <label className="module-form-field">
                  <span className="form-label">Work Order #</span>
                  <input
                    className="module-form-input"
                    value={maintenanceForm.workOrderNumber}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, workOrderNumber: e.target.value })}
                    required
                  />
                </label>
                <label className="module-form-field">
                  <span className="form-label">Priority</span>
                  <select
                    className="module-form-input"
                    value={maintenanceForm.priority}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, priority: e.target.value })}
                  >
                    <option value="CRITICAL">Critical (Impacts patient safety)</option>
                    <option value="HIGH">High (Electrical / mechanical fault)</option>
                    <option value="MEDIUM">Medium (Routine defect / wear)</option>
                    <option value="LOW">Low (Cosmetic)</option>
                  </select>
                </label>
                <label className="module-form-field">
                  <span className="form-label">Assigned Technician / Team</span>
                  <input
                    className="module-form-input"
                    value={maintenanceForm.technician}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, technician: e.target.value })}
                    placeholder="Biomedical engineering / Facilities"
                  />
                </label>
                <label className="module-form-field is-wide">
                  <span className="form-label">Issue Description</span>
                  <textarea
                    className="module-form-input"
                    value={maintenanceForm.issueDescription}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, issueDescription: e.target.value })}
                    placeholder="Describe mechanical malfunction, oxygen port failure, wheel lock issue..."
                    required
                  />
                </label>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>
                {saving ? "Logging..." : "Create Work Order"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* 6. Maintenance Complete Modal */}
      {modal?.type === "maintenance_complete" ? (
        <div className="module-form-overlay">
          <form className="module-form-panel modal-panel module-form-panel-wards" onSubmit={handleCompleteMaintenance}>
            <div className="module-form-header">
              <div className="module-form-heading">
                <div className="module-form-icon">
                  <ModuleIcon name="check_circle" />
                </div>
                <div>
                  <div className="module-form-kicker">{modal.ward.name}</div>
                  <h2 className="module-form-title">Return Bed {modal.bed.bedNumber} to Service</h2>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setModal(null)} aria-label="Close">
                x
              </button>
            </div>
            <div className="module-form-body">
              <div className="module-form-grid">
                <label className="module-form-field">
                  <span className="form-label">Biomedical Engineer Signoff</span>
                  <input
                    className="module-form-input"
                    value={maintenanceForm.signoffBy}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, signoffBy: e.target.value })}
                    placeholder="Engineer full name"
                    required
                  />
                </label>
                <label className="module-form-field is-wide">
                  <span className="form-label">Resolution Notes</span>
                  <textarea
                    className="module-form-input"
                    value={maintenanceForm.resolutionNotes}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, resolutionNotes: e.target.value })}
                    placeholder="Repairs performed, replacement parts installed, safety checks completed..."
                    required
                  />
                </label>
                <label className="flex items-center gap-2 text-sm is-wide">
                  <input
                    type="checkbox"
                    checked={maintenanceForm.requiresCleaning}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, requiresCleaning: e.target.checked })}
                  />
                  Route through Housekeeping for Terminal Cleaning before patient admission (Recommended)
                </label>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>
                {saving ? "Authorizing..." : "Authorize Return to Service"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* 7. New Bed Request Modal */}
      {modal?.type === "new_request" ? (
        <div className="module-form-overlay">
          <form className="module-form-panel modal-panel module-form-panel-wards" onSubmit={handleCreateRequest}>
            <div className="module-form-header">
              <div className="module-form-heading">
                <div className="module-form-icon">
                  <ModuleIcon name="add_circle" />
                </div>
                <div>
                  <div className="module-form-kicker">Bed Management Intake</div>
                  <h2 className="module-form-title">Raise Admission Bed Request</h2>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setModal(null)} aria-label="Close">
                x
              </button>
            </div>
            <div className="module-form-body">
              <div className="module-form-grid">
                <label className="module-form-field">
                  <span className="form-label">Patient Full Name</span>
                  <input
                    className="module-form-input"
                    value={newRequestForm.patientName}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, patientName: e.target.value })}
                    required
                  />
                </label>
                <label className="module-form-field">
                  <span className="form-label">MRN / Patient ID</span>
                  <input
                    className="module-form-input"
                    value={newRequestForm.mrn}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, mrn: e.target.value })}
                    placeholder="e.g. PAT-00123"
                  />
                </label>
                <label className="module-form-field">
                  <span className="form-label">Originating Department</span>
                  <select
                    className="module-form-input"
                    value={newRequestForm.admittingDept}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, admittingDept: e.target.value })}
                  >
                    <option value="EMERGENCY">Emergency (ED / Resus)</option>
                    <option value="OPD">Outpatient Clinics (OPD)</option>
                    <option value="THEATRE">Operating Theatre (Post-Op)</option>
                    <option value="ICU">ICU Step-down</option>
                    <option value="MATERNITY">Maternity & Labour</option>
                  </select>
                </label>
                <label className="module-form-field">
                  <span className="form-label">Acuity / Priority</span>
                  <select
                    className="module-form-input"
                    value={newRequestForm.priority}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, priority: e.target.value })}
                  >
                    <option value="P1_STAT">P1 STAT (Immediate / Resuscitation / ICU)</option>
                    <option value="P2_URGENT">P2 Urgent (Emergency admission / Theatre post-op)</option>
                    <option value="P3_ROUTINE">P3 Routine (Elective admission / Ward transfer)</option>
                  </select>
                </label>
                <label className="module-form-field">
                  <span className="form-label">Requested Bed Type</span>
                  <select
                    className="module-form-input"
                    value={newRequestForm.requestedBedType}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, requestedBedType: e.target.value })}
                  >
                    <option value="STANDARD">Standard Ward Bed</option>
                    <option value="ICU">ICU Bed (Ventilator & Telemetry)</option>
                    <option value="HDU">HDU Bed (High Dependency)</option>
                    <option value="MATERNITY">Maternity Bed</option>
                    <option value="PAEDIATRIC">Paediatric Bed</option>
                    <option value="ISOLATION">Negative Pressure Isolation</option>
                  </select>
                </label>
                <label className="module-form-field">
                  <span className="form-label">Patient Gender</span>
                  <select
                    className="module-form-input"
                    value={newRequestForm.gender}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, gender: e.target.value })}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="UNISEX">Unisex / Not Applicable</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm is-wide">
                  <input
                    type="checkbox"
                    checked={newRequestForm.isolationRequired}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, isolationRequired: e.target.checked })}
                  />
                  Infection Control Isolation Required (Airborne / Contact precautions)
                </label>
                <label className="module-form-field is-wide">
                  <span className="form-label">Clinical Indication & Diagnosis</span>
                  <textarea
                    className="module-form-input"
                    value={newRequestForm.clinicalIndication}
                    onChange={(e) => setNewRequestForm({ ...newRequestForm, clinicalIndication: e.target.value })}
                    placeholder="Admitting diagnosis, oxygen requirements, monitoring needed..."
                    required
                  />
                </label>
              </div>
            </div>
            <div className="module-form-footer">
              <button type="button" className="form-btn form-btn-cancel" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>
                {saving ? "Submitting..." : "Submit Bed Request"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Toast Notification */}
      {notice ? (
        <div className={`bed-ward-notification is-${noticeTone(notice)}`} role="status" aria-live="polite">
          <div className="bed-ward-notification-icon">
            <ModuleIcon name={noticeIcon(notice)} />
          </div>
          <div className="bed-ward-notification-copy">
            <strong>{noticeTone(notice) === "success" ? "Success" : noticeTone(notice)}</strong>
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice("")} className="bed-ward-notification-close" type="button" aria-label="Dismiss notification">
            ×
          </button>
          <div className="bed-ward-notification-progress" aria-hidden="true" />
        </div>
      ) : null}

      {showOrdersWorklist && (
        <OrderInbox
          destinationModule="INPATIENT"
          onClose={() => setShowOrdersWorklist(false)}
        />
      )}
    </div>
  );
}
