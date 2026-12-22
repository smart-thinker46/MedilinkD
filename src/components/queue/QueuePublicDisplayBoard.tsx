import React, { useEffect, useState } from "react";
import {
  Clock,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

export type DisplayQueueRow = {
  id: string;
  token: string;
  status: string;
  estimatedWait: number;
  serviceType: string;
  priority: string;
  priorityColor?: string;
  room?: string;
};

type QueuePublicDisplayBoardProps = {
  open: boolean;
  onClose: () => void;
  selectedDept: string;
  onDeptChange: (dept: string) => void;
  voiceLang: "en" | "sw";
  onVoiceLangChange: (lang: "en" | "sw") => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  queueBoard: any;
  queueAnalytics: any;
  queueRows: DisplayQueueRow[];
  lastSyncedAt: Date | null;
  syncError?: string;
  onRefresh: () => void;
};

const DEPT_LABELS: Record<string, string> = {
  OPD: "Outpatient (OPD) Clinic",
  LABORATORY: "Laboratory Services",
  PHARMACY: "Pharmacy Dispensing",
  BILLING: "Billing & Cashier",
  RADIOLOGY: "Radiology & Imaging",
  TRIAGE: "Triage Assessment",
};

function priorityTone(priorityRaw: unknown): "emergency" | "urgent" | "normal" {
  const upper = String(priorityRaw || "").toUpperCase();
  if (upper.includes("EMERGENCY") || upper.includes("STAT")) return "emergency";
  if (upper.includes("URGENT")) return "urgent";
  return "normal";
}

function detectAppTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  const root = document.documentElement;
  if (!root) return "light";
  if (root.classList?.contains("dark") || root.dataset?.theme === "dark") return "dark";
  return "light";
}

export function QueuePublicDisplayBoard({
  open,
  onClose,
  selectedDept,
  onDeptChange,
  voiceLang,
  onVoiceLangChange,
  voiceEnabled,
  onToggleVoice,
  queueBoard,
  queueAnalytics,
  queueRows,
  lastSyncedAt,
  syncError,
  onRefresh,
}: QueuePublicDisplayBoardProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [displayTheme, setDisplayTheme] = useState<"light" | "dark">(detectAppTheme);

  useEffect(() => {
    if (!open) return;
    setDisplayTheme(detectAppTheme());
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    setNow(new Date());
    const clockTimer = window.setInterval(() => setNow(new Date()), 1000);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      window.clearInterval(clockTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [open, onClose]);

  if (!open) return null;

  const toggleFullscreen = async () => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen permission rejections in embedded contexts
    }
  };

  const servingRow = queueRows.find((r) => {
    const s = String(r.status || "").toUpperCase();
    return s === "SERVING" || s === "CALLED" || s === "RECALLED" || s === "IN PROGRESS";
  });

  const activeToken =
    queueBoard?.lastCalled?.tokenNumber || servingRow?.token || queueRows[0]?.token || "";
  const activeCounter =
    queueBoard?.lastCalled?.counterId ||
    queueBoard?.lastCalled?.room ||
    (servingRow?.room && servingRow.room !== "Assigning" ? servingRow.room : "") ||
    (queueRows[0]?.room && queueRows[0].room !== "Assigning" ? queueRows[0].room : "");
  const activePriority =
    queueBoard?.lastCalled?.priority || servingRow?.priority || queueRows[0]?.priority || "";

  const waitingRows = queueRows.filter((r) => {
    const s = String(r.status || "").toUpperCase();
    return (s === "WAITING" || s === "QUEUED") && r.token !== activeToken;
  });

  const nextList = (
    Array.isArray(queueBoard?.nextTokens) && queueBoard.nextTokens.length > 0
      ? queueBoard.nextTokens
      : waitingRows
  ).slice(0, 5);

  const recentCalls = (
    Array.isArray(queueBoard?.recentCalls) && queueBoard.recentCalls.length > 0
      ? queueBoard.recentCalls
      : queueRows.filter((r) => {
          const s = String(r.status || "").toUpperCase();
          return (s === "CALLED" || s === "RECALLED" || s === "SERVING") && r.token !== activeToken;
        })
  ).slice(0, 4);

  const waitingCount =
    queueAnalytics?.totals?.waiting ??
    queueRows.filter((r) => String(r.status || "").toUpperCase() === "WAITING").length;
  const avgWaitMinutes =
    queueAnalytics?.totals?.averageWaitingMinutes ??
    (queueRows.length > 0
      ? Math.round(queueRows.reduce((sum, r) => sum + (Number(r.estimatedWait) || 0), 0) / queueRows.length)
      : 15);

  return (
    <div
      className="qpd-overlay"
      data-qpd-theme={displayTheme}
      role="dialog"
      aria-modal="true"
      aria-label="Medilink Waiting Area Display"
    >
      {/* Top Broadcast Header */}
      <header className="qpd-header">
        <div className="qpd-brand">
          <div className="qpd-brand-badge">
            <Monitor size={17} aria-hidden="true" />
          </div>
          <div className="qpd-brand-text">
            <div className="qpd-title-row">
              <h1>MEDILINK WAITING AREA DISPLAY</h1>
              <span className={`qpd-live-pill ${syncError ? "is-reconnecting" : "is-live"}`}>
                <span className="qpd-live-dot" aria-hidden="true" />
                {syncError ? "RECONNECTING" : "LIVE · 4s"}
              </span>
            </div>
            <p className="qpd-subtitle">
              {DEPT_LABELS[selectedDept] || selectedDept} · Real-time Patient Flow
            </p>
          </div>
        </div>

        <div className="qpd-controls">
          <div className="qpd-control-group">
            <div className="qpd-clock" aria-label="Current time">
              <Clock size={14} aria-hidden="true" />
              <span>
                {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            </div>

            <select
              className="qpd-select"
              value={selectedDept}
              onChange={(e) => onDeptChange(e.target.value)}
              aria-label="Display department"
            >
              <option value="OPD">OPD Clinic</option>
              <option value="LABORATORY">Laboratory</option>
              <option value="PHARMACY">Pharmacy</option>
              <option value="BILLING">Billing / Cashier</option>
              <option value="RADIOLOGY">Radiology</option>
              <option value="TRIAGE">Triage</option>
            </select>
          </div>

          <div className="qpd-control-group is-segmented">
            <button
              type="button"
              className={`qpd-btn ${voiceEnabled ? "is-active" : ""}`}
              onClick={onToggleVoice}
              title="Toggle automatic voice call announcements"
            >
              {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{voiceEnabled ? "Voice On" : "Voice Off"}</span>
            </button>

            <select
              className="qpd-select is-compact"
              value={voiceLang}
              onChange={(e) => onVoiceLangChange(e.target.value as "en" | "sw")}
              aria-label="Announcement language"
            >
              <option value="en">EN</option>
              <option value="sw">SW</option>
            </select>

            <button
              type="button"
              className="qpd-btn"
              onClick={() => setDisplayTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              title={displayTheme === "dark" ? "Switch display to Light Mode" : "Switch display to Dark Mode"}
              aria-label={displayTheme === "dark" ? "Switch display to Light Mode" : "Switch display to Dark Mode"}
            >
              {displayTheme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              <span>{displayTheme === "dark" ? "Light" : "Dark"}</span>
            </button>

            <button
              type="button"
              className="qpd-btn is-icon"
              onClick={onRefresh}
              title="Refresh queue board now"
              aria-label="Refresh queue board now"
            >
              <RefreshCw size={14} />
            </button>

            <button
              type="button"
              className="qpd-btn is-icon"
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>

          <button type="button" className="qpd-btn is-close" onClick={onClose}>
            <X size={14} />
            <span>Close</span>
          </button>
        </div>
      </header>

      {/* Main Stretched 2-Column Broadcast Grid */}
      <main className="qpd-grid">
        {/* Left Hero Panel: NOW SERVING */}
        <section className="qpd-hero-card" aria-label="Now serving token">
          <div className="qpd-hero-top">
            <span className="qpd-eyebrow">NOW SERVING</span>
            {activeToken && activePriority ? (
              <span className={`qpd-priority-pill tone-${priorityTone(activePriority)}`}>
                {String(activePriority).replace(/_/g, " ")}
              </span>
            ) : null}
          </div>

          <div className="qpd-hero-center">
            <div className="qpd-hero-token" data-testid="qpd-now-serving-token">
              {activeToken || "—"}
            </div>
            <div className="qpd-hero-destination">
              {activeToken
                ? activeCounter
                  ? `Proceed to ${activeCounter}`
                  : "Please Proceed to Assigned Counter"
                : "Awaiting Next Token Call"}
            </div>
          </div>

          <div className="qpd-recent-strip">
            <span className="qpd-recent-label">RECENTLY CALLED</span>
            {recentCalls.length === 0 ? (
              <span className="qpd-recent-empty">No prior calls recorded in this session</span>
            ) : (
              <div className="qpd-recent-pills">
                {recentCalls.map((item: any, idx: number) => (
                  <div key={item?.tokenNumber || item?.token || idx} className="qpd-recent-pill">
                    <strong>{item?.tokenNumber || item?.token}</strong>
                    <span>{item?.counterId || item?.room || "Counter"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: NEXT IN LINE (full-height stretched) */}
        <section className="qpd-next-card" aria-label="Next in line">
          <div className="qpd-next-head">
            <div>
              <h2>NEXT IN LINE</h2>
              <p>Upcoming tokens in priority order</p>
            </div>
            <span className="qpd-count-badge">
              <Users size={14} aria-hidden="true" />
              <span>{waitingCount} Waiting</span>
            </span>
          </div>

          <div className="qpd-next-list">
            {nextList.length === 0 ? (
              <div className="qpd-next-empty">
                <Users size={34} aria-hidden="true" />
                <strong>No patients currently waiting</strong>
                <span>New tokens issued at reception will appear here automatically in real time.</span>
              </div>
            ) : (
              nextList.map((item: any, idx: number) => {
                const tokenCode = item?.tokenNumber || item?.token || "—";
                const prio = String(item?.priority || "NORMAL").replace(/_/g, " ");
                const estWait = Number(item?.estimatedWaitMinutes ?? item?.estimatedWait ?? 0);
                return (
                  <div key={`${tokenCode}-${idx}`} className="qpd-next-row">
                    <div className="qpd-next-row-left">
                      <span className="qpd-pos-badge">#{idx + 1}</span>
                      <div>
                        <strong className="qpd-next-token">{tokenCode}</strong>
                        <span className="qpd-next-meta">
                          {estWait > 0 ? `Est. wait ~${estWait} min` : "Preparing next call"}
                        </span>
                      </div>
                    </div>
                    <span className={`qpd-priority-pill tone-${priorityTone(prio)}`}>{prio}</span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* Bottom Status & Privacy Bar */}
      <footer className="qpd-footer">
        <div className="qpd-privacy">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>Privacy Notice: Patient names and clinical details are masked on public monitors.</span>
        </div>
        <div className="qpd-metrics">
          <span>
            Waiting: <strong>{waitingCount}</strong>
          </span>
          <span>
            Est. Avg Wait: <strong>{avgWaitMinutes} min</strong>
          </span>
          <span>
            Updated:{" "}
            <strong>
              {lastSyncedAt
                ? lastSyncedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
                : "Syncing..."}
            </strong>
          </span>
        </div>
      </footer>
    </div>
  );
}
