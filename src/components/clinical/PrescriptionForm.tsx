"use client";

import { useState, useMemo, useEffect } from "react";
import { Pill, Calculator, AlertTriangle, Send } from "lucide-react";
import { api } from "../../lib/api";
import { hmisAlert } from "../workspace/ConfirmDialogProvider";

interface PrescriptionFormProps {
  visitId: string;
  patientId: string;
  activeMedications?: string[]; // to check interactions
  allergies?: string;
  onSuccess?: () => void;
}

const FREQUENCY_MULTIPLIER: Record<string, number> = {
  "OD (Once a day)": 1,
  "BID (Twice a day)": 2,
  "TID (Three times a day)": 3,
  "QID (Four times a day)": 4,
  "PRN (As needed)": 1, // hard to calculate exactly, default 1/day
  "STAT (Immediately)": 1, // one-time dose
};

// Mock local DB for Interaction Checking
const DANGEROUS_INTERACTIONS: Array<[string, string]> = [
  ["warfarin", "aspirin"],
  ["sildenafil", "nitroglycerin"],
  ["clopidogrel", "omeprazole"],
  ["lisinopril", "spironolactone"]
];

export function PrescriptionForm({ visitId, patientId, activeMedications = [], allergies = "", onSuccess }: PrescriptionFormProps) {
  const [loading, setLoading] = useState(false);
  const [drugName, setDrugName] = useState("");
  const [route, setRoute] = useState("PO (Oral)");
  const [dosage, setDosage] = useState("1");
  const [frequency, setFrequency] = useState("BID (Twice a day)");
  const [durationDays, setDurationDays] = useState("5");
  const [notes, setNotes] = useState("");

  const [interactionWarning, setInteractionWarning] = useState<string | null>(null);
  const [allergyWarning, setAllergyWarning] = useState<string | null>(null);

  // Feature 4: Dosage & Frequency Calculator
  const calculatedQuantity = useMemo(() => {
    if (frequency === "STAT (Immediately)") return Number(dosage) || 1;
    const mult = FREQUENCY_MULTIPLIER[frequency] || 1;
    const dose = Number(dosage) || 0;
    const days = Number(durationDays) || 0;
    return dose * mult * days;
  }, [dosage, frequency, durationDays]);

  // Feature 2: Medication Interaction Checking
  useEffect(() => {
    if (!drugName) {
      setInteractionWarning(null);
      return;
    }
    
    let warning = null;
    let allergy = null;
    const currentDrug = drugName.toLowerCase();
    const allergyText = allergies.toLowerCase();

    if (allergyText && currentDrug) {
      const drugTokens = currentDrug.split(/[^a-z0-9]+/).filter((token) => token.length >= 4);
      if (drugTokens.some((token) => allergyText.includes(token)) || allergyText.includes(currentDrug)) {
        allergy = `HARD STOP: documented allergy risk for ${drugName}. Change the medicine or document a clinical override outside this quick prescription form.`;
      }
    }
    
    // Check against active meds
    for (const med of activeMedications) {
      const activeMed = med.toLowerCase();
      
      for (const pair of DANGEROUS_INTERACTIONS) {
        if ((pair[0] === currentDrug && pair[1] === activeMed) || 
            (pair[1] === currentDrug && pair[0] === activeMed)) {
          warning = `SEVERE INTERACTION: ${pair[0].toUpperCase()} and ${pair[1].toUpperCase()} can cause dangerous adverse effects. Please reconsider this prescription.`;
          break;
        }
      }
      if (warning) break;
    }
    
    setInteractionWarning(warning);
    setAllergyWarning(allergy);
  }, [drugName, activeMedications, allergies]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drugName) {
      await hmisAlert("Please enter a drug name.", "Required Field");
      return;
    }

    setLoading(true);
    try {
      await api.post("/pharmacy/prescription", {
        visitId,
        patientId,
        items: [
          {
            drugName,
            dosage,
            frequency,
            route,
            durationDays: Number(durationDays),
            quantity: calculatedQuantity,
            notes
          }
        ]
      });
      await hmisAlert("Prescription generated and routed to Pharmacy successfully!", "Prescription Sent");
      setDrugName("");
      setDosage("1");
      setDurationDays("5");
      setNotes("");
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error("Failed to submit prescription", err);
      await hmisAlert("Failed to submit prescription.", "Submission Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="ml-form-section" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div className="ml-form-section-head">
        <h4 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Pill size={18} aria-hidden="true" />
          <span>Computerized Provider Order Entry (CPOE)</span>
        </h4>
        <p>Prescribe medications digitally. Orders are routed to the Pharmacy automatically.</p>
      </div>

      {(allergyWarning || interactionWarning) && (
        <div className="ml-form-error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <strong>{allergyWarning ? "Drug-Allergy Hard Stop" : "Interaction Alert"}:</strong>{" "}
            <span>{allergyWarning || interactionWarning}</span>
          </div>
        </div>
      )}

      <div className="ml-form-grid-2">
        <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
          <span>Drug Name <em className="ml-form-required">*</em></span>
          <input
            type="text"
            className="ml-form-input"
            placeholder="e.g. Amoxicillin 500mg"
            value={drugName}
            onChange={(e) => setDrugName(e.target.value)}
            required
          />
        </label>

        <label className="ml-form-field">
          <span>Dosage (per intake)</span>
          <input
            type="number"
            min="1"
            className="ml-form-input"
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
          />
        </label>

        <label className="ml-form-field">
          <span>Route</span>
          <select
            className="ml-form-input"
            value={route}
            onChange={(e) => setRoute(e.target.value)}
          >
            <option>PO (Oral)</option>
            <option>IV (Intravenous)</option>
            <option>IM (Intramuscular)</option>
            <option>SC (Subcutaneous)</option>
            <option>Topical</option>
          </select>
        </label>

        <label className="ml-form-field">
          <span>Frequency</span>
          <select
            className="ml-form-input"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
          >
            <option>OD (Once a day)</option>
            <option>BID (Twice a day)</option>
            <option>TID (Three times a day)</option>
            <option>QID (Four times a day)</option>
            <option>PRN (As needed)</option>
            <option>STAT (Immediately)</option>
          </select>
        </label>

        <label className="ml-form-field">
          <span>Duration (Days)</span>
          <input
            type="number"
            min="1"
            className="ml-form-input"
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            disabled={frequency === "STAT (Immediately)"}
          />
        </label>

        <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
          <span>Pharmacy / Nursing Notes</span>
          <textarea
            className="ml-form-input"
            placeholder="Special instructions..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "var(--ml-radius-md)", background: "var(--ml-surface-2)", border: "1px solid var(--ml-border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "0.82rem", color: "var(--ml-brand)" }}>
          <Calculator size={16} />
          <span>Auto-Calculated Quantity:</span>
        </div>
        <strong style={{ fontSize: "0.95rem", color: "var(--ml-brand)" }}>
          {calculatedQuantity} {Number(calculatedQuantity) === 1 ? "unit" : "units"}
        </strong>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "8px", borderTop: "1px solid var(--ml-divider)" }}>
        <button
          disabled={loading || !!interactionWarning || !!allergyWarning}
          type="submit"
          className="ml-btn ml-btn-primary"
        >
          <Send size={15} />
          <span>{loading ? "Routing..." : "Sign & Route to Pharmacy"}</span>
        </button>
      </div>
    </form>
  );
}
