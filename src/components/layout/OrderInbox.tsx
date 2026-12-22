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
};

export function OrderInbox({ destinationModule, onClose, inline = false }: OrderInboxProps) {
  const canonicalModule = normalizeCanonicalOrderModule(destinationModule);
  const displayTitle =
    MODULE_DISPLAY_LABELS[canonicalModule] ||
    destinationModule.replace(/_/g, " ");

  useEffect(() => {
    if (inline) return;
    const handleNavigate = () => onClose();
    window.addEventListener("hmis:navigate", handleNavigate);
    return () => window.removeEventListener("hmis:navigate", handleNavigate);
  }, [inline, onClose]);

  const header = (
    <header
      className="ml-inline-panel-head"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: inline ? "12px 16px" : "14px 20px",
        borderBottom: "1px solid var(--ml-border)",
        background: "var(--ml-surface)",
      }}
    >
      <div className="ml-inline-panel-title" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <ClipboardList size={18} style={{ color: "var(--ml-primary)" }} />
        <div>
          <strong style={{ display: "block", fontSize: "0.98rem", color: "var(--ml-text)" }}>
            {displayTitle} Order Inbox
          </strong>
          <span style={{ fontSize: "0.75rem", color: "var(--ml-text-muted)" }}>
            Unified clinical orchestration queue, cross-department handoffs & result sign-off
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="ml-btn ml-btn-sm ml-btn-secondary"
      >
        {inline ? <ArrowLeft size={14} /> : <X size={14} />}
        <span>{inline ? "Back to Worklist" : "Close Inbox"}</span>
      </button>
    </header>
  );

  const worklist = (
    <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: inline ? "14px 16px" : "16px 20px", display: "flex", flexDirection: "column" }}>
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
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1200,
        background: "rgba(15, 23, 42, 0.48)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${displayTitle} Orders Worklist`}
    >
      <div className="ml-orders-modal-shell">
        {header}
        {worklist}
      </div>
    </div>
  );
}
