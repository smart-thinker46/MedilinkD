import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { createRequire } from "node:module";
import esbuild from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const desktopRoot = path.resolve(import.meta.dirname, "..");

function installBrowserShims(fetchCalls) {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };

  globalThis.window = {
    location: { href: "http://localhost:1420/", origin: "http://localhost:1420", pathname: "/" },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    setTimeout,
    clearTimeout,
    localStorage: storage,
  };
  globalThis.localStorage = storage;
  globalThis.sessionStorage = storage;
  globalThis.document = {
    createElement: () => ({ click: () => {}, remove: () => {}, setAttribute: () => {} }),
    body: { appendChild: () => {} },
  };
  try {
    Object.defineProperty(globalThis, "navigator", {
      value: { userAgent: "MedilinkDesktopTest" },
      configurable: true,
    });
  } catch {}

  globalThis.fetch = async (url, init = {}) => {
    const rawUrl = String(url);
    fetchCalls.push({ url: rawUrl, method: init.method || "GET", body: init.body || null });

    if (rawUrl.includes("/procurement/goods-receipts") && init.method === "POST" && String(init.body || "").includes("OVER")) {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "Accepted quantity exceeds remaining ordered quantity." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/procurement/adjustments") && String(init.body || "").includes("UNAUTHORIZED")) {
      return new Response(
        JSON.stringify({ statusCode: 403, message: "Insufficient role permissions for stock adjustment." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, items: [], summary: {}, rows: [] }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
}

describe("Medilink Desktop — Hospital Inventory, Procurement & Supply Chain UI", () => {
  let outDir;
  const fetchCalls = [];
  let InventoryView;
  let InventoryPurchaseOrdersView;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-sc-test-build-"));

    const buildModule = async (entryRel, outName) => {
      const outfile = path.join(outDir, outName);
      await esbuild.build({
        entryPoints: [path.join(desktopRoot, entryRel)],
        bundle: true,
        platform: "node",
        format: "cjs",
        jsx: "automatic",
        outfile,
        external: ["react", "react-dom", "react-dom/server"],
        loader: { ".css": "empty", ".png": "dataurl", ".svg": "dataurl" },
        define: {
          "import.meta.env": JSON.stringify({ VITE_API_BASE_URL: "http://localhost:3000", MODE: "test", DEV: false }),
          "import.meta.env.VITE_API_BASE_URL": JSON.stringify("http://localhost:3000"),
          "import.meta.env.MODE": JSON.stringify("test"),
          "import.meta.env.DEV": "false",
        },
      });
      return require(outfile);
    };

    InventoryView = (await buildModule("src/views/InventoryView.tsx", "InventoryView.cjs")).default;
    InventoryPurchaseOrdersView = (await buildModule("src/views/InventoryPurchaseOrdersView.tsx", "InventoryPurchaseOrdersView.cjs")).default;
    api = (await buildModule("src/lib/api.ts", "api.cjs")).api;
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("renders InventoryView Supply Chain Dashboard, Catalogue, Batches, Transfers, Requisitions & Ledger", () => {
    const html = renderToStaticMarkup(React.createElement(InventoryView));
    assert.match(html, /Hospital Inventory &amp; Supply Chain/);
    assert.match(html, /Central Product Catalogue/);
    assert.match(html, /Batch, Lot, Expiry &amp; Quarantine Control/);
    assert.match(html, /Purchase Orders &amp; GRN/);
    assert.match(html, /Export CSV/);
  });

  it("renders InventoryPurchaseOrdersView Purchase Orders, Requisitions, Goods Receiving & Suppliers", () => {
    const html = renderToStaticMarkup(React.createElement(InventoryPurchaseOrdersView));
    assert.match(html, /Procurement, Purchase Orders &amp; Goods Receiving/);
    assert.match(html, /Purchase Order Lifecycle &amp; 3-Way AP Matching/);
    assert.match(html, /Receive Goods \(GRN\)/);
  });

  it("verifies Desktop api client contracts & 403/409 error propagation for inventory and procurement endpoints", async () => {
    fetchCalls.length = 0;

    await api.get("/procurement/supply-chain/dashboard");
    await api.post("/procurement/products", { name: "Gloves", category: "PPE" });
    await api.post("/procurement/locations", { name: "Main Store", locationType: "CENTRAL_STORE" });
    await api.post("/procurement/requisitions", { departmentId: "LAB", items: [{ itemName: "Kit", quantityRequested: 5 }] });
    await api.post("/procurement/goods-receipts", { poId: "po-1", items: [{ stockItemId: "i-1", quantityReceived: 2, quantityAccepted: 2 }] });
    await api.post("/procurement/internal-requisitions", { departmentName: "ICU", items: [{ itemId: "i-1", quantityRequested: 3 }] });
    await api.post("/procurement/stock-count-sessions/cnt-1/reconcile", {});
    await api.get("/procurement/suppliers/performance");
    await api.post("/procurement/goods-receipts/grn-1/match-invoice", { supplierInvoiceNumber: "INV-1", supplierInvoiceAmount: 1000 });
    await api.post("/procurement/ap-invoices/ap-1/settle", { amount: 1000, method: "EFT" });
    await api.post("/nursing-notes/consumables/use", { inventoryItemId: "i-1", quantityUsed: 2 });
    await api.post("/emergency/consumables/use", { inventoryItemId: "i-1", quantityUsed: 2 });

    assert.ok(fetchCalls.some((c) => c.url.includes("/procurement/supply-chain/dashboard") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/procurement/products") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/procurement/goods-receipts") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/procurement/stock-count-sessions/cnt-1/reconcile") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/procurement/suppliers/performance") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/procurement/goods-receipts/grn-1/match-invoice") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/procurement/ap-invoices/ap-1/settle") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/nursing-notes/consumables/use") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/emergency/consumables/use") && c.method === "POST"));

    await assert.rejects(
      () => api.post("/procurement/goods-receipts", { poId: "OVER", items: [] }),
      (err) => /exceeds/i.test(String(err?.response?.data?.message || err?.message)),
    );

    await assert.rejects(
      () => api.post("/procurement/adjustments", { itemId: "UNAUTHORIZED" }),
      (err) => /role|permission/i.test(String(err?.response?.data?.message || err?.message)),
    );
  });
});
