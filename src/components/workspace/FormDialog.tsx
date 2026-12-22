import React, { useEffect, useId, useRef } from "react";
import { AlertCircle, X } from "lucide-react";
import { hmisConfirm } from "./ConfirmDialogProvider";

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

  return (
    <div
      className="ml-form-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          void attemptClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className={`ml-form-dialog is-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        {onSubmit ? (
          <form
            className="ml-form-dialog-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!busy && !submitDisabled) onSubmit(event);
            }}
          >
            {content}
          </form>
        ) : (
          <div className="ml-form-dialog-form">{content}</div>
        )}
      </div>
    </div>
  );
}
