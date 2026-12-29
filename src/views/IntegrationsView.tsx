"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Activity, ArrowRightLeft, CheckCircle2, Code2, Database, FlaskConical, Globe2, HeartPulse, Link2, LockKeyhole, Network, Play, Plus, RefreshCw, RotateCcw, Send, ShieldAlert, Webhook, X } from "lucide-react";
import { api, API_BASE_URL } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";

type Tab = "overview" | "payments" | "fhir" | "providers" | "submissions" | "sync" | "webhooks" | "hl7" | "sandbox" | "mappings" | "logs";
const unwrap = (value: any) => value?.data?.data ?? value?.data ?? value ?? {};
const rows = (value: any) => { const data = unwrap(value); if (Array.isArray(data)) return data; return data?.items || data?.rows || data?.results || []; };
const pretty = (value: any) => String(value || "-").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const when = (value: any) => value ? new Date(value).toLocaleString() : "Not recorded";
const statusClass = (value: any) => /failed|error|dead|reject|timeout/i.test(String(value)) ? "is-danger" : /active|success|complete|processed|healthy|accepted/i.test(String(value)) ? "is-success" : "is-neutral";
const emptyProvider = { providerName: "", providerId: "", status: "ACTIVE", endpoint: "", authType: "API_KEY", syncMode: "MANUAL", syncFrequency: "ON_DEMAND", apiKey: "", webhookEnabled: false };
const emptySandbox = { id: "", providerName: "", environmentType: "SANDBOX", baseUrl: "", authType: "API_KEY", credentialRef: "", status: "ACTIVE", rateLimitPerMinute: "" };
const emptyMapping = { providerId: "", providerName: "", mappingName: "", sourceEntity: "", targetEntity: "", direction: "OUTBOUND", transformRules: "{}" };
const emptySync = { providerId: "", providerName: "", jobType: "MANUAL_SYNC", direction: "OUTBOUND", endpoint: "/external/sync", runNow: true, simulateFail: false, notes: "" };
const emptyWebhook = { providerId: "", providerName: "", eventType: "GENERIC", processingStatus: "COMPLETED", endpointPath: "/external/webhook/event", payload: "{}", notes: "" };
const emptyHl7 = { providerName: "", direction: "INBOUND", rawMessage: "", autoProcess: false, correlationId: "" };

export default function IntegrationsDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<Tab>({
    moduleId: 34,
    validTabs: ["overview", "payments", "fhir", "providers", "submissions", "sync", "webhooks", "hl7", "sandbox", "mappings", "logs"],
    onTab: (next) => { setTab(next); setFormOpen(false); },
    onOverview: () => { setTab("overview"); setFormOpen(false); },
  });
  const [dashboard, setDashboard] = useState<any>({ totals: {} });
  const [providers, setProviders] = useState<any[]>([]);
  const [sandboxProfiles, setSandboxProfiles] = useState<any[]>([]);
  const [syncJobs, setSyncJobs] = useState<any[]>([]);
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [hl7Messages, setHl7Messages] = useState<any[]>([]);
  const [deadLetters, setDeadLetters] = useState<any[]>([]);
  const [mappings, setMappings] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [claimSubmissions, setClaimSubmissions] = useState<any[]>([]);
  const [dhisSubmissions, setDhisSubmissions] = useState<any[]>([]);
  const [reconciliationCases, setReconciliationCases] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [providerForm, setProviderForm] = useState(emptyProvider);
  const [sandboxForm, setSandboxForm] = useState(emptySandbox);
  const [mappingForm, setMappingForm] = useState(emptyMapping);
  const [syncForm, setSyncForm] = useState(emptySync);
  const [webhookForm, setWebhookForm] = useState(emptyWebhook);
  const [hl7Form, setHl7Form] = useState(emptyHl7);
  const [submissionForm, setSubmissionForm] = useState({ kind: "CLAIM", providerName: "SHA", idempotencyKey: "", externalReference: "", reportingPeriod: "", mappingVersion: "1", dataset: "{}", simulateFail: false });
  const [mpesaForm, setMpesaForm] = useState({ phoneNumber: "", amount: "", accountReference: "", description: "" });
  const [pushing, setPushing] = useState(false);
  const [fhirMeta, setFhirMeta] = useState<any>(null);
  const [fhirPatients, setFhirPatients] = useState<any>(null);
  const [loadingFhir, setLoadingFhir] = useState(false);

  const toast = (message: string) => { setNotice(message); window.setTimeout(() => setNotice((current) => current === message ? "" : current), 5500); };
  const load = async () => {
    setLoading(true);
    try {
      const [dashboardRes, deadLetterRes, claimsRes, dhisRes, reconciliationRes] = await Promise.all([api.get("/external-integrations/dashboard"), api.get("/external-integrations/hl7/dead-letters?limit=120"), api.get("/external-integrations/claims/submissions"), api.get("/external-integrations/dhis2/submissions"), api.get("/external-integrations/reconciliation")]);
      const data = unwrap(dashboardRes.data);
      setDashboard(data || { totals: {} }); setProviders(data?.providers || []); setSandboxProfiles(data?.sandboxProfiles || []); setSyncJobs(data?.syncJobs || []); setWebhooks(data?.webhookEvents || []); setHl7Messages(data?.hl7Messages || []); setMappings(data?.mappings || []); setLogs(data?.logs || []); setDeadLetters(rows(deadLetterRes.data)); setClaimSubmissions(rows(claimsRes.data)); setDhisSubmissions(rows(dhisRes.data)); setReconciliationCases(rows(reconciliationRes.data));
    } catch (error: any) { toast(error?.response?.data?.message || "External integration data could not be loaded."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (tab !== "fhir" || fhirMeta) return;
    setLoadingFhir(true);
    void api.get("/fhir/r4/metadata").then((response) => setFhirMeta(unwrap(response.data))).catch((error: any) => toast(error?.response?.data?.message || "FHIR metadata could not be loaded.")).finally(() => setLoadingFhir(false));
  }, [tab, fhirMeta]);
  useLiveRefresh(load, { intervalMs: 45000 });
  useEffect(() => {
    const root = document.querySelector(".integrations-dashboard-view") as HTMLElement | null;
    if (!root) return;
    const wrappers = Array.from(root.querySelectorAll<HTMLElement>(".integrations-table-wrap"));
    const cleanups: Array<() => void> = [];
    const locations = new Map<HTMLButtonElement, { wrapper: HTMLElement; header: HTMLElement }>();
    const collapseAll = () => {
      root.classList.remove("integration-table-expanded");
      wrappers.forEach((wrapper) => {
        wrapper.classList.remove("is-expanded");
        const button = wrapper.querySelector<HTMLButtonElement>(".integrations-table-expand") || Array.from(locations.entries()).find(([, location]) => location.wrapper === wrapper)?.[0];
        if (button) {
          const location = locations.get(button);
          if (location) location.header.appendChild(button);
          button.textContent = "⛶";
          button.setAttribute("aria-label", "Expand table");
          button.title = "Expand table";
        }
      });
    };
    wrappers.forEach((wrapper) => {
      if (wrapper.querySelector(".integrations-table-expand")) return;
      const panel = wrapper.closest(".integrations-panel");
      const header = panel?.querySelector<HTMLElement>(":scope > header") || wrapper;
      header.classList.add("integrations-table-toolbar");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "integrations-table-expand";
      button.textContent = "⛶";
      button.setAttribute("aria-label", "Expand table");
      button.title = "Expand table";
      button.addEventListener("click", () => {
        const expanded = wrapper.classList.contains("is-expanded");
        collapseAll();
        if (!expanded) {
          wrapper.classList.add("is-expanded");
          root.classList.add("integration-table-expanded");
          wrapper.appendChild(button);
          button.textContent = "×";
          button.setAttribute("aria-label", "Collapse table");
          button.title = "Collapse table";
        }
      });
      header.appendChild(button);
      locations.set(button, { wrapper, header });
      cleanups.push(() => button.remove());
    });
    return () => { collapseAll(); cleanups.forEach((cleanup) => cleanup()); };
  }, [tab, loading]);
  const action = async (key: string, request: Promise<any>, message: string) => { setSaving(key); try { await request; toast(message); await load(); setFormOpen(false); } catch (error: any) { toast(error?.response?.data?.message || error?.message || "Integration action failed."); } finally { setSaving(""); } };
  const submitProvider = (event: FormEvent) => { event.preventDefault(); if (!providerForm.providerName.trim()) return toast("Provider name is required."); void action("provider", api.post("/external-integrations/provider", providerForm), "Integration provider saved."); };
  const testProvider = (row: any) => void action(`test:${row.id}`, api.post("/external-integrations/connection/test", { providerId: row.id, endpoint: row.endpointUrl }), "Connection test completed.");
  const submitSandbox = (event: FormEvent) => { event.preventDefault(); void action("sandbox", api.post("/external-integrations/sandbox-profile", { ...sandboxForm, rateLimitPerMinute: sandboxForm.rateLimitPerMinute ? Number(sandboxForm.rateLimitPerMinute) : undefined }), "Environment profile saved."); };
  const testSandbox = (row: any) => void action(`sandbox-test:${row.id}`, api.post("/external-integrations/sandbox-profile/test", { profileId: row.id }), "Sandbox connectivity test completed.");
  const submitMapping = (event: FormEvent) => { event.preventDefault(); let transformRules: any; try { transformRules = JSON.parse(mappingForm.transformRules || "{}"); } catch { return toast("Transform rules must be valid JSON."); } void action("mapping", api.post("/external-integrations/mapping", { ...mappingForm, transformRules }), "Versioned mapping saved."); };
  const submitSync = (event: FormEvent) => { event.preventDefault(); if (!syncForm.providerId && !syncForm.providerName) return toast("Select a provider or enter a provider name."); void action("sync", api.post("/external-integrations/sync/manual", syncForm), "Sync job queued and recorded."); };
  const retrySync = (row: any) => void action(`retry:${row.syncJobId}`, api.post(`/external-integrations/sync/${encodeURIComponent(row.syncJobId)}/retry`, {}), "Sync retry queued.");
  const submitWebhook = (event: FormEvent) => { event.preventDefault(); let payload: any; try { payload = JSON.parse(webhookForm.payload || "{}"); } catch { return toast("Webhook payload must be valid JSON."); } void action("webhook", api.post("/external-integrations/webhook/event", { ...webhookForm, payload }), "Webhook event accepted into the audit trail."); };
  const submitHl7 = (event: FormEvent) => { event.preventDefault(); if (!hl7Form.rawMessage.trim()) return toast("Paste an HL7 ORU message before ingesting."); void action("hl7", api.post("/external-integrations/hl7/ingest", hl7Form), "HL7 message validated and recorded."); };
  const reprocessHl7 = (row: any) => void action(`hl7-reprocess:${row.id}`, api.post(`/external-integrations/hl7/messages/${encodeURIComponent(row.id)}/reprocess`, {}), "HL7 message reprocessing started.");
  const replayDeadLetter = (row: any) => void action(`dead-letter:${row.id}`, api.post(`/external-integrations/hl7/dead-letters/${encodeURIComponent(row.id)}/replay`, {}), "Dead-letter message replay queued.");
  const submitDataset = (event: FormEvent) => {
    event.preventDefault();
    let dataset: any;
    try { dataset = JSON.parse(submissionForm.dataset || "{}"); } catch { return toast("Dataset must be valid JSON."); }
    if (!submissionForm.idempotencyKey.trim()) return toast("Idempotency key is required.");
    const endpoint = submissionForm.kind === "CLAIM" ? "/external-integrations/claims/submit" : "/external-integrations/dhis2/submit";
    void action("submission", api.post(endpoint, { ...submissionForm, dataset }), "External dataset submitted and recorded.");
  };
  const resolveCase = (row: any) => void action(`resolve:${row.caseId}`, api.post(`/external-integrations/reconciliation/${encodeURIComponent(row.caseId)}/resolve`, { resolution: "Reviewed by integration administrator" }), "Reconciliation case resolved.");
  const submitMpesa = async (event: FormEvent) => {
    event.preventDefault();
    setPushing(true);
    try {
      await api.post("/mpesa/stkpush", { ...mpesaForm, amount: Number(mpesaForm.amount) });
      toast("M-PESA STK push initiated; callback reconciliation remains in the integration queue.");
      setMpesaForm({ phoneNumber: "", amount: "", accountReference: "", description: "" });
      await load();
      setFormOpen(false);
    } catch (error: any) { toast(error?.response?.data?.message || "M-PESA STK push failed."); }
    finally { setPushing(false); }
  };
  const fetchFhirPatients = async () => {
    try { const response = await api.get("/fhir/r4/Patient"); setFhirPatients(unwrap(response.data)); }
    catch (error: any) { toast(error?.response?.data?.message || "FHIR patients could not be loaded."); }
  };

  const totals = dashboard?.totals || {};
  const filteredProviders = useMemo(() => providers.filter((row) => `${row.providerName} ${row.status} ${row.authType}`.toLowerCase().includes(search.toLowerCase())), [providers, search]);
  const filteredLogs = useMemo(() => logs.filter((row) => `${row.endpoint} ${row.status} ${row.message}`.toLowerCase().includes(search.toLowerCase())), [logs, search]);
  const tabs: Array<[Tab, string, any]> = [["overview", "Overview", Activity], ["payments", "M-PESA", HeartPulse], ["fhir", "FHIR R4", Code2], ["providers", "Providers", Network], ["submissions", "Claims / DHIS2", Send], ["sync", "Sync Queue", RotateCcw], ["webhooks", "Webhooks", Webhook], ["hl7", "HL7 / Lab", FlaskConical], ["sandbox", "Environments", Globe2], ["mappings", "Mappings", Code2], ["logs", "Audit Logs", Database]];

  const formLabel = tab === "providers" ? "Register provider" : tab === "submissions" ? "Submit dataset" : tab === "sync" ? "Queue sync" : tab === "webhooks" ? "Record webhook" : tab === "hl7" ? "Ingest HL7" : tab === "sandbox" ? "Add environment" : tab === "mappings" ? "Create mapping" : tab === "payments" ? "Send M-PESA" : "Open form";
  return <main className={`patients-view integrations-dashboard-view integration-tab-${tab}`}>
    <header className="pv-header integrations-header"><div><div className="pv-title flex items-center gap-2"><span className="integrations-title-icon"><ArrowRightLeft size={19} /></span>External Integrations</div><div className="pv-subtitle">Secure transport, validation, retries, acknowledgements and reconciliation for connected systems.</div></div><div className="integrations-header-actions"><button type="button" className="integrations-refresh-btn" onClick={() => void load()} disabled={loading}><RefreshCw size={16} className={loading ? "integrations-spin" : ""} /> {loading ? "Refreshing..." : "Refresh"}</button><button type="button" className="integrations-open-form integrations-header-form-btn" onClick={() => { setTab("providers"); setFormOpen(true); }}><Plus size={16} /> Register Provider</button></div></header>
    {notice ? <div className="module-toast integrations-toast" role="status" aria-live="polite"><CheckCircle2 size={17} /><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss notification"><X size={15} /></button></div> : null}
    <section className="integrations-stat-grid">{[["Active integrations", totals.activeProviders || 0, Link2, "#16a34a"], ["Healthy calls", `${totals.successRate || 0}%`, HeartPulse, "#2563eb"], ["Failed messages", totals.failedCalls || totals.syncFailed || 0, ShieldAlert, "#dc2626"], ["Pending / queued", (totals.syncQueued || 0) + (totals.syncInProgress || 0), RotateCcw, "#d97706"], ["HL7 messages", totals.hl7Messages || 0, FlaskConical, "#7c3aed"], ["Avg latency", `${totals.avgLatencyMs || 0} ms`, Activity, "#0f766e"]].map(([label, value, Icon, color]) => <article key={String(label)} style={{ borderLeftColor: String(color) }}><div><span>{label}</span><strong>{value}</strong></div><Icon size={20} style={{ color: String(color) }} /></article>)}</section>
    <ChartRow>
      <DonutChartCard
        title="Provider Connection Status"
        subtitle="Active vs degraded or inactive connectors"
        centerLabel="Providers"
        data={Object.entries(
          providers.reduce<Record<string, number>>((acc, p: any) => {
            const st = String(p.status || "ACTIVE").toUpperCase();
            acc[st] = (acc[st] || 0) + 1;
            return acc;
          }, {}),
        ).map(([label, value]) => ({
          label: pretty(label),
          value,
          color: /ACTIVE|HEALTHY/.test(label) ? "#16a34a" : /FAIL|ERROR|DOWN/.test(label) ? "#dc2626" : "#f59e0b",
        }))}
        emptyText="No integration providers registered yet."
      />
      <BarChartCard
        title="Message & Sync Throughput"
        subtitle="Live counts across integration channels"
        data={[
          { label: "Providers", value: providers.length, color: "#2563eb" },
          { label: "HL7 Messages", value: Number(totals.hl7Messages || 0), color: "#7c3aed" },
          { label: "Sync Queued", value: Number(totals.syncQueued || 0) + Number(totals.syncInProgress || 0), color: "#f59e0b" },
          { label: "Failed Calls", value: Number(totals.failedCalls || totals.syncFailed || 0), color: "#dc2626" },
          { label: "Audit Logs", value: logs.length, color: "#0d9488" },
        ]}
      />
    </ChartRow>
        {!inWorkspace ? (
      <nav className="integrations-tabs" aria-label="Integration workspace">{tabs.map(([id, label, Icon]) => <button type="button" key={id} className={tab === id ? "active" : ""} onClick={() => { setTab(id); setFormOpen(false); }}><Icon size={15} /> {label}</button>)}{tab !== "overview" && tab !== "logs" && tab !== "fhir" && <button type="button" className="integrations-open-form" onClick={() => setFormOpen((open) => !open)}>{formOpen ? <X size={15} /> : <Play size={15} />} {formOpen ? "Close form" : formLabel}</button>}</nav>
    ) : tab !== "overview" && tab !== "logs" && tab !== "fhir" ? (
      <div className="flex justify-end my-2">
        <button type="button" className="integrations-open-form" onClick={() => setFormOpen((open) => !open)}>{formOpen ? <X size={15} /> : <Play size={15} />} {formOpen ? "Close form" : formLabel}</button>
      </div>
    ) : null}

    <StagedFormModal
      open={formOpen}
      onClose={() => setFormOpen(false)}
      moduleTitle="External Integrations"
      moduleSubtitle="M-PESA, FHIR, SHA, DHIS2, HL7 & webhooks"
      stages={[
        { key: "payments", title: "M-PESA STK Push", subtitle: "Daraja payment" },
        { key: "providers", title: "Register Provider", subtitle: "Connector setup" },
        { key: "submissions", title: "Claims / DHIS2", subtitle: "Submit dataset" },
        { key: "sync", title: "Queue Sync Job", subtitle: "Manual transport" },
        { key: "webhooks", title: "Record Webhook", subtitle: "Inbound event" },
        { key: "hl7", title: "Ingest HL7 ORU", subtitle: "Lab analyser msg" },
        { key: "sandbox", title: "Environment", subtitle: "Sandbox / Prod" },
        { key: "mappings", title: "Code Mapping", subtitle: "Transform rules" },
      ]}
      activeStage={["payments", "providers", "submissions", "sync", "webhooks", "hl7", "sandbox", "mappings"].includes(tab) ? tab : "providers"}
      onStageChange={(next) => setTab(next as Tab)}
      heading={formLabel}
      description="All integration actions are idempotent, audited, and mask secrets in the UI."
      onSubmit={
        tab === "payments" ? submitMpesa
        : tab === "providers" ? submitProvider
        : tab === "submissions" ? submitDataset
        : tab === "sync" ? submitSync
        : tab === "webhooks" ? submitWebhook
        : tab === "hl7" ? submitHl7
        : tab === "sandbox" ? submitSandbox
        : tab === "mappings" ? submitMapping
        : submitProvider
      }
      submitLabel={
        tab === "payments" ? (pushing ? "Initiating..." : "Send STK Push")
        : tab === "providers" ? (saving === "provider" ? "Saving..." : "Save Provider")
        : tab === "submissions" ? "Submit Dataset"
        : tab === "sync" ? "Queue Message"
        : tab === "webhooks" ? "Record Webhook"
        : tab === "hl7" ? "Ingest & Validate"
        : tab === "sandbox" ? "Save Environment"
        : "Save Mapping"
      }
      saving={Boolean(saving) || pushing}
      hidePrevNext
      maxWidthClass="max-w-4xl"
    >
      {tab === "payments" ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Phone number *</span><input className="module-form-input" required pattern="^(254|0)7\d{8}$" value={mpesaForm.phoneNumber} onChange={(e) => setMpesaForm({ ...mpesaForm, phoneNumber: e.target.value })} placeholder="254700000000" /></label>
          <label className="module-form-field"><span>Amount (KES) *</span><input className="module-form-input" required type="number" min="1" value={mpesaForm.amount} onChange={(e) => setMpesaForm({ ...mpesaForm, amount: e.target.value })} /></label>
          <label className="module-form-field"><span>Invoice / account reference *</span><input className="module-form-input" required value={mpesaForm.accountReference} onChange={(e) => setMpesaForm({ ...mpesaForm, accountReference: e.target.value })} placeholder="INV-10024 or MRN" /></label>
          <label className="module-form-field"><span>Description *</span><input className="module-form-input" required value={mpesaForm.description} onChange={(e) => setMpesaForm({ ...mpesaForm, description: e.target.value })} placeholder="Payment for consultation" /></label>
        </div>
      ) : null}
      {tab === "providers" || !["payments", "submissions", "sync", "webhooks", "hl7", "sandbox", "mappings"].includes(tab) ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Provider name *</span><input className="module-form-input" required value={providerForm.providerName} onChange={(e) => setProviderForm({ ...providerForm, providerName: e.target.value })} placeholder="M-Pesa Daraja, SHA, KHIS/DHIS2" /></label>
          <label className="module-form-field"><span>Existing provider ID</span><input className="module-form-input" value={providerForm.providerId} onChange={(e) => setProviderForm({ ...providerForm, providerId: e.target.value })} placeholder="Optional for updates" /></label>
          <label className="module-form-field"><span>Endpoint</span><input className="module-form-input" value={providerForm.endpoint} onChange={(e) => setProviderForm({ ...providerForm, endpoint: e.target.value })} placeholder="https://provider.example/api" /></label>
          <label className="module-form-field"><span>Authentication</span><select className="module-form-input" value={providerForm.authType} onChange={(e) => setProviderForm({ ...providerForm, authType: e.target.value })}><option>API_KEY</option><option>OAUTH2</option><option>MTLS</option><option>WEBHOOK_SIGNATURE</option></select></label>
          <label className="module-form-field"><span>Sync mode</span><select className="module-form-input" value={providerForm.syncMode} onChange={(e) => setProviderForm({ ...providerForm, syncMode: e.target.value })}><option>MANUAL</option><option>SCHEDULED</option><option>EVENT_DRIVEN</option></select></label>
          <label className="module-form-field"><span>Frequency</span><select className="module-form-input" value={providerForm.syncFrequency} onChange={(e) => setProviderForm({ ...providerForm, syncFrequency: e.target.value })}><option>ON_DEMAND</option><option>HOURLY</option><option>DAILY</option><option>WEEKLY</option></select></label>
          <label className="module-form-field is-wide"><span>API key / secret</span><input className="module-form-input" type="password" value={providerForm.apiKey} onChange={(e) => setProviderForm({ ...providerForm, apiKey: e.target.value })} placeholder="Stored securely; never displayed" /></label>
          <label className="integrations-check is-wide"><input type="checkbox" checked={providerForm.webhookEnabled} onChange={(e) => setProviderForm({ ...providerForm, webhookEnabled: e.target.checked })} /> Enable authenticated webhooks</label>
        </div>
      ) : null}
      {tab === "submissions" ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Submission type</span><select className="module-form-input" value={submissionForm.kind} onChange={(e) => setSubmissionForm({ ...submissionForm, kind: e.target.value, providerName: e.target.value === "CLAIM" ? "SHA" : "KHIS/DHIS2" })}><option value="CLAIM">NHIF / SHA claim</option><option value="DHIS2">KHIS / DHIS2 dataset</option></select></label>
          <label className="module-form-field"><span>Provider</span><input className="module-form-input" value={submissionForm.providerName} onChange={(e) => setSubmissionForm({ ...submissionForm, providerName: e.target.value })} /></label>
          <label className="module-form-field"><span>Idempotency key *</span><input className="module-form-input" required value={submissionForm.idempotencyKey} onChange={(e) => setSubmissionForm({ ...submissionForm, idempotencyKey: e.target.value })} placeholder="CLAIM-2026-0001" /></label>
          <label className="module-form-field"><span>External reference</span><input className="module-form-input" value={submissionForm.externalReference} onChange={(e) => setSubmissionForm({ ...submissionForm, externalReference: e.target.value })} /></label>
          <label className="module-form-field"><span>Reporting period</span><input className="module-form-input" value={submissionForm.reportingPeriod} onChange={(e) => setSubmissionForm({ ...submissionForm, reportingPeriod: e.target.value })} placeholder="2026-10" /></label>
          <label className="module-form-field"><span>Mapping version</span><input className="module-form-input" value={submissionForm.mappingVersion} onChange={(e) => setSubmissionForm({ ...submissionForm, mappingVersion: e.target.value })} /></label>
          <label className="module-form-field is-wide"><span>Approved dataset (JSON) *</span><textarea className="module-form-input" required rows={6} value={submissionForm.dataset} onChange={(e) => setSubmissionForm({ ...submissionForm, dataset: e.target.value })} /></label>
          <label className="integrations-check is-wide"><input type="checkbox" checked={submissionForm.simulateFail} onChange={(e) => setSubmissionForm({ ...submissionForm, simulateFail: e.target.checked })} /> Test failure/retry handling</label>
        </div>
      ) : null}
      {tab === "sync" ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Provider</span><select className="module-form-input" value={syncForm.providerId} onChange={(e) => setSyncForm({ ...syncForm, providerId: e.target.value })}><option value="">Select provider</option>{providers.map((row) => <option key={row.id} value={row.id}>{row.providerName}</option>)}</select></label>
          <label className="module-form-field"><span>Job type</span><select className="module-form-input" value={syncForm.jobType} onChange={(e) => setSyncForm({ ...syncForm, jobType: e.target.value })}><option>MANUAL_SYNC</option><option>CLAIM_SUBMISSION</option><option>DHIS2_SUBMISSION</option><option>PAYMENT_RECONCILIATION</option></select></label>
          <label className="module-form-field"><span>Direction</span><select className="module-form-input" value={syncForm.direction} onChange={(e) => setSyncForm({ ...syncForm, direction: e.target.value })}><option>OUTBOUND</option><option>INBOUND</option></select></label>
          <label className="module-form-field"><span>Endpoint</span><input className="module-form-input" value={syncForm.endpoint} onChange={(e) => setSyncForm({ ...syncForm, endpoint: e.target.value })} /></label>
          <label className="integrations-check"><input type="checkbox" checked={syncForm.runNow} onChange={(e) => setSyncForm({ ...syncForm, runNow: e.target.checked })} /> Run immediately</label>
          <label className="integrations-check"><input type="checkbox" checked={syncForm.simulateFail} onChange={(e) => setSyncForm({ ...syncForm, simulateFail: e.target.checked })} /> Test failure handling</label>
        </div>
      ) : null}
      {tab === "webhooks" ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Provider</span><input className="module-form-input" value={webhookForm.providerName} onChange={(e) => setWebhookForm({ ...webhookForm, providerName: e.target.value })} placeholder="M-Pesa / SHA / DHIS2" /></label>
          <label className="module-form-field"><span>Event type</span><select className="module-form-input" value={webhookForm.eventType} onChange={(e) => setWebhookForm({ ...webhookForm, eventType: e.target.value })}><option>GENERIC</option><option>PAYMENT_CALLBACK</option><option>CLAIM_RESPONSE</option><option>DHIS2_ACKNOWLEDGEMENT</option></select></label>
          <label className="module-form-field"><span>Status</span><select className="module-form-input" value={webhookForm.processingStatus} onChange={(e) => setWebhookForm({ ...webhookForm, processingStatus: e.target.value })}><option>COMPLETED</option><option>FAILED</option><option>DUPLICATE</option><option>RECONCILIATION_REQUIRED</option></select></label>
          <label className="module-form-field is-wide"><span>Payload JSON</span><textarea className="module-form-input" rows={6} value={webhookForm.payload} onChange={(e) => setWebhookForm({ ...webhookForm, payload: e.target.value })} /></label>
        </div>
      ) : null}
      {tab === "hl7" ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Analyser / provider</span><input className="module-form-input" value={hl7Form.providerName} onChange={(e) => setHl7Form({ ...hl7Form, providerName: e.target.value })} placeholder="Analyzer A" /></label>
          <label className="module-form-field"><span>Direction</span><select className="module-form-input" value={hl7Form.direction} onChange={(e) => setHl7Form({ ...hl7Form, direction: e.target.value })}><option>INBOUND</option><option>OUTBOUND</option></select></label>
          <label className="module-form-field"><span>Correlation ID</span><input className="module-form-input" value={hl7Form.correlationId} onChange={(e) => setHl7Form({ ...hl7Form, correlationId: e.target.value })} /></label>
          <label className="module-form-field is-wide"><span>Raw HL7 message *</span><textarea className="module-form-input" required rows={7} value={hl7Form.rawMessage} onChange={(e) => setHl7Form({ ...hl7Form, rawMessage: e.target.value })} placeholder="MSH|^~\&|..." /></label>
          <label className="integrations-check is-wide"><input type="checkbox" checked={hl7Form.autoProcess} onChange={(e) => setHl7Form({ ...hl7Form, autoProcess: e.target.checked })} /> Mark transport as processed (does not authorize result)</label>
        </div>
      ) : null}
      {tab === "sandbox" ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Provider *</span><input className="module-form-input" required value={sandboxForm.providerName} onChange={(e) => setSandboxForm({ ...sandboxForm, providerName: e.target.value })} /></label>
          <label className="module-form-field"><span>Environment</span><select className="module-form-input" value={sandboxForm.environmentType} onChange={(e) => setSandboxForm({ ...sandboxForm, environmentType: e.target.value })}><option>SANDBOX</option><option>TEST</option><option>PRODUCTION</option></select></label>
          <label className="module-form-field is-wide"><span>Base URL *</span><input className="module-form-input" required value={sandboxForm.baseUrl} onChange={(e) => setSandboxForm({ ...sandboxForm, baseUrl: e.target.value })} /></label>
          <label className="module-form-field"><span>Credential reference</span><input className="module-form-input" value={sandboxForm.credentialRef} onChange={(e) => setSandboxForm({ ...sandboxForm, credentialRef: e.target.value })} placeholder="Reference only" /></label>
          <label className="module-form-field"><span>Rate limit / min</span><input className="module-form-input" type="number" min="0" value={sandboxForm.rateLimitPerMinute} onChange={(e) => setSandboxForm({ ...sandboxForm, rateLimitPerMinute: e.target.value })} /></label>
        </div>
      ) : null}
      {tab === "mappings" ? (
        <div className="module-form-grid">
          <label className="module-form-field"><span>Provider</span><select className="module-form-input" value={mappingForm.providerId} onChange={(e) => setMappingForm({ ...mappingForm, providerId: e.target.value, providerName: providers.find((row) => row.id === e.target.value)?.providerName || "" })}><option value="">Select provider</option>{providers.map((row) => <option key={row.id} value={row.id}>{row.providerName}</option>)}</select></label>
          <label className="module-form-field"><span>Mapping name *</span><input className="module-form-input" required value={mappingForm.mappingName} onChange={(e) => setMappingForm({ ...mappingForm, mappingName: e.target.value })} placeholder="Analyzer A v1 / DHIS2 monthly v1" /></label>
          <label className="module-form-field"><span>Source entity</span><input className="module-form-input" value={mappingForm.sourceEntity} onChange={(e) => setMappingForm({ ...mappingForm, sourceEntity: e.target.value })} /></label>
          <label className="module-form-field"><span>Target entity</span><input className="module-form-input" value={mappingForm.targetEntity} onChange={(e) => setMappingForm({ ...mappingForm, targetEntity: e.target.value })} /></label>
          <label className="module-form-field"><span>Direction</span><select className="module-form-input" value={mappingForm.direction} onChange={(e) => setMappingForm({ ...mappingForm, direction: e.target.value })}><option>OUTBOUND</option><option>INBOUND</option></select></label>
          <label className="module-form-field is-wide"><span>Transform rules (JSON)</span><textarea className="module-form-input" rows={5} value={mappingForm.transformRules} onChange={(e) => setMappingForm({ ...mappingForm, transformRules: e.target.value })} /></label>
        </div>
      ) : null}
    </StagedFormModal>

    {tab === "overview" ? <section className="integrations-overview-grid"><article className="integrations-panel integrations-panel-wide"><header className="module-form-header"><div><h2><Activity size={17} /> Integration health</h2><p>Technical transport health only; billing, insurance, reporting and laboratory remain domain owners.</p></div></header><div className="integrations-table-wrap"><table><thead><tr><th>Provider</th><th>Environment</th><th>Status</th><th>Auth</th><th>Endpoint</th><th>Last update</th></tr></thead><tbody>{providers.length ? providers.map((row) => <tr key={row.id}><td><strong>{row.providerName}</strong><small>{row.id}</small></td><td>{row.environment || "PRODUCTION"}</td><td><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span></td><td>{pretty(row.authType)}</td><td>{row.endpointUrl || "Not configured"}</td><td>{when(row.updatedAt)}</td></tr>) : <tr><td colSpan={6} className="pv-empty">No integration providers configured.</td></tr>}</tbody></table></div></article><article className="integrations-panel"><header className="module-form-header"><div><h2><LockKeyhole size={17} /> Security boundary</h2><p>Secrets are masked and technical events are retained for investigation.</p></div></header><ul className="integrations-checklist"><li><CheckCircle2 size={15} /> Credential values are never rendered</li><li><CheckCircle2 size={15} /> Failed messages remain traceable</li><li><CheckCircle2 size={15} /> Sandbox and production are separated</li><li><CheckCircle2 size={15} /> Retry and dead-letter states are visible</li></ul></article></section> : null}

    {tab === "payments" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><ShieldAlert size={17} /> Reconciliation boundary</h2></header><ul className="integrations-checklist"><li><CheckCircle2 size={15} /> Transaction reference is retained</li><li><CheckCircle2 size={15} /> Duplicate callbacks are not posted twice</li><li><CheckCircle2 size={15} /> Unmatched payments remain for investigation</li><li><CheckCircle2 size={15} /> Billing remains the financial source of truth</li></ul></article></section> : null}

    {tab === "fhir" ? <section className="integrations-panel integrations-panel-wide"><header className="module-form-header"><div><h2><Code2 size={17} /> HL7 FHIR R4 interoperability</h2><p>Read-only capability and resource checks for the configured FHIR gateway.</p></div><a className="integrations-small-btn" href={`${API_BASE_URL}/fhir/r4/metadata`} target="_blank" rel="noopener noreferrer">Raw CapabilityStatement</a></header>{loadingFhir ? <p className="integrations-loading">Loading FHIR metadata...</p> : <div className="integrations-fhir-grid"><article><h3>Server information</h3><p><strong>Name:</strong> {fhirMeta?.name || "Medilink FHIR Server"}</p><p><strong>Status:</strong> {fhirMeta?.status || "-"}</p><p><strong>FHIR version:</strong> {fhirMeta?.fhirVersion || "R4"}</p><p><strong>Formats:</strong> {Array.isArray(fhirMeta?.format) ? fhirMeta.format.join(", ") : "JSON"}</p></article><article><h3>Supported resources</h3><div className="integrations-resource-list">{(fhirMeta?.rest?.[0]?.resource || []).map((resource: any) => <span key={resource.type}>{resource.type}</span>)}</div></article></div>}<div className="integrations-fhir-test"><button type="button" className="integrations-small-btn" onClick={() => void fetchFhirPatients()}><Database size={14} /> GET /fhir/r4/Patient</button>{fhirPatients ? <pre>{JSON.stringify(fhirPatients, null, 2)}</pre> : null}</div></section> : null}

    {tab === "providers" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><Network size={17} /> Configured providers</h2><input className="integrations-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search providers..." /></header><div className="integrations-record-list">{filteredProviders.length ? filteredProviders.map((row) => <div className="integration-record" key={row.id}><div><strong>{row.providerName}</strong><small>{row.endpointUrl || "Endpoint not configured"} · {row.apiKeyMasked || "No credential"}</small></div><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span><button type="button" className="integrations-small-btn" onClick={() => testProvider(row)} disabled={saving === `test:${row.id}`}><Play size={13} /> Test</button></div>) : <p className="pv-empty">No providers found.</p>}</div></article></section> : null}

    {tab === "submissions" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><ShieldAlert size={17} /> Reconciliation queue</h2></header><div className="integrations-table-wrap"><table><thead><tr><th>Case</th><th>Integration</th><th>Issue</th><th>Status</th><th>Action</th></tr></thead><tbody>{reconciliationCases.length ? reconciliationCases.map((row) => <tr key={row.id}><td>{row.caseId}</td><td>{row.integration || "-"}</td><td>{pretty(row.issueType)}</td><td><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span></td><td>{row.status === "OPEN" ? <button type="button" className="integrations-small-btn" onClick={() => resolveCase(row)}><CheckCircle2 size={13} /> Resolve</button> : "—"}</td></tr>) : <tr><td colSpan={5} className="pv-empty">No reconciliation cases.</td></tr>}</tbody></table></div><h3 className="integrations-subheading">Recent submissions</h3><div className="integrations-record-list">{[...claimSubmissions, ...dhisSubmissions].slice(0, 8).map((row) => <div className="integration-record" key={`${row.submissionId}-${row.id}`}><div><strong>{row.submissionId} · {row.providerName}</strong><small>{row.externalReference || row.reportingPeriod || "No period"}</small></div><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span></div>)}</div></article></section> : null}

    {tab === "sync" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><RotateCcw size={17} /> Sync queue</h2></header><div className="integrations-table-wrap"><table><thead><tr><th>Job</th><th>Provider</th><th>Status</th><th>Queued</th><th>Action</th></tr></thead><tbody>{syncJobs.length ? syncJobs.map((row) => <tr key={row.syncJobId}><td>{row.syncJobId}<small>{pretty(row.jobType)}</small></td><td>{row.providerName || row.providerId || "-"}</td><td><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span></td><td>{when(row.queuedAt)}</td><td>{/failed|timeout/i.test(String(row.status)) ? <button type="button" className="integrations-small-btn" onClick={() => retrySync(row)} disabled={saving === `retry:${row.syncJobId}`}><RotateCcw size={13} /> Retry</button> : "—"}</td></tr>) : <tr><td colSpan={5} className="pv-empty">No sync jobs recorded.</td></tr>}</tbody></table></div></article></section> : null}

    {tab === "webhooks" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><Webhook size={17} /> Webhook events</h2></header><div className="integrations-table-wrap"><table><thead><tr><th>Event</th><th>Provider</th><th>Status</th><th>Received</th><th>Reference</th></tr></thead><tbody>{webhooks.length ? webhooks.map((row) => <tr key={row.webhookEventId || row.id}><td>{pretty(row.eventType)}</td><td>{row.providerName || row.providerId || "-"}</td><td><span className={`integration-status ${statusClass(row.processingStatus)}`}>{pretty(row.processingStatus)}</span></td><td>{when(row.receivedAt || row.createdAt)}</td><td>{row.payload?.transactionId || row.payload?.reference || "-"}</td></tr>) : <tr><td colSpan={5} className="pv-empty">No webhook events recorded.</td></tr>}</tbody></table></div></article></section> : null}

    {tab === "hl7" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><FlaskConical size={17} /> HL7 messages</h2></header><div className="integrations-table-wrap"><table><thead><tr><th>Control ID</th><th>Provider</th><th>Type</th><th>Status</th><th>Action</th></tr></thead><tbody>{hl7Messages.length ? hl7Messages.map((row) => <tr key={row.id}><td>{row.controlId || "-"}<small>{when(row.receivedAt)}</small></td><td>{row.providerName || "-"}</td><td>{row.messageType || "-"}</td><td><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span></td><td>{/failed|retry/i.test(String(row.status)) ? <button type="button" className="integrations-small-btn" onClick={() => reprocessHl7(row)} disabled={saving === `hl7-reprocess:${row.id}`}><RotateCcw size={13} /> Reprocess</button> : "—"}</td></tr>) : <tr><td colSpan={5} className="pv-empty">No HL7 messages recorded.</td></tr>}</tbody></table></div><h3 className="integrations-subheading"><ShieldAlert size={15} /> Dead-letter queue</h3><div className="integrations-record-list">{deadLetters.length ? deadLetters.map((row) => <div className="integration-record" key={row.id}><div><strong>{row.message?.controlId || row.id}</strong><small>{row.message?.errorMessage || "Repeated processing failure"}</small></div><button type="button" className="integrations-small-btn" onClick={() => replayDeadLetter(row)} disabled={saving === `dead-letter:${row.id}`}><RotateCcw size={13} /> Replay</button></div>) : <p className="pv-empty">No dead-letter messages.</p>}</div></article></section> : null}

    {tab === "sandbox" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><Globe2 size={17} /> Configured environments</h2></header><div className="integrations-record-list">{sandboxProfiles.length ? sandboxProfiles.map((row) => <div className="integration-record" key={row.id}><div><strong>{row.providerName} · {row.environmentType}</strong><small>{row.baseUrl} · {row.credentialRefMasked || "No credential reference"}</small></div><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span><button type="button" className="integrations-small-btn" onClick={() => testSandbox(row)} disabled={saving === `sandbox-test:${row.id}`}><Play size={13} /> Test</button></div>) : <p className="pv-empty">No environment profiles configured.</p>}</div></article></section> : null}

    {tab === "mappings" ? <section className="integrations-content-grid" style={{ gridTemplateColumns: "1fr" }}><article className="integrations-panel"><header className="module-form-header"><h2><Code2 size={17} /> Mapping catalogue</h2></header><div className="integrations-table-wrap"><table><thead><tr><th>Name</th><th>Provider</th><th>Direction</th><th>Source → Target</th><th>Created</th></tr></thead><tbody>{mappings.length ? mappings.map((row) => <tr key={row.mappingId}><td>{row.mappingName}</td><td>{row.providerName || row.providerId || "-"}</td><td>{pretty(row.direction)}</td><td>{row.sourceEntity || "-"} → {row.targetEntity || "-"}</td><td>{when(row.createdAt)}</td></tr>) : <tr><td colSpan={5} className="pv-empty">No mappings configured.</td></tr>}</tbody></table></div></article></section> : null}

    {tab === "logs" ? <section className="integrations-panel integrations-panel-wide"><header className="integrations-panel-heading"><div><h2><Database size={17} /> Technical audit log</h2><p>Original responses and technical failures remain available for investigation.</p></div><input className="integrations-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search endpoint, status or message..." /></header><div className="integrations-table-wrap"><table><thead><tr><th>Time</th><th>Endpoint</th><th>Method</th><th>Status</th><th>HTTP</th><th>Latency</th><th>Message</th></tr></thead><tbody>{filteredLogs.length ? filteredLogs.map((row) => <tr key={`${row.source}-${row.id}`}><td>{when(row.timestamp)}</td><td>{row.endpoint}</td><td>{row.method}</td><td><span className={`integration-status ${statusClass(row.status)}`}>{pretty(row.status)}</span></td><td>{row.statusCode}</td><td>{row.responseTime || 0} ms</td><td>{row.message || "-"}</td></tr>) : <tr><td colSpan={7} className="pv-empty">No technical logs recorded.</td></tr>}</tbody></table></div></section> : null}
  </main>;
}

export { IntegrationsDashboard as ExternalIntegrationsView };

export { IntegrationsDashboard as IntegrationsView };
