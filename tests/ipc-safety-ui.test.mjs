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
    const bodyText = String(init.body || "");
    fetchCalls.push({ url: rawUrl, method: init.method || "GET", body: init.body || null });

    if (rawUrl.includes("/infection-control/isolations/coordinate") && bodyText.includes("bed-non-iso")) {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "Bed GEN-101 is not marked ISOLATION-capable for AIRBORNE precautions." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/infection-control/occupational-incidents/ohs-restricted")) {
      return new Response(
        JSON.stringify({ statusCode: 403, message: "Access denied: Confidential Occupational Health incident details are restricted." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/infection-control/capa/capa-unverified/status") && bodyText.includes("CLOSED")) {
      return new Response(
        JSON.stringify({ statusCode: 400, message: "CAPA cannot be closed without independent verification (status VERIFIED first)." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, items: [], signals: [], summary: {}, rows: [] }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
}

describe("Medilink Desktop — Hospital IPC, Environmental Health & Occupational Safety UI", () => {
  let outDir;
  const fetchCalls = [];
  let InfectionControlView;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-ipc-test-build-"));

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

    InfectionControlView = (await buildModule("src/views/InfectionControlView.tsx", "InfectionControlView.cjs")).default;
    api = (await buildModule("src/lib/api.ts", "api.cjs")).api;
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("renders InfectionControlView enterprise IPC, Outbreaks, Audits/CSSD, CAPA/Waste/Policies & Occupational Safety workspace tabs", () => {
    const html = renderToStaticMarkup(React.createElement(InfectionControlView));
    assert.match(html, /Surveillance &amp; Isolations/);
    assert.match(html, /Outbreak Signals &amp; Contact Tracing/);
    assert.match(html, /Audits, PPE, Cleaning &amp; CSSD/);
    assert.match(html, /CAPA, Waste, Env Health &amp; Policies/);
    assert.match(html, /Occupational Safety &amp; Training/);
    assert.match(html, /Real-Time Surveillance Alerts/);
    assert.match(html, /Validated Laboratory Microbiology Signals/);
    assert.match(html, /Device-Associated &amp; SSI Surveillance/);
    assert.match(html, /Antimicrobial Stewardship \(Read-Only Consumer\)/);
  });

  it("verifies Desktop api client contracts & 403/409/400 error propagation for IPC, Bed Coordination, Outbreak Signals, CAPA & Confidential OHS endpoints", async () => {
    fetchCalls.length = 0;

    await api.get("/infection-control/enterprise-dashboard");
    await api.get("/infection-control/lab-signals");
    await api.get("/infection-control/ppe-stock");
    await api.post("/infection-control/policies", { title: "Isolation SOP", category: "ISOLATION", description: "SOP v1" });
    await api.patch("/infection-control/hai/hai-1/investigate", { classification: "CONFIRMED_HAI", investigationStatus: "CLASSIFIED" });
    await api.post("/infection-control/isolations/coordinate", { patientId: "p-1", bedId: "bed-iso-1", precautionType: "CONTACT", reason: "MRSA" });
    await api.post("/infection-control/outbreak-rules/evaluate", {});
    await api.patch("/infection-control/outbreak-investigations/sig-1/status", { status: "UNDER_REVIEW" });
    await api.post("/infection-control/capa", { findingSummary: "Low N95", correctiveAction: "Restock PPE" });
    await api.patch("/infection-control/capa/capa-1/status", { status: "VERIFIED", verificationNotes: "Checked" });
    await api.post("/infection-control/cleaning/cln-1/verify", { passed: true });
    await api.patch("/infection-control/cleaning/cln-1/mark-completed", {});
    await api.post("/infection-control/surveillance-alerts/evaluate", {});
    await api.get("/infection-control/device-surveillance");
    await api.get("/infection-control/ssi-surveillance");
    await api.get("/infection-control/antimicrobial-stewardship");
    await api.patch("/infection-control/recalls/rcl-1/resolve", { resolutionNotes: "Cleared" });
    await api.patch("/infection-control/occupational-incidents/ohs-1", { occHealthStatus: "ATTENDED" });
    await api.post("/infection-control/occupational-incidents/ohs-1/refer", { occHealthStatus: "REFERRED" });
    await api.get("/infection-control/clearances");

    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/enterprise-dashboard") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/lab-signals") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/ppe-stock") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/policies") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/hai/hai-1/investigate") && c.method === "PATCH"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/isolations/coordinate") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/outbreak-rules/evaluate") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/outbreak-investigations/sig-1/status") && c.method === "PATCH"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/capa/capa-1/status") && c.method === "PATCH"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/cleaning/cln-1/verify") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/infection-control/occupational-incidents/ohs-1/refer") && c.method === "POST"));

    await assert.rejects(
      () => api.post("/infection-control/isolations/coordinate", { patientId: "p-1", bedId: "bed-non-iso", blockIncompatibleBed: true }),
      (err) => /not marked ISOLATION-capable/i.test(String(err?.response?.data?.message || err?.message)),
    );

    await assert.rejects(
      () => api.get("/infection-control/occupational-incidents/ohs-restricted"),
      (err) => /Confidential Occupational Health/i.test(String(err?.response?.data?.message || err?.message)),
    );

    await assert.rejects(
      () => api.patch("/infection-control/capa/capa-unverified/status", { status: "CLOSED" }),
      (err) => /independent verification/i.test(String(err?.response?.data?.message || err?.message)),
    );
  });
});
