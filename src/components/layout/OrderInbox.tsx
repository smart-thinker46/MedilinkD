import React, { useState } from "react";
import { X, Layers, Maximize2 } from "lucide-react";
import { UnifiedOrdersWorklist } from "../orders/UnifiedOrdersWorklist";

type OrderInboxProps = {
  destinationModule: string;
  onClose: () => void;
  inline?: boolean;
};

export function OrderInbox({ destinationModule, onClose, inline = false }: OrderInboxProps) {
  const container = (
    <div
      className={inline ? "ml-inline-panel" : "flex h-[88vh] w-full max-w-6xl flex-col bg-white border border-slate-300 shadow-2xl overflow-hidden"}
    >
      {/* Header Control Bar */}
      <div className="ml-inline-panel-head">
        <div className="flex items-center gap-3">
          <div className="ml-mod-icon-badge" aria-hidden="true">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <h2 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>
              {destinationModule} Receiving Worklist
            </h2>
            <p style={{ fontSize: "0.75rem", margin: 0 }}>
              Enterprise Unified Orders Engine • Real-time Service Fulfilment
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="ml-btn ml-btn-secondary ml-btn-sm"
          aria-label="Close orders worklist"
        >
          {inline ? "← Back to Worklist" : <X className="h-4 w-4" />}
        </button>
      </div>

      {/* Embedded Unified Orders Worklist */}
      <div className={inline ? "ml-inline-panel-body" : "flex-1 overflow-hidden p-3 bg-slate-100"}>
        <UnifiedOrdersWorklist
          destinationModule={destinationModule}
          title={`${destinationModule} Departmental Orders`}
          subtitle="Authoritative worklist of orders routed to this department"
          allowCreateOrder={true}
          canPerformFulfilment={true}
        />
      </div>
    </div>
  );

  if (inline) {
    return (
      <section aria-label={`${destinationModule} Orders Worklist`}>
        {container}
      </section>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${destinationModule} Orders Worklist`}
    >
      {container}
    </div>
  );
}
