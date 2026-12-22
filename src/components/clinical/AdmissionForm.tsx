"use client";

import { useState } from "react";
import { BedDouble, Send } from "lucide-react";
import { api } from "../../lib/api";
import { hmisAlert } from "../workspace/ConfirmDialogProvider";

interface AdmissionFormProps {
  visitId: string;
  patientId: string;
  onSuccess?: () => void;
}

export function AdmissionForm({ visitId, patientId, onSuccess }: AdmissionFormProps) {
  const [loading, setLoading] = useState(false);
  const [admissionType, setAdmissionType] = useState("ELECTIVE");
  const [initialDiagnosis, setInitialDiagnosis] = useState("");
  const [admissionReason, setAdmissionReason] = useState("");
  const [expectedLengthOfStayDays, setExpectedLengthOfStayDays] = useState("3");
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialDiagnosis || !admissionReason) {
      await hmisAlert("Please fill out all required clinical fields.", "Required Fields");
      return;
    }

    setLoading(true);
    try {
      await api.post("/ipd/admit", {
        visitId,
        patientId,
        admissionType,
        initialDiagnosis,
        admissionReason,
        expectedLengthOfStayDays: Number(expectedLengthOfStayDays) || 1,
        notes
      });
      await hmisAlert("Patient successfully admitted and routed to IPD Ward queue!", "Admission Saved");
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error("Failed to admit patient", err);
      await hmisAlert(`Admission Failed: ${err.response?.data?.message || err.message}`, "Admission Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="ml-form-section" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div className="ml-form-section-head">
        <h4 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <BedDouble size={18} aria-hidden="true" />
          <span>Inpatient Admission Request</span>
        </h4>
        <p>Request an IPD admission. This will alert the Nursing Station to allocate a bed.</p>
      </div>

      <div className="ml-form-grid-2">
        <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
          <span>Admitting Diagnosis <em className="ml-form-required">*</em></span>
          <input
            type="text"
            className="ml-form-input"
            placeholder="e.g. Acute Appendicitis"
            value={initialDiagnosis}
            onChange={(e) => setInitialDiagnosis(e.target.value)}
            required
          />
        </label>

        <label className="ml-form-field">
          <span>Admission Type</span>
          <select
            className="ml-form-input"
            value={admissionType}
            onChange={(e) => setAdmissionType(e.target.value)}
          >
            <option value="ELECTIVE">Elective</option>
            <option value="EMERGENCY">Emergency</option>
            <option value="MATERNITY">Maternity</option>
            <option value="TRANSFER">Transfer</option>
          </select>
        </label>

        <label className="ml-form-field">
          <span>Expected Length of Stay (Days)</span>
          <input
            type="number"
            min="1"
            className="ml-form-input"
            value={expectedLengthOfStayDays}
            onChange={(e) => setExpectedLengthOfStayDays(e.target.value)}
          />
        </label>

        <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
          <span>Reason for Admission / Instructions <em className="ml-form-required">*</em></span>
          <textarea
            required
            className="ml-form-input"
            placeholder="Detailed clinical reason, required continuous monitoring, surgery prep..."
            value={admissionReason}
            onChange={(e) => setAdmissionReason(e.target.value)}
          />
        </label>

        <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
          <span>Nursing Notes</span>
          <textarea
            className="ml-form-input"
            placeholder="Any specific requests for the ward nurses..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "8px", borderTop: "1px solid var(--ml-divider)" }}>
        <button disabled={loading} type="submit" className="ml-btn ml-btn-primary">
          <Send size={15} />
          <span>{loading ? "Processing..." : "Request Admission"}</span>
        </button>
      </div>
    </form>
  );
}
