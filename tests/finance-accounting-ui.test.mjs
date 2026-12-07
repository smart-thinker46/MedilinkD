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

    if (rawUrl.includes("/finance-accounting/gl/journals/j-self/transition") && bodyText.includes("APPROVE")) {
      return new Response(
        JSON.stringify({ statusCode: 403, message: "Segregation of Duties: journal creator cannot approve their own journal entry." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/finance-accounting/gl/journals") && init.method === "POST" && bodyText.includes("CTRL_ACCT")) {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "Cannot post directly to summary control account 1000." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }
    if (rawUrl.includes("/finance-accounting/ap/invoices-register") && bodyText.includes("DUP-INV")) {
      return new Response(
        JSON.stringify({ statusCode: 409, message: "Duplicate supplier invoice DUP-INV for supplier sup-1." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, items: [], rows: [], totals: {}, summary: {} }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
}

describe("Medilink Desktop — Hospital Finance, Accounting, GL, Treasury & Budgeting UI", () => {
  let outDir;
  const fetchCalls = [];
  let AccountingView;
  let FinanceView;
  let FinanceJournalsView;
  let api;

  before(async () => {
    installBrowserShims(fetchCalls);
    outDir = fs.mkdtempSync(path.join(desktopRoot, ".tmp-fin-test-build-"));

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

    AccountingView = (await buildModule("src/views/AccountingView.tsx", "AccountingView.cjs")).default;
    FinanceView = (await buildModule("src/views/FinanceView.tsx", "FinanceView.cjs")).default;
    FinanceJournalsView = (await buildModule("src/views/FinanceJournalsView.tsx", "FinanceJournalsView.cjs")).default;
    api = (await buildModule("src/lib/api.ts", "api.cjs")).api;
  });

  after(() => {
    if (outDir && fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("renders AccountingView enterprise tabs for GL/COA/Periods, AP/AR/Billing Sync, Treasury, Budgets & Tax/Mappings", () => {
    const html = renderToStaticMarkup(React.createElement(AccountingView));
    assert.match(html, /Financial Accounting/);
    assert.match(html, /Overview &amp; Statements/);
    assert.match(html, /Enterprise GL, COA &amp; Periods/);
    assert.match(html, /AP 3-Way Match, AR &amp; Billing Sync/);
    assert.match(html, /Treasury, Bank Rec &amp; Petty Cash/);
    assert.match(html, /Expenses &amp; Enterprise Budgets/);
    assert.match(html, /Config, Tax, Mappings &amp; Integrations/);

    const finHtml = renderToStaticMarkup(React.createElement(FinanceView));
    assert.match(finHtml, /Finance &amp; Accounting/);

    const jrnHtml = renderToStaticMarkup(React.createElement(FinanceJournalsView));
    assert.match(jrnHtml, /Journal Entries &amp; Statements/);
  });

  it("verifies Desktop api client contracts & 403/409 SoD, Control Account & Duplicate Invoice errors", async () => {
    fetchCalls.length = 0;

    await api.get("/finance-accounting/config");
    await api.get("/finance-accounting/coa");
    await api.get("/finance-accounting/gl/trial-balance");
    await api.get("/finance-accounting/billing-sync/reconcile");
    await api.post("/finance-accounting/billing-sync/post", { eventType: "INVOICE_ISSUED", sourceRecordId: "bill-1", amount: 5000 });
    await api.post("/finance-accounting/ap/invoices-register", { supplierId: "sup-1", invoiceNumber: "INV-1", totalAmount: 1000 });
    await api.post("/finance-accounting/expenses", { category: "UTILITIES", costCenterCode: "GENERAL", payeeName: "KPLC", amount: 500, description: "Power" });
    await api.post("/finance-accounting/enterprise-budgets", { budgetName: "FY26 Op", budgetAmount: 100000 });
    await api.get("/finance-accounting/integrations/inventory-valuation");
    await api.post("/finance-accounting/integrations/depreciation", { month: "2026-12" });
    await api.post("/finance-accounting/integrations/payroll-gl", { month: "December", year: 2026 });

    assert.ok(fetchCalls.some((c) => c.url.includes("/finance-accounting/gl/trial-balance") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/finance-accounting/billing-sync/reconcile") && c.method === "GET"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/finance-accounting/ap/invoices-register") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/finance-accounting/integrations/depreciation") && c.method === "POST"));
    assert.ok(fetchCalls.some((c) => c.url.includes("/finance-accounting/integrations/payroll-gl") && c.method === "POST"));

    await assert.rejects(
      () => api.post("/finance-accounting/gl/journals/j-self/transition", { action: "APPROVE" }),
      (err) => /Segregation of Duties/i.test(String(err?.response?.data?.message || err?.message)),
    );
    await assert.rejects(
      () => api.post("/finance-accounting/gl/journals", { description: "CTRL_ACCT" }),
      (err) => /summary control account/i.test(String(err?.response?.data?.message || err?.message)),
    );
    await assert.rejects(
      () => api.post("/finance-accounting/ap/invoices-register", { invoiceNumber: "DUP-INV" }),
      (err) => /Duplicate supplier invoice/i.test(String(err?.response?.data?.message || err?.message)),
    );
  });
});
