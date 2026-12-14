import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, HelpCircle, X } from "lucide-react";

type DialogRequest =
  | {
      mode: "confirm";
      title: string;
      message: string;
      confirmLabel?: string;
      cancelLabel?: string;
      danger?: boolean;
      resolve: (value: boolean) => void;
    }
  | {
      mode: "prompt";
      title: string;
      message: string;
      defaultValue?: string;
      placeholder?: string;
      confirmLabel?: string;
      cancelLabel?: string;
      resolve: (value: string | null) => void;
    }
  | {
      mode: "alert";
      title: string;
      message: string;
      confirmLabel?: string;
      resolve: () => void;
    };

let enqueueDialogFn: ((req: DialogRequest) => void) | null = null;

type ConfirmOptions = string | { title?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean };
type PromptOptions = string | { title?: string; placeholder?: string; confirmLabel?: string; cancelLabel?: string };
type AlertOptions = string | { title?: string; confirmLabel?: string };

export function hmisConfirm(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  const opts = typeof options === "string" ? { title: options } : options;
  if (!enqueueDialogFn) {
    if (typeof window !== "undefined" && typeof window.confirm === "function") {
      return Promise.resolve(window.confirm(message));
    }
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    enqueueDialogFn?.({
      mode: "confirm",
      title: opts?.title || "Confirm Action",
      message,
      confirmLabel: opts?.confirmLabel || "Confirm",
      cancelLabel: opts?.cancelLabel || "Cancel",
      danger: opts?.danger,
      resolve,
    });
  });
}

export function hmisPrompt(
  message: string,
  defaultValue = "",
  options?: PromptOptions,
): Promise<string | null> {
  const opts = typeof options === "string" ? { title: options } : options;
  if (!enqueueDialogFn) {
    if (typeof window !== "undefined" && typeof window.prompt === "function") {
      return Promise.resolve(window.prompt(message, defaultValue));
    }
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    enqueueDialogFn?.({
      mode: "prompt",
      title: opts?.title || "Enter Information",
      message,
      defaultValue,
      placeholder: opts?.placeholder,
      confirmLabel: opts?.confirmLabel || "Submit",
      cancelLabel: opts?.cancelLabel || "Cancel",
      resolve,
    });
  });
}

export function hmisAlert(
  message: string,
  options?: AlertOptions,
): Promise<void> {
  const opts = typeof options === "string" ? { title: options } : options;
  if (!enqueueDialogFn) {
    if (typeof window !== "undefined" && typeof window.alert === "function") {
      window.alert(message);
    }
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    enqueueDialogFn?.({
      mode: "alert",
      title: opts?.title || "Notice",
      message,
      confirmLabel: opts?.confirmLabel || "OK",
      resolve,
    });
  });
}

export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  const [inputValue, setInputValue] = useState("");

  const active = queue[0] || null;

  useEffect(() => {
    enqueueDialogFn = (req) => setQueue((prev) => [...prev, req]);
    return () => {
      enqueueDialogFn = null;
    };
  }, []);

  useEffect(() => {
    if (active?.mode === "prompt") {
      setInputValue(active.defaultValue || "");
    }
  }, [active]);

  const closeActive = useCallback(
    (confirmed: boolean) => {
      if (!active) return;
      if (active.mode === "confirm") {
        active.resolve(confirmed);
      } else if (active.mode === "prompt") {
        active.resolve(confirmed ? inputValue : null);
      } else {
        active.resolve();
      }
      setQueue((prev) => prev.slice(1));
    },
    [active, inputValue],
  );

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeActive(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, closeActive]);

  return (
    <>
      {children}
      {active ? (
        <div
          className="ml-confirm-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ml-confirm-title"
          onClick={() => closeActive(false)}
        >
          <div className="ml-confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <header className="ml-confirm-head">
              <div className="flex items-center gap-2">
                {active.mode === "confirm" && active.danger ? (
                  <AlertTriangle size={18} style={{ color: "var(--ml-danger)" }} />
                ) : (
                  <HelpCircle size={18} style={{ color: "var(--ml-brand)" }} />
                )}
                <h3 id="ml-confirm-title">{active.title}</h3>
              </div>
              <button
                type="button"
                className="ml-mod-collapse-btn"
                onClick={() => closeActive(false)}
                aria-label="Close dialog"
              >
                <X size={15} />
              </button>
            </header>
            <div className="ml-confirm-body">
              <p style={{ whiteSpace: "pre-line", margin: 0 }}>{active.message}</p>
              {active.mode === "prompt" ? (
                <input
                  autoFocus
                  className="ml-confirm-input"
                  value={inputValue}
                  placeholder={active.placeholder || ""}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      closeActive(true);
                    }
                  }}
                />
              ) : null}
            </div>
            <footer className="ml-confirm-foot">
              {active.mode !== "alert" ? (
                <button
                  type="button"
                  className="ml-btn ml-btn-secondary ml-btn-sm"
                  onClick={() => closeActive(false)}
                >
                  {active.cancelLabel || "Cancel"}
                </button>
              ) : null}
              <button
                type="button"
                autoFocus={active.mode !== "prompt"}
                className={`ml-btn ml-btn-sm ${active.mode === "confirm" && active.danger ? "ml-btn-danger" : "ml-btn-primary"}`}
                onClick={() => closeActive(true)}
              >
                {active.confirmLabel || "Confirm"}
              </button>
            </footer>
          </div>
        </div>
      ) : null}
    </>
  );
}
