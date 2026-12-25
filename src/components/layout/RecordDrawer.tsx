import { useState } from "react";
import {
  ArrowLeft,
  Check,
  ClipboardCopy,
  FileText,
  Info,
  Layers,
  Printer,
  Tag,
  X,
} from "lucide-react";

type RecordDrawerProps = {
  record: any;
  title?: string;
  onClose: () => void;
  inline?: boolean;
};

type Entry = {
  key: string;
  label: string;
  value: string;
  isLong: boolean;
  isMeta: boolean;
};

const HIDDEN_KEYS = new Set([
  "original",
  "actions",
  "metadata",
  "meta",
  "payload",
  "raw",
  "__typename",
  "orgId",
  "facilityId",
  "tenantId",
  "passwordHash",
  "token",
]);

const labelize = (value: string) =>
  value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_.-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();

const formatValue = (key: string, value: unknown): string => {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return value.toLocaleString();
  }
  const text = String(value).trim();
  if (!text || text === "[object Object]") return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text) || /date|at$|time$/i.test(key)) {
    const parsed = new Date(text);
    if (Number.isFinite(parsed.getTime()) && text.includes("-")) {
      return text.includes("T") ? parsed.toLocaleString() : parsed.toLocaleDateString();
    }
  }
  return text;
};

const statusTone = (text: string) => {
  const lower = text.toLowerCase();
  if (/\b(active|completed|done|paid|approved|verified|normal|available|resolved)\b/.test(lower)) return "success";
  if (/\b(pending|waiting|scheduled|in progress|triaged|maintenance|hold)\b/.test(lower)) return "warning";
  if (/\b(critical|urgent|failed|cancelled|rejected|overdue|expired|deceased|error)\b/.test(lower)) return "danger";
  if (/\b(info|routine|review|admitted|dispatched|open)\b/.test(lower)) return "info";
  return "neutral";
};

const collectEntries = (value: any, prefix = ""): Entry[] => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const source = value.original && typeof value.original === "object" ? { ...value.original, ...value } : value;
  const seen = new Set<string>();
  const out: Entry[] = [];

  const visit = (obj: Record<string, any>, pathPrefix: string) => {
    for (const [key, item] of Object.entries(obj)) {
      if (HIDDEN_KEYS.has(key) || item === null || item === undefined || typeof item === "function") continue;
      if (item && typeof item === "object" && "$$typeof" in item) continue;
      if (Array.isArray(item)) continue;
      const path = pathPrefix ? `${pathPrefix}.${key}` : key;
      if (item instanceof Date || typeof item !== "object") {
        const formatted = formatValue(key, item);
        if (!formatted) continue;
        const label = labelize(key);
        const dedupeKey = label.toLowerCase();
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        out.push({
          key: path,
          label,
          value: formatted,
          isLong:
            formatted.length > 72 ||
            /\b(note|notes|description|summary|remarks|comment|address|reason|history|details)\b/i.test(key),
          isMeta: /\b(status|state|priority|severity|date|time|at|amount|cost|price|total|balance|count|rate|score)\b/i.test(key),
        });
      } else {
        visit(item, path);
      }
    }
  };

  visit(source, prefix);
  return out.slice(0, 60);
};

export function RecordDrawer({
  record,
  title = "Record details",
  onClose,
  inline = false,
}: RecordDrawerProps) {
  const [copied, setCopied] = useState(false);
  if (!record) return null;

  const source = record?.original && typeof record.original === "object" ? { ...record.original, ...record } : record;
  const primaryTitle =
    String(
      source?.name ||
        source?.title ||
        source?.vehicle ||
        source?.vehicleNumber ||
        source?.patient ||
        source?.patientName ||
        source?.subject ||
        source?.invoiceNumber ||
        source?.code ||
        title,
    )
      .replace(/\[object Object\]/g, "")
      .trim() || title;

  const recordId = String(source?.id || source?.code || source?.reference || "").trim();
  const statusRaw = String(source?.statusText || (typeof source?.status === "string" ? source.status : "") || "").trim();
  const entries = collectEntries(record).filter(
    (entry) => !["id", "patient id", "status text", "priority text"].includes(entry.label.toLowerCase()),
  );

  const detailEntries = entries.filter((e) => !e.isLong && !e.isMeta);
  const metaEntries = entries.filter((e) => !e.isLong && e.isMeta);
  const longEntries = entries.filter((e) => e.isLong);

  const handleCopy = () => {
    const out: Record<string, string> = {};
    entries.forEach((e) => {
      out[e.label] = e.value;
    });
    navigator.clipboard?.writeText(JSON.stringify(out, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const card = (
    <div
      className={`hmis-rd-surface ${inline ? "is-inline" : "is-modal"}`.trim()}
      onClick={(event) => event.stopPropagation()}
    >
      <header className="hmis-rd-header">
        <div className="hmis-rd-header-left">
          {inline ? (
            <button type="button" className="hmis-rd-back-btn" onClick={onClose}>
              <ArrowLeft size={14} />
              <span>Back to Worklist</span>
            </button>
          ) : null}
          <div className="hmis-rd-breadcrumb">
            <span className="hmis-rd-mod-pill">{title}</span>
          </div>
          <div className="hmis-rd-title-row">
            <h2 className="hmis-rd-title">{primaryTitle}</h2>
            {statusRaw ? (
              <span className={`hmis-rd-badge tone-${statusTone(statusRaw)}`}>{statusRaw}</span>
            ) : null}
          </div>
          {recordId ? (
            <div className="hmis-rd-id-row">
              <Tag size={12} />
              <span>Reference:</span>
              <code>{recordId}</code>
            </div>
          ) : null}
        </div>
        <button type="button" className="hmis-rd-icon-btn" onClick={onClose} aria-label="Close record details">
          <X size={16} />
        </button>
      </header>

      <div className="hmis-rd-body">
        {entries.length === 0 ? (
          <div className="hmis-rd-empty">
            <Info size={20} />
            <div>
              <strong>No displayable details available</strong>
              <p>This record does not expose additional fields.</p>
            </div>
          </div>
        ) : (
          <>
            {detailEntries.length > 0 ? (
              <section className="hmis-rd-section">
                <h3 className="hmis-rd-section-title">
                  <Layers size={14} /> Record Details
                </h3>
                <dl className="hmis-rd-grid">
                  {detailEntries.map((entry) => (
                    <div key={entry.key} className="hmis-rd-item">
                      <dt>{entry.label}</dt>
                      <dd>{entry.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
            {metaEntries.length > 0 ? (
              <section className="hmis-rd-section">
                <h3 className="hmis-rd-section-title">
                  <Info size={14} /> Status, Dates &amp; Metrics
                </h3>
                <dl className="hmis-rd-grid">
                  {metaEntries.map((entry) => (
                    <div key={entry.key} className="hmis-rd-item">
                      <dt>{entry.label}</dt>
                      <dd>{entry.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
            {longEntries.length > 0 ? (
              <section className="hmis-rd-section">
                <h3 className="hmis-rd-section-title">
                  <FileText size={14} /> Notes &amp; Descriptions
                </h3>
                <dl className="hmis-rd-grid is-single">
                  {longEntries.map((entry) => (
                    <div key={entry.key} className="hmis-rd-item is-wide">
                      <dt>{entry.label}</dt>
                      <dd>{entry.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </>
        )}
      </div>

      <footer className="hmis-rd-footer">
        <div className="hmis-rd-footer-group" />
        <div className="hmis-rd-footer-group">
          <button type="button" className="hmis-rd-btn" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
            <span>{copied ? "Copied JSON" : "Copy Details"}</span>
          </button>
          <button type="button" className="hmis-rd-btn" onClick={() => window.print()}>
            <Printer size={14} />
            <span>Print</span>
          </button>
          <button type="button" className="hmis-rd-btn is-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </footer>
    </div>
  );

  if (inline) {
    return (
      <section className="ml-inspector-wrap" aria-label={`${title} details`}>
        {card}
      </section>
    );
  }

  return (
    <div className="hmis-rd-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      {card}
    </div>
  );
}
