import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import esbuild from "esbuild";
import {
  decAdd,
  decLineTotal,
  decMul,
  decRound,
  decSub,
  decSum,
  formatMoneyExact,
  resolveDesktopCurrencyScale,
  validateMonetaryInput,
} from "../src/lib/decimalMoney.ts";

const require = createRequire(import.meta.url);
const DESKTOP_ROOT = path.resolve(import.meta.dirname, "..");

function loadTsxModule(relPath) {
  const entry = path.join(DESKTOP_ROOT, relPath);
  const outDir = fs.mkdtempSync(path.join(DESKTOP_ROOT, ".tmp-dt-finprec-"));
  const outfile = path.join(outDir, "bundle.cjs");
  try {
    esbuild.buildSync({
      entryPoints: [entry],
      outfile,
      bundle: true,
      platform: "node",
      format: "cjs",
      jsx: "automatic",
      external: ["react", "react-dom", "react/jsx-runtime"],
      loader: { ".css": "empty" },
    });
    return require(outfile);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
}

test("Desktop BigInt Decimal Engine eliminates IEEE-754 floating-point drift", () => {
  assert.equal(decAdd(0.1, 0.2), 0.3);
  assert.equal(decSub(1000.1, 999.9), 0.2);

  // Commercial HALF_UP: 1.005 rounds to 1.01 (never 1.00 as Math.round(1.005 * 100)/100 does)
  assert.equal(decRound("1.005", 2), 1.01);

  // 1000 * 0.01 repeated sum must stay exact
  const hundredCents = Array.from({ length: 1000 }, () => 0.01);
  assert.equal(decSum(hundredCents, 2), 10);

  // Line item with 3 x 33.33 and 10% discount
  assert.equal(decLineTotal(3, 33.33, 0, 2), 99.99);
  assert.equal(decLineTotal(2, 100.75, 10, 2), 181.35);

  // Currency-aware precision scaling
  assert.equal(resolveDesktopCurrencyScale("KES"), 2);
  assert.equal(resolveDesktopCurrencyScale("JPY"), 0);
  assert.equal(resolveDesktopCurrencyScale("BHD"), 3);
  assert.equal(decRound("1250.75", "JPY"), 1251);
  assert.equal(decRound("12.3455", "BHD"), 12.346);
  assert.equal(decMul("1.5", "8.3333", 4), 12.5);
});

test("Desktop currency display and input validation preserve fractional cents cleanly", () => {
  assert.equal(formatMoneyExact(1234.56, { prefix: "Ksh ", precision: 2 }), "Ksh 1,234.56");
  assert.equal(validateMonetaryInput("1,250.55"), 1250.55);
  assert.equal(validateMonetaryInput("-50", false), 0);
  assert.equal(validateMonetaryInput("-50", true), -50);
});

test("ReceiptPrinter templates render authoritative exact decimals without integer truncation", () => {
  const {
    buildClassicReceiptHtml,
    buildClinicalReceiptHtml,
    buildThermalReceiptHtml,
    formatKes,
    invoiceLineTotal,
  } = loadTsxModule("src/components/ReceiptPrinter.tsx");

  assert.equal(formatKes(100.75), "Ksh 100.75");
  assert.equal(formatKes(0.3), "Ksh 0.30");

  const invoice = {
    id: "bill-dec-1",
    invoiceNumber: "INV-20261213-0001",
    status: "PARTIALLY_PAID",
    subtotal: 100.3,
    taxAmount: 16.05,
    discountAmount: 0,
    totalAmount: 116.35,
    totalPaid: 50.15,
    balance: 66.2,
    patient: { firstName: "Jane", lastName: "Muthoni" },
    items: [
      { description: "Syringe", quantity: 1, unitPrice: 0.1 },
      { description: "Gloves", quantity: 2, unitPrice: 50.1 },
    ],
    payments: [{ method: "MPESA", amount: 50.15, createdAt: "2026-12-13T10:00:00Z" }],
  };
  const facility = { name: "Medilink Teaching Hospital", mflCode: "MFL-9001" };

  assert.equal(invoiceLineTotal(invoice.items[0]), 0.1);
  assert.equal(invoiceLineTotal(invoice.items[1]), 100.2);

  for (const html of [
    buildClassicReceiptHtml(invoice, facility),
    buildThermalReceiptHtml(invoice, facility),
    buildClinicalReceiptHtml(invoice, facility),
  ]) {
    assert.match(html, /100\.30/);
    assert.match(html, /16\.05/);
    assert.match(html, /50\.15/);
    assert.match(html, /66\.20/);
  }
});
