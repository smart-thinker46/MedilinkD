import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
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

    if (rawUrl.includes("/forbidden-check")) {
      return new Response(JSON.stringify({ message: "Access denied: RESTRICTED document." }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, items: [], timeline: [], summary: {} }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };
}

describe("Medilink Desktop — Clinical Documentation, Records & Nursing UI + API Integration", () => {
  let outDir;
  const fetchCalls = [];
  let DocumentsView;
  let EHRView;
  let NursingView;
  let ModuleWorkspaceFrame;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-test-build-"));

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

    DocumentsView = (await buildModule("src/views/DocumentsView.tsx", "DocumentsView.cjs")).default;
    EHRView = (await buildModule("src/views/EhrView.tsx", "EhrView.cjs")).default;
    NursingView = (await buildModule("src/views/NursingView.tsx", "NursingView.cjs")).default;
    ModuleWorkspaceFrame = (await buildModule("src/components/workspace/ModuleWorkspaceFrame.tsx", "ModuleWorkspaceFrame.cjs")).ModuleWorkspaceFrame;
    api = (await buildModule("src/lib/api.ts", "api.cjs")).api;
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("renders DocumentsView with repository search filters, upload, templates, version control & retention queue", () => {
    const html = renderToStaticMarkup(React.createElement(DocumentsView));
    assert.ok(html.includes("Universal Repository, Versioning, Signing &amp; Retention"));
    assert.ok(html.includes("Upload Document"));
    assert.ok(html.includes("New Version"));
    assert.ok(html.includes("Templates ("));
    assert.ok(html.includes("All clearances"));
    assert.ok(html.includes("All statuses"));
    assert.ok(html.includes("Filter Patient ID"));
    assert.ok(html.includes("Compliance Report"));
    assert.ok(html.includes("Indexed Repository"));
    assert.ok(html.includes("Retention Review Queue"));
  });

  it("renders EHRView index and Patient Medical Record detail loading shell cleanly", () => {
    const indexHtml = renderToStaticMarkup(React.createElement(EHRView));
    assert.ok(indexHtml.includes("EMR &amp; Clinical Records"));
    assert.ok(indexHtml.includes("Total Patients"));
    assert.ok(indexHtml.includes("Allergy Alerts"));
    assert.ok(indexHtml.includes("Loading patient records..."));

    const detailHtml = renderToStaticMarkup(React.createElement(EHRView, { initialPatientId: "pat-rec-001" }));
    assert.ok(detailHtml.includes("Loading Unified Medical Record..."));
  });

  it("renders NursingView inside ModuleWorkspaceFrame with deduplicated navigation, metric cards, and popup trigger actions", () => {
    const html = renderToStaticMarkup(
      React.createElement(ModuleWorkspaceFrame, { moduleId: 7 }, React.createElement(NursingView)),
    );
    assert.ok(html.includes("Nursing Station"));
    assert.ok(html.includes("Active Patients"));
    assert.ok(html.includes("Assign Nurse"));
    assert.ok(html.includes("Escalate Concern"));
    assert.ok(html.includes("Workspace Tools"));
    assert.ok(html.includes("My Assigned Patients"));
    assert.ok(html.includes("Unassigned Queue"));
    assert.ok(html.includes("Record Assessment"));
    assert.ok(html.includes("Patient &amp; MRN"));
    assert.ok(html.includes("Assigned RN"));
    assert.ok(html.includes("Priority &amp; Status"));
    // Deduplicated tabs must NOT duplicate the internal sidebar inside ModuleWorkspaceFrame
    assert.equal(html.includes('class="nursing-tabs"'), false, "Duplicated in-page .nursing-tabs must not render inside ModuleWorkspaceFrame");
    assert.ok(html.includes("Shift Handover"));
    assert.ok(html.includes("Fluid Balance"));
    assert.ok(html.includes("Braden Scale"));
    assert.ok(html.includes("Safety Rounding"));
  });

  it("verifies Desktop api client builds query params, posts documentation payloads & preserves 403/400 backend errors", async () => {
    fetchCalls.length = 0;

    await api.get("/documents/documents", {
      params: { patientId: "pat-rec-001", accessLevel: "CLINICAL", q: "xray" },
    });
    const docsGet = fetchCalls.find((c) => c.url.includes("/documents/documents?"));
    assert.ok(docsGet, "Expected GET /documents/documents call with query string");
    assert.ok(docsGet.url.includes("patientId=pat-rec-001"));
    assert.ok(docsGet.url.includes("accessLevel=CLINICAL"));
    assert.ok(docsGet.url.includes("q=xray"));

    await api.post("/documents/documents", {
      documentType: "External Investigation Report",
      title: "CXR PDF",
      idempotencyKey: "ui-idem-001",
    });
    const docsPost = fetchCalls.find((c) => c.method === "POST" && c.url.includes("/documents/documents"));
    assert.ok(docsPost, "Expected POST /documents/documents call");
    assert.ok(String(docsPost.body).includes("ui-idem-001"));

    await api.post("/medical-records/sign/vis-001", { signatureMethod: "AUTHENTICATED_SESSION" });
    const signPost = fetchCalls.find((c) => c.method === "POST" && c.url.endsWith("/medical-records/sign/vis-001"));
    assert.ok(signPost, "Expected POST /medical-records/sign/vis-001 call");

    await assert.rejects(
      () => api.get("/documents/documents/forbidden-check"),
      (err) => err?.response?.status === 403 && /RESTRICTED document/i.test(err.message),
    );
  });
});
