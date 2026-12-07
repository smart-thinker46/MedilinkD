import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "../lib/navigation";
import { ArrowLeft, CheckCircle2, ClipboardList, FileCheck, PackageCheck, RefreshCw, ShoppingCart, Truck, X } from "lucide-react";
import { api } from "../lib/api";

const money = (v: unknown) => `KES ${Number(v || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
const unwrap = (val: any): any[] => {
  const d = val?.data ?? val;
  if (Array.isArray(d)) return d;
  for (const k of [d?.items, d?.rows, d?.results, d?.data]) if (Array.isArray(k)) return k;
  return [];
};

export default function InventoryPurchaseOrdersView() {
  const router = useRouter();
  const [tab, setTab] = useState<"pos" | "requisitions" | "receiving" | "suppliers">("pos");
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [requisitions, setRequisitions] = useState<any[]>([]);
  const [grns, setGrns] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [supplierPerf, setSupplierPerf] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const [poModal, setPoModal] = useState(false);
  const [prModal, setPrModal] = useState(false);
  const [grnModal, setGrnModal] = useState(false);
  const [supModal, setSupModal] = useState(false);
  const [matchModal, setMatchModal] = useState<any>(null);
  const [settleModal, setSettleModal] = useState<any>(null);

  const [poForm, setPoForm] = useState({ supplierId: "", stockItemId: "", quantityOrdered: "10", unitPrice: "100", taxRate: "0", requisitionId: "", notes: "" });
  const [prForm, setPrForm] = useState({ departmentId: "PHARMACY", itemId: "", itemName: "", quantityRequested: "10", urgency: "NORMAL", justification: "" });
  const [grnForm, setGrnForm] = useState({ poId: "", stockItemId: "", deliveryNoteNumber: "", quantityReceived: "", quantityAccepted: "", quantityRejected: "0", batchNumber: "", expiryDate: "", createApInvoice: true, notes: "" });
  const [supForm, setSupForm] = useState({ name: "", contactPerson: "", phone: "", email: "", address: "", paymentTermsDays: "30" });
  const [matchForm, setMatchForm] = useState({ supplierInvoiceNumber: "", supplierInvoiceAmount: "", overrideVariance: false, notes: "" });
  const [settleForm, setSettleForm] = useState({ amount: "", method: "BANK_TRANSFER", transactionRef: "" });

  const showNotice = (text: string, tone: "success" | "error" = "success") => {
    setNotice({ text, tone });
    if (typeof window !== "undefined") window.setTimeout(() => setNotice(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [poRes, prRes, grnRes, supRes, perfRes, itemRes] = await Promise.allSettled([
        api.get("/procurement/purchase-orders"),
        api.get("/procurement/requisitions"),
        api.get("/procurement/goods-receipts"),
        api.get("/procurement/suppliers"),
        api.get("/procurement/suppliers/performance"),
        api.get("/procurement/items"),
      ]);
      if (poRes.status === "fulfilled") setPurchaseOrders(unwrap(poRes.value?.data));
      if (prRes.status === "fulfilled") setRequisitions(unwrap(prRes.value?.data));
      if (grnRes.status === "fulfilled") setGrns(unwrap(grnRes.value?.data));
      if (supRes.status === "fulfilled") setSuppliers(unwrap(supRes.value?.data));
      if (perfRes.status === "fulfilled") setSupplierPerf(unwrap(perfRes.value?.data));
      if (itemRes.status === "fulfilled") setItems(unwrap(itemRes.value?.data));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const exec = async (fn: () => Promise<any>, msg: string, close?: () => void) => {
    setSaving(true);
    try {
      await fn();
      close?.();
      showNotice(msg);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Action blocked."), "error");
    } finally {
      setSaving(false);
    }
  };

  const filteredPOs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchaseOrders.filter((po) => !q || `${po.poNumber} ${po.supplier?.name || ""} ${po.status}`.toLowerCase().includes(q));
  }, [purchaseOrders, search]);

  const openGrnForPo = (po: any) => {
    const firstLine = po.items?.[0];
    const remaining = firstLine ? Math.max(0, Number(firstLine.quantityOrdered || 0) - Number(firstLine.quantityReceived || 0)) : 0;
    setGrnForm({
      poId: po.id,
      stockItemId: firstLine?.stockItemId || "",
      deliveryNoteNumber: "",
      quantityReceived: String(remaining || 1),
      quantityAccepted: String(remaining || 1),
      quantityRejected: "0",
      batchNumber: "",
      expiryDate: "",
      createApInvoice: true,
      notes: "",
    });
    setGrnModal(true);
  };

  return (
    <main className="inventory-page">
      <header className="inventory-header">
        <div>
          <h1>Procurement, Purchase Orders &amp; Goods Receiving</h1>
          <p>Purchase requisitions, multi-line purchase orders, supplier qualification, partial GRN inspection &amp; 3-way AP invoice matching.</p>
        </div>
        <div className="inventory-actions">
          <button type="button" className="inventory-btn ghost" onClick={() => router.push("/inventory")}><ArrowLeft size={16} /> Back to Inventory</button>
          <button type="button" className="inventory-btn ghost" onClick={() => void loadData()} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          <button type="button" className="inventory-btn ghost" onClick={() => setSupModal(true)}><Truck size={16} /> Add Supplier</button>
          <button type="button" className="inventory-btn purple" onClick={() => setPrModal(true)}><ClipboardList size={16} /> Purchase Requisition</button>
          <button type="button" className="inventory-btn blue" onClick={() => setPoModal(true)}><ShoppingCart size={16} /> Create PO</button>
          <button type="button" className="inventory-btn green" onClick={() => setGrnModal(true)}><PackageCheck size={16} /> Receive Goods (GRN)</button>
        </div>
      </header>

      <section className="inventory-stats">
        <article className="inventory-stat" style={{ borderLeftColor: "#2563eb" }}><div><span>Total Purchase Orders</span><strong>{purchaseOrders.length}</strong></div><ShoppingCart size={20} /></article>
        <article className="inventory-stat" style={{ borderLeftColor: "#d97706" }}><div><span>Pending Requisitions</span><strong>{requisitions.filter((r) => ["DRAFT", "SUBMITTED", "APPROVED"].includes(r.status)).length}</strong></div><ClipboardList size={20} /></article>
        <article className="inventory-stat" style={{ borderLeftColor: "#16a34a" }}><div><span>Goods Received (GRNs)</span><strong>{grns.length}</strong></div><FileCheck size={20} /></article>
        <article className="inventory-stat" style={{ borderLeftColor: "#0f766e" }}><div><span>Verified Suppliers</span><strong>{suppliers.filter((s) => s.isActive).length}</strong></div><CheckCircle2 size={20} /></article>
      </section>

      <div className="flex flex-wrap gap-2 my-3">
        <button type="button" className={`inventory-btn ${tab === "pos" ? "blue" : "ghost"}`} onClick={() => setTab("pos")}>Purchase Orders</button>
        <button type="button" className={`inventory-btn ${tab === "requisitions" ? "blue" : "ghost"}`} onClick={() => setTab("requisitions")}>Purchase Requisitions</button>
        <button type="button" className={`inventory-btn ${tab === "receiving" ? "blue" : "ghost"}`} onClick={() => setTab("receiving")}>Goods Receiving &amp; Inspection</button>
        <button type="button" className={`inventory-btn ${tab === "suppliers" ? "blue" : "ghost"}`} onClick={() => setTab("suppliers")}>Suppliers &amp; Qualification</button>
      </div>

      {notice ? <div className={`inventory-toast ${notice.tone}`}><strong>{notice.tone === "error" ? "Blocked" : "Saved"}</strong><span>{notice.text}</span><button type="button" onClick={() => setNotice(null)}>x</button></div> : null}

      {tab === "pos" ? (
        <section className="inventory-panel">
          <div className="inventory-panel-title flex justify-between items-center">
            <h2>Purchase Order Lifecycle &amp; 3-Way AP Matching</h2>
            <input className="border rounded px-2 py-1 text-xs" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search PO # or supplier..." />
          </div>
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead><tr><th>PO Number</th><th>Supplier</th><th>Lines</th><th>Total</th><th>Status / AP</th><th>Workflow</th></tr></thead>
              <tbody>
                {filteredPOs.length ? filteredPOs.map((po) => (
                  <tr key={po.id}>
                    <td><strong>{po.poNumber}</strong><small>{new Date(po.orderDate).toLocaleDateString()}</small></td>
                    <td>{po.supplier?.name || "Unknown"}</td>
                    <td>{(po.items || []).length} line(s)</td>
                    <td>{money(po.totalAmount)}</td>
                    <td><span className="inventory-pill">{po.status}</span>{po.apInvoiceId ? <small className="block text-emerald-700">AP Linked</small> : null}</td>
                    <td>
                      <div className="inventory-row-actions">
                        {["PENDING", "SUBMITTED", "DRAFT"].includes(po.status) ? <button type="button" onClick={() => void exec(() => api.patch(`/procurement/purchase-order/${po.id}/status`, { status: "APPROVED" }), "PO approved cleanly.")}>Approve</button> : null}
                        {po.status === "APPROVED" ? <button type="button" onClick={() => void exec(() => api.patch(`/procurement/purchase-order/${po.id}/status`, { status: "ISSUED" }), "PO issued to supplier.")}>Issue PO</button> : null}
                        {["APPROVED", "ISSUED", "ACKNOWLEDGED", "PARTIALLY_RECEIVED"].includes(po.status) ? <button type="button" onClick={() => openGrnForPo(po)}>Receive GRN</button> : null}
                      </div>
                    </td>
                  </tr>
                )) : <tr><td colSpan={6} className="inventory-empty">No purchase orders recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "requisitions" ? (
        <section className="inventory-panel">
          <div className="inventory-panel-title"><h2>Internal Purchase Requisitions</h2></div>
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead><tr><th>Req #</th><th>Department</th><th>Lines</th><th>Urgency</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {requisitions.length ? requisitions.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.requisitionNumber}</strong></td>
                    <td>{r.departmentId}</td>
                    <td>{(r.items || []).map((l: any) => `${l.itemName} (${l.quantityRequested})`).join(", ") || "-"}</td>
                    <td>{r.urgency}</td>
                    <td><span className="inventory-pill">{r.status}</span></td>
                    <td>
                      <div className="inventory-row-actions">
                        {r.status === "SUBMITTED" ? <button type="button" onClick={() => void exec(() => api.patch(`/procurement/requisitions/${r.id}/status`, { status: "APPROVED" }), "Requisition approved.")}>Approve</button> : null}
                        {r.status === "APPROVED" ? <button type="button" onClick={() => { setPoForm((f) => ({ ...f, requisitionId: r.id, stockItemId: r.items?.[0]?.itemId || "", quantityOrdered: String(r.items?.[0]?.quantityRequested || 10) })); setPoModal(true); }}>Convert to PO</button> : null}
                      </div>
                    </td>
                  </tr>
                )) : <tr><td colSpan={6} className="inventory-empty">No purchase requisitions recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "receiving" ? (
        <section className="inventory-panel">
          <div className="inventory-panel-title"><h2>Goods Received Notes (GRN) &amp; Inspection History</h2></div>
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead><tr><th>GRN Number</th><th>Delivery Note</th><th>Received Date</th><th>Outcome</th><th>Items</th><th>AP Match</th></tr></thead>
              <tbody>
                {grns.length ? grns.map((g) => (
                  <tr key={g.id}>
                    <td><strong>{g.grnNumber}</strong></td>
                    <td>{g.deliveryNoteNumber || "-"}</td>
                    <td>{new Date(g.receivedDate).toLocaleDateString()}</td>
                    <td><span className="inventory-pill">{g.inspectionOutcome}</span></td>
                    <td>{(g.items || []).length} line(s)</td>
                    <td>
                      {g.apInvoiceId ? (
                        <div className="inventory-row-actions">
                          <span>AP Linked</span>
                          <button type="button" onClick={() => { const total = (g.items || []).reduce((s: number, i: any) => s + Number(i.totalCost || 0), 0); setSettleForm({ amount: String(total || ""), method: "BANK_TRANSFER", transactionRef: "" }); setSettleModal(g); }}>Settle AP</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => { const total = (g.items || []).reduce((s: number, i: any) => s + Number(i.totalCost || 0), 0); setMatchForm({ supplierInvoiceNumber: "", supplierInvoiceAmount: String(total || ""), overrideVariance: false, notes: "" }); setMatchModal(g); }}>Match Invoice</button>
                      )}
                    </td>
                  </tr>
                )) : <tr><td colSpan={6} className="inventory-empty">No goods receipts recorded yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "suppliers" ? (
        <section className="inventory-panel">
          <div className="inventory-panel-title"><h2>Supplier Directory, Qualification &amp; Delivery Performance</h2></div>
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead><tr><th>Supplier</th><th>POs</th><th>Deliveries</th><th>Total Spend</th><th>Acceptance Rate</th><th>Qualification</th><th>Actions</th></tr></thead>
              <tbody>
                {supplierPerf.length ? supplierPerf.map((s) => (
                  <tr key={s.supplierId}>
                    <td><strong>{s.supplierName}</strong></td>
                    <td>{s.totalPurchaseOrders}</td>
                    <td>{s.totalDeliveries}</td>
                    <td>{money(s.totalSpend)}</td>
                    <td>{s.qualityAcceptanceRate !== null ? `${s.qualityAcceptanceRate}%` : "-"}</td>
                    <td><span className="inventory-pill">{s.qualificationStatus}</span></td>
                    <td>
                      <div className="inventory-row-actions">
                        {s.qualificationStatus !== "VERIFIED" ? <button type="button" onClick={() => void exec(() => api.patch(`/procurement/suppliers/${s.supplierId}/qualification`, { qualificationStatus: "VERIFIED" }), "Supplier verified.")}>Verify</button> : null}
                        {s.qualificationStatus !== "SUSPENDED" ? <button type="button" onClick={() => void exec(() => api.patch(`/procurement/suppliers/${s.supplierId}/qualification`, { qualificationStatus: "SUSPENDED" }), "Supplier suspended.")}>Suspend</button> : null}
                      </div>
                    </td>
                  </tr>
                )) : <tr><td colSpan={7} className="inventory-empty">No suppliers registered yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {poModal ? (
        <PoModal title="Create Purchase Order" onClose={() => setPoModal(false)}>
          <form className="module-form-grid" onSubmit={(e: FormEvent) => { e.preventDefault(); void exec(() => api.post("/procurement/purchase-order", { supplierId: poForm.supplierId, requisitionId: poForm.requisitionId || undefined, notes: poForm.notes, items: poForm.stockItemId ? [{ stockItemId: poForm.stockItemId, description: items.find((i) => i.id === poForm.stockItemId)?.name, quantityOrdered: Number(poForm.quantityOrdered || 1), unitPrice: Number(poForm.unitPrice || 0), taxRate: Number(poForm.taxRate || 0) }] : [] }), "Purchase Order created cleanly.", () => setPoModal(false)); }}>
            <label className="module-form-field"><span>Supplier</span><select required className="module-form-input" value={poForm.supplierId} onChange={(e) => setPoForm((f) => ({ ...f, supplierId: e.target.value }))}><option value="">Select Supplier...</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.qualificationStatus || "PENDING"})</option>)}</select></label>
            <label className="module-form-field"><span>Product Line</span><select className="module-form-input" value={poForm.stockItemId} onChange={(e) => setPoForm((f) => ({ ...f, stockItemId: e.target.value }))}><option value="">Select Product...</option>{items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
            <label className="module-form-field"><span>Quantity Ordered</span><input type="number" className="module-form-input" value={poForm.quantityOrdered} onChange={(e) => setPoForm((f) => ({ ...f, quantityOrdered: e.target.value }))} required /></label>
            <label className="module-form-field"><span>Unit Price (KES)</span><input type="number" className="module-form-input" value={poForm.unitPrice} onChange={(e) => setPoForm((f) => ({ ...f, unitPrice: e.target.value }))} /></label>
            <label className="module-form-field"><span>Tax %</span><input type="number" className="module-form-input" value={poForm.taxRate} onChange={(e) => setPoForm((f) => ({ ...f, taxRate: e.target.value }))} /></label>
            <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}><button type="button" className="form-btn form-btn-cancel" onClick={() => setPoModal(false)}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>{saving ? "Creating..." : "Create Purchase Order"}</button></div>
          </form>
        </PoModal>
      ) : null}

      {prModal ? (
        <PoModal title="Submit Purchase Requisition" onClose={() => setPrModal(false)}>
          <form className="module-form-grid" onSubmit={(e: FormEvent) => { e.preventDefault(); void exec(() => api.post("/procurement/requisitions", { departmentId: prForm.departmentId, urgency: prForm.urgency, justification: prForm.justification, submitNow: true, items: [{ itemId: prForm.itemId || undefined, itemName: prForm.itemName || items.find((i) => i.id === prForm.itemId)?.name || "Supply Item", quantityRequested: Number(prForm.quantityRequested || 1) }] }), "Purchase requisition submitted.", () => setPrModal(false)); }}>
            <label className="module-form-field"><span>Department</span><input className="module-form-input" value={prForm.departmentId} onChange={(e) => setPrForm((f) => ({ ...f, departmentId: e.target.value }))} required /></label>
            <label className="module-form-field"><span>Product</span><select className="module-form-input" value={prForm.itemId} onChange={(e) => setPrForm((f) => ({ ...f, itemId: e.target.value, itemName: items.find((i) => i.id === e.target.value)?.name || f.itemName }))}><option value="">Custom / Select...</option>{items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
            <label className="module-form-field"><span>Quantity Requested</span><input type="number" className="module-form-input" value={prForm.quantityRequested} onChange={(e) => setPrForm((f) => ({ ...f, quantityRequested: e.target.value }))} required /></label>
            <label className="module-form-field"><span>Urgency</span><select className="module-form-input" value={prForm.urgency} onChange={(e) => setPrForm((f) => ({ ...f, urgency: e.target.value }))}><option value="NORMAL">Normal</option><option value="URGENT">Urgent</option><option value="EMERGENCY">Emergency</option></select></label>
            <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}><button type="button" className="form-btn form-btn-cancel" onClick={() => setPrModal(false)}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>Submit Requisition</button></div>
          </form>
        </PoModal>
      ) : null}

      {grnModal ? (
        <PoModal title="Record Goods Receipt & Inspection (GRN)" onClose={() => setGrnModal(false)}>
          <form className="module-form-grid" onSubmit={(e: FormEvent) => { e.preventDefault(); void exec(() => api.post("/procurement/goods-receipts", { poId: grnForm.poId, deliveryNoteNumber: grnForm.deliveryNoteNumber, createApInvoice: grnForm.createApInvoice, notes: grnForm.notes, items: [{ stockItemId: grnForm.stockItemId, quantityReceived: Number(grnForm.quantityReceived || 0), quantityAccepted: Number(grnForm.quantityAccepted || 0), quantityRejected: Number(grnForm.quantityRejected || 0), batchNumber: grnForm.batchNumber, expiryDate: grnForm.expiryDate || undefined }] }), "Goods receipt recorded and stock ledger updated.", () => setGrnModal(false)); }}>
            <label className="module-form-field"><span>Approved PO</span><select required className="module-form-input" value={grnForm.poId} onChange={(e) => setGrnForm((f) => ({ ...f, poId: e.target.value }))}><option value="">Select PO...</option>{purchaseOrders.map((p) => <option key={p.id} value={p.id}>{p.poNumber} ({p.status})</option>)}</select></label>
            <label className="module-form-field"><span>Product</span><select required className="module-form-input" value={grnForm.stockItemId} onChange={(e) => setGrnForm((f) => ({ ...f, stockItemId: e.target.value }))}><option value="">Select Product...</option>{items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
            <label className="module-form-field"><span>Delivery Note #</span><input className="module-form-input" value={grnForm.deliveryNoteNumber} onChange={(e) => setGrnForm((f) => ({ ...f, deliveryNoteNumber: e.target.value }))} /></label>
            <label className="module-form-field"><span>Batch / Lot Number</span><input className="module-form-input" value={grnForm.batchNumber} onChange={(e) => setGrnForm((f) => ({ ...f, batchNumber: e.target.value }))} /></label>
            <label className="module-form-field"><span>Expiry Date</span><input type="date" className="module-form-input" value={grnForm.expiryDate} onChange={(e) => setGrnForm((f) => ({ ...f, expiryDate: e.target.value }))} /></label>
            <label className="module-form-field"><span>Received Qty</span><input type="number" className="module-form-input" value={grnForm.quantityReceived} onChange={(e) => setGrnForm((f) => ({ ...f, quantityReceived: e.target.value }))} required /></label>
            <label className="module-form-field"><span>Accepted Qty</span><input type="number" className="module-form-input" value={grnForm.quantityAccepted} onChange={(e) => setGrnForm((f) => ({ ...f, quantityAccepted: e.target.value }))} required /></label>
            <label className="module-form-field"><span>Rejected Qty</span><input type="number" className="module-form-input" value={grnForm.quantityRejected} onChange={(e) => setGrnForm((f) => ({ ...f, quantityRejected: e.target.value }))} /></label>
            <label className="module-form-field is-wide flex items-center gap-2"><input type="checkbox" checked={grnForm.createApInvoice} onChange={(e) => setGrnForm((f) => ({ ...f, createApInvoice: e.target.checked }))} /> <span>Match &amp; Post AP Invoice in Accounting for accepted quantity</span></label>
            <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}><button type="button" className="form-btn form-btn-cancel" onClick={() => setGrnModal(false)}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>Post Goods Receipt</button></div>
          </form>
        </PoModal>
      ) : null}

      {supModal ? (
        <PoModal title="Register Supplier" onClose={() => setSupModal(false)}>
          <form className="module-form-grid" onSubmit={(e: FormEvent) => { e.preventDefault(); void exec(() => api.post("/procurement/supplier", { ...supForm, paymentTermsDays: Number(supForm.paymentTermsDays || 30) }), "Supplier registered.", () => setSupModal(false)); }}>
            <label className="module-form-field"><span>Vendor Name</span><input required className="module-form-input" value={supForm.name} onChange={(e) => setSupForm((f) => ({ ...f, name: e.target.value }))} /></label>
            <label className="module-form-field"><span>Contact Person</span><input required className="module-form-input" value={supForm.contactPerson} onChange={(e) => setSupForm((f) => ({ ...f, contactPerson: e.target.value }))} /></label>
            <label className="module-form-field"><span>Phone</span><input required className="module-form-input" value={supForm.phone} onChange={(e) => setSupForm((f) => ({ ...f, phone: e.target.value }))} /></label>
            <label className="module-form-field"><span>Payment Terms (Days)</span><input type="number" className="module-form-input" value={supForm.paymentTermsDays} onChange={(e) => setSupForm((f) => ({ ...f, paymentTermsDays: e.target.value }))} /></label>
            <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}><button type="button" className="form-btn form-btn-cancel" onClick={() => setSupModal(false)}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>Save Supplier</button></div>
          </form>
        </PoModal>
      ) : null}

      {matchModal ? (
        <PoModal title={`3-Way Invoice Match (${matchModal.grnNumber})`} onClose={() => setMatchModal(null)}>
          <form className="module-form-grid" onSubmit={(e: FormEvent) => { e.preventDefault(); void exec(() => api.post(`/procurement/goods-receipts/${matchModal.id}/match-invoice`, { supplierInvoiceNumber: matchForm.supplierInvoiceNumber, supplierInvoiceAmount: Number(matchForm.supplierInvoiceAmount || 0), overrideVariance: matchForm.overrideVariance, notes: matchForm.notes }), "Supplier invoice 3-way matched and GL/AP entries posted.", () => setMatchModal(null)); }}>
            <label className="module-form-field"><span>Supplier Invoice #</span><input required className="module-form-input" value={matchForm.supplierInvoiceNumber} onChange={(e) => setMatchForm((f) => ({ ...f, supplierInvoiceNumber: e.target.value }))} /></label>
            <label className="module-form-field"><span>Invoice Amount (KES)</span><input required type="number" className="module-form-input" value={matchForm.supplierInvoiceAmount} onChange={(e) => setMatchForm((f) => ({ ...f, supplierInvoiceAmount: e.target.value }))} /></label>
            <label className="module-form-field is-wide flex items-center gap-2"><input type="checkbox" checked={matchForm.overrideVariance} onChange={(e) => setMatchForm((f) => ({ ...f, overrideVariance: e.target.checked }))} /> <span>Authorize variance override if invoice exceeds accepted GRN value</span></label>
            <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}><button type="button" className="form-btn form-btn-cancel" onClick={() => setMatchModal(null)}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>Match &amp; Post AP/GL</button></div>
          </form>
        </PoModal>
      ) : null}

      {settleModal ? (
        <PoModal title={`Settle AP Invoice (${settleModal.apInvoiceId})`} onClose={() => setSettleModal(null)}>
          <form className="module-form-grid" onSubmit={(e: FormEvent) => { e.preventDefault(); void exec(() => api.post(`/procurement/ap-invoices/${settleModal.apInvoiceId}/settle`, { amount: Number(settleForm.amount || 0), method: settleForm.method, transactionRef: settleForm.transactionRef }), "AP payment and clearing GL journal posted.", () => setSettleModal(null)); }}>
            <label className="module-form-field"><span>Payment Amount (KES)</span><input required type="number" className="module-form-input" value={settleForm.amount} onChange={(e) => setSettleForm((f) => ({ ...f, amount: e.target.value }))} /></label>
            <label className="module-form-field"><span>Payment Method</span><select className="module-form-input" value={settleForm.method} onChange={(e) => setSettleForm((f) => ({ ...f, method: e.target.value }))}><option value="BANK_TRANSFER">Bank Transfer</option><option value="EFT">EFT / RTGS</option><option value="CHEQUE">Cheque</option><option value="MOBILE_MONEY">M-Pesa / Mobile Money</option></select></label>
            <label className="module-form-field is-wide"><span>Transaction Reference</span><input className="module-form-input" value={settleForm.transactionRef} onChange={(e) => setSettleForm((f) => ({ ...f, transactionRef: e.target.value }))} /></label>
            <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}><button type="button" className="form-btn form-btn-cancel" onClick={() => setSettleModal(null)}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>Settle AP Invoice</button></div>
          </form>
        </PoModal>
      ) : null}
    </main>
  );
}

function PoModal({ title, onClose, children }: { title: string; onClose: () => void; children: any }) {
  return (
    <div className="module-form-overlay" onClick={onClose}>
      <section className="module-form-panel modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="module-form-header" style={{ background: "linear-gradient(180deg, #000 0%, #111 32%, #222 68%, #333 100%)" }}>
          <div className="module-form-heading">
            <div className="module-form-icon"><ShoppingCart size={20} /></div>
            <div><div className="module-form-kicker">Procurement</div><h2 className="module-form-title">{title}</h2></div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="module-form-body">{children}</div>
      </section>
    </div>
  );
}
