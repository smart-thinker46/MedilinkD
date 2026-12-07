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

    if (rawUrl.includes("/facility-ops/asset/unsafe-1/return-to-service")) {
      return new Response(
        JSON.stringify({
          statusCode: 409,
          message: "Return to service blocked by unresolved safety conditions: Active biomedical safety hold.",
        }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, items: [], assets: [], transfers: [], calibrations: [], inspections: [], spareParts: [] }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
}

describe("Medilink Desktop — Hospital Equipment, Medical Devices & Asset Lifecycle UI", () => {
  let outDir;
  const fetchCalls = [];
  let FacilitiesView;
  let FacilitiesWorkOrdersView;
  let BiomedicalView;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-asset-test-build-"));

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

    FacilitiesView = (await buildModule("src/views/FacilitiesView.tsx", "FacilitiesView.cjs")).default;
    FacilitiesWorkOrdersView = (await buildModule("src/views/FacilitiesWorkOrdersView.tsx", "FacilitiesWorkOrdersView.cjs")).default;
    BiomedicalView = (await buildModule("src/views/BiomedicalView.tsx", "BiomedicalView.cjs")).default;
    api = (await buildModule("src/lib/api.ts", "api.cjs")).api;
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("renders FacilitiesView Equipment & Asset Lifecycle register and 360 profile workspace", () => {
    const html = renderToStaticMarkup(React.createElement(FacilitiesView));
    assert.match(html, /Hospital Equipment &amp; Asset Lifecycle/);
    assert.match(html, /Register Asset/);
    assert.match(html, /Export CSV/);
    assert.match(html, /360° Asset Profile/);
    assert.match(html, /Work Orders &amp; Repairs/);
  });

  it("renders FacilitiesWorkOrdersView Corrective Repairs & Inventory Spare Parts workspace", () => {
    const html = renderToStaticMarkup(React.createElement(FacilitiesWorkOrdersView));
    assert.match(html, /Maintenance Work Orders &amp; Repairs/);
    assert.match(html, /Corrective &amp; Preventive Work Order Queue/);
    assert.match(html, /Report Fault/);
  });

  it("renders BiomedicalView Device Inventory, Calibrations, Analyser Interfaces & Safety Holds workspace", () => {
    const html = renderToStaticMarkup(React.createElement(BiomedicalView));
    assert.match(html, /Biomedical Equipment/);
    assert.match(html, /Medical Device Inventory and UDI Recall Search/);
    assert.match(html, /Recall and Safety Holds/);
    assert.match(html, /Analyser Interface Management/);
  });

  it("verifies Desktop api client contracts & 409 safety-gate rejection propagation for asset lifecycle endpoints", async () => {
    fetchCalls.length = 0;

    await api.post("/facility-ops/assets/from-procurement", {
      name: "Monitor A",
      category: "BIOMEDICAL",
      purchaseOrderId: "po-1",
      serialNumber: "SN-1",
    });
    await api.get("/facility-ops/assets/lookup", { params: { code: "MLK-001" } });
    await api.get("/facility-ops/asset/asset-1/profile");
    await api.patch("/facility-ops/transfers/tr-1/status", { status: "RECEIVED" });
    await api.post("/facility-ops/maintenance/wo-1/spare-parts", {
      inventoryItemId: "inv-1",
      quantityRequested: 2,
      reserve: true,
    });
    await api.patch("/facility-ops/spare-parts/sp-1", { action: "ISSUE", quantity: 2 });
    await api.patch("/facility-ops/retirements/ret-1/review", { status: "COMPLETED" });

    assert.ok(fetchCalls.some((c) => c.url.includes("/facility-ops/assets/from-procurement") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/facility-ops/assets/lookup?code=MLK-001") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/facility-ops/asset/asset-1/profile") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/facility-ops/transfers/tr-1/status") && c.method === "PATCH"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/facility-ops/maintenance/wo-1/spare-parts") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/facility-ops/spare-parts/sp-1") && c.method === "PATCH"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/facility-ops/retirements/ret-1/review") && c.method === "PATCH"));

    await assert.rejects(
      () => api.post("/facility-ops/asset/unsafe-1/return-to-service", { notes: "Override" }),
      (err) => {
        const msg = String(err?.response?.data?.message || err?.message || "");
        assert.match(msg, /safety|blocked|hold/i);
        return true;
      },
    );
  });
});
