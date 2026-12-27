import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { useRouter } from "../lib/navigation";
import {
  AlertTriangle,
  Boxes,
  ClipboardCheck,
  Download,
  PackagePlus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShoppingCart,
  Store,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { decMul, decSum, formatMoneyExact } from "../lib/decimalMoney";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";

const money = (value: unknown) => formatMoneyExact(value, { prefix: "KES ", precision: 2 });
const today = new Date().toISOString().slice(0, 10);

const emptyItem = {
  itemName: "",
  itemCode: "",
  barcode: "",
  category: "CONSUMABLES",
  unitOfMeasure: "UNIT",
  purchaseUnit: "BOX",
  conversionFactor: "1",
  storeLocation: "Main Medical Store",
  currentStock: "0",
  minimumStockLevel: "10",
  standardOrderQuantity: "20",
  unitCost: "0",
  batchTracked: true,
  expiryTracked: true,
};
const emptyStore = { storeName: "", storeType: "CENTRAL_STORE", managerName: "", departmentId: "" };
const emptyTransfer = { itemId: "", itemName: "", fromStore: "Main Medical Store", toStore: "", quantity: "", urgency: "NORMAL", notes: "" };
const emptyAdjust = { itemId: "", quantityDelta: "", movementType: "ADJUSTMENT", reason: "" };
const emptyRecall = { itemId: "", batchNumber: "", severity: "HIGH", reason: "" };
const emptyInternalReq = { departmentName: "", itemId: "", quantityRequested: "5", urgency: "NORMAL", notes: "" };
const emptyReservation = { itemId: "", quantity: "1", referenceType: "INTERNAL_REQUISITION", departmentId: "" };
const emptyCount = { location: "Main Medical Store", itemId: "", physicalQuantity: "", varianceReason: "" };
const emptyClinicalUse = { department: "NURSING", itemId: "", quantityUsed: "1", referenceId: "", notes: "" };

const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  for (const candidate of [data?.items, data?.rows, data?.results, data?.recentMovements, data?.data]) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
};

const unwrapObject = (value: any): any => {
  const data = value?.data ?? value;
  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
};

export default function InventoryView() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"catalogue" | "stores" | "requisitions" | "ledger">("catalogue");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"catalogue" | "stores" | "requisitions" | "ledger">({
    moduleId: 15,
    validTabs: ["catalogue", "stores", "requisitions", "ledger"],
    onTab: (next) => {
      setModal("");
      setActiveTab(next);
    },
    onOverview: () => {
      setModal("");
      setActiveTab("catalogue");
    },
    onAction: (action) => {
      const valid = [
        "item",
        "store",
        "transfer",
        "adjust",
        "recall",
        "ireq",
        "reserve",
        "count",
        "clinical",
      ] as const;
      const matched = valid.find((k) => k === action);
      if (matched) setModal(matched);
    },
  });
  const [dashboard, setDashboard] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [internalReqs, setInternalReqs] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [countSessions, setCountSessions] = useState<any[]>([]);
  const [recalls, setRecalls] = useState<any[]>([]);
  const [reorders, setReorders] = useState<any[]>([]);
  const [expiry, setExpiry] = useState<any>({});

  const [search, setSearch] = useState("");
  const [barcodeLookup, setBarcodeLookup] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [storeFilter, setStoreFilter] = useState("ALL");
  const [selected, setSelected] = useState<any>(null);
  const [lookupDetail, setLookupDetail] = useState<any>(null);

  const [modal, setModal] = useState<"item" | "store" | "transfer" | "adjust" | "recall" | "ireq" | "reserve" | "count" | "clinical" | "">("");
  const [itemForm, setItemForm] = useState(emptyItem);
  const [storeForm, setStoreForm] = useState(emptyStore);
  const [transferForm, setTransferForm] = useState(emptyTransfer);
  const [adjustForm, setAdjustForm] = useState(emptyAdjust);
  const [recallForm, setRecallForm] = useState(emptyRecall);
  const [ireqForm, setIreqForm] = useState(emptyInternalReq);
  const [resForm, setResForm] = useState(emptyReservation);
  const [countForm, setCountForm] = useState(emptyCount);
  const [clinicalForm, setClinicalForm] = useState(emptyClinicalUse);
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "error"; text: string } | null>(null);
  const [sourceErrors, setSourceErrors] = useState<string[]>([]);

  const showNotice = (text: string, tone: "success" | "warning" | "error" = "success") => {
    setNotice({ text, tone });
    if (typeof window !== "undefined") window.setTimeout(() => setNotice(null), tone === "success" ? 3000 : 4500);
  };

  const loadData = async () => {
    setLoading(true);
    const sources: Array<[string, Promise<any>]> = [
      ["dashboard", api.get("/procurement/supply-chain/dashboard")],
      ["items", api.get("/procurement/items")],
      ["stores", api.get("/procurement/stores")],
      ["batches", api.get("/procurement/batches")],
      ["transfers", api.get("/procurement/transfers")],
      ["internal reqs", api.get("/procurement/internal-requisitions")],
      ["reservations", api.get("/procurement/reservations")],
      ["movements", api.get("/procurement/movements")],
      ["count sessions", api.get("/procurement/stock-count-sessions")],
      ["recalls", api.get("/procurement/recalls")],
      ["reorders", api.get("/procurement/reorder-requests")],
      ["expiry dashboard", api.get("/procurement/expiry-dashboard")],
    ];
    const results = await Promise.allSettled(sources.map(([, req]) => req));
    const failed: string[] = [];
    const val = (idx: number) => {
      const r = results[idx];
      if (r.status === "fulfilled") return r.value;
      failed.push(sources[idx][0]);
      return null;
    };

    const dashRes = val(0);
    const itemsRes = val(1);
    const storesRes = val(2);
    const batchesRes = val(3);
    const trRes = val(4);
    const ireqRes = val(5);
    const resRes = val(6);
    const movRes = val(7);
    const cntRes = val(8);
    const rclRes = val(9);
    const reoRes = val(10);
    const expRes = val(11);

    if (dashRes) setDashboard(unwrapObject(dashRes.data));
    if (itemsRes) setItems(unwrapRows(itemsRes.data));
    if (storesRes) setStores(unwrapRows(storesRes.data));
    if (batchesRes) setBatches(unwrapRows(batchesRes.data));
    if (trRes) setTransfers(unwrapRows(trRes.data));
    if (ireqRes) setInternalReqs(unwrapRows(ireqRes.data));
    if (resRes) setReservations(unwrapRows(resRes.data));
    if (movRes) setMovements(unwrapRows(movRes.data));
    if (cntRes) setCountSessions(unwrapRows(cntRes.data));
    if (rclRes) setRecalls(unwrapRows(rclRes.data));
    if (reoRes) setReorders(unwrapRows(reoRes.data));
    if (expRes) setExpiry(unwrapObject(expRes.data));
    setSourceErrors(failed);
    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  useLiveRefresh(() => loadData(), { intervalMs: 60000 });

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const hay = [item.itemName, item.name, item.itemCode, item.barcode, item.category, item.storeLocation, item.location]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const store = String(item.storeLocation || item.location || "Main Medical Store");
      const cat = String(item.category || "").toUpperCase();
      return (
        (!q || hay.includes(q)) &&
        (categoryFilter === "ALL" || cat === categoryFilter) &&
        (storeFilter === "ALL" || store === storeFilter)
      );
    });
  }, [items, search, categoryFilter, storeFilter]);

  const sum = dashboard?.summary || {};
  const totalValue = sum.totalStockValue ?? decSum(items.map((i) => decMul((i.currentStock ?? i.quantity) || 0, i.unitCost || 0, 4)));
  const storeNames = Array.from(new Set([...stores.map((s) => s.storeName || s.name), ...items.map((i) => i.storeLocation || i.location || "Main Medical Store")].filter(Boolean)));
  const categories = Array.from(new Set(["CONSUMABLES", "PHARMACEUTICALS", "LAB_REAGENTS", "SURGICAL_SUPPLIES", "PPE", "BLOOD_BANK_SUPPLIES", "SANITATION", "OFFICE_SUPPLIES", ...items.map((i) => i.category).filter(Boolean)]));

  const stats = [
    { label: "Active Products", value: sum.activeProducts ?? items.length, color: "#16a34a", icon: <Boxes size={20} /> },
    { label: "Stock Locations", value: sum.activeLocations ?? stores.length, color: "#2563eb", icon: <Store size={20} /> },
    { label: "Low / Out of Stock", value: `${sum.lowStockCount ?? 0} / ${sum.outOfStockCount ?? 0}`, color: "#dc2626", icon: <AlertTriangle size={20} /> },
    { label: "Expiring / Recalled", value: `${sum.expiringSoonCount ?? (expiry?.within30?.length || 0)} / ${sum.activeRecalls ?? recalls.length}`, color: "#d97706", icon: <ShieldAlert size={20} /> },
    { label: "Open Reqs & POs", value: `${sum.pendingInternalRequisitions ?? 0} / ${sum.pendingPurchaseOrders ?? 0}`, color: "#7c3aed", icon: <ClipboardCheck size={20} /> },
    { label: "Stock Value", value: money(totalValue), color: "#0f766e", icon: <ShoppingCart size={20} /> },
  ];

  const handleAction = async (fn: () => Promise<any>, successMsg: string, closeModal = true) => {
    setSaving(true);
    try {
      await fn();
      if (closeModal) setModal("");
      showNotice(successMsg);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Operation blocked."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleBarcodeLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!barcodeLookup.trim()) return;
    try {
      const res = await api.get("/procurement/products/lookup", { params: { code: barcodeLookup.trim() } });
      setLookupDetail(res.data);
      setSelected(res.data?.item || res.data);
      showNotice(`Loaded product ${res.data?.item?.name || barcodeLookup}.`);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Product code/barcode not found."), "error");
    }
  };

  const exportInventoryCsv = () => {
    const header = ["Code", "Name", "Category", "Store", "Physical", "Reserved", "Available", "Unit", "UnitCost", "TotalValue"];
    const rows = filteredItems.map((i) => {
      const phys = Number((i.currentStock ?? i.quantity) || 0);
      const res = Number(i.reservedQuantity || 0);
      const avail = Number(i.availableQuantity ?? Math.max(0, phys - res));
      return [
        i.itemCode || i.id,
        `"${String(i.itemName || i.name || "").replace(/"/g, '""')}"`,
        i.category,
        i.storeLocation || i.location || "Main Medical Store",
        phys,
        res,
        avail,
        i.unitOfMeasure || i.unitType || "UNIT",
        Number(i.unitCost || 0),
        decMul(phys, i.unitCost || 0, 2),
      ].join(",");
    });
    if (typeof document === "undefined") return;
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `hospital-inventory-balances-${today}.csv`;
    link.click();
  };

  return (
    <main className="inventory-page">
      <header className="inventory-header">
        <div>
          <h1>Hospital Inventory &amp; Supply Chain</h1>
          <p>Unified product catalogue, multi-store ledger, FEFO batches, reservations, department requisitions, physical counts &amp; recalls.</p>
        </div>
        <div className="inventory-actions">
          <button className="inventory-btn ghost" onClick={() => void loadData()} disabled={loading} type="button"><RefreshCw size={17} /> Refresh</button>
          <button className="inventory-btn ghost" onClick={() => router.push("/inventory/purchase-orders")} type="button"><ShoppingCart size={17} /> Purchase Orders &amp; GRN</button>
          <button className="inventory-btn teal" onClick={exportInventoryCsv} type="button"><Download size={17} /> Export CSV</button>
          <button className="inventory-btn green" onClick={() => setModal("item")} type="button"><PackagePlus size={17} /> Add Product</button>
          <button className="inventory-btn blue" onClick={() => setModal("ireq")} type="button"><Send size={17} /> Dept Requisition</button>
          <button className="inventory-btn purple" onClick={() => void handleAction(() => api.post("/procurement/reorder/run"), "Reorder review completed.", false)} disabled={saving} type="button">Run Reorder</button>
        </div>
      </header>

      <section className="inventory-stats">{stats.map((stat) => <article className="inventory-stat" style={{ borderLeftColor: stat.color }} key={stat.label}><div><span>{stat.label}</span><strong>{stat.value}</strong></div><i style={{ color: stat.color }}>{stat.icon}</i></article>)}</section>

      <ChartRow>
        <DonutChartCard
          title="Stock Health Overview"
          subtitle="Healthy vs low stock, out-of-stock & recalled items"
          centerLabel="SKUs"
          data={[
            {
              label: "Healthy Stock",
              value: items.filter((i) => Number(i.availableQuantity ?? i.quantity ?? 0) > Number(i.minimumStockLevel ?? i.reorderLevel ?? 0) && Number(i.availableQuantity ?? i.quantity ?? 0) > 0).length,
              color: "#16a34a",
            },
            {
              label: "Low Stock",
              value: items.filter((i) => {
                const q = Number(i.availableQuantity ?? i.quantity ?? 0);
                const min = Number(i.minimumStockLevel ?? i.reorderLevel ?? 0);
                return q > 0 && q <= min;
              }).length,
              color: "#f59e0b",
            },
            {
              label: "Out of Stock",
              value: items.filter((i) => Number(i.availableQuantity ?? i.quantity ?? 0) <= 0).length,
              color: "#dc2626",
            },
            {
              label: "Active Recalls",
              value: recalls.filter((r) => String(r.status || "ACTIVE").toUpperCase() !== "CLOSED").length,
              color: "#7c3aed",
            },
          ]}
        />
        <BarChartCard
          title="Stock Units by Category"
          subtitle="On-hand quantity distribution across catalogue categories"
          data={Object.entries(
            items.reduce<Record<string, number>>((acc, i) => {
              const cat = String(i.category || "GENERAL").replace(/_/g, " ");
              acc[cat] = (acc[cat] || 0) + Math.max(0, Number(i.availableQuantity ?? i.quantity ?? 0));
              return acc;
            }, {}),
          )
            .sort((a, b) => b[1] - a[1])
            .map(([label, value], idx) => ({
              label,
              value,
              color: ["#2563eb", "#059669", "#7c3aed", "#0d9488", "#f59e0b", "#ea580c"][idx % 6],
            }))}
        />
      </ChartRow>

      {!inWorkspace ? (
        <div className="flex flex-wrap gap-2 my-3">
          <button type="button" className={`inventory-btn ${activeTab === "catalogue" ? "blue" : "ghost"}`} onClick={() => setActiveTab("catalogue")}>Catalogue &amp; Batches</button>
          <button type="button" className={`inventory-btn ${activeTab === "stores" ? "blue" : "ghost"}`} onClick={() => setActiveTab("stores")}>Stores &amp; Transfers</button>
          <button type="button" className={`inventory-btn ${activeTab === "requisitions" ? "blue" : "ghost"}`} onClick={() => setActiveTab("requisitions")}>Department Requisitions &amp; Reservations</button>
          <button type="button" className={`inventory-btn ${activeTab === "ledger" ? "blue" : "ghost"}`} onClick={() => setActiveTab("ledger")}>Stock Ledger &amp; Physical Counts</button>
        </div>
      ) : null}

      {notice ? <div className={`inventory-toast ${notice.tone}`}><strong>{notice.tone === "error" ? "Error" : "Notice"}</strong><span>{notice.text}</span><button type="button" onClick={() => setNotice(null)}>x</button></div> : null}
      {sourceErrors.length ? <div className="inventory-source-warning" role="status"><AlertTriangle size={16} /> Partial data load ({sourceErrors.join(", ")}). Refresh or verify role permissions.</div> : null}

      {activeTab === "catalogue" ? (
        <>
          <section className="inventory-filter-panel">
            <label className="inventory-search"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product name, code, barcode, category..." /></label>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="ALL">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)}>
              <option value="ALL">All stores</option>
              {storeNames.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <form onSubmit={handleBarcodeLookup} className="flex gap-1">
              <input className="border rounded px-2 py-1 text-xs" value={barcodeLookup} onChange={(e) => setBarcodeLookup(e.target.value)} placeholder="Barcode / SKU lookup..." />
              <button type="submit">Lookup</button>
            </form>
            <button type="button" onClick={() => setModal("adjust")}>Adjust / Write-Off</button>
            <button type="button" onClick={() => setModal("recall")}>Issue Recall</button>
          </section>

          <section className="inventory-grid">
            <div className="inventory-main">
              <InventoryPanel title="Central Product Catalogue & Real-Time Stock Availability">
                <InventoryTable>
                  <thead><tr><th>Product / Code</th><th>Category &amp; Store</th><th>Physical</th><th>Reserved</th><th>Available</th><th>Unit Cost</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredItems.length ? filteredItems.map((item) => {
                      const phys = Number((item.currentStock ?? item.quantity) || 0);
                      const res = Number(item.reservedQuantity || 0);
                      const avail = Number(item.availableQuantity ?? Math.max(0, phys - res));
                      const reorder = Number((item.reorderLevel ?? item.minimumStockLevel) || 0);
                      return (
                        <tr key={item.id} onClick={() => setSelected(item)}>
                          <td><strong>{item.itemName || item.name}</strong><small>{item.itemCode || item.barcode || "-"} · {item.unitOfMeasure || item.unitType || "UNIT"}</small></td>
                          <td>{item.category}<small>{item.storeLocation || item.location || "Main Medical Store"}</small></td>
                          <td>{phys}</td>
                          <td>{res}</td>
                          <td className={avail <= reorder ? "danger" : "ok"}>{avail} <small>(min {reorder})</small></td>
                          <td>{money(item.unitCost)}</td>
                          <td>
                            <div className="inventory-row-actions">
                              <button type="button" onClick={(e) => { e.stopPropagation(); setResForm((f) => ({ ...f, itemId: item.id })); setModal("reserve"); }}>Reserve</button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); setAdjustForm((f) => ({ ...f, itemId: item.id })); setModal("adjust"); }}>Adjust</button>
                            </div>
                          </td>
                        </tr>
                      );
                    }) : <tr><td colSpan={7} className="inventory-empty">No inventory products found.</td></tr>}
                  </tbody>
                </InventoryTable>
              </InventoryPanel>

              <InventoryPanel title="Batch, Lot, Expiry & Quarantine Control">
                <InventoryTable>
                  <thead><tr><th>Product</th><th>Batch / Lot</th><th>Expiry</th><th>Available</th><th>Quarantined</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {batches.length ? batches.slice(0, 15).map((b) => (
                      <tr key={b.id}>
                        <td><strong>{b.itemName || b.itemId}</strong></td>
                        <td>{b.batchNumber}</td>
                        <td>{b.expiryDate ? new Date(b.expiryDate).toLocaleDateString() : "No expiry"}</td>
                        <td>{b.quantityAvailable}</td>
                        <td>{b.quantityQuarantined || 0}</td>
                        <td><span className="inventory-pill">{b.status}</span></td>
                        <td>
                          {b.status === "ACTIVE" ? (
                            <button type="button" onClick={() => void handleAction(() => api.post(`/procurement/batches/${b.id}/quarantine`, { reason: "Quality hold initiated by storekeeper" }), `Batch ${b.batchNumber} quarantined.`, false)}>Quarantine</button>
                          ) : "-"}
                        </td>
                      </tr>
                    )) : <tr><td colSpan={7} className="inventory-empty">No tracked batches recorded yet.</td></tr>}
                  </tbody>
                </InventoryTable>
              </InventoryPanel>
            </div>

            <aside className="inventory-side">
              <section className="inventory-selected">
                <span>Selected Product / Lookup</span>
                <h2>{selected?.itemName || selected?.name || "Select a product"}</h2>
                <dl>
                  <div><dt>Physical Stock</dt><dd>{selected?.currentStock ?? selected?.quantity ?? "-"}</dd></div>
                  <div><dt>Reserved</dt><dd>{selected?.reservedQuantity ?? 0}</dd></div>
                  <div><dt>Available</dt><dd>{selected?.availableQuantity ?? selected?.quantity ?? "-"}</dd></div>
                  <div><dt>Conversion</dt><dd>{selected?.purchaseUnit ? `1 ${selected.purchaseUnit} = ${selected.conversionFactor || 1} ${selected.unitOfMeasure || "UNIT"}` : "1:1"}</dd></div>
                </dl>
                {lookupDetail?.movements?.length ? <p className="inventory-note mt-2">Latest ledger events: {lookupDetail.movements.length}</p> : null}
              </section>
              <InventoryPanel title="Active Product Recalls">
                {recalls.length ? recalls.slice(0, 6).map((r) => (
                  <div key={r.id} className="border-b py-1.5 text-xs"><strong>{r.recallReference}</strong> · {r.batchNumber || r.itemName}<small className="block text-red-700">{r.reason} ({r.affectedBatches} batch lock)</small></div>
                )) : <p className="inventory-note">No active recalls.</p>}
              </InventoryPanel>
              <InventoryPanel title="Automated Reorder Queue">
                {reorders.length ? reorders.slice(0, 6).map((r) => (
                  <div key={r.reorderRequestId} className="border-b py-1.5 text-xs flex justify-between">
                    <span><strong>{r.itemName}</strong><small className="block">Stock {r.currentStock} · Order {r.orderQuantity}</small></span>
                    <b>{r.status}</b>
                  </div>
                )) : <p className="inventory-note">Click Run Reorder to evaluate thresholds.</p>}
              </InventoryPanel>
            </aside>
          </section>
        </>
      ) : null}

      {activeTab === "stores" ? (
        <section className="inventory-grid">
          <div className="inventory-main">
            <InventoryPanel title="Stores, Warehouses & Department Locations">
              <div className="mb-2"><button type="button" className="inventory-btn green" onClick={() => setModal("store")}>Configure Store Location</button></div>
              <InventoryTable>
                <thead><tr><th>Store Name</th><th>Type</th><th>Responsible / Manager</th><th>Items Tracked</th><th>Valuation</th><th>Status</th></tr></thead>
                <tbody>
                  {stores.length ? stores.map((s) => (
                    <tr key={s.id || s.storeId}>
                      <td><strong>{s.name || s.storeName}</strong></td>
                      <td>{s.locationType || s.storeType}</td>
                      <td>{s.managerName || "-"}</td>
                      <td>{s.itemCount ?? "-"}</td>
                      <td>{money(s.stockValuation)}</td>
                      <td><span className="inventory-pill">{s.isActive === false ? "INACTIVE" : "ACTIVE"}</span></td>
                    </tr>
                  )) : <tr><td colSpan={6} className="inventory-empty">No locations configured.</td></tr>}
                </tbody>
              </InventoryTable>
            </InventoryPanel>

            <InventoryPanel title="Inter-Store Transfers (Request → Approve → Dispatch → Receive)">
              <div className="mb-2"><button type="button" className="inventory-btn blue" onClick={() => setModal("transfer")}>New Store Transfer</button></div>
              <InventoryTable>
                <thead><tr><th>Product</th><th>From → To</th><th>Qty</th><th>Status</th><th>Workflow</th></tr></thead>
                <tbody>
                  {transfers.length ? transfers.map((t) => {
                    const tid = t.id || t.transferId;
                    return (
                      <tr key={tid}>
                        <td><strong>{t.itemName}</strong><small>{t.transferNumber || "-"}</small></td>
                        <td>{t.fromStoreName || t.fromStore} → {t.toStoreName || t.toStore}</td>
                        <td>{t.quantity}</td>
                        <td><span className="inventory-pill">{t.status}</span></td>
                        <td>
                          <div className="inventory-row-actions">
                            {t.status === "REQUESTED" ? <button type="button" onClick={() => void handleAction(() => api.patch(`/procurement/transfers/${tid}/status`, { status: "DISPATCHED" }), "Stock dispatched to transit.", false)}>Dispatch</button> : null}
                            {["DISPATCHED", "IN_TRANSIT"].includes(t.status) ? <button type="button" onClick={() => void handleAction(() => api.patch(`/procurement/transfers/${tid}/status`, { status: "RECEIVED" }), "Transfer receipt confirmed cleanly.", false)}>Confirm Receipt</button> : null}
                          </div>
                        </td>
                      </tr>
                    );
                  }) : <tr><td colSpan={5} className="inventory-empty">No inter-store transfers recorded.</td></tr>}
                </tbody>
              </InventoryTable>
            </InventoryPanel>
          </div>
          <aside className="inventory-side">
            <InventoryPanel title="Expiry Risk Within 90 Days">
              {expiry?.all?.length ? expiry.all.slice(0, 10).map((row: any) => (
                <div key={row.batchReceiptId} className="border-b py-1.5 text-xs flex justify-between">
                  <span><strong>{row.itemName}</strong><small className="block">Batch {row.batchNumber || "-"} · {row.daysToExpiry}d</small></span>
                  <b>{money(row.potentialLoss)}</b>
                </div>
              )) : <p className="inventory-note">No expiring batches flagged.</p>}
            </InventoryPanel>
          </aside>
        </section>
      ) : null}

      {activeTab === "requisitions" ? (
        <section className="inventory-grid">
          <div className="inventory-main">
            <InventoryPanel title="Internal Department Stock Requisitions">
              <div className="mb-2"><button type="button" className="inventory-btn blue" onClick={() => setModal("ireq")}>New Department Requisition</button></div>
              <InventoryTable>
                <thead><tr><th>Req #</th><th>Department</th><th>Lines</th><th>Status</th><th>Workflow</th></tr></thead>
                <tbody>
                  {internalReqs.length ? internalReqs.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.requisitionNumber}</strong><small>{r.urgency}</small></td>
                      <td>{r.departmentName}</td>
                      <td>{(r.items || []).map((l: any) => `${l.itemName} (${l.quantityRequested})`).join(", ") || "-"}</td>
                      <td><span className="inventory-pill">{r.status}</span></td>
                      <td>
                        <div className="inventory-row-actions">
                          {r.status === "REQUESTED" ? <button type="button" onClick={() => void handleAction(() => api.patch(`/procurement/internal-requisitions/${r.id}/status`, { status: "APPROVED" }), "Requisition approved.", false)}>Approve</button> : null}
                          {r.status === "APPROVED" ? <button type="button" onClick={() => void handleAction(() => api.patch(`/procurement/internal-requisitions/${r.id}/status`, { status: "DISPATCHED" }), "Stock dispatched from store.", false)}>Dispatch</button> : null}
                          {r.status === "DISPATCHED" ? <button type="button" onClick={() => void handleAction(() => api.patch(`/procurement/internal-requisitions/${r.id}/status`, { status: "RECEIVED" }), "Department receipt confirmed.", false)}>Confirm Receipt</button> : null}
                          {r.status === "RECEIVED" ? <button type="button" onClick={() => void handleAction(() => api.patch(`/procurement/internal-requisitions/${r.id}/status`, { status: "RETURNED" }), "Unused stock returned to store.", false)}>Return</button> : null}
                        </div>
                      </td>
                    </tr>
                  )) : <tr><td colSpan={5} className="inventory-empty">No internal requisitions recorded.</td></tr>}
                </tbody>
              </InventoryTable>
            </InventoryPanel>
          </div>
          <aside className="inventory-side">
            <InventoryPanel title="Stock Reservations (Not Yet Consumed)">
              <div className="mb-2"><button type="button" className="inventory-btn ghost" onClick={() => setModal("reserve")}>Reserve Stock</button></div>
              {reservations.length ? reservations.slice(0, 10).map((r) => (
                <div key={r.id} className="border-b py-1.5 text-xs">
                  <div className="flex justify-between"><strong>{r.referenceType}</strong><span className="inventory-pill">{r.status}</span></div>
                  <div>Qty {r.quantity} · Consumed {r.quantityConsumed}</div>
                  {["ACTIVE", "PARTIAL"].includes(r.status) ? (
                    <div className="flex gap-1 mt-1">
                      <button type="button" className="border px-1.5 rounded" onClick={() => void handleAction(() => api.patch(`/procurement/reservations/${r.id}`, { action: "CONSUME" }), "Reserved stock consumed.", false)}>Consume</button>
                      <button type="button" className="border px-1.5 rounded" onClick={() => void handleAction(() => api.patch(`/procurement/reservations/${r.id}`, { action: "RELEASE" }), "Reservation released.", false)}>Release</button>
                    </div>
                  ) : null}
                </div>
              )) : <p className="inventory-note">No active stock reservations.</p>}
            </InventoryPanel>
          </aside>
        </section>
      ) : null}

      {activeTab === "ledger" ? (
        <section className="inventory-grid">
          <div className="inventory-main">
            <InventoryPanel title="Authoritative Stock Movement Ledger (Immutable Audit Trail)">
              <div className="flex flex-wrap gap-2 mb-2 items-center">
                <select className="border rounded px-2 py-1 text-xs" value={ledgerTypeFilter} onChange={(e) => setLedgerTypeFilter(e.target.value)}>
                  <option value="ALL">All Movement Types</option>
                  <option value="GOODS_RECEIVED">Goods Received</option>
                  <option value="NURSING_CONSUMABLE_USAGE">Nursing Bedside Consumption</option>
                  <option value="ED_CONSUMABLE_USAGE">ED Clinical Consumption</option>
                  <option value="LAB_REAGENT_CONSUMPTION">Lab Reagent Usage</option>
                  <option value="SURGICAL_CONSUMPTION">Theatre / Surgical Usage</option>
                  <option value="INTERNAL_DISPATCH">Dept Dispatch</option>
                  <option value="STOCK_COUNT_ADJUSTMENT">Stock Count Variance</option>
                </select>
                <button type="button" className="inventory-btn blue" onClick={() => setModal("clinical")}>Record Clinical Consumption</button>
              </div>
              <InventoryTable>
                <thead><tr><th>Timestamp</th><th>Product</th><th>Movement Type</th><th>Qty</th><th>Before → After</th><th>Reference</th></tr></thead>
                <tbody>
                  {movements.filter((m) => ledgerTypeFilter === "ALL" || m.movementType === ledgerTypeFilter).length ? movements.filter((m) => ledgerTypeFilter === "ALL" || m.movementType === ledgerTypeFilter).slice(0, 30).map((m) => (
                    <tr key={m.id}>
                      <td>{new Date(m.performedAt || m.createdAt).toLocaleString()}</td>
                      <td><strong>{m.itemName || m.stockItemId}</strong></td>
                      <td><span className="inventory-pill">{m.movementType}</span></td>
                      <td className={Number(m.quantity) < 0 ? "danger" : "ok"}>{m.quantity}</td>
                      <td>{m.quantityBefore} → {m.quantityAfter}</td>
                      <td>{m.referenceType || "-"} <small>{m.notes || ""}</small></td>
                    </tr>
                  )) : <tr><td colSpan={6} className="inventory-empty">No ledger movements yet.</td></tr>}
                </tbody>
              </InventoryTable>
            </InventoryPanel>
          </div>
          <aside className="inventory-side">
            <InventoryPanel title="Physical Stock Counts & Reconciliation">
              <div className="mb-2"><button type="button" className="inventory-btn blue" onClick={() => setModal("count")}>New Physical Count</button></div>
              {countSessions.length ? countSessions.map((c) => (
                <div key={c.id} className="border-b py-2 text-xs">
                  <div className="flex justify-between"><strong>{c.countNumber}</strong><span className="inventory-pill">{c.status}</span></div>
                  <div>{c.location} · Discrepancies: {c.discrepanciesFound || 0} ({money(c.discrepancyValue)})</div>
                  {c.status !== "POSTED" ? (
                    <button type="button" className="mt-1 px-2 py-0.5 border rounded bg-emerald-50 text-emerald-800" onClick={() => void handleAction(() => api.post(`/procurement/stock-count-sessions/${c.id}/reconcile`, {}), "Variance reconciled to stock ledger.", false)}>Reconcile &amp; Post Adjustment</button>
                  ) : null}
                </div>
              )) : <p className="inventory-note">No physical stock count sessions.</p>}
            </InventoryPanel>
          </aside>
        </section>
      ) : null}

      {modal === "item" ? <Modal stage="item" onStageChange={setModal} title="Register Inventory Product" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/products", { ...itemForm, currentStock: Number(itemForm.currentStock || 0), minimumStockLevel: Number(itemForm.minimumStockLevel || 0), reorderQuantity: Number(itemForm.standardOrderQuantity || 0), conversionFactor: Number(itemForm.conversionFactor || 1), unitCost: Number(itemForm.unitCost || 0) }), "Product registered in central catalogue.", true); }}><Text label="Product Name" value={itemForm.itemName} onChange={(v) => setItemForm((f) => ({ ...f, itemName: v }))} required /><Text label="Item Code / SKU" value={itemForm.itemCode} onChange={(v) => setItemForm((f) => ({ ...f, itemCode: v }))} /><Text label="Barcode" value={itemForm.barcode} onChange={(v) => setItemForm((f) => ({ ...f, barcode: v }))} /><Select label="Category" value={itemForm.category} onChange={(v) => setItemForm((f) => ({ ...f, category: v }))} options={categories} /><Text label="Stock Unit" value={itemForm.unitOfMeasure} onChange={(v) => setItemForm((f) => ({ ...f, unitOfMeasure: v }))} /><Text label="Purchase Unit" value={itemForm.purchaseUnit} onChange={(v) => setItemForm((f) => ({ ...f, purchaseUnit: v }))} /><Text label="Conversion Factor" type="number" value={itemForm.conversionFactor} onChange={(v) => setItemForm((f) => ({ ...f, conversionFactor: v }))} /><Text label="Store Location" value={itemForm.storeLocation} onChange={(v) => setItemForm((f) => ({ ...f, storeLocation: v }))} /><Text label="Opening Stock" type="number" value={itemForm.currentStock} onChange={(v) => setItemForm((f) => ({ ...f, currentStock: v }))} /><Text label="Reorder Level" type="number" value={itemForm.minimumStockLevel} onChange={(v) => setItemForm((f) => ({ ...f, minimumStockLevel: v }))} /><Text label="Unit Cost" type="number" value={itemForm.unitCost} onChange={(v) => setItemForm((f) => ({ ...f, unitCost: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Product" /></form></Modal> : null}
      {modal === "store" ? <Modal stage="store" onStageChange={setModal} title="Configure Store Location" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/locations", { name: storeForm.storeName, locationType: storeForm.storeType, managerName: storeForm.managerName, departmentId: storeForm.departmentId }), "Store location created.", true); }}><Text label="Location Name" value={storeForm.storeName} onChange={(v) => setStoreForm((f) => ({ ...f, storeName: v }))} required /><Select label="Location Type" value={storeForm.storeType} onChange={(v) => setStoreForm((f) => ({ ...f, storeType: v }))} options={["WAREHOUSE", "CENTRAL_STORE", "DEPARTMENT_STORE", "PHARMACY_STORE", "LAB_STORE", "THEATRE_STORE", "WARD_STORE", "ED_STORE"]} /><Text label="Responsible Manager" value={storeForm.managerName} onChange={(v) => setStoreForm((f) => ({ ...f, managerName: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Location" /></form></Modal> : null}
      {modal === "transfer" ? <Modal stage="transfer" onStageChange={setModal} title="Create Inter-Store Transfer" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/transfers", { ...transferForm, quantity: Number(transferForm.quantity || 0) }), "Transfer request created.", true); }}><Select label="Product" value={transferForm.itemId} onChange={(v) => setTransferForm((f) => ({ ...f, itemId: v, itemName: items.find((i) => i.id === v)?.name || "" }))} options={["", ...items.map((i) => i.id)]} labels={Object.fromEntries(items.map((i) => [i.id, i.name]))} required /><Select label="From Store" value={transferForm.fromStore} onChange={(v) => setTransferForm((f) => ({ ...f, fromStore: v }))} options={storeNames} /><Select label="To Store" value={transferForm.toStore} onChange={(v) => setTransferForm((f) => ({ ...f, toStore: v }))} options={["", ...storeNames]} required /><Text label="Quantity" type="number" value={transferForm.quantity} onChange={(v) => setTransferForm((f) => ({ ...f, quantity: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Request Transfer" /></form></Modal> : null}
      {modal === "adjust" ? <Modal stage="adjust" onStageChange={setModal} title="Authorized Stock Adjustment / Write-Off" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/adjustments", { itemId: adjustForm.itemId, quantityDelta: Number(adjustForm.quantityDelta || 0), movementType: adjustForm.movementType, reason: adjustForm.reason }), "Stock adjustment posted to ledger.", true); }}><Select label="Product" value={adjustForm.itemId} onChange={(v) => setAdjustForm((f) => ({ ...f, itemId: v }))} options={["", ...items.map((i) => i.id)]} labels={Object.fromEntries(items.map((i) => [i.id, `${i.name} (${i.quantity})`]))} required /><Select label="Transaction Type" value={adjustForm.movementType} onChange={(v) => setAdjustForm((f) => ({ ...f, movementType: v }))} options={["ADJUSTMENT", "WRITE_OFF", "EXPIRED_DISPOSAL", "DAMAGED_WRITE_OFF", "REVERSAL"]} /><Text label="Quantity Delta (+/-)" type="number" value={adjustForm.quantityDelta} onChange={(v) => setAdjustForm((f) => ({ ...f, quantityDelta: v }))} required /><Area label="Reason & Reference" value={adjustForm.reason} onChange={(v) => setAdjustForm((f) => ({ ...f, reason: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Post Adjustment" /></form></Modal> : null}
      {modal === "recall" ? <Modal stage="recall" onStageChange={setModal} title="Issue Product / Batch Recall" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/recalls", recallForm), "Recall issued and affected batches locked.", true); }}><Select label="Product" value={recallForm.itemId} onChange={(v) => setRecallForm((f) => ({ ...f, itemId: v }))} options={["", ...items.map((i) => i.id)]} labels={Object.fromEntries(items.map((i) => [i.id, i.name]))} /><Text label="Batch Number" value={recallForm.batchNumber} onChange={(v) => setRecallForm((f) => ({ ...f, batchNumber: v }))} /><Select label="Severity" value={recallForm.severity} onChange={(v) => setRecallForm((f) => ({ ...f, severity: v }))} options={["CRITICAL", "HIGH", "MEDIUM"]} /><Area label="Recall Reason" value={recallForm.reason} onChange={(v) => setRecallForm((f) => ({ ...f, reason: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Execute Recall Lock" /></form></Modal> : null}
      {modal === "ireq" ? <Modal stage="ireq" onStageChange={setModal} title="Internal Department Stock Requisition" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/internal-requisitions", { departmentName: ireqForm.departmentName, urgency: ireqForm.urgency, notes: ireqForm.notes, items: [{ itemId: ireqForm.itemId, quantityRequested: Number(ireqForm.quantityRequested || 1) }] }), "Department stock requisition submitted.", true); }}><Text label="Department Name" value={ireqForm.departmentName} onChange={(v) => setIreqForm((f) => ({ ...f, departmentName: v }))} required /><Select label="Product" value={ireqForm.itemId} onChange={(v) => setIreqForm((f) => ({ ...f, itemId: v }))} options={["", ...items.map((i) => i.id)]} labels={Object.fromEntries(items.map((i) => [i.id, `${i.name} (avail ${i.availableQuantity ?? i.quantity})`]))} required /><Text label="Quantity Requested" type="number" value={ireqForm.quantityRequested} onChange={(v) => setIreqForm((f) => ({ ...f, quantityRequested: v }))} required /><Select label="Urgency" value={ireqForm.urgency} onChange={(v) => setIreqForm((f) => ({ ...f, urgency: v }))} options={["NORMAL", "URGENT", "EMERGENCY"]} /><Footer saving={saving} onCancel={() => setModal("")} label="Submit Requisition" /></form></Modal> : null}
      {modal === "reserve" ? <Modal stage="reserve" onStageChange={setModal} title="Reserve Stock Allocation" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/reservations", { ...resForm, quantity: Number(resForm.quantity || 1) }), "Stock reserved without reducing physical balance.", true); }}><Select label="Product" value={resForm.itemId} onChange={(v) => setResForm((f) => ({ ...f, itemId: v }))} options={["", ...items.map((i) => i.id)]} labels={Object.fromEntries(items.map((i) => [i.id, i.name]))} required /><Text label="Quantity" type="number" value={resForm.quantity} onChange={(v) => setResForm((f) => ({ ...f, quantity: v }))} required /><Select label="Reference Type" value={resForm.referenceType} onChange={(v) => setResForm((f) => ({ ...f, referenceType: v }))} options={["INTERNAL_REQUISITION", "OT_CASE", "PHARMACY_ORDER", "LAB_WORKLOAD", "WORK_ORDER"]} /><Footer saving={saving} onCancel={() => setModal("")} label="Create Reservation" /></form></Modal> : null}
      {modal === "count" ? <Modal stage="count" onStageChange={setModal} title="Physical Stock Count Session" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); void handleAction(() => api.post("/procurement/stock-count-sessions", { location: countForm.location, items: [{ stockItemId: countForm.itemId, physicalQuantity: Number(countForm.physicalQuantity || 0), varianceReason: countForm.varianceReason }] }), "Physical count session recorded for variance approval.", true); }}><Select label="Store Location" value={countForm.location} onChange={(v) => setCountForm((f) => ({ ...f, location: v }))} options={storeNames} /><Select label="Product" value={countForm.itemId} onChange={(v) => setCountForm((f) => ({ ...f, itemId: v }))} options={["", ...items.map((i) => i.id)]} labels={Object.fromEntries(items.map((i) => [i.id, i.name]))} required /><Text label="Physical Quantity Counted" type="number" value={countForm.physicalQuantity} onChange={(v) => setCountForm((f) => ({ ...f, physicalQuantity: v }))} required /><Area label="Variance Explanation" value={countForm.varianceReason} onChange={(v) => setCountForm((f) => ({ ...f, varianceReason: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Count Session" /></form></Modal> : null}
      {modal === "clinical" ? <Modal stage="clinical" onStageChange={setModal} title="Clinical Bedside / Dept Consumable Deduction" onClose={() => setModal("")}><form className="module-form-grid inventory-form" onSubmit={(e) => { e.preventDefault(); const ep = clinicalForm.department === "EMERGENCY" ? "/emergency/consumables/use" : clinicalForm.department === "LABORATORY" ? "/laboratory/reagents/consume" : "/nursing-notes/consumables/use"; void handleAction(() => api.post(ep, { inventoryItemId: clinicalForm.itemId, quantityUsed: Number(clinicalForm.quantityUsed || 1), visitId: clinicalForm.referenceId || undefined, caseId: clinicalForm.referenceId || undefined, testCode: clinicalForm.referenceId || undefined, notes: clinicalForm.notes }), `${clinicalForm.department} consumption deducted cleanly on shared ledger.`, true); }}><Select label="Clinical Department" value={clinicalForm.department} onChange={(v) => setClinicalForm((f) => ({ ...f, department: v }))} options={["NURSING", "EMERGENCY", "LABORATORY"]} /><Select label="Product" value={clinicalForm.itemId} onChange={(v) => setClinicalForm((f) => ({ ...f, itemId: v }))} options={["", ...items.map((i) => i.id)]} labels={Object.fromEntries(items.map((i) => [i.id, `${i.name} (avail ${i.availableQuantity ?? i.quantity})`]))} required /><Text label="Quantity Used" type="number" value={clinicalForm.quantityUsed} onChange={(v) => setClinicalForm((f) => ({ ...f, quantityUsed: v }))} required /><Text label="Visit / ED Case / Test Ref" value={clinicalForm.referenceId} onChange={(v) => setClinicalForm((f) => ({ ...f, referenceId: v }))} /><Area label="Clinical Notes" value={clinicalForm.notes} onChange={(v) => setClinicalForm((f) => ({ ...f, notes: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Record Consumption" /></form></Modal> : null}
    </main>
  );
}

function InventoryPanel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="inventory-panel"><div className="inventory-panel-title"><h2>{title}</h2></div>{children}</section>;
}

function InventoryTable({ children }: { children: ReactNode }) {
  return <div className="inventory-table-wrap"><table className="inventory-table">{children}</table></div>;
}

const INVENTORY_STAGES = [
  { key: "item", title: "Add Product", subtitle: "Catalogue item" },
  { key: "store", title: "Store Location", subtitle: "Warehouse / dept" },
  { key: "ireq", title: "Requisition", subtitle: "Dept stock request" },
  { key: "transfer", title: "Store Transfer", subtitle: "Inter-store move" },
  { key: "reserve", title: "Reserve Stock", subtitle: "Allocation lock" },
  { key: "clinical", title: "Clinical Issue", subtitle: "Bedside deduction" },
  { key: "count", title: "Physical Count", subtitle: "Variance session" },
  { key: "adjust", title: "Adjust / Write-Off", subtitle: "Ledger adjustment" },
  { key: "recall", title: "Batch Recall", subtitle: "Quarantine lock" },
] as const;

type InventoryModalKey = (typeof INVENTORY_STAGES)[number]["key"];

function Modal({
  stage,
  onStageChange,
  title,
  onClose,
  children,
}: {
  stage: InventoryModalKey;
  onStageChange: (next: InventoryModalKey) => void;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Inventory & Supply Chain"
      moduleSubtitle="Stock catalogue, stores, transfers & recalls"
      stages={INVENTORY_STAGES}
      activeStage={stage}
      onStageChange={onStageChange}
      heading={title}
      banner={{
        label: "SUPPLY CHAIN",
        title,
        line: "Every stock movement is posted to the immutable stock ledger.",
        chip: stage === "recall" ? "CRITICAL" : "LEDGER",
        chipTone: stage === "recall" ? "bad" : stage === "adjust" ? "warn" : "mid",
      }}
      hideFooter
    >
      {children}
    </StagedFormModal>
  );
}

function Text({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return <label className="module-form-field"><span>{label}</span><input type={type} className="module-form-input" value={value} onChange={(e) => onChange(e.target.value)} required={required} /></label>;
}

function Area({ label, value, onChange, required = false }: { label: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  return <label className="module-form-field is-wide"><span>{label}</span><textarea className="module-form-input" value={value} onChange={(e) => onChange(e.target.value)} required={required} /></label>;
}

function Select({ label, value, onChange, options, labels = {}, required = false }: { label: string; value: string; onChange: (v: string) => void; options: string[]; labels?: Record<string, string>; required?: boolean }) {
  return <label className="module-form-field"><span>{label}</span><select className="module-form-input" value={value} onChange={(e) => onChange(e.target.value)} required={required}>{options.map((o) => <option value={o} key={o}>{o ? labels[o] || o : "Select..."}</option>)}</select></label>;
}

function Footer({ saving, onCancel, label }: { saving: boolean; onCancel: () => void; label: string }) {
  return <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}><button type="button" className="form-btn form-btn-cancel" onClick={onCancel}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>{saving ? "Saving..." : label}</button></div>;
}
