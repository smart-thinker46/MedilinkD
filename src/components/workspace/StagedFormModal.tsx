import React, { useEffect } from "react";
import { AlertCircle, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import "../patients/PatientRegistrationForm.css";

export interface StagedFormStage<T extends string = string> {
  key: T;
  title: string;
  subtitle?: string;
  heading?: string;
  description?: string;
  disabled?: boolean;
  requiresSelection?: boolean;
  completed?: boolean;
}

export interface StagedFormBanner {
  label?: string;
  title: string;
  line?: string;
  chip?: string;
  chipTone?: "ok" | "warn" | "bad" | "mid";
}

export interface StagedFormModalProps<T extends string = string> {
  open: boolean;
  onClose: () => void;
  moduleTitle: string;
  moduleSubtitle?: string;
  stages: ReadonlyArray<StagedFormStage<T>>;
  activeStage: T;
  onStageChange?: (stage: T) => void;
  banner?: StagedFormBanner;
  heading?: string;
  description?: string;
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  cancelLabel?: string;
  saving?: boolean;
  submitDisabled?: boolean;
  hideFooter?: boolean;
  hidePrevNext?: boolean;
  error?: string | null;
  footerExtra?: React.ReactNode;
  children: React.ReactNode;
  formId?: string;
  maxWidthClass?: string;
}

const MedilinkMark = () => (
  <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="32" height="32" rx="9" fill="#10b981" fillOpacity="0.18" stroke="#10b981" strokeWidth="1.8" />
    <path d="M18 10v16M10 18h16" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

/**
 * Shared Patient-Registration-style staged sidebar modal shell.
 * Reuses PatientRegistrationForm.css (prf-dialog-overlay / prf-sheet / prf-rail / prf-steps / prf-main)
 * so every Medilink Desktop module shares one identical, accessible, dark/light-aware staged form UX.
 */
export function StagedFormModal<T extends string = string>({
  open,
  onClose,
  moduleTitle,
  moduleSubtitle = "Structured clinical workflow",
  stages,
  activeStage,
  onStageChange,
  banner,
  heading,
  description,
  onSubmit,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  saving = false,
  submitDisabled = false,
  hideFooter = false,
  hidePrevNext = false,
  error,
  footerExtra,
  children,
  formId,
  maxWidthClass,
}: StagedFormModalProps<T>) {
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const activeIdx = Math.max(
    0,
    stages.findIndex((s) => s.key === activeStage),
  );
  const current = stages[activeIdx] || stages[0];
  const canGoBack = activeIdx > 0 && Boolean(onStageChange);
  const canGoNext = activeIdx < stages.length - 1 && Boolean(onStageChange);

  const findAdjacentEnabled = (dir: -1 | 1): StagedFormStage<T> | null => {
    let i = activeIdx + dir;
    while (i >= 0 && i < stages.length) {
      if (!stages[i].disabled) return stages[i];
      i += dir;
    }
    return null;
  };

  const prevStage = canGoBack ? findAdjacentEnabled(-1) : null;
  const nextStage = canGoNext ? findAdjacentEnabled(1) : null;

  const headerTitle = heading || current?.heading || current?.title || moduleTitle;
  const headerDesc = description || current?.description || current?.subtitle || "";

  const inner = (
    <div className="prf-main">
      <header className="prf-head">
        <div>
          <h2>{headerTitle}</h2>
          <small>
            Stage {activeIdx + 1} of {stages.length}
          </small>
          {headerDesc ? <p title={headerDesc}>{headerDesc}</p> : null}
        </div>
        <button
          type="button"
          className="prf-x"
          onClick={onClose}
          disabled={saving}
          aria-label={`Close ${moduleTitle}`}
          title="Close (Esc)"
        >
          <X size={15} />
        </button>
      </header>

      <div className="prf-body prf-staged-body">
        {error ? (
          <div className="prf-staged-error" role="alert">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        ) : null}
        <div className="prf-panel">{children}</div>
      </div>

      {!hideFooter ? (
        <footer className="prf-foot">
          <div className="prf-acts">
            <button type="button" className="prf-btn ghost" onClick={onClose} disabled={saving}>
              {cancelLabel}
            </button>
            {footerExtra}
          </div>
          <div className="prf-acts">
            {!hidePrevNext && prevStage ? (
              <button
                type="button"
                className="prf-btn"
                onClick={() => onStageChange?.(prevStage.key)}
                disabled={saving}
              >
                <ChevronLeft size={14} style={{ marginRight: 3 }} />
                {prevStage.title}
              </button>
            ) : null}
            {!hidePrevNext && nextStage ? (
              <button
                type="button"
                className="prf-btn"
                onClick={() => onStageChange?.(nextStage.key)}
                disabled={saving}
              >
                {nextStage.title}
                <ChevronRight size={14} style={{ marginLeft: 3 }} />
              </button>
            ) : null}
            {onSubmit ? (
              <button type="submit" className="prf-btn pri" disabled={saving || submitDisabled}>
                {saving ? "Saving..." : submitLabel}
              </button>
            ) : null}
          </div>
        </footer>
      ) : null}
    </div>
  );

  return (
    <div
      className="prf-dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={moduleTitle}
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className={`prf-sheet prf-staged-sheet ${maxWidthClass || ""}`}>
        <aside className="prf-rail" aria-label={`${moduleTitle} workflow stages`}>
          <div className="prf-mark">
            <MedilinkMark />
            <div>
              <b>{moduleTitle}</b>
              <small>{moduleSubtitle}</small>
            </div>
          </div>
          <div className="prf-rule" />
          <ol className="prf-steps prf-staged-steps">
            {stages.map((stage, idx) => {
              const isActive = stage.key === activeStage;
              const isDone = Boolean(stage.completed) || idx < activeIdx;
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
                    title={isLocked && stage.requiresSelection ? "Select a patient or record first" : stage.subtitle || stage.title}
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

        {onSubmit ? (
          <form id={formId} className="prf-staged-form-wrap" onSubmit={onSubmit}>
            {inner}
          </form>
        ) : (
          inner
        )}
      </div>
    </div>
  );
}

/**
 * Inline staged-sidebar layout matching PatientRegistrationForm.css for tab-embedded forms
 * (used in EMR / EHR and Nursing Admin workspaces).
 */
export function StagedFormPanel<T extends string = string>({
  moduleTitle,
  moduleSubtitle = "Structured clinical workflow",
  stages,
  activeStage,
  onStageChange,
  banner,
  heading,
  description,
  onSubmit,
  submitLabel = "Save",
  saving = false,
  submitDisabled = false,
  hideFooter = false,
  error,
  footerExtra,
  children,
}: Omit<StagedFormModalProps<T>, "open" | "onClose" | "cancelLabel" | "hidePrevNext" | "formId" | "maxWidthClass">) {
  const activeIdx = Math.max(
    0,
    stages.findIndex((s) => s.key === activeStage),
  );
  const current = stages[activeIdx] || stages[0];
  const headerTitle = heading || current?.heading || current?.title || moduleTitle;
  const headerDesc = description || current?.description || current?.subtitle || "";

  const inner = (
    <div className="prf-main">
      <header className="prf-head">
        <div>
          <h2>{headerTitle}</h2>
          <small>
            Stage {activeIdx + 1} of {stages.length}
          </small>
          {headerDesc ? <p title={headerDesc}>{headerDesc}</p> : null}
        </div>
      </header>
      <div className="prf-body prf-staged-body">
        {error ? (
          <div className="prf-staged-error" role="alert">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        ) : null}
        <div className="prf-panel">{children}</div>
      </div>
      {!hideFooter ? (
        <footer className="prf-foot">
          <div className="prf-acts">{footerExtra}</div>
          <div className="prf-acts">
            {onSubmit ? (
              <button type="submit" className="prf-btn pri" disabled={saving || submitDisabled}>
                {saving ? "Saving..." : submitLabel}
              </button>
            ) : null}
          </div>
        </footer>
      ) : null}
    </div>
  );

  return (
    <div className="prf-sheet prf-staged-inline">
      <aside className="prf-rail" aria-label={`${moduleTitle} workflow stages`}>
        <div className="prf-mark">
          <MedilinkMark />
          <div>
            <b>{moduleTitle}</b>
            <small>{moduleSubtitle}</small>
          </div>
        </div>
        <div className="prf-rule" />
        <ol className="prf-steps prf-staged-steps">
          {stages.map((stage, idx) => {
            const isActive = stage.key === activeStage;
            const isDone = Boolean(stage.completed) || idx < activeIdx;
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
      {onSubmit ? (
        <form className="prf-staged-form-wrap" onSubmit={onSubmit}>
          {inner}
        </form>
      ) : (
        inner
      )}
    </div>
  );
}
