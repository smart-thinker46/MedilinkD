import React, { useState, useEffect } from "react";
import {
  Printer,
  FileText,
  Receipt,
  Download,
  X,
  CheckCircle2,
  Building2,
  Clock,
  Sparkles,
} from "lucide-react";
import "./ReceiptPrinter.css";

export type ReceiptTemplateKey = "classic" | "thermal" | "clinical";

export type FacilityInvoiceInfo = {
  name: string;
  location?: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
  taxPin?: string;
  mflCode?: string;
};

export type ReceiptTemplateDef = {
  key: ReceiptTemplateKey;
  name: string;
  badge: string;
  desc: string;
  icon: React.ReactNode;
};

export const RECEIPT_TEMPLATES: ReceiptTemplateDef[] = [
  {
    key: "classic",
    name: "Executive Classic",
    badge: "HMIS A4",
    desc: "Clean corporate layout with deep navy accents, dual metadata panels, and full payment ledger (Medilink-Frontend standard).",
    icon: <FileText size={16} />,
  },
  {
    key: "thermal",
    name: "Thermal Cash Slip",
    badge: "80mm POS",
    desc: "Compact counter slip formatted for 80mm thermal receipt printers with dashed dividers and barcode.",
    icon: <Receipt size={16} />,
  },
  {
    key: "clinical",
    name: "Modern Clinical",
    badge: "Medical Statement",
    desc: "Comprehensive clinical health statement with department categorization, insurance reconciliation, and official stamp.",
    icon: <Sparkles size={16} />,
  },
];

/* Helper utilities */
export const formatKes = (value: unknown): string => {
  const amount = Number(value || 0);
  return `Ksh ${amount.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
};

export const asNumber = (value: unknown): number => {
  const next = Number(value || 0);
  return Number.isFinite(next) ? next : 0;
};

export const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

export const invoiceNumber = (invoice: any): string =>
  String(invoice?.invoiceNumber || invoice?.id || "-");

export const patientName = (invoice: any): string =>
  `${invoice?.patient?.firstName || ""} ${invoice?.patient?.lastName || ""}`.trim() ||
  invoice?.patientName ||
  invoice?.patientId ||
  "Walk-in Patient";

export const invoiceLineTotal = (item: any): number =>
  asNumber(item?.total ?? item?.lineTotal ?? asNumber(item?.quantity) * asNumber(item?.unitPrice));

export const invoicePayments = (invoice: any): any[] => {
  if (Array.isArray(invoice?.payments)) return invoice.payments;
  if (Array.isArray(invoice?.receipts)) return invoice.receipts;
  return [];
};

/* -------------------------------------------------------------------------
   Template 1: Executive Classic (HMIS Standard A4 - Medilink-Frontend exact replicate)
   ------------------------------------------------------------------------- */
export const buildClassicReceiptHtml = (invoice: any, facility: FacilityInvoiceInfo): string => {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const payments = invoicePayments(invoice);
  const doctorName =
    `${invoice?.visit?.doctor?.firstName || ""} ${invoice?.visit?.doctor?.lastName || ""}`.trim() ||
    "-";
  const createdAt = invoice?.createdAt ? new Date(invoice.createdAt).toLocaleString() : "-";
  const logoMarkup = facility.logoUrl
    ? `<img src="${escapeHtml(facility.logoUrl)}" alt="${escapeHtml(facility.name)} logo" />`
    : `<div class="logo-fallback">${escapeHtml(facility.name.slice(0, 1) || "H")}</div>`;
  const itemRows = items.length
    ? items
        .map(
          (item: any, index: number) => `
            <tr>
              <td>${index + 1}</td>
              <td>
                <strong>${escapeHtml(item?.description || item?.serviceName || "Service")}</strong>
                <span>${escapeHtml(item?.chargeType || item?.type || invoice?.sourceModule || "-")}</span>
              </td>
              <td>${escapeHtml(asNumber(item?.quantity) || 1)}</td>
              <td>${escapeHtml(formatKes(item?.unitPrice))}</td>
              <td>${escapeHtml(formatKes(invoiceLineTotal(item)))}</td>
            </tr>
          `,
        )
        .join("")
    : `<tr><td colspan="5" class="empty">No line items recorded.</td></tr>`;
  const paymentRows = payments.length
    ? payments
        .map(
          (payment: any) => `
            <tr>
              <td>${escapeHtml(payment?.createdAt ? new Date(payment.createdAt).toLocaleString() : "-")}</td>
              <td>${escapeHtml(payment?.method || payment?.paymentMethod || "-")}</td>
              <td>${escapeHtml(payment?.transactionRef || payment?.reference || payment?.receiptNumber || "-")}</td>
              <td>${escapeHtml(formatKes(payment?.amount))}</td>
            </tr>
          `,
        )
        .join("")
    : `<tr><td colspan="4" class="empty">No payments posted.</td></tr>`;

  return `
    <main class="sheet classic-sheet">
      <section class="top">
        <div class="brand">
          ${logoMarkup}
          <div>
            <h1>${escapeHtml(facility.name)}</h1>
            <p class="muted">${escapeHtml(facility.location || "Kenya")}</p>
            <p class="muted">${escapeHtml([facility.phone, facility.email].filter(Boolean).join(" | "))}</p>
          </div>
        </div>
        <div class="stamp">
          <span>Patient Invoice & Receipt</span>
          <strong>${escapeHtml(invoiceNumber(invoice))}</strong>
          <p class="status ${String(invoice?.status || "").toLowerCase().includes("paid") ? "is-paid" : ""}">${escapeHtml(invoice?.status || "OPEN")}</p>
        </div>
      </section>

      <section class="grid">
        <article class="box">
          <h2>Bill To</h2>
          <dl>
            <div class="line"><dt>Patient</dt><dd>${escapeHtml(patientName(invoice))}</dd></div>
            <div class="line"><dt>Patient ID</dt><dd>${escapeHtml(invoice?.patientId || "-")}</dd></div>
            <div class="line"><dt>Visit Type</dt><dd>${escapeHtml(invoice?.visit?.visitType || invoice?.sourceModule || "-")}</dd></div>
            <div class="line"><dt>Doctor</dt><dd>${escapeHtml(doctorName)}</dd></div>
          </dl>
        </article>
        <article class="box">
          <h2>Invoice Details</h2>
          <dl>
            <div class="line"><dt>Invoice No.</dt><dd>${escapeHtml(invoiceNumber(invoice))}</dd></div>
            <div class="line"><dt>Created</dt><dd>${escapeHtml(createdAt)}</dd></div>
            <div class="line"><dt>Visit ID</dt><dd>${escapeHtml(invoice?.visit?.id || invoice?.visitId || "-")}</dd></div>
            <div class="line"><dt>Payment Status</dt><dd>${escapeHtml(invoice?.status || "-")}</dd></div>
          </dl>
        </article>
      </section>

      <table>
        <thead>
          <tr><th>#</th><th>Service / Item</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <section class="totals">
        <div class="row"><span>Subtotal</span><strong>${escapeHtml(formatKes(invoice?.subtotal ?? invoice?.totalAmount))}</strong></div>
        <div class="row"><span>Tax</span><strong>${escapeHtml(formatKes(invoice?.taxAmount))}</strong></div>
        <div class="row"><span>Discount</span><strong>${escapeHtml(formatKes(invoice?.discountAmount))}</strong></div>
        <div class="row"><span>Insurance Cover</span><strong>${escapeHtml(formatKes(invoice?.insuranceCover))}</strong></div>
        <div class="row"><span>Total Paid</span><strong>${escapeHtml(formatKes(invoice?.totalPaid))}</strong></div>
        <div class="row grand"><span>Outstanding</span><strong>${escapeHtml(formatKes(invoice?.outstanding ?? invoice?.balance))}</strong></div>
      </section>

      <h3 class="payments-title">Payments & Receipts</h3>
      <table>
        <thead><tr><th>Date</th><th>Method</th><th>Reference</th><th>Amount</th></tr></thead>
        <tbody>${paymentRows}</tbody>
      </table>

      <footer class="footer">
        This invoice was generated by Medilink HMIS. Please quote invoice number ${escapeHtml(invoiceNumber(invoice))} when making payment or requesting support.
      </footer>
    </main>
  `;
};

/* -------------------------------------------------------------------------
   Template 2: Thermal Cash Slip (80mm POS Roll)
   ------------------------------------------------------------------------- */
export const buildThermalReceiptHtml = (invoice: any, facility: FacilityInvoiceInfo): string => {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const payments = invoicePayments(invoice);
  const createdAt = invoice?.createdAt ? new Date(invoice.createdAt).toLocaleString() : new Date().toLocaleString();
  const subtotal = invoice?.subtotal ?? invoice?.totalAmount;
  const totalPaid = invoice?.totalPaid ?? 0;
  const outstanding = invoice?.outstanding ?? invoice?.balance ?? 0;

  const itemLines = items.length
    ? items
        .map(
          (item: any) => `
          <tr>
            <td style="padding: 3px 0; text-align: left; vertical-align: top;">
              <div>${escapeHtml(item?.description || item?.serviceName || "Service")}</div>
              <small style="color: #4b5563;">${escapeHtml(asNumber(item?.quantity) || 1)} x ${escapeHtml(formatKes(item?.unitPrice))}</small>
            </td>
            <td style="padding: 3px 0; text-align: right; vertical-align: top; font-weight: bold;">
              ${escapeHtml(formatKes(invoiceLineTotal(item)))}
            </td>
          </tr>
        `,
        )
        .join("")
    : `<tr><td colspan="2" style="text-align: center; color: #6b7280; padding: 6px 0;">No items</td></tr>`;

  const paymentLines = payments.length
    ? payments
        .map(
          (p: any) => `
          <div style="display: flex; justify-content: space-between; font-size: 11px; margin: 3px 0;">
            <span>${escapeHtml(p?.method || "CASH")} (${escapeHtml(p?.transactionRef || p?.reference || "-")}):</span>
            <strong>${escapeHtml(formatKes(p?.amount))}</strong>
          </div>
        `,
        )
        .join("")
    : `<div style="text-align: center; color: #6b7280; font-size: 10px;">Pending receipt settlement</div>`;

  return `
    <div class="thermal-sheet-wrapper">
      <main class="thermal-sheet">
        <header style="text-align: center;">
          <h2 style="margin: 0; font-size: 15px; font-weight: 900; text-transform: uppercase;">${escapeHtml(facility.name)}</h2>
          <p style="margin: 3px 0 0; font-size: 10px; color: #374151;">${escapeHtml(facility.location || "Kenya")}</p>
          <p style="margin: 1px 0 0; font-size: 10px; color: #374151;">${escapeHtml([facility.phone, facility.email].filter(Boolean).join(" | "))}</p>
        </header>

        <div style="border-top: 1px dashed #4b5563; margin: 10px 0;"></div>

        <div style="text-align: center; font-weight: 900; font-size: 12px; letter-spacing: 1px; text-transform: uppercase;">
          *** CASH & BILLING RECEIPT ***
        </div>

        <div style="border-top: 1px dashed #4b5563; margin: 8px 0;"></div>

        <section style="font-size: 11px;">
          <div style="display: flex; justify-content: space-between; margin: 2px 0;">
            <span style="color: #4b5563;">Receipt No:</span>
            <strong>${escapeHtml(invoiceNumber(invoice))}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 2px 0;">
            <span style="color: #4b5563;">Date & Time:</span>
            <span>${escapeHtml(createdAt)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 2px 0;">
            <span style="color: #4b5563;">Patient:</span>
            <strong>${escapeHtml(patientName(invoice))}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 2px 0;">
            <span style="color: #4b5563;">Patient ID:</span>
            <span>${escapeHtml(invoice?.patientId || "-")}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 2px 0;">
            <span style="color: #4b5563;">Department:</span>
            <span>${escapeHtml(invoice?.visit?.visitType || invoice?.sourceModule || "General")}</span>
          </div>
        </section>

        <div style="border-top: 1px dashed #4b5563; margin: 8px 0;"></div>

        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="border-bottom: 1px dashed #4b5563;">
              <th style="text-align: left; padding: 4px 0;">ITEM</th>
              <th style="text-align: right; padding: 4px 0;">AMOUNT</th>
            </tr>
          </thead>
          <tbody>${itemLines}</tbody>
        </table>

        <div style="border-top: 1px dashed #4b5563; margin: 8px 0;"></div>

        <section style="font-size: 11px;">
          <div style="display: flex; justify-content: space-between; margin: 2px 0;">
            <span>Subtotal:</span>
            <span>${escapeHtml(formatKes(subtotal))}</span>
          </div>
          ${asNumber(invoice?.taxAmount) > 0 ? `
          <div style="display: flex; justify-content: space-between; margin: 2px 0;">
            <span>VAT (16%):</span>
            <span>${escapeHtml(formatKes(invoice?.taxAmount))}</span>
          </div>` : ""}
          ${asNumber(invoice?.discountAmount) > 0 ? `
          <div style="display: flex; justify-content: space-between; margin: 2px 0; color: #15803d;">
            <span>Discount Waiver:</span>
            <span>-${escapeHtml(formatKes(invoice?.discountAmount))}</span>
          </div>` : ""}
          ${asNumber(invoice?.insuranceCover) > 0 ? `
          <div style="display: flex; justify-content: space-between; margin: 2px 0; color: #0369a1;">
            <span>SHA / Insurance Cover:</span>
            <span>-${escapeHtml(formatKes(invoice?.insuranceCover))}</span>
          </div>` : ""}
          
          <div style="display: flex; justify-content: space-between; margin: 6px 0 2px; padding-top: 4px; border-top: 1px solid #111827; font-weight: 900; font-size: 13px;">
            <span>TOTAL CHARGE:</span>
            <span>${escapeHtml(formatKes(subtotal))}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 2px 0; font-weight: 900; font-size: 13px; color: #166534;">
            <span>TOTAL PAID:</span>
            <span>${escapeHtml(formatKes(totalPaid))}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 2px 0; font-weight: 900; font-size: 12px; color: ${asNumber(outstanding) > 0 ? "#b91c1c" : "#166534"};">
            <span>BALANCE DUE:</span>
            <span>${escapeHtml(formatKes(outstanding))}</span>
          </div>
        </section>

        <div style="border-top: 1px dashed #4b5563; margin: 8px 0;"></div>

        <section>
          <div style="font-weight: bold; font-size: 10px; margin-bottom: 4px; text-transform: uppercase;">Settlement Breakdown:</div>
          ${paymentLines}
        </section>

        <div style="border-top: 1px dashed #4b5563; margin: 12px 0 8px;"></div>

        <div style="text-align: center; margin: 10px 0;">
          <div style="font-size: 20px; letter-spacing: 3px; font-weight: 900; font-family: monospace;">|||| | ||||| || |||| |||</div>
          <div style="font-size: 9px; letter-spacing: 1px; color: #4b5563;">*${escapeHtml(invoiceNumber(invoice))}*</div>
        </div>

        <footer style="text-align: center; font-size: 9.5px; color: #4b5563; margin-top: 10px; line-height: 1.4;">
          <div>*** THANK YOU FOR VISITING ***</div>
          <div>WISHING YOU QUICK RECOVERY</div>
          <div style="margin-top: 4px; font-size: 8.5px;">MEDILINK HMIS POS PRINT STATION</div>
        </footer>
      </main>
    </div>
  `;
};

/* -------------------------------------------------------------------------
   Template 3: Modern Clinical Statement (Medical Emerald / Teal A4)
   ------------------------------------------------------------------------- */
export const buildClinicalReceiptHtml = (invoice: any, facility: FacilityInvoiceInfo): string => {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const payments = invoicePayments(invoice);
  const doctorName =
    `${invoice?.visit?.doctor?.firstName || ""} ${invoice?.visit?.doctor?.lastName || ""}`.trim() ||
    "Attending Medical Officer";
  const createdAt = invoice?.createdAt ? new Date(invoice.createdAt).toLocaleString() : "-";
  const subtotal = invoice?.subtotal ?? invoice?.totalAmount;
  const totalPaid = invoice?.totalPaid ?? 0;
  const outstanding = invoice?.outstanding ?? invoice?.balance ?? 0;

  const itemRows = items.length
    ? items
        .map(
          (item: any, index: number) => `
            <tr>
              <td>${index + 1}</td>
              <td>
                <strong style="color: #0f172a;">${escapeHtml(item?.description || item?.serviceName || "Clinical Service")}</strong>
                <div style="margin-top: 2px; color: #64748b; font-size: 11px;">Code: ${escapeHtml(item?.code || item?.serviceCode || `CLI-${100 + index}`)}</div>
              </td>
              <td>
                <span class="clinical-cat-pill">${escapeHtml(item?.chargeType || item?.type || invoice?.sourceModule || "Clinical")}</span>
              </td>
              <td style="text-align: center;">${escapeHtml(asNumber(item?.quantity) || 1)}</td>
              <td style="text-align: right;">${escapeHtml(formatKes(item?.unitPrice))}</td>
              <td style="text-align: right; font-weight: 700; color: #0f766e;">${escapeHtml(formatKes(invoiceLineTotal(item)))}</td>
            </tr>
          `,
        )
        .join("")
    : `<tr><td colspan="6" class="empty">No clinical charge items recorded.</td></tr>`;

  const paymentRows = payments.length
    ? payments
        .map(
          (p: any) => `
            <tr>
              <td>${escapeHtml(p?.createdAt ? new Date(p.createdAt).toLocaleDateString() : "-")}</td>
              <td><strong>${escapeHtml(p?.method || "CASH")}</strong></td>
              <td>${escapeHtml(p?.transactionRef || p?.reference || p?.receiptNumber || "-")}</td>
              <td style="text-align: right; font-weight: 700; color: #166534;">${escapeHtml(formatKes(p?.amount))}</td>
            </tr>
          `,
        )
        .join("")
    : `<tr><td colspan="4" class="empty">No settlement records posted yet.</td></tr>`;

  return `
    <main class="sheet clinical-sheet">
      <header class="clinical-header">
        <div class="clinical-brand">
          <div class="clinical-crest">${escapeHtml(facility.name.slice(0, 1) || "M")}</div>
          <div>
            <h1 style="margin: 0; color: #0f172a; font-size: 22px; font-weight: 900;">${escapeHtml(facility.name)}</h1>
            <div class="clinical-tag">MOH / KMPDC ACCREDITED HEALTHCARE PROVIDER</div>
            <p style="margin: 4px 0 0; color: #64748b; font-size: 12px;">${escapeHtml(facility.location || "Kenya")} • ${escapeHtml([facility.phone, facility.email].filter(Boolean).join(" • "))}</p>
          </div>
        </div>
        <div class="clinical-stamp">
          <div class="clinical-doc-title">OFFICIAL CLINICAL RECEIPT & STATEMENT</div>
          <div class="clinical-doc-no">${escapeHtml(invoiceNumber(invoice))}</div>
          <span class="clinical-status-pill ${String(invoice?.status || "").toLowerCase().includes("paid") ? "is-paid" : ""}">${escapeHtml(invoice?.status || "OPEN")}</span>
        </div>
      </header>

      <section class="clinical-meta-grid">
        <div class="meta-col">
          <h4>Patient Demographics</h4>
          <dl>
            <div><dt>Patient Name</dt><dd>${escapeHtml(patientName(invoice))}</dd></div>
            <div><dt>Patient ID</dt><dd>${escapeHtml(invoice?.patientId || "-")}</dd></div>
            <div><dt>Contact</dt><dd>${escapeHtml(invoice?.patient?.phone || invoice?.patientPhone || "-")}</dd></div>
          </dl>
        </div>
        <div class="meta-col">
          <h4>Clinical Episode</h4>
          <dl>
            <div><dt>Attending Clinician</dt><dd>${escapeHtml(doctorName)}</dd></div>
            <div><dt>Department / Unit</dt><dd>${escapeHtml(invoice?.visit?.visitType || invoice?.sourceModule || "Outpatient")}</dd></div>
            <div><dt>Encounter Date</dt><dd>${escapeHtml(createdAt)}</dd></div>
          </dl>
        </div>
        <div class="meta-col">
          <h4>Account & Scheme</h4>
          <dl>
            <div><dt>Billing Scheme</dt><dd>${escapeHtml(invoice?.insuranceProvider || invoice?.scheme || "Cash / Self-Pay")}</dd></div>
            <div><dt>Visit Reference</dt><dd>${escapeHtml(invoice?.visit?.id || invoice?.visitId || "-")}</dd></div>
            <div><dt>Receipt Ref</dt><dd>${escapeHtml(invoiceNumber(invoice))}</dd></div>
          </dl>
        </div>
      </section>

      <table class="clinical-table">
        <thead>
          <tr>
            <th style="width: 32px;">#</th>
            <th>Clinical Service / Medication</th>
            <th>Category</th>
            <th style="text-align: center;">Qty</th>
            <th style="text-align: right;">Unit Rate</th>
            <th style="text-align: right;">Gross Charge</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <section class="clinical-bottom-grid">
        <article class="clinical-box">
          <h4>Payment & Remittance Ledger</h4>
          <table class="clinical-table sub-table">
            <thead>
              <tr><th>Date</th><th>Method</th><th>Channel Reference</th><th style="text-align: right;">Settled</th></tr>
            </thead>
            <tbody>${paymentRows}</tbody>
          </table>
          <div style="margin-top: 12px; display: flex; align-items: center; gap: 8px; font-size: 11px; color: #0f766e;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <span>Verified Medilink Secure Electronic Remittance</span>
          </div>
        </article>

        <article class="clinical-box totals-box">
          <h4>Financial Statement Summary</h4>
          <div class="summary-line"><span>Gross Hospital Charges:</span><strong>${escapeHtml(formatKes(subtotal))}</strong></div>
          <div class="summary-line"><span>Statutory VAT (16%):</span><strong>${escapeHtml(formatKes(invoice?.taxAmount))}</strong></div>
          <div class="summary-line" style="color: #15803d;"><span>Authorized Discount:</span><strong>-${escapeHtml(formatKes(invoice?.discountAmount))}</strong></div>
          <div class="summary-line" style="color: #0369a1;"><span>Insurance / SHA Cover:</span><strong>-${escapeHtml(formatKes(invoice?.insuranceCover))}</strong></div>
          <div class="summary-line" style="border-top: 1px solid #cbd5e1; padding-top: 6px; font-weight: 800;">
            <span>Total Settled to Date:</span>
            <strong style="color: #166534;">${escapeHtml(formatKes(totalPaid))}</strong>
          </div>
          <div class="summary-line grand-line">
            <span>Outstanding Balance:</span>
            <strong>${escapeHtml(formatKes(outstanding))}</strong>
          </div>
        </article>
      </section>

      <section class="clinical-auth-footer">
        <div class="clinical-stamp-box">
          <div class="seal-inner">
            <span>OFFICIAL HMIS</span>
            <strong>VALIDATED RECEIPT</strong>
            <small>${escapeHtml(new Date().toLocaleDateString())}</small>
          </div>
        </div>
        <div class="clinical-sign-box">
          <div class="sign-line"></div>
          <p>Authorized Cashier / Revenue Officer</p>
          <small>Medilink Electronic Healthcare Record System</small>
        </div>
      </section>

      <footer class="footer" style="margin-top: 20px; font-size: 10.5px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px;">
        Certified Patient Medical Receipt & Financial Statement • Valid for Tax Relief & Insurance Reimbursement under Kenyan Law.
      </footer>
    </main>
  `;
};

/* -------------------------------------------------------------------------
   Composite Print HTML with Interactive Switcher Toolbar & Auto-Print
   ------------------------------------------------------------------------- */
export const buildReceiptHtml = (
  invoice: any,
  facility: FacilityInvoiceInfo,
  template: ReceiptTemplateKey = "classic",
): string => {
  let contentHtml = "";
  if (template === "thermal") {
    contentHtml = buildThermalReceiptHtml(invoice, facility);
  } else if (template === "clinical") {
    contentHtml = buildClinicalReceiptHtml(invoice, facility);
  } else {
    contentHtml = buildClassicReceiptHtml(invoice, facility);
  }

  const isThermal = template === "thermal";

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Receipt ${escapeHtml(invoiceNumber(invoice))} - Medilink</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: #f1f5f9;
        color: #0f172a;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      /* Screen Print Toolbar (hidden during physical print) */
      .print-toolbar {
        position: sticky;
        top: 0;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 24px;
        background: #0f172a;
        color: #ffffff;
        box-shadow: 0 4px 16px rgba(0,0,0,0.25);
      }
      .toolbar-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .toolbar-title {
        font-size: 14px;
        font-weight: 800;
        letter-spacing: -0.01em;
      }
      .toolbar-subtitle {
        font-size: 11px;
        color: #94a3b8;
      }
      .template-switch-group {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #1e293b;
        padding: 4px;
        border-radius: 8px;
      }
      .template-switch-btn {
        padding: 6px 12px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: #cbd5e1;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .template-switch-btn:hover {
        background: #334155;
        color: #ffffff;
      }
      .template-switch-btn.active {
        background: #2563eb;
        color: #ffffff;
      }
      .toolbar-actions {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .btn-print {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border: 0;
        border-radius: 8px;
        background: #16a34a;
        color: #ffffff;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .btn-print:hover { background: #15803d; }
      .btn-close {
        padding: 8px 14px;
        border: 1px solid #475569;
        border-radius: 8px;
        background: transparent;
        color: #cbd5e1;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .btn-close:hover { background: #334155; }

      /* Sheet Styles */
      .sheet {
        width: 210mm;
        min-height: 297mm;
        margin: 20px auto;
        padding: 20mm 17mm;
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(0,0,0,0.08);
      }

      /* Classic Template Styles */
      .classic-sheet .top { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 18px; border-bottom: 3px solid #1e3a8a; }
      .classic-sheet .brand { display: flex; gap: 14px; align-items: flex-start; }
      .classic-sheet .brand img, .classic-sheet .logo-fallback { width: 74px; height: 74px; border: 1px solid #dbe4ef; border-radius: 14px; object-fit: contain; padding: 8px; }
      .classic-sheet .logo-fallback { display: grid; place-items: center; color: #fff; background: #16a34a; font-size: 28px; font-weight: 900; }
      .classic-sheet h1 { margin: 0; color: #0f172a; font-size: 24px; }
      .classic-sheet .muted { margin-top: 5px; color: #64748b; font-size: 12px; line-height: 1.5; }
      .classic-sheet .stamp { text-align: right; }
      .classic-sheet .stamp span { color: #1e3a8a; font-size: 12px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
      .classic-sheet .stamp strong { display: block; margin-top: 5px; color: #0f172a; font-size: 22px; }
      .classic-sheet .status { display: inline-block; margin-top: 8px; padding: 6px 10px; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 11px; font-weight: 800; }
      .classic-sheet .status.is-paid { background: #dcfce7; color: #166534; }
      .classic-sheet .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 22px; }
      .classic-sheet .box { border: 1px solid #dbe4ef; border-radius: 14px; padding: 14px; }
      .classic-sheet .box h2 { color: #1e3a8a; font-size: 13px; text-transform: uppercase; letter-spacing: .08em; margin: 0; }
      .classic-sheet dl { display: grid; gap: 9px; margin: 12px 0 0; }
      .classic-sheet .line { display: flex; justify-content: space-between; gap: 16px; border-bottom: 1px solid #f1f5f9; padding-bottom: 7px; }
      .classic-sheet dt { color: #64748b; font-size: 12px; }
      .classic-sheet dd { margin: 0; color: #0f172a; font-size: 12px; font-weight: 700; text-align: right; }
      .classic-sheet table { width: 100%; border-collapse: collapse; margin-top: 22px; }
      .classic-sheet th { background: #f8fafc; color: #475569; font-size: 11px; letter-spacing: .08em; text-align: left; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }
      .classic-sheet th, .classic-sheet td { padding: 11px 10px; font-size: 12px; vertical-align: top; }
      .classic-sheet td { border-bottom: 1px solid #e2e8f0; }
      .classic-sheet td strong { display: block; color: #0f172a; }
      .classic-sheet td span { display: block; margin-top: 3px; color: #64748b; font-size: 11px; }
      .classic-sheet .empty { color: #64748b; text-align: center; }
      .classic-sheet .totals { width: 46%; margin: 20px 0 0 auto; border: 1px solid #dbe4ef; border-radius: 14px; overflow: hidden; }
      .classic-sheet .totals .row { display: flex; justify-content: space-between; gap: 14px; padding: 10px 13px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
      .classic-sheet .totals .row:last-child { border-bottom: 0; }
      .classic-sheet .totals .grand { background: #0f172a; color: #fff; font-size: 14px; font-weight: 900; }
      .classic-sheet .payments-title { margin-top: 28px; color: #1e3a8a; font-size: 14px; }
      .classic-sheet .footer { margin-top: 30px; padding-top: 14px; border-top: 1px solid #dbe4ef; color: #64748b; font-size: 11px; line-height: 1.5; }

      /* Thermal Template Styles (80mm) */
      .thermal-sheet-wrapper {
        display: flex;
        justify-content: center;
        padding: 20px;
      }
      .thermal-sheet {
        width: 80mm;
        min-height: 120mm;
        background: #ffffff;
        padding: 16px 12px;
        box-shadow: 0 4px 18px rgba(0,0,0,0.1);
        font-family: 'Courier New', Courier, monospace, monospace;
        color: #111827;
      }

      /* Clinical Template Styles */
      .clinical-sheet .clinical-header { display: flex; justify-content: space-between; gap: 20px; padding-bottom: 18px; border-bottom: 3px solid #0f766e; }
      .clinical-sheet .clinical-brand { display: flex; align-items: flex-start; gap: 14px; }
      .clinical-sheet .clinical-crest { width: 66px; height: 66px; border-radius: 14px; background: linear-gradient(135deg, #0f766e, #14b8a6); color: #fff; display: grid; place-items: center; font-size: 26px; font-weight: 900; }
      .clinical-sheet .clinical-tag { display: inline-block; margin-top: 4px; padding: 2px 8px; border-radius: 4px; background: #f0fdfa; border: 1px solid #99f6e4; color: #0f766e; font-size: 9.5px; font-weight: 800; letter-spacing: 0.05em; }
      .clinical-sheet .clinical-stamp { text-align: right; }
      .clinical-sheet .clinical-doc-title { font-size: 11px; font-weight: 850; letter-spacing: 0.08em; color: #0f766e; text-transform: uppercase; }
      .clinical-sheet .clinical-doc-no { font-size: 20px; font-weight: 900; color: #0f172a; margin-top: 4px; }
      .clinical-sheet .clinical-status-pill { display: inline-block; margin-top: 6px; padding: 4px 10px; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 10.5px; font-weight: 800; text-transform: uppercase; }
      .clinical-sheet .clinical-status-pill.is-paid { background: #dcfce7; color: #166534; }
      .clinical-sheet .clinical-meta-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 20px; padding: 14px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; }
      .clinical-sheet .meta-col h4 { margin: 0 0 8px; color: #0f766e; font-size: 10.5px; font-weight: 850; text-transform: uppercase; letter-spacing: 0.08em; }
      .clinical-sheet .meta-col dl { display: grid; gap: 6px; margin: 0; }
      .clinical-sheet .meta-col dl div { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; }
      .clinical-sheet .meta-col dt { color: #64748b; }
      .clinical-sheet .meta-col dd { margin: 0; color: #0f172a; font-weight: 750; text-align: right; }
      .clinical-sheet .clinical-table { width: 100%; border-collapse: collapse; margin-top: 20px; border: 1px solid #ccfbf1; border-radius: 12px; overflow: hidden; }
      .clinical-sheet .clinical-table th { background: #f0fdfa; color: #0f766e; font-size: 10.5px; font-weight: 850; letter-spacing: 0.06em; text-transform: uppercase; padding: 10px 12px; border-bottom: 1px solid #99f6e4; text-align: left; }
      .clinical-sheet .clinical-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; font-size: 11.5px; }
      .clinical-sheet .clinical-cat-pill { display: inline-block; padding: 2px 6px; border-radius: 4px; background: #f1f5f9; color: #475569; font-size: 9.5px; font-weight: 700; text-transform: uppercase; }
      .clinical-sheet .clinical-bottom-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 18px; margin-top: 20px; }
      .clinical-sheet .clinical-box { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; background: #ffffff; }
      .clinical-sheet .clinical-box h4 { margin: 0 0 10px; color: #0f766e; font-size: 11px; font-weight: 850; text-transform: uppercase; letter-spacing: 0.08em; }
      .clinical-sheet .sub-table { margin-top: 0; border: 0; }
      .clinical-sheet .sub-table th { padding: 6px 8px; font-size: 9.5px; }
      .clinical-sheet .sub-table td { padding: 6px 8px; font-size: 10.5px; }
      .clinical-sheet .summary-line { display: flex; justify-content: space-between; padding: 6px 0; font-size: 11.5px; border-bottom: 1px solid #f8fafc; }
      .clinical-sheet .grand-line { border-top: 2px solid #0f766e; border-bottom: 0; padding-top: 8px; margin-top: 4px; font-size: 13px; font-weight: 900; color: #0f766e; }
      .clinical-sheet .clinical-auth-footer { margin-top: 22px; display: flex; justify-content: space-between; align-items: center; gap: 20px; padding-top: 14px; border-top: 1px solid #e2e8f0; }
      .clinical-sheet .clinical-stamp-box { display: inline-flex; align-items: center; justify-content: center; width: 140px; height: 60px; border: 2px dashed #0f766e; border-radius: 8px; background: #f0fdfa; text-align: center; }
      .clinical-sheet .seal-inner { color: #0f766e; font-size: 9px; font-weight: 850; text-transform: uppercase; display: flex; flex-direction: column; }
      .clinical-sheet .clinical-sign-box { text-align: right; }
      .clinical-sheet .sign-line { width: 180px; height: 1px; background: #94a3b8; margin: 0 0 4px auto; }
      .clinical-sheet .clinical-sign-box p { margin: 0; font-size: 11px; font-weight: 750; color: #0f172a; }
      .clinical-sheet .clinical-sign-box small { color: #64748b; font-size: 9.5px; }

      /* Print Specific Overrides */
      @media print {
        body { background: #ffffff !important; }
        .print-toolbar { display: none !important; }
        .sheet {
          margin: 0 !important;
          padding: 10mm !important;
          box-shadow: none !important;
          width: 100% !important;
          min-height: auto !important;
        }
        ${isThermal ? `
        @page {
          size: 80mm auto;
          margin: 0;
        }
        .thermal-sheet-wrapper {
          padding: 0 !important;
        }
        .thermal-sheet {
          width: 80mm !important;
          padding: 4mm !important;
          box-shadow: none !important;
          border: 0 !important;
        }
        ` : `
        @page {
          size: A4;
          margin: 10mm;
        }
        `}
      }
    </style>
  </head>
  <body>
    <div class="print-toolbar">
      <div class="toolbar-left">
        <div>
          <div class="toolbar-title">Medilink HMIS Print Station</div>
          <div class="toolbar-subtitle">Invoice & Receipt: ${escapeHtml(invoiceNumber(invoice))}</div>
        </div>
        <div class="template-switch-group">
          <button class="template-switch-btn ${template === "classic" ? "active" : ""}" onclick="reloadTemplate('classic')">
            📄 Classic (A4)
          </button>
          <button class="template-switch-btn ${template === "thermal" ? "active" : ""}" onclick="reloadTemplate('thermal')">
            🧾 Thermal (80mm)
          </button>
          <button class="template-switch-btn ${template === "clinical" ? "active" : ""}" onclick="reloadTemplate('clinical')">
            🏥 Clinical (A4)
          </button>
        </div>
      </div>
      <div class="toolbar-actions">
        <button class="btn-print" onclick="window.print()">🖨️ Print Now</button>
        <button class="btn-close" onclick="window.close()">✕ Close</button>
      </div>
    </div>

    ${contentHtml}

    <script>
      function reloadTemplate(t) {
        var url = new URL(window.location.href);
        url.searchParams.set('t', t);
        window.location.href = url.toString();
      }

      window.onload = function () {
        var params = new URLSearchParams(window.location.search);
        var autoPrint = params.get('autoprint');
        if (autoPrint !== '0') {
          setTimeout(function() {
            window.focus();
            window.print();
          }, 350);
        }
      };
    </script>
  </body>
</html>`;
};

/* -------------------------------------------------------------------------
   Popup Window Opener
   ------------------------------------------------------------------------- */
export const openReceiptPrintWindow = (
  invoice: any,
  facility: FacilityInvoiceInfo,
  template: ReceiptTemplateKey = "classic",
) => {
  const html = buildReceiptHtml(invoice, facility, template);
  const printWindow = window.open("", "_blank", "width=960,height=1100,menubar=no,toolbar=no");
  if (!printWindow) {
    window.print();
    return;
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};

/* -------------------------------------------------------------------------
   React Live Visual Preview Component
   ------------------------------------------------------------------------- */
export const ReceiptPreview: React.FC<{
  invoice: any;
  facility: FacilityInvoiceInfo;
  template: ReceiptTemplateKey;
}> = ({ invoice, facility, template }) => {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const payments = invoicePayments(invoice);
  const doctorName =
    `${invoice?.visit?.doctor?.firstName || ""} ${invoice?.visit?.doctor?.lastName || ""}`.trim() ||
    "-";
  const createdAt = invoice?.createdAt ? new Date(invoice.createdAt).toLocaleString() : "-";
  const subtotal = invoice?.subtotal ?? invoice?.totalAmount;
  const totalPaid = invoice?.totalPaid ?? 0;
  const outstanding = invoice?.outstanding ?? invoice?.balance ?? 0;

  if (template === "thermal") {
    return (
      <div className="receipt-thermal-wrapper">
        <div className="receipt-thermal-sheet">
          <div className="receipt-thermal-center">
            <h2 className="receipt-thermal-hname">{facility.name}</h2>
            <p className="receipt-thermal-contact">{facility.location || "Kenya"}</p>
            <p className="receipt-thermal-contact">{[facility.phone, facility.email].filter(Boolean).join(" | ")}</p>
          </div>

          <div className="receipt-thermal-divider" />
          <div className="receipt-thermal-title">*** CASH & BILLING RECEIPT ***</div>
          <div className="receipt-thermal-divider" />

          <div className="receipt-thermal-meta-row">
            <span>Receipt No:</span>
            <strong>{invoiceNumber(invoice)}</strong>
          </div>
          <div className="receipt-thermal-meta-row">
            <span>Date & Time:</span>
            <strong>{createdAt}</strong>
          </div>
          <div className="receipt-thermal-meta-row">
            <span>Patient:</span>
            <strong>{patientName(invoice)}</strong>
          </div>
          <div className="receipt-thermal-meta-row">
            <span>Patient ID:</span>
            <strong>{invoice?.patientId || "-"}</strong>
          </div>
          <div className="receipt-thermal-meta-row">
            <span>Department:</span>
            <strong>{invoice?.visit?.visitType || invoice?.sourceModule || "General"}</strong>
          </div>

          <div className="receipt-thermal-divider" />

          <table className="receipt-thermal-table">
            <thead>
              <tr>
                <th>Item</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.length ? (
                items.map((item: any, idx: number) => (
                  <tr key={idx}>
                    <td>
                      <div>{item?.description || item?.serviceName || "Service"}</div>
                      <small style={{ color: "#6b7280" }}>
                        {asNumber(item?.quantity) || 1} x {formatKes(item?.unitPrice)}
                      </small>
                    </td>
                    <td className="text-right">{formatKes(invoiceLineTotal(item))}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2} style={{ textAlign: "center", color: "#6b7280" }}>
                    No items
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="receipt-thermal-divider" />

          <div className="receipt-thermal-calc">
            <div className="receipt-thermal-calc-row">
              <span>Subtotal:</span>
              <strong>{formatKes(subtotal)}</strong>
            </div>
            {asNumber(invoice?.taxAmount) > 0 && (
              <div className="receipt-thermal-calc-row">
                <span>VAT (16%):</span>
                <strong>{formatKes(invoice?.taxAmount)}</strong>
              </div>
            )}
            {asNumber(invoice?.discountAmount) > 0 && (
              <div className="receipt-thermal-calc-row" style={{ color: "#16a34a" }}>
                <span>Discount:</span>
                <strong>-{formatKes(invoice?.discountAmount)}</strong>
              </div>
            )}
            {asNumber(invoice?.insuranceCover) > 0 && (
              <div className="receipt-thermal-calc-row" style={{ color: "#2563eb" }}>
                <span>Insurance Cover:</span>
                <strong>-{formatKes(invoice?.insuranceCover)}</strong>
              </div>
            )}
            <div className="receipt-thermal-calc-row is-total">
              <span>TOTAL CHARGES:</span>
              <strong>{formatKes(subtotal)}</strong>
            </div>
            <div className="receipt-thermal-calc-row" style={{ fontWeight: "bold", color: "#166534" }}>
              <span>TOTAL PAID:</span>
              <strong>{formatKes(totalPaid)}</strong>
            </div>
            <div
              className="receipt-thermal-calc-row is-grand"
              style={{ color: asNumber(outstanding) > 0 ? "#dc2626" : "#166534" }}
            >
              <span>BALANCE:</span>
              <strong>{formatKes(outstanding)}</strong>
            </div>
          </div>

          <div className="receipt-thermal-divider" />

          <div style={{ fontSize: "10px", fontWeight: "bold", textTransform: "uppercase", marginBottom: "4px" }}>
            Payment Record:
          </div>
          {payments.length ? (
            payments.map((p: any, idx: number) => (
              <div key={idx} className="receipt-thermal-meta-row" style={{ fontSize: "10.5px" }}>
                <span>{p?.method || "CASH"} ({p?.transactionRef || p?.reference || "-"}):</span>
                <strong>{formatKes(p?.amount)}</strong>
              </div>
            ))
          ) : (
            <div style={{ textAlign: "center", color: "#9ca3af", fontSize: "10px" }}>No payments posted yet</div>
          )}

          <div className="receipt-thermal-barcode">
            <div className="receipt-thermal-barcode-bars">|||| | ||||| || |||| |||</div>
            <div className="receipt-thermal-barcode-label">*{invoiceNumber(invoice)}*</div>
          </div>

          <div className="receipt-thermal-signature">
            <span>Served by: Cashier Desk</span>
            <span>Medilink HMIS</span>
          </div>

          <div className="receipt-thermal-center" style={{ marginTop: "10px", fontSize: "9px", color: "#6b7280" }}>
            *** THANK YOU FOR VISITING ***
            <br />
            WISHING YOU A QUICK RECOVERY
          </div>
        </div>
      </div>
    );
  }

  if (template === "clinical") {
    return (
      <div className="receipt-clinical-sheet">
        <header className="receipt-clinical-header">
          <div className="receipt-clinical-brand">
            <div className="receipt-clinical-crest">{facility.name.slice(0, 1) || "M"}</div>
            <div>
              <h1>{facility.name}</h1>
              <span className="receipt-clinical-accredit">MOH / KMPDC ACCREDITED HEALTHCARE PROVIDER</span>
              <p>{facility.location || "Kenya"} • {[facility.phone, facility.email].filter(Boolean).join(" • ")}</p>
            </div>
          </div>
          <div className="receipt-clinical-right">
            <span className="receipt-clinical-right-badge">CLINICAL ENCOUNTER RECEIPT</span>
            <div className="receipt-clinical-inv-num">{invoiceNumber(invoice)}</div>
            <span
              className={`receipt-classic-status ${String(invoice?.status || "").toLowerCase().includes("paid") ? "" : "is-open"}`}
            >
              {invoice?.status || "OPEN"}
            </span>
          </div>
        </header>

        <section className="receipt-clinical-banner">
          <div className="receipt-clinical-col">
            <h4>Patient Demographics</h4>
            <dl>
              <div className="item"><dt>Patient Name</dt><dd>{patientName(invoice)}</dd></div>
              <div className="item"><dt>Patient ID</dt><dd>{invoice?.patientId || "-"}</dd></div>
              <div className="item"><dt>Phone</dt><dd>{invoice?.patient?.phone || invoice?.patientPhone || "-"}</dd></div>
            </dl>
          </div>
          <div className="receipt-clinical-col">
            <h4>Clinical Episode</h4>
            <dl>
              <div className="item"><dt>Attending Clinician</dt><dd>{doctorName}</dd></div>
              <div className="item"><dt>Clinic / Unit</dt><dd>{invoice?.visit?.visitType || invoice?.sourceModule || "Outpatient"}</dd></div>
              <div className="item"><dt>Encounter Date</dt><dd>{createdAt}</dd></div>
            </dl>
          </div>
          <div className="receipt-clinical-col">
            <h4>Billing & Scheme</h4>
            <dl>
              <div className="item"><dt>Scheme</dt><dd>{invoice?.insuranceProvider || invoice?.scheme || "Cash / Self-Pay"}</dd></div>
              <div className="item"><dt>Visit ID</dt><dd>{invoice?.visit?.id || invoice?.visitId || "-"}</dd></div>
              <div className="item"><dt>Receipt Ref</dt><dd>{invoiceNumber(invoice)}</dd></div>
            </dl>
          </div>
        </section>

        <table className="receipt-clinical-table">
          <thead>
            <tr>
              <th style={{ width: "32px" }}>#</th>
              <th>Clinical Service / Item</th>
              <th>Category</th>
              <th style={{ textAlign: "center" }}>Qty</th>
              <th style={{ textAlign: "right" }}>Unit Rate</th>
              <th style={{ textAlign: "right" }}>Gross Charge</th>
            </tr>
          </thead>
          <tbody>
            {items.length ? (
              items.map((item: any, idx: number) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>
                    <strong>{item?.description || item?.serviceName || "Clinical Service"}</strong>
                    <div style={{ color: "#64748b", fontSize: "10.5px" }}>Code: {item?.code || `CLI-${100 + idx}`}</div>
                  </td>
                  <td>
                    <span className="receipt-clinical-cat-badge">
                      {item?.chargeType || item?.type || invoice?.sourceModule || "Clinical"}
                    </span>
                  </td>
                  <td style={{ textAlign: "center" }}>{asNumber(item?.quantity) || 1}</td>
                  <td style={{ textAlign: "right" }}>{formatKes(item?.unitPrice)}</td>
                  <td style={{ textAlign: "right", fontWeight: 700, color: "#0f766e" }}>
                    {formatKes(invoiceLineTotal(item))}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "#64748b" }}>
                  No clinical charge items recorded.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <section className="receipt-clinical-bottom-grid">
          <article className="receipt-clinical-ledger-box">
            <h4>Payment & Remittance Ledger</h4>
            <table className="receipt-clinical-table" style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th style={{ textAlign: "right" }}>Settled</th>
                </tr>
              </thead>
              <tbody>
                {payments.length ? (
                  payments.map((p: any, idx: number) => (
                    <tr key={idx}>
                      <td>{p?.createdAt ? new Date(p.createdAt).toLocaleDateString() : "-"}</td>
                      <td><strong>{p?.method || "CASH"}</strong></td>
                      <td>{p?.transactionRef || p?.reference || p?.receiptNumber || "-"}</td>
                      <td style={{ textAlign: "right", fontWeight: 700, color: "#166534" }}>{formatKes(p?.amount)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", color: "#64748b" }}>
                      No payment transactions posted.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </article>

          <article className="receipt-clinical-summary-box">
            <h4>Financial Statement</h4>
            <div className="receipt-clinical-summary-row">
              <span>Gross Clinical Charges:</span>
              <strong>{formatKes(subtotal)}</strong>
            </div>
            {asNumber(invoice?.taxAmount) > 0 && (
              <div className="receipt-clinical-summary-row">
                <span>Statutory VAT (16%):</span>
                <strong>{formatKes(invoice?.taxAmount)}</strong>
              </div>
            )}
            {asNumber(invoice?.discountAmount) > 0 && (
              <div className="receipt-clinical-summary-row" style={{ color: "#16a34a" }}>
                <span>Authorized Discount:</span>
                <strong>-{formatKes(invoice?.discountAmount)}</strong>
              </div>
            )}
            {asNumber(invoice?.insuranceCover) > 0 && (
              <div className="receipt-clinical-summary-row" style={{ color: "#2563eb" }}>
                <span>Insurance / SHA Cover:</span>
                <strong>-{formatKes(invoice?.insuranceCover)}</strong>
              </div>
            )}
            <div className="receipt-clinical-summary-row" style={{ borderTop: "1px solid #cbd5e1", paddingTop: "8px", fontWeight: "bold" }}>
              <span>Total Settled to Date:</span>
              <strong style={{ color: "#166534" }}>{formatKes(totalPaid)}</strong>
            </div>
            <div className="receipt-clinical-summary-row is-grand">
              <span>Outstanding Balance Due:</span>
              <strong>{formatKes(outstanding)}</strong>
            </div>
          </article>
        </section>

        <section className="receipt-clinical-stamp-box">
          <div className="receipt-clinical-stamp-seal">
            <span>OFFICIAL HMIS</span>
            <strong>VALIDATED RECEIPT</strong>
            <small>{new Date().toLocaleDateString()}</small>
          </div>
          <div className="receipt-clinical-auth-line">
            <strong>Authorized Revenue / Billing Desk</strong>
            <span>Medilink Certified Patient Healthcare Record</span>
          </div>
        </section>
      </div>
    );
  }

  /* Default: Classic Executive (Frontend Replica) */
  return (
    <div className="receipt-classic-sheet">
      <header className="receipt-classic-top">
        <div className="receipt-classic-brand">
          {facility.logoUrl ? (
            <img src={facility.logoUrl} alt={`${facility.name} logo`} className="receipt-classic-logo" />
          ) : (
            <div className="receipt-classic-logo-fallback">{facility.name.slice(0, 1) || "H"}</div>
          )}
          <div>
            <h1>{facility.name}</h1>
            <p>{facility.location || "Kenya"}</p>
            <p>{[facility.phone, facility.email].filter(Boolean).join(" | ")}</p>
          </div>
        </div>
        <div className="receipt-classic-stamp">
          <span>Patient Invoice & Receipt</span>
          <strong>{invoiceNumber(invoice)}</strong>
          <span
            className={`receipt-classic-status ${String(invoice?.status || "").toLowerCase().includes("paid") ? "" : "is-open"}`}
          >
            {invoice?.status || "OPEN"}
          </span>
        </div>
      </header>

      <section className="receipt-classic-grid">
        <article className="receipt-classic-box">
          <h3>Bill To</h3>
          <dl>
            <div className="receipt-classic-line"><dt>Patient</dt><dd>{patientName(invoice)}</dd></div>
            <div className="receipt-classic-line"><dt>Patient ID</dt><dd>{invoice?.patientId || "-"}</dd></div>
            <div className="receipt-classic-line"><dt>Visit Type</dt><dd>{invoice?.visit?.visitType || invoice?.sourceModule || "-"}</dd></div>
            <div className="receipt-classic-line"><dt>Doctor</dt><dd>{doctorName}</dd></div>
          </dl>
        </article>
        <article className="receipt-classic-box">
          <h3>Invoice Details</h3>
          <dl>
            <div className="receipt-classic-line"><dt>Invoice No.</dt><dd>{invoiceNumber(invoice)}</dd></div>
            <div className="receipt-classic-line"><dt>Created</dt><dd>{createdAt}</dd></div>
            <div className="receipt-classic-line"><dt>Visit ID</dt><dd>{invoice?.visit?.id || invoice?.visitId || "-"}</dd></div>
            <div className="receipt-classic-line"><dt>Payment Status</dt><dd>{invoice?.status || "-"}</dd></div>
          </dl>
        </article>
      </section>

      <table className="receipt-classic-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Service / Item</th>
            <th>Qty</th>
            <th>Unit Price</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {items.length ? (
            items.map((item: any, idx: number) => (
              <tr key={idx}>
                <td>{idx + 1}</td>
                <td>
                  <strong>{item?.description || item?.serviceName || "Service"}</strong>
                  <span>{item?.chargeType || item?.type || invoice?.sourceModule || "-"}</span>
                </td>
                <td>{asNumber(item?.quantity) || 1}</td>
                <td>{formatKes(item?.unitPrice)}</td>
                <td>{formatKes(invoiceLineTotal(item))}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", color: "#64748b" }}>
                No line items recorded.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <section className="receipt-classic-totals">
        <div className="row"><span>Subtotal</span><strong>{formatKes(subtotal)}</strong></div>
        <div className="row"><span>Tax</span><strong>{formatKes(invoice?.taxAmount)}</strong></div>
        <div className="row"><span>Discount</span><strong>{formatKes(invoice?.discountAmount)}</strong></div>
        <div className="row"><span>Insurance Cover</span><strong>{formatKes(invoice?.insuranceCover)}</strong></div>
        <div className="row"><span>Total Paid</span><strong>{formatKes(totalPaid)}</strong></div>
        <div className="row grand"><span>Outstanding</span><strong>{formatKes(outstanding)}</strong></div>
      </section>

      <h3 className="receipt-classic-payments-title">Payments & Receipts</h3>
      <table className="receipt-classic-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Method</th>
            <th>Reference</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {payments.length ? (
            payments.map((p: any, idx: number) => (
              <tr key={idx}>
                <td>{p?.createdAt ? new Date(p.createdAt).toLocaleString() : "-"}</td>
                <td>{p?.method || p?.paymentMethod || "-"}</td>
                <td>{p?.transactionRef || p?.reference || p?.receiptNumber || "-"}</td>
                <td>{formatKes(p?.amount)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} style={{ textAlign: "center", color: "#64748b" }}>
                No payments posted.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="receipt-classic-footer">
        This invoice was generated by Medilink HMIS. Please quote invoice number {invoiceNumber(invoice)} when making payment or requesting support.
      </footer>
    </div>
  );
};

/* -------------------------------------------------------------------------
   ReceiptModal: Complete Interactive Component for Viewing & Printing Receipts
   ------------------------------------------------------------------------- */
export const ReceiptModal: React.FC<{
  invoice: any;
  facility: FacilityInvoiceInfo;
  onClose: () => void;
  defaultTemplate?: ReceiptTemplateKey;
}> = ({ invoice, facility, onClose, defaultTemplate = "classic" }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<ReceiptTemplateKey>(() => {
    try {
      const saved = localStorage.getItem("medilink_receipt_template");
      if (saved === "classic" || saved === "thermal" || saved === "clinical") {
        return saved;
      }
    } catch {
      /* ignore */
    }
    return defaultTemplate;
  });

  const handleSelectTemplate = (t: ReceiptTemplateKey) => {
    setSelectedTemplate(t);
    try {
      localStorage.setItem("medilink_receipt_template", t);
    } catch {
      /* ignore */
    }
  };

  const handlePrint = () => {
    openReceiptPrintWindow(invoice, facility, selectedTemplate);
  };

  if (!invoice) return null;

  return (
    <div className="receipt-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="receipt-modal-container" onClick={(e) => e.stopPropagation()}>
        <header className="receipt-modal-header">
          <div className="receipt-modal-title-group">
            <div className="receipt-modal-icon-badge">
              <Printer size={22} />
            </div>
            <div>
              <h2>Billing Receipt & Invoice</h2>
              <p>
                Receipt #{invoiceNumber(invoice)} • Patient: {patientName(invoice)} • Balance:{" "}
                {formatKes(invoice?.outstanding ?? invoice?.balance ?? 0)}
              </p>
            </div>
          </div>
          <div className="receipt-modal-header-actions">
            <button
              type="button"
              className="receipt-btn-primary"
              onClick={handlePrint}
              title="Print receipt or save to PDF"
            >
              <Printer size={16} />
              Print Receipt
            </button>
            <button
              type="button"
              className="receipt-btn-secondary"
              onClick={handlePrint}
              title="Download or save as PDF via system print preview"
            >
              <Download size={15} />
              Save PDF
            </button>
            <button
              type="button"
              className="receipt-btn-close"
              onClick={onClose}
              aria-label="Close receipt modal"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <nav className="receipt-template-bar">
          <div className="receipt-template-tabs-label">
            <Building2 size={14} />
            <span>Select Receipt Design:</span>
          </div>
          <div className="receipt-template-pills">
            {RECEIPT_TEMPLATES.map((tmpl) => {
              const isActive = selectedTemplate === tmpl.key;
              return (
                <button
                  key={tmpl.key}
                  type="button"
                  className={`receipt-template-pill ${isActive ? "is-active" : ""} ${
                    isActive ? `is-${tmpl.key}` : ""
                  }`}
                  onClick={() => handleSelectTemplate(tmpl.key)}
                  title={tmpl.desc}
                >
                  {tmpl.icon}
                  <span>{tmpl.name}</span>
                  <span className="receipt-template-badge">{tmpl.badge}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <main className="receipt-modal-body">
          <div className="receipt-preview-container">
            <ReceiptPreview invoice={invoice} facility={facility} template={selectedTemplate} />
          </div>
        </main>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------
   ReceiptPrinterAnimation: Preserved for Backward Compatibility
   ------------------------------------------------------------------------- */
export function ReceiptPrinterAnimation({
  receipt,
  hospitalName = "Medilink HMIS",
  message = "Printing receipt...",
}: {
  receipt: any;
  hospitalName?: string;
  message?: string;
}) {
  if (!receipt) return null;
  const amount = Number(
    receipt?.amount ?? receipt?.totalAmount ?? receipt?.total ?? receipt?.outstanding ?? 0,
  );
  const reference = receipt?.receiptNumber || receipt?.invoiceNumber || receipt?.id || "Receipt";

  return (
    <div className="pos-print-animation" role="status" aria-live="polite" aria-label="Receipt is being printed">
      <div className="pos-print-scene">
        <div className="pos-printer" aria-hidden="true">
          <div className="pos-printer-top">
            <Printer size={30} />
          </div>
          <div className="pos-printer-slot" />
          <div className="pos-printer-body" />
          <div className="pos-paper">
            <strong>{hospitalName}</strong>
            <span>{reference}</span>
            <b>KES {amount.toLocaleString("en-KE", { maximumFractionDigits: 2 })}</b>
          </div>
        </div>
        <strong className="pos-print-status">{message}</strong>
        <span className="pos-print-caption">Your receipt is being prepared for printing</span>
      </div>
    </div>
  );
}

export default ReceiptPrinterAnimation;
