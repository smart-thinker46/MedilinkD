import React, { useEffect, useId, useRef } from "react";
import { AlertCircle, Check, X } from "lucide-react";
import { hmisConfirm } from "./ConfirmDialogProvider";
import type { StagedFormBanner, StagedFormStage } from "./StagedFormModal";
import "../patients/PatientRegistrationForm.css";

export type FormDialogSize = "sm" | "md" | "lg" | "xl";

type FormDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  kicker?: string;
  icon?: React.ReactNode;
  size?: FormDialogSize;
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  cancelLabel?: string;
  saving?: boolean;
  submitting?: boolean;
  submitDisabled?: boolean;
  isDirty?: boolean;
  error?: string | null;
  footerExtra?: React.ReactNode;
  hideFooter?: boolean;
  /** Optional Patient-Registration-style staged left-rail sidebar */
  stages?: ReadonlyArray<StagedFormStage>;
  activeStage?: string;
  onStageChange?: (stage: string) => void;
  railTitle?: string;
  railSubtitle?: string;
  banner?: StagedFormBanner;
  children: React.ReactNode;
};

/**
 * Shared accessible popup dialog for all HMIS data-entry & editing forms.
 * Keeps headers/footers pinned, scrolls long bodies internally, restores focus,
 * preserves entered values on submission errors, and confirms unsaved edits before closing.
 */
export function FormDialog({
  open,
  onClose,
  title,
  subtitle,
  kicker,
  icon,
  size = "md",
  onSubmit,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  saving = false,
  submitting = false,
  submitDisabled = false,
  isDirty = false,
  error,
  footerExtra,
  hideFooter = false,
  stages,
  activeStage,
  onStageChange,
  railTitle,
  railSubtitle = "Structured clinical workflow",
  banner,
  children,
}: FormDialogProps) {
  const busy = Boolean(saving || submitting);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const attemptClose = async () => {
    if (busy) return;
    if (isDirty) {
      const ok = await hmisConfirm("You have unsaved changes in this form. Discard them and close?", {
        title: "Discard Unsaved Changes?",
        confirmLabel: "Discard",
        cancelLabel: "Keep Editing",
        danger: true,
      });
      if (!ok) return;
    }
    onClose();
  };

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const timer = window.setTimeout(() => {
      const target =
        dialogRef.current?.querySelector<HTMLElement>(
          "input:not([disabled]):not([type='hidden']), select:not([disabled]), textarea:not([disabled]), button:not([disabled])",
        ) || dialogRef.current;
      target?.focus?.();
    }, 10);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        void attemptClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const content = (
    <>
      <div className="ml-form-dialog-head">
        <div className="ml-form-dialog-title-wrap">
          {icon ? <span className="ml-form-dialog-icon" aria-hidden="true">{icon}</span> : null}
          <div className="ml-form-dialog-titles">
            {kicker ? <span className="ml-form-dialog-kicker">{kicker}</span> : null}
            <h2 id={titleId}>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
        </div>
        <button
          type="button"
          className="ml-form-dialog-close"
          onClick={() => void attemptClose()}
          disabled={busy}
          aria-label={`Close ${title}`}
          title="Close dialog"
        >
          <X size={17} />
        </button>
      </div>

      <div className="ml-form-dialog-body custom-scrollbar">
        {error ? (
          <div className="ml-form-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
        {children}
      </div>

      {!hideFooter ? (
        <div className="ml-form-dialog-foot">
          <div className="ml-form-dialog-foot-extra">{footerExtra}</div>
          <div className="ml-form-dialog-foot-actions">
            <button
              type="button"
              className="ml-btn ml-btn-secondary"
              onClick={() => void attemptClose()}
              disabled={busy}
            >
              {cancelLabel}
            </button>
            {onSubmit ? (
              <button
                type="submit"
                className="ml-btn ml-btn-primary"
                disabled={busy || submitDisabled}
              >
                {busy ? "Saving..." : submitLabel}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );

  const hasRail = Boolean(stages && stages.length > 0);
  const activeStageIdx = hasRail
    ? Math.max(0, stages!.findIndex((s) => s.key === activeStage))
    : 0;

  const railNode = hasRail ? (
    <aside className="prf-rail" aria-label={`${railTitle || title} workflow stages`}>
      <div className="prf-mark">
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="32" height="32" rx="9" fill="#10b981" fillOpacity="0.18" stroke="#10b981" strokeWidth="1.8" />
          <path d="M18 10v16M10 18h16" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
        <div>
          <b>{railTitle || kicker || "Medilink HMIS"}</b>
          <small>{railSubtitle}</small>
        </div>
      </div>
      <div className="prf-rule" />
      <ol className="prf-steps prf-staged-steps">
        {stages!.map((stage, idx) => {
          const isActive = stage.key === activeStage;
          const isDone = Boolean(stage.completed) || idx < activeStageIdx;
          const isLocked = Boolean(stage.disabled);
          return (
            <li key={stage.key} className={`${isDone && !isActive ? "done" : ""} ${isLocked ? "locked" : ""}`}>
              <button
                type="button"
                className="prf-step"
                aria-current={isActive ? "step" : undefined}
                disabled={isLocked || !onStageChange}
                onClick={() => {
                  if (!isLocked && onStageChange) onStageChange(stage.key);
                }}
              >
                <span className="prf-num">{isDone && !isActive ? <Check size={13} strokeWidth={3} /> : idx + 1}</span>
                <span>
                  <b>{stage.title}</b>
                  {stage.subtitle ? <small>{stage.subtitle}</small> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {banner ? (
        <div className="prf-banner">
          {banner.label ? <small>{banner.label}</small> : null}
          <div className="prf-b-name">{banner.title}</div>
          {banner.line ? <div className="prf-b-line">{banner.line}</div> : null}
          {banner.chip ? <span className={`prf-chip ${banner.chipTone || "mid"}`}>{banner.chip}</span> : null}
        </div>
      ) : null}
    </aside>
  ) : null;

  return (
    <div
      className={hasRail ? "prf-dialog-overlay" : "ml-form-dialog-backdrop"}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          void attemptClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className={hasRail ? "prf-sheet prf-staged-sheet" : `ml-form-dialog is-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        {railNode}
        {onSubmit ? (
          <form
            className={hasRail ? "prf-main prf-staged-body-host" : "ml-form-dialog-form"}
            onSubmit={(event) => {
              event.preventDefault();
              if (!busy && !submitDisabled) onSubmit(event);
            }}
          >
            {content}
          </form>
        ) : (
          <div className={hasRail ? "prf-main prf-staged-body-host" : "ml-form-dialog-form"}>{content}</div>
        )}
      </div>
    </div>
  );
}
