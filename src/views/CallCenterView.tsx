"use client";

import { FormEvent, useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Activity, BarChart3, BellRing, CalendarClock, CheckCircle2, ChevronRight,
  Clock3, Headphones, History, Megaphone, PhoneCall, PhoneIncoming,
  PhoneOff, PhoneOutgoing, Radio, RefreshCw, Search, Settings2, ShieldCheck,
  Users, X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";

type Tab =
  | "overview" | "workspace" | "patients" | "staff" | "incoming" | "outgoing"
  | "follow-ups" | "campaigns" | "queues" | "history" | "agents" | "analytics"
  | "settings" | "compliance";
type Row = Record<string, any>;

type TabDef = { id: Tab; label: string; icon: typeof Activity; permission: string };
const TABS: TabDef[] = [
  { id: "overview", label: "Overview", icon: Activity, permission: "View dashboard" },
  { id: "workspace", label: "Agent Workspace", icon: Headphones, permission: "Access workspace" },
  { id: "patients", label: "Patient Calls", icon: PhoneCall, permission: "Make patient calls" },
  { id: "staff", label: "Staff Directory", icon: Users, permission: "Make staff calls" },
  { id: "incoming", label: "Incoming Calls", icon: PhoneIncoming, permission: "Receive calls" },
  { id: "outgoing", label: "Outgoing Calls", icon: PhoneOutgoing, permission: "Schedule calls" },
  { id: "follow-ups", label: "Follow-ups", icon: CalendarClock, permission: "Manage follow-ups" },
  { id: "campaigns", label: "Campaigns", icon: Megaphone, permission: "Manage campaigns" },
  { id: "queues", label: "Call Queues", icon: BellRing, permission: "Manage queues" },
  { id: "history", label: "Call History", icon: History, permission: "View call history" },
  { id: "agents", label: "Agents", icon: Users, permission: "Manage agents" },
  { id: "analytics", label: "Analytics", icon: BarChart3, permission: "View analytics" },
  { id: "settings", label: "Telephony Settings", icon: Settings2, permission: "Configure telephony" },
  { id: "compliance", label: "Audit & Compliance", icon: ShieldCheck, permission: "View audit logs" },
];

const ENDPOINT: Record<Tab, string> = {
  overview: "/call-center/dashboard",
  workspace: "/call-center/agent-workspace",
  patients: "/call-center/patients",
  staff: "/call-center/staff",
  incoming: "/call-center/calls/incoming",
  outgoing: "/call-center/calls/outgoing",
  "follow-ups": "/call-center/follow-ups",
  campaigns: "/call-center/campaigns",
  queues: "/call-center/queues",
  history: "/call-center/calls",
  agents: "/call-center/agents",
  analytics: "/call-center/analytics",
  settings: "/call-center/telephony/settings",
  compliance: "/call-center/audit",
};

const rowsOf = (value: any): Row[] => {
  const raw = value?.data ?? value;
  if (Array.isArray(raw)) return raw;
  for (const key of ["items", "results", "calls", "data", "records", "daily", "byDirection"]) {
    if (Array.isArray(raw?.[key])) return raw[key];
  }
  return [];
};
const dataOf = (value: any): Row => (value?.data ?? value ?? {}) as Row;
const title = (value: unknown) => String(value ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const when = (value: unknown) => {
  const date = new Date(String(value || ""));
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : "—";
};
const pick = (row: Row, names: string[]) =>
  names.map((name) => row[name]).find((value) => value !== undefined && value !== null && value !== "") ?? "—";

const CALL_FIELDS = ["Recipient", "Direction", "Status", "Started", "Duration", "Actions"];

export default function CallCenterView() {
  const [tab, setTab] = useState<Tab>("overview");
  const [dashboard, setDashboard] = useState<Row>({});
  const [rows, setRows] = useState<Row[]>([]);
  const [agent, setAgent] = useState<Row>({});
  const [settings, setSettings] = useState<Row>({});
  const [analytics, setAnalytics] = useState<Row>({});
  const [numbers, setNumbers] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<"call" | "followup" | "campaign" | "queue" | "agent" | "settings" | "number" | "note" | "transfer" | "">("");
  const [saving, setSaving] = useState("");
  const [activeCall, setActiveCall] = useState<Row>({});

  const [call, setCall] = useState({ recipient: "", patientId: "", recipientType: "PATIENT", purpose: "", callingMode: "DIRECT_PSTN", callbackNumber: "" });
  const [followUp, setFollowUp] = useState({ patientId: "", category: "APPOINTMENT_REMINDER", purpose: "", scheduledAt: "", priority: "NORMAL" });
  const [campaign, setCampaign] = useState({ name: "", category: "APPOINTMENT_REMINDER", startsAt: "", endsAt: "", maxAttempts: "3" });
  const [queueForm, setQueueForm] = useState({ name: "", department: "", strategy: "LONGEST_IDLE" });
  const [agentForm, setAgentForm] = useState({ staffId: "", extension: "", department: "" });
  const [numberForm, setNumberForm] = useState({ number: "", label: "", direction: "BOTH" });
  const [noteForm, setNoteForm] = useState({ note: "", outcome: "", clinicalEscalation: false });
  const [transferForm, setTransferForm] = useState({ to: "" });
  const [settingsForm, setSettingsForm] = useState<Row>({});

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? "" : current)), 6000);
  }, []);

  const load = useCallback(async (nextTab: Tab = tab) => {
    setError("");
    try {
      const params = query.trim() ? { search: query.trim() } : undefined;
      if (nextTab === "overview") {
        const [dashRes, meRes, settingsRes, queueRes] = await Promise.all([
          api.get(ENDPOINT.overview).catch(() => ({ data: {} })),
          api.get("/call-center/agents/me").catch(() => ({ data: {} })),
          api.get(ENDPOINT.settings).catch(() => ({ data: {} })),
          api.get(ENDPOINT.queues).catch(() => ({ data: [] })),
        ]);
        setDashboard(dataOf(dashRes.data));
        setAgent(dataOf(meRes.data));
        setSettings(dataOf(settingsRes.data));
        setRows(rowsOf(queueRes.data));
      } else if (nextTab === "analytics") {
        const res = await api.get(ENDPOINT.analytics);
        setAnalytics(dataOf(res.data));
        setRows(rowsOf(res.data));
      } else if (nextTab === "history" || nextTab === "incoming" || nextTab === "outgoing") {
        const [callsRes, settingsRes] = await Promise.all([
          api.get(ENDPOINT[nextTab], { params }),
          api.get(ENDPOINT.settings).catch(() => ({ data: {} })),
        ]);
        setRows(rowsOf(callsRes.data));
        setSettings(dataOf(settingsRes.data));
      } else if (nextTab === "settings") {
        const [settingsRes, numbersRes] = await Promise.all([
          api.get(ENDPOINT.settings),
          api.get("/call-center/telephony/numbers").catch(() => ({ data: [] })),
        ]);
        setSettings(dataOf(settingsRes.data));
        setNumbers(rowsOf(numbersRes.data));
        setSettingsForm({
          provider: dataOf(settingsRes.data).provider || "NONE",
          fromNumber: dataOf(settingsRes.data).fromNumber || "",
          callingMode: dataOf(settingsRes.data).callingMode || "DIRECT_PSTN",
          recordingEnabled: Boolean(dataOf(settingsRes.data).recordingEnabled),
          crossFacilityCalls: Boolean(dataOf(settingsRes.data).crossFacilityCalls),
        });
        setRows([]);
      } else {
        const res = await api.get(ENDPOINT[nextTab], { params });
        setRows(rowsOf(res.data));
      }
    } catch (requestError: any) {
      setRows([]);
      setError(requestError?.response?.data?.message || requestError?.message || "Call Center data could not be loaded.");
    }
  }, [query, tab]);

  useEffect(() => {
    setLoading(true);
    void load(tab).finally(() => setLoading(false));
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  useLiveRefresh(() => void load(tab), { intervalMs: 30000 });
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent)?.detail;
      if (detail?.url?.includes("call-center") || String(detail?.url || "").startsWith("call_center.")) void load(tab);
    };
    window.addEventListener("hmis:live-data-changed", listener);
    return () => window.removeEventListener("hmis:live-data-changed", listener);
  }, [load, tab]);

  const refresh = async () => {
    setRefreshing(true);
    await load(tab);
    setRefreshing(false);
  };

  const runAction = async (label: string, task: () => Promise<any>, success: string) => {
    setSaving(label);
    try {
      await task();
      showNotice(success);
      await refresh();
    } catch (requestError: any) {
      showNotice(requestError?.response?.data?.message || requestError?.message || `${success} failed.`);
    } finally {
      setSaving("");
    }
  };

  const updateAvailability = (availability: string) =>
    runAction("availability", () => api.patch("/call-center/agents/me/availability", { availability }), `Availability set to ${title(availability)}.`);

  const submit = (event: FormEvent, type: typeof dialog) => {
    event.preventDefault();
    if (type === "call") {
      const payload = {
        recipient: call.recipient,
        patientId: call.patientId || undefined,
        recipientType: call.recipientType,
        purpose: call.purpose,
        callingMode: call.callingMode,
        ...(call.callbackNumber ? { callbackNumber: call.callbackNumber } : {}),
      };
      void runAction("call", () => api.post("/call-center/calls", payload, { headers: { "Idempotency-Key": crypto.randomUUID() } }),
        "Call request submitted to the configured telephony provider.");
    } else if (type === "followup") {
      void runAction("followup", () => api.post("/call-center/follow-ups", followUp), "Follow-up scheduled.");
    } else if (type === "campaign") {
      void runAction("campaign", () => api.post("/call-center/campaigns", { ...campaign, maxAttempts: Number(campaign.maxAttempts) }), "Campaign created.");
    } else if (type === "queue") {
      void runAction("queue", () => api.post("/call-center/queues", queueForm), "Call queue created.");
    } else if (type === "agent") {
      void runAction("agent", () => api.post("/call-center/agents", agentForm), "Agent registered from an existing staff record.");
    } else if (type === "number") {
      void runAction("number", () => api.post("/call-center/telephony/numbers", numberForm), "Telephone number registered.");
    } else if (type === "settings") {
      void runAction("settings", () => api.patch("/call-center/telephony/settings", {
        ...settingsForm,
        ...(settingsForm.fromNumber ? {} : { fromNumber: undefined }),
        recordingEnabled: Boolean(settingsForm.recordingEnabled),
        crossFacilityCalls: Boolean(settingsForm.crossFacilityCalls),
      }), "Telephony configuration saved.");
    } else if (type === "note" && activeCall?.id) {
      void runAction("note", () => api.post(`/call-center/calls/${activeCall.id}/notes`, noteForm), "Call note recorded.");
    } else if (type === "transfer" && activeCall?.id) {
      void runAction("transfer", () => api.post(`/call-center/calls/${activeCall.id}/transfer`, transferForm), "Call transfer requested.");
    }
    setDialog("");
  };

  const callControl = (row: Row, action: "HANGUP" | "HOLD" | "RESUME") =>
    runAction(String(row.id), () => api.post(`/call-center/calls/${row.id}/actions`, { action }), `${title(action)} requested.`);

  const metrics: Array<[string, unknown]> = [
    ["Total calls today", dashboard.totalCallsToday], ["Incoming", dashboard.incomingCalls],
    ["Outgoing", dashboard.outgoingCalls], ["Answered", dashboard.answeredCalls],
    ["Missed", dashboard.missedCalls], ["Failed", dashboard.failedCalls],
    ["Active now", dashboard.activeCalls], ["Calls waiting", dashboard.callsWaiting],
    ["Pending callbacks", dashboard.pendingCallbacks], ["Scheduled follow-ups", dashboard.scheduledFollowUps],
    ["Overdue follow-ups", dashboard.overdueFollowUps], ["Avg duration (s)", dashboard.averageCallDuration],
  ];

  const current = TABS.find((item) => item.id === tab)!;
  const isCallTab = ["history", "incoming", "outgoing"].includes(tab);
  const columns = isCallTab
    ? CALL_FIELDS
    : tab === "patients"
      ? ["Patient", "Number", "Telephone", "Alternative"]
      : tab === "staff"
        ? ["Name", "Department", "Extension", "Availability"]
        : tab === "follow-ups"
          ? ["Patient", "Category", "Scheduled", "Status", ""]
          : tab === "campaigns"
            ? ["Campaign", "Category", "Window", "Status"]
            : tab === "queues"
              ? ["Queue", "Department", "Waiting", "Strategy"]
              : tab === "agents"
                ? ["Agent", "Department", "Availability", "Max calls"]
                : tab === "settings"
                  ? ["Telephone number", "Label", "Direction", ""]
                  : tab === "analytics"
                    ? ["Date", "Total", "Answered", "Missed", "Failed"]
                    : ["Reference", "Detail", "Status", "Time"];

  const cell = (row: Row, index: number): ReactNode => {
    if (isCallTab) {
      if (index === 0) return pick(row, ["toNumber", "recipient", "callerName", "id"]);
      if (index === 1) return title(pick(row, ["direction"]));
      if (index === 2) return <span className="cc-badge">{title(pick(row, ["status"]))}</span>;
      if (index === 3) return when(row.initiatedAt || row.createdAt);
      if (index === 4) return `${row.durationSeconds || 0}s`;
      return (
        <span className="cc-row-actions">
          {settings?.unsupported?.hold === false ? (
            <button type="button" onClick={() => void callControl(row, "HOLD")} disabled={saving === String(row.id)}>Hold</button>
          ) : null}
          {settings?.unsupported?.transfer === false ? (
            <button type="button" onClick={() => { setActiveCall(row); setTransferForm({ to: "" }); setDialog("transfer"); }}>Transfer</button>
          ) : null}
          <button type="button" onClick={() => { setActiveCall(row); setNoteForm({ note: "", outcome: "", clinicalEscalation: false }); setDialog("note"); }}>Note</button>
          <button type="button" onClick={() => void callControl(row, "HANGUP")} disabled={saving === String(row.id)}>End</button>
        </span>
      );
    }
    if (tab === "patients") {
      return [pick(row, ["patientName", "name"]), pick(row, ["patientNumber", "mrn"]), pick(row, ["telephone", "phone"]), pick(row, ["alternativeTelephone"])][index];
    }
    if (tab === "staff") {
      return [pick(row, ["name"]), pick(row, ["department"]), pick(row, ["extension"]), title(pick(row, ["availability"]))][index];
    }
    if (tab === "follow-ups") {
      if (index === 4) return <button type="button" className="cc-link" onClick={() => void runAction(String(row.id), () => api.patch(`/call-center/follow-ups/${row.id}`, { status: "COMPLETED" }), "Follow-up completed.")}>Complete</button>;
      return [pick(row, ["patientId"]), title(pick(row, ["category"])), when(row.scheduledAt), <span className="cc-badge" key="s">{title(pick(row, ["status"]))}</span>][index];
    }
    if (tab === "campaigns") return [pick(row, ["name"]), title(pick(row, ["category"])), `${when(row.startsAt)} – ${when(row.endsAt)}`, <span className="cc-badge" key="s">{title(pick(row, ["status"]))}</span>][index];
    if (tab === "queues") return [pick(row, ["name"]), pick(row, ["department"]), row.waitingCalls ?? 0, title(pick(row, ["strategy"]))][index];
    if (tab === "agents") return [pick(row, ["displayName", "staffId"]), pick(row, ["department"]), title(pick(row, ["availability"])), row.maxConcurrentCalls ?? "—"][index];
    if (tab === "settings") {
      if (index === 3) return <button type="button" className="cc-link" onClick={() => void runAction(String(row.id), () => api.delete(`/call-center/telephony/numbers/${row.id}`), "Number removed.")}>Remove</button>;
      return [pick(row, ["number"]), pick(row, ["label"]), title(pick(row, ["direction"]))][index];
    }
    if (tab === "analytics") return [pick(row, ["date"]), row.total ?? 0, row.answered ?? 0, row.missed ?? 0, row.failed ?? 0][index];
    return [pick(row, ["reference", "callId", "id", "name", "eventType"]), pick(row, ["action", "details", "outcome", "status"]), title(pick(row, ["status"])), when(row.at || row.createdAt || row.receivedAt)][index];
  };

  return (
    <main className="call-center-page">
      <header className="call-center-header">
        <div><span>CALL CENTER &amp; TELEPHONY MANAGEMENT</span><h1>Communication operations</h1>
          <p>Calls, queues, follow-ups and campaigns from the central Medilink service. No simulated records.</p></div>
        <div className="call-center-actions">
          <button className="cc-btn ghost" type="button" onClick={() => void refresh()} disabled={refreshing}>
            <RefreshCw size={16} className={refreshing ? "cc-spin" : ""} /> Refresh
          </button>
          <button className="cc-btn primary" type="button" onClick={() => setDialog("call")}><PhoneCall size={16} /> Start call</button>
        </div>
      </header>

      {notice ? <div className="call-center-notice" role="status"><CheckCircle2 size={17} />{notice}</div> : null}

      <div className="call-center-layout">
        <aside className="call-center-nav">
          <div className="call-center-nav-head"><Radio size={19} /><div><strong>Telephony console</strong><small>Permission-aware workspace</small></div></div>
          {TABS.map((item) => {
            const Icon = item.icon;
            return <button type="button" key={item.id} className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setQuery(""); }}>
              <Icon size={16} /><span>{item.label}</span><ChevronRight size={14} />
            </button>;
          })}
        </aside>

        <section className="call-center-content">
          {error ? <div className="call-center-error"><strong>Service unavailable</strong><p>{error}</p>
            <button type="button" onClick={() => void refresh()}>Try again</button>
            <small>No call, status, or patient data is simulated in this workspace.</small></div> : null}

          {tab === "overview" && !error ? <>
            <section className="call-center-agent">
              <div><span>YOUR AGENT STATUS</span><h2>{pick(agent, ["displayName", "name", "fullName"])}</h2>
                <p>{pick(agent, ["department", "departmentName"])} {agent.registered ? "" : "· Not registered as an agent"}</p></div>
              <label>Availability
                <select value={String(agent.availability || "OFFLINE")} disabled={saving === "availability"} onChange={(event) => void updateAvailability(event.target.value)}>
                  <option value="ONLINE">Online</option><option value="BUSY">Busy</option>
                  <option value="UNAVAILABLE">Unavailable</option><option value="OFFLINE">Offline</option>
                </select>
              </label>
            </section>
            <section className="call-center-metrics">
              {metrics.map(([name, value]) => <article key={name}><span>{name}</span><strong>{value === undefined || value === null || value === "" ? "—" : String(value)}</strong></article>)}
            </section>
            <section className="call-center-panel">
              <div className="call-center-panel-title"><div><span>LIVE OPERATIONS</span><h2>Queues and active calls</h2></div>
                <button type="button" onClick={() => setTab("workspace")}>Open agent workspace</button></div>
              {rows.length ? <div className="cc-mini-list">{rows.map((row) => <div key={String(row.id)}><BellRing size={15} /><span>{row.name || "Queue"}</span><strong>{row.waitingCalls ?? 0} waiting</strong></div>)}</div>
                : <div className="call-center-empty"><Headphones size={28} /><p>{loading ? "Loading live operational data…" : "No live operational records are currently available."}</p>
                  <small>Information appears here only after the call center service returns authorized records.</small></div>}
            </section>
            {settings?.providerConfigured === false ? <section className="cc-activation"><Settings2 size={18} /><div><strong>Real calling is awaiting provider activation</strong>
              <p>No usable telephony provider is configured. Calls cannot reach ordinary phones until credentials, a number and a webhook endpoint are provisioned.</p></div>
              <button type="button" onClick={() => setTab("settings")}>Open settings</button></section> : null}
          </> : null}

          {tab !== "overview" && !error ? <>
            <div className="call-center-section-header">
              <div><span>{current.permission.toUpperCase()}</span><h2>{current.label}</h2><p>Authorized records from the central call center service.</p></div>
              <div className="cc-section-actions">
                {["patients", "staff", "history", "incoming", "outgoing", "follow-ups", "campaigns"].includes(tab)
                  ? <label className="cc-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void refresh()} placeholder="Search authorized records" /></label> : null}
                {tab === "follow-ups" ? <button className="cc-btn primary" type="button" onClick={() => setDialog("followup")}>New follow-up</button> : null}
                {tab === "campaigns" ? <button className="cc-btn primary" type="button" onClick={() => setDialog("campaign")}>New campaign</button> : null}
                {tab === "queues" ? <button className="cc-btn primary" type="button" onClick={() => setDialog("queue")}>New queue</button> : null}
                {tab === "agents" ? <button className="cc-btn primary" type="button" onClick={() => setDialog("agent")}>Register agent</button> : null}
                {tab === "settings" ? <>
                  <button className="cc-btn ghost" type="button" onClick={() => void runAction("test", () => api.post("/call-center/telephony/test"), "Provider connection check completed.")}>Test provider</button>
                  <button className="cc-btn ghost" type="button" onClick={() => setDialog("number")}>Add number</button>
                  <button className="cc-btn primary" type="button" onClick={() => setDialog("settings")}>Configure</button>
                </> : null}
              </div>
            </div>

            {tab === "settings" ? <section className="cc-settings-strip">
              <div><span>PROVIDER</span><strong>{title(settings.provider || "NONE")}</strong></div>
              <div><span>STATUS</span><strong className={settings.providerConfigured ? "ok" : "warn"}>{settings.providerConfigured ? "Configured" : "Not configured"}</strong></div>
              <div><span>OUTBOUND NUMBER</span><strong>{settings.fromNumber || "—"}</strong></div>
              <div><span>CAPABILITIES</span><strong>{(settings.capabilities || []).length ? (settings.capabilities as string[]).map(title).join(", ") : "None"}</strong></div>
              <p>{(settings.errors || []).map((message: string) => <span key={message}>{message}</span>)}</p>
            </section> : null}

            {tab === "analytics" && analytics?.daily ? <section className="call-center-metrics">
              <article><span>Total calls</span><strong>{analytics.totalCalls ?? 0}</strong></article>
              <article><span>Completion rate</span><strong>{analytics.completionRate ?? 0}%</strong></article>
              <article><span>Avg duration</span><strong>{analytics.averageDurationSeconds ?? 0}s</strong></article>
              <article><span>Inbound</span><strong>{(analytics.byDirection || []).find((d: Row) => d.name === "INBOUND")?.count ?? 0}</strong></article>
            </section> : null}

            <section className="call-center-panel call-center-table-panel">
              <div className="call-center-table-wrap"><table>
                <thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
                <tbody>{rows.length ? rows.map((row, index) => <tr key={String(row.id || row.callId || row.date || index)}>
                  {columns.map((_, columnIndex) => <td key={columnIndex}>{cell(row, columnIndex)}</td>)}
                </tr>) : <tr><td colSpan={columns.length}><div className="call-center-empty"><Clock3 size={25} />
                  <p>{loading || refreshing ? "Loading authorized records…" : "No records found."}</p>
                  <small>Nothing has been created locally or filled in with sample data.</small></div></td></tr>}</tbody>
              </table></div>
            </section>
          </> : null}
        </section>
      </div>

      {dialog ? <div className="call-center-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setDialog(""); }}>
        <section className="call-center-modal"><header><div><span>CALL CENTER WORKFLOW</span>
          <h2>{dialog === "call" ? "Start an outbound call" : dialog === "followup" ? "Schedule a follow-up" : dialog === "campaign" ? "Create calling campaign" : dialog === "queue" ? "Create call queue" : dialog === "agent" ? "Register an agent" : dialog === "number" ? "Register telephone number" : dialog === "settings" ? "Telephony configuration" : dialog === "transfer" ? "Transfer call" : "Document call"}</h2>
          <p>Requests are validated and processed by the central service.</p></div>
          <button aria-label="Close" type="button" onClick={() => setDialog("")}><X size={20} /></button></header>
          <form onSubmit={(event) => submit(event, dialog)}>
            {dialog === "call" ? <>
              <label>Recipient telephone number<input type="tel" value={call.recipient} onChange={(e) => setCall({ ...call, recipient: e.target.value })} placeholder="+254…" required /></label>
              <label>Patient ID (optional)<input value={call.patientId} onChange={(e) => setCall({ ...call, patientId: e.target.value })} /></label>
              <label>Recipient type<select value={call.recipientType} onChange={(e) => setCall({ ...call, recipientType: e.target.value })}><option value="PATIENT">Patient</option><option value="STAFF">Staff</option><option value="EXTERNAL">External</option></select></label>
              <label>Connection method<select value={call.callingMode} onChange={(e) => setCall({ ...call, callingMode: e.target.value })}>
                <option value="DIRECT_PSTN">Direct PSTN (provider default)</option>
                <option value="CLICK_TO_CALL">Click-to-call / bridge</option>
                <option value="PBX_EXTENSION">PBX extension</option>
              </select><small>The backend rejects modes the configured provider does not support.</small></label>
              {call.callingMode === "CLICK_TO_CALL" ? <label>Agent callback number<input type="tel" value={call.callbackNumber} onChange={(e) => setCall({ ...call, callbackNumber: e.target.value })} placeholder="+254…" required /></label> : null}
              <label>Call purpose<input value={call.purpose} onChange={(e) => setCall({ ...call, purpose: e.target.value })} required /></label>
            </> : null}
            {dialog === "followup" ? <>
              <label>Patient ID<input value={followUp.patientId} onChange={(e) => setFollowUp({ ...followUp, patientId: e.target.value })} required /></label>
              <label>Category<select value={followUp.category} onChange={(e) => setFollowUp({ ...followUp, category: e.target.value })}>
                <option value="APPOINTMENT_REMINDER">Appointment reminder</option><option value="POST_DISCHARGE">Post-discharge follow-up</option>
                <option value="TREATMENT_ADHERENCE">Treatment adherence</option><option value="PATIENT_SATISFACTION">Patient satisfaction</option>
                <option value="CALLBACK">Callback</option></select></label>
              <label>Schedule<input type="datetime-local" value={followUp.scheduledAt} onChange={(e) => setFollowUp({ ...followUp, scheduledAt: e.target.value })} required /></label>
              <label>Priority<select value={followUp.priority} onChange={(e) => setFollowUp({ ...followUp, priority: e.target.value })}><option value="LOW">Low</option><option value="NORMAL">Normal</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select></label>
              <label className="wide">Purpose<textarea value={followUp.purpose} onChange={(e) => setFollowUp({ ...followUp, purpose: e.target.value })} required /></label>
            </> : null}
            {dialog === "campaign" ? <>
              <label>Campaign name<input value={campaign.name} onChange={(e) => setCampaign({ ...campaign, name: e.target.value })} required /></label>
              <label>Category<select value={campaign.category} onChange={(e) => setCampaign({ ...campaign, category: e.target.value })}><option value="APPOINTMENT_REMINDER">Appointment reminders</option><option value="POST_DISCHARGE">Post-discharge</option><option value="PREVENTIVE_CARE">Preventive care</option></select></label>
              <label>Starts<input type="datetime-local" value={campaign.startsAt} onChange={(e) => setCampaign({ ...campaign, startsAt: e.target.value })} required /></label>
              <label>Ends<input type="datetime-local" value={campaign.endsAt} onChange={(e) => setCampaign({ ...campaign, endsAt: e.target.value })} required /></label>
              <label>Maximum attempts<input type="number" min={1} value={campaign.maxAttempts} onChange={(e) => setCampaign({ ...campaign, maxAttempts: e.target.value })} /></label>
            </> : null}
            {dialog === "queue" ? <>
              <label>Queue name<input value={queueForm.name} onChange={(e) => setQueueForm({ ...queueForm, name: e.target.value })} required /></label>
              <label>Department<input value={queueForm.department} onChange={(e) => setQueueForm({ ...queueForm, department: e.target.value })} /></label>
              <label>Routing strategy<select value={queueForm.strategy} onChange={(e) => setQueueForm({ ...queueForm, strategy: e.target.value })}><option value="LONGEST_IDLE">Longest idle</option><option value="ROUND_ROBIN">Round robin</option><option value="PRIORITY">Priority</option><option value="LEAST_CALLS">Least calls</option></select></label>
            </> : null}
            {dialog === "agent" ? <>
              <label>Staff ID (existing record)<input value={agentForm.staffId} onChange={(e) => setAgentForm({ ...agentForm, staffId: e.target.value })} required /></label>
              <label>Extension<input value={agentForm.extension} onChange={(e) => setAgentForm({ ...agentForm, extension: e.target.value })} /></label>
              <label>Department<input value={agentForm.department} onChange={(e) => setAgentForm({ ...agentForm, department: e.target.value })} /></label>
            </> : null}
            {dialog === "number" ? <>
              <label>Telephone number<input type="tel" value={numberForm.number} onChange={(e) => setNumberForm({ ...numberForm, number: e.target.value })} placeholder="+254…" required /></label>
              <label>Label<input value={numberForm.label} onChange={(e) => setNumberForm({ ...numberForm, label: e.target.value })} /></label>
              <label>Direction<select value={numberForm.direction} onChange={(e) => setNumberForm({ ...numberForm, direction: e.target.value })}><option value="BOTH">Inbound &amp; outbound</option><option value="INBOUND">Inbound</option><option value="OUTBOUND">Outbound</option></select></label>
            </> : null}
            {dialog === "settings" ? <>
              <label>Provider<select value={String(settingsForm.provider || "NONE")} onChange={(e) => setSettingsForm({ ...settingsForm, provider: e.target.value })}><option value="NONE">None</option><option value="AFRICASTALKING">Africa&apos;s Talking Voice</option><option value="TWILIO">Twilio Voice</option><option value="SIP_PBX">SIP / PBX</option></select></label>
              <label>Outbound number<input value={String(settingsForm.fromNumber || "")} onChange={(e) => setSettingsForm({ ...settingsForm, fromNumber: e.target.value })} placeholder="+254…" /></label>
              <label>Calling mode<select value={String(settingsForm.callingMode || "DIRECT_PSTN")} onChange={(e) => setSettingsForm({ ...settingsForm, callingMode: e.target.value })}><option value="DIRECT_PSTN">Direct PSTN</option><option value="CLICK_TO_CALL">Click-to-call</option><option value="PBX_EXTENSION">PBX extension</option></select></label>
              <label className="wide small">Provider credentials are supplied securely through environment variables selected by the credential reference — never through this form.</label>
              <label className="cc-check"><input type="checkbox" checked={Boolean(settingsForm.recordingEnabled)} onChange={(e) => setSettingsForm({ ...settingsForm, recordingEnabled: e.target.checked })} /> Enable call recording (where legally permitted)</label>
              <label className="cc-check"><input type="checkbox" checked={Boolean(settingsForm.crossFacilityCalls)} onChange={(e) => setSettingsForm({ ...settingsForm, crossFacilityCalls: e.target.checked })} /> Allow authorized cross-facility staff calls</label>
            </> : null}
            {dialog === "transfer" ? <>
              <label className="wide">Transfer to telephone number<input type="tel" value={transferForm.to} onChange={(e) => setTransferForm({ to: e.target.value })} placeholder="+254…" required /></label>
              <label className="wide small">Transfer is available only when the configured provider advertises transfer capability.</label>
            </> : null}
            {dialog === "note" ? <>
              <label>Call note<textarea value={noteForm.note} onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })} required /></label>
              <label>Outcome<input value={noteForm.outcome} onChange={(e) => setNoteForm({ ...noteForm, outcome: e.target.value })} /></label>
              <label className="cc-check"><input type="checkbox" checked={noteForm.clinicalEscalation} onChange={(e) => setNoteForm({ ...noteForm, clinicalEscalation: e.target.checked })} /> Escalate clinical concern to qualified staff</label>
            </> : null}
            <footer><button type="button" className="cc-btn ghost" onClick={() => setDialog("")}>Cancel</button>
              <button type="submit" className="cc-btn primary" disabled={Boolean(saving)}>{saving ? "Saving…" : "Save"}</button></footer>
          </form>
        </section>
      </div> : null}
    </main>
  );
}
