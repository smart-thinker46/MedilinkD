import { useEffect } from "react";
import { ArrowLeft, ClipboardList, X } from "lucide-react";
import { normalizeCanonicalOrderModule } from "../../lib/apiClient";
import { UnifiedOrdersWorklist } from "../orders/UnifiedOrdersWorklist";

interface OrderInboxProps {
  destinationModule: string;
  onClose: () => void;
  inline?: boolean;
}

const MODULE_DISPLAY_LABELS: Record<string, string> = {
  INPATIENT: "Inpatient & Ward",
  LABORATORY: "Laboratory",
  RADIOLOGY: "Radiology & Imaging",
  PHARMACY: "Pharmacy",
  NURSING: "Nursing Station",
  THEATRE: "Operating Theatre",
  EMERGENCY: "Emergency Department",
  BLOOD_BANK: "Blood Bank",
  ICU: "ICU / Critical Care",
  OPD: "Outpatient (OPD)",
  REFERRALS: "Referrals",
  MATERNITY: "Maternity",
};

export function OrderInbox({ destinationModule, onClose, inline = false }: OrderInboxProps) {
  const canonicalModule = normalizeCanonicalOrderModule(destinationModule);
  const displayTitle =
    MODULE_DISPLAY_LABELS[canonicalModule] ||
    destinationModule.replace(/_/g, " ");

  useEffect(() => {
    if (inline) return;
    const handleNavigate = () => onClose();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("hmis:navigate", handleNavigate);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("hmis:navigate", handleNavigate);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [inline, onClose]);

  const header = (
    <header className={`ml-orders-modal-head ${inline ? "is-inline" : ""}`}>
      <div className="ml-orders-modal-title-wrap">
        <div className="ml-orders-modal-icon" aria-hidden="true">
          <ClipboardList size={18} />
        </div>
        <div>
          <strong className="ml-orders-modal-title">{displayTitle} Order Worklist</strong>
          <span className="ml-orders-modal-subtitle">
            Unified clinical orchestration queue, cross-department handoffs &amp; result sign-off
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="ml-btn ml-btn-sm ml-btn-secondary"
      >
        {inline ? <ArrowLeft size={14} /> : <X size={14} />}
        <span>{inline ? "Back to Worklist" : "Close Worklist"}</span>
      </button>
    </header>
  );

  const worklist = (
    <div className={`ml-orders-modal-body ${inline ? "is-inline" : ""}`}>
      <UnifiedOrdersWorklist
        destinationModule={destinationModule}
        title={`${displayTitle} Departmental Orders`}
      />
    </div>
  );

  if (inline) {
    return (
      <section
        className="ml-inline-panel ml-orders-inline-shell"
        aria-label={`${displayTitle} Orders Worklist`}
      >
        {header}
        {worklist}
      </section>
    );
  }

  return (
    <div
      className="ml-orders-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${displayTitle} Orders Worklist`}
    >
      <div className="ml-orders-modal-shell" onClick={(e) => e.stopPropagation()}>
        {header}
        {worklist}
      </div>
    </div>
  );
}
