import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "../lib/navigation";
import { ArrowLeft, CheckCircle2, Package, RefreshCw, ShieldCheck, Wrench, X } from "lucide-react";
import { api } from "../lib/api";

const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  for (const k of [data?.items, data?.rows, data?.results, data?.data]) {
    if (Array.isArray(k)) return k;
  }
  return [];
};

export default function FacilitiesWorkOrdersView() {
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>([]);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const [newWoModal, setNewWoModal] = useState(false);
  const [newWoForm, setNewWoForm] = useState({ assetId: "", description: "", priority: "HIGH", faultCategory: "MECHANICAL", serviceImpact: "" });

  const [repairForm, setRepairForm] = useState({ assignedTechnicianId: "", diagnosedFault: "", workPerformed: "", testResults: "", labourCost: "0", status: "IN_PROGRESS" });
  const [partForm, setPartForm] = useState({ inventoryItemId: "", quantityRequested: "1", reserve: true, notes: "" });

  const showNotice = (text: string, tone: "success" | "error" = "success") => {
    setNotice({ text, tone });
    if (typeof window !== "undefined") window.setTimeout(() => setNotice(null), 3600);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [woRes, itemRes, staffRes, assetRes] = await Promise.allSettled([
        api.get("/facility-ops/maintenance-requests"),
        api.get("/procurement/items").catch(() => ({ data: [] })),
        api.get("/staff").catch(() => ({ data: [] })),
        api.get("/facility-ops/assets").catch(() => ({ data: [] })),
      ]);
      if (woRes.status === "fulfilled") setRequests(unwrapRows(woRes.value?.data));
      if (itemRes.status === "fulfilled") setInventoryItems(unwrapRows(itemRes.value?.data));
      if (staffRes.status === "fulfilled") setStaff(unwrapRows(staffRes.value?.data));
      if (assetRes.status === "fulfilled") setAssets(unwrapRows(assetRes.value?.data));
    } catch (err) {
      console.error("Failed to load work orders", err);
    } finally {
      setLoading(false);
    }
  };

  const loadAssetContext = async (row: any) => {
    setSelected(row);
    setRepairForm({
      assignedTechnicianId: row?.assignedTechnicianId || "",
      diagnosedFault: row?.diagnosedFault || "",
      workPerformed: row?.workPerformed || "",
      testResults: row?.testResults || "",
      labourCost: String(row?.labourCost ?? 0),
      status: row?.status === "OPEN" ? "IN_PROGRESS" : row?.status || "IN_PROGRESS",
    });
    if (!row?.assetId) return;
    try {
      const prof = await api.get(`/facility-ops/asset/${row.assetId}/profile`);
      setSelectedProfile(prof.data || null);
    } catch {
      setSelectedProfile(null);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const createWorkOrder = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/facility-ops/maintenance", newWoForm);
      setNewWoModal(false);
      setNewWoForm({ assetId: "", description: "", priority: "HIGH", faultCategory: "MECHANICAL", serviceImpact: "" });
      showNotice("Corrective fault & repair work order created.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Work order failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const saveRepairDiagnosis = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected?.id) return;
    setSaving(true);
    try {
      await api.patch(`/facility-ops/maintenance/${selected.id}/repair-details`, {
        ...repairForm,
        labourCost: Number(repairForm.labourCost || 0),
      });
      showNotice("Diagnosis, technician assignment & repair progress updated.");
      await loadData();
      if (selected.assetId) void loadAssetContext(selected);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Repair update failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const requestSparePart = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected?.id) return;
    setSaving(true);
    try {
      await api.post(`/facility-ops/maintenance/${selected.id}/spare-parts`, {
        inventoryItemId: partForm.inventoryItemId,
        quantityRequested: Number(partForm.quantityRequested || 1),
        reserve: partForm.reserve,
        notes: partForm.notes,
      });
      setPartForm({ inventoryItemId: "", quantityRequested: "1", reserve: true, notes: "" });
      showNotice("Spare part requested from Inventory (ledger deducted only upon ISSUE/CONSUME).");
      void loadAssetContext(selected);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Spare part request blocked."), "error");
    } finally {
      setSaving(false);
    }
  };

  const transitionPart = async (usageId: string, action: string) => {
    try {
      await api.patch(`/facility-ops/spare-parts/${usageId}`, { action });
      showNotice(`Spare part ${action.toLowerCase()} completed cleanly in Inventory.`);
      if (selected) void loadAssetContext(selected);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Spare part transition failed."), "error");
    }
  };

  const closeWorkOrder = async () => {
    if (!selected?.id) return;
    setSaving(true);
    try {
      await api.patch(`/facility-ops/maintenance/${selected.id}/close`, {
        status: "COMPLETED",
        workDone: repairForm.workPerformed || selected.description,
        rootCause: repairForm.diagnosedFault,
        labourHours: 1,
        cost: Number(repairForm.labourCost || 0),
      });
      showNotice("Work order closed cleanly (return-to-service requires safety clearance if policy mandates).");
      await loadData();
      void loadAssetContext(selected);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Close failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const verifySafetyAndReturn = async () => {
    if (!selected?.id) return;
    setSaving(true);
    try {
      await api.post(`/facility-ops/maintenance/${selected.id}/verify-safety`, {
        technicalTestPassed: true,
        safetyCheckPassed: true,
        operationalVerificationPassed: true,
        notes: "Cleared via Maintenance & Repairs Workspace",
      });
      showNotice("Operational safety verification passed!");
      await loadData();
      void loadAssetContext(selected);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Safety clearance blocked."), "error");
    } finally {
      setSaving(false);
    }
  };

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r: any) => {
      const hay = [r.asset?.name, r.asset?.assetTag, r.description, r.diagnosedFault, r.workOrderType].filter(Boolean).join(" ").toLowerCase();
      return (!q || hay.includes(q)) && (statusFilter === "ALL" || r.status === statusFilter);
    });
  }, [requests, search, statusFilter]);

  const sparePartsForSelected = useMemo(
    () => (selectedProfile?.spareParts || []).filter((p: any) => p.workOrderId === selected?.id),
    [selectedProfile, selected],
  );

  return (
    <main className="hr-page">
      <header className="hr-header">
        <div>
          <h1>Maintenance Work Orders &amp; Repairs</h1>
          <p>Fault reporting, diagnosis, technician assignment, real Inventory spare parts issue/return, verification &amp; safety-gated completion.</p>
        </div>
        <div className="hr-actions">
          <button type="button" className="hr-btn ghost" onClick={() => router.push("/facility")}><ArrowLeft size={16} /> Assets</button>
          <button type="button" className="hr-btn ghost" onClick={() => void loadData()} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          <button type="button" className="hr-btn blue" onClick={() => setNewWoModal(true)}><Wrench size={16} /> Report Fault</button>
        </div>
      </header>

      <section className="hr-stats">
        <article className="hr-stat" style={{ borderLeftColor: "#2563eb" }}><div><span>Total Work Orders</span><strong>{requests.length}</strong></div></article>
        <article className="hr-stat" style={{ borderLeftColor: "#d97706" }}><div><span>Open / In Progress</span><strong>{requests.filter((r) => ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(r.status)).length}</strong></div></article>
        <article className="hr-stat" style={{ borderLeftColor: "#dc2626" }}><div><span>Critical Priority</span><strong>{requests.filter((r) => r.priority === "CRITICAL").length}</strong></div></article>
        <article className="hr-stat" style={{ borderLeftColor: "#16a34a" }}><div><span>Completed</span><strong>{requests.filter((r) => ["COMPLETED", "VERIFIED", "CLOSED"].includes(r.status)).length}</strong></div></article>
      </section>

      <section className="hr-filter-panel">
        <label className="hr-search"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search asset, tag, fault, diagnosis..." /></label>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </section>

      {notice ? <div className={`mb-3 px-3 py-2 rounded text-sm font-medium ${notice.tone === "error" ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"}`}>{notice.text}</div> : null}

      <section className="hr-grid">
        <div className="hr-main">
          <section className="hr-panel">
            <div className="hr-panel-title"><h2>Corrective &amp; Preventive Work Order Queue</h2></div>
            <div className="hr-table-wrap">
              <table className="hr-table">
                <thead><tr><th>Asset</th><th>Fault &amp; Type</th><th>Priority</th><th>Status</th><th>Reported</th></tr></thead>
                <tbody>
                  {filteredRequests.length ? filteredRequests.map((row) => (
                    <tr key={row.id} onClick={() => void loadAssetContext(row)}>
                      <td><strong>{row.asset?.name || "Asset"}</strong><small>{row.asset?.assetTag || row.assetId}</small></td>
                      <td>{row.description}<small>{row.workOrderType || "CORRECTIVE"}{row.diagnosedFault ? ` · ${row.diagnosedFault}` : ""}</small></td>
                      <td><span className="hr-pill">{row.priority}</span></td>
                      <td><span className="hr-pill">{row.status}</span></td>
                      <td>{new Date(row.requestedAt).toLocaleDateString()}</td>
                    </tr>
                  )) : <tr><td colSpan={5} className="hr-empty">No work orders found.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="hr-side">
          <section className="hr-selected">
            <span>Repair &amp; Parts Workspace</span>
            <h2>{selected ? `${selected.asset?.name || "Asset"} (${selected.status})` : "Select a work order"}</h2>
            {selected ? (
              <div className="mt-3 space-y-3 text-xs">
                <form className="space-y-2 p-2 border rounded bg-white" onSubmit={saveRepairDiagnosis}>
                  <strong>Technician, Diagnosis &amp; Repair Log</strong>
                  <select className="module-form-input text-xs" value={repairForm.assignedTechnicianId} onChange={(e) => setRepairForm((f) => ({ ...f, assignedTechnicianId: e.target.value }))}>
                    <option value="">Assign technician</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
                  </select>
                  <select className="module-form-input text-xs" value={repairForm.status} onChange={(e) => setRepairForm((f) => ({ ...f, status: e.target.value }))}>
                    {["OPEN", "ASSIGNED", "IN_PROGRESS", "COMPLETED"].map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  <input className="module-form-input text-xs" placeholder="Diagnosed root cause" value={repairForm.diagnosedFault} onChange={(e) => setRepairForm((f) => ({ ...f, diagnosedFault: e.target.value }))} />
                  <textarea className="module-form-input text-xs" placeholder="Work performed / repair steps" value={repairForm.workPerformed} onChange={(e) => setRepairForm((f) => ({ ...f, workPerformed: e.target.value }))} />
                  <input className="module-form-input text-xs" placeholder="Post-repair test results" value={repairForm.testResults} onChange={(e) => setRepairForm((f) => ({ ...f, testResults: e.target.value }))} />
                  <input className="module-form-input text-xs" type="number" placeholder="Labour cost" value={repairForm.labourCost} onChange={(e) => setRepairForm((f) => ({ ...f, labourCost: e.target.value }))} />
                  <div className="flex flex-wrap gap-1.5">
                    <button type="submit" disabled={saving} className="px-2 py-1 bg-blue-600 text-white rounded">Save Repair Log</button>
                    <button type="button" disabled={saving} className="px-2 py-1 bg-slate-700 text-white rounded" onClick={() => void closeWorkOrder()}>Complete Work Order</button>
                    <button type="button" disabled={saving} className="px-2 py-1 bg-emerald-600 text-white rounded flex items-center gap-1" onClick={() => void verifySafetyAndReturn()}><ShieldCheck size={13} /> Clear Safety</button>
                  </div>
                </form>

                <form className="space-y-2 p-2 border rounded bg-white" onSubmit={requestSparePart}>
                  <strong className="flex items-center gap-1"><Package size={13} /> Spare Parts (Inventory Integration)</strong>
                  <select className="module-form-input text-xs" value={partForm.inventoryItemId} onChange={(e) => setPartForm((f) => ({ ...f, inventoryItemId: e.target.value }))} required>
                    <option value="">Select inventory spare part</option>
                    {inventoryItems.map((it) => <option key={it.id} value={it.id}>{it.name} (Stock: {it.quantity})</option>)}
                  </select>
                  <div className="flex gap-1">
                    <input className="module-form-input text-xs" type="number" min="1" value={partForm.quantityRequested} onChange={(e) => setPartForm((f) => ({ ...f, quantityRequested: e.target.value }))} required />
                    <button type="submit" disabled={saving} className="px-2 py-1 bg-purple-600 text-white rounded">Request Part</button>
                  </div>
                  {sparePartsForSelected.map((sp: any) => (
                    <div key={sp.id} className="flex items-center justify-between border-t pt-1">
                      <span>{sp.itemName} × {sp.quantityRequested} <b>({sp.status})</b></span>
                      <div className="flex gap-1">
                        {sp.status === "REQUESTED" || sp.status === "RESERVED" ? <button type="button" className="px-1.5 py-0.5 border rounded" onClick={() => void transitionPart(sp.id, "ISSUE")}>Issue</button> : null}
                        {sp.status === "ISSUED" ? <><button type="button" className="px-1.5 py-0.5 border rounded" onClick={() => void transitionPart(sp.id, "CONSUME")}>Consume</button><button type="button" className="px-1.5 py-0.5 border rounded" onClick={() => void transitionPart(sp.id, "RETURN")}>Return</button></> : null}
                      </div>
                    </div>
                  ))}
                </form>
              </div>
            ) : <p className="hr-note">Click any work order row to log diagnosis, issue spare parts from Inventory, and clear safety verification.</p>}
          </section>
        </aside>
      </section>

      {newWoModal ? (
        <div className="module-form-overlay" onClick={() => setNewWoModal(false)}>
          <form onSubmit={createWorkOrder} className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="module-form-header">
              <div className="module-form-heading"><div className="module-form-icon"><CheckCircle2 size={18} /></div><div><div className="module-form-kicker">Corrective Maintenance</div><h2 className="module-form-title">Report Equipment Fault</h2></div></div>
              <button type="button" className="modal-close-btn" onClick={() => setNewWoModal(false)}><X size={16} /></button>
            </div>
            <div className="module-form-body">
              <div className="module-form-grid">
                <div className="module-form-field is-wide"><label className="form-label">Asset</label><select className="module-form-input" value={newWoForm.assetId} onChange={(e) => setNewWoForm((f) => ({ ...f, assetId: e.target.value }))} required><option value="">Select asset</option>{assets.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.assetTag || a.id})</option>)}</select></div>
                <div className="module-form-field"><label className="form-label">Priority</label><select className="module-form-input" value={newWoForm.priority} onChange={(e) => setNewWoForm((f) => ({ ...f, priority: e.target.value }))}>{["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="module-form-field"><label className="form-label">Fault Category</label><input className="module-form-input" value={newWoForm.faultCategory} onChange={(e) => setNewWoForm((f) => ({ ...f, faultCategory: e.target.value }))} /></div>
                <div className="module-form-field is-wide"><label className="form-label">Fault Description</label><textarea className="module-form-input" value={newWoForm.description} onChange={(e) => setNewWoForm((f) => ({ ...f, description: e.target.value }))} required /></div>
              </div>
            </div>
            <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={() => setNewWoModal(false)}>Cancel</button><button type="submit" disabled={saving} className="form-btn form-btn-primary module-form-submit">Submit Fault</button></div>
          </form>
        </div>
      ) : null}
    </main>
  );
}
