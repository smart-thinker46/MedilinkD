
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { hmisAlert, hmisPrompt } from "../components/workspace/ConfirmDialogProvider";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";

const money = (value: unknown) =>
  `Ksh ${Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;

const unwrap = (value: any) => value?.data?.data ?? value?.data ?? value ?? null;
const rowsFrom = (value: any): any[] => {
  const payload = unwrap(value);
  if (Array.isArray(payload)) return payload;
  return [payload?.items, payload?.rows, payload?.results, payload?.data].find(Array.isArray) || [];
};

const statusOptions = [
  "ALL",
  "DRAFT",
  "PENDING_PREAUTH",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "PARTIAL_PAYMENT",
  "PAID",
];

const initialClaim = {
  patientId: "",
  billId: "",
  provider: "SHA",
  policyNumber: "",
  claimAmount: "",
  diagnosisCodesVerified: false,
  procedureCodesVerified: false,
  documentsAttached: false,
  submitNow: true,
};

const initialPreauth = {
  claimId: "",
  patientId: "",
  procedureCode: "",
  procedureName: "",
  estimatedCost: "",
  urgency: "ROUTINE",
};

const initialPayment = {
  claimId: "",
  amount: "",
  method: "TRANSFER",
  referenceNumber: "",
  notes: "",
};

type InsuranceTab = "overview" | "payers" | "contracts" | "cob" | "coding" | "remittance";

const INSURANCE_TABS: Array<{ id: InsuranceTab; label: string }> = [
  { id: "overview", label: "Claims Workbench" },
  { id: "payers", label: "Payers & Plans" },
  { id: "contracts", label: "Versioned Contracts" },
  { id: "cob", label: "Coverage, COB & Eligibility" },
  { id: "coding", label: "Pre-Auth & Clinical Coding" },
  { id: "remittance", label: "Batches, Remittance & Denials" },
];

const initialCoverage = {
  patientId: "",
  provider: "SHA",
  policyNumber: "",
  schemeId: "",
  coverageType: "",
  expiryDate: "",
  employer: "",
  copayPercent: "",
  isPrincipal: true,
};

export default function InsuranceView() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [claims, setClaims] = useState<any[]>([]);
  const [preauths, setPreauths] = useState<any[]>([]);
  const [patientOptions, setPatientOptions] = useState<any[]>([]);
  const [billOptions, setBillOptions] = useState<any[]>([]);
  const [sourceErrors, setSourceErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [provider, setProvider] = useState("");
  const [selectedClaim, setSelectedClaim] = useState<any | null>(null);
  const [claimModal, setClaimModal] = useState(false);
  const [preauthModal, setPreauthModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [coverageModal, setCoverageModal] = useState(false);
  const [claimForm, setClaimForm] = useState(initialClaim);
  const [preauthForm, setPreauthForm] = useState(initialPreauth);
  const [paymentForm, setPaymentForm] = useState(initialPayment);
  const [coverageForm, setCoverageForm] = useState(initialCoverage);
  const [coverageResult, setCoverageResult] = useState<any>(null);
  const [coverageProfile, setCoverageProfile] = useState<any>(null);
  const [submitting, setSubmitting] = useState("");
  const [toast, setToast] = useState("");
  const [toastType, setToastType] = useState<"success" | "warning" | "error">("success");
  const [pollAlerts, setPollAlerts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<InsuranceTab>("overview");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<InsuranceTab>({
    moduleId: 14,
    validTabs: ["overview", "payers", "contracts", "cob", "coding", "remittance"],
    onTab: (next) => setActiveTab(next),
    onOverview: () => {
      setActiveTab("overview");
      setRcmModal("");
      setClaimModal(false);
      setPreauthModal(false);
      setPaymentModal(false);
      setCoverageModal(false);
    },
    onAction: (action) => {
      setClaimModal(false);
      setPreauthModal(false);
      setPaymentModal(false);
      setCoverageModal(false);
      if (action === "claim") {
        setRcmModal("");
        openClaimModal(selectedClaim || undefined);
      } else if (action === "preauth") {
        setRcmModal("");
        openPreauthModal(selectedClaim || undefined);
      } else if (action === "payment") {
        setRcmModal("");
        openPaymentModal(selectedClaim || undefined);
      } else if (action === "coverage") {
        setRcmModal("");
        openCoverageModal(selectedClaim || undefined);
      } else if (action === "coding-assign") {
        setRcmModal("coding");
      } else if (action === "remittance-import") {
        setRcmModal("remittance");
      } else if (
        action === "billGen" ||
        action === "payer" ||
        action === "plan" ||
        action === "contract" ||
        action === "coding" ||
        action === "remittance" ||
        action === "adjudicate"
      ) {
        setRcmModal(action);
      }
    },
  });
  const [rcmState, setRcmState] = useState({
    payers: [] as any[],
    plans: [] as any[],
    contracts: [] as any[],
    rcmClaims: [] as any[],
    batches: [] as any[],
    remittances: [] as any[],
    remittanceLines: [] as any[],
    denials: [] as any[],
    appeals: [] as any[],
    codingQueries: [] as any[],
    rules: [] as any[],
    enterpriseDash: null as any,
  });
  const [payerForm, setPayerForm] = useState({ payerCode: "", payerName: "", payerType: "INSURANCE_COMPANY", submissionChannel: "MANUAL_PORTAL", apiEndpoint: "", statusEndpoint: "", eligibilityEndpoint: "", authScheme: "BEARER", apiKey: "", webhookSecret: "", claimsContact: "" });
  const [adjudicateForm, setAdjudicateForm] = useState({ claimId: "", outcome: "ACCEPTED", approvedAmount: "", deniedAmount: "0", responseCode: "", responseNotes: "" });
  const [planForm, setPlanForm] = useState({ payerId: "", planCode: "", planName: "", coverageCategory: "COMPREHENSIVE", annualLimit: "", defaultCopayPercent: "0", defaultDeductible: "0" });
  const [contractForm, setContractForm] = useState({ payerId: "", planId: "", contractName: "", effectiveFrom: new Date().toISOString().slice(0, 10), copayPercent: "0", deductibleAmount: "0", annualLimit: "", tariffCode: "", tariffAmount: "" });
  const [billGenForm, setBillGenForm] = useState({ billId: "", policyId: "", primaryDiagnosisCode: "" });
  const [cobResult, setCobResult] = useState<any>(null);
  const [cobGross, setCobGross] = useState("10000");
  const [codingForm, setCodingForm] = useState({ claimId: "", primaryDiagnosisCode: "", procedureCodes: "", medicalNecessityNote: "" });
  const [remImportForm, setRemImportForm] = useState({ payerName: "SHA", remittanceNumber: "", claimId: "", allowedAmount: "", paidAmount: "", contractualAdjustment: "0", patientResponsibility: "0", deniedAmount: "0" });
  const [rcmModal, setRcmModal] = useState<"" | "payer" | "plan" | "contract" | "billGen" | "coding" | "remittance" | "adjudicate">("");

  function showToast(message: string, type: "success" | "warning" | "error" = "success") {
    setToast(message);
    setToastType(type);
    window.setTimeout(() => setToast(""), type === "success" ? 2600 : 4200);
  }

  const loadData = async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        api.get("/insurance/dashboard"),
        api.get("/insurance/claims", {
          params: {
            ...(status !== "ALL" ? { status } : {}),
            ...(provider.trim() ? { provider: provider.trim() } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
        api.get("/insurance/pre-authorizations"),
        api.get("/tenant/patients", { params: { limit: 500 } }),
        api.get("/billing/bills", { params: { limit: 500 } }),
        api.get("/revenue-cycle/payers"),
        api.get("/revenue-cycle/plans"),
        api.get("/revenue-cycle/contracts"),
        api.get("/revenue-cycle/claims", { params: { limit: 200 } }),
        api.get("/revenue-cycle/batches"),
        api.get("/revenue-cycle/remittances", { params: { limit: 100 } }),
        api.get("/revenue-cycle/remittance-lines"),
        api.get("/revenue-cycle/claim-denials", { params: { limit: 100 } }),
        api.get("/revenue-cycle/appeals", { params: { limit: 100 } }),
        api.get("/revenue-cycle/coding/queries"),
        api.get("/revenue-cycle/validation-rules"),
        api.get("/revenue-cycle/enterprise-dashboard"),
      ]);
      const labels = ["dashboard", "claims", "pre-authorisations", "patients", "invoices"];
      const failed = results.slice(0, 5).flatMap((result, index) => result.status === "rejected" ? [`${labels[index]}${result.reason?.response?.status ? ` (${result.reason.response.status})` : ""}`] : []);
      setSourceErrors(failed);
      const val = (i: number) => (results[i]?.status === "fulfilled" ? (results[i] as any).value : null);
      setDashboard(val(0) ? unwrap(val(0)) || null : null);
      const nextClaims = val(1) ? rowsFrom(val(1)) : [];
      setClaims(nextClaims);
      setSelectedClaim((current: any | null) =>
        current ? nextClaims.find((claim: any) => claim.id === current.id) || current : current,
      );
      setPreauths(val(2) ? rowsFrom(val(2)) : []);
      setPatientOptions(val(3) ? rowsFrom(val(3)) : []);
      setBillOptions(val(4) ? rowsFrom(val(4)) : []);
      setRcmState({
        payers: rowsFrom(val(5)),
        plans: rowsFrom(val(6)),
        contracts: rowsFrom(val(7)),
        rcmClaims: rowsFrom(val(8)),
        batches: rowsFrom(val(9)),
        remittances: rowsFrom(val(10)),
        remittanceLines: rowsFrom(val(11)),
        denials: rowsFrom(val(12)),
        appeals: rowsFrom(val(13)),
        codingQueries: rowsFrom(val(14)),
        rules: rowsFrom(val(15)),
        enterpriseDash: unwrap(val(16)) || null,
      });
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Failed to load insurance data."), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [status, provider]);
  useLiveRefresh(() => void loadData(), { intervalMs: 30000 });

  const filteredClaims = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return claims;
    return claims.filter((claim) =>
      [
        claim.id,
        claim.claimNumber,
        claim.insurerClaimNumber,
        claim.patientId,
        claim.insuranceProvider,
        claim.policyNumber,
        claim.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [claims, search]);

  const stats = [
    { label: "Total Claims", value: dashboard?.totals?.totalClaims || claims.length, color: "#1e3a8a" },
    { label: "SHA / Insurer Pending", value: (dashboard?.totals?.submitted || 0) + (dashboard?.totals?.pending || 0), color: "#d97706" },
    { label: "Pre-Auth Open", value: dashboard?.totals?.openPreAuthorizations || 0, color: "#7c3aed" },
    { label: "Approved", value: dashboard?.totals?.approved || 0, color: "#16a34a" },
    { label: "Rejected", value: dashboard?.totals?.rejected || 0, color: "#dc2626" },
    { label: "Payments", value: dashboard?.totals?.paymentRecords || 0, color: "#2563eb" },
    { label: "Outstanding", value: money(dashboard?.totals?.outstandingAmount), color: "#0d9488" },
  ];

  const openClaimModal = (claim?: any) => {
    setClaimForm({
      ...initialClaim,
      patientId: claim?.patientId || "",
      billId: claim?.invoiceId && claim.invoiceId !== "UNKNOWN" ? claim.invoiceId : "",
      provider: claim?.insuranceProvider || "SHA",
      policyNumber: claim?.policyNumber || "",
      claimAmount: claim?.claimAmount ? String(claim.claimAmount) : "",
    });
    setClaimModal(true);
  };

  const openPreauthModal = (claim?: any) => {
    setPreauthForm({
      ...initialPreauth,
      claimId: claim?.id || "",
      patientId: claim?.patientId || "",
      estimatedCost: claim?.claimAmount ? String(claim.claimAmount) : "",
    });
    setPreauthModal(true);
  };

  const openPaymentModal = (claim?: any) => {
    const target = claim || selectedClaim;
    setPaymentForm({
      ...initialPayment,
      claimId: target?.id || "",
      amount: target?.outstanding ? String(target.outstanding) : target?.approvedAmount ? String(target.approvedAmount) : "",
    });
    setPaymentModal(true);
  };

  const openCoverageModal = (claim?: any) => {
    setCoverageForm({
      ...initialCoverage,
      patientId: claim?.patientId || selectedClaim?.patientId || "",
      provider: claim?.insuranceProvider || "SHA",
      policyNumber: claim?.policyNumber || "",
    });
    setCoverageResult(null);
    setCoverageProfile(null);
    setCoverageModal(true);
  };

  const verifyCoverage = async () => {
    if (!coverageForm.provider.trim() || !coverageForm.policyNumber.trim()) {
      showToast("Provider and policy/member number are required.", "warning");
      return;
    }
    setSubmitting("coverage-verify");
    try {
      const response = await api.post("/tenant/patients/insurance/eligibility", {
        provider: coverageForm.provider,
        policyNumber: coverageForm.policyNumber,
        expiryDate: coverageForm.expiryDate || undefined,
        visitType: coverageForm.coverageType || "OUTPATIENT",
      });
      setCoverageResult(unwrap(response));
      showToast("Eligibility verified against the configured payer gateway.", "success");
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Eligibility verification failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const loadCoverageProfile = async () => {
    if (!coverageForm.patientId.trim()) {
      showToast("Patient ID is required to load coverage history.", "warning");
      return;
    }
    setSubmitting("coverage-load");
    try {
      const response = await api.get(`/insurance/patient/${encodeURIComponent(coverageForm.patientId.trim())}/profile`);
      const profile = unwrap(response);
      setCoverageProfile(profile);
      const active = profile?.activeInsurance;
      if (active) {
        setCoverageForm((current) => ({
          ...current,
          provider: active.provider || current.provider,
          policyNumber: active.policyNumber || current.policyNumber,
          schemeId: active.schemeId || current.schemeId,
          coverageType: active.coverageType || current.coverageType,
          expiryDate: active.expiryDate ? String(active.expiryDate).slice(0, 10) : current.expiryDate,
          employer: active.employer || current.employer,
          copayPercent: active.copayPercent == null ? current.copayPercent : String(active.copayPercent),
          isPrincipal: active.isPrincipal ?? current.isPrincipal,
        }));
      }
      showToast("Patient coverage profile loaded.", "success");
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Coverage profile could not be loaded."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const saveCoverage = async () => {
    if (!coverageForm.patientId.trim() || !coverageForm.provider.trim()) {
      showToast("Patient ID and provider are required.", "warning");
      return;
    }
    setSubmitting("coverage-save");
    try {
      await api.post("/insurance/profile", {
        ...coverageForm,
        copayPercent: coverageForm.copayPercent === "" ? undefined : Number(coverageForm.copayPercent),
      });
      showToast("Patient insurance coverage saved.", "success");
      await loadCoverageProfile();
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Coverage could not be saved."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const submitClaim = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting("claim");
    try {
      const response = await api.post("/insurance/claim", {
        ...claimForm,
        insuranceProvider: claimForm.provider,
        claimAmount: Number(claimForm.claimAmount),
        submitNow: false,
      });
      const claimId = response.data?.id;
      if (claimForm.submitNow && claimId) {
        await api.post(`/insurance/claim/${claimId}/submit`, {
          diagnosisCodesVerified: claimForm.diagnosisCodesVerified,
          procedureCodesVerified: claimForm.procedureCodesVerified,
          documentsAttached: claimForm.documentsAttached,
        });
      }
      showToast(claimForm.submitNow ? "Claim submitted electronically and acknowledged." : "Claim saved as draft.", "success");
      setClaimModal(false);
      setClaimForm(initialClaim);
      await loadData();
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Claim submission failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const submitPreauth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting("preauth");
    try {
      await api.post("/insurance/pre-authorization", {
        ...preauthForm,
        estimatedCost: Number(preauthForm.estimatedCost),
      });
      showToast("Pre-authorisation request submitted to insurer workflow.", "success");
      setPreauthModal(false);
      setPreauthForm(initialPreauth);
      await loadData();
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Pre-authorisation failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const submitExistingClaim = async (claim: any) => {
    setSubmitting(`submit-${claim.id}`);
    try {
      const response = await api.post(`/insurance/claim/${claim.id}/submit`, {
        diagnosisCodesVerified: true,
        procedureCodesVerified: true,
        documentsAttached: true,
      });
      showToast(`Submitted. Tracking: ${response.data?.acknowledgement?.trackingNumber || "received"}`, "success");
      await loadData();
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Electronic submission failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const updateClaimStatus = async (claim: any, nextStatus: string) => {
    const reason =
      nextStatus === "REJECTED"
        ? (await hmisPrompt("Rejection reason:", "", { title: "Reject Insurance Claim" })) || ""
        : "";
    if (nextStatus === "REJECTED" && !reason.trim()) return;
    setSubmitting(`${nextStatus}-${claim.id}`);
    try {
      await api.patch(`/insurance/claim/${claim.id}/status`, {
        status: nextStatus,
        reason,
        approvedAmount: nextStatus === "APPROVED" ? claim.claimAmount : undefined,
      });
      showToast(`Claim moved to ${nextStatus}.`, nextStatus === "REJECTED" ? "warning" : "success");
      await loadData();
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Claim status update failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const pollStatuses = async () => {
    setSubmitting("poll");
    try {
      const response = await api.post("/insurance/claims/poll-status", {
        provider: provider.trim(),
      });
      setPollAlerts(response.data?.alerts || []);
      showToast(
        `${response.data?.monitoredClaims || 0} claim(s) polled, ${response.data?.alertCount || response.data?.alerts?.length || 0} alert(s).`,
        response.data?.alerts?.length ? "warning" : "success",
      );
      await loadData();
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Claim status polling failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const recordPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting("payment");
    try {
      if (!paymentForm.claimId.trim()) throw new Error("Claim ID is required.");
      await api.post(`/insurance/claim/${paymentForm.claimId}/payment`, {
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        referenceNumber: paymentForm.referenceNumber,
        notes: paymentForm.notes,
      });
      showToast("Insurer payment recorded and claim balance updated.", "success");
      setPaymentModal(false);
      setPaymentForm(initialPayment);
      await loadData();
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Payment recording failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const runRcmAction = async (key: string, fn: Promise<any>, okMsg: string, closeRcmModal = true) => {
    setSubmitting(key);
    try {
      const res = await fn;
      if (closeRcmModal) setRcmModal("");
      showToast(okMsg, "success");
      await loadData();
      return unwrap(res);
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "RCM operation failed."), "error");
      return null;
    } finally {
      setSubmitting("");
    }
  };

  const savePayerSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runRcmAction("payer", api.post("/revenue-cycle/payers", payerForm), "Payer saved to directory.");
  };

  const savePlanSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runRcmAction(
      "plan",
      api.post("/revenue-cycle/plans", {
        ...planForm,
        annualLimit: planForm.annualLimit ? Number(planForm.annualLimit) : undefined,
        defaultCopayPercent: Number(planForm.defaultCopayPercent || 0),
        defaultDeductible: Number(planForm.defaultDeductible || 0),
      }),
      "Insurance plan saved.",
    );
  };

  const saveContractSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runRcmAction(
      "contract",
      api.post("/revenue-cycle/contracts", {
        ...contractForm,
        copayPercent: Number(contractForm.copayPercent || 0),
        deductibleAmount: Number(contractForm.deductibleAmount || 0),
        annualLimit: contractForm.annualLimit ? Number(contractForm.annualLimit) : undefined,
        tariffRules: contractForm.tariffCode.trim() ? { [contractForm.tariffCode.trim()]: Number(contractForm.tariffAmount || 0) } : {},
        submitForApproval: true,
      }),
      "Contract & initial version created (pending SoD approval).",
    );
  };

  const generateClaimFromBillSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runRcmAction("billGen", api.post("/revenue-cycle/claims/generate-from-bill", billGenForm), "Claim generated from authoritative Billing invoice.");
  };

  const saveCodingSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runRcmAction(
      "coding",
      api.post("/revenue-cycle/coding/assign", {
        ...codingForm,
        procedureCodes: codingForm.procedureCodes.split(",").map((s) => s.trim()).filter(Boolean),
      }),
      "Clinical coding saved with audit trail.",
    );
  };

  const exportClaimFile = async (claimId: string, format: "FHIR_JSON" | "EDI_X12" | "CSV") => {
    setSubmitting(`exp-${claimId}`);
    try {
      const res = await api.get(`/revenue-cycle/claims/${claimId}/export`, { params: { format } });
      const pkg = unwrap(res);
      const text = typeof pkg?.content === "string" ? pkg.content : JSON.stringify(pkg?.content || {}, null, 2);
      const blob = new Blob([text], { type: pkg?.contentType || "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = pkg?.filename || `claim-${claimId}.${format.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Exported ${pkg?.filename || format} successfully.`, "success");
    } catch (err: any) {
      showToast(String(err?.response?.data?.message || err?.message || "Claim export failed."), "error");
    } finally {
      setSubmitting("");
    }
  };

  const saveAdjudicationSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runRcmAction(
      "adjudicate",
      api.post(`/revenue-cycle/claims/${adjudicateForm.claimId}/adjudicate`, {
        outcome: adjudicateForm.outcome,
        approvedAmount: adjudicateForm.approvedAmount !== "" ? Number(adjudicateForm.approvedAmount) : undefined,
        deniedAmount: Number(adjudicateForm.deniedAmount || 0),
        responseCode: adjudicateForm.responseCode || undefined,
        responseNotes: adjudicateForm.responseNotes || undefined,
      }),
      "Claim adjudication recorded.",
    );
  };

  const importRemittanceSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runRcmAction(
      "remittance",
      api.post("/revenue-cycle/remittances/import", {
        payerName: remImportForm.payerName,
        remittanceNumber: remImportForm.remittanceNumber || undefined,
        lines: [
          {
            claimId: remImportForm.claimId || undefined,
            allowedAmount: Number(remImportForm.allowedAmount || remImportForm.paidAmount || 0),
            paidAmount: Number(remImportForm.paidAmount || 0),
            contractualAdjustment: Number(remImportForm.contractualAdjustment || 0),
            patientResponsibility: Number(remImportForm.patientResponsibility || 0),
            deniedAmount: Number(remImportForm.deniedAmount || 0),
          },
        ],
      }),
      "Remittance advice imported (unsettled — await verified cash receipt).",
    );
  };

  return (
    <div className="patients-view insurance-view">
      <header className="pv-header">
        <div>
          <h1 className="pv-title">Insurance Claims</h1>
          <p className="pv-subtitle">Electronic SHA and private insurer pre-authorisation, claim submission, and status monitoring.</p>
        </div>
        <div className="insurance-actions">
          <button className="insurance-btn is-muted" type="button" onClick={loadData}>Refresh</button>
          <button className="insurance-btn is-amber" type="button" disabled={submitting === "poll"} onClick={pollStatuses}>
            {submitting === "poll" ? "Polling..." : "Poll Status"}
          </button>
          <button className="insurance-btn is-purple" type="button" onClick={() => openPreauthModal(selectedClaim || undefined)}>
            <ModuleIcon name="shield" /> Pre-Auth Request
          </button>
          <button className="insurance-btn is-blue" type="button" onClick={() => openPaymentModal(selectedClaim || undefined)}>
            Record Payment
          </button>
          <button className="insurance-btn is-teal" type="button" onClick={() => openCoverageModal(selectedClaim || undefined)}>
            Coverage &amp; Eligibility
          </button>
          <button className="insurance-btn is-green" type="button" onClick={() => openClaimModal(selectedClaim || undefined)}>
            <ModuleIcon name="shield" /> New Claim
          </button>
        </div>
      </header>

      <section className="pv-stats insurance-stats">
        {stats.map((stat) => (
          <article key={stat.label} className="pv-stat-card" style={{ borderLeftColor: stat.color }}>
            <p className="pv-stat-label">{stat.label}</p>
            <p className="pv-stat-value">{stat.value}</p>
          </article>
        ))}
      </section>

      <ChartRow>
        <DonutChartCard
          title="Claims Status Mix"
          subtitle="Lifecycle distribution of claims in view"
          centerLabel="Claims"
          data={Object.entries(
            filteredClaims.reduce<Record<string, number>>((acc, c: any) => {
              const st = String(c?.status || c?.claimStatus || "DRAFT").toUpperCase();
              acc[st] = (acc[st] || 0) + 1;
              return acc;
            }, {}),
          ).map(([label, value]) => ({
            label: label.replace(/_/g, " "),
            value,
            color:
              label === "APPROVED" || label === "PAID" || label === "SETTLED"
                ? "#16a34a"
                : label === "DENIED" || label === "REJECTED"
                  ? "#dc2626"
                  : label === "PENDING_PREAUTH" || label === "UNDER_REVIEW"
                    ? "#f59e0b"
                    : label === "SUBMITTED"
                      ? "#2563eb"
                      : "#64748b",
          }))}
        />
        <BarChartCard
          title="Claim Value by Payer"
          subtitle="Top insurers by billed claim amount"
          formatValue={(v) => money(v)}
          data={Object.entries(
            filteredClaims.reduce<Record<string, number>>((acc, c: any) => {
              const p = String(c?.provider || c?.payerName || c?.insurer || "Unspecified");
              acc[p] = (acc[p] || 0) + Number(c?.claimAmount ?? c?.totalBilled ?? c?.amount ?? 0);
              return acc;
            }, {}),
          )
            .sort((a, b) => b[1] - a[1])
            .map(([label, value], idx) => ({
              label,
              value,
              color: ["#059669", "#2563eb", "#7c3aed", "#0d9488", "#f59e0b", "#dc2626"][idx % 6],
            }))}
        />
      </ChartRow>

      {!inWorkspace ? (
        <nav className="insurance-tabs" aria-label="Enterprise Insurance and RCM Workspaces" style={{ display: "flex", gap: "8px", flexWrap: "wrap", margin: "12px 0" }}>
          {INSURANCE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`insurance-btn ${activeTab === tab.id ? "is-green" : "is-muted"}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
          <button type="button" className="insurance-btn is-blue" onClick={() => setRcmModal("billGen")}>
            Generate Claim from Bill
          </button>
        </nav>
      ) : null}

      {activeTab === "overview" ? (
      <>

      <section className="module-filter-panel insurance-filter">
        <label className="module-filter-field">
          <span>Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Claim, patient, SHA/private payer, policy..." />
        </label>
        <label className="module-filter-field">
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {statusOptions.map((option) => <option key={option} value={option}>{option.replace("_", " ")}</option>)}
          </select>
        </label>
        <label className="module-filter-field">
          <span>Provider</span>
          <input value={provider} onChange={(event) => setProvider(event.target.value)} placeholder="SHA, Jubilee, AAR..." />
        </label>
      </section>

      {pollAlerts.length ? (
        <section className="insurance-alert-panel">
          <strong>Turnaround alerts</strong>
          {pollAlerts.slice(0, 4).map((alert) => (
            <span key={alert.claimId}>{alert.message} Claim {String(alert.claimId).slice(0, 8).toUpperCase()} is {alert.agingDays} days old.</span>
          ))}
        </section>
      ) : null}

      {sourceErrors.length ? (
        <section className="insurance-source-warning" role="status">
          <strong>Some insurance data sources need attention</strong>
          <span>{sourceErrors.join(", ")}. Available data remains visible; refresh after checking permissions or connectivity.</span>
        </section>
      ) : null}

      <main className="insurance-layout">
        <section className="pv-table-wrap insurance-table-wrap">
          <table className="pv-table">
            <thead>
              <tr>
                <th>Claim</th>
                <th>Patient</th>
                <th>Payer</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Age</th>
                <th>Tracking</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="pv-empty">Loading insurance claims...</td></tr>
              ) : filteredClaims.length === 0 ? (
                <tr><td colSpan={8} className="pv-empty">No insurance claims found.</td></tr>
              ) : filteredClaims.map((claim) => (
                <tr
                  key={claim.id}
                  className={`insurance-clickable-row${selectedClaim?.id === claim.id ? " is-selected" : ""}`}
                  tabIndex={0}
                  aria-selected={selectedClaim?.id === claim.id}
                  title="Click to view claim details"
                  onClick={() => setSelectedClaim(claim)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedClaim(claim);
                    }
                  }}
                >
                  <td className="pv-name">{String(claim.claimNumber || claim.id).slice(0, 12).toUpperCase()}</td>
                  <td>{claim.patientId}</td>
                  <td>{String(claim.insuranceProvider || "")}</td>
                  <td>{money(claim.claimAmount)}</td>
                  <td><span className={`insurance-status is-${String(claim.status).toLowerCase()}`}>{String(claim.status).replace("_", " ")}</span></td>
                  <td>{claim.agingDays || 0}d</td>
                  <td>{claim.insurerClaimNumber || "-"}</td>
                  <td>
                    <div className="insurance-row-actions" onClick={(event) => event.stopPropagation()}>
                      {["DRAFT", "PENDING"].includes(String(claim.status)) ? (
                        <button type="button" onClick={() => submitExistingClaim(claim)}>Submit</button>
                      ) : null}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await api.get(`/insurance/claim/${claim.id}/scrub`);
                            const data = res.data;
                            if (data.clean) {
                              showToast(`Claim is clean! Scrub score: ${data.score}%`, "success");
                            } else {
                              const issueMsgs = (data.issues || []).map((i: any) => `• [${i.severity}] ${i.message}`).join("\n");
                              await hmisAlert(`Scrub Score: ${data.score}%\n\nIssues found:\n${issueMsgs}`, { title: "Claim Scrub Report" });
                            }
                          } catch (err: any) {
                            showToast(String(err?.response?.data?.message || err?.message || "Claim scrub failed"), "error");
                          }
                        }}
                      >
                        Scrub
                      </button>
                      <button type="button" onClick={() => openPreauthModal(claim)}>Pre-Auth</button>
                      {["UNDER_REVIEW", "SUBMITTED"].includes(String(claim.status)) ? (
                        <>
                          <button type="button" onClick={() => updateClaimStatus(claim, "APPROVED")}>Approve</button>
                          <button type="button" className="is-danger" onClick={() => updateClaimStatus(claim, "REJECTED")}>Reject</button>
                        </>
                      ) : null}
                      {["APPROVED", "PARTIAL_PAYMENT"].includes(String(claim.status)) ? (
                        <button type="button" onClick={() => openPaymentModal(claim)}>Payment</button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="insurance-detail">
          <div className="insurance-detail-head">
            <span>Selected Claim</span>
            <strong>{selectedClaim ? String(selectedClaim.id).slice(0, 8).toUpperCase() : "None"}</strong>
          </div>
          {selectedClaim ? (
            <>
              <div className="insurance-detail-grid">
                <span>Payer<strong>{String(selectedClaim.insuranceProvider || "")}</strong></span>
                <span>Status<strong>{String(selectedClaim.status).replace("_", " ")}</strong></span>
                <span>Claimed<strong>{money(selectedClaim.claimAmount)}</strong></span>
                <span>Approved<strong>{money(selectedClaim.approvedAmount)}</strong></span>
                <span>Paid<strong>{money(selectedClaim.totalPaid)}</strong></span>
                <span>Outstanding<strong>{money(selectedClaim.outstanding)}</strong></span>
              </div>
              <h3>Pre-Authorisations</h3>
              <div className="insurance-mini-list">
                {preauths.filter((row) => row.claimId === selectedClaim.id).slice(0, 4).map((row) => (
                  <p key={row.preAuthId || row.id}><strong>{row.status}</strong>{row.procedureName || row.procedureCode || "Procedure"} - {money(row.estimatedCost)}</p>
                ))}
                {!preauths.some((row) => row.claimId === selectedClaim.id) ? <p>No pre-authorisation recorded.</p> : null}
              </div>
              <h3>Line Items</h3>
              <div className="insurance-mini-list">
                {Array.isArray(selectedClaim.lineItems) && selectedClaim.lineItems.length ? selectedClaim.lineItems.slice(0, 5).map((item: any, index: number) => (
                  <p key={`${item.lineItemId || index}`}><strong>{item.description || item.code || "Item"}</strong>{money(item.total)}</p>
                )) : <p>No claim line items loaded.</p>}
              </div>
              <h3>Payments</h3>
              <div className="insurance-mini-list">
                {Array.isArray(selectedClaim.payments) && selectedClaim.payments.length ? selectedClaim.payments.slice(0, 5).map((payment: any, index: number) => (
                  <p key={`${payment.paymentId || index}`}><strong>{money(payment.amount)}</strong>{payment.method || "TRANSFER"} {payment.referenceNumber ? `- ${payment.referenceNumber}` : ""}</p>
                )) : <p>No insurer payments recorded.</p>}
              </div>
              <button className="insurance-detail-action" type="button" onClick={() => openCoverageModal(selectedClaim)}>
                Review patient coverage
              </button>
            </>
          ) : (
            <p className="pv-empty">Click a claim row to review submission, pre-auth, payment, and monitoring details.</p>
          )}
        </aside>
      </main>
      </>
      ) : null}

      {activeTab === "payers" ? (
        <section className="pv-table-wrap insurance-table-wrap" style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", gap: "8px", flexWrap: "wrap" }}>
            <div>
              <h2>Payer Directory &amp; Associated Plans</h2>
              <p>{rcmState.payers.length} configured payer(s), {rcmState.plans.length} plan(s)</p>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="button" className="insurance-btn is-green" onClick={() => setRcmModal("payer")}>New Payer</button>
              <button type="button" className="insurance-btn is-blue" onClick={() => setRcmModal("plan")}>New Plan</button>
            </div>
          </div>
          <table className="pv-table">
            <thead><tr><th>Code</th><th>Payer Name</th><th>Type</th><th>Channel</th><th>Status</th><th>Receivable</th><th>Actions</th></tr></thead>
            <tbody>
              {rcmState.payers.length ? rcmState.payers.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.payerCode}</td>
                  <td className="pv-name">{p.payerName}</td>
                  <td>{p.payerType}</td>
                  <td>{p.submissionChannel}</td>
                  <td><span className="insurance-status">{p.status}</span></td>
                  <td>{money(p.metrics?.outstandingBalance)}</td>
                  <td>
                    <button type="button" onClick={() => void runRcmAction(`payer-st-${p.id}`, api.patch(`/revenue-cycle/payers/${p.id}/status`, { status: p.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }), "Payer status updated.", false)}>
                      {p.status === "ACTIVE" ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              )) : <tr><td colSpan={7} className="pv-empty">No payers configured yet. Create a payer to manage contracts and plans.</td></tr>}
            </tbody>
          </table>
          <h3 style={{ marginTop: "18px" }}>Insurance Plans ({rcmState.plans.length})</h3>
          <table className="pv-table">
            <thead><tr><th>Plan Code</th><th>Plan Name</th><th>Payer</th><th>Copay %</th><th>Deductible</th><th>Annual Limit</th><th>Version</th></tr></thead>
            <tbody>
              {rcmState.plans.length ? rcmState.plans.map((pl: any) => (
                <tr key={pl.id}>
                  <td>{pl.planCode}</td><td>{pl.planName}</td><td>{pl.payer?.payerName || pl.payerId}</td><td>{pl.defaultCopayPercent}%</td><td>{money(pl.defaultDeductible)}</td><td>{pl.annualLimit ? money(pl.annualLimit) : "Unlimited"}</td><td>v{pl.version}</td>
                </tr>
              )) : <tr><td colSpan={7} className="pv-empty">No insurance plans registered yet.</td></tr>}
            </tbody>
          </table>
        </section>
      ) : null}

      {activeTab === "contracts" ? (
        <section className="pv-table-wrap insurance-table-wrap" style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div>
              <h2>Effective-Dated Versioned Payer Contracts</h2>
              <p>Historical contract versions are preserved immutably with SoD approval.</p>
            </div>
            <button type="button" className="insurance-btn is-green" onClick={() => setRcmModal("contract")}>New Contract</button>
          </div>
          <table className="pv-table">
            <thead><tr><th>Contract</th><th>Payer</th><th>Latest Version</th><th>Copay / Deductible</th><th>Approval</th><th>Actions</th></tr></thead>
            <tbody>
              {rcmState.contracts.length ? rcmState.contracts.map((c: any) => {
                const latest = c.versions?.[0];
                return (
                  <tr key={c.id}>
                    <td className="pv-name">{c.contractName} ({c.contractCode})</td>
                    <td>{c.payer?.payerName || c.payerId}</td>
                    <td>v{latest?.versionNumber || 1} ({latest?.effectiveFrom ? String(latest.effectiveFrom).slice(0, 10) : "-"})</td>
                    <td>{latest?.copayPercent || 0}% / {money(latest?.deductibleAmount || 0)}</td>
                    <td><span className="insurance-status">{latest?.approvalStatus || "DRAFT"}</span></td>
                    <td>
                      {latest && latest.approvalStatus !== "APPROVED" ? (
                        <button type="button" onClick={() => void runRcmAction(`ctr-app-${latest.id}`, api.post(`/revenue-cycle/contract-versions/${latest.id}/approve`), "Contract version approved (SoD verified).", false)}>
                          Approve Version
                        </button>
                      ) : <span>Approved</span>}
                    </td>
                  </tr>
                );
              }) : <tr><td colSpan={6} className="pv-empty">No payer contracts defined yet.</td></tr>}
            </tbody>
          </table>
        </section>
      ) : null}

      {activeTab === "cob" ? (
        <section className="pv-table-wrap insurance-table-wrap" style={{ padding: "16px" }}>
          <h2>Patient Coverage, Multi-Payer Coordination of Benefits (COB) &amp; Eligibility</h2>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginBottom: "12px" }}>
            <input value={coverageForm.patientId} onChange={(e) => setCoverageForm({ ...coverageForm, patientId: e.target.value })} placeholder="Patient ID for COB / Eligibility" list="insurance-patient-options" />
            <input type="number" min="1" value={cobGross} onChange={(e) => setCobGross(e.target.value)} placeholder="Gross Amount" />
            <button type="button" className="insurance-btn is-teal" onClick={openCoverageModal}>Manage Policy &amp; Verify</button>
            <button type="button" className="insurance-btn is-purple" onClick={async () => {
              if (!coverageForm.patientId.trim()) return showToast("Enter Patient ID first.", "warning");
              const res = await runRcmAction("cob-calc", api.post("/revenue-cycle/cob/calculate", { patientId: coverageForm.patientId.trim(), grossAmount: Number(cobGross || 0) }), "COB benefit split calculated.", false);
              if (res) setCobResult(res);
            }}>Calculate COB Split</button>
          </div>
          {cobResult ? (
            <div className="insurance-profile-note" style={{ marginBottom: "12px" }}>
              <strong>COB Split — Gross {money(cobResult.grossAmount)}</strong>
              <span>Payer Cover: {money(cobResult.totalPayerCoverage)} · Patient Responsibility: {money(cobResult.patientResponsibility)} ({(cobResult.allocations || []).length} policy layer(s))</span>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "coding" ? (
        <section className="pv-table-wrap insurance-table-wrap" style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h2>Pre-Authorizations &amp; Clinical Coding Governance</h2>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="insurance-btn is-purple" onClick={() => openPreauthModal()}>New Pre-Auth</button>
              <button type="button" className="insurance-btn is-blue" onClick={() => setRcmModal("coding")}>Assign ICD/CPT Coding</button>
              <button type="button" className="insurance-btn is-amber" onClick={() => void runRcmAction("poll-cfg", api.post("/revenue-cycle/claims/poll-configured", {}), "Payer API status reconciliation completed.", false)}>Poll API Status</button>
            </div>
          </div>
          <table className="pv-table">
            <thead><tr><th>Claim</th><th>Payer</th><th>Diagnosis</th><th>Validation</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rcmState.rcmClaims.length ? rcmState.rcmClaims.map((rc: any) => (
                <tr key={rc.id}>
                  <td className="pv-name">{rc.claimNumber}</td>
                  <td>{rc.payerName}</td>
                  <td>{rc.primaryDiagnosisCode || "MISSING"}</td>
                  <td>{rc.validationStatus || "PENDING"}</td>
                  <td><span className="insurance-status">{rc.claimStatus}</span></td>
                  <td style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                    <button type="button" onClick={() => void runRcmAction(`val-${rc.id}`, api.post(`/revenue-cycle/claims/${rc.id}/validate`), "Claim validation completed.", false)}>Validate (20pt)</button>
                    {rc.claimStatus === "DRAFT" ? <button type="button" onClick={() => void runRcmAction(`app-${rc.id}`, api.post(`/revenue-cycle/claims/${rc.id}/approve`, {}), "Claim approved (SoD verified).", false)}>Approve</button> : null}
                    {rc.claimStatus === "APPROVED" ? <button type="button" onClick={() => void runRcmAction(`sub-${rc.id}`, api.post(`/revenue-cycle/claims/${rc.id}/submit`, { submissionChannel: "MANUAL_PORTAL" }), "Claim submitted via MANUAL_PORTAL.", false)}>Submit</button> : null}
                    {["SUBMITTED", "UNDER_REVIEW"].includes(String(rc.claimStatus)) ? <button type="button" onClick={() => { setAdjudicateForm({ claimId: rc.id, outcome: "ACCEPTED", approvedAmount: String(rc.totalBilled || 0), deniedAmount: "0", responseCode: "", responseNotes: "" }); setRcmModal("adjudicate"); }}>Adjudicate</button> : null}
                    <button type="button" onClick={() => void exportClaimFile(rc.id, "FHIR_JSON")}>Export FHIR</button>
                    <button type="button" onClick={() => void exportClaimFile(rc.id, "EDI_X12")}>Export X12</button>
                  </td>
                </tr>
              )) : <tr><td colSpan={6} className="pv-empty">No relational RCM claims yet. Use &quot;Generate Claim from Bill&quot; to create traceable claims.</td></tr>}
            </tbody>
          </table>
          <h3 style={{ marginTop: "16px" }}>Open Coding &amp; Documentation Queries ({rcmState.codingQueries.length})</h3>
          <table className="pv-table">
            <thead><tr><th>Claim</th><th>Query Type</th><th>Question</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {rcmState.codingQueries.length ? rcmState.codingQueries.map((q: any) => (
                <tr key={q.id}>
                  <td>{q.claimId}</td><td>{q.queryType}</td><td>{q.question}</td><td>{q.status}</td>
                  <td>{q.status !== "RESOLVED" ? <button type="button" onClick={() => void runRcmAction(`cq-${q.id}`, api.post(`/revenue-cycle/coding/queries/${q.id}/resolve`, { responseNotes: "Clinical documentation & code verified" }), "Coding query resolved.", false)}>Resolve</button> : "Resolved"}</td>
                </tr>
              )) : <tr><td colSpan={5} className="pv-empty">No clinical coding queries open.</td></tr>}
            </tbody>
          </table>
        </section>
      ) : null}

      {activeTab === "remittance" ? (
        <section className="pv-table-wrap insurance-table-wrap" style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h2>Claim Batches, Remittance Reconciliation &amp; Denials/Appeals</h2>
            <button type="button" className="insurance-btn is-blue" onClick={() => setRcmModal("remittance")}>Import Remittance Advice</button>
          </div>
          <h3>Remittance Advices ({rcmState.remittances.length})</h3>
          <table className="pv-table">
            <thead><tr><th>Remittance #</th><th>Payer</th><th>Amount</th><th>Status</th><th>Cash Received?</th><th>Action</th></tr></thead>
            <tbody>
              {rcmState.remittances.length ? rcmState.remittances.map((rem: any) => (
                <tr key={rem.id}>
                  <td className="pv-name">{rem.remittanceNumber}</td>
                  <td>{rem.payerName || "-"}</td>
                  <td>{money(rem.totalPaidAmount)}</td>
                  <td>{rem.remittanceStatus || "IMPORTED"}</td>
                  <td>{rem.paymentReceived ? `Yes (${rem.billingPaymentId || "Settled"})` : "No — Advisory Only"}</td>
                  <td>
                    {!rem.paymentReceived ? (
                      <button type="button" onClick={async () => {
                        const ref = await hmisPrompt("Enter verified Bank / EFT / Cheque reference:", `EFT-${Date.now()}`, { title: "Settle Cash via Billing" });
                        if (ref?.trim()) void runRcmAction(`settle-${rem.id}`, api.post(`/revenue-cycle/remittances/${rem.id}/settle`, { bankReference: ref.trim(), method: "BANK_TRANSFER" }), "Remittance settled via authoritative Billing Payment & GL.", false);
                      }}>Settle Cash via Billing</button>
                    ) : <span>Reconciled</span>}
                  </td>
                </tr>
              )) : <tr><td colSpan={6} className="pv-empty">No remittance advices imported yet.</td></tr>}
            </tbody>
          </table>
          <h3 style={{ marginTop: "16px" }}>Claim Denials &amp; Write-Off Governance ({rcmState.denials.length})</h3>
          <table className="pv-table">
            <thead><tr><th>Claim</th><th>Category</th><th>Denied Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {rcmState.denials.length ? rcmState.denials.map((d: any) => (
                <tr key={d.id}>
                  <td>{d.claimId}</td><td>{d.denialCategory}</td><td>{money(d.deniedAmount)}</td><td>{d.status || "OPEN"}</td>
                  <td style={{ display: "flex", gap: "4px" }}>
                    {d.status === "OPEN" ? <button type="button" onClick={() => void runRcmAction(`wo-req-${d.id}`, api.post(`/revenue-cycle/denials/${d.id}/request-write-off`, { writeOffAmount: d.deniedAmount, reason: "Unrecoverable after appeal review" }), "Write-off requested for second-person approval.", false)}>Request Write-Off</button> : null}
                    {d.status === "WRITE_OFF_PENDING" ? <button type="button" onClick={() => void runRcmAction(`wo-app-${d.id}`, api.post(`/revenue-cycle/denials/${d.id}/approve-write-off`), "Write-off approved via Billing Credit Note & GL.", false)}>Approve Write-Off</button> : null}
                  </td>
                </tr>
              )) : <tr><td colSpan={5} className="pv-empty">No open claim denials recorded.</td></tr>}
            </tbody>
          </table>
        </section>
      ) : null}

      {rcmModal === "payer" ? (
        <InsuranceModal title="Register Payer Organization" tone="green" onClose={() => setRcmModal("")} onSubmit={savePayerSubmit} saving={submitting === "payer"} saveText="Save Payer">
          <Field label="Payer Code"><input required value={payerForm.payerCode} onChange={(e) => setPayerForm({ ...payerForm, payerCode: e.target.value })} placeholder="SHA / JUBILEE / AAR" /></Field>
          <Field label="Payer Name"><input required value={payerForm.payerName} onChange={(e) => setPayerForm({ ...payerForm, payerName: e.target.value })} /></Field>
          <Field label="Payer Type"><select value={payerForm.payerType} onChange={(e) => setPayerForm({ ...payerForm, payerType: e.target.value })}><option>INSURANCE_COMPANY</option><option>GOVERNMENT_SCHEME</option><option>CORPORATE</option><option>EMPLOYER</option><option>TPA</option></select></Field>
          <Field label="Submission Channel"><select value={payerForm.submissionChannel} onChange={(e) => setPayerForm({ ...payerForm, submissionChannel: e.target.value })}><option>MANUAL_PORTAL</option><option>FILE_EXPORT</option><option>FHIR_EXPORT</option><option>EDI_X12</option><option>CONFIGURED_API</option></select></Field>
          <Field label="Claims API Endpoint"><input value={payerForm.apiEndpoint} onChange={(e) => setPayerForm({ ...payerForm, apiEndpoint: e.target.value })} placeholder="https://payer.example/claims" /></Field>
          <Field label="Eligibility Endpoint"><input value={payerForm.eligibilityEndpoint} onChange={(e) => setPayerForm({ ...payerForm, eligibilityEndpoint: e.target.value })} placeholder="https://payer.example/eligibility" /></Field>
          <Field label="Status Poll Endpoint"><input value={payerForm.statusEndpoint} onChange={(e) => setPayerForm({ ...payerForm, statusEndpoint: e.target.value })} placeholder="https://payer.example/status" /></Field>
          <Field label="Auth Scheme"><select value={payerForm.authScheme} onChange={(e) => setPayerForm({ ...payerForm, authScheme: e.target.value })}><option>BEARER</option><option>API_KEY</option><option>BASIC</option></select></Field>
          <Field label="API Key / Token (Encrypted)"><input type="password" value={payerForm.apiKey} onChange={(e) => setPayerForm({ ...payerForm, apiKey: e.target.value })} placeholder="Stored AES-256-GCM encrypted" /></Field>
          <Field label="Webhook HMAC Secret (Encrypted)"><input type="password" value={payerForm.webhookSecret} onChange={(e) => setPayerForm({ ...payerForm, webhookSecret: e.target.value })} placeholder="Used to verify payer webhooks" /></Field>
          <Field label="Claims Contact"><input value={payerForm.claimsContact} onChange={(e) => setPayerForm({ ...payerForm, claimsContact: e.target.value })} /></Field>
        </InsuranceModal>
      ) : null}

      {rcmModal === "adjudicate" ? (
        <InsuranceModal title="Record Payer Adjudication" tone="purple" onClose={() => setRcmModal("")} onSubmit={saveAdjudicationSubmit} saving={submitting === "adjudicate"} saveText="Save Adjudication">
          <Field label="RCM Claim ID"><input required value={adjudicateForm.claimId} onChange={(e) => setAdjudicateForm({ ...adjudicateForm, claimId: e.target.value })} /></Field>
          <Field label="Outcome"><select value={adjudicateForm.outcome} onChange={(e) => setAdjudicateForm({ ...adjudicateForm, outcome: e.target.value })}><option>ACCEPTED</option><option>PARTIALLY_PAID</option><option>DENIED</option><option>REJECTED</option><option>UNDER_REVIEW</option></select></Field>
          <Field label="Approved Amount"><input type="number" min="0" value={adjudicateForm.approvedAmount} onChange={(e) => setAdjudicateForm({ ...adjudicateForm, approvedAmount: e.target.value })} /></Field>
          <Field label="Denied Amount"><input type="number" min="0" value={adjudicateForm.deniedAmount} onChange={(e) => setAdjudicateForm({ ...adjudicateForm, deniedAmount: e.target.value })} /></Field>
          <Field label="Payer Reason Code"><input value={adjudicateForm.responseCode} onChange={(e) => setAdjudicateForm({ ...adjudicateForm, responseCode: e.target.value })} placeholder="e.g. CO-45" /></Field>
          <Field label="Notes"><input value={adjudicateForm.responseNotes} onChange={(e) => setAdjudicateForm({ ...adjudicateForm, responseNotes: e.target.value })} /></Field>
        </InsuranceModal>
      ) : null}

      {rcmModal === "plan" ? (
        <InsuranceModal title="Create Insurance Plan" tone="blue" onClose={() => setRcmModal("")} onSubmit={savePlanSubmit} saving={submitting === "plan"} saveText="Save Plan">
          <Field label="Payer"><select required value={planForm.payerId} onChange={(e) => setPlanForm({ ...planForm, payerId: e.target.value })}><option value="">Select payer</option>{rcmState.payers.map((p: any) => <option key={p.id} value={p.id}>{p.payerName}</option>)}</select></Field>
          <Field label="Plan Code"><input required value={planForm.planCode} onChange={(e) => setPlanForm({ ...planForm, planCode: e.target.value })} /></Field>
          <Field label="Plan Name"><input required value={planForm.planName} onChange={(e) => setPlanForm({ ...planForm, planName: e.target.value })} /></Field>
          <Field label="Annual Benefit Limit"><input type="number" min="0" value={planForm.annualLimit} onChange={(e) => setPlanForm({ ...planForm, annualLimit: e.target.value })} /></Field>
          <Field label="Default Copay %"><input type="number" min="0" max="100" value={planForm.defaultCopayPercent} onChange={(e) => setPlanForm({ ...planForm, defaultCopayPercent: e.target.value })} /></Field>
          <Field label="Default Deductible"><input type="number" min="0" value={planForm.defaultDeductible} onChange={(e) => setPlanForm({ ...planForm, defaultDeductible: e.target.value })} /></Field>
        </InsuranceModal>
      ) : null}

      {rcmModal === "contract" ? (
        <InsuranceModal title="New Payer Contract Version" tone="green" onClose={() => setRcmModal("")} onSubmit={saveContractSubmit} saving={submitting === "contract"} saveText="Create Contract">
          <Field label="Payer"><select required value={contractForm.payerId} onChange={(e) => setContractForm({ ...contractForm, payerId: e.target.value })}><option value="">Select payer</option>{rcmState.payers.map((p: any) => <option key={p.id} value={p.id}>{p.payerName}</option>)}</select></Field>
          <Field label="Contract Name"><input required value={contractForm.contractName} onChange={(e) => setContractForm({ ...contractForm, contractName: e.target.value })} /></Field>
          <Field label="Effective From"><input required type="date" value={contractForm.effectiveFrom} onChange={(e) => setContractForm({ ...contractForm, effectiveFrom: e.target.value })} /></Field>
          <Field label="Copay %"><input type="number" min="0" max="100" value={contractForm.copayPercent} onChange={(e) => setContractForm({ ...contractForm, copayPercent: e.target.value })} /></Field>
          <Field label="Service Tariff Code"><input value={contractForm.tariffCode} onChange={(e) => setContractForm({ ...contractForm, tariffCode: e.target.value })} placeholder="Optional ChargeMaster code" /></Field>
          <Field label="Negotiated Tariff Amount"><input type="number" min="0" value={contractForm.tariffAmount} onChange={(e) => setContractForm({ ...contractForm, tariffAmount: e.target.value })} /></Field>
        </InsuranceModal>
      ) : null}

      {rcmModal === "billGen" ? (
        <InsuranceModal title="Generate Traceable Claim from Bill" tone="blue" onClose={() => setRcmModal("")} onSubmit={generateClaimFromBillSubmit} saving={submitting === "billGen"} saveText="Generate Claim">
          <Field label="Billing Invoice / Bill ID"><input required list="insurance-bill-options" value={billGenForm.billId} onChange={(e) => setBillGenForm({ ...billGenForm, billId: e.target.value })} /></Field>
          <Field label="Policy ID (optional)"><input value={billGenForm.policyId} onChange={(e) => setBillGenForm({ ...billGenForm, policyId: e.target.value })} /></Field>
          <Field label="Primary ICD Diagnosis Code"><input value={billGenForm.primaryDiagnosisCode} onChange={(e) => setBillGenForm({ ...billGenForm, primaryDiagnosisCode: e.target.value })} placeholder="e.g. J06.9" /></Field>
        </InsuranceModal>
      ) : null}

      {rcmModal === "coding" ? (
        <InsuranceModal title="Assign Clinical Coding (Audited)" tone="purple" onClose={() => setRcmModal("")} onSubmit={saveCodingSubmit} saving={submitting === "coding"} saveText="Save Coding">
          <Field label="RCM Claim ID"><input required value={codingForm.claimId} onChange={(e) => setCodingForm({ ...codingForm, claimId: e.target.value })} /></Field>
          <Field label="Primary ICD-10 Code"><input required value={codingForm.primaryDiagnosisCode} onChange={(e) => setCodingForm({ ...codingForm, primaryDiagnosisCode: e.target.value })} /></Field>
          <Field label="Procedure Codes (comma-separated)"><input value={codingForm.procedureCodes} onChange={(e) => setCodingForm({ ...codingForm, procedureCodes: e.target.value })} /></Field>
          <Field label="Medical Necessity Note"><input value={codingForm.medicalNecessityNote} onChange={(e) => setCodingForm({ ...codingForm, medicalNecessityNote: e.target.value })} /></Field>
        </InsuranceModal>
      ) : null}

      {rcmModal === "remittance" ? (
        <InsuranceModal title="Import Payer Remittance Advice" tone="blue" onClose={() => setRcmModal("")} onSubmit={importRemittanceSubmit} saving={submitting === "remittance"} saveText="Import Remittance">
          <Field label="Payer"><input required value={remImportForm.payerName} onChange={(e) => setRemImportForm({ ...remImportForm, payerName: e.target.value })} /></Field>
          <Field label="Remittance Reference #"><input value={remImportForm.remittanceNumber} onChange={(e) => setRemImportForm({ ...remImportForm, remittanceNumber: e.target.value })} placeholder="Auto-generated if blank" /></Field>
          <Field label="Target RCM Claim ID"><input value={remImportForm.claimId} onChange={(e) => setRemImportForm({ ...remImportForm, claimId: e.target.value })} /></Field>
          <Field label="Allowed Amount"><input type="number" min="0" value={remImportForm.allowedAmount} onChange={(e) => setRemImportForm({ ...remImportForm, allowedAmount: e.target.value })} /></Field>
          <Field label="Advised Paid Amount"><input required type="number" min="0" value={remImportForm.paidAmount} onChange={(e) => setRemImportForm({ ...remImportForm, paidAmount: e.target.value })} /></Field>
          <Field label="Contractual Adjustment"><input type="number" min="0" value={remImportForm.contractualAdjustment} onChange={(e) => setRemImportForm({ ...remImportForm, contractualAdjustment: e.target.value })} /></Field>
          <Field label="Patient Responsibility"><input type="number" min="0" value={remImportForm.patientResponsibility} onChange={(e) => setRemImportForm({ ...remImportForm, patientResponsibility: e.target.value })} /></Field>
          <Field label="Denied Amount"><input type="number" min="0" value={remImportForm.deniedAmount} onChange={(e) => setRemImportForm({ ...remImportForm, deniedAmount: e.target.value })} /></Field>
        </InsuranceModal>
      ) : null}

      {claimModal ? (
        <InsuranceModal title="Electronic Claim Submission" tone="green" onClose={() => setClaimModal(false)} onSubmit={submitClaim} saving={submitting === "claim"} saveText={claimForm.submitNow ? "Submit Electronically" : "Save Draft"}>
          <Field label="Patient ID"><input required list="insurance-patient-options" value={claimForm.patientId} onChange={(e) => setClaimForm({ ...claimForm, patientId: e.target.value })} /></Field>
          <Field label="Bill / Invoice ID"><input list="insurance-bill-options" value={claimForm.billId} onChange={(e) => setClaimForm({ ...claimForm, billId: e.target.value })} /></Field>
          <Field label="Insurance Provider"><input required value={claimForm.provider} onChange={(e) => setClaimForm({ ...claimForm, provider: e.target.value })} placeholder="SHA / Jubilee / AAR" /></Field>
          <Field label="Policy / Member Number"><input required value={claimForm.policyNumber} onChange={(e) => setClaimForm({ ...claimForm, policyNumber: e.target.value })} /></Field>
          <Field label="Claim Amount"><input required type="number" min="1" value={claimForm.claimAmount} onChange={(e) => setClaimForm({ ...claimForm, claimAmount: e.target.value })} /></Field>
          <label className="insurance-check"><input type="checkbox" checked={claimForm.diagnosisCodesVerified} onChange={(e) => setClaimForm({ ...claimForm, diagnosisCodesVerified: e.target.checked })} /> Diagnosis codes verified</label>
          <label className="insurance-check"><input type="checkbox" checked={claimForm.procedureCodesVerified} onChange={(e) => setClaimForm({ ...claimForm, procedureCodesVerified: e.target.checked })} /> Procedure codes verified</label>
          <label className="insurance-check"><input type="checkbox" checked={claimForm.documentsAttached} onChange={(e) => setClaimForm({ ...claimForm, documentsAttached: e.target.checked })} /> Supporting documents attached</label>
          <label className="insurance-check is-wide"><input type="checkbox" checked={claimForm.submitNow} onChange={(e) => setClaimForm({ ...claimForm, submitNow: e.target.checked })} /> Submit to SHA/private insurer API immediately</label>
        </InsuranceModal>
      ) : null}

      {preauthModal ? (
        <InsuranceModal title="Pre-Authorisation Request" tone="purple" onClose={() => setPreauthModal(false)} onSubmit={submitPreauth} saving={submitting === "preauth"} saveText="Submit Pre-Auth">
          <Field label="Claim ID"><input value={preauthForm.claimId} onChange={(e) => setPreauthForm({ ...preauthForm, claimId: e.target.value })} /></Field>
          <Field label="Patient ID"><input required list="insurance-patient-options" value={preauthForm.patientId} onChange={(e) => setPreauthForm({ ...preauthForm, patientId: e.target.value })} /></Field>
          <Field label="Procedure Code"><input value={preauthForm.procedureCode} onChange={(e) => setPreauthForm({ ...preauthForm, procedureCode: e.target.value })} /></Field>
          <Field label="Procedure Name"><input required value={preauthForm.procedureName} onChange={(e) => setPreauthForm({ ...preauthForm, procedureName: e.target.value })} /></Field>
          <Field label="Estimated Cost"><input required type="number" min="1" value={preauthForm.estimatedCost} onChange={(e) => setPreauthForm({ ...preauthForm, estimatedCost: e.target.value })} /></Field>
          <Field label="Urgency"><select value={preauthForm.urgency} onChange={(e) => setPreauthForm({ ...preauthForm, urgency: e.target.value })}><option>ROUTINE</option><option>URGENT</option><option>EMERGENCY</option></select></Field>
        </InsuranceModal>
      ) : null}

      {paymentModal ? (
        <InsuranceModal title="Record Insurer Payment" tone="blue" onClose={() => setPaymentModal(false)} onSubmit={recordPayment} saving={submitting === "payment"} saveText="Record Payment">
          <Field label="Claim ID"><input required value={paymentForm.claimId} onChange={(e) => setPaymentForm({ ...paymentForm, claimId: e.target.value })} /></Field>
          <Field label="Amount Paid"><input required type="number" min="1" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} /></Field>
          <Field label="Payment Method"><select value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}><option>TRANSFER</option><option>CHEQUE</option><option>MPESA</option><option>BANK</option></select></Field>
          <Field label="Reference Number"><input value={paymentForm.referenceNumber} onChange={(e) => setPaymentForm({ ...paymentForm, referenceNumber: e.target.value })} /></Field>
          <label className="insurance-field is-wide"><span>Notes</span><textarea value={paymentForm.notes} onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })} /></label>
        </InsuranceModal>
      ) : null}

      {coverageModal ? (
        <InsuranceModal
          title="Coverage & Eligibility"
          tone="teal"
          onClose={() => setCoverageModal(false)}
          onSubmit={(event) => { event.preventDefault(); void saveCoverage(); }}
          saving={submitting === "coverage-save"}
          saveText="Save Coverage"
        >
          <Field label="Patient ID"><input required list="insurance-patient-options" value={coverageForm.patientId} onChange={(e) => setCoverageForm({ ...coverageForm, patientId: e.target.value })} placeholder="Patient / MRN ID" /></Field>
          <Field label="Payer / Insurer"><input required value={coverageForm.provider} onChange={(e) => setCoverageForm({ ...coverageForm, provider: e.target.value })} placeholder="SHA / Jubilee / AAR" /></Field>
          <Field label="Policy / Member Number"><input required value={coverageForm.policyNumber} onChange={(e) => setCoverageForm({ ...coverageForm, policyNumber: e.target.value })} /></Field>
          <Field label="Scheme ID"><input value={coverageForm.schemeId} onChange={(e) => setCoverageForm({ ...coverageForm, schemeId: e.target.value })} /></Field>
          <Field label="Coverage Category"><select value={coverageForm.coverageType} onChange={(e) => setCoverageForm({ ...coverageForm, coverageType: e.target.value })}><option value="">Select category</option><option>OUTPATIENT</option><option>INPATIENT</option><option>MATERNITY</option><option>EMERGENCY</option><option>DENTAL</option><option>OPTICAL</option><option>PHARMACY</option></select></Field>
          <Field label="Expiry Date"><input type="date" value={coverageForm.expiryDate} onChange={(e) => setCoverageForm({ ...coverageForm, expiryDate: e.target.value })} /></Field>
          <Field label="Employer / Sponsor"><input value={coverageForm.employer} onChange={(e) => setCoverageForm({ ...coverageForm, employer: e.target.value })} /></Field>
          <Field label="Co-payment (%)"><input type="number" min="0" max="100" value={coverageForm.copayPercent} onChange={(e) => setCoverageForm({ ...coverageForm, copayPercent: e.target.value })} /></Field>
          <label className="insurance-check is-wide"><input type="checkbox" checked={coverageForm.isPrincipal} onChange={(e) => setCoverageForm({ ...coverageForm, isPrincipal: e.target.checked })} /> Principal member</label>
          <div className="insurance-coverage-actions is-wide">
            <button type="button" className="insurance-inline-btn" onClick={() => void loadCoverageProfile()} disabled={submitting === "coverage-load"}>{submitting === "coverage-load" ? "Loading..." : "Load saved profile"}</button>
            <button type="button" className="insurance-inline-btn is-verify" onClick={() => void verifyCoverage()} disabled={submitting === "coverage-verify"}>{submitting === "coverage-verify" ? "Verifying..." : "Verify eligibility"}</button>
          </div>
          {coverageResult ? <div className={`insurance-eligibility-result is-${String(coverageResult.status || "flagged").toLowerCase()}`}><strong>{coverageResult.status || "RESULT"}</strong><span>{coverageResult.reason || "Eligibility response received."}</span><span>Remaining benefit: {money(coverageResult.remainingBenefit)}</span><span>{coverageResult.preAuthorisationRequired ? "Pre-authorisation required" : "Pre-authorisation not indicated"}</span></div> : null}
          {coverageProfile ? <div className="insurance-profile-note is-wide"><strong>{coverageProfile.patient?.fullName || coverageForm.patientId}</strong><span>{coverageProfile.insurances?.length || 0} coverage record(s) · {coverageProfile.hasActiveInsurance ? "Active policy" : "No active policy"}</span></div> : null}
        </InsuranceModal>
      ) : null}

      <datalist id="insurance-patient-options">
        {patientOptions.slice(0, 500).map((patient: any) => <option key={patient.id} value={patient.id}>{[patient.patientCode, patient.firstName, patient.lastName].filter(Boolean).join(" · ")}</option>)}
      </datalist>
      <datalist id="insurance-bill-options">
        {billOptions.slice(0, 500).map((bill: any) => <option key={bill.id} value={bill.id}>{bill.invoiceNumber || bill.billNumber || bill.id}</option>)}
      </datalist>

      {toast ? (
        <div
          className={`module-toast insurance-toast is-${toastType}`}
          role={toastType === "error" ? "alert" : "status"}
          aria-live={toastType === "error" ? "assertive" : "polite"}
        >
          <span className="insurance-toast-icon" aria-hidden="true">
            {toastType === "success" ? <CheckCircle2 size={17} /> : toastType === "warning" ? <AlertTriangle size={17} /> : <Info size={17} />}
          </span>
          <div className="insurance-toast-copy">
            <strong>Insurance</strong>
            <span>{toast}</span>
          </div>
          <button type="button" className="insurance-toast-close" aria-label="Dismiss Insurance notification" onClick={() => setToast("")}>
            <X size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="insurance-field"><span>{label}</span>{children}</label>;
}

function InsuranceModal({
  title,
  tone,
  children,
  onClose,
  onSubmit,
  saving,
  saveText,
}: {
  title: string;
  tone: "green" | "purple" | "blue" | "teal";
  children: React.ReactNode;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  saveText: string;
}) {
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Insurance & Claims"
      moduleSubtitle="Payers, contracts, pre-auth, coding & remittance"
      stages={[
        { key: "details", title: "Form Data", subtitle: "Complete required fields" },
        { key: "review", title: "Checks & Submit", subtitle: "Audit & save", disabled: true },
      ]}
      activeStage="details"
      heading={title}
      banner={{
        label: "INSURANCE & RCM",
        title,
        line: "All submissions are validated and audited against payer policies.",
        chip: tone.toUpperCase(),
        chipTone: tone === "green" || tone === "teal" ? "ok" : "mid",
      }}
      onSubmit={onSubmit}
      saving={saving}
      submitLabel={saveText}
      hidePrevNext
    >
      <div className="insurance-form-grid">{children}</div>
    </StagedFormModal>
  );
}
