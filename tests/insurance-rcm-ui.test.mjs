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
    Object.defineProperty(globalThis, "navigator", { value: { userAgent: "MedilinkDesktopTest" }, configurable: true });
  } catch {}

  globalThis.fetch = async (url, init = {}) => {
    const rawUrl = String(url);
    const bodyText = String(init.body || "");
    fetchCalls.push({ url: rawUrl, method: init.method || "GET", body: init.body || null });

    if (rawUrl.includes("/revenue-cycle/claims/clm-self/approve")) {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "Segregation of Duties violation: same user cannot approve own claim." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/revenue-cycle/claims/generate-from-bill") && bodyText.includes("bill-dup")) {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "Bill item already included on active primary claim." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/revenue-cycle/payers") && bodyText.includes("UNAUTH")) {
      return new Response(
        JSON.stringify({ statusCode: 403, message: "Forbidden role." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, items: [], rows: [], totals: {} }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
}

describe("Medilink Desktop — Hospital Insurance, Claims, Payer Contracts & RCM UI", () => {
  let outDir;
  const fetchCalls = [];
  let InsuranceView;
  let RevenueView;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-rcm-test-build-"));

    const buildModule = async (entryRel, outName) => {
      const outfile = path.join(outDir, outName);
      await esbuild.build({
        entryPoints: [path.join(desktopRoot, entryRel)],
        outfile,
        bundle: true,
        platform: "node",
        format: "cjs",
        jsx: "automatic",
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

    InsuranceView = (await buildModule("src/views/InsuranceView.tsx", "insurance.cjs")).default;
    RevenueView = (await buildModule("src/views/RevenueView.tsx", "revenue.cjs")).default;
    ({ api } = await buildModule("src/lib/api.ts", "api.cjs"));
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  });

  it("renders InsuranceView enterprise tabs (Claims Workbench, Payers & Plans, Versioned Contracts, Coverage/COB, Pre-Auth & Coding, Batches/Remittance & Denials)", () => {
    const html = renderToStaticMarkup(React.createElement(InsuranceView));
    assert.ok(html.includes("Insurance Claims"));
    assert.ok(html.includes("Payers &amp; Plans"));
    assert.ok(html.includes("Versioned Contracts"));
    assert.ok(html.includes("Coverage, COB &amp; Eligibility"));
    assert.ok(html.includes("Pre-Auth &amp; Clinical Coding"));
    assert.ok(html.includes("Batches, Remittance &amp; Denials"));
    assert.ok(html.includes("Generate Claim from Bill"));
  });

  it("renders RevenueView with Days-in-AR, First-Pass Rate, Enterprise KPI cards & Remittance settlement controls", () => {
    const html = renderToStaticMarkup(React.createElement(RevenueView));
    assert.ok(html.includes("Revenue Cycle Management"));
    assert.ok(html.includes("First Pass Rate"));
    assert.ok(html.includes("Unmatched Remit"));
    assert.ok(html.includes("Appeal Recovery"));
    assert.ok(html.includes("Remittance Reconciliation"));
  });

  it("verifies Desktop api client contracts & 403/409 SoD, Duplicate Claim & Payer RBAC errors", async () => {
    fetchCalls.length = 0;
    await api.post("/revenue-cycle/payers", { payerCode: "SHA", payerName: "SHA Kenya", apiKey: "secret" });
    await api.post("/revenue-cycle/remittances/import", { payerName: "SHA Kenya", totalPaidAmount: 5000 });
    await api.post("/revenue-cycle/remittances/rem-1/settle", { bankReference: "EFT-100" });
    await api.get("/revenue-cycle/claims/clm-1/export", { params: { format: "FHIR_JSON" } });
    await api.post("/revenue-cycle/claims/clm-1/adjudicate", { outcome: "ACCEPTED", approvedAmount: 5000 });
    await api.post("/revenue-cycle/claims/poll-configured", {});
    assert.ok(fetchCalls.some((c) => c.url.includes("/revenue-cycle/payers") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/revenue-cycle/remittances/import") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/revenue-cycle/remittances/rem-1/settle") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/revenue-cycle/claims/clm-1/export") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/revenue-cycle/claims/clm-1/adjudicate") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/revenue-cycle/claims/poll-configured") && c.method === "POST"));

    await assert.rejects(
      () => api.post("/revenue-cycle/claims/clm-self/approve", {}),
      (err) => err?.response?.status === 409 && /Segregation of Duties/i.test(err?.response?.data?.message || ""),
    );
    await assert.rejects(
      () => api.post("/revenue-cycle/claims/generate-from-bill", { billId: "bill-dup" }),
      (err) => err?.response?.status === 409 && /already included/i.test(err?.response?.data?.message || ""),
    );
    await assert.rejects(
      () => api.post("/revenue-cycle/payers", { payerCode: "UNAUTH" }),
      (err) => err?.response?.status === 403,
    );
  });
});
