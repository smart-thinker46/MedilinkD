"use client";

import { FormEvent, useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Activity, BarChart3, BellRing, CalendarClock, CheckCircle2, ChevronRight,
  Clock3, Headphones, History, Megaphone, PhoneCall, PhoneIncoming,
  PhoneOutgoing, Radio, RefreshCw, Search, Settings2, ShieldCheck,
  Users,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import CallCenterFormModal, { type CallCenterDialogType } from "../components/call-center/CallCenterFormModal";

type Tab =
  | "overview" | "workspace" | "patients" | "staff" | "incoming" | "outgoing"
  | "follow-ups" | "campaigns" | "queues" | "history" | "agents" | "analytics"
  | "devices" | "groups" | "conferences" | "emergency"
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
  { id: "devices", label: "Devices & Extensions", icon: Radio, permission: "Manage devices" },
  { id: "groups", label: "Ring Groups", icon: BellRing, permission: "Manage groups" },
  { id: "conferences", label: "Voice Conferences", icon: Users, permission: "Manage conferences" },
  { id: "emergency", label: "Emergency Alert", icon: ShieldCheck, permission: "Emergency communication" },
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
  devices: "/call-center/devices",
  groups: "/call-center/ring-groups",
  conferences: "/call-center/conferences",
  emergency: "/call-center/emergency/active",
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
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<Tab>({
    moduleId: 71,
    validTabs: TABS.map((t) => t.id),
    onTab: (next) => { setTab(next); setQuery(""); },
    onAction: (action) => {
      if (["call", "followup", "campaign", "queue", "agent", "settings", "number", "device", "ring_group", "conference", "emergency"].includes(action)) {
        setDialog(action as CallCenterDialogType);
      }
    },
    onOverview: () => { setTab("overview"); setQuery(""); },
  });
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
  const [dialog, setDialog] = useState<CallCenterDialogType>("");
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
  const [deviceForm, setDeviceForm] = useState({ deviceName: "My Workstation", platform: "DESKTOP", extension: "100" });
  const [ringGroupForm, setRingGroupForm] = useState({ name: "", extension: "800", department: "", strategy: "RING_ALL" });
  const [conferenceForm, setConferenceForm] = useState({ name: "Clinical Case Review", roomNumber: "900", pin: "" });
  const [emergencyForm, setEmergencyForm] = useState({ title: "Code Blue / Resuscitation Emergency", message: "Immediate clinical resuscitation team required at Triage.", severity: "CRITICAL" });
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
    } else if (type === "device") {
      void runAction("device", () => api.post("/call-center/devices/register", deviceForm), "Device registered and local SIP credentials issued.");
    } else if (type === "ring_group") {
      void runAction("ring_group", () => api.post("/call-center/ring-groups", ringGroupForm), "Department ring group created.");
    } else if (type === "conference") {
      void runAction("conference", () => api.post("/call-center/conferences", conferenceForm), "Voice conference room started.");
    } else if (type === "emergency") {
      void runAction("emergency", () => api.post("/call-center/emergency/broadcast", emergencyForm), "Emergency priority broadcast dispatched across hospital.");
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
                    : tab === "devices"
                      ? ["Device Name", "Platform", "Extension", "SIP Username", ""]
                      : tab === "groups"
                        ? ["Name", "Department", "Extension", "Strategy", "Members"]
                        : tab === "conferences"
                          ? ["Name", "Room", "Status", "Participants", ""]
                          : tab === "emergency"
                            ? ["Title", "Severity", "Status", "Dispatched", ""]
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
    if (tab === "devices") {
      if (index === 4) return <button type="button" className="cc-link" onClick={() => void runAction(String(row.id), () => api.delete(`/call-center/devices/${row.id}`), "Device revoked.")}>Revoke</button>;
      return [pick(row, ["deviceName", "name"]), title(pick(row, ["platform"])), pick(row, ["extension"]), pick(row, ["sipUsername"])][index];
    }
    if (tab === "groups") return [pick(row, ["name"]), pick(row, ["department"]), pick(row, ["extension"]), title(pick(row, ["strategy"])), (row.memberExtensions?.length ?? 0)][index];
    if (tab === "conferences") {
      if (index === 4) return <button type="button" className="cc-link" onClick={() => void runAction(String(row.id), () => api.post(`/call-center/conferences/${row.id}/join`, {}), "Joined conference.")}>Join</button>;
      return [pick(row, ["name"]), pick(row, ["roomNumber"]), title(pick(row, ["status"])), row.participants?.length ?? 0][index];
    }
    if (tab === "emergency") {
      if (index === 4) return <button type="button" className="cc-link" onClick={() => void runAction(String(row.id), () => api.post(`/call-center/emergency/${row.id}/acknowledge`, {}), "Acknowledged.")}>Acknowledge</button>;
      return [pick(row, ["title"]), pick(row, ["severity"]), title(pick(row, ["status"])), when(row.createdAt)][index];
    }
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

      <div className={`call-center-layout ${inWorkspace ? "is-single-pane" : ""}`}>
        {!inWorkspace ? (
        <aside className="call-center-nav">
          <div className="call-center-nav-head"><Radio size={19} /><div><strong>Telephony console</strong><small>Permission-aware workspace</small></div></div>
          {TABS.map((item) => {
            const Icon = item.icon;
            return <button type="button" key={item.id} className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setQuery(""); }}>
              <Icon size={16} /><span>{item.label}</span><ChevronRight size={14} />
            </button>;
          })}
        </aside>
        ) : null}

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
            <ChartRow>
              <DonutChartCard
                title="Today's Call Outcomes"
                subtitle="Answered, missed, failed & active calls"
                centerLabel="Calls"
                data={[
                  { label: "Answered", value: Number(dashboard.answeredCalls || 0), color: "#16a34a" },
                  { label: "Missed", value: Number(dashboard.missedCalls || 0), color: "#f59e0b" },
                  { label: "Failed", value: Number(dashboard.failedCalls || 0), color: "#dc2626" },
                  { label: "Active", value: Number(dashboard.activeCalls || 0), color: "#2563eb" },
                ]}
                emptyText="No live call outcomes recorded today."
              />
              <BarChartCard
                title="Traffic & Follow-Up Load"
                subtitle="Inbound, outbound, waiting & follow-up backlog"
                data={[
                  { label: "Incoming", value: Number(dashboard.incomingCalls || 0), color: "#2563eb" },
                  { label: "Outgoing", value: Number(dashboard.outgoingCalls || 0), color: "#0d9488" },
                  { label: "Waiting", value: Number(dashboard.callsWaiting || 0), color: "#f59e0b" },
                  { label: "Callbacks", value: Number(dashboard.pendingCallbacks || 0), color: "#7c3aed" },
                  { label: "Follow-ups", value: Number(dashboard.scheduledFollowUps || 0), color: "#16a34a" },
                  { label: "Overdue", value: Number(dashboard.overdueFollowUps || 0), color: "#dc2626" },
                ]}
                emptyText="No traffic volume yet."
              />
            </ChartRow>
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
                {tab === "devices" ? <button className="cc-btn primary" type="button" onClick={() => setDialog("device")}>Register Device</button> : null}
                {tab === "groups" ? <button className="cc-btn primary" type="button" onClick={() => setDialog("ring_group")}>New Ring Group</button> : null}
                {tab === "conferences" ? <button className="cc-btn primary" type="button" onClick={() => setDialog("conference")}>New Conference</button> : null}
                {tab === "emergency" ? <button className="cc-btn danger" type="button" onClick={() => setDialog("emergency")}>Trigger Emergency Alert</button> : null}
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

      <CallCenterFormModal
        dialog={dialog}
        saving={saving}
        onClose={() => setDialog("")}
        onSelectDialog={setDialog}
        onSubmit={submit}
        call={call}
        setCall={setCall}
        followUp={followUp}
        setFollowUp={setFollowUp}
        campaign={campaign}
        setCampaign={setCampaign}
        queueForm={queueForm}
        setQueueForm={setQueueForm}
        agentForm={agentForm}
        setAgentForm={setAgentForm}
        numberForm={numberForm}
        setNumberForm={setNumberForm}
        noteForm={noteForm}
        setNoteForm={setNoteForm}
        transferForm={transferForm}
        setTransferForm={setTransferForm}
        deviceForm={deviceForm}
        setDeviceForm={setDeviceForm}
        ringGroupForm={ringGroupForm}
        setRingGroupForm={setRingGroupForm}
        conferenceForm={conferenceForm}
        setConferenceForm={setConferenceForm}
        emergencyForm={emergencyForm}
        setEmergencyForm={setEmergencyForm}
        settingsForm={settingsForm}
        setSettingsForm={setSettingsForm}
      />
    </main>
  );
}
