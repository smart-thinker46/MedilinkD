import React, { useEffect, useState } from "react";
import { Trash2, ShieldAlert, X, RotateCcw, ClipboardCheck, Info } from "lucide-react";

export interface MoveToTrashModalProps {
  isOpen: boolean;
  itemTitle: string;
  itemIdentifier?: string;
  itemType?: string;
  moduleOrigin?: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  isProcessing?: boolean;
}

const COMMON_REASONS = [
  "Duplicate record created in error",
  "Incorrect patient identification / registration error",
  "Transferred or consolidated to another facility profile",
  "Cancelled service / test requisition entered by mistake",
  "Deceased or archived patient profile",
  "Administrative correction following supervisor audit",
  "Other (specified below)",
];

export const MoveToTrashModal: React.FC<MoveToTrashModalProps> = ({
  isOpen,
  itemTitle,
  itemIdentifier,
  itemType = "Record",
  moduleOrigin = "Medilink HMIS",
  onConfirm,
  onCancel,
  isProcessing = false,
}) => {
  const [selectedReason, setSelectedReason] = useState(COMMON_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedReason(COMMON_REASONS[0]);
    setCustomReason("");
    setConfirmedCheck(false);
    setErrorText(null);
  }, [isOpen, itemTitle]);

  useEffect(() => {
    if (!isOpen || isProcessing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isProcessing, onCancel]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = selectedReason === "Other (specified below)" ? customReason.trim() : selectedReason;
    if (!finalReason) {
      setErrorText("Please provide or select a reason for deletion.");
      return;
    }
    if (!confirmedCheck) {
      setErrorText("Please check the confirmation box to authorize moving this record to Trash.");
      return;
    }
    setErrorText(null);
    onConfirm(finalReason);
  };

  return (
    <div
      className="hmis-trash-confirm-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onCancel();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="hmis-trash-confirm-dialog">
        <div className="hmis-trash-confirm-header">
          <div className="hmis-trash-confirm-heading">
            <div className="hmis-trash-confirm-icon"><Trash2 aria-hidden="true" /></div>
            <div>
              <span className="hmis-trash-confirm-eyebrow">Protected removal · {moduleOrigin}</span>
              <h2>Move {itemType} to Trash</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="hmis-trash-confirm-close"
            aria-label="Close deletion confirmation"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="hmis-trash-confirm-form">
          <div className="hmis-trash-confirm-target">
            <div className="hmis-trash-confirm-target-icon"><ShieldAlert aria-hidden="true" /></div>
            <div>
              <span>Selected {itemType}</span>
              <strong>{itemTitle}</strong>
              {itemIdentifier && <code>{itemIdentifier}</code>}
            </div>
          </div>

          <div className="hmis-trash-confirm-safeguard">
            <div className="hmis-trash-confirm-safeguard-title"><RotateCcw aria-hidden="true" /><strong>Recoverable for 30 days</strong></div>
            <p>The record moves to Trash first. An authorised user can restore it at any time before the scheduled permanent purge.</p>
          </div>

          <div className="hmis-trash-confirm-field">
            <label htmlFor="trash-reason">
              Removal reason <em>Required</em>
            </label>
            <select
              id="trash-reason"
              value={selectedReason}
              onChange={(e) => {
                setSelectedReason(e.target.value);
                setErrorText(null);
              }}
              disabled={isProcessing}
            >
              {COMMON_REASONS.map((r, i) => (
                <option key={i} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {selectedReason === "Other (specified below)" && (
            <div className="hmis-trash-confirm-field">
              <label htmlFor="trash-detail">
                Detailed justification <em>Required</em>
              </label>
              <textarea
                id="trash-detail"
                rows={2}
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setErrorText(null);
                }}
                disabled={isProcessing}
                placeholder="Explain why this clinical/administrative record is being removed..."
              />
            </div>
          )}

          <label className="hmis-trash-confirm-check">
            <input
              type="checkbox"
              checked={confirmedCheck}
              onChange={(e) => {
                setConfirmedCheck(e.target.checked);
                setErrorText(null);
              }}
              disabled={isProcessing}
            />
            <span><ClipboardCheck aria-hidden="true" /> I confirm I am authorised to move this record to Trash and that the removal reason is accurate.</span>
          </label>

          {errorText && (
            <div className="hmis-trash-confirm-error"><Info aria-hidden="true" />{errorText}</div>
          )}

          <div className="hmis-trash-confirm-footer">
            <span>Nothing is permanently deleted yet.</span>
            <div>
            <button
              type="button"
              onClick={onCancel}
              disabled={isProcessing}
              className="hmis-trash-confirm-cancel"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="hmis-trash-confirm-submit"
            >
              <Trash2 aria-hidden="true" />
              {isProcessing ? "Moving to Trash..." : "Move to Trash"}
            </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
