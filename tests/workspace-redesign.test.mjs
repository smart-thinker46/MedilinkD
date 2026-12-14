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
    assert.match(orderHtml, /Back to Worklist/);
    assert.equal(orderHtml.includes("fixed inset-0"), false);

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

  it("enforces zero native browser dialogs and workspace-scoped modal docking across the entire Desktop src tree", () => {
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
    assert.match(wsCss, /\.ml-workspace-main-wrap\s+:is\(/);
    assert.match(wsCss, /\.module-form-overlay/);
    assert.match(wsCss, /\.module-modal-backdrop/);
    assert.match(wsCss, /\.fixed\.inset-0:not\(\.ml-confirm-backdrop\)/);
  });

  it("imports design tokens, workspace CSS, and ConfirmDialogProvider at application entry", () => {
    const mainSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/main.tsx"), "utf8");
    assert.match(mainSrc, /design-tokens\.css/);
    assert.match(mainSrc, /module-workspace\.css/);
    assert.match(mainSrc, /ConfirmDialogProvider/);
    assert.equal(fs.existsSync(path.join(DESKTOP_ROOT, "src/styles/design-tokens.css")), true);
    assert.equal(fs.existsSync(path.join(DESKTOP_ROOT, "src/styles/module-workspace.css")), true);
  });
});
