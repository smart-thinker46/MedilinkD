// Ported from Medilink-Frontend/src/app/messaging/page.tsx for desktop parity.
import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileText, MessageCircle, RefreshCw, Search, Send, Settings2, X } from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { LoadingSpinner } from "../components/loading/LoadingSpinner";
import { FormDialog } from "../components/workspace/FormDialog";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";

const channels = ["SMS", "WHATSAPP", "EMAIL", "IN_APP"];
const languages = ["en-KE", "sw-KE"];
const categories = ["CLINICAL", "APPOINTMENT", "BILLING", "PHARMACY", "ADMINISTRATIVE", "MARKETING", "RESEARCH", "EDUCATIONAL", "EMERGENCY"];
const unwrap = (v: any) => { const d = v?.data ?? v; return Array.isArray(d) ? d : d?.items || []; };
const pretty = (v: unknown) => String(v || "").replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const fmt = (v: unknown) => { const d = new Date(String(v || "")); return Number.isFinite(d.getTime()) ? d.toLocaleString() : "-"; };

export default function MessagingView() {
  const { inWorkspace } = useWorkspaceShell();
  const [messages, setMessages] = useState<any[]>([]), [templates, setTemplates] = useState<any[]>([]), [totals, setTotals] = useState<any>({});
  const [search, setSearch] = useState(""), [channel, setChannel] = useState("ALL"), [modal, setModal] = useState("");
  const [notice, setNotice] = useState(""), [loading, setLoading] = useState(true), [saving, setSaving] = useState("");
  const [template, setTemplate] = useState({ templateName: "", templateCode: "", channel: "SMS", language: "en-KE", bodyTemplate: "", whatsappTemplateName: "" });
  const [send, setSend] = useState({ recipient: "", channel: "SMS", language: "en-KE", templateCode: "", message: "", patientId: "" });
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [preference, setPreference] = useState({ patientId: "", category: "MARKETING", channel: "SMS", preference: "OPT_OUT" });
  const [campaign, setCampaign] = useState({ name: "", channel: "SMS", category: "EDUCATIONAL", scheduleAt: "", audience: "{}" });
  const load = async () => { setLoading(true); try { const params: any = {}; if (search.trim()) params.q = search.trim(); if (channel !== "ALL") params.channel = channel; const [d, m, t] = await Promise.all([api.get("/messaging/dashboard"), api.get("/messaging/messages", { params }), api.get("/messaging/templates")]); const dashboard = d.data?.data ?? d.data; setTotals(dashboard?.totals || {}); setMessages(unwrap(m.data)); setTemplates(unwrap(t.data)); } catch (e: any) { setToast(e?.response?.data?.message || "Messaging data could not be loaded."); } finally { setLoading(false); } };
  useEffect(() => { void load(); }, []); useLiveRefresh(load, { intervalMs: 60000 });
  useWorkspaceSectionSync({
    moduleId: 58,
    onOverview: () => setModal(""),
    onAction: (_actionId, modalKey) => {
      if (modalKey && ["send", "template", "campaign", "preference"].includes(modalKey)) {
        setModal(modalKey);
      }
    },
  });
  const setToast = (v: string) => { setNotice(v); window.setTimeout(() => setNotice((n) => n === v ? "" : n), 5000); };
  const selectedTemplate = useMemo(() => templates.find((t) => t.templateCode === send.templateCode && String(t.channel).toUpperCase() === send.channel && t.language === send.language), [templates, send]);
  const vars = useMemo(() => Array.from(new Set([...String(selectedTemplate?.bodyTemplate || "").matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]))), [selectedTemplate]);
  const recipientPreview = useMemo(() => send.recipient.split(/[\n,;]+/).map((value) => value.trim()).filter(Boolean), [send.recipient]);
  const update = (setter: any) => (key: string, value: any) => setter((old: any) => ({ ...old, [key]: value }));
  const generatedTemplateCode = (name: string) => name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "NEW_TEMPLATE";
  useEffect(() => {
    if (modal !== "template" || template.templateCode || !template.bodyTemplate.trim()) return;
    const seed = template.bodyTemplate.replace(/\{[^}]+\}/g, "").trim().split(/\s+/).slice(0, 4).join(" ");
    if (seed) setTemplate((current) => ({ ...current, templateCode: generatedTemplateCode(seed) }));
  }, [modal, template.bodyTemplate, template.templateCode]);
  const submit = async (event: FormEvent, kind: string) => { event.preventDefault(); setSaving(kind); try { if (kind === "template") await api.post("/messaging/templates", template); if (kind === "send") await api.post("/messaging/send", { ...send, variables }); if (kind === "preference") await api.post("/messaging/preferences", preference); if (kind === "campaign") await api.post("/messaging/campaigns", { ...campaign, audience: JSON.parse(campaign.audience || "{}") }); setModal(""); setVariables({}); setToast(kind === "send" ? "Message queued and tracked." : `${pretty(kind)} saved.`); await load(); } catch (e: any) { setToast(e?.response?.data?.message || e?.message || "Messaging action failed."); } finally { setSaving(""); } };
  const runAction = async (action: string, id: string, status?: string) => { setSaving(action); try { if (action === "resend") await api.post(`/messaging/messages/${id}/resend`); else await api.post(`/messaging/templates/${id}/status`, { status }); setToast(action === "resend" ? "Message resent and tracked." : `Template ${String(status).toLowerCase()}.`); await load(); } catch (e: any) { setToast(e?.response?.data?.message || e?.message || "Messaging action failed."); } finally { setSaving(""); } };
  const stats = [["Messages", totals.messages || 0], ["Delivered", totals.delivered || 0], ["Failed", totals.failed || 0], ["Opt-ins", totals.optIns || 0], ["Templates", totals.templates || templates.length], ["Campaigns", totals.campaigns || 0]];
  return <main className="messaging-page"><header className="messaging-header"><div><span>SMS & WhatsApp Messaging</span><h1>Communication Centre</h1><p>Templates, delivery tracking, patient preferences, campaigns, and outbound messaging.</p></div><div className="messaging-actions"><button type="button" className="ml-btn ml-btn-secondary ml-btn-sm" onClick={() => void load()}><RefreshCw size={15}/> Refresh</button>{!inWorkspace ? <><button type="button" className="ml-btn ml-btn-primary ml-btn-sm" onClick={() => setModal("send")}><Send size={15}/> Send Message</button><button type="button" className="ml-btn ml-btn-secondary ml-btn-sm" onClick={() => setModal("template")}><FileText size={15}/> New Template</button><button type="button" className="ml-btn ml-btn-secondary ml-btn-sm" onClick={() => setModal("campaign")}><MessageCircle size={15}/> New Campaign</button></> : null}</div></header>
  {notice ? <div className="messaging-toast"><CheckCircle2 size={17}/><span>{notice}</span><button type="button" onClick={() => setNotice("")}><X size={15}/></button></div> : null}
  <div>
  <section className="messaging-stats">{stats.map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</section>
  <ChartRow>
    <DonutChartCard
      title="Delivery Status Mix"
      subtitle="Outbound SMS, WhatsApp & email outcomes"
      centerLabel="Messages"
      data={Object.entries(
        messages.reduce((acc: Record<string, number>, row: any) => {
          const st = String(row.status || "QUEUED").toUpperCase();
          acc[st] = (acc[st] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
      ).map(([label, value], idx) => ({
        label: pretty(label),
        value: Number(value),
        color: /DELIVERED|SENT|READ/.test(label) ? "#16a34a" : /FAIL|ERROR|BOUNCE/.test(label) ? "#dc2626" : ["#f59e0b", "#2563eb", "#7c3aed"][idx % 3],
      }))}
      emptyText="No messages recorded yet."
    />
    <BarChartCard
      title="Messages by Channel"
      subtitle="Channel volume across SMS, WhatsApp, email & in-app"
      data={channels.map((ch, idx) => ({
        label: pretty(ch),
        value: messages.filter((m) => String(m.channel || "").toUpperCase() === ch).length,
        color: ["#16a34a", "#0d9488", "#2563eb", "#7c3aed"][idx % 4],
      }))}
      emptyText="No channel activity yet."
    />
  </ChartRow>
  <section className="messaging-toolbar"><label><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search recipient, template, module, message..."/></label><select value={channel} onChange={(e) => setChannel(e.target.value)}><option value="ALL">All channels</option>{channels.map((c) => <option key={c}>{c}</option>)}</select><button type="button" onClick={() => void load()}><Search size={15}/> Search</button><button type="button" onClick={() => setModal("preference")}><Settings2 size={15}/> Preferences</button></section>
  <section className="messaging-panel"><div className="messaging-title"><MessageCircle size={18}/><div><h2>Communication History</h2><p>{messages.length} message records</p></div></div><div className="messaging-table-wrap"><table className="messaging-table"><thead><tr><th>Recipient</th><th>Channel</th><th>Template</th><th>Message</th><th>Status</th><th>Sent</th><th>Action</th></tr></thead><tbody>{messages.length ? messages.map((row) => <tr key={row.id}><td>{row.recipient}<small>{row.patientId || row.module || "-"}</small></td><td>{row.channel}</td><td>{row.templateCode}</td><td>{String(row.messageBody || "").slice(0, 80)}</td><td>{row.status}</td><td>{fmt(row.sentAt)}</td><td><button className="messaging-table-action" disabled={!!saving} onClick={() => void runAction("resend", row.id)}>Resend</button></td></tr>) : <tr><td colSpan={7}>{loading ? <><LoadingSpinner size="md" /> Loading messages…</> : "No messages found."}</td></tr>}</tbody></table></div></section>
  <section className="messaging-panel"><div className="messaging-title"><FileText size={18}/><div><h2>Notification Template Library</h2><p>{templates.length} templates</p></div></div><div className="messaging-table-wrap"><table className="messaging-table"><thead><tr><th>Code</th><th>Channel</th><th>Language</th><th>Body</th><th>Status</th><th>Action</th></tr></thead><tbody>{templates.length ? templates.map((row) => <tr key={row.id}><td>{row.templateCode}</td><td>{row.channel}</td><td>{row.language}</td><td>{String(row.bodyTemplate || "").slice(0, 100)}</td><td>{row.isActive ? "ACTIVE" : "INACTIVE"}</td><td><button className="messaging-table-action" disabled={!!saving} onClick={() => void runAction("template", row.id, row.isActive ? "RETIRED" : "ACTIVE")}>{row.isActive ? "Retire" : "Activate"}</button></td></tr>) : <tr><td colSpan={6}>No templates found.</td></tr>}</tbody></table></div></section>
  </div>
  <FormDialog
    open={Boolean(modal)}
    onClose={() => setModal("")}
    title={modal === "send" ? "Send Message" : modal === "template" ? "New Notification Template" : modal === "preference" ? "Patient Messaging Preference" : "New Patient Campaign"}
    kicker="Messaging Control"
    railTitle="Communication Desk"
    railSubtitle="Outbound messaging & governance"
    stages={[
      { key: "send", title: "Send Message", subtitle: "SMS, WhatsApp or email" },
      { key: "template", title: "Templates", subtitle: "Reusable message copy" },
      { key: "campaign", title: "Campaigns", subtitle: "Scheduled outreach" },
      { key: "preference", title: "Opt-In Rules", subtitle: "Consent preferences" },
    ]}
    activeStage={modal || "send"}
    onStageChange={(stage) => setModal(stage)}
    size="lg"
    saving={Boolean(saving)}
    onSubmit={(e) => modal && void submit(e, modal)}
    submitLabel={modal === "send" ? "Send Message" : modal === "template" ? "Save Template" : modal === "preference" ? "Save Preference" : "Save Campaign"}
  >
    {modal === "template" ? <div className="ml-form-grid"><label className="ml-form-field"><span>Template code</span><input value={template.templateCode} onChange={(e) => update(setTemplate)("templateCode", e.target.value)} required/></label><label className="ml-form-field"><span>Channel</span><select value={template.channel} onChange={(e) => update(setTemplate)("channel", e.target.value)}>{channels.map((c) => <option key={c}>{c}</option>)}</select></label><label className="ml-form-field"><span>Language</span><select value={template.language} onChange={(e) => update(setTemplate)("language", e.target.value)}>{languages.map((l) => <option key={l}>{l}</option>)}</select></label><label className="ml-form-field"><span>WhatsApp approved name</span><input value={template.whatsappTemplateName} onChange={(e) => update(setTemplate)("whatsappTemplateName", e.target.value)}/></label><label className="ml-form-field is-wide"><span>Message body</span><textarea value={template.bodyTemplate} onChange={(e) => update(setTemplate)("bodyTemplate", e.target.value)} placeholder="Hello {patient_name}" required/></label></div> : null}
    {modal === "send" ? <div className="ml-form-grid"><label className="ml-form-field is-wide"><span>Recipients *</span><textarea value={send.recipient} onChange={(e) => update(setSend)("recipient", e.target.value)} placeholder="+254712345678, +254722222222" rows={3} required/><small className="form-helper">Enter one or more recipients separated by commas, semicolons, or new lines. {recipientPreview.length > 1 ? `${recipientPreview.length} recipients selected.` : ""}</small></label><label className="ml-form-field"><span>Channel</span><select value={send.channel} onChange={(e) => { update(setSend)("channel", e.target.value); setVariables({}); }}>{channels.map((c) => <option key={c}>{c}</option>)}</select></label><label className="ml-form-field"><span>Template</span><select value={send.templateCode} onChange={(e) => { update(setSend)("templateCode", e.target.value); setVariables({}); }}><option value="">Direct message</option>{templates.filter((t) => t.isActive && t.channel === send.channel && t.language === send.language).map((t) => <option key={t.id}>{t.templateCode}</option>)}</select></label><label className="ml-form-field"><span>Language</span><select value={send.language} onChange={(e) => update(setSend)("language", e.target.value)}>{languages.map((l) => <option key={l}>{l}</option>)}</select></label><label className="ml-form-field is-wide"><span>Message</span><textarea value={send.message} readOnly={!!selectedTemplate} onChange={(e) => update(setSend)("message", e.target.value)} placeholder="Use a template or type an authorized message."/></label>{vars.length ? <div className="messaging-generated-variables is-wide"><strong>Template variables</strong><small>Values are converted to JSON automatically.</small>{vars.map((v) => <label key={v}>{pretty(v)}<input className="module-form-input" value={variables[v] || ""} onChange={(e) => setVariables((old) => ({ ...old, [v]: e.target.value }))} required/></label>)}</div> : <small className="messaging-variable-note is-wide">Select an active template to generate its variable fields.</small>}</div> : null}
    {modal === "preference" ? <div className="ml-form-grid"><label className="ml-form-field"><span>Patient ID *</span><input value={preference.patientId} onChange={(e) => update(setPreference)("patientId", e.target.value)} required/></label><label className="ml-form-field"><span>Category</span><select value={preference.category} onChange={(e) => update(setPreference)("category", e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label><label className="ml-form-field"><span>Channel</span><select value={preference.channel} onChange={(e) => update(setPreference)("channel", e.target.value)}>{channels.map((c) => <option key={c}>{c}</option>)}</select></label><label className="ml-form-field"><span>Preference</span><select value={preference.preference} onChange={(e) => update(setPreference)("preference", e.target.value)}><option>OPT_IN</option><option>OPT_OUT</option></select></label></div> : null}
    {modal === "campaign" ? <div className="ml-form-grid"><label className="ml-form-field"><span>Campaign name *</span><input value={campaign.name} onChange={(e) => update(setCampaign)("name", e.target.value)} required/></label><label className="ml-form-field"><span>Channel</span><select value={campaign.channel} onChange={(e) => update(setCampaign)("channel", e.target.value)}>{channels.map((c) => <option key={c}>{c}</option>)}</select></label><label className="ml-form-field"><span>Category</span><select value={campaign.category} onChange={(e) => update(setCampaign)("category", e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label><label className="ml-form-field"><span>Schedule</span><input type="datetime-local" value={campaign.scheduleAt} onChange={(e) => update(setCampaign)("scheduleAt", e.target.value)}/></label><label className="ml-form-field is-wide"><span>Audience JSON</span><textarea value={campaign.audience} onChange={(e) => update(setCampaign)("audience", e.target.value)}/></label></div> : null}
  </FormDialog>
</main>;
}
