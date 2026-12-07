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
    return new Response(JSON.stringify({ ok: true, items: [], summary: {}, departments: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };
}

describe("Medilink Desktop — Hospital Admin, Staff, Departments, Shifts & Workforce UI", () => {
  let outDir;
  const fetchCalls = [];
  let FacilitiesView;
  let HrView;
  let WorkforcePlanningView;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-wf-test-build-"));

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
    HrView = (await buildModule("src/views/HrView.tsx", "HrView.cjs")).default;
    WorkforcePlanningView = (await buildModule("src/views/WorkforcePlanningView.tsx", "WorkforcePlanningView.cjs")).default;
    api = (await buildModule("src/lib/api.ts", "api.cjs")).api;
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("renders FacilitiesView Organization & Department Hierarchy workspace", () => {
    const html = renderToStaticMarkup(React.createElement(FacilitiesView, { initialTab: "org" }));
    assert.match(html, /Hospital Administration &amp; Departments/);
    assert.match(html, /Department &amp; Clinical Unit Hierarchy/);
    assert.match(html, /New Department \/ Unit/);
  });

  it("renders HrView Staff Directory, Credentials, Privileges & Leave governance workspace", () => {
    const html = renderToStaticMarkup(React.createElement(HrView));
    assert.match(html, /Human Resources &amp; Staff Governance/);
    assert.match(html, /Staff Directory &amp; Profiles/);
    assert.match(html, /Credentials &amp; Clinical Privileges/);
    assert.match(html, /Hospital Staff Directory/);
  });

  it("renders WorkforcePlanningView Rosters, Shift Templates, Swaps, On-Call & Policy workspace", () => {
    const html = renderToStaticMarkup(React.createElement(WorkforcePlanningView));
    assert.match(html, /Workforce Planning &amp; Shift Rostering/);
    assert.match(html, /Department Rosters &amp; Publishing Lifecycle/);
    assert.match(html, /Shift Schedule &amp; Concurrency-Safe Staff Assignment/);
    assert.match(html, /New Roster/);
  });

  it("verifies Desktop api client contracts for staff governance, departments & workforce endpoints", async () => {
    fetchCalls.length = 0;
    await api.get("/facilities/current/departments", { params: { includeInactive: true } });
    await api.get("/staff/staff-1/profile");
    await api.post("/staff/staff-1/link-account", { tenantUserId: "user-1" });
    await api.post("/staff/privileges/check", { staffId: "staff-1", privilegeCode: "ICU_VENT" });
    await api.patch("/workforce-planning/shifts/sh-1/assign", { staffId: "staff-1" });
    await api.patch("/workforce-planning/rosters/ros-1/status", { status: "PUBLISHED" });
    await api.get("/workforce-planning/active-duty", { params: { departmentId: "dept-1" } });

    const deptCall = fetchCalls.find((c) => c.url.includes("/facilities/current/departments?"));
    assert.ok(deptCall, "Expected GET /facilities/current/departments");
    assert.ok(deptCall.url.includes("includeInactive=true"));

    const profileCall = fetchCalls.find((c) => c.url.includes("/staff/staff-1/profile"));
    assert.ok(profileCall && profileCall.method === "GET", "Expected GET /staff/staff-1/profile");

    const linkCall = fetchCalls.find((c) => c.url.includes("/staff/staff-1/link-account"));
    assert.ok(linkCall && linkCall.method === "POST");
    assert.ok(String(linkCall.body).includes("user-1"));

    const privCall = fetchCalls.find((c) => c.url.includes("/staff/privileges/check"));
    assert.ok(privCall && privCall.method === "POST");
    assert.ok(String(privCall.body).includes("ICU_VENT"));

    const assignCall = fetchCalls.find((c) => c.url.includes("/workforce-planning/shifts/sh-1/assign"));
    assert.ok(assignCall && assignCall.method === "PATCH");
    assert.ok(String(assignCall.body).includes("staff-1"));

    const rosterCall = fetchCalls.find((c) => c.url.includes("/workforce-planning/rosters/ros-1/status"));
    assert.ok(rosterCall && rosterCall.method === "PATCH");
    assert.ok(String(rosterCall.body).includes("PUBLISHED"));

    const dutyCall = fetchCalls.find((c) => c.url.includes("/workforce-planning/active-duty?"));
    assert.ok(dutyCall && dutyCall.url.includes("departmentId=dept-1"));
  });
});
