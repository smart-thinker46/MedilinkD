// Ported from Medilink-Frontend/src/app/accounting/page.tsx for desktop parity.
import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { SimpleModulePlaceholder } from "../components/layout/SimpleModulePlaceholder";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { decSum, formatMoneyExact } from "../lib/decimalMoney";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";

const unwrapRows = (value: any) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
};

const unwrapData = (value: any) => value?.data ?? value ?? {};

const formatKes = (value: number) =>
  formatMoneyExact(value, { prefix: "KES ", precision: 2 });

const percent = (value: number, total: number) =>
  total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;

const emptyJournalForm = {
  journalDate: new Date().toISOString().slice(0, 10),
  description: "",
  referenceModule: "BILLING",
  referenceId: "",
  debitAccountCode: "1000",
  debitAccountName: "Cash at Till",
  debitAccountType: "ASSET",
  creditAccountCode: "4000",
  creditAccountName: "Patient Service Revenue",
  creditAccountType: "REVENUE",
  amount: "",
};

const emptyPeriodForm = {
  fromDate: "",
  toDate: "",
  reason: "",
};

const emptyStatementForm = {
  reportType: "PROFIT_LOSS",
  fromDate: "",
  toDate: "",
  boardPack: true,
};

export default function AccountingView() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [accountType, setAccountType] = useState("ALL");
  const [budgetStatus, setBudgetStatus] = useState("ALL");
  const [journalModule, setJournalModule] = useState("ALL");
  const [accountSearch, setAccountSearch] = useState("");
  const [journalSearch, setJournalSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dashboard, setDashboard] = useState<any | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [journals, setJournals] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [trialBalance, setTrialBalance] = useState<any | null>(null);
  const [profitLoss, setProfitLoss] = useState<any | null>(null);
  const [balanceSheet, setBalanceSheet] = useState<any | null>(null);
  const [cashFlow, setCashFlow] = useState<any | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<"overview" | "gl" | "ap_ar" | "treasury" | "budgets_exp" | "config">("overview");
  const [financeConfig, setFinanceConfig] = useState<any>({});
  const [coaList, setCoaList] = useState<any[]>([]);
  const [glJournals, setGlJournals] = useState<any[]>([]);
  const [authTrialBalance, setAuthTrialBalance] = useState<any>(null);
  const [billingRecon, setBillingRecon] = useState<any>(null);
  const [apInvoices, setApInvoices] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [entBudgets, setEntBudgets] = useState<any[]>([]);
  const [pettyCash, setPettyCash] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [taxRules, setTaxRules] = useState<any[]>([]);
  const [exchangeRates, setExchangeRates] = useState<any[]>([]);
  const [mappings, setMappings] = useState<any[]>([]);
  const [invValuation, setInvValuation] = useState<any>(null);

  const { inWorkspace } = useWorkspaceShell();
  const [modal, setModal] = useState<"journal" | "period" | "statement" | "coa" | "apInvoice" | "expense" | "entBudget" | "pettyCash" | "taxRule" | "exchangeRate" | "mapping" | "">("");

  useWorkspaceSectionSync<"overview" | "gl" | "ap_ar" | "treasury" | "budgets_exp" | "config">({
    moduleId: 39,
    validTabs: ["overview", "gl", "ap_ar", "treasury", "budgets_exp", "config"],
    onTab: (tab) => {
      setModal("");
      setActiveWorkspace(tab);
    },
    onOverview: () => {
      setModal("");
      setActiveWorkspace("overview");
    },
    onAction: (action) => {
      const normalized =
        action === "ap" ? "apInvoice"
          : action === "budget" ? "entBudget"
            : action === "statements" ? "statement"
              : action === "treasury" ? "pettyCash"
                : action;
      const validModals = [
        "journal",
        "period",
        "statement",
        "coa",
        "apInvoice",
        "expense",
        "entBudget",
        "pettyCash",
        "taxRule",
        "exchangeRate",
        "mapping",
      ] as const;
      const matched = validModals.find((m) => m === normalized);
      if (matched) setModal(matched);
    },
  });
  const [coaForm, setCoaForm] = useState({ code: "", name: "", type: "EXPENSE", parentAccountCode: "", costCenterCode: "", isControlAccount: false });
  const [apForm, setApForm] = useState({ supplierId: "", supplierName: "", invoiceNumber: "", poId: "", grnId: "", totalAmount: "", costCenterCode: "GENERAL", dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10), description: "" });
  const [expenseForm, setExpenseForm] = useState({ category: "UTILITIES", costCenterCode: "GENERAL", payeeName: "", amount: "", description: "" });
  const [entBudgetForm, setEntBudgetForm] = useState({ budgetName: "", budgetType: "OPERATING", fiscalYear: String(new Date().getFullYear()), costCenterId: "GENERAL", accountId: "5000", budgetAmount: "" });
  const [pettyForm, setPettyForm] = useState({ bankAccountId: "", txnType: "DISBURSEMENT", amount: "", purpose: "" });
  const [taxForm, setTaxForm] = useState({ taxCode: "", taxName: "", category: "VAT", ratePercent: "16", accountCode: "2200" });
  const [rateForm, setRateForm] = useState({ fromCurrency: "USD", toCurrency: "KES", rate: "" });
  const [mappingForm, setMappingForm] = useState({ sourceModule: "BILLING", eventType: "INVOICE_ISSUED", debitAccountCode: "1200", creditAccountCode: "4000", taxAccountCode: "" });
  const [journalForm, setJournalForm] = useState(emptyJournalForm);
  const [periodForm, setPeriodForm] = useState(emptyPeriodForm);
  const [statementForm, setStatementForm] = useState(emptyStatementForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "error"; text: string } | null>(null);
  const [sourceErrors, setSourceErrors] = useState<string[]>([]);

  const showNotice = (text: string, tone: "success" | "warning" | "error" = "success") => {
    setNotice({ text, tone });
    window.setTimeout(() => setNotice(null), tone === "success" ? 2600 : 4200);
  };

  const loadAccountingData = async (isMounted = () => true) => {
    const params = {
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
    };
    setLoading(true);
    setError("");
    return Promise.allSettled([
      api.get("/finance-accounting/dashboard", { params }),
      api.get("/finance-accounting/accounts", {
        params: {
          ...(accountType !== "ALL" ? { accountType } : {}),
          ...(accountSearch.trim() ? { search: accountSearch.trim() } : {}),
        },
      }),
      api.get("/finance-accounting/journals", {
        params: {
          ...params,
          ...(journalModule !== "ALL" ? { referenceModule: journalModule } : {}),
          ...(journalSearch.trim() ? { search: journalSearch.trim() } : {}),
        },
      }),
      api.get("/finance-accounting/budgets", {
        params: {
          ...(budgetStatus !== "ALL" ? { status: budgetStatus } : {}),
        },
      }),
      api.get("/finance-accounting/bank/accounts"),
      api.get("/finance-accounting/statements/trial-balance", { params }),
      api.get("/finance-accounting/statements/profit-loss", { params }),
      api.get("/finance-accounting/statements/balance-sheet", { params }),
      api.get("/finance-accounting/statements/cash-flow", { params }),
      api.get("/finance-accounting/config").catch(() => ({ data: {} })),
      api.get("/finance-accounting/coa").catch(() => ({ data: [] })),
      api.get("/finance-accounting/gl/journals").catch(() => ({ data: [] })),
      api.get("/finance-accounting/gl/trial-balance").catch(() => ({ data: null })),
      api.get("/finance-accounting/billing-sync/reconcile").catch(() => ({ data: null })),
      api.get("/finance-accounting/ap/invoices-register").catch(() => ({ data: [] })),
      api.get("/finance-accounting/expenses").catch(() => ({ data: [] })),
      api.get("/finance-accounting/enterprise-budgets").catch(() => ({ data: [] })),
      api.get("/finance-accounting/petty-cash").catch(() => ({ data: [] })),
      api.get("/finance-accounting/periods").catch(() => ({ data: [] })),
      api.get("/finance-accounting/tax-rules").catch(() => ({ data: [] })),
      api.get("/finance-accounting/exchange-rates").catch(() => ({ data: [] })),
      api.get("/finance-accounting/mappings").catch(() => ({ data: [] })),
    ])
      .then((results) => {
        if (!isMounted()) return;
        const [
          dashboardRes,
          accountsRes,
          journalsRes,
          budgetsRes,
          bankAccountsRes,
          trialBalanceRes,
          profitLossRes,
          balanceSheetRes,
          cashFlowRes,
          cfgRes,
          coaRes,
          glRes,
          authTbRes,
          reconRes,
          apInvRes,
          expRes,
          entBudRes,
          pettyRes,
          perRes,
          taxRes,
          rateRes,
          mapRes,
        ] = results;

        if (dashboardRes.status === "fulfilled") setDashboard(unwrapData(dashboardRes.value.data));
        if (accountsRes.status === "fulfilled") setAccounts(unwrapRows(accountsRes.value.data));
        if (journalsRes.status === "fulfilled") setJournals(unwrapRows(journalsRes.value.data));
        if (budgetsRes.status === "fulfilled") setBudgets(unwrapRows(budgetsRes.value.data));
        if (bankAccountsRes.status === "fulfilled") setBankAccounts(unwrapRows(bankAccountsRes.value.data));
        if (trialBalanceRes.status === "fulfilled") setTrialBalance(unwrapData(trialBalanceRes.value.data));
        if (profitLossRes.status === "fulfilled") setProfitLoss(unwrapData(profitLossRes.value.data));
        if (balanceSheetRes.status === "fulfilled") setBalanceSheet(unwrapData(balanceSheetRes.value.data));
        if (cashFlowRes.status === "fulfilled") setCashFlow(unwrapData(cashFlowRes.value.data));
        if (cfgRes.status === "fulfilled") setFinanceConfig(unwrapData(cfgRes.value.data));
        if (coaRes.status === "fulfilled") setCoaList(unwrapRows(coaRes.value.data));
        if (glRes.status === "fulfilled") setGlJournals(unwrapRows(glRes.value.data));
        if (authTbRes.status === "fulfilled" && authTbRes.value.data) setAuthTrialBalance(unwrapData(authTbRes.value.data));
        if (reconRes.status === "fulfilled" && reconRes.value.data) setBillingRecon(unwrapData(reconRes.value.data));
        if (apInvRes.status === "fulfilled") setApInvoices(unwrapRows(apInvRes.value.data));
        if (expRes.status === "fulfilled") setExpenses(unwrapRows(expRes.value.data));
        if (entBudRes.status === "fulfilled") setEntBudgets(unwrapRows(entBudRes.value.data));
        if (pettyRes.status === "fulfilled") setPettyCash(unwrapRows(pettyRes.value.data));
        if (perRes.status === "fulfilled") setPeriods(unwrapRows(perRes.value.data));
        if (taxRes.status === "fulfilled") setTaxRules(unwrapRows(taxRes.value.data));
        if (rateRes.status === "fulfilled") setExchangeRates(unwrapRows(rateRes.value.data));
        if (mapRes.status === "fulfilled") setMappings(unwrapRows(mapRes.value.data));

        const labels = ["dashboard", "chart of accounts", "journals", "budgets", "bank accounts", "trial balance", "profit & loss", "balance sheet", "cash flow"];
        const failures = results.slice(0, 9)
          .map((result: any, index) => result.status === "rejected" ? `${labels[index]}${result.reason?.response?.status ? ` (${result.reason.response.status})` : ""}` : "")
          .filter(Boolean);
        setSourceErrors(failures);
        setError(failures.length === 9 ? "Financial Accounting data could not be loaded." : "");
      })
      .finally(() => {
        if (isMounted()) setLoading(false);
      });
  };

  useEffect(() => {
    let mounted = true;
    void loadAccountingData(() => mounted);
    return () => {
      mounted = false;
    };
  }, [fromDate, toDate, accountType, budgetStatus, journalModule, accountSearch, journalSearch]);
  useLiveRefresh(() => loadAccountingData(), { intervalMs: 60000 });

  const summary = useMemo(() => {
    const totals = dashboard?.totals || {};
    const dashboardStatements = dashboard?.statements || {};
    const trialTotals = trialBalance?.totals || dashboardStatements?.trialBalance || {};
    const plTotals = profitLoss?.totals || dashboardStatements?.profitLoss || {};
    const bsTotals = balanceSheet?.totals || dashboardStatements?.balanceSheet || {};
    return {
      chartOfAccounts: Number(totals?.chartOfAccounts || accounts.length || 0),
      journalEntries: Number(totals?.journalEntries || journals.length || 0),
      openPayables: Number(totals?.openPayables || 0),
      openReceivables: Number(totals?.openReceivables || 0),
      bankAccounts: Number(totals?.bankAccounts || bankAccounts.length || 0),
      bankNetFlow: Number(totals?.bankNetFlow || 0),
      budgetEnvelope: Number(totals?.budgetEnvelope || decSum(budgets.map((row) => row?.amount || row?.budgetAmount || 0))),
      trialDebit: Number(trialTotals?.debit || 0),
      trialCredit: Number(trialTotals?.credit || 0),
      revenue: Number(plTotals?.revenue || 0),
      expense: Number(plTotals?.expense || 0),
      netProfit: Number(plTotals?.netProfit || 0),
      assets: Number(bsTotals?.assets || 0),
      liabilities: Number(bsTotals?.liabilities || 0),
      equity: Number(bsTotals?.equity || 0),
      liabilitiesPlusEquity: Number(bsTotals?.liabilitiesPlusEquity || 0),
      cashClosing: Number(cashFlow?.totals?.closingBalance || 0),
      cashNetChange: Number(cashFlow?.totals?.netChange || 0),
    };
  }, [accounts.length, balanceSheet, bankAccounts.length, budgets, cashFlow, dashboard, journals.length, profitLoss, trialBalance]);

  const stats = [
    { label: "COA Accounts", value: summary.chartOfAccounts, color: "#16a34a" },
    { label: "Journal Entries", value: summary.journalEntries, color: "#2563eb" },
    { label: "Open Payables", value: formatKes(summary.openPayables), color: "#f59e0b" },
    { label: "Open Receivables", value: formatKes(summary.openReceivables), color: "#0d9488" },
    { label: "Net Bank Flow", value: formatKes(summary.bankNetFlow), color: "#0891b2" },
    { label: "Budget Envelope", value: formatKes(summary.budgetEnvelope), color: "#475569" },
    { label: "Trial Debit", value: formatKes(summary.trialDebit), color: "#1d4ed8" },
    { label: "Trial Credit", value: formatKes(summary.trialCredit), color: "#4338ca" },
    { label: "Revenue", value: formatKes(summary.revenue), color: "#059669" },
    { label: "Expense", value: formatKes(summary.expense), color: "#dc2626" },
    { label: "Net Profit", value: formatKes(summary.netProfit), color: "#16a34a" },
    { label: "Assets", value: formatKes(summary.assets), color: "#0284c7" },
    { label: "Liabilities", value: formatKes(summary.liabilities), color: "#be123c" },
    { label: "Equity", value: formatKes(summary.equity), color: "#7c3aed" },
    { label: "Liabilities + Equity", value: formatKes(summary.liabilitiesPlusEquity), color: "#0f766e" },
    { label: "Cash Closing", value: formatKes(summary.cashClosing), color: "#0284c7" },
    { label: "Cash Net Change", value: formatKes(summary.cashNetChange), color: "#0891b2" },
  ];

  const rows = accounts.map((row, index) => ({
    code: String(row?.accountCode || row?.code || `ACC-${index + 1}`),
    name: String(row?.accountName || row?.name || "-"),
    type: String(row?.accountType || row?.type || "-"),
    costCenter: String(row?.costCenter || "-"),
    parent: String(row?.parentAccountCode || "-"),
    status: row?.isActive === false ? "INACTIVE" : "ACTIVE",
  }));

  const recentJournals = journals.slice(0, 8);
  const statementCards = [
    { label: "Income Statement", value: formatKes(summary.netProfit), note: `Revenue ${formatKes(summary.revenue)}`, tone: "green" },
    { label: "Balance Sheet", value: formatKes(summary.assets), note: `L + E ${formatKes(summary.liabilitiesPlusEquity)}`, tone: "blue" },
    { label: "Cash Flow", value: formatKes(summary.cashClosing), note: `Net change ${formatKes(summary.cashNetChange)}`, tone: "purple" },
    { label: "Trial Balance", value: formatKes(summary.trialDebit), note: `Credit ${formatKes(summary.trialCredit)}`, tone: summary.trialDebit === summary.trialCredit ? "green" : "red" },
  ];

  const statementMax = Math.max(summary.revenue, summary.expense, Math.abs(summary.netProfit), 1);
  const balanceTotal = Math.max(
    Math.abs(summary.assets) + Math.abs(summary.liabilities) + Math.abs(summary.equity),
    1,
  );
  const liabilitySlice = percent(Math.abs(summary.liabilities), balanceTotal);
  const equitySlice = percent(Math.abs(summary.equity), balanceTotal);
  const assetSlice = percent(Math.abs(summary.assets), balanceTotal);
  const pieGradient = `conic-gradient(#0284c7 0 ${assetSlice}%, #be123c ${assetSlice}% ${
    assetSlice + liabilitySlice
  }%, #7c3aed ${assetSlice + liabilitySlice}% ${assetSlice + liabilitySlice + equitySlice}%, #e2e8f0 ${
    assetSlice + liabilitySlice + equitySlice
  }% 100%)`;

  const submitJournal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const amount = Number(journalForm.amount || 0);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Journal amount must be greater than zero.");
      await api.post("/finance-accounting/journals", {
        journalDate: journalForm.journalDate,
        description: journalForm.description,
        referenceModule: journalForm.referenceModule,
        referenceId: journalForm.referenceId,
        lines: [
          {
            lineType: "DEBIT",
            accountCode: journalForm.debitAccountCode,
            accountName: journalForm.debitAccountName,
            accountType: journalForm.debitAccountType,
            amount,
            description: journalForm.description,
          },
          {
            lineType: "CREDIT",
            accountCode: journalForm.creditAccountCode,
            accountName: journalForm.creditAccountName,
            accountType: journalForm.creditAccountType,
            amount,
            description: journalForm.description,
          },
        ],
      });
      showNotice("Balanced journal entry posted to the General Ledger.");
      setModal("");
      setJournalForm(emptyJournalForm);
      await loadAccountingData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Journal entry could not be posted."), "error");
    } finally {
      setSaving(false);
    }
  };

  const runGovAction = async (promise: Promise<any>, okText: string, closeMod = true) => {
    setSaving(true);
    try {
      const res = await promise;
      if (closeMod) setModal("");
      showNotice(okText);
      await loadAccountingData();
      return res;
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Financial operation blocked or failed."), "error");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const submitPeriodClose = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (periodForm.fromDate > periodForm.toDate) throw new Error("Period end date must be on or after the start date.");
      await api.post("/finance-accounting/fiscal-period/lock", {
        fromDate: periodForm.fromDate,
        toDate: periodForm.toDate,
        locked: true,
        reason: periodForm.reason || "Monthly period close after finance manager review and reconciliation.",
      });
      showNotice("Accounting period closed. Backdated journals into this period are now blocked.");
      setModal("");
      setPeriodForm(emptyPeriodForm);
      await loadAccountingData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Period could not be closed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitStatement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (statementForm.fromDate && statementForm.toDate && statementForm.fromDate > statementForm.toDate) throw new Error("Statement end date must be on or after the start date.");
      const params = {
        ...(statementForm.fromDate ? { fromDate: statementForm.fromDate } : {}),
        ...(statementForm.toDate ? { toDate: statementForm.toDate } : {}),
      };
      const endpoint =
        statementForm.reportType === "BALANCE_SHEET"
          ? "/finance-accounting/statements/balance-sheet"
          : statementForm.reportType === "CASH_FLOW"
            ? "/finance-accounting/statements/cash-flow"
            : "/finance-accounting/statements/profit-loss";
      await Promise.all([
        api.get(endpoint, { params }),
        api.post("/finance-accounting/reports/queue", {
          reportType: statementForm.reportType,
          fromDate: statementForm.fromDate || fromDate || undefined,
          toDate: statementForm.toDate || toDate || undefined,
          format: statementForm.boardPack ? "BOARD_PACK" : "STANDARD",
          params: {
            presentationReady: statementForm.boardPack,
            includeTrialBalance: true,
            includeComparatives: true,
          },
        }),
      ]);
      showNotice("Financial statement generated and queued for board/auditor pack.");
      setModal("");
      await loadAccountingData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Statement could not be generated."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {error ? <div className="workflow-notice is-error">{error}</div> : null}
      {sourceErrors.length ? <div className="accounting-source-warning" role="status"><strong>Some accounting sources need attention</strong><span>{sourceErrors.join(", ")}. Available ledger data remains visible; refresh after checking permissions or connectivity.</span></div> : null}
      {notice ? (
        <div className={`accounting-toast is-${notice.tone}`}>
          <strong>{notice.tone === "error" ? "Error" : notice.tone === "warning" ? "Attention" : "Success"}</strong>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)}>x</button>
        </div>
      ) : null}
      <SimpleModulePlaceholder
        className="accounting-view"
        title="Financial Accounting"
        subtitle={loading ? "Loading ledger, bank, and statement data..." : "Accounting & GL control center: chart of accounts, journal integrity, AP/AR aging, bank flow, budget envelope, and financial statements."}
        icon={<ModuleIcon name="receipt_long" />}
        filters={
          <div className="module-filter-grid">
            <label className="module-filter-field">
              <span>Date From</span>
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
            </label>
            <label className="module-filter-field">
              <span>Date To</span>
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </label>
            <label className="module-filter-field">
              <span>Account Type</span>
              <select value={accountType} onChange={(event) => setAccountType(event.target.value)}>
                <option value="ALL">All</option>
                <option value="ASSET">ASSET</option>
                <option value="LIABILITY">LIABILITY</option>
                <option value="EQUITY">EQUITY</option>
                <option value="REVENUE">REVENUE</option>
                <option value="EXPENSE">EXPENSE</option>
              </select>
            </label>
            <label className="module-filter-field">
              <span>Budget Status</span>
              <select value={budgetStatus} onChange={(event) => setBudgetStatus(event.target.value)}>
                <option value="ALL">All</option>
                <option value="DRAFT">DRAFT</option>
                <option value="APPROVED">APPROVED</option>
                <option value="LOCKED">LOCKED</option>
                <option value="CLOSED">CLOSED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </label>
            <label className="module-filter-field is-wide">
              <span>Journal Module</span>
              <input
                value={journalModule === "ALL" ? "" : journalModule}
                onChange={(event) => setJournalModule(event.target.value.trim() ? event.target.value.toUpperCase() : "ALL")}
                placeholder="BILLING, INSURANCE, PROCUREMENT..."
              />
            </label>
            <label className="module-filter-field is-wide">
              <span>Search Accounts</span>
              <input value={accountSearch} onChange={(event) => setAccountSearch(event.target.value)} placeholder="Account code/name/cost center" />
            </label>
            <label className="module-filter-field is-wide">
              <span>Search Journals</span>
              <input value={journalSearch} onChange={(event) => setJournalSearch(event.target.value)} placeholder="Journal number, reference ID, description" />
            </label>
          </div>
        }
        stats={stats}
        columns={[
          { label: "Code", key: "code" },
          { label: "Name", key: "name" },
          { label: "Type", key: "type" },
          { label: "Cost Center", key: "costCenter" },
          { label: "Parent", key: "parent" },
          { label: "Status", key: "status" },
        ]}
        rows={rows}
        showSearch={false}
        afterSearchContent={
          <div className="accounting-module-body">
            {!inWorkspace ? (
              <div className="flex flex-wrap gap-2 mb-4">
                <button type="button" className={`nursing-secondary-btn ${activeWorkspace === "overview" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveWorkspace("overview")}>Overview &amp; Statements</button>
                <button type="button" className={`nursing-secondary-btn ${activeWorkspace === "gl" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveWorkspace("gl")}>Enterprise GL, COA &amp; Periods</button>
                <button type="button" className={`nursing-secondary-btn ${activeWorkspace === "ap_ar" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveWorkspace("ap_ar")}>AP 3-Way Match, AR &amp; Billing Sync</button>
                <button type="button" className={`nursing-secondary-btn ${activeWorkspace === "treasury" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveWorkspace("treasury")}>Treasury, Bank Rec &amp; Petty Cash</button>
                <button type="button" className={`nursing-secondary-btn ${activeWorkspace === "budgets_exp" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveWorkspace("budgets_exp")}>Expenses &amp; Enterprise Budgets</button>
                <button type="button" className={`nursing-secondary-btn ${activeWorkspace === "config" ? "!bg-slate-900 !text-white" : ""}`} onClick={() => setActiveWorkspace("config")}>Config, Tax, Mappings &amp; Integrations</button>
              </div>
            ) : null}

            {activeWorkspace === "gl" ? (
              <div className="space-y-4 mb-6">
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Relational Chart of Accounts ({coaList.length})</h3><p>Hierarchical accounts with control-account and posting protections.</p></div>
                    <button type="button" onClick={() => setModal("coa")}>+ New COA Account</button>
                  </div>
                  <div className="accounting-table-wrap">
                    <table className="accounting-table">
                      <thead><tr><th>Code</th><th>Name</th><th>Type</th><th>Control</th><th>Normal</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {coaList.length ? coaList.map((a) => (
                          <tr key={a.id}><td>{a.code}</td><td>{a.name}</td><td>{a.type}</td><td>{a.isControlAccount ? "Summary" : "Postable"}</td><td>{a.normalBalance}</td><td>{a.isActive ? "ACTIVE" : "INACTIVE"}</td><td>{a.isActive ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/coa/${a.id}/deactivate`, {}), "Account deactivated.", false)}>Deactivate</button> : "-"}</td></tr>
                        )) : <tr><td colSpan={7} className="accounting-empty">No relational COA accounts created yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Relational GL Journals ({glJournals.length}) &amp; Authoritative Trial Balance</h3><p>Double-entry enforced; SoD separation on approval; reversals preserve history.</p></div>
                    <span>TB Debit: {formatKes(authTrialBalance?.totals?.debit || 0)} | Credit: {formatKes(authTrialBalance?.totals?.credit || 0)}</span>
                  </div>
                  <div className="accounting-table-wrap">
                    <table className="accounting-table">
                      <thead><tr><th>Journal #</th><th>Date</th><th>Module</th><th>Description</th><th>Amount</th><th>Status</th><th>Workflow</th></tr></thead>
                      <tbody>
                        {glJournals.length ? glJournals.map((j) => (
                          <tr key={j.id}>
                            <td>{j.journalNumber}</td><td>{String(j.entryDate || "").slice(0, 10)}</td><td>{j.sourceModule}</td><td>{j.description}</td><td>{formatKes(j.debitTotal)}</td><td>{j.status}</td>
                            <td className="flex gap-2">
                              {j.status === "DRAFT" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/gl/journals/${j.id}/transition`, { action: "SUBMIT" }), "Submitted for approval.", false)}>Submit</button> : null}
                              {j.status === "SUBMITTED" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/gl/journals/${j.id}/transition`, { action: "APPROVE" }), "Journal approved.", false)}>Approve</button> : null}
                              {j.status === "APPROVED" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/gl/journals/${j.id}/transition`, { action: "POST" }), "Journal posted.", false)}>Post</button> : null}
                              {j.status === "POSTED" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/gl/journals/${j.id}/transition`, { action: "REVERSE", reason: "Controlled GL reversal" }), "Reversal posted.", false)}>Reverse</button> : null}
                            </td>
                          </tr>
                        )) : <tr><td colSpan={7} className="accounting-empty">No relational GL journals yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title"><div><h3>Accounting Periods ({periods.length})</h3><p>Closed periods reject unauthorized backdated entries.</p></div></div>
                  <div className="accounting-table-wrap">
                    <table className="accounting-table">
                      <thead><tr><th>Period</th><th>Range</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {periods.map((p) => (
                          <tr key={p.id}><td>{p.periodName}</td><td>{String(p.startDate).slice(0, 10)} to {String(p.endDate).slice(0, 10)}</td><td>{p.status}</td><td>{p.status !== "CLOSED" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/periods/${p.id}/close`, { reason: "Month-end close completed" }), "Period closed.", false)}>Close</button> : <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/periods/${p.id}/reopen`, { reopenReason: "Audit adjustment authorized" }), "Period reopened.", false)}>Reopen</button>}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : null}

            {activeWorkspace === "ap_ar" ? (
              <div className="space-y-4 mb-6">
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Billing-to-GL Authoritative Reconciliation</h3><p>Verifies zero variance and no unposted invoices or payments.</p></div>
                    <span>{billingRecon?.reconciled ? "RECONCILED" : `Unposted Inv: ${billingRecon?.unpostedInvoicesCount ?? 0} | Pay: ${billingRecon?.unpostedPaymentsCount ?? 0}`}</span>
                  </div>
                  <p className="text-sm text-slate-600">Billed: {formatKes(billingRecon?.billingBilledTotal || 0)} | GL Invoiced: {formatKes(billingRecon?.glInvoicedTotal || 0)} | Paid: {formatKes(billingRecon?.billingPaidTotal || 0)} | GL Paid: {formatKes(billingRecon?.glPaymentTotal || 0)}</p>
                </section>
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Accounts Payable Subledger &amp; 3-Way Match ({apInvoices.length})</h3><p>Duplicate prevention, GRN/PO tolerance check, SoD approval, and EFT settlement.</p></div>
                    <button type="button" onClick={() => setModal("apInvoice")}>+ Register AP Invoice</button>
                  </div>
                  <div className="accounting-table-wrap">
                    <table className="accounting-table">
                      <thead><tr><th>Invoice #</th><th>Supplier</th><th>Match</th><th>Total</th><th>Paid</th><th>Approval</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {apInvoices.map((inv) => (
                          <tr key={inv.id}>
                            <td>{inv.invoiceNumber}</td><td>{inv.supplierName}</td><td>{inv.matchStatus}</td><td>{formatKes(inv.totalAmount)}</td><td>{formatKes(inv.paidAmount)}</td><td>{inv.approvalStatus}</td><td>{inv.status}</td>
                            <td className="flex gap-2">
                              {inv.approvalStatus === "PENDING_APPROVAL" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/ap/invoices/${inv.id}/approve`, {}), "AP Invoice approved & GL liability posted.", false)}>Approve</button> : null}
                              {inv.approvalStatus === "APPROVED" && inv.status !== "PAID" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/ap/invoices/${inv.id}/settle`, { amount: Number(inv.totalAmount) - Number(inv.paidAmount), method: "EFT" }), "AP Invoice settled.", false)}>Settle Full</button> : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : null}

            {activeWorkspace === "treasury" ? (
              <div className="space-y-4 mb-6">
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Petty Cash Disbursements, Counts &amp; Variances ({pettyCash.length})</h3><p>Tracks disbursements, physical counts, shortages, overages, and SoD approvals.</p></div>
                    <button type="button" onClick={() => setModal("pettyCash")}>+ Log Petty Cash</button>
                  </div>
                  <div className="accounting-table-wrap">
                    <table className="accounting-table">
                      <thead><tr><th>Type</th><th>Purpose</th><th>Amount</th><th>Variance</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {pettyCash.map((pc) => (
                          <tr key={pc.id}><td>{pc.txnType}</td><td>{pc.purpose}</td><td>{formatKes(pc.amount)}</td><td>{pc.variance ?? "-"}</td><td>{pc.status}</td><td>{pc.status === "PENDING" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/petty-cash/${pc.id}/approve`, {}), "Petty cash approved.", false)}>Approve</button> : "Approved"}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : null}

            {activeWorkspace === "budgets_exp" ? (
              <div className="space-y-4 mb-6">
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Hospital Expense Requests &amp; Budget Checks ({expenses.length})</h3><p>Requester vs Approver Segregation of Duties; posts to GL upon approval.</p></div>
                    <button type="button" onClick={() => setModal("expense")}>+ Submit Expense</button>
                  </div>
                  <div className="accounting-table-wrap">
                    <table className="accounting-table">
                      <thead><tr><th>Expense #</th><th>Category</th><th>Cost Center</th><th>Payee</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {expenses.map((ex) => (
                          <tr key={ex.id}><td>{ex.expenseNumber}</td><td>{ex.category}</td><td>{ex.costCenterCode}</td><td>{ex.payeeName}</td><td>{formatKes(ex.amount)}</td><td>{ex.status}</td><td>{ex.status === "SUBMITTED" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/expenses/${ex.id}/approve`, { decision: "APPROVE" }), "Expense approved & posted to GL.", false)}>Approve &amp; Post</button> : ex.status}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Enterprise Budgets, Commitments &amp; Variance ({entBudgets.length})</h3><p>Lifecycle: DRAFT -&gt; SUBMITTED -&gt; APPROVED -&gt; PUBLISHED.</p></div>
                    <button type="button" onClick={() => setModal("entBudget")}>+ Prepare Budget</button>
                  </div>
                  <div className="accounting-table-wrap">
                    <table className="accounting-table">
                      <thead><tr><th>Code</th><th>Name</th><th>Cost Center</th><th>Allocated</th><th>Actual + Comm.</th><th>Remaining</th><th>Status</th><th>Workflow</th></tr></thead>
                      <tbody>
                        {entBudgets.map((b) => (
                          <tr key={b.id}>
                            <td>{b.budgetCode}</td><td>{b.budgetName}</td><td>{b.costCenterId}</td><td>{formatKes(b.budgetAmount)}</td><td>{formatKes(Number(b.actualAmount || 0) + Number(b.committedAmount || 0))}</td><td>{formatKes(b.remainingAvailable ?? b.budgetAmount)}</td><td>{b.status}</td>
                            <td className="flex gap-2">
                              {b.status === "DRAFT" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/enterprise-budgets/${b.id}/transition`, { status: "SUBMITTED" }), "Budget submitted.", false)}>Submit</button> : null}
                              {b.status === "SUBMITTED" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/enterprise-budgets/${b.id}/transition`, { status: "APPROVED" }), "Budget approved.", false)}>Approve</button> : null}
                              {b.status === "APPROVED" ? <button type="button" onClick={() => void runGovAction(api.post(`/finance-accounting/enterprise-budgets/${b.id}/transition`, { status: "PUBLISHED" }), "Budget published.", false)}>Publish</button> : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : null}

            {activeWorkspace === "config" ? (
              <div className="space-y-4 mb-6">
                <section className="accounting-data-panel">
                  <div className="accounting-panel-title">
                    <div><h3>Central Financial Config, Exchange Rates, Tax &amp; Account Mappings</h3><p>Base: {financeConfig?.baseCurrency || "KES"} | SoD: {financeConfig?.enforceSegregationOfDuties ? "Enforced" : "Off"} | Budget Mode: {financeConfig?.budgetControlMode || "WARN"}</p></div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setModal("taxRule")}>+ Tax Rule</button>
                      <button type="button" onClick={() => setModal("exchangeRate")}>+ Exchange Rate</button>
                      <button type="button" onClick={() => setModal("mapping")}>+ GL Mapping</button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <button type="button" className="nursing-secondary-btn" onClick={() => void runGovAction(api.get("/finance-accounting/integrations/inventory-valuation").then((r) => { setInvValuation(r.data); return r; }), "Inventory valuation refreshed from Stock Ledger.", false)}>Read Inventory Valuation</button>
                    <button type="button" className="nursing-secondary-btn" onClick={() => void runGovAction(api.post("/finance-accounting/integrations/depreciation", { month: new Date().toISOString().slice(0, 7) }), "Asset depreciation journal run completed.", false)}>Run Asset Depreciation GL</button>
                    <button type="button" className="nursing-secondary-btn" onClick={() => void runGovAction(api.post("/finance-accounting/integrations/payroll-gl", { month: new Date().toLocaleString("en-US", { month: "long" }), year: new Date().getFullYear() }), "Approved HR payroll posted to GL.", false)}>Post Approved Payroll GL</button>
                  </div>
                  {invValuation ? <p className="text-sm mt-2">Authoritative Inventory Valuation: <strong>{formatKes(invValuation.authoritativeInventoryValuation || 0)}</strong> ({invValuation.activeSkus || 0} active SKUs)</p> : null}
                  <p className="text-xs text-slate-600 mt-2">Tax Rules: {taxRules.length} | Exchange Rates: {exchangeRates.length} | GL Event Mappings: {mappings.length}</p>
                </section>
              </div>
            ) : null}

            <div className="accounting-chart-grid">
              <section className="accounting-chart-card">
                <div>
                  <h3>Statement Snapshot</h3>
                  <p>Revenue, expense, and net profit comparison</p>
                </div>
                <div className="accounting-bar-list">
                  {[
                    { label: "Revenue", value: summary.revenue, color: "#16a34a" },
                    { label: "Expense", value: summary.expense, color: "#dc2626" },
                    { label: "Net Profit", value: summary.netProfit, color: "#2563eb" },
                  ].map((item) => (
                    <div className="accounting-bar-row" key={item.label}>
                      <div className="accounting-bar-meta">
                        <span>{item.label}</span>
                        <strong>{formatKes(item.value)}</strong>
                      </div>
                      <div className="accounting-bar-track">
                        <div
                          className="accounting-bar-fill"
                          style={{
                            width: `${percent(Math.abs(item.value), statementMax)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="accounting-chart-card accounting-pie-card">
                <div>
                  <h3>Balance Sheet Mix</h3>
                  <p>Assets, liabilities, and equity distribution</p>
                </div>
                <div className="accounting-pie-wrap">
                  <div className="accounting-pie" style={{ background: pieGradient }} />
                  <div className="accounting-pie-legend">
                    <span><i style={{ backgroundColor: "#0284c7" }} /> Assets {assetSlice.toFixed(0)}%</span>
                    <span><i style={{ backgroundColor: "#be123c" }} /> Liabilities {liabilitySlice.toFixed(0)}%</span>
                    <span><i style={{ backgroundColor: "#7c3aed" }} /> Equity {equitySlice.toFixed(0)}%</span>
                  </div>
                </div>
              </section>
            </div>

            <div className="accounting-statement-grid">
              {statementCards.map((card) => (
                <article className={`accounting-statement-card is-${card.tone}`} key={card.label}>
                  <span>{card.label}</span>
                  <strong>{card.value}</strong>
                  <small>{card.note}</small>
                </article>
              ))}
            </div>

            <div className="accounting-ops-grid">
              <section className="accounting-data-panel">
                <div className="accounting-panel-title">
                  <div>
                    <h3>Recent General Ledger Journals</h3>
                    <p>Automatic and manual double-entry postings.</p>
                  </div>
                  <button type="button" onClick={() => setModal("journal")}>Post journal</button>
                </div>
                <div className="accounting-table-wrap">
                  <table className="accounting-table">
                    <thead>
                      <tr><th>Journal</th><th>Date</th><th>Source</th><th>Debit</th><th>Credit</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {recentJournals.length ? (
                        recentJournals.map((journal, index) => (
                          <tr key={journal?.journalId || journal?.journalNumber || index}>
                            <td><strong>{journal?.journalNumber || `JRN-${index + 1}`}</strong><small>{journal?.description || "-"}</small></td>
                            <td>{String(journal?.journalDate || journal?.postedAt || "").slice(0, 10) || "-"}</td>
                            <td>{journal?.referenceModule || "-"}</td>
                            <td>{formatKes(Number(journal?.debitTotal || 0))}</td>
                            <td>{formatKes(Number(journal?.creditTotal || 0))}</td>
                            <td><span className="accounting-status-pill">{journal?.status || "POSTED"}</span></td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={6} className="accounting-empty">No journal entries found for this filter.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="accounting-data-panel">
                <div className="accounting-panel-title">
                  <div>
                    <h3>Close and Reporting Controls</h3>
                    <p>Period locks, board reports, and audit-ready statements.</p>
                  </div>
                  <button type="button" onClick={() => setModal("statement")}>Generate</button>
                </div>
                <div className="accounting-control-list">
                  <button type="button" onClick={() => setModal("period")}>
                    <strong>Monthly period close</strong>
                    <span>Lock reviewed periods and force adjustments into current period.</span>
                  </button>
                  <button type="button" onClick={() => setModal("statement")}>
                    <strong>Board statement pack</strong>
                    <span>Queue income statement, balance sheet, or cash flow output.</span>
                  </button>
                  <button type="button" onClick={() => void loadAccountingData()} disabled={loading}>
                    <strong>Refresh accounting data</strong>
                    <span>{loading ? "Refreshing ledger..." : "Reload accounts, journals, and statement totals."}</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
        }
        actions={
          <div className="accounting-action-bar">
            <button className="accounting-action-btn is-refresh" type="button" onClick={() => void loadAccountingData()} disabled={loading}>
              <ModuleIcon name="refresh" /> Refresh
            </button>
            {!inWorkspace ? (
              <>
                <button className="accounting-action-btn is-journal" type="button" onClick={() => setModal("journal")}>
                  <ModuleIcon name="description" /> Journal Entry
                </button>
                <button className="accounting-action-btn is-period" type="button" onClick={() => setModal("period")}>
                  <ModuleIcon name="lock" /> Close Period
                </button>
                <button className="accounting-action-btn is-statement" type="button" onClick={() => setModal("statement")}>
                  <ModuleIcon name="receipt_long" /> Generate Statements
                </button>
              </>
            ) : null}
          </div>
        }
      />
      {modal === "journal" ? (
        <AccountingModal stage="journal" onStageChange={setModal} title="Automatic Journal Entry" tone="journal" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={submitJournal}>
            <label><span>Journal date</span><input type="date" value={journalForm.journalDate} onChange={(event) => setJournalForm((form) => ({ ...form, journalDate: event.target.value }))} required /></label>
            <label><span>Source module</span><select value={journalForm.referenceModule} onChange={(event) => setJournalForm((form) => ({ ...form, referenceModule: event.target.value }))}><option>BILLING</option><option>PHARMACY</option><option>INVENTORY</option><option>PAYROLL</option><option>BANK</option><option>MANUAL_ADJUSTMENT</option></select></label>
            <label><span>Reference ID</span><input value={journalForm.referenceId} onChange={(event) => setJournalForm((form) => ({ ...form, referenceId: event.target.value }))} placeholder="Payment, bill, payroll, or inventory ID" /></label>
            <label><span>Amount</span><input type="number" min="1" step="0.01" value={journalForm.amount} onChange={(event) => setJournalForm((form) => ({ ...form, amount: event.target.value }))} required /></label>
            <label><span>Debit account code</span><input value={journalForm.debitAccountCode} onChange={(event) => setJournalForm((form) => ({ ...form, debitAccountCode: event.target.value }))} required /></label>
            <label><span>Debit account name</span><input value={journalForm.debitAccountName} onChange={(event) => setJournalForm((form) => ({ ...form, debitAccountName: event.target.value }))} required /></label>
            <label><span>Debit account type</span><select value={journalForm.debitAccountType} onChange={(event) => setJournalForm((form) => ({ ...form, debitAccountType: event.target.value }))}><option>ASSET</option><option>EXPENSE</option><option>LIABILITY</option><option>EQUITY</option><option>REVENUE</option></select></label>
            <label><span>Credit account code</span><input value={journalForm.creditAccountCode} onChange={(event) => setJournalForm((form) => ({ ...form, creditAccountCode: event.target.value }))} required /></label>
            <label><span>Credit account name</span><input value={journalForm.creditAccountName} onChange={(event) => setJournalForm((form) => ({ ...form, creditAccountName: event.target.value }))} required /></label>
            <label><span>Credit account type</span><select value={journalForm.creditAccountType} onChange={(event) => setJournalForm((form) => ({ ...form, creditAccountType: event.target.value }))}><option>REVENUE</option><option>LIABILITY</option><option>EQUITY</option><option>ASSET</option><option>EXPENSE</option></select></label>
            <label className="is-wide"><span>Description</span><textarea value={journalForm.description} onChange={(event) => setJournalForm((form) => ({ ...form, description: event.target.value }))} required placeholder="Example: Cash receipt split to Lab, Pharmacy, and Theatre revenue accounts." /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Posting..." : "Post Journal"}</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "period" ? (
        <AccountingModal stage="period" onStageChange={setModal} title="Period Close Management" tone="period" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={submitPeriodClose}>
            <label><span>Period from</span><input type="date" value={periodForm.fromDate} onChange={(event) => setPeriodForm((form) => ({ ...form, fromDate: event.target.value }))} required /></label>
            <label><span>Period to</span><input type="date" value={periodForm.toDate} onChange={(event) => setPeriodForm((form) => ({ ...form, toDate: event.target.value }))} required /></label>
            <label className="is-wide"><span>Close reason / review note</span><textarea value={periodForm.reason} onChange={(event) => setPeriodForm((form) => ({ ...form, reason: event.target.value }))} placeholder="Reconciliations reviewed, all journals posted, finance manager approved close." required /></label>
            <div className="accounting-lock-warning">Closed periods are locked. Corrections must be posted as current-period adjusting journals with clear references.</div>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Closing..." : "Close Period"}</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "statement" ? (
        <AccountingModal stage="statement" onStageChange={setModal} title="Financial Statement Generation" tone="statement" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={submitStatement}>
            <label><span>Statement type</span><select value={statementForm.reportType} onChange={(event) => setStatementForm((form) => ({ ...form, reportType: event.target.value }))}><option value="PROFIT_LOSS">Income Statement</option><option value="BALANCE_SHEET">Balance Sheet</option><option value="CASH_FLOW">Cash Flow Statement</option></select></label>
            <label><span>From</span><input type="date" value={statementForm.fromDate} onChange={(event) => setStatementForm((form) => ({ ...form, fromDate: event.target.value }))} /></label>
            <label><span>To</span><input type="date" value={statementForm.toDate} onChange={(event) => setStatementForm((form) => ({ ...form, toDate: event.target.value }))} /></label>
            <label className="accounting-check"><input type="checkbox" checked={statementForm.boardPack} onChange={(event) => setStatementForm((form) => ({ ...form, boardPack: event.target.checked }))} /> Board/auditor presentation pack</label>
            <div className="accounting-statement-preview">
              <strong>Current snapshot</strong>
              <span>Revenue {formatKes(summary.revenue)}</span>
              <span>Assets {formatKes(summary.assets)}</span>
              <span>Cash closing {formatKes(summary.cashClosing)}</span>
            </div>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Generating..." : "Generate Statement"}</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "coa" ? (
        <AccountingModal stage="coa" onStageChange={setModal} title="Create Chart of Account" tone="journal" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/coa", coaForm), "Chart of Account created."); }}>
            <label><span>Code</span><input value={coaForm.code} onChange={(e) => setCoaForm({ ...coaForm, code: e.target.value })} required /></label>
            <label><span>Name</span><input value={coaForm.name} onChange={(e) => setCoaForm({ ...coaForm, name: e.target.value })} required /></label>
            <label><span>Type</span><select value={coaForm.type} onChange={(e) => setCoaForm({ ...coaForm, type: e.target.value })}><option>ASSET</option><option>LIABILITY</option><option>EQUITY</option><option>REVENUE</option><option>EXPENSE</option></select></label>
            <label className="accounting-check"><input type="checkbox" checked={coaForm.isControlAccount} onChange={(e) => setCoaForm({ ...coaForm, isControlAccount: e.target.checked })} /> Control / Summary Account (Non-Posting)</label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Save Account</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "apInvoice" ? (
        <AccountingModal stage="apInvoice" onStageChange={setModal} title="Register Supplier AP Invoice" tone="period" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/ap/invoices-register", apForm), "AP invoice registered."); }}>
            <label><span>Supplier ID</span><input value={apForm.supplierId} onChange={(e) => setApForm({ ...apForm, supplierId: e.target.value })} required /></label>
            <label><span>Supplier Name</span><input value={apForm.supplierName} onChange={(e) => setApForm({ ...apForm, supplierName: e.target.value })} required /></label>
            <label><span>Invoice #</span><input value={apForm.invoiceNumber} onChange={(e) => setApForm({ ...apForm, invoiceNumber: e.target.value })} required /></label>
            <label><span>Amount</span><input type="number" step="0.01" value={apForm.totalAmount} onChange={(e) => setApForm({ ...apForm, totalAmount: e.target.value })} required /></label>
            <label><span>GRN Ref (Optional 3-Way Match)</span><input value={apForm.grnId} onChange={(e) => setApForm({ ...apForm, grnId: e.target.value })} /></label>
            <label><span>Due Date</span><input type="date" value={apForm.dueDate} onChange={(e) => setApForm({ ...apForm, dueDate: e.target.value })} /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Register AP Invoice</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "expense" ? (
        <AccountingModal stage="expense" onStageChange={setModal} title="Submit Expense Request" tone="statement" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/expenses", expenseForm), "Expense request submitted."); }}>
            <label><span>Category</span><select value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}><option>UTILITIES</option><option>MAINTENANCE</option><option>MEDICAL_SUPPLIES</option><option>OFFICE_SUPPLIES</option><option>TRANSPORT</option><option>CONTRACTED_SERVICES</option></select></label>
            <label><span>Cost Center</span><input value={expenseForm.costCenterCode} onChange={(e) => setExpenseForm({ ...expenseForm, costCenterCode: e.target.value })} required /></label>
            <label><span>Payee</span><input value={expenseForm.payeeName} onChange={(e) => setExpenseForm({ ...expenseForm, payeeName: e.target.value })} required /></label>
            <label><span>Amount</span><input type="number" step="0.01" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} required /></label>
            <label className="is-wide"><span>Description</span><textarea value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} required /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Submit Expense</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "entBudget" ? (
        <AccountingModal stage="entBudget" onStageChange={setModal} title="Prepare Enterprise Budget" tone="journal" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/enterprise-budgets", entBudgetForm), "Budget prepared in DRAFT."); }}>
            <label><span>Budget Name</span><input value={entBudgetForm.budgetName} onChange={(e) => setEntBudgetForm({ ...entBudgetForm, budgetName: e.target.value })} required /></label>
            <label><span>Type</span><select value={entBudgetForm.budgetType} onChange={(e) => setEntBudgetForm({ ...entBudgetForm, budgetType: e.target.value })}><option>OPERATING</option><option>CAPEX</option><option>ANNUAL</option><option>PROJECT</option></select></label>
            <label><span>Cost Center</span><input value={entBudgetForm.costCenterId} onChange={(e) => setEntBudgetForm({ ...entBudgetForm, costCenterId: e.target.value })} required /></label>
            <label><span>Amount</span><input type="number" step="0.01" value={entBudgetForm.budgetAmount} onChange={(e) => setEntBudgetForm({ ...entBudgetForm, budgetAmount: e.target.value })} required /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Save Draft Budget</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "pettyCash" ? (
        <AccountingModal stage="pettyCash" onStageChange={setModal} title="Record Petty Cash Operation" tone="period" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/petty-cash", pettyForm), "Petty cash entry recorded."); }}>
            <label><span>Bank / Till Account ID</span><input value={pettyForm.bankAccountId} onChange={(e) => setPettyForm({ ...pettyForm, bankAccountId: e.target.value })} required /></label>
            <label><span>Type</span><select value={pettyForm.txnType} onChange={(e) => setPettyForm({ ...pettyForm, txnType: e.target.value })}><option>DISBURSEMENT</option><option>REPLENISHMENT</option><option>CASH_COUNT</option></select></label>
            <label><span>Amount</span><input type="number" step="0.01" value={pettyForm.amount} onChange={(e) => setPettyForm({ ...pettyForm, amount: e.target.value })} required /></label>
            <label className="is-wide"><span>Purpose</span><input value={pettyForm.purpose} onChange={(e) => setPettyForm({ ...pettyForm, purpose: e.target.value })} required /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Save</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "taxRule" ? (
        <AccountingModal stage="taxRule" onStageChange={setModal} title="Configure Tax Rule" tone="statement" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/tax-rules", taxForm), "Tax rule saved."); }}>
            <label><span>Tax Code</span><input value={taxForm.taxCode} onChange={(e) => setTaxForm({ ...taxForm, taxCode: e.target.value })} required /></label>
            <label><span>Tax Name</span><input value={taxForm.taxName} onChange={(e) => setTaxForm({ ...taxForm, taxName: e.target.value })} required /></label>
            <label><span>Rate %</span><input type="number" step="0.01" value={taxForm.ratePercent} onChange={(e) => setTaxForm({ ...taxForm, ratePercent: e.target.value })} required /></label>
            <label><span>Liability Account</span><input value={taxForm.accountCode} onChange={(e) => setTaxForm({ ...taxForm, accountCode: e.target.value })} required /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Save Rule</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "exchangeRate" ? (
        <AccountingModal stage="exchangeRate" onStageChange={setModal} title="Add Approved Exchange Rate" tone="statement" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/exchange-rates", rateForm), "Exchange rate added."); }}>
            <label><span>From Currency</span><input value={rateForm.fromCurrency} onChange={(e) => setRateForm({ ...rateForm, fromCurrency: e.target.value })} required /></label>
            <label><span>To Currency</span><input value={rateForm.toCurrency} onChange={(e) => setRateForm({ ...rateForm, toCurrency: e.target.value })} required /></label>
            <label><span>Rate</span><input type="number" step="0.0001" value={rateForm.rate} onChange={(e) => setRateForm({ ...rateForm, rate: e.target.value })} required /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Save Rate</button></footer>
          </form>
        </AccountingModal>
      ) : null}
      {modal === "mapping" ? (
        <AccountingModal stage="mapping" onStageChange={setModal} title="Configure Event-to-GL Account Mapping" tone="journal" onClose={() => setModal("")}>
          <form className="accounting-modal-form" onSubmit={(e) => { e.preventDefault(); void runGovAction(api.post("/finance-accounting/mappings", mappingForm), "Account mapping updated."); }}>
            <label><span>Source Module</span><select value={mappingForm.sourceModule} onChange={(e) => setMappingForm({ ...mappingForm, sourceModule: e.target.value })}><option>BILLING</option><option>PROCUREMENT</option><option>INVENTORY</option><option>PAYROLL</option><option>ASSETS</option></select></label>
            <label><span>Event Type</span><input value={mappingForm.eventType} onChange={(e) => setMappingForm({ ...mappingForm, eventType: e.target.value })} required /></label>
            <label><span>Debit Code</span><input value={mappingForm.debitAccountCode} onChange={(e) => setMappingForm({ ...mappingForm, debitAccountCode: e.target.value })} required /></label>
            <label><span>Credit Code</span><input value={mappingForm.creditAccountCode} onChange={(e) => setMappingForm({ ...mappingForm, creditAccountCode: e.target.value })} required /></label>
            <footer><button type="button" onClick={() => setModal("")}>Cancel</button><button type="submit" disabled={saving}>Save Mapping</button></footer>
          </form>
        </AccountingModal>
      ) : null}
    </>
  );
}

const ACCOUNTING_STAGES = [
  { key: "journal", title: "Journal Entry", subtitle: "Double-entry GL" },
  { key: "coa", title: "Chart of Account", subtitle: "Account master" },
  { key: "apInvoice", title: "AP Invoice", subtitle: "3-way match" },
  { key: "expense", title: "Expense Request", subtitle: "Cost center" },
  { key: "pettyCash", title: "Petty Cash", subtitle: "Till ops" },
  { key: "entBudget", title: "Enterprise Budget", subtitle: "Annual plan" },
  { key: "period", title: "Close Period", subtitle: "Period lock" },
  { key: "statement", title: "Statements", subtitle: "P&L / BS / CF" },
  { key: "taxRule", title: "Tax Rule", subtitle: "Statutory rate" },
  { key: "exchangeRate", title: "Exchange Rate", subtitle: "Multi-currency" },
  { key: "mapping", title: "GL Mapping", subtitle: "Event posting" },
] as const;

type AccountingModalKey = (typeof ACCOUNTING_STAGES)[number]["key"];

function AccountingModal({
  stage,
  onStageChange,
  title,
  tone,
  onClose,
  children,
}: {
  stage: AccountingModalKey;
  onStageChange: (next: AccountingModalKey) => void;
  title: string;
  tone: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Financial Accounting"
      moduleSubtitle="General ledger, AP/AR, treasury & budgets"
      stages={ACCOUNTING_STAGES}
      activeStage={stage}
      onStageChange={onStageChange}
      heading={title}
      banner={{
        label: "FINANCIAL ACCOUNTING",
        title,
        line: "Double-entry validated and audit logged.",
        chip: tone.toUpperCase(),
        chipTone: tone === "period" ? "warn" : "mid",
      }}
      hideFooter
    >
      {children}
    </StagedFormModal>
  );
}
