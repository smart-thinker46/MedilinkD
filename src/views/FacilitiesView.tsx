"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
const useRouter = () => ({
  push: (path: string) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hmis:navigate", { detail: { path } }));
    }
  },
});
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { api } from "../lib/api";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";

const today = new Date().toISOString().slice(0, 10);
const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  for (const candidate of [data?.items, data?.rows, data?.results, data?.data]) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
};

const emptyDeptForm = {
  id: "",
  name: "",
  code: "",
  type: "CLINICAL",
  unitType: "DEPARTMENT",
  parentDepartmentId: "",
  headId: "",
  supervisorId: "",
  costCenterCode: "",
  description: "",
  isActive: true,
};

export default function FacilitiesDashboard({ initialTab = "assets" }: { initialTab?: "org" | "assets" } = {}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"org" | "assets">(initialTab);
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"org" | "assets">({
    moduleId: 18,
    validTabs: ["assets", "org"],
    onTab: (next) => setActiveTab(next),
    onOverview: () => setActiveTab("assets"),
  });
  const [assetSubTab, setAssetSubTab] = useState<"register" | "transfers" | "governance">("register");
  const [dashboard, setDashboard] = useState<any>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [overview, setOverview] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [deptSummary, setDeptSummary] = useState<any>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [pmSchedules, setPmSchedules] = useState<any[]>([]);
  const [inspections, setInspections] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [retirements, setRetirements] = useState<any[]>([]);
  const [reports, setReports] = useState<any>(null);
  const [clinicalAvail, setClinicalAvail] = useState<any>(null);
  const [includeInactiveDepts, setIncludeInactiveDepts] = useState(true);
  const [deptSearch, setDeptSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [tagLookupCode, setTagLookupCode] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const [profileModal, setProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    shortName: "",
    kephLevel: "",
    phone: "",
    email: "",
    addressLine1: "",
    county: "",
    timezone: "Africa/Nairobi",
    weekdayOpen: "08:00",
    weekdayClose: "17:00",
  });

  const [deptModal, setDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState(emptyDeptForm);
  const [savingOrg, setSavingOrg] = useState(false);

  const [addModal, setAddModal] = useState(false);
  const [adding, setAdding] = useState(false);
  const [assetForm, setAssetForm] = useState({
    name: "",
    category: "MEDICAL_EQUIPMENT",
    status: "ACTIVE",
    condition: "GOOD",
    assetTag: "",
    serialNumber: "",
    manufacturer: "",
    model: "",
    supplierId: "",
    purchaseOrderId: "",
    acquisitionSource: "DIRECT_PURCHASE",
    acquisitionCost: "",
    warrantyExpiry: "",
    departmentId: "",
    room: "",
    custodianStaffId: "",
  });

  const [assignModal, setAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ departmentId: "", room: "", custodianStaffId: "", assignmentType: "PERMANENT", reason: "" });
  const [transferModal, setTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState({ assetId: "", toDepartmentId: "", toLocation: "", toCustodianId: "", transferType: "INTERNAL", reason: "" });
  const [pmModal, setPmModal] = useState(false);
  const [pmForm, setPmForm] = useState({ assetId: "", scheduleName: "", intervalMonths: "3", nextDueDate: today, taskChecklist: "" });
  const [inspModal, setInspModal] = useState(false);
  const [inspForm, setInspForm] = useState({ assetId: "", inspectionType: "ROUTINE_SAFETY", outcome: "PASSED", findings: "", nextInspectionDate: "" });
  const [contractModal, setContractModal] = useState(false);
  const [contractForm, setContractForm] = useState({ assetId: "", vendorName: "", contractNumber: "", serviceScope: "Preventive & Corrective", startDate: today, endDate: "", annualCost: "" });
  const [retireModal, setRetireModal] = useState(false);
  const [retireForm, setRetireForm] = useState({ assetId: "", requestType: "RETIREMENT", reason: "", conditionAssessment: "BEYOND_REPAIR", disposalMethod: "AUCTION" });
  const [issueModal, setIssueModal] = useState<any>(null);
  const [reporting, setReporting] = useState(false);
  const [issueForm, setIssueForm] = useState({ description: "", priority: "MEDIUM" });

  const showNotice = (text: string, tone: "success" | "error" = "success") => {
    setNotice({ text, tone });
    if (typeof window !== "undefined") {
      window.setTimeout(() => setNotice(null), 3800);
    }
  };

  const loadAssetProfile = async (assetId: string) => {
    if (!assetId) return;
    try {
      const res = await api.get(`/facility-ops/asset/${assetId}/profile`);
      setSelectedProfile(res.data || null);
      if (res.data?.asset) setSelectedAsset(res.data.asset);
    } catch {
      setSelectedProfile(null);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [
        dashRes,
        assRes,
        ovRes,
        deptRes,
        staffRes,
        poRes,
        supRes,
        trRes,
        pmRes,
        inspRes,
        conRes,
        retRes,
        repRes,
        availRes,
      ] = await Promise.allSettled([
        api.get("/facility-ops/dashboard"),
        api.get("/facility-ops/assets"),
        api.get("/facilities/current/overview"),
        api.get("/facilities/current/departments", { params: { includeInactive: includeInactiveDepts } }),
        api.get("/staff"),
        api.get("/procurement/purchase-orders").catch(() => ({ data: [] })),
        api.get("/procurement/suppliers").catch(() => ({ data: [] })),
        api.get("/facility-ops/transfers").catch(() => ({ data: [] })),
        api.get("/facility-ops/preventive-maintenance").catch(() => ({ data: [] })),
        api.get("/facility-ops/inspections").catch(() => ({ data: [] })),
        api.get("/facility-ops/service-contracts").catch(() => ({ data: [] })),
        api.get("/facility-ops/retirements").catch(() => ({ data: [] })),
        api.get("/facility-ops/assets/reports").catch(() => ({ data: null })),
        api.get("/facility-ops/clinical/availability").catch(() => ({ data: null })),
      ]);

      if (dashRes.status === "fulfilled") setDashboard(dashRes.value?.data || null);
      if (assRes.status === "fulfilled") setAssets(unwrapRows(assRes.value?.data));
      if (ovRes.status === "fulfilled") {
        const ov = ovRes.value?.data || null;
        setOverview(ov);
        const org = ov?.organization || {};
        const hours = ov?.workingHours || {};
        setProfileForm({
          name: org.name || "",
          shortName: org.shortName || "",
          kephLevel: org.kephLevel || "",
          phone: org.phone || "",
          email: org.email || "",
          addressLine1: org.addressLine1 || "",
          county: org.county || "",
          timezone: org.timezone || "Africa/Nairobi",
          weekdayOpen: hours.weekdayOpen || "08:00",
          weekdayClose: hours.weekdayClose || "17:00",
        });
      }
      if (deptRes.status === "fulfilled") {
        setDepartments(unwrapRows(deptRes.value?.data));
        setDeptSummary(deptRes.value?.data?.summary || null);
      }
      if (staffRes.status === "fulfilled") setStaff(unwrapRows(staffRes.value?.data));
      if (poRes.status === "fulfilled") setPurchaseOrders(unwrapRows(poRes.value?.data));
      if (supRes.status === "fulfilled") setSuppliers(unwrapRows(supRes.value?.data));
      if (trRes.status === "fulfilled") setTransfers(unwrapRows(trRes.value?.data));
      if (pmRes.status === "fulfilled") setPmSchedules(unwrapRows(pmRes.value?.data));
      if (inspRes.status === "fulfilled") setInspections(unwrapRows(inspRes.value?.data));
      if (conRes.status === "fulfilled") setContracts(unwrapRows(conRes.value?.data));
      if (retRes.status === "fulfilled") setRetirements(unwrapRows(retRes.value?.data));
      if (repRes.status === "fulfilled") setReports(repRes.value?.data || null);
      if (availRes.status === "fulfilled") setClinicalAvail(availRes.value?.data || null);
    } catch (err) {
      console.error("Failed to load facilities data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [includeInactiveDepts]);

  const handleLookupTag = async (e: FormEvent) => {
    e.preventDefault();
    if (!tagLookupCode.trim()) return;
    try {
      const res = await api.get("/facility-ops/assets/lookup", { params: { code: tagLookupCode.trim() } });
      setSelectedProfile(res.data || null);
      if (res.data?.asset) setSelectedAsset(res.data.asset);
      showNotice(`Found ${res.data?.asset?.name || tagLookupCode}.`);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Asset tag/serial not found."), "error");
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      await api.patch("/facilities/current/profile", {
        name: profileForm.name,
        shortName: profileForm.shortName,
        kephLevel: profileForm.kephLevel,
        phone: profileForm.phone,
        email: profileForm.email,
        addressLine1: profileForm.addressLine1,
        county: profileForm.county,
        timezone: profileForm.timezone,
        workingHours: { weekdayOpen: profileForm.weekdayOpen, weekdayClose: profileForm.weekdayClose },
      });
      setProfileModal(false);
      showNotice("Facility profile updated.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Failed to update facility profile."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSaveDepartment = async (e: FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      const payload = {
        name: deptForm.name,
        code: deptForm.code || undefined,
        type: deptForm.type,
        unitType: deptForm.unitType,
        parentDepartmentId: deptForm.parentDepartmentId || null,
        headId: deptForm.headId || null,
        supervisorId: deptForm.supervisorId || null,
        costCenterCode: deptForm.costCenterCode || undefined,
        description: deptForm.description || undefined,
        isActive: deptForm.isActive,
      };
      if (deptForm.id) await api.patch(`/facilities/current/departments/${deptForm.id}`, payload);
      else await api.post("/facilities/current/departments", payload);
      setDeptModal(false);
      setDeptForm(emptyDeptForm);
      showNotice("Department saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Department save failed."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const toggleDeptStatus = async (dept: any) => {
    try {
      const nextActive = !dept.isActive;
      await api.patch(`/facilities/current/departments/${dept.id}/status`, { isActive: nextActive });
      showNotice(`Department ${nextActive ? "reactivated" : "deactivated"}.`);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Status update failed."), "error");
    }
  };

  const deleteDept = async (dept: any) => {
    try {
      await api.delete(`/facilities/current/departments/${dept.id}`);
      showNotice("Department deleted.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Delete blocked."), "error");
    }
  };

  const handleAddAsset = async (e: FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      const endpoint = assetForm.purchaseOrderId || assetForm.acquisitionSource === "PURCHASE_ORDER"
        ? "/facility-ops/assets/from-procurement"
        : "/facility-ops/asset";
      await api.post(endpoint, {
        ...assetForm,
        acquisitionCost: assetForm.acquisitionCost ? Number(assetForm.acquisitionCost) : undefined,
      });
      setAddModal(false);
      setAssetForm({
        name: "", category: "MEDICAL_EQUIPMENT", status: "ACTIVE", condition: "GOOD", assetTag: "",
        serialNumber: "", manufacturer: "", model: "", supplierId: "", purchaseOrderId: "",
        acquisitionSource: "DIRECT_PURCHASE", acquisitionCost: "", warrantyExpiry: "", departmentId: "", room: "", custodianStaffId: "",
      });
      showNotice("Asset registered cleanly in centralized register.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Asset registration failed."), "error");
    } finally {
      setAdding(false);
    }
  };

  const handleAssignAsset = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAsset?.id) return;
    setSavingOrg(true);
    try {
      await api.post(`/facility-ops/asset/${selectedAsset.id}/assign`, assignForm);
      setAssignModal(false);
      showNotice("Asset location & custodian updated cleanly.");
      await loadData();
      void loadAssetProfile(selectedAsset.id);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Assignment failed."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const handleRequestTransfer = async (e: FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      await api.post(`/facility-ops/asset/${transferForm.assetId}/transfers`, transferForm);
      setTransferModal(false);
      showNotice("Asset transfer request submitted (location updates upon receipt confirmation).");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Transfer request failed."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const handleTransitionTransfer = async (transferId: string, status: string) => {
    try {
      await api.patch(`/facility-ops/transfers/${transferId}/status`, { status });
      showNotice(`Transfer marked ${status}.`);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Transfer update failed."), "error");
    }
  };

  const handleSavePm = async (e: FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      await api.post("/facility-ops/preventive-maintenance", {
        ...pmForm,
        intervalMonths: Number(pmForm.intervalMonths || 3),
      });
      setPmModal(false);
      showNotice("Preventive maintenance schedule saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "PM save failed."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSaveInspection = async (e: FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      await api.post(`/facility-ops/asset/${inspForm.assetId}/inspections`, inspForm);
      setInspModal(false);
      showNotice(
        inspForm.outcome === "FAILED"
          ? "Inspection FAILED: Asset automatically restricted OUT_OF_SERVICE and corrective work order created."
          : "Equipment inspection recorded.",
        inspForm.outcome === "FAILED" ? "error" : "success",
      );
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Inspection failed."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSaveContract = async (e: FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      await api.post("/facility-ops/service-contracts", {
        ...contractForm,
        annualCost: contractForm.annualCost ? Number(contractForm.annualCost) : undefined,
      });
      setContractModal(false);
      showNotice("Service contract recorded.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Contract save failed."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSaveRetirement = async (e: FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      await api.post(`/facility-ops/asset/${retireForm.assetId}/retirements`, retireForm);
      setRetireModal(false);
      showNotice("Retirement/decommissioning request submitted cleanly.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Retirement request failed."), "error");
    } finally {
      setSavingOrg(false);
    }
  };

  const handleReviewRetirement = async (retirementId: string, status: string) => {
    try {
      await api.patch(`/facility-ops/retirements/${retirementId}/review`, { status });
      showNotice(`Retirement request transitioned to ${status}.`);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Retirement review blocked."), "error");
    }
  };

  const handleReturnToService = async (assetId: string) => {
    try {
      await api.post(`/facility-ops/asset/${assetId}/return-to-service`, { notes: "Safety-cleared from Assets Workspace" });
      showNotice("Asset passed safety gate checks and returned to ACTIVE service.");
      await loadData();
      void loadAssetProfile(assetId);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Return to service blocked by unresolved safety issues."), "error");
    }
  };

  const handleReportIssue = async (e: FormEvent) => {
    e.preventDefault();
    setReporting(true);
    try {
      await api.post("/facility-ops/maintenance", {
        assetId: issueModal.id,
        description: issueForm.description,
        priority: issueForm.priority,
      });
      setIssueModal(null);
      setIssueForm({ description: "", priority: "MEDIUM" });
      showNotice("Fault / maintenance request created.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Issue report failed."), "error");
    } finally {
      setReporting(false);
    }
  };

  const exportAssetRegisterCsv = () => {
    const lines = [
      "AssetTag,Name,Category,Condition,OperationalStatus,SerialNumber,Department,Cost",
      ...assets.map((a) =>
        [
          `"${String(a.assetTag || a.id).replace(/"/g, '""')}"`,
          `"${String(a.name || "").replace(/"/g, '""')}"`,
          a.category,
          a.condition || "GOOD",
          a.status,
          a.serialNumber || a.metadata?.serialNumber || "",
          a.departmentId || a.metadata?.assignedDepartment || "",
          a.acquisitionCost ?? a.metadata?.cost ?? 0,
        ].join(","),
      ),
    ];
    if (typeof document === "undefined") return;
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `asset-register-${today}.csv`;
    link.click();
  };

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a: any) => {
      const hay = [a.name, a.assetTag, a.serialNumber, a.metadata?.serialNumber, a.metadata?.assignedDepartment, a.manufacturer, a.model]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return (
        (!q || hay.includes(q)) &&
        (categoryFilter === "ALL" || a.category === categoryFilter) &&
        (statusFilter === "ALL" || a.status === statusFilter)
      );
    });
  }, [assets, search, categoryFilter, statusFilter]);

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter((d: any) =>
      [d.name, d.code, d.type, d.unitType, d.costCenterCode, d.headStaff?.firstName, d.headStaff?.lastName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [departments, deptSearch]);

  const org = overview?.organization || overview?.facility || {};
  const activeStaff = staff.filter((s: any) => String(s.employmentStatus || "ACTIVE").toUpperCase() === "ACTIVE");
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  return (
    <main className="hr-page">
      {!inWorkspace || notice ? (
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        {!inWorkspace ? (
          <div className="flex items-center gap-2">
            <button type="button" className={`hr-btn ${activeTab === "assets" ? "blue" : "ghost"}`} onClick={() => setActiveTab("assets")}>
              Equipment &amp; Asset Lifecycle
            </button>
            <button type="button" className={`hr-btn ${activeTab === "org" ? "blue" : "ghost"}`} onClick={() => setActiveTab("org")}>
              Organization &amp; Departments
            </button>
          </div>
        ) : <span />}
        {notice ? (
          <div className={`px-3 py-1.5 rounded text-sm font-medium ${notice.tone === "error" ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"}`}>
            {notice.text}
          </div>
        ) : null}
      </div>
      ) : null}

      {activeTab === "assets" ? (
        <>
          <header className="hr-header">
            <div>
              <h1>Hospital Equipment &amp; Asset Lifecycle</h1>
              <p>Central asset register, procurement intake, location &amp; custody transfers, preventive schedules, safety inspections, contracts &amp; retirement.</p>
            </div>
            <div className="hr-actions">
              <button type="button" className="hr-btn ghost" onClick={() => void loadData()} disabled={loading}>Refresh</button>
              <button type="button" className="hr-btn purple" onClick={() => router.push("/facilities/work-orders")}>Work Orders &amp; Repairs</button>
              <button type="button" className="hr-btn teal" onClick={exportAssetRegisterCsv}>Export CSV</button>
              <button type="button" className="hr-btn green" onClick={() => setAddModal(true)}>Register Asset</button>
            </div>
          </header>

          <section className="hr-stats">
            <article className="hr-stat" style={{ borderLeftColor: "#2563eb" }}><div><span>Total Assets</span><strong>{reports?.registerSummary?.totalAssets ?? dashboard?.assets?.total ?? assets.length}</strong></div></article>
            <article className="hr-stat" style={{ borderLeftColor: "#16a34a" }}><div><span>Clinically Available</span><strong>{clinicalAvail?.availableCount ?? reports?.registerSummary?.activeOrAvailable ?? 0}</strong></div></article>
            <article className="hr-stat" style={{ borderLeftColor: "#d97706" }}><div><span>Under Maintenance / Overdue PM</span><strong>{(reports?.registerSummary?.underMaintenance ?? 0) + (reports?.maintenanceSummary?.overduePmSchedules ?? 0)}</strong></div></article>
            <article className="hr-stat" style={{ borderLeftColor: "#dc2626" }}><div><span>Restricted / Safety Blocked</span><strong>{clinicalAvail?.restrictedCount ?? reports?.registerSummary?.outOfServiceOrRestricted ?? 0}</strong></div></article>
          </section>

          <div className="flex flex-wrap gap-2 mb-4">
            <button type="button" className={`hr-btn ${assetSubTab === "register" ? "blue" : "ghost"}`} onClick={() => setAssetSubTab("register")}>Central Asset Register &amp; Profile</button>
            <button type="button" className={`hr-btn ${assetSubTab === "transfers" ? "blue" : "ghost"}`} onClick={() => setAssetSubTab("transfers")}>Transfers ({transfers.length}) &amp; PM Schedules ({pmSchedules.length})</button>
            <button type="button" className={`hr-btn ${assetSubTab === "governance" ? "blue" : "ghost"}`} onClick={() => setAssetSubTab("governance")}>Inspections, Contracts, Retirements &amp; Reports</button>
          </div>

          {assetSubTab === "register" ? (
            <>
              <section className="hr-filter-panel">
                <label className="hr-search"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search asset name, tag, serial, manufacturer..." /></label>
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="ALL">All categories</option>
                  {["MEDICAL_EQUIPMENT", "DIAGNOSTIC_EQUIPMENT", "LAB_EQUIPMENT", "THEATRE_EQUIPMENT", "IMAGING_EQUIPMENT", "IT_HARDWARE", "HOSPITAL_FURNITURE", "FACILITY_EQUIPMENT", "GENERAL"].map((c) => (
                    <option key={c} value={c}>{c.replaceAll("_", " ")}</option>
                  ))}
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">All operational statuses</option>
                  {["ACTIVE", "UNDER_MAINTENANCE", "AWAITING_INSPECTION", "OUT_OF_SERVICE", "QUARANTINED", "RECALLED", "RETIRED", "DISPOSED"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <form className="flex gap-1" onSubmit={handleLookupTag}>
                  <input className="module-form-input" value={tagLookupCode} onChange={(e) => setTagLookupCode(e.target.value)} placeholder="Lookup tag / serial" />
                  <button type="submit" className="hr-btn blue">Lookup</button>
                </form>
              </section>

              <section className="hr-grid">
                <div className="hr-main">
                  <section className="hr-panel">
                    <div className="hr-panel-title"><h2>Centralized Hospital Asset Register</h2></div>
                    <div className="hr-table-wrap">
                      <table className="hr-table">
                        <thead><tr><th>Asset &amp; Tag</th><th>Category &amp; Serial</th><th>Department &amp; Room</th><th>Condition / Status</th><th>Action</th></tr></thead>
                        <tbody>
                          {filteredAssets.length ? filteredAssets.map((a) => (
                            <tr key={a.id} onClick={() => void loadAssetProfile(a.id)}>
                              <td><strong>{a.name}</strong><small>{a.assetTag || a.id}</small></td>
                              <td>{a.category}<small>{a.serialNumber || a.metadata?.serialNumber || "-"}</small></td>
                              <td>{deptName.get(a.departmentId) || a.metadata?.assignedDepartment || "Central Store"}<small>{a.room || a.metadata?.assignedLocation || "-"}</small></td>
                              <td>
                                <span className="hr-pill">{a.condition || "GOOD"}</span>{" "}
                                <span className="hr-pill">{a.status}</span>
                              </td>
                              <td>
                                <button type="button" className="px-2 py-1 border rounded text-xs" onClick={(e) => { e.stopPropagation(); setIssueModal(a); }}>Report Fault</button>
                              </td>
                            </tr>
                          )) : <tr><td colSpan={5} className="hr-empty">No matching assets in register.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>

                <aside className="hr-side">
                  <section className="hr-selected">
                    <span>360° Asset Profile</span>
                    <h2>{selectedAsset ? `${selectedAsset.name}` : "Select an asset"}</h2>
                    {selectedProfile ? (
                      <div className="mt-2 space-y-2 text-xs">
                        <div><strong>Tag:</strong> {selectedAsset?.assetTag || "-"} · <strong>Serial:</strong> {selectedAsset?.serialNumber || "-"}</div>
                        <div><strong>Condition:</strong> {selectedAsset?.condition || "GOOD"} · <strong>Status:</strong> {selectedAsset?.status}</div>
                        <div><strong>Department:</strong> {selectedProfile.department?.name || selectedAsset?.departmentId || "-"} · <strong>Room:</strong> {selectedAsset?.room || "-"}</div>
                        <div><strong>Acquisition:</strong> {selectedAsset?.acquisitionSource || "DIRECT_PURCHASE"} {selectedAsset?.purchaseReference ? `(${selectedAsset.purchaseReference})` : ""}</div>
                        <div className={`p-2 rounded ${selectedProfile.safetyGate?.safeToUse ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
                          <strong>Clinical Safety Gate: {selectedProfile.safetyGate?.clinicalClearance}</strong>
                          {(selectedProfile.safetyGate?.issues || []).map((is: any, i: number) => <div key={i}>• {is.message}</div>)}
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1">
                          <button type="button" className="px-2 py-1 border rounded bg-white" onClick={() => { setAssignForm({ departmentId: selectedAsset?.departmentId || "", room: selectedAsset?.room || "", custodianStaffId: selectedAsset?.custodianStaffId || "", assignmentType: "PERMANENT", reason: "" }); setAssignModal(true); }}>Assign Custody</button>
                          <button type="button" className="px-2 py-1 border rounded bg-emerald-600 text-white" onClick={() => void handleReturnToService(selectedAsset.id)}>Return to Service</button>
                          <button type="button" className="px-2 py-1 border rounded bg-white" onClick={() => { setTransferForm((f) => ({ ...f, assetId: selectedAsset.id })); setTransferModal(true); }}>Transfer</button>
                          <button type="button" className="px-2 py-1 border rounded bg-white" onClick={() => { setInspForm((f) => ({ ...f, assetId: selectedAsset.id })); setInspModal(true); }}>Inspect</button>
                          <button type="button" className="px-2 py-1 border rounded bg-white text-red-700" onClick={() => { setRetireForm((f) => ({ ...f, assetId: selectedAsset.id })); setRetireModal(true); }}>Retire</button>
                        </div>
                        <div><strong>History Counts:</strong> Assignments ({selectedProfile.assignments?.length || 0}) · Work Orders ({selectedProfile.workOrders?.length || 0}) · Inspections ({selectedProfile.inspections?.length || 0}) · Calibrations ({selectedProfile.calibrations?.length || 0})</div>
                      </div>
                    ) : <p className="hr-note">Click any asset row or lookup by tag/serial to view full ownership, location, safety gate &amp; lifecycle history.</p>}
                  </section>
                </aside>
              </section>
            </>
          ) : null}

          {assetSubTab === "transfers" ? (
            <section className="hr-grid">
              <div className="hr-main">
                <section className="hr-panel">
                  <div className="hr-panel-title"><h2>Multi-Step Asset Transfers (Dispatch → Transit → Receipt)</h2></div>
                  <div className="mb-2"><button type="button" className="hr-btn blue" onClick={() => setTransferModal(true)}>New Transfer Request</button></div>
                  <div className="hr-table-wrap">
                    <table className="hr-table">
                      <thead><tr><th>Asset</th><th>Destination</th><th>Type</th><th>Status</th><th>Workflow</th></tr></thead>
                      <tbody>
                        {transfers.length ? transfers.map((t) => (
                          <tr key={t.id}>
                            <td><strong>{t.asset?.name || t.assetId}</strong><small>{t.fromLocation || "-"}</small></td>
                            <td>{deptName.get(t.toDepartmentId) || t.toDepartmentId || "-"}<small>{t.toLocation || "-"}</small></td>
                            <td>{t.transferType}</td>
                            <td><span className="hr-pill">{t.status}</span></td>
                            <td>
                              <div className="hr-row-actions">
                                {t.status === "REQUESTED" ? <button type="button" onClick={() => void handleTransitionTransfer(t.id, "APPROVED")}>Approve</button> : null}
                                {t.status === "APPROVED" ? <button type="button" onClick={() => void handleTransitionTransfer(t.id, "DISPATCHED")}>Dispatch</button> : null}
                                {["DISPATCHED", "IN_TRANSIT"].includes(t.status) ? <button type="button" onClick={() => void handleTransitionTransfer(t.id, "RECEIVED")}>Confirm Receipt</button> : null}
                              </div>
                            </td>
                          </tr>
                        )) : <tr><td colSpan={5} className="hr-empty">No transfers recorded.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
              <aside className="hr-side">
                <section className="hr-panel">
                  <div className="hr-panel-title"><h2>Preventive Maintenance Engine</h2></div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    <button type="button" className="hr-btn green" onClick={() => setPmModal(true)}>New PM Schedule</button>
                    <button type="button" className="hr-btn blue" onClick={() => void api.post("/facility-ops/preventive-maintenance/generate-due", {}).then((r) => { showNotice(`Generated ${r.data?.generated || 0} due PM work order(s).`); void loadData(); })}>Generate Due WOs</button>
                  </div>
                  {pmSchedules.length ? pmSchedules.slice(0, 10).map((s) => (
                    <div key={s.scheduleId || s.id} className="border-b py-1.5 text-xs flex justify-between">
                      <span><strong>{s.assetName}</strong> ({s.scheduleName})<small className="block">Every {s.intervalMonths}m · Next {new Date(s.nextDueDate).toLocaleDateString()}</small></span>
                      <span className="hr-pill">{s.due ? "DUE" : "SCHEDULED"}</span>
                    </div>
                  )) : <p className="hr-note">No preventive maintenance schedules configured.</p>}
                </section>
              </aside>
            </section>
          ) : null}

          {assetSubTab === "governance" ? (
            <section className="hr-grid">
              <div className="hr-main">
                <section className="hr-panel">
                  <div className="hr-panel-title"><h2>Safety Inspections &amp; Service Contracts</h2></div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    <button type="button" className="hr-btn blue" onClick={() => setInspModal(true)}>Record Inspection</button>
                    <button type="button" className="hr-btn purple" onClick={() => setContractModal(true)}>Add Service Contract</button>
                    <button type="button" className="hr-btn ghost" onClick={() => setRetireModal(true)}>Request Retirement</button>
                  </div>
                  <div className="hr-table-wrap">
                    <table className="hr-table">
                      <thead><tr><th>Asset</th><th>Inspection Type</th><th>Outcome</th><th>Findings</th><th>Date</th></tr></thead>
                      <tbody>
                        {inspections.length ? inspections.map((ins) => (
                          <tr key={ins.id}>
                            <td><strong>{ins.asset?.name || ins.assetId}</strong></td>
                            <td>{ins.inspectionType}</td>
                            <td><span className="hr-pill">{ins.outcome}</span></td>
                            <td>{ins.findings || "-"}</td>
                            <td>{new Date(ins.inspectionDate).toLocaleDateString()}</td>
                          </tr>
                        )) : <tr><td colSpan={5} className="hr-empty">No inspections recorded.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="hr-panel">
                  <div className="hr-panel-title"><h2>Controlled Asset Retirements &amp; Disposal</h2></div>
                  <div className="hr-table-wrap">
                    <table className="hr-table">
                      <thead><tr><th>Asset</th><th>Type &amp; Reason</th><th>Status</th><th>Review Workflow</th></tr></thead>
                      <tbody>
                        {retirements.length ? retirements.map((r) => (
                          <tr key={r.id}>
                            <td><strong>{r.asset?.name || r.assetId}</strong></td>
                            <td>{r.requestType}<small>{r.reason}</small></td>
                            <td><span className="hr-pill">{r.status}</span></td>
                            <td>
                              <div className="hr-row-actions">
                                {r.status === "REQUESTED" ? <button type="button" onClick={() => void handleReviewRetirement(r.id, "APPROVED")}>Approve</button> : null}
                                {r.status === "APPROVED" ? <button type="button" onClick={() => void handleReviewRetirement(r.id, "COMPLETED")}>Complete &amp; Retire</button> : null}
                              </div>
                            </td>
                          </tr>
                        )) : <tr><td colSpan={4} className="hr-empty">No retirement requests.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
              <aside className="hr-side">
                <section className="hr-panel">
                  <div className="hr-panel-title"><h2>Lifecycle Compliance Summary</h2></div>
                  <div className="space-y-1.5 text-xs">
                    <div><strong>Active Service Contracts:</strong> {contracts.filter((c) => c.status === "ACTIVE").length}</div>
                    <div><strong>Expiring Warranties:</strong> {reports?.warrantiesAndContracts?.expiringWarranties ?? 0}</div>
                    <div><strong>Total Downtime Hours:</strong> {reports?.downtimeAndValuation?.totalDowntimeHours ?? 0} hrs</div>
                    <div><strong>Total Repair Cost:</strong> KES {Number(reports?.maintenanceSummary?.totalRepairCost || 0).toLocaleString()}</div>
                    <div><strong>Retired / Disposed Assets:</strong> {reports?.registerSummary?.retiredOrDisposed ?? 0}</div>
                  </div>
                </section>
              </aside>
            </section>
          ) : null}
        </>
      ) : (
        <>
          <header className="hr-header">
            <div>
              <h1>Hospital Administration &amp; Departments</h1>
              <p>
                {org?.name || "Facility Organization"} · MFL {org?.mflCode || "-"} · KEPH {org?.kephLevel || "-"} ·{" "}
                {overview?.workingHours?.weekdayOpen || "08:00"}–{overview?.workingHours?.weekdayClose || "17:00"}
              </p>
            </div>
            <div className="hr-actions">
              <button type="button" className="hr-btn ghost" onClick={() => void loadData()} disabled={loading}>Refresh</button>
              <button type="button" className="hr-btn purple" onClick={() => setProfileModal(true)}>Edit Facility Profile</button>
              <button type="button" className="hr-btn green" onClick={() => { setDeptForm(emptyDeptForm); setDeptModal(true); }}>New Department / Unit</button>
            </div>
          </header>

          <section className="hr-stats">
            <article className="hr-stat" style={{ borderLeftColor: "#2563eb" }}><div><span>Active Departments</span><strong>{deptSummary?.active ?? overview?.metrics?.departmentsActive ?? departments.filter((d) => d.isActive !== false).length}</strong></div></article>
            <article className="hr-stat" style={{ borderLeftColor: "#16a34a" }}><div><span>Active Staff</span><strong>{overview?.metrics?.activeStaff ?? activeStaff.length}</strong></div></article>
            <article className="hr-stat" style={{ borderLeftColor: "#d97706" }}><div><span>Missing Dept Head</span><strong>{deptSummary?.withoutHead ?? overview?.metrics?.departmentsWithoutHead ?? 0}</strong></div></article>
            <article className="hr-stat" style={{ borderLeftColor: "#7c3aed" }}><div><span>Linked Login Users</span><strong>{overview?.metrics?.linkedAccounts ?? 0}</strong></div></article>
          </section>

          <section className="hr-filter-panel">
            <label className="hr-search"><input value={deptSearch} onChange={(e) => setDeptSearch(e.target.value)} placeholder="Search departments, codes, cost centers, heads..." /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeInactiveDepts} onChange={(e) => setIncludeInactiveDepts(e.target.checked)} /> Show inactive units</label>
          </section>

          <section className="hr-panel">
            <div className="hr-panel-title"><h2>Department &amp; Clinical Unit Hierarchy</h2></div>
            <div className="hr-table-wrap">
              <table className="hr-table">
                <thead><tr><th>Department / Unit</th><th>Type &amp; Hierarchy</th><th>Department Head</th><th>Active Staff</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {filteredDepartments.length ? filteredDepartments.map((dept) => {
                    const parent = departments.find((p) => p.id === dept.parentDepartmentId);
                    return (
                      <tr key={dept.id}>
                        <td><strong>{dept.name}</strong><small>{[dept.code, dept.costCenterCode ? `CC: ${dept.costCenterCode}` : ""].filter(Boolean).join(" · ") || dept.id}</small></td>
                        <td>{dept.unitType || "DEPARTMENT"} · {dept.type}<small>{parent ? `Parent: ${parent.name}` : "Top-level department"}</small></td>
                        <td>{dept.headStaff ? `${dept.headStaff.firstName} ${dept.headStaff.lastName}` : "Unassigned"}</td>
                        <td>{dept.activeStaffCount ?? 0}</td>
                        <td><span className="hr-pill">{dept.isActive !== false ? "ACTIVE" : "INACTIVE"}</span></td>
                        <td>
                          <div className="hr-row-actions">
                            <button type="button" onClick={() => { setDeptForm({ id: dept.id, name: dept.name || "", code: dept.code || "", type: dept.type || "CLINICAL", unitType: dept.unitType || "DEPARTMENT", parentDepartmentId: dept.parentDepartmentId || "", headId: dept.headId || "", supervisorId: dept.supervisorId || "", costCenterCode: dept.costCenterCode || "", description: dept.description || "", isActive: dept.isActive !== false }); setDeptModal(true); }}>Edit</button>
                            <button type="button" onClick={() => void toggleDeptStatus(dept)}>{dept.isActive !== false ? "Deactivate" : "Reactivate"}</button>
                            <button type="button" onClick={() => void deleteDept(dept)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  }) : <tr><td colSpan={6} className="hr-empty">No departments found.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {profileModal ? (
        <div className="module-form-overlay" onClick={() => setProfileModal(false)}>
          <form onSubmit={handleSaveProfile} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="domain" /></div><div><div className="module-form-kicker">Organization</div><h2 className="module-form-title">Facility Profile</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setProfileModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field"><label className="form-label">Facility Name</label><input className="module-form-input" value={profileForm.name} onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))} required /></div>
              <div className="module-form-field"><label className="form-label">KEPH Level</label><input className="module-form-input" value={profileForm.kephLevel} onChange={(e) => setProfileForm((f) => ({ ...f, kephLevel: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Phone</label><input className="module-form-input" value={profileForm.phone} onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Email</label><input className="module-form-input" value={profileForm.email} onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setProfileModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Save Profile</button></div>
          </form>
        </div>
      ) : null}

      {deptModal ? (
        <div className="module-form-overlay" onClick={() => setDeptModal(false)}>
          <form onSubmit={handleSaveDepartment} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="domain" /></div><div><div className="module-form-kicker">Department Hierarchy</div><h2 className="module-form-title">{deptForm.id ? "Edit Department" : "New Department"}</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setDeptModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field"><label className="form-label">Name</label><input className="module-form-input" value={deptForm.name} onChange={(e) => setDeptForm((f) => ({ ...f, name: e.target.value }))} required /></div>
              <div className="module-form-field"><label className="form-label">Code</label><input className="module-form-input" value={deptForm.code} onChange={(e) => setDeptForm((f) => ({ ...f, code: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Type</label><select className="module-form-input" value={deptForm.type} onChange={(e) => setDeptForm((f) => ({ ...f, type: e.target.value }))}>{["CLINICAL", "NURSING", "SURGICAL", "DIAGNOSTIC", "PHARMACY", "ADMIN", "FINANCE", "SUPPORT"].map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Parent</label><select className="module-form-input" value={deptForm.parentDepartmentId} onChange={(e) => setDeptForm((f) => ({ ...f, parentDepartmentId: e.target.value }))}><option value="">None</option>{departments.filter((d) => d.id !== deptForm.id).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Department Head</label><select className="module-form-input" value={deptForm.headId} onChange={(e) => setDeptForm((f) => ({ ...f, headId: e.target.value }))}><option value="">Unassigned</option>{activeStaff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setDeptModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Save Department</button></div>
          </form>
        </div>
      ) : null}

      {addModal ? (
        <div className="module-form-overlay" onClick={() => setAddModal(false)}>
          <form onSubmit={handleAddAsset} className="module-form-panel modal-panel facilities-modal" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="domain" /></div><div><div className="module-form-kicker">Central Asset Register</div><h2 className="module-form-title">Register Equipment / Durable Asset</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setAddModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field"><label className="form-label">Asset Name</label><input required className="module-form-input" value={assetForm.name} onChange={(e) => setAssetForm((f) => ({ ...f, name: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Category</label><select className="module-form-input" value={assetForm.category} onChange={(e) => setAssetForm((f) => ({ ...f, category: e.target.value }))}>{["MEDICAL_EQUIPMENT", "DIAGNOSTIC_EQUIPMENT", "LAB_EQUIPMENT", "THEATRE_EQUIPMENT", "IMAGING_EQUIPMENT", "IT_HARDWARE", "HOSPITAL_FURNITURE", "FACILITY_EQUIPMENT", "GENERAL"].map((c) => <option key={c} value={c}>{c.replaceAll("_", " ")}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Acquisition Source</label><select className="module-form-input" value={assetForm.acquisitionSource} onChange={(e) => setAssetForm((f) => ({ ...f, acquisitionSource: e.target.value }))}>{["DIRECT_PURCHASE", "PURCHASE_ORDER", "DONATION", "GRANT", "TRANSFER_IN", "MIGRATION"].map((a) => <option key={a} value={a}>{a.replaceAll("_", " ")}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Purchase Order (optional)</label><select className="module-form-input" value={assetForm.purchaseOrderId} onChange={(e) => setAssetForm((f) => ({ ...f, purchaseOrderId: e.target.value }))}><option value="">None</option>{purchaseOrders.map((po) => <option key={po.id} value={po.id}>{po.poNumber || po.id}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Supplier</label><select className="module-form-input" value={assetForm.supplierId} onChange={(e) => setAssetForm((f) => ({ ...f, supplierId: e.target.value }))}><option value="">None</option>{suppliers.map((sup) => <option key={sup.id} value={sup.id}>{sup.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Serial Number</label><input className="module-form-input" value={assetForm.serialNumber} onChange={(e) => setAssetForm((f) => ({ ...f, serialNumber: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Manufacturer</label><input className="module-form-input" value={assetForm.manufacturer} onChange={(e) => setAssetForm((f) => ({ ...f, manufacturer: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Model</label><input className="module-form-input" value={assetForm.model} onChange={(e) => setAssetForm((f) => ({ ...f, model: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Physical Condition</label><select className="module-form-input" value={assetForm.condition} onChange={(e) => setAssetForm((f) => ({ ...f, condition: e.target.value }))}>{["NEW", "EXCELLENT", "GOOD", "FAIR", "POOR"].map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Department</label><select className="module-form-input" value={assetForm.departmentId} onChange={(e) => setAssetForm((f) => ({ ...f, departmentId: e.target.value }))}><option value="">Central Store</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Room / Location</label><input className="module-form-input" value={assetForm.room} onChange={(e) => setAssetForm((f) => ({ ...f, room: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Acquisition Cost</label><input type="number" className="module-form-input" value={assetForm.acquisitionCost} onChange={(e) => setAssetForm((f) => ({ ...f, acquisitionCost: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Warranty Expiry</label><input type="date" className="module-form-input" value={assetForm.warrantyExpiry} onChange={(e) => setAssetForm((f) => ({ ...f, warrantyExpiry: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setAddModal(false)}>Cancel</button><button type="submit" disabled={adding} className="form-btn form-btn-primary module-form-submit">{adding ? "Registering..." : "Register Asset"}</button></div>
          </form>
        </div>
      ) : null}

      {assignModal ? (
        <div className="module-form-overlay" onClick={() => setAssignModal(false)}>
          <form onSubmit={handleAssignAsset} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="domain" /></div><div><div className="module-form-kicker">Custody</div><h2 className="module-form-title">Assign Location &amp; Custodian</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setAssignModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field"><label className="form-label">Department</label><select className="module-form-input" value={assignForm.departmentId} onChange={(e) => setAssignForm((f) => ({ ...f, departmentId: e.target.value }))}><option value="">Central</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Custodian</label><select className="module-form-input" value={assignForm.custodianStaffId} onChange={(e) => setAssignForm((f) => ({ ...f, custodianStaffId: e.target.value }))}><option value="">Unassigned</option>{activeStaff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Room</label><input className="module-form-input" value={assignForm.room} onChange={(e) => setAssignForm((f) => ({ ...f, room: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Reason</label><input className="module-form-input" value={assignForm.reason} onChange={(e) => setAssignForm((f) => ({ ...f, reason: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setAssignModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Save Assignment</button></div>
          </form>
        </div>
      ) : null}

      {transferModal ? (
        <div className="module-form-overlay" onClick={() => setTransferModal(false)}>
          <form onSubmit={handleRequestTransfer} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="swap_horiz" /></div><div><div className="module-form-kicker">Transfers</div><h2 className="module-form-title">Request Asset Transfer</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setTransferModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field is-wide"><label className="form-label">Asset</label><select required className="module-form-input" value={transferForm.assetId} onChange={(e) => setTransferForm((f) => ({ ...f, assetId: e.target.value }))}><option value="">Select asset</option>{assets.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.assetTag || a.id})</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Destination Department</label><select className="module-form-input" value={transferForm.toDepartmentId} onChange={(e) => setTransferForm((f) => ({ ...f, toDepartmentId: e.target.value }))}><option value="">Select department</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Destination Room</label><input className="module-form-input" value={transferForm.toLocation} onChange={(e) => setTransferForm((f) => ({ ...f, toLocation: e.target.value }))} /></div>
              <div className="module-form-field is-wide"><label className="form-label">Reason</label><input className="module-form-input" value={transferForm.reason} onChange={(e) => setTransferForm((f) => ({ ...f, reason: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setTransferModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Submit Transfer</button></div>
          </form>
        </div>
      ) : null}

      {pmModal ? (
        <div className="module-form-overlay" onClick={() => setPmModal(false)}>
          <form onSubmit={handleSavePm} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="schedule" /></div><div><div className="module-form-kicker">Preventive Maintenance</div><h2 className="module-form-title">Create PM Schedule</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setPmModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field is-wide"><label className="form-label">Asset</label><select required className="module-form-input" value={pmForm.assetId} onChange={(e) => setPmForm((f) => ({ ...f, assetId: e.target.value }))}><option value="">Select asset</option>{assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Schedule Name</label><input required className="module-form-input" value={pmForm.scheduleName} onChange={(e) => setPmForm((f) => ({ ...f, scheduleName: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Interval (months)</label><input type="number" className="module-form-input" value={pmForm.intervalMonths} onChange={(e) => setPmForm((f) => ({ ...f, intervalMonths: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Next Due Date</label><input type="date" className="module-form-input" value={pmForm.nextDueDate} onChange={(e) => setPmForm((f) => ({ ...f, nextDueDate: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setPmModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Save Schedule</button></div>
          </form>
        </div>
      ) : null}

      {inspModal ? (
        <div className="module-form-overlay" onClick={() => setInspModal(false)}>
          <form onSubmit={handleSaveInspection} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="build" /></div><div><div className="module-form-kicker">Safety Inspection</div><h2 className="module-form-title">Record Equipment Inspection</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setInspModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field is-wide"><label className="form-label">Asset</label><select required className="module-form-input" value={inspForm.assetId} onChange={(e) => setInspForm((f) => ({ ...f, assetId: e.target.value }))}><option value="">Select asset</option>{assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Inspection Type</label><select className="module-form-input" value={inspForm.inspectionType} onChange={(e) => setInspForm((f) => ({ ...f, inspectionType: e.target.value }))}>{["COMMISSIONING", "ROUTINE_SAFETY", "ELECTRICAL_SAFETY", "FUNCTIONAL", "POST_REPAIR", "PRE_USE"].map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Outcome</label><select className="module-form-input" value={inspForm.outcome} onChange={(e) => setInspForm((f) => ({ ...f, outcome: e.target.value }))}>{["PASSED", "FAILED", "CONDITIONAL"].map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="module-form-field is-wide"><label className="form-label">Findings</label><textarea className="module-form-input" value={inspForm.findings} onChange={(e) => setInspForm((f) => ({ ...f, findings: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setInspModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Save Inspection</button></div>
          </form>
        </div>
      ) : null}

      {contractModal ? (
        <div className="module-form-overlay" onClick={() => setContractModal(false)}>
          <form onSubmit={handleSaveContract} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="domain" /></div><div><div className="module-form-kicker">Service Contracts</div><h2 className="module-form-title">New Maintenance Contract</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setContractModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field"><label className="form-label">Vendor / Provider</label><input required className="module-form-input" value={contractForm.vendorName} onChange={(e) => setContractForm((f) => ({ ...f, vendorName: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Contract Number</label><input required className="module-form-input" value={contractForm.contractNumber} onChange={(e) => setContractForm((f) => ({ ...f, contractNumber: e.target.value }))} /></div>
              <div className="module-form-field"><label className="form-label">Covered Asset (optional)</label><select className="module-form-input" value={contractForm.assetId} onChange={(e) => setContractForm((f) => ({ ...f, assetId: e.target.value }))}><option value="">Facility-wide</option>{assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">End Date</label><input type="date" className="module-form-input" value={contractForm.endDate} onChange={(e) => setContractForm((f) => ({ ...f, endDate: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setContractModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Save Contract</button></div>
          </form>
        </div>
      ) : null}

      {retireModal ? (
        <div className="module-form-overlay" onClick={() => setRetireModal(false)}>
          <form onSubmit={handleSaveRetirement} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="domain" /></div><div><div className="module-form-kicker">End-of-Life</div><h2 className="module-form-title">Request Asset Retirement / Disposal</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setRetireModal(false)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field is-wide"><label className="form-label">Asset</label><select required className="module-form-input" value={retireForm.assetId} onChange={(e) => setRetireForm((f) => ({ ...f, assetId: e.target.value }))}><option value="">Select asset</option>{assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Request Type</label><select className="module-form-input" value={retireForm.requestType} onChange={(e) => setRetireForm((f) => ({ ...f, requestType: e.target.value }))}>{["RETIREMENT", "DECOMMISSION", "DISPOSAL", "SALE", "TRANSFER_OUT"].map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="module-form-field"><label className="form-label">Disposal Method</label><input className="module-form-input" value={retireForm.disposalMethod} onChange={(e) => setRetireForm((f) => ({ ...f, disposalMethod: e.target.value }))} /></div>
              <div className="module-form-field is-wide"><label className="form-label">Reason</label><textarea required className="module-form-input" value={retireForm.reason} onChange={(e) => setRetireForm((f) => ({ ...f, reason: e.target.value }))} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setRetireModal(false)}>Cancel</button><button type="submit" disabled={savingOrg} className="form-btn form-btn-primary module-form-submit">Submit Request</button></div>
          </form>
        </div>
      ) : null}

      {issueModal ? (
        <div className="module-form-overlay" onClick={() => setIssueModal(null)}>
          <form onSubmit={handleReportIssue} className="module-form-panel modal-panel facilities-modal" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header"><div className="module-form-heading"><div className="module-form-icon"><ModuleIcon name="build" /></div><div><div className="module-form-kicker">Maintenance</div><h2 className="module-form-title">Report Equipment Fault</h2></div></div><button type="button" className="modal-close-btn" onClick={() => setIssueModal(null)}>×</button></div>
            <div className="module-form-body"><div className="module-form-grid">
              <div className="module-form-field is-wide"><label className="form-label">Priority</label><select required className="module-form-input" value={issueForm.priority} onChange={(e) => setIssueForm((f) => ({ ...f, priority: e.target.value }))}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option></select></div>
              <div className="module-form-field is-wide"><label className="form-label">Issue Description</label><textarea required className="module-form-input" value={issueForm.description} onChange={(e) => setIssueForm((f) => ({ ...f, description: e.target.value }))} rows={3} /></div>
            </div></div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setIssueModal(null)}>Cancel</button><button type="submit" disabled={reporting} className="form-btn form-btn-primary module-form-submit">{reporting ? "Submitting..." : "Submit Report"}</button></div>
          </form>
        </div>
      ) : null}
    </main>
  );
}

export { FacilitiesDashboard as FacilityView };
export { FacilitiesDashboard as FacilitiesView };
