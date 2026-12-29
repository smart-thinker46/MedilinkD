import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { createRequire } from "node:module";
import esbuild from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const DESKTOP_ROOT = path.resolve(import.meta.dirname, "..");

function installBrowserShims() {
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
    sessionStorage: storage,
  };
  globalThis.localStorage = storage;
  globalThis.sessionStorage = storage;
  globalThis.document = {
    createElement: () => ({ click: () => {}, remove: () => {}, setAttribute: () => {} }),
    body: { appendChild: () => {} },
  };
  try {
    Object.defineProperty(globalThis, "navigator", {
      value: { userAgent: "MedilinkDesktopWorkspaceTest", onLine: true },
      configurable: true,
    });
  } catch {}
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ ok: true, items: [], tokens: [], data: [], rows: [], totals: {} }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
}

describe("Medilink Desktop — Unified Module Workspace Architecture & UX Redesign", () => {
  let outDir;

  before(() => {
    installBrowserShims();
    outDir = fs.mkdtempSync(path.join(DESKTOP_ROOT, ".tmp-ws-test-build-"));
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  const compileAndRequire = async (entryRel, outName) => {
    const outfile = path.join(outDir, outName);
    await esbuild.build({
      entryPoints: [path.join(DESKTOP_ROOT, entryRel)],
      bundle: true,
      platform: "node",
      format: "cjs",
      jsx: "automatic",
      outfile,
      external: ["react", "react-dom"],
    });
    return require(outfile);
  };

  it("maps every MODULE_CATALOG entry to a unique, structured internal workspace sidebar configuration", async () => {
    const catMod = await compileAndRequire("src/lib/moduleCatalog.ts", "moduleCatalog.cjs");
    const cfgMod = await compileAndRequire("src/modules/moduleWorkspaceConfig.ts", "moduleWorkspaceConfig.cjs");

    const catalog = catMod.MODULE_CATALOG;
    assert.ok(Array.isArray(catalog) && catalog.length >= 60, "Expected full MODULE_CATALOG entries");

    for (const mod of catalog) {
      const config = cfgMod.getModuleWorkspaceConfig(mod.id);
      assert.ok(config, `Missing workspace sidebar config for module ${mod.id} (${mod.name})`);
      assert.equal(config.moduleId, mod.id);
      assert.ok(config.items.length >= 1, `Module ${mod.id} must have >= 1 sidebar item`);
      const seenItemIds = new Set();
      for (const item of config.items) {
        assert.equal(seenItemIds.has(item.id), false, `Duplicate sidebar item ${item.id} in module ${mod.id}`);
        seenItemIds.add(item.id);
        assert.ok(item.group && item.label && item.icon);
      }
    }
  });

  it("renders ModuleWorkspaceFrame with grouped internal sidebar, breadcrumb, and role-filtered items", async () => {
    const harnessFile = path.join(outDir, "workspace-frame-harness.tsx");
    fs.writeFileSync(
      harnessFile,
      [
        `export { ModuleWorkspaceFrame } from ${JSON.stringify(path.join(DESKTOP_ROOT, "src/components/workspace/ModuleWorkspaceFrame.tsx"))};`,
        `export { useAppStore } from ${JSON.stringify(path.join(DESKTOP_ROOT, "src/store/appStore.ts"))};`,
      ].join("\n"),
    );
    const frameOut = path.join(outDir, "ModuleWorkspaceFrame.cjs");
    await esbuild.build({
      entryPoints: [harnessFile],
      bundle: true,
      platform: "node",
      format: "cjs",
      jsx: "automatic",
      outfile: frameOut,
      external: ["react", "react-dom"],
    });
    const frameMod = require(frameOut);

    // Non-admin role must hide adminOnly items in User & Security (moduleId 20)
    const nurseHtml = renderToStaticMarkup(
      React.createElement(
        frameMod.ModuleWorkspaceFrame,
        { moduleId: 20, userRole: "nurse" },
        React.createElement("div", null, "Mock Module Content"),
      ),
    );
    assert.match(nurseHtml, /ml-workspace-shell/);
    assert.match(nurseHtml, /ml-mod-sidebar/);
    assert.match(nurseHtml, /ml-workspace-main-wrap/);
    assert.match(nurseHtml, /User &amp; Security/);
    assert.equal(nurseHtml.includes("Create Staff User"), false, "Admin-only item must be hidden for non-admin roles");

    // Admin role sees adminOnly items in User & Security AND full Billing (moduleId 13) internal navigation
    const adminSecurityHtml = renderToStaticMarkup(
      React.createElement(
        frameMod.ModuleWorkspaceFrame,
        { moduleId: 20, userRole: "hospital_admin" },
        React.createElement("div", null, "Security Content"),
      ),
    );
    assert.equal(adminSecurityHtml.includes("Create Staff User"), true, "Admin-only item must be visible for admin roles");

    const billingHtml = renderToStaticMarkup(
      React.createElement(
        frameMod.ModuleWorkspaceFrame,
        { moduleId: 13, userRole: "hospital_admin" },
        React.createElement("div", null, "Billing Content"),
      ),
    );
    assert.match(billingHtml, /Invoices &amp; Balances/);
    assert.match(billingHtml, /Cashier Shift &amp; Drawer/);
    assert.match(billingHtml, /Financial Clearance/);
    assert.match(billingHtml, /Billing Content/);
  });

  it("renders inline workspace components without blocking modal backdrops when inline={true}", async () => {
    const orderMod = await compileAndRequire("src/components/layout/OrderInbox.tsx", "OrderInbox.cjs");
    const recMod = await compileAndRequire("src/components/layout/RecordDetailModal.tsx", "RecordDetailModal.cjs");
    const drawerMod = await compileAndRequire("src/components/layout/RecordDrawer.tsx", "RecordDrawer.cjs");

    const orderHtml = renderToStaticMarkup(
      React.createElement(orderMod.OrderInbox, { destinationModule: "LAB", onClose: () => {}, inline: true }),
    );
    assert.match(orderHtml, /ml-inline-panel/);
    assert.match(orderHtml, /Laboratory Order Worklist/);
    assert.match(orderHtml, /Routing: LABORATORY \+ LAB/);
    assert.match(orderHtml, /Back to Worklist/);
    assert.equal(orderHtml.includes("fixed inset-0"), false);

    const ipdOrderHtml = renderToStaticMarkup(
      React.createElement(orderMod.OrderInbox, { destinationModule: "IPD", onClose: () => {}, inline: true }),
    );
    assert.match(ipdOrderHtml, /Inpatient &amp; Ward Order Worklist/);
    assert.match(ipdOrderHtml, /Routing: INPATIENT \+ IPD \+ WARD/);
    assert.equal(ipdOrderHtml.includes("fixed inset-0"), false);

    const recordHtml = renderToStaticMarkup(
      React.createElement(recMod.RecordDetailModal, {
        inline: true,
        onClose: () => {},
        record: {
          moduleName: "Billing",
          tableName: "Invoices",
          primaryTitle: "INV-2026-001",
          recordId: "INV-2026-001",
          fields: [{ label: "Amount", value: "Ksh 1,500.00" }],
          actions: [],
          rawText: "INV-2026-001",
        },
      }),
    );
    assert.match(recordHtml, /ml-inspector-wrap/);
    assert.match(recordHtml, /is-inline/);
    assert.equal(recordHtml.includes("hmis-record-modal-backdrop"), false);

    const recDrawerHtml = renderToStaticMarkup(
      React.createElement(drawerMod.RecordDrawer, { inline: true, title: "Assets", record: { assetCode: "AST-01" }, onClose: () => {} }),
    );
    assert.match(recDrawerHtml, /is-inline/);
    assert.equal(recDrawerHtml.includes("module-patient-drawer-backdrop"), false);
  });

  it("renders redesigned high-traffic module views cleanly without native browser dialogs", async () => {
    for (const [viewPath, expectedText] of [
      ["src/views/BillingView.tsx", "Billing &amp; Payments"],
      ["src/views/LaboratoryView.tsx", "Lab Services Terminal"],
      ["src/views/PharmacyView.tsx", "Pharmacy Dispensing Desk"],
      ["src/views/RadiologyView.tsx", "RIS"],
      ["src/views/GovernanceView.tsx", "Governance &amp; Safety Controls"],
      ["src/views/MedicalDirectorView.tsx", "Medical Director Dashboard"],
      ["src/views/MessagingView.tsx", "Communication Centre"],
      ["src/views/TelemedicineView.tsx", "Telemedicine"],
    ]) {
      const mod = await compileAndRequire(viewPath, `${path.basename(viewPath, ".tsx")}.cjs`);
      const Comp = mod.default;
      const html = renderToStaticMarkup(React.createElement(Comp));
      assert.match(html, new RegExp(expectedText), `${viewPath} did not render expected heading`);

      const src = fs.readFileSync(path.join(DESKTOP_ROOT, viewPath), "utf8");
      assert.equal(
        /\bwindow\.(alert|confirm|prompt)\(|\balert\(/.test(src),
        false,
        `${viewPath} must use ConfirmDialogProvider instead of native browser dialogs`,
      );
    }

    const teleSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/views/TelemedicineView.tsx"), "utf8");
    assert.equal(teleSrc.includes("fixed inset-0"), false, "TelemedicineView must not wrap ModalShell in fixed inset-0 backdrop");
  });

  it("renders FormDialog and WorkspaceUi components with centered popup dialog and standardized cards", async () => {
    const formDialogMod = await compileAndRequire("src/components/workspace/FormDialog.tsx", "FormDialog.cjs");
    const uiMod = await compileAndRequire("src/components/workspace/WorkspaceUi.tsx", "WorkspaceUi.cjs");

    const dialogHtml = renderToStaticMarkup(
      React.createElement(
        formDialogMod.FormDialog,
        {
          open: true,
          onClose: () => {},
          title: "Record Vital Signs",
          subtitle: "Bedside observations",
          size: "lg",
          submitLabel: "Save Vitals",
          error: "Temperature is required.",
          onSubmit: () => {},
        },
        React.createElement("div", null, "Vitals Fields"),
      ),
    );
    assert.match(dialogHtml, /ml-form-dialog-backdrop/);
    assert.match(dialogHtml, /ml-form-dialog is-lg/);
    assert.match(dialogHtml, /ml-form-error/);
    assert.match(dialogHtml, /Record Vital Signs/);

    const statHtml = renderToStaticMarkup(
      React.createElement(
        "div",
        { className: "ml-stat-grid" },
        React.createElement(uiMod.WorkspaceStatCard, {
          label: "Assigned Patients",
          value: 14,
          onClick: () => {},
        }),
        React.createElement(uiMod.ActionOverflowMenu, {
          label: "More",
          items: [{ id: "orders", label: "Orders Worklist", onClick: () => {} }],
        }),
      ),
    );
    assert.match(statHtml, /ml-stat-card/);
    assert.match(statHtml, /Assigned Patients/);
    assert.match(statHtml, /ml-overflow-wrap/);
  });

  it("hides duplicate in-page tab strips inside ModuleWorkspaceFrame via useWorkspaceShell while syncing sidebar tabs", async () => {
    const frameMod = await compileAndRequire("src/components/workspace/ModuleWorkspaceFrame.tsx", "FrameDedupe.cjs");
    for (const [viewPath, moduleId, forbiddenTabClass] of [
      ["src/views/NursingView.tsx", 7, "nursing-tabs"],
      ["src/views/GovernanceView.tsx", 62, "governance-tabs"],
      ["src/views/InsuranceView.tsx", 14, "insurance-tabs"],
      ["src/views/EhrView.tsx", 6, "emr-tabs"],
      ["src/views/IctView.tsx", 41, "ict-tabs"],
    ]) {
      const mod = await compileAndRequire(viewPath, `${path.basename(viewPath, ".tsx")}-dedupe.cjs`);
      const html = renderToStaticMarkup(
        React.createElement(
          frameMod.ModuleWorkspaceFrame,
          { moduleId, userRole: "hospital_admin" },
          React.createElement(mod.default),
        ),
      );
      assert.equal(
        html.includes(`class="${forbiddenTabClass}"`),
        false,
        `${viewPath} must hide redundant .${forbiddenTabClass} inside ModuleWorkspaceFrame`,
      );
    }
  });

  it("enforces zero native browser dialogs and popup FormDialog styling across Desktop src", () => {
    const srcRoot = path.join(DESKTOP_ROOT, "src");
    const walk = (dir, out = []) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.tsx?$/.test(entry.name)) out.push(full);
      }
      return out;
    };

    const offending = [];
    for (const file of walk(srcRoot)) {
      const rel = path.relative(srcRoot, file);
      if (rel === "components/workspace/ConfirmDialogProvider.tsx") continue;
      const lines = fs.readFileSync(file, "utf8").split("\n");
      lines.forEach((line, idx) => {
        if (/\bwindow\.(alert|confirm|prompt)\s*\(/.test(line)) {
          offending.push(`${rel}:${idx + 1}: ${line.trim()}`);
        } else if (/(^|[^A-Za-z0-9_$.])(alert|confirm|prompt)\s*\(/.test(line) && !/["'`][^"'`]*\b(alert|confirm|prompt)\s*\(/.test(line)) {
          offending.push(`${rel}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
    assert.deepEqual(offending, [], `Remaining native browser dialogs detected:\n${offending.join("\n")}`);

    const wsCss = fs.readFileSync(path.join(DESKTOP_ROOT, "src/styles/module-workspace.css"), "utf8");
    assert.match(wsCss, /\.ml-form-dialog-backdrop/);
    assert.match(wsCss, /\.ml-form-dialog\s*\{/);
    assert.match(wsCss, /\.ml-stat-card/);
    assert.match(wsCss, /\.ml-overflow-menu/);
    assert.match(wsCss, /\.module-form-overlay/);
    assert.match(wsCss, /\.module-modal-backdrop/);
    assert.equal(wsCss.includes(".fixed.inset-0:not(.ml-confirm-backdrop)"), false, "Forms must remain centered popups, not stretched inside workspace");
  });

  it("validates Stage-3 WorkspaceUi error states, pagination, and clinical order alias routing + state transitions", async () => {
    const uiMod = await compileAndRequire("src/components/workspace/WorkspaceUi.tsx", "WorkspaceUiStage3.cjs");
    const apiClientMod = await compileAndRequire("src/lib/apiClient.ts", "apiClientStage3.cjs");
    const timelineMod = await compileAndRequire("src/components/orders/OrderTimelineDrawer.tsx", "OrderTimelineStage3.cjs");
    const placeholderMod = await compileAndRequire("src/components/layout/SimpleModulePlaceholder.tsx", "PlaceholderStage3.cjs");

    const errorStatHtml = renderToStaticMarkup(
      React.createElement(
        "div",
        null,
        React.createElement(uiMod.WorkspaceStatCard, { label: "Orders", value: 0, error: true }),
        React.createElement(uiMod.WorkspaceStatCard, { label: "Restricted Metric", value: 0, denied: true }),
        React.createElement(uiMod.WorkspaceErrorBanner, {
          title: "Backend Error",
          message: "HTTP 502 from clinical API",
          onRetry: () => {},
        }),
        React.createElement(uiMod.WorkspacePagination, {
          totalItems: 60,
          page: 2,
          pageSize: 25,
          onPageChange: () => {},
          onPageSizeChange: () => {},
          itemLabel: "orders",
        }),
      ),
    );
    assert.match(errorStatHtml, /Load failed/);
    assert.match(errorStatHtml, /Restricted/);
    assert.equal(errorStatHtml.includes("Unavailable"), false);
    assert.match(errorStatHtml, /ml-error-banner/);
    assert.match(errorStatHtml, /Retry/);
    assert.match(errorStatHtml, /Showing <strong>26–50<\/strong> of <strong>60<\/strong> orders/);

    assert.equal(apiClientMod.normalizeCanonicalOrderModule("IPD"), "INPATIENT");
    assert.equal(apiClientMod.normalizeCanonicalOrderModule("WARD"), "INPATIENT");
    assert.equal(apiClientMod.normalizeCanonicalOrderModule("LAB"), "LABORATORY");
    assert.deepEqual(apiClientMod.resolveOrderModuleAliases("INPATIENT"), ["INPATIENT", "IPD", "WARD"]);

    const prevFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () =>
        new Response(JSON.stringify({ message: "Forbidden by RBAC" }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        });
      const deniedRes = await apiClientMod.fetchClinicalOrders({ destinationModule: "INPATIENT" });
      assert.equal(deniedRes.denied, true);
      assert.equal(deniedRes.status, 403);
      assert.match(deniedRes.error, /Forbidden by RBAC/);
      assert.deepEqual(deniedRes.data, []);
    } finally {
      globalThis.fetch = prevFetch;
    }

    assert.ok(timelineMod.getAllowedOrderTransitions("ORDERED").includes("ACKNOWLEDGED"));
    assert.ok(timelineMod.getAllowedOrderTransitions("IN_PROGRESS").includes("COMPLETED"));
    assert.ok(timelineMod.getAllowedOrderTransitions("RESULT_REVIEWED").includes("REOPENED"));

    const inlineTimelineHtml = renderToStaticMarkup(
      React.createElement(timelineMod.OrderTimelineDrawer, {
        inline: true,
        isOpen: true,
        onClose: () => {},
        order: {
          id: "ord-100",
          orderNumber: "ORD-2026-0100",
          status: "ORDERED",
          priority: "STAT",
          orderType: "LABORATORY",
          sourceModule: "INPATIENT",
          destinationModule: "LABORATORY",
          clinicalIndication: "Rule out sepsis",
          patientName: "Jane Doe",
          items: [{ name: "Blood Culture", code: "LAB-BC" }],
        },
      }),
    );
    assert.match(inlineTimelineHtml, /Order #ORD-2026-0100/);
    assert.match(inlineTimelineHtml, /Acknowledge/);
    assert.match(inlineTimelineHtml, /Blood Culture/);
    assert.equal(inlineTimelineHtml.includes("fixed inset-0"), false);

    const placeholderErrHtml = renderToStaticMarkup(
      React.createElement(placeholderMod.SimpleModulePlaceholder, {
        title: "Inpatient Management",
        stats: [{ label: "Active Admissions", value: "Load failed" }],
        columns: [{ label: "Patient", key: "patient" }],
        rows: [],
        useProvidedStats: true,
        useProvidedRows: true,
        errorMessage: "Inpatient dashboard offline",
        onRetry: () => {},
      }),
    );
    assert.match(placeholderErrHtml, /Inpatient dashboard offline/);
    assert.match(placeholderErrHtml, /Retry/);
  });

  it("validates Stage-4 Patient ID Card, Duplicate Review, Patient Queue dialogs, clinical queue links, and Appointment form CSS overrides", async () => {
    const idCardMod = await compileAndRequire("src/components/patients/PatientIdCardDialog.tsx", "PatientIdCardStage4.cjs");
    const dupMod = await compileAndRequire("src/components/patients/DuplicateReviewDialog.tsx", "DuplicateReviewStage4.cjs");
    const queueMod = await compileAndRequire("src/components/queue/PatientQueueDialog.tsx", "PatientQueueStage4.cjs");
    const wsCfgMod = await compileAndRequire("src/modules/moduleWorkspaceConfig.ts", "WorkspaceCfgStage4.cjs");

    const idHtml = renderToStaticMarkup(
      React.createElement(idCardMod.PatientIdCardDialog, {
        open: true,
        onClose: () => {},
        patients: [{ id: "pat-1", name: "Alice Wanjiku", regNo: "MRN-001", phone: "0700000001" }],
        initialPatientId: "pat-1",
        facility: { name: "Medilink Demo Hospital" },
      }),
    );
    assert.match(idHtml, /Patient ID Card &amp; QR Code/);
    assert.match(idHtml, /Print \/ Save ID Card/);
    assert.match(idHtml, /Alice Wanjiku/);

    const dupHtml = renderToStaticMarkup(
      React.createElement(dupMod.DuplicateReviewDialog, {
        open: true,
        onClose: () => {},
        patients: [
          { id: "p-a", name: "John Kamau", regNo: "MRN-10", nationalId: "12345678", phone: "0711111111" },
          { id: "p-b", name: "John Kamau", regNo: "MRN-11", nationalId: "12345678", phone: "0711111111" },
        ],
      }),
    );
    assert.match(dupHtml, /Duplicate Patient Review &amp; Merge Comparison/);
    assert.match(dupHtml, /Rescan Duplicates/);

    const queueHtml = renderToStaticMarkup(
      React.createElement(queueMod.PatientQueueDialog, {
        open: true,
        onClose: () => {},
        sourceModule: "maternity",
        sourceLabel: "Maternity",
        defaultDestination: "MATERNITY",
        lockedPatient: { id: "pat-2", name: "Grace Achieng", mrn: "MRN-002" },
      }),
    );
    assert.match(queueHtml, /Queue Patient to Department/);
    assert.match(queueHtml, /Grace Achieng/);
    assert.match(queueHtml, /Destination Department/);
    assert.match(queueHtml, /Priority/);

    // Verify clinical modules expose canonical queue / waiting list links
    for (const [modId, label] of [
      [5, "Waiting List"],
      [12, "Waiting List"],
      [37, "Queue Patient"],
      [38, "Queue Patient"],
      [51, "Queue Patient"],
      [11, "Queue Patient"],
      [7, "Queue Patient"],
      [53, "Waiting List"],
    ]) {
      const cfg = wsCfgMod.getModuleWorkspaceConfig(modId);
      assert.ok(cfg, `Missing workspace config for module ${modId}`);
      assert.equal(
        cfg.items.some((item) => item.label === label),
        true,
        `Module ${modId} (${cfg.title}) must expose '${label}' in sidebar navigation`,
      );
    }

    const wsCss = fs.readFileSync(path.join(DESKTOP_ROOT, "src/styles/module-workspace.css"), "utf8");
    assert.match(wsCss, /\.ml-license-gate/);
    assert.match(wsCss, /\.ml-orders-filter-bar/);
    assert.match(wsCss, /\.ml-form-section/);
    assert.match(wsCss, /\.ml-btn-success/);
    assert.match(wsCss, /\.ml-idcard-cr80/);
    assert.match(wsCss, /\.ml-dup-compare-table/);
  });

  it("validates PatientWorkspacePopups, migrated EMR/clinical forms, Emergency sidebar, and Appointment/OrderWorklist CSS", async () => {
    const popupsMod = await compileAndRequire("src/components/patients/PatientWorkspacePopups.tsx", "PatientWorkspacePopups.cjs");
    const specialtyMod = await compileAndRequire("src/components/clinical/SpecialtyFormPanel.tsx", "SpecialtyFormPanel.cjs");
    const admMod = await compileAndRequire("src/components/clinical/AdmissionForm.tsx", "AdmissionForm.cjs");
    const labMod = await compileAndRequire("src/components/clinical/LabRequestForm.tsx", "LabRequestForm.cjs");
    const notesMod = await compileAndRequire("src/components/clinical/ClinicalNotesForm.tsx", "ClinicalNotesForm.cjs");
    const rxMod = await compileAndRequire("src/components/clinical/PrescriptionForm.tsx", "PrescriptionForm.cjs");
    const wsCfgMod = await compileAndRequire("src/modules/moduleWorkspaceConfig.ts", "WorkspaceCfgFinal.cjs");

    const patients = [
      { id: "p-1", name: "Mary Wambui", regNo: "MRN-100", nationalId: "23456789", phone: "0722000001", gender: "Female" },
      { id: "p-2", name: "Mary Wambui", regNo: "MRN-101", nationalId: "23456789", phone: "0722000002", gender: "Female" },
    ];

    const monitorHtml = renderToStaticMarkup(
      React.createElement(popupsMod.PatientWorkspacePopups, {
        action: "monitor",
        onClose: () => {},
        patients,
        monitoredQueue: [{ patient: patients[0], queueModule: "OPD", priority: "URGENT" }],
        vulnerabilityOptions: ["Fall Risk", "Elderly Care"],
        primaryId: "p-1",
        onPrimaryIdChange: () => {},
        secondaryId: "",
        onSecondaryIdChange: () => {},
        selectedFlags: [],
        onFlagsChange: () => {},
        photoUrl: "",
        onPhotoUrlChange: () => {},
        statusMessage: "",
        onSubmitLegacyAction: async () => {},
        onPatientsChanged: async () => {},
      }),
    );
    assert.match(monitorHtml, /Monitor Patient Queue/);
    assert.match(monitorHtml, /Mary Wambui/);
    assert.match(monitorHtml, /URGENT/);
    assert.match(monitorHtml, /Open Queue/);

    const mergeHtml = renderToStaticMarkup(
      React.createElement(popupsMod.PatientWorkspacePopups, {
        action: "merge",
        onClose: () => {},
        patients,
        monitoredQueue: [],
        vulnerabilityOptions: ["Fall Risk"],
        primaryId: "p-1",
        onPrimaryIdChange: () => {},
        secondaryId: "p-2",
        onSecondaryIdChange: () => {},
        selectedFlags: [],
        onFlagsChange: () => {},
        photoUrl: "",
        onPhotoUrlChange: () => {},
        statusMessage: "",
        onSubmitLegacyAction: async () => {},
        onPatientsChanged: async () => {},
      }),
    );
    assert.match(mergeHtml, /Identity Comparison Matrix/);
    assert.match(mergeHtml, /Execute Patient Merge/);

    const docsHtml = renderToStaticMarkup(
      React.createElement(popupsMod.PatientWorkspacePopups, {
        action: "documents",
        onClose: () => {},
        patients,
        monitoredQueue: [],
        vulnerabilityOptions: [],
        primaryId: "p-1",
        onPrimaryIdChange: () => {},
        secondaryId: "",
        onSecondaryIdChange: () => {},
        selectedFlags: [],
        onFlagsChange: () => {},
        photoUrl: "",
        onPhotoUrlChange: () => {},
        statusMessage: "",
        onSubmitLegacyAction: async () => {},
        onPatientsChanged: async () => {},
      }),
    );
    assert.match(docsHtml, /Binary File/);
    assert.match(docsHtml, /type="file"/);

    // Migrated EMR & clinical forms use shared .ml-form-section & .ml-btn primitives
    for (const el of [
      React.createElement(specialtyMod.SpecialtyFormPanel, {
        templates: [{ id: "t1", specialty: "OPD", title: "General Consult", fields: [{ key: "cc", label: "Chief Complaint", type: "text", required: true }] }],
        selectedTemplateId: "t1",
        values: {},
        onSelectTemplate: () => {},
        onChange: () => {},
        onSubmit: () => {},
      }),
      React.createElement(admMod.AdmissionForm, { visitId: "v1", patientId: "p-1" }),
      React.createElement(labMod.LabRequestForm, { visitId: "v1", patientId: "p-1" }),
      React.createElement(notesMod.ClinicalNotesForm, { visitId: "v1" }),
      React.createElement(rxMod.PrescriptionForm, { visitId: "v1", patientId: "p-1" }),
    ]) {
      const html = renderToStaticMarkup(el);
      assert.match(html, /ml-form-section/);
      assert.match(html, /ml-form-input/);
      assert.match(html, /ml-btn ml-btn-primary/);
    }

    // Emergency sidebar includes organized clinical & operational destinations
    const edCfg = wsCfgMod.getModuleWorkspaceConfig(25);
    assert.ok(edCfg);
    for (const expected of ["Bay Tracker Board", "Emergency Arrival", "Triage & Vitals", "Clinical Note", "Orders Worklist", "ED Rules & SLA", "Waiting List"]) {
      assert.equal(edCfg.items.some((i) => i.label === expected), true, `Emergency missing '${expected}'`);
    }

    const wsCss = fs.readFileSync(path.join(DESKTOP_ROOT, "src/styles/module-workspace.css"), "utf8");
    assert.match(wsCss, /\.appointment-mode-slots \.appointment-form-body > div/);
    assert.match(wsCss, /\.appointment-mode-cancel \.appointment-form-body > div/);
    assert.match(wsCss, /\.ml-orders-split/);
  });

  it("imports design tokens, workspace CSS, and ConfirmDialogProvider at application entry", () => {
    const mainSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/main.tsx"), "utf8");
    assert.match(mainSrc, /design-tokens\.css/);
    assert.match(mainSrc, /module-workspace\.css/);
    assert.match(mainSrc, /ConfirmDialogProvider/);
    assert.equal(fs.existsSync(path.join(DESKTOP_ROOT, "src/styles/design-tokens.css")), true);
    assert.equal(fs.existsSync(path.join(DESKTOP_ROOT, "src/styles/module-workspace.css")), true);
  });

  it("renders QueuePublicDisplayBoard with active tokens, privacy masking, empty state, and real-time queue wiring", async () => {
    const { QueuePublicDisplayBoard } = await compileAndRequire(
      "src/components/queue/QueuePublicDisplayBoard.tsx",
      "queuePublicDisplayBoard.cjs",
    );

    const activeHtml = renderToStaticMarkup(
      React.createElement(QueuePublicDisplayBoard, {
        open: true,
        onClose: () => {},
        selectedDept: "OPD",
        onDeptChange: () => {},
        voiceLang: "en",
        onVoiceLangChange: () => {},
        voiceEnabled: true,
        onToggleVoice: () => {},
        queueBoard: {
          lastCalled: {
            tokenNumber: "OPD-014",
            patientName: "Jane Confidential",
            priority: "URGENT",
            room: "Consultation Room 2",
          },
          nextTokens: [
            {
              tokenNumber: "OPD-015",
              patientName: "John Secret",
              priority: "EMERGENCY",
              estimatedWaitMinutes: 3,
            },
            {
              tokenNumber: "OPD-016",
              patientName: "Alice Hidden",
              priority: "NORMAL",
              estimatedWaitMinutes: 12,
            },
          ],
          recentCalls: [
            {
              tokenNumber: "OPD-013",
              counterId: "Consultation Room 1",
            },
          ],
        },
        queueAnalytics: { avgWaitMin: 12 },
        queueRows: [
          {
            id: "q-1",
            token: "OPD-014",
            status: "CALLED",
            estimatedWait: 5,
            serviceType: "OPD",
            priority: "URGENT",
            room: "Consultation Room 2",
          },
          {
            id: "q-2",
            token: "OPD-015",
            status: "WAITING",
            estimatedWait: 3,
            serviceType: "OPD",
            priority: "EMERGENCY",
            room: "Triage Bay 1",
          },
          {
            id: "q-3",
            token: "OPD-016",
            status: "WAITING",
            estimatedWait: 12,
            serviceType: "OPD",
            priority: "NORMAL",
          },
        ],
        lastSyncedAt: new Date(),
        syncError: undefined,
        onRefresh: () => {},
      }),
    );

    assert.match(activeHtml, /data-qpd-theme="light"/);
    assert.match(activeHtml, /Switch display to Dark Mode/);
    assert.match(activeHtml, /OPD-014/);
    assert.match(activeHtml, /Consultation Room 2/);
    assert.match(activeHtml, /OPD-015/);
    assert.match(activeHtml, /OPD-016/);
    assert.match(activeHtml, /URGENT/);
    assert.match(activeHtml, /EMERGENCY/);
    assert.equal(activeHtml.includes("Jane Confidential"), false);
    assert.equal(activeHtml.includes("John Secret"), false);
    assert.equal(activeHtml.includes("Alice Hidden"), false);

    const emptyHtml = renderToStaticMarkup(
      React.createElement(QueuePublicDisplayBoard, {
        open: true,
        onClose: () => {},
        selectedDept: "OPD",
        onDeptChange: () => {},
        voiceLang: "en",
        onVoiceLangChange: () => {},
        voiceEnabled: false,
        onToggleVoice: () => {},
        queueBoard: null,
        queueAnalytics: { avgWaitMin: 15 },
        queueRows: [],
        lastSyncedAt: new Date(),
        syncError: undefined,
        onRefresh: () => {},
      }),
    );

    assert.match(emptyHtml, /No patients currently waiting/);

    const cssSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/styles/module-workspace.css"), "utf8");
    assert.match(cssSrc, /\.qpd-overlay\s*\{/);
    assert.match(cssSrc, /\.qpd-overlay\[data-qpd-theme="dark"\]\s*\{/);
    assert.match(cssSrc, /\.qpd-grid\s*\{/);

    const queueViewSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/views/QueueManagementView.tsx"), "utf8");
    assert.match(queueViewSrc, /4000/);
    assert.match(queueViewSrc, /hmis:patient-queued/);
    assert.match(queueViewSrc, /callRowToken/);
  });

  it("renders OpdWorkflowFormsModal using PatientRegistrationForm prf-* design across all 6 OPD forms", async () => {
    const { OpdWorkflowFormsModal, OPD_FORM_STAGES } = await compileAndRequire(
      "src/components/opd/OpdWorkflowFormsModal.tsx",
      "opdWorkflowFormsModal.cjs",
    );

    assert.equal(OPD_FORM_STAGES.length, 6);

    const baseProps = {
      onClose: () => {},
      onStageChange: () => {},
      activeToken: {
        patientId: "pat-1",
        patientName: "Grace Wanjiku",
        tokenNumber: "OPD-009",
        status: "IN_SERVICE",
        doctorName: "Dr. Mutua",
      },
      patientName: "Grace Wanjiku",
      saving: false,
      queuePatientId: "pat-1",
      onQueuePatientIdChange: () => {},
      queueDestination: "LABORATORY",
      onQueueDestinationChange: () => {},
      queuePriority: "NORMAL",
      onQueuePriorityChange: () => {},
      queueLane: "GENERAL",
      onQueueLaneChange: () => {},
      queueNotes: "",
      onQueueNotesChange: () => {},
      queueCandidates: [{ patientId: "pat-1", patientName: "Grace Wanjiku", tokenNumber: "OPD-009" }],
      queueDestinations: [{ label: "Laboratory", departmentId: "LABORATORY" }],
      patientDisplayFn: (r) => r.patientName || "Unknown",
      onSubmitQueue: () => {},
      tokens: [{ tokenId: "t-1", patientId: "pat-1", patientName: "Grace Wanjiku", tokenNumber: "OPD-009", status: "IN_SERVICE" }],
      waitingTokens: [{ tokenId: "t-1", patientId: "pat-1", patientName: "Grace Wanjiku", tokenNumber: "OPD-009", status: "IN_SERVICE" }],
      waitingCheckInDate: "2026-12-23",
      onWaitingCheckInDateChange: () => {},
      waitingSearch: "",
      onWaitingSearchChange: () => {},
      onRefreshWaiting: () => {},
      onSelectWaitingToken: () => {},
      onCheckInWaiting: () => {},
      onCheckOutWaiting: () => {},
      triageForm: {
        chief_complaint: "Fever",
        triage_level: "2-Urgent",
        temperature_c: "38.4",
        pulse_bpm: "96",
        blood_pressure: "118/76",
        respiratory_rate: "20",
        spo2: "97",
        weight_kg: "64",
        height_cm: "166",
        pain_score: "4",
        gcs_total: "15",
        blood_glucose_mmol_l: "5.4",
        pregnancy_status: "Pregnant",
        weeks_gestation: "24",
        allergies_confirmed: "true",
        clinical_observations: "",
      },
      onTriageFieldChange: () => {},
      onSubmitTriage: () => {},
      patientContext: { firstName: "Grace", lastName: "Wanjiku", patientCode: "MRN-109", bloodGroup: "O+", allergies: "Penicillin" },
      consultForm: {
        chief_complaint: "3-day fever",
        history: "3-day fever",
        pastMedicalHistory: "",
        surgicalHistory: "",
        medicationHistory: "",
        allergies: "Penicillin",
        familyHistory: "",
        socialHistory: "",
        systemsReview: "",
        examination: "Alert, febrile",
        assessment: "R50.9 Fever",
        additional_diagnoses: "Viral syndrome",
        plan: "CBC and antipyretic",
        prescription: "",
        labTestName: "CBC",
        radiologyTestName: "",
        followUpInstructions: "",
        clinicalJustification: "",
        disposition: "Discharge home",
      },
      onConsultFieldChange: () => {},
      orderFlags: { lab: true, radiology: false, pharmacy: false, followUp: false },
      onOrderFlagChange: () => {},
      icdSuggestions: [{ code: "R50.9", label: "Fever, unspecified" }],
      cdssWarning: "",
      readinessReport: null,
      showAddendumBox: false,
      onToggleAddendumBox: () => {},
      addendumText: "",
      onAddendumTextChange: () => {},
      onSubmitAddendum: () => {},
      onCheckReadiness: () => {},
      onSignEncounter: () => {},
      onSubmitConsultation: () => {},
      orderForm: {
        orderType: "LAB",
        destinationModule: "LABORATORY",
        priority: "URGENT",
        clinicalIndication: "Rule out infection",
        orderDetails: "Complete Blood Count",
      },
      onOrderFormChange: () => {},
      onSubmitOrder: () => {},
      referralForm: {
        referred_to_department: "SPECIALIST_CLINIC",
        referred_to_doctor: "Dr. Kilonzo",
        reason_for_referral: "Persistent pyrexia",
        urgency: "Urgent",
        clinical_summary: "Febrile 3 days",
        externalFacility: "",
      },
      onReferralFieldChange: () => {},
      onSubmitReferral: () => {},
    };

    for (const stage of ["queue", "waiting", "triage", "consultation", "orders", "referral"]) {
      const html = renderToStaticMarkup(
        React.createElement(OpdWorkflowFormsModal, { ...baseProps, modal: stage }),
      );
      assert.match(html, /prf-dialog-overlay/);
      assert.match(html, /prf-sheet/);
      assert.match(html, /prf-rail/);
      assert.match(html, /prf-steps/);
      assert.match(html, /prf-head/);
      assert.match(html, /prf-body/);
      assert.match(html, /prf-foot/);
      if (stage === "triage") {
        assert.match(html, /Weeks gestation/);
        assert.match(html, /Allergies status confirmed/);
      }
      if (stage === "consultation") {
        assert.match(html, /Additional \/ differential diagnoses/);
      }
    }
  });

  it("renders IpdWorkflowFormsModal using PatientRegistrationForm prf-* design across all 8 IPD forms", async () => {
    const { IpdWorkflowFormsModal, IPD_FORM_STAGES } = await compileAndRequire(
      "src/components/ipd/IpdWorkflowFormsModal.tsx",
      "ipdWorkflowFormsModal.cjs",
    );

    assert.equal(IPD_FORM_STAGES.length, 8);

    const baseProps = {
      onClose: () => {},
      onStageChange: () => {},
      saving: false,
      checkedInPatient: { patientId: "pat-ipd-1", patientName: "Peter Kamau", mrn: "MRN-301" },
      selectedAdmission: {
        id: "adm-1",
        patientId: "pat-ipd-1",
        patientName: "Peter Kamau",
        status: "ADMITTED",
        lengthOfStayDays: 3,
        admissionSeverity: "URGENT",
        allergies: "None",
        admittingClinician: "Dr. Njoroge",
        insuranceScheme: "SHA",
        currentBed: { bedNumber: "B-12", ward: { name: "Male Medical" } },
      },
      activeAdmissions: [
        {
          id: "adm-1",
          patientId: "pat-ipd-1",
          patientName: "Peter Kamau",
          currentBed: { bedNumber: "B-12", ward: { name: "Male Medical" } },
        },
      ],
      availableBeds: [{ id: "bed-1", wardName: "Male Medical", bedNumber: "B-14", bedType: "Standard" }],
      patientNameFn: (r) => r.patientName || "Unknown",
      admissionBedLabelFn: (r) => (r.currentBed ? `${r.currentBed.ward.name} - ${r.currentBed.bedNumber}` : "No bed"),
      losLabelFn: (d) => `${d}d 0h`,
      admissionForm: {
        admissionType: "ELECTIVE",
        admissionSource: "OPD",
        admissionSeverity: "ROUTINE",
        requiredCareLevel: "GENERAL_WARD",
        admittingClinician: "Dr. Njoroge",
        initialDiagnosis: "Pneumonia",
        admissionReason: "IV antibiotics",
        allergies: "None",
        insuranceScheme: "SHA",
        insurancePreAuth: "PA-9921",
        authorizationStatus: "APPROVED",
        expectedLengthOfStayDays: "4",
        expectedDischargeDate: "2026-12-27",
        initialDeposit: "5000",
        bedId: "bed-1",
        consentObtained: true,
        notes: "",
      },
      onAdmissionFieldChange: () => {},
      onSubmitAdmission: () => {},
      bedAllocationMode: "occupy",
      onBedAllocationModeChange: () => {},
      onSubmitAllocate: () => {},
      transferForm: { toBedId: "bed-1", reason: "Step-down", authorizedBy: "Dr. Njoroge" },
      onTransferFieldChange: () => {},
      onSubmitTransfer: () => {},
      chargeForm: { description: "Daily bed charge", quantity: "1", unitPrice: "3000", notes: "" },
      onChargeFieldChange: () => {},
      onSubmitCharge: () => {},
      queuePatientId: "pat-ipd-1",
      onQueuePatientIdChange: () => {},
      queueDestination: "NURSING",
      onQueueDestinationChange: () => {},
      queueDestinations: [{ label: "Nursing", departmentId: "NURSING" }],
      onSubmitQueue: () => {},
      onOpenWardWorkspace: () => {},
      dischargeForm: {
        finalDiagnosis: "Resolved pneumonia",
        dischargeSummary: "Completed IV course",
        outcome: "Improved",
        conditionAtDischarge: "Improved",
        dischargeMedications: "Amoxicillin 500mg TDS x 5d",
        followUpDate: "2026-12-30",
        followUpDoctor: "Dr. Njoroge",
        followUpInstructions: "Return if fever recurs",
        woundCareInstructions: "",
        dietaryInstructions: "",
        referringBackTo: "",
        forceDischarge: false,
      },
      onDischargeFieldChange: () => {},
      onSubmitDischarge: () => {},
    };

    for (const stage of ["admission", "allocate", "transfer", "chart", "charge", "queue", "discharge"]) {
      const html = renderToStaticMarkup(
        React.createElement(IpdWorkflowFormsModal, { ...baseProps, modal: stage }),
      );
      assert.match(html, /prf-dialog-overlay/);
      assert.match(html, /prf-sheet/);
      assert.match(html, /prf-rail/);
      assert.match(html, /prf-steps/);
      assert.match(html, /prf-head/);
      assert.match(html, /prf-body/);
      assert.match(html, /prf-foot/);
      if (stage === "admission") {
        assert.match(html, /Admission consent obtained/);
        assert.match(html, /Pre-authorisation ref/);
      }
      if (stage === "discharge") {
        assert.match(html, /Discharge medications/);
        assert.match(html, /Condition at discharge/);
      }
    }
  });

  it("renders redesigned OrderInbox and UnifiedOrdersWorklist across modules with live sync and Escape support", async () => {
    const { OrderInbox } = await compileAndRequire(
      "src/components/layout/OrderInbox.tsx",
      "orderInbox.cjs",
    );

    for (const mod of ["OPD", "INPATIENT", "LABORATORY", "RADIOLOGY", "PHARMACY", "NURSING", "EMERGENCY", "THEATRE", "BLOOD_BANK", "ICU"]) {
      const html = renderToStaticMarkup(
        React.createElement(OrderInbox, {
          destinationModule: mod,
          onClose: () => {},
        }),
      );
      assert.match(html, /ml-orders-backdrop/);
      assert.match(html, /ml-orders-modal-shell/);
      assert.match(html, /ml-orders-modal-head/);
      assert.match(html, /Order Worklist/);
      assert.match(html, /ml-orders-sync-pill/);
      assert.match(html, /ml-orders-split/);
    }

    const inboxSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/components/layout/OrderInbox.tsx"), "utf8");
    assert.match(inboxSrc, /Escape/);

    const worklistSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/components/orders/UnifiedOrdersWorklist.tsx"), "utf8");
    assert.match(worklistSrc, /fetchClinicalOrderById/);
    assert.match(worklistSrc, /RESULT_REVIEWED/);
    assert.match(worklistSrc, /15000/);
  });

  it("provides unified top-right popup notifications with tone detection and synthesized sound", async () => {
    const soundMod = await compileAndRequire(
      "src/lib/notificationSound.ts",
      "notificationSound.cjs",
    );

    assert.equal(soundMod.inferNotificationTone("module-toast is-success", "Patient saved successfully"), "success");
    assert.equal(soundMod.inferNotificationTone("module-toast", "Admission failed: missing diagnosis"), "error");
    assert.equal(soundMod.inferNotificationTone("module-notice-toast is-error", "Saved"), "error");
    assert.equal(soundMod.inferNotificationTone("module-notice-toast is-warning", "Check in required"), "warning");
    assert.equal(soundMod.inferNotificationTone("module-toast", "Please select a bed before transfer"), "warning");
    assert.equal(soundMod.inferNotificationTone("module-toast", "Calling token OPD-004"), "info");
    assert.equal(soundMod.isLoadingOnlyNotification("Loading inpatient module..."), true);
    assert.equal(soundMod.isLoadingOnlyNotification("Loading failed with HTTP 500"), false);

    soundMod.setNotificationSoundEnabled(false);
    assert.equal(soundMod.isNotificationSoundEnabled(), false);
    soundMod.setNotificationSoundEnabled(true);
    assert.equal(soundMod.isNotificationSoundEnabled(), true);

    const observerMod = await compileAndRequire(
      "src/components/workspace/NotificationSoundObserver.tsx",
      "notificationSoundObserver.cjs",
    );
    assert.match(observerMod.HMIS_TOAST_SELECTOR, /\.module-toast/);
    assert.match(observerMod.HMIS_TOAST_SELECTOR, /\.module-notice-toast/);
    assert.match(observerMod.HMIS_TOAST_SELECTOR, /\.patient-action-toast/);
    assert.match(observerMod.HMIS_TOAST_SELECTOR, /\.prf-toast\.show/);

    const mainSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/main.tsx"), "utf8");
    assert.match(mainSrc, /NotificationSoundObserver/);

    const cssSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/styles/module-workspace.css"), "utf8");
    assert.match(cssSrc, /top:\s*76px\s*!important/);
    assert.match(cssSrc, /right:\s*20px\s*!important/);
    assert.match(cssSrc, /z-index:\s*10050\s*!important/);
    assert.match(cssSrc, /@keyframes hmisToastSlideIn/);
    assert.match(cssSrc, /data-hmis-toast-tone="error"/);
    assert.match(cssSrc, /data-hmis-toast-tone="warning"/);
  });

  it("renders EmergencyWorkflowFormsModal using PatientRegistrationForm prf-* design across all 8 stages and 9 clinical tabs", async () => {
    const { EmergencyWorkflowFormsModal, EMERGENCY_FORM_STAGES } = await compileAndRequire(
      "src/components/emergency/EmergencyWorkflowFormsModal.tsx",
      "emergencyWorkflowFormsModal.cjs",
    );

    assert.equal(EMERGENCY_FORM_STAGES.length, 8);

    const baseProps = {
      onClose: () => {},
      onStageChange: () => {},
      selectedCase: {
        id: "er-case-1",
        patientId: "pat-er-1",
        patientName: "David Ochieng",
        patientCode: "ER-2026-009",
        triageLevel: "LEVEL_1",
        bedLocation: "RESUS_BAY_1",
      },
      edBays: [{ id: "RESUS_BAY_1", name: "Resus Bay 1 (Red)" }],
      registering: false,
      submittingAction: false,
      formData: {
        identityType: "REGISTERED",
        patientId: "pat-er-1",
        gender: "UNKNOWN",
        estimatedAge: "",
        unknownCategory: "",
        priority: "RED",
        triageSystem: "SATS",
        modeOfArrival: "AMBULANCE",
        initialBay: "RESUS_BAY_1",
        mechanismOfInjury: "RTA",
        chiefComplaint: "Chest pain",
        temperatureC: "36.8",
        pulseBpm: "110",
        bloodPressure: "90/60",
        spo2: "94",
        respiratoryRate: "24",
        painScore: "8",
        avpu: "Alert",
        gcsTotal: "14",
        notes: "",
      },
      onFormDataChange: () => {},
      onSubmitRegister: () => {},
      resusSeconds: 125,
      resusTimerActive: true,
      onToggleResusTimer: () => {},
      resusEvents: [{ eventType: "CPR_CYCLE_START", elapsedTime: "02:05", rosc: false }],
      resusForm: { eventType: "DEFIBRILLATION", dose: "200J Biphasic", rhythm: "VF", rosc: false, notes: "" },
      onResusFormChange: () => {},
      onSubmitResus: () => {},
      traumaForm: {
        mechanism: "RTA_HIGH_SPEED",
        headAis: 2,
        faceAis: 0,
        chestAis: 3,
        abdomenAis: 0,
        extremitiesAis: 1,
        externalAis: 0,
        bloodLoss: "500 mL",
        policeStation: "Central",
        officerName: "Cpl. Mwangi",
        obNumber: "OB 42/2026",
        notes: "",
      },
      onTraumaFormChange: () => {},
      calculatedIss: 14,
      issSeverityLabel: { text: "Moderate", color: "#d97706" },
      onSubmitTrauma: () => {},
      statForm: {
        serviceType: "LABORATORY",
        testPreset: "ABG_LACTATE",
        orderDetails: "ABG + Lactate",
        clinicalNotes: "Hypotension",
      },
      onStatFormChange: () => {},
      onSubmitStatOrder: () => {},
      transferBay: "RESUS_BAY_1",
      onTransferBayChange: () => {},
      transferNotes: "",
      onTransferNotesChange: () => {},
      onSubmitBayTransfer: () => {},
      clinicalTab: "vitals",
      onClinicalTabChange: () => {},
      vitalObsForm: {
        systolicBp: "110",
        diastolicBp: "70",
        pulseRate: "98",
        respiratoryRate: "20",
        temperature: "37.0",
        oxygenSaturation: "96",
        gcs: "15",
        disabilityAvpu: "Alert",
        painScale: "4",
        revisedAcuity: "",
        notes: "",
      },
      onVitalObsFormChange: () => {},
      onSubmitVitalObs: () => {},
      clinicalNoteForm: { primarySurvey: "ABCDE ok", historyPresentIllness: "", physicalExam: "", workingDiagnosis: "ACS", plan: "", notes: "" },
      onClinicalNoteFormChange: () => {},
      onSubmitClinicalNote: () => {},
      medForm: { medicationName: "Aspirin", dose: "300mg", route: "PO", status: "ADMINISTERED", prescriptionId: "", allergiesChecked: true, isHighAlert: true, witnessNurseName: "Nurse Mary", reason: "" },
      onMedFormChange: () => {},
      onSubmitMedication: () => {},
      procForm: { procedureName: "IV Line", indication: "Fluids", findings: "Patent", complications: "None" },
      onProcFormChange: () => {},
      onSubmitProcedure: () => {},
      referralForm: { referralType: "INTERNAL_SPECIALIST", targetDepartment: "CARDIOLOGY", urgency: "STAT", reason: "STEMI" },
      onReferralFormChange: () => {},
      onSubmitReferral: () => {},
      handoverForm: { handoverType: "WARD_TRANSFER", receivingClinician: "Dr. Ali", situation: "ACS", background: "", assessment: "", recommendation: "" },
      onHandoverFormChange: () => {},
      onSubmitHandover: () => {},
      reconcileForm: { patientId: "pat-er-1", confirmOverwrite: false, notes: "" },
      onReconcileFormChange: () => {},
      onSubmitReconcile: () => {},
      billingForm: { serviceCode: "ED_CONSULT", serviceName: "ED Consult", amount: "2500", quantity: "1", description: "" },
      onBillingFormChange: () => {},
      onSubmitBilling: () => {},
      caseTimeline: [{ type: "TRIAGE", createdAt: "2026-12-23T10:00:00Z", data: { level: "LEVEL_1" } }],
      dispoForm: {
        outcome: "DISCHARGED",
        wardId: "",
        bedId: "",
        destinationWard: "Medical",
        responsibleClinician: "Dr. Ali",
        transferFacility: "",
        finalDiagnosis: "Stable",
        treatmentProvided: "Observed",
        returnPrecautions: "Return if pain recurs",
        lastKnownLocation: "",
        staffNotified: "",
        deathTime: "",
        pronouncingDoctor: "",
        notes: "",
      },
      onDispoFormChange: () => {},
      onSubmitDisposition: () => {},
      configForm: {
        level1ReassessmentMinutes: "15",
        level2ReassessmentMinutes: "30",
        level3ReassessmentMinutes: "60",
        level4ReassessmentMinutes: "120",
        level5ReassessmentMinutes: "240",
        referralEscalationSlaMinutes: "20",
      },
      onConfigFormChange: () => {},
      onSubmitConfig: () => {},
    };

    for (const stage of ["register", "resus", "trauma", "stat", "bay", "clinical", "disposition", "config"]) {
      const html = renderToStaticMarkup(
        React.createElement(EmergencyWorkflowFormsModal, { ...baseProps, modal: stage }),
      );
      assert.match(html, /prf-dialog-overlay/);
      assert.match(html, /prf-sheet/);
      assert.match(html, /prf-rail/);
      assert.match(html, /prf-steps/);
      assert.match(html, /prf-head/);
      assert.match(html, /prf-body/);
      assert.match(html, /prf-foot/);
    }

    for (const tab of ["vitals", "note", "meds", "proc", "referral", "handover", "reconcile", "billing", "timeline"]) {
      const html = renderToStaticMarkup(
        React.createElement(EmergencyWorkflowFormsModal, { ...baseProps, modal: "clinical", clinicalTab: tab }),
      );
      assert.match(html, /prf-tags/);
      if (tab === "meds") assert.match(html, /Witness nurse/);
      if (tab === "handover") assert.match(html, /Structured ISBAR handover/);
    }
  });
});
