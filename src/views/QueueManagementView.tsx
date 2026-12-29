import React, { useState, useEffect, useCallback, useRef } from "react";
import { fetchQueueBoard, fetchQueueAnalytics, callNextQueueToken, overrideQueuePriority, createQueueToken, queueCounterSession, apiFetch } from "../lib/apiClient";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { UsersRound, Bell, Calendar, Search, Monitor, Settings } from "lucide-react";
import { hmisPrompt } from "../components/workspace/ConfirmDialogProvider";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { StatusBadge } from "../components/workspace/WorkspaceUi";
import { QueuePublicDisplayBoard } from "../components/queue/QueuePublicDisplayBoard";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";

function Icon({ type, size = 16 }: { type?: string; size?: number }) {
  if (type === "users") return <UsersRound size={size} />;
  if (type === "bell") return <Bell size={size} />;
  if (type === "calendar") return <Calendar size={size} />;
  if (type === "search") return <Search size={size} />;
  if (type === "display") return <Monitor size={size} />;
  if (type === "gears") return <Settings size={size} />;
  return <UsersRound size={size} />;
}

export default function QueueManagementView() {
  type QueueField = {
    key: string;
    label: string;
    note: string;
    type: string;
    required?: boolean;
    placeholder?: string;
    options?: string[];
  };
  type QueueForm = {
    key: "token" | "counter";
    title: string;
    description: string;
    accent: string;
    icon: string;
    submitLabel: string;
    fields: QueueField[];
  };
  type QueueRow = {
    id: string;
    token: string;
    patient: string;
    status: string;
    estimatedWait: number;
    serviceType: string;
    priority: string;
    priorityColor?: string;
    room?: string;
  };

  const [search, setSearch] = useState("");
  const [staffOptions, setStaffOptions] = useState<string[]>([]);
  const [waitingListOpen, setWaitingListOpen] = useState(false);
  const [waitingSearch, setWaitingSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("OPD");
  const [voiceLang, setVoiceLang] = useState<"en" | "sw">("en");
  const [showDisplayBoard, setShowDisplayBoard] = useState(false);
  const [displayVoiceEnabled, setDisplayVoiceEnabled] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [displaySyncError, setDisplaySyncError] = useState("");
  const lastAnnouncedTokenRef = useRef<string>("");
  const [activeFormKey, setActiveFormKey] = useState<QueueForm["key"] | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [queueBoard, setQueueBoard] = useState<any>({});
  const [queueAnalytics, setQueueAnalytics] = useState<any>({});
  const [queueRows, setQueueRows] = useState<QueueRow[]>([]);
  const forms: QueueForm[] = [
    {
      key: "token",
      title: "Token Issuance",
      description: "Capture token issuance details.",
      accent: "#16a34a",
      icon: "calendar",
      submitLabel: "Issue Token",
      fields: [
        { key: "patient", label: "Patient ID", type: "text", required: true, note: "Tokens are issued after registration or check-in.", placeholder: "Patient UUID" },
        { key: "service_type", label: "Service type", type: "select", required: true, note: "OPD | Lab | Pharmacy | Billing | Radiology | Triage.", options: ["OPD", "Lab", "Pharmacy", "Billing", "Radiology", "Triage"] },
        { key: "priority_level", label: "Priority level", type: "select", required: true, note: "Normal | Urgent | Emergency - affects queue position.", options: ["Normal", "Urgent", "Emergency"] },
        { key: "linked_appointment", label: "Linked appointment", type: "select", note: "Appointment number if pre-booked.", options: ["None", "APT-1021", "APT-1044", "APT-1063"] },
        { key: "counter_assignment", label: "Counter assignment", type: "select", note: "Specific counter if directed.", options: ["Auto assign", "OPD Room 3", "Lab Counter 1", "Pharmacy Window 2", "Billing Counter 1"] },
      ],
    },
    {
      key: "counter",
      title: "Counter Configuration",
      description: "Capture counter configuration details.",
      accent: "#2563eb",
      icon: "gears",
      submitLabel: "Save Counter Configuration",
      fields: [
        { key: "counter_name", label: "Counter name", type: "text", required: true, note: "e.g. OPD Room 3, Lab Counter 1.", placeholder: "e.g. OPD Room 3, Lab Counter 1" },
        { key: "service_type", label: "Service type", type: "select", required: true, note: "Service this counter handles.", options: ["OPD", "Lab", "Pharmacy", "Billing", "Radiology", "Triage"] },
        { key: "assigned_staff", label: "Assigned staff", type: "select", required: true, note: "User currently operating this counter.", options: staffOptions.length > 0 ? staffOptions : ["Unassigned"] },
        { key: "is_open", label: "Is open", type: "select", required: true, note: "Open or closed status for the day.", options: ["Open", "Closed"] },
      ],
    },
  ];

  const activeForm = forms.find((form) => form.key === activeFormKey) || null;
  const loadQueue = useCallback(async () => {
    try {
      const [board, analytics] = await Promise.all([
        fetchQueueBoard({ departmentId: selectedDept }),
        fetchQueueAnalytics({ departmentId: selectedDept }).catch(() => ({})),
      ]);
      const tokens = Array.isArray((board as any)?.tokens) ? (board as any).tokens : [];
      setQueueBoard(board || {});
      setQueueAnalytics(analytics || {});
      setLastSyncedAt(new Date());
      setDisplaySyncError("");
      setQueueRows(tokens.map((row: any) => ({
        id: String(row?.tokenId || row?.id || row?.tokenNumber || ""),
        token: String(row?.tokenNumber || ""),
        patient: String(row?.patientName || row?.patientId || "Queued patient"),
        status: String(row?.status || "WAITING").replace(/_/g, " "),
        estimatedWait: Number(row?.estimatedWaitMinutes || 0),
        serviceType: String(row?.departmentId || row?.queueType || selectedDept),
        priority: String(row?.priority || "NORMAL").replace(/_/g, " "),
        priorityColor: String(row?.priorityColor || "green"),
        room: String(row?.counterId || row?.doctorName || "Assigning"),
      })));
    } catch (error: any) {
      const msg = error?.message || "Failed to load queue board.";
      setDisplaySyncError(msg);
      setNotice(msg);
    }
  }, [selectedDept]);
  useLiveRefresh(() => void loadQueue(), { intervalMs: showDisplayBoard ? 4000 : 30000 });

  useEffect(() => {
    void loadQueue();
    const intervalMs = showDisplayBoard ? 4000 : 30000;
    const timer = window.setInterval(() => void loadQueue(), intervalMs);
    const onQueueSignal = () => void loadQueue();
    window.addEventListener("hmis:patient-queued", onQueueSignal);
    window.addEventListener("hmis:sync-status-changed", onQueueSignal);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("hmis:patient-queued", onQueueSignal);
      window.removeEventListener("hmis:sync-status-changed", onQueueSignal);
    };
  }, [loadQueue, showDisplayBoard]);

  useEffect(() => {
    if (!showDisplayBoard || !displayVoiceEnabled) return;
    const calledToken = String(queueBoard?.lastCalled?.tokenNumber || "").trim();
    if (!calledToken) return;
    const callSignature = `${calledToken}:${String(queueBoard?.lastCalled?.calledAt || queueBoard?.lastCalled?.counterId || "")}`;
    if (lastAnnouncedTokenRef.current && lastAnnouncedTokenRef.current !== callSignature) {
      voiceCall(calledToken, String(queueBoard?.lastCalled?.counterId || "Assigned Counter"), false);
    }
    lastAnnouncedTokenRef.current = callSignature;
  }, [showDisplayBoard, displayVoiceEnabled, queueBoard]);

  useEffect(() => {
    const handleOpenWaiting = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string; departmentId?: string }>).detail || {};
      if (detail.moduleKey && detail.moduleKey !== "queue-management" && detail.departmentId !== "QUEUE_MANAGEMENT") return;
      setWaitingListOpen(true);
      void loadQueue();
    };
    window.addEventListener("hmis:open-module-waiting-list", handleOpenWaiting);
    return () => window.removeEventListener("hmis:open-module-waiting-list", handleOpenWaiting);
  }, [loadQueue]);

  useWorkspaceSectionSync({
    moduleId: 28,
    onOverview: () => {
      setActiveFormKey(null);
      setShowDisplayBoard(false);
      setWaitingListOpen(false);
    },
  });

  useEffect(() => {
    const handleSidebarAction = (event: Event) => {
      const action = String((event as CustomEvent<{ action?: string }>).detail?.action || "");
      if (action === "monitor-patients") {
        setShowDisplayBoard(false);
        setWaitingListOpen(false);
        document.querySelector(".queue-web-view .pv-table-wrap")?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (action === "voice-call-token") {
        const waitingRow = queueRows.find((row) => row.status.toUpperCase() === "WAITING");
        if (waitingRow) {
          voiceCall(waitingRow.token, waitingRow.room || "Counter 1");
        } else {
          setNotice("No waiting token is available to call.");
        }
        return;
      }
      if (action === "call-next-patient") {
        void callNext();
        return;
      }
      if (action === "token-issuance") {
        setFormValues({});
        setActiveFormKey("token");
        return;
      }
      if (action === "counter-config") {
        setFormValues({});
        setActiveFormKey("counter");
        return;
      }
      if (action === "display-board") {
        setWaitingListOpen(false);
        setShowDisplayBoard(true);
      }
    };
    window.addEventListener("hmis:queue-sidebar-action", handleSidebarAction);
    return () => window.removeEventListener("hmis:queue-sidebar-action", handleSidebarAction);
  }, [queueRows, voiceLang, loadQueue]);

  useEffect(() => {
    api.get("/staff", { params: { limit: 100 } })
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.items) ? res.data.items : Array.isArray(res.data?.data) ? res.data.data : [];
        const names = rows
          .map((s: any) => String(s?.name || `${s?.firstName || ""} ${s?.lastName || ""}`.trim() || s?.email || "").trim())
          .filter(Boolean);
        if (names.length > 0) setStaffOptions(Array.from(new Set(names)));
      })
      .catch(() => {
        // Keep Unassigned fallback when staff directory is unavailable/restricted
      });
  }, []);

  const voiceCall = (tokenNumber: string, room = "Counter 1", isRecall = false) => {
    try {
      if ("speechSynthesis" in window) {
        const text =
          voiceLang === "sw"
            ? isRecall
              ? `Wito wa pili: Nambari ya foleni ${tokenNumber}, tafadhali fika mara moja ${room}`
              : `Nambari ya foleni ${tokenNumber}, tafadhali elekea ${room}`
            : isRecall
              ? `Second call: Token number ${tokenNumber}, please proceed immediately to ${room}`
              : `Token number ${tokenNumber}, please proceed to ${room}`;
        const utter = new SpeechSynthesisUtterance(text);
        if (voiceLang === "sw") utter.lang = "sw-KE";
        window.speechSynthesis.speak(utter);
      }
      setNotice(`${isRecall ? "Recalling" : "Calling"} token ${tokenNumber} to ${room}`);
    } catch {
      setNotice(`Token ${tokenNumber} called.`);
    }
  };

  const updateTokenStatus = async (tokenId: string, tokenNumber: string, status: string, reason: string) => {
    try {
      await apiFetch("/queue/token/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenId, tokenNumber, status, reason }),
      });
      setNotice(`Token ${tokenNumber} marked as ${status.replace(/_/g, " ")}.`);
      await loadQueue();
    } catch (error: any) {
      setNotice(error?.message || "Status update failed.");
    }
  };

  const callRowToken = (row: QueueRow) => {
    voiceCall(row.token, row.room || "Counter 1", false);
    void updateTokenStatus(row.id, row.token, "CALLED", "Token called from Queue Management");
  };

  const recallToken = (row: QueueRow) => {
    voiceCall(row.token, row.room || "Counter", true);
    void updateTokenStatus(row.id, row.token, "RECALLED", "Patient recall initiated");
  };

  const skipToken = (row: QueueRow) => {
    void updateTokenStatus(row.id, row.token, "SKIPPED", "Patient skipped temporarily");
  };

  const noShowToken = (row: QueueRow) => {
    void updateTokenStatus(row.id, row.token, "NO_SHOW", "Patient failed to respond to calls");
  };

  const lwbsToken = (row: QueueRow) => {
    void updateTokenStatus(row.id, row.token, "LEFT_WITHOUT_BEING_SEEN", "Patient left queue without being seen");
  };
  const filteredRows = queueRows.filter((row) => {
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return `${row.token} ${row.patient} ${row.status} ${row.serviceType} ${row.priority}`.toLowerCase().includes(needle);
  });
  const stats = [
    { label: "Tokens", value: queueAnalytics?.totals?.tokens ?? queueRows.length, color: "#1e3a8a" },
    { label: "Waiting", value: queueAnalytics?.totals?.waiting ?? queueRows.filter((row) => row.status === "WAITING").length, color: "#f59e0b" },
    { label: "Completed", value: queueAnalytics?.totals?.completed ?? queueRows.filter((row) => row.status === "COMPLETED").length, color: "#16a34a" },
    {
      label: "Avg Wait",
      value: `${queueAnalytics?.totals?.averageWaitingMinutes ?? Math.round(queueRows.reduce((sum, row) => sum + row.estimatedWait, 0) / Math.max(queueRows.length, 1))} min`,
      color: "#0d9488",
    },
  ];
  const updateFormValue = (key: string, value: string) => setFormValues((current) => ({ ...current, [key]: value }));
  const renderField = (field: QueueField) => {
    const value = formValues[field.key] || "";
    if (field.type === "select") {
      return (
        <select className="module-form-input queue-form-control" value={value} onChange={(event) => updateFormValue(field.key, event.target.value)} required={field.required}>
          <option value="">Select {field.label.toLowerCase()}</option>
          {(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      );
    }
    return <input className="module-form-input queue-form-control" type={field.type} value={value} onChange={(event) => updateFormValue(field.key, event.target.value)} placeholder={field.placeholder} required={field.required} />;
  };
  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeForm) return;
    try {
      if (activeForm.key === "token") {
        const service = String(formValues.service_type || "OPD").toUpperCase();
        const prefix = service.includes("TRIAGE") ? "T" : service.includes("LAB") ? "L" : service.includes("OPD") ? "DR" : service.slice(0, 3);
        await createQueueToken({
          patientId: String(formValues.patient || "").trim(),
          departmentId: service === "LAB" ? "LABORATORY" : service,
          queueType: service,
          tokenPrefix: prefix,
          priority: String(formValues.priority_level || "Normal").toUpperCase(),
          servicePoint: String(formValues.counter_assignment || ""),
          notes: "Issued from Queue Management module",
        });
      } else {
        await queueCounterSession({
          counterId: String(formValues.counter_name || "").trim(),
          counterName: String(formValues.counter_name || "").trim(),
          departmentId: String(formValues.service_type || "OPD").toUpperCase(),
          staffId: String(formValues.assigned_staff || "").trim(),
          active: String(formValues.is_open || "Open") === "Open",
        });
      }
      setNotice(`${activeForm.title} saved successfully.`);
      setActiveFormKey(null);
      setFormValues({});
      await loadQueue();
    } catch (error: any) {
      setNotice(error?.message || `${activeForm.title} failed.`);
    }
  };
  const callNext = async () => {
    try {
      const result = await callNextQueueToken({ departmentId: selectedDept });
      setNotice((result as any)?.voiceAnnouncement?.text || `Calling ${(result as any)?.tokenNumber || "next token"}.`);
      await loadQueue();
    } catch (error: any) {
      setNotice(error?.message || "Failed to call next patient.");
    }
  };
  const markEmergency = async (row: QueueRow) => {
    try {
      await overrideQueuePriority({ tokenId: row.id, priorityLevel: "EMERGENCY", reason: "Emergency override from Queue Management" });
      setNotice(`${row.token} moved to emergency priority.`);
      await loadQueue();
    } catch (error: any) {
      setNotice(error?.message || "Priority update failed.");
    }
  };
  const transferToken = async (row: QueueRow) => {
    const target = await hmisPrompt("Transfer to department", "LABORATORY", { title: "Transfer Queue Token" });
    if (!target) return;
    try {
      await apiFetch("/queue/token/transfer", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenId: row.id, toDepartmentId: target.toUpperCase(), reason: "Transferred from Queue Management" }),
      });
      setNotice(`${row.token} transferred to ${target.toUpperCase()}.`);
      await loadQueue();
    } catch (error: any) {
      setNotice(error?.message || "Transfer failed.");
    }
  };

  return (
    <div className="patients-view queue-web-view">
      <div className="pv-header queue-module-header">
        <div className="queue-module-title">
          <div className="pv-title"><Icon type="users" /> Queue Management</div>
          <p className="pv-subtitle">Live queue operations, wait time intelligence, and token routing across all service points.</p>
        </div>
        <div className="module-actions queue-module-actions">
          <div className="queue-header-filters">
            <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} aria-label="Queue department">
              <option value="OPD">OPD Clinic</option>
              <option value="LABORATORY">Laboratory</option>
              <option value="PHARMACY">Pharmacy</option>
              <option value="BILLING">Billing / Cashier</option>
              <option value="RADIOLOGY">Radiology</option>
              <option value="TRIAGE">Triage</option>
            </select>
            <select value={voiceLang} onChange={(e) => setVoiceLang(e.target.value as "en" | "sw")} title="TTS Voice Announcement Language" aria-label="Voice announcement language">
              <option value="en">Voice: English</option>
              <option value="sw">Voice: Kiswahili</option>
            </select>
          </div>
          <div className="queue-header-actions">
          <button type="button" className="queue-header-btn" onClick={() => setShowDisplayBoard(true)}>
            <Icon type="display" size={16} /> Public Display Board
          </button>
          {forms.filter((form) => form.key === "counter").map((form) => (
            <button key={form.key} type="button" className="queue-header-btn" onClick={() => setActiveFormKey(form.key)}>
              <Icon type={form.icon} size={16} /> {form.title}
            </button>
          ))}
          </div>
        </div>
      </div>
      {notice ? <div className="workflow-notice is-success">{notice}</div> : null}
      <div className="pv-stats queue-stat-grid">
        <div className="pv-stat-card" style={{ borderLeftColor: "#0d9488" }}>
          <p className="pv-stat-label">Last Called</p>
          <p className="pv-stat-value">{queueBoard?.lastCalled?.tokenNumber || "-"}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#2563eb" }}>
          <p className="pv-stat-label">Next Three</p>
          <p className="pv-stat-value">{(queueBoard?.nextTokens || []).map((row: any) => row.tokenNumber).join(", ") || "-"}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#dc2626" }}>
          <p className="pv-stat-label">Bottleneck</p>
          <p className="pv-stat-value">{queueAnalytics?.bottleneck?.departmentId || "-"}</p>
        </div>
      </div>
      <div className="pv-stats queue-stat-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="pv-stat-card" style={{ borderLeftColor: stat.color }}>
            <p className="pv-stat-label">{stat.label}</p>
            <p className="pv-stat-value">{stat.value}</p>
          </div>
        ))}
      </div>
      <div className="pv-search-bar">
        <div className="pv-search-wrap">
          <Icon type="search" size={16} />
          <input className="pv-search queue-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search queue tokens, patients, counters..." />
        </div>
      </div>
      <div className="pv-table-meta"><strong className="pv-table-title">Live Queue Board</strong><span className="pv-badge">Sorted by priority and waiting position.</span></div>
      <div className="pv-table-wrap">
        <table className="pv-table">
          <thead><tr><th>Token</th><th>Patient</th><th>Status</th><th>Priority</th><th>Room</th><th>Est. Wait</th><th>Actions</th></tr></thead>
          <tbody>
            {filteredRows.length === 0 ? <tr><td className="pv-empty" colSpan={7}>No queue records found.</td></tr> : filteredRows.map((row) => (
              <tr key={row.token}>
                <td className="pv-name">{row.token}</td>
                <td>{row.patient}</td>
                <td><span className={`pv-badge ${row.status === "Completed" ? "badge-male" : "badge-female"}`}>{row.status}</span></td>
                <td><span className="pv-badge" style={{ backgroundColor: row.priorityColor || "#16a34a", color: "#fff" }}>{row.priority}</span></td>
                <td>{row.room || "-"}</td>
                <td>{row.estimatedWait} min</td>
                <td>
                  <div className="appointment-inline-actions queue-row-actions">
                    <button type="button" className="queue-row-btn is-primary" onClick={() => callRowToken(row)}>Call</button>
                    <button type="button" className="queue-row-btn" onClick={() => recallToken(row)} title="Repeat announcement">Recall</button>
                    <button type="button" className="queue-row-btn is-warning" onClick={() => skipToken(row)} title="Skip to next patient">Skip</button>
                    <button type="button" className="queue-row-btn is-danger" onClick={() => noShowToken(row)} title="Mark as No Show">No-Show</button>
                    <button type="button" className="queue-row-btn is-warning" onClick={() => lwbsToken(row)} title="Left Without Being Seen">LWBS</button>
                    <button type="button" className="queue-row-btn is-danger" onClick={() => markEmergency(row)}>Emergency</button>
                    <button type="button" className="queue-row-btn is-info" onClick={() => transferToken(row)}>Transfer</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <QueuePublicDisplayBoard
        open={showDisplayBoard}
        onClose={() => setShowDisplayBoard(false)}
        selectedDept={selectedDept}
        onDeptChange={setSelectedDept}
        voiceLang={voiceLang}
        onVoiceLangChange={setVoiceLang}
        voiceEnabled={displayVoiceEnabled}
        onToggleVoice={() => setDisplayVoiceEnabled((prev) => !prev)}
        queueBoard={queueBoard}
        queueAnalytics={queueAnalytics}
        queueRows={queueRows}
        lastSyncedAt={lastSyncedAt}
        syncError={displaySyncError}
        onRefresh={() => void loadQueue()}
      />
      <StagedFormModal
        open={Boolean(activeForm)}
        onClose={() => setActiveFormKey(null)}
        moduleTitle="Queue Management"
        moduleSubtitle="Tokens, counters & live dispatch"
        stages={[
          { key: "token", title: "Issue Token", subtitle: "Create queue ticket" },
          { key: "counter", title: "Counter Session", subtitle: "Open or close desk" },
        ]}
        activeStage={activeForm?.key || "token"}
        onStageChange={(next) => {
          if (next === "token" || next === "counter") setActiveFormKey(next);
        }}
        heading={activeForm?.title || "Queue Form"}
        description={activeForm?.description}
        onSubmit={submitForm}
        submitLabel={activeForm?.submitLabel || "Submit"}
        hidePrevNext
      >
        {activeForm ? (
          <div className="module-form-grid queue-form-grid">
            {activeForm.fields.map((field) => (
              <label key={field.key} className="module-form-field queue-form-field">
                <span className="form-label">{field.label}{field.required ? <span className="module-form-required">*</span> : null}</span>
                <small>{field.note}</small>
                {renderField(field)}
              </label>
            ))}
          </div>
        ) : null}
      </StagedFormModal>

      <StagedFormModal
        open={waitingListOpen}
        onClose={() => setWaitingListOpen(false)}
        moduleTitle="Queue Management"
        moduleSubtitle="Department waiting list & live tokens"
        stages={[{ key: "waiting", title: "Waiting List", subtitle: `${queueRows.length} active` }]}
        activeStage="waiting"
        heading="Department Waiting List"
        description={`Active waiting tokens for ${selectedDept || "OPD"} (${queueRows.length} total)`}
        banner={{
          label: "LIVE QUEUE",
          title: `${queueRows.length} Tokens`,
          line: selectedDept || "OPD",
          chip: queueRows.length > 0 ? "ACTIVE" : "EMPTY",
          chipTone: queueRows.length > 0 ? "ok" : "mid",
        }}
        cancelLabel="Close"
        hidePrevNext
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input
            type="search"
            className="ml-form-input"
            value={waitingSearch}
            onChange={(e) => setWaitingSearch(e.target.value)}
            placeholder="Search patient name, token number, or room..."
          />
          {queueRows.filter((r) => !waitingSearch.trim() || `${r.patient} ${r.token} ${r.room || ""}`.toLowerCase().includes(waitingSearch.trim().toLowerCase())).length === 0 ? (
            <div className="patient-workspace-empty" style={{ padding: "20px", textAlign: "center" }}>
              No patients currently waiting in this queue.
            </div>
          ) : (
            <table className="pv-table" style={{ width: "100%", margin: 0 }}>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Room / Counter</th>
                </tr>
              </thead>
              <tbody>
                {queueRows
                  .filter((r) => !waitingSearch.trim() || `${r.patient} ${r.token} ${r.room || ""}`.toLowerCase().includes(waitingSearch.trim().toLowerCase()))
                  .map((r) => (
                    <tr key={r.id || r.token}>
                      <td className="pv-code">{r.token || "—"}</td>
                      <td><strong>{r.patient}</strong></td>
                      <td><StatusBadge label={r.priority} tone={r.priority.includes("EMERGENCY") || r.priority.includes("URGENT") ? "danger" : "neutral"} /></td>
                      <td><StatusBadge label={r.status} tone="info" /></td>
                      <td>{r.room || "Assigning"}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </StagedFormModal>
    </div>
  );
}
