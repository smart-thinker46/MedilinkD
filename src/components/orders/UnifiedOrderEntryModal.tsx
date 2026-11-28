import React, { useState } from "react";
import {
  X,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Activity,
  FileText,
  Clock,
  Layers,
  FlaskConical,
  Pill,
  Radio,
  HeartPulse,
  Share2,
  Syringe,
} from "lucide-react";
import { createClinicalOrder } from "../../lib/apiClient";

interface UnifiedOrderEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  encounterId: string;
  patientName?: string;
  mrn?: string;
  sourceModule?: string;
  defaultOrderType?: string;
  facilityId?: string;
  onOrderCreated?: (order: any) => void;
}

export const ORDER_TYPE_CONFIG: Record<
  string,
  {
    label: string;
    destinationModule: string;
    icon: any;
    itemPlaceholder: string;
    requiresIndication: boolean;
  }
> = {
  LABORATORY: {
    label: "Laboratory Investigation",
    destinationModule: "LAB",
    icon: FlaskConical,
    itemPlaceholder: "e.g. Full Blood Count, Liver Function Tests, Serum Creatinine",
    requiresIndication: false,
  },
  PRESCRIPTION: {
    label: "Pharmacy Prescription",
    destinationModule: "PHARMACY",
    icon: Pill,
    itemPlaceholder: "e.g. Amoxicillin 500mg, Paracetamol 1g TDS",
    requiresIndication: false,
  },
  RADIOLOGY: {
    label: "Radiology & Imaging",
    destinationModule: "RADIOLOGY",
    icon: Radio,
    itemPlaceholder: "e.g. Chest X-Ray PA View, Abdominal Ultrasound, Brain CT",
    requiresIndication: false,
  },
  NURSING: {
    label: "Nursing Task & Care Order",
    destinationModule: "NURSING",
    icon: HeartPulse,
    itemPlaceholder: "e.g. Q4H Blood Glucose Monitoring, Wound Dressing Change",
    requiresIndication: false,
  },
  BLOOD: {
    label: "Blood Bank & Transfusion",
    destinationModule: "BLOOD_BANK",
    icon: Syringe,
    itemPlaceholder: "e.g. 2 Units Packed Red Cells Crossmatch & Hold",
    requiresIndication: true,
  },
  PROCEDURE: {
    label: "Procedure / Minor Theatre",
    destinationModule: "THEATRE",
    icon: Activity,
    itemPlaceholder: "e.g. Incision and Drainage, Suturing Laceration",
    requiresIndication: true,
  },
  REFERRAL: {
    label: "Referral / Specialist Consultation",
    destinationModule: "REFERRALS",
    icon: Share2,
    itemPlaceholder: "e.g. Cardiology Consult, Ophthalmology Review",
    requiresIndication: false,
  },
};

interface OrderItem {
  id: string;
  name: string;
  code?: string;
  quantity?: number;
  dosage?: string;
  frequency?: string;
  duration?: string;
  specimenType?: string;
  instructions?: string;
}

export function UnifiedOrderEntryModal({
  isOpen,
  onClose,
  patientId,
  encounterId,
  patientName,
  mrn,
  sourceModule = "OPD",
  defaultOrderType = "LABORATORY",
  facilityId,
  onOrderCreated,
}: UnifiedOrderEntryModalProps) {
  const [orderType, setOrderType] = useState<string>(
    ORDER_TYPE_CONFIG[defaultOrderType] ? defaultOrderType : "LABORATORY",
  );
  const [priority, setPriority] = useState<"ROUTINE" | "URGENT" | "STAT">("ROUTINE");
  const [clinicalIndication, setClinicalIndication] = useState<string>("");
  const [provisionalDiagnosis, setProvisionalDiagnosis] = useState<string>("");
  const [consentStatus, setConsentStatus] = useState<string>("OBTAINED");
  const [items, setItems] = useState<OrderItem[]>([
    { id: "1", name: "", quantity: 1, instructions: "" },
  ]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const config = ORDER_TYPE_CONFIG[orderType] || ORDER_TYPE_CONFIG.LABORATORY;

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { id: Date.now().toString(), name: "", quantity: 1, instructions: "" },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof OrderItem, value: any) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validItems = items.filter((i) => i.name.trim().length > 0);
    if (validItems.length === 0) {
      setError("Please add at least one valid item or investigation to this order.");
      return;
    }

    if (config.requiresIndication && !clinicalIndication.trim()) {
      setError(`A clinical indication is mandatory for ${config.label}.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        patientId,
        encounterId,
        orderType,
        sourceModule,
        destinationModule: config.destinationModule,
        priority,
        clinicalIndication: clinicalIndication.trim() || undefined,
        diagnosis: provisionalDiagnosis.trim() ? { primary: provisionalDiagnosis.trim() } : undefined,
        consentStatus,
        items: validItems,
        metadata: {
          submittedFrom: sourceModule,
          totalItems: validItems.length,
          itemSummary: validItems.map((i) => i.name).join(", "),
        },
      };

      const result = await createClinicalOrder(payload, facilityId);
      window.dispatchEvent(new CustomEvent("hmis:clinical-order-updated", { detail: result }));
      if (onOrderCreated) {
        onOrderCreated(result);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to create order. Please verify encounter and permissions.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      style={{ borderRadius: "0px" }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col bg-white border border-slate-300 shadow-2xl"
        style={{ borderRadius: "0px" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 text-white" style={{ borderRadius: "0px" }}>
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Create Unified Clinical Order</h2>
              <p className="text-xs text-slate-300">
                Patient: <span className="font-semibold text-white">{patientName || "Selected Patient"}</span>{" "}
                {mrn && <span className="text-slate-400">({mrn})</span>} • Source:{" "}
                <span className="text-emerald-400 font-medium">{sourceModule}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            style={{ borderRadius: "0px" }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div
              className="flex items-center gap-3 border border-red-300 bg-red-50 p-4 text-sm text-red-800"
              style={{ borderRadius: "0px" }}
            >
              <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Service / Order Category Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Select Service Domain / Destination
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {Object.entries(ORDER_TYPE_CONFIG).map(([typeKey, cfg]) => {
                const IconComponent = cfg.icon;
                const isSelected = orderType === typeKey;
                return (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => setOrderType(typeKey)}
                    className={`flex flex-col items-center justify-center p-3 text-center border transition-all ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-bold shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                    style={{ borderRadius: "0px" }}
                  >
                    <IconComponent className={`h-5 w-5 mb-1.5 ${isSelected ? "text-emerald-700" : "text-slate-500"}`} />
                    <span className="text-xs leading-tight">{cfg.label.split(" ")[0]}</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">{cfg.destinationModule}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority & Clinical Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <div className="grid grid-cols-3 gap-1">
                {(["ROUTINE", "URGENT", "STAT"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 text-xs font-semibold border transition-colors ${
                      priority === p
                        ? p === "STAT"
                          ? "bg-red-600 text-white border-red-600"
                          : p === "URGENT"
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                    style={{ borderRadius: "0px" }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Provisional Diagnosis / Indication Ref
              </label>
              <input
                type="text"
                value={provisionalDiagnosis}
                onChange={(e) => setProvisionalDiagnosis(e.target.value)}
                placeholder="e.g. Acute Gastroenteritis, Pneumonia"
                className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                style={{ borderRadius: "0px" }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Consent</label>
              <select
                value={consentStatus}
                onChange={(e) => setConsentStatus(e.target.value)}
                className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                style={{ borderRadius: "0px" }}
              >
                <option value="OBTAINED">Obtained (Verbal / Written)</option>
                <option value="IMPLIED">Implied by Presentation</option>
                <option value="EMERGENCY_WAIVER">Emergency Waiver (Stat)</option>
                <option value="REQUIRED">Requires Formal Form Signing</option>
              </select>
            </div>
          </div>

          {/* Clinical Indication / Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Clinical Indication & Instructions{" "}
              {config.requiresIndication && <span className="text-red-500 font-bold">*</span>}
            </label>
            <textarea
              rows={2}
              value={clinicalIndication}
              onChange={(e) => setClinicalIndication(e.target.value)}
              placeholder="Clinical reason, symptoms, patient preparation, or special departmental instructions..."
              className="w-full border border-slate-300 p-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
              style={{ borderRadius: "0px" }}
            />
          </div>

          {/* Order Items / Tests / Medications */}
          <div className="border border-slate-200 p-4 bg-slate-50">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Requested Items / Services ({items.length})
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="flex items-center gap-1 bg-white border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                style={{ borderRadius: "0px" }}
              >
                <Plus className="h-3.5 w-3.5 text-emerald-600" />
                Add Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center gap-2 bg-white border border-slate-200 p-2.5"
                  style={{ borderRadius: "0px" }}
                >
                  <span className="text-xs font-mono text-slate-400 w-5 text-center">{idx + 1}</span>

                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => handleItemChange(item.id, "name", e.target.value)}
                    placeholder={config.itemPlaceholder}
                    className="flex-1 border border-slate-300 px-2.5 py-1.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                    style={{ borderRadius: "0px" }}
                  />

                  {orderType === "PRESCRIPTION" && (
                    <>
                      <input
                        type="text"
                        value={item.dosage || ""}
                        onChange={(e) => handleItemChange(item.id, "dosage", e.target.value)}
                        placeholder="Dosage (500mg)"
                        className="w-28 border border-slate-300 px-2 py-1.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                        style={{ borderRadius: "0px" }}
                      />
                      <input
                        type="text"
                        value={item.frequency || ""}
                        onChange={(e) => handleItemChange(item.id, "frequency", e.target.value)}
                        placeholder="Freq (TDS / BD)"
                        className="w-28 border border-slate-300 px-2 py-1.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                        style={{ borderRadius: "0px" }}
                      />
                      <input
                        type="text"
                        value={item.duration || ""}
                        onChange={(e) => handleItemChange(item.id, "duration", e.target.value)}
                        placeholder="Days (5d)"
                        className="w-20 border border-slate-300 px-2 py-1.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                        style={{ borderRadius: "0px" }}
                      />
                    </>
                  )}

                  {orderType === "LABORATORY" && (
                    <input
                      type="text"
                      value={item.specimenType || ""}
                      onChange={(e) => handleItemChange(item.id, "specimenType", e.target.value)}
                      placeholder="Specimen (Blood/Urine)"
                      className="w-36 border border-slate-300 px-2 py-1.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                      style={{ borderRadius: "0px" }}
                    />
                  )}

                  <input
                    type="text"
                    value={item.instructions || ""}
                    onChange={(e) => handleItemChange(item.id, "instructions", e.target.value)}
                    placeholder="Specific notes..."
                    className="w-40 border border-slate-300 px-2 py-1.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
                    style={{ borderRadius: "0px" }}
                  />

                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => handleRemoveItem(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 disabled:hover:text-slate-400 transition-colors"
                    style={{ borderRadius: "0px" }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Destination Routing Preview */}
          <div className="flex items-center justify-between border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>
                Target Worklist: <strong className="text-slate-800">{config.label}</strong> (
                {config.destinationModule})
              </span>
            </div>
            <span>Encounter Linked: {encounterId.slice(0, 8)}...</span>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              style={{ borderRadius: "0px" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
              style={{ borderRadius: "0px" }}
            >
              {isSubmitting ? (
                <>
                  <Clock className="h-4 w-4 animate-spin" />
                  Submitting Order...
                </>
              ) : (
                <>
                  <Layers className="h-4 w-4" />
                  Submit & Route Order
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
