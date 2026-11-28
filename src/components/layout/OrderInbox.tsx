import React, { useState } from "react";
import { X, Layers, Maximize2 } from "lucide-react";
import { UnifiedOrdersWorklist } from "../orders/UnifiedOrdersWorklist";

type OrderInboxProps = {
  destinationModule: string;
  onClose: () => void;
};

export function OrderInbox({ destinationModule, onClose }: OrderInboxProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${destinationModule} Orders Worklist`}
      style={{ borderRadius: "0px" }}
    >
      <div
        className="flex h-[88vh] w-full max-w-6xl flex-col bg-white border border-slate-300 shadow-2xl overflow-hidden"
        style={{ borderRadius: "0px" }}
      >
        {/* Top Floating Control Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-3 text-white">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-1.5 text-white" style={{ borderRadius: "0px" }}>
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider">
                {destinationModule} Receiving Worklist
              </h2>
              <span className="text-[11px] text-slate-300">
                Enterprise Unified Orders Engine • Real-time Service Fulfilment
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            style={{ borderRadius: "0px" }}
            aria-label="Close orders modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Embedded Unified Orders Worklist */}
        <div className="flex-1 overflow-hidden p-3 bg-slate-100">
          <UnifiedOrdersWorklist
            destinationModule={destinationModule}
            title={`${destinationModule} Departmental Orders`}
            subtitle="Authoritative worklist of orders routed to this department"
            allowCreateOrder={true}
            canPerformFulfilment={true}
          />
        </div>
      </div>
    </div>
  );
}
