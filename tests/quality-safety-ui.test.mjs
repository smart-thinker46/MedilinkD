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

    if (rawUrl.includes("/quality-assurance/incidents/inc-conf") && init.method === "GET") {
      return new Response(
        JSON.stringify({ statusCode: 403, message: "Access denied: Confidential safety incident record is restricted to authorized Quality & Governance reviewers." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/quality-assurance/actions/capa-open") && bodyText.includes("CLOSED")) {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "CAPA cannot be closed without independent verification (must pass verification first)." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/quality-assurance/rca/rca-approved") && init.method === "PATCH") {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "Finalized RCA investigation cannot be silently overwritten; use authorized REOPEN workflow first." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, items: [], responses: [], escalations: [], links: [], summary: {}, rows: [] }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
}

describe("Medilink Desktop — Quality Assurance, Patient Safety & Clinical Risk UI", () => {
  let outDir;
  const fetchCalls = [];
  let QualityAssuranceView;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-qa-test-build-"));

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

    QualityAssuranceView = (await buildModule("src/views/QualityAssuranceView.tsx", "QualityAssuranceView.cjs")).default;
    api = (await buildModule("src/lib/api.ts", "api.cjs")).api;
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("renders QualityAssuranceView enterprise Patient Safety, RCA, Risk, CAPA/Audits, Governance/QIP & Indicators workspace", () => {
    const html = renderToStaticMarkup(React.createElement(QualityAssuranceView));
    assert.match(html, /Quality Assurance, Patient Safety &amp; Clinical Risk/);
    assert.match(html, /Export Report/);
    assert.match(html, /Incidents &amp; Triage/);
    assert.match(html, /Investigations &amp; RCA/);
    assert.match(html, /Clinical Risk Register/);
    assert.match(html, /CAPA &amp; Clinical Audits/);
    assert.match(html, /Governance, QIP &amp; Feedback/);
    assert.match(html, /Medication Safety &amp; M&amp;M/);
    assert.match(html, /Indicators, KQMH &amp; Taxonomy/);
  });

  it("verifies Desktop api client contracts & 403/409 error propagation for Quality Assurance, Confidentiality, RCA & CAPA endpoints", async () => {
    fetchCalls.length = 0;

    await api.get("/quality-assurance/enterprise-dashboard");
    await api.get("/quality-assurance/taxonomy");
    await api.post("/quality-assurance/incidents", { departmentId: "OPD", description: "Near miss check", reporterMode: "CONFIDENTIAL" });
    await api.patch("/quality-assurance/incidents/inc-1/classify", { severity: "3", actualHarm: "LOW" });
    await api.post("/quality-assurance/incidents/inc-1/escalate", { reason: "Urgent governance check" });
    await api.get("/quality-assurance/incidents/inc-1/chronology");
    await api.post("/quality-assurance/rca/rca-1/review", { decision: "APPROVE_FINAL" });
    await api.post("/quality-assurance/risks", { title: "LASA hazard", likelihood: 3, consequence: 4 });
    await api.patch("/quality-assurance/risks/risk-1", { decision: "MITIGATED" });
    await api.post("/quality-assurance/actions/act-1/verify", { isEffective: true, evidenceNotes: "Re-audited" });
    await api.post("/quality-assurance/audit-templates", { title: "Ward Audit", domain: "PATIENT_SAFETY", criteria: "ID Wristbands" });
    await api.post("/quality-assurance/qip", { title: "Zero Falls", objective: "Reduce falls" });
    await api.post("/quality-assurance/indicators/ind-1/measure", { periodLabel: "2026-12", numeratorValue: 0, denominatorValue: 50 });
    await api.post("/quality-assurance/indicators/ind-1/compute", { periodLabel: "2026-12" });
    await api.post("/quality-assurance/incidents/inc-1/external-report", { authorityName: "MoH", externalReportRef: "MOH-01" });
    await api.get("/quality-assurance/reports/export");
    await api.post("/quality-assurance/feedback-links", { feedbackId: "fb-1", recordKind: "COMPLAINT" });
    await api.patch("/quality-assurance/incidents/inc-1/amend", { reason: "Correction", description: "Updated text" });
    await api.get("/quality-assurance/risks-heatmap");
    await api.get("/quality-assurance/risks/risk-1/history");
    await api.get("/quality-assurance/clinical-audits/re-audits");
    await api.post("/quality-assurance/qip/qip-1/pdsa", { plan: "Pilot checklist", doAction: "Run on Ward A" });
    await api.get("/quality-assurance/medication-safety");
    await api.get("/quality-assurance/mortality-reviews");
    await api.post("/quality-assurance/escalations/check-overdue", {});
    await api.get("/quality-assurance/cross-module-signals");
    await api.patch("/quality-assurance/feedback-links/fb-1/status", { status: "RESOLVED" });

    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/enterprise-dashboard") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/incidents/inc-1/classify") && c.method === "PATCH"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/incidents/inc-1/chronology") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/incidents/inc-1/external-report") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/indicators/ind-1/compute") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/reports/export") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/rca/rca-1/review") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/actions/act-1/verify") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/quality-assurance/feedback-links") && c.method === "POST"));

    await assert.rejects(
      () => api.get("/quality-assurance/incidents/inc-conf"),
      (err) => /Confidential safety incident/i.test(String(err?.response?.data?.message || err?.message)),
    );
    await assert.rejects(
      () => api.patch("/quality-assurance/actions/capa-open", { status: "CLOSED" }),
      (err) => /independent verification/i.test(String(err?.response?.data?.message || err?.message)),
    );
    await assert.rejects(
      () => api.patch("/quality-assurance/rca/rca-approved", { rootCauses: "Silent overwrite" }),
      (err) => /Finalized RCA/i.test(String(err?.response?.data?.message || err?.message)),
    );
  });
});
