import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  MoreHorizontal,
  RefreshCw,
} from "lucide-react";

export type SemanticTone = "brand" | "success" | "warning" | "danger" | "info" | "neutral";

export type ParsedApiFailure = {
  denied: boolean;
  status: number;
  message: string;
};

export function parseApiFailure(error: any, fallback: string): ParsedApiFailure {
  const status = Number(error?.response?.status || error?.status || 0);
  const denied = status === 403;
  const serverMsg = String(error?.response?.data?.message || error?.message || "").trim();
  if (denied) {
    return {
      denied: true,
      status,
      message: serverMsg || "Access restricted by role permissions.",
    };
  }
  if (status === 401) {
    return {
      denied: false,
      status,
      message: "Your HMIS session expired. Sign in again to refresh live records.",
    };
  }
  if (status === 429) {
    return {
      denied: false,
      status,
      message: "Request rate limit reached temporarily. Retry in a moment.",
    };
  }
  return {
    denied: false,
    status,
    message: serverMsg || fallback,
  };
}

type StatCardProps = {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  description?: string;
  hint?: string;
  tone?: SemanticTone;
  loading?: boolean;
  error?: boolean;
  errorLabel?: string;
  denied?: boolean;
  active?: boolean;
  onClick?: () => void;
};

export function WorkspaceStatCard({
  label,
  value,
  icon,
  description,
  hint,
  tone = "neutral",
  loading = false,
  error = false,
  errorLabel = "Load failed",
  denied = false,
  active = false,
  onClick,
}: StatCardProps) {
  const displayValue = denied
    ? "Restricted"
    : error
      ? errorLabel
      : loading
        ? "—"
        : value;
  const subcopy = description ?? hint;
  const classes = `ml-stat-card tone-${tone}${onClick ? " is-clickable" : ""}${active ? " is-active" : ""}${loading ? " is-loading" : ""}`;

  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick} aria-pressed={active}>
        <div className="ml-stat-card-top">
          <span className="ml-stat-card-label">{label}</span>
          {icon ? <span className="ml-stat-card-icon" aria-hidden="true">{icon}</span> : null}
        </div>
        <div className="ml-stat-card-value">{displayValue}</div>
        {subcopy ? <div className="ml-stat-card-desc">{subcopy}</div> : null}
      </button>
    );
  }

  return (
    <div className={classes}>
      <div className="ml-stat-card-top">
        <span className="ml-stat-card-label">{label}</span>
        {icon ? <span className="ml-stat-card-icon" aria-hidden="true">{icon}</span> : null}
      </div>
      <div className="ml-stat-card-value">{displayValue}</div>
      {subcopy ? <div className="ml-stat-card-desc">{subcopy}</div> : null}
    </div>
  );
}

export function WorkspaceErrorBanner({
  title = "Unable to load workspace data",
  message,
  denied = false,
  onRetry,
  retrying = false,
  retryLabel = "Retry",
}: {
  title?: string;
  message: string;
  denied?: boolean;
  onRetry?: () => void;
  retrying?: boolean;
  retryLabel?: string;
}) {
  if (!message) return null;
  return (
    <div className={`ml-error-banner ${denied ? "is-denied" : "is-error"}`} role="alert">
      <div className="ml-error-banner-copy">
        {denied ? <Lock size={16} aria-hidden="true" /> : <AlertCircle size={16} aria-hidden="true" />}
        <div>
          <strong>{title}</strong>
          <span>{message}</span>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          className="ml-btn ml-btn-sm ml-btn-secondary"
          onClick={onRetry}
          disabled={retrying}
        >
          <RefreshCw size={13} className={retrying ? "animate-spin" : ""} aria-hidden="true" />
          <span>{retrying ? "Retrying..." : retryLabel}</span>
        </button>
      ) : null}
    </div>
  );
}

export function WorkspacePagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [15, 25, 50],
  itemLabel = "records",
}: {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}) {
  if (totalItems === 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="ml-pagination" aria-label="Worklist pagination">
      <span className="ml-pagination-summary">
        Showing <strong>{start}–{end}</strong> of <strong>{totalItems}</strong> {itemLabel}
      </span>
      <div className="ml-pagination-controls">
        {onPageSizeChange ? (
          <label className="ml-pagination-size">
            <span>Rows</span>
            <select
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button
          type="button"
          className="ml-btn ml-btn-sm ml-btn-secondary"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
        >
          <ChevronLeft size={14} aria-hidden="true" /> Prev
        </button>
        <span className="ml-pagination-page">
          Page {safePage} / {totalPages}
        </span>
        <button
          type="button"
          className="ml-btn ml-btn-sm ml-btn-secondary"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
        >
          Next <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

type WorkspaceCardProps = {
  title?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

export function WorkspaceCard({
  title,
  subtitle,
  badge,
  actions,
  className = "",
  children,
}: WorkspaceCardProps) {
  return (
    <section className={`ml-card ${className}`.trim()}>
      {title || actions || badge ? (
        <header className="ml-card-head">
          <div className="ml-card-title-block">
            {title ? <h3>{title}</h3> : null}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <div className="ml-card-head-right">
            {badge}
            {actions}
          </div>
        </header>
      ) : null}
      <div className="ml-card-body">{children}</div>
    </section>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: SemanticTone;
}) {
  return <span className={`ml-status-badge tone-${tone}`}>{label}</span>;
}

export type OverflowAction = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
};

export function ActionOverflowMenu({
  label = "More Actions",
  items,
}: {
  label?: string;
  items: OverflowAction[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const onDocClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!items.length) return null;

  return (
    <div ref={rootRef} className="ml-overflow-wrap">
      <button
        type="button"
        className="ml-btn ml-btn-secondary"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <MoreHorizontal size={15} aria-hidden="true" />
        <span>{label}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open ? (
        <div className="ml-overflow-menu" role="menu">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={`ml-overflow-item${item.danger ? " is-danger" : ""}`}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
            >
              {item.icon ? <span aria-hidden="true">{item.icon}</span> : null}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
