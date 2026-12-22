"use client";

import { useState } from "react";
import { FlaskConical, Send } from "lucide-react";
import { api } from "../../lib/api";
import { hmisAlert } from "../workspace/ConfirmDialogProvider";

interface LabRequestFormProps {
  visitId: string;
  patientId: string;
  onSuccess?: () => void;
}

const COMMON_TESTS = [
  "Complete Blood Count (CBC)",
  "Urinalysis",
  "Basic Metabolic Panel (BMP)",
  "Lipid Panel",
  "Liver Function Test (LFT)",
  "Thyroid Panel (TSH)",
  "HbA1c",
  "Malaria Smear",
  "Widal Test",
];

export function LabRequestForm({ visitId, patientId, onSuccess }: LabRequestFormProps) {
  const [loading, setLoading] = useState(false);
  const [testName, setTestName] = useState("");
  const [priority, setPriority] = useState("ROUTINE");
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testName) {
      await hmisAlert("Please specify a test name.", "Required Field");
      return;
    }

    setLoading(true);
    try {
      await api.post("/laboratory/request", {
        visitId,
        patientId,
        testName,
        priority,
        notes
      });
      await hmisAlert("Lab request generated and routed successfully!", "Lab Request Sent");
      setTestName("");
      setPriority("ROUTINE");
      setNotes("");
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error("Failed to submit lab request", err);
      await hmisAlert("Failed to submit lab request.", "Request Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="ml-form-section" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div className="ml-form-section-head">
        <h4 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <FlaskConical size={18} aria-hidden="true" />
          <span>Laboratory Request (CPOE)</span>
        </h4>
        <p>Order diagnostic tests. Requests are immediately routed to the Laboratory queue.</p>
      </div>

      <div className="ml-form-grid-2">
        <label className="ml-form-field">
          <span>Test Name <em className="ml-form-required">*</em></span>
          <input
            type="text"
            list="common-tests"
            className="ml-form-input"
            placeholder="e.g. Complete Blood Count (CBC)"
            value={testName}
            onChange={(e) => setTestName(e.target.value)}
            required
          />
          <datalist id="common-tests">
            {COMMON_TESTS.map((t) => <option key={t} value={t} />)}
          </datalist>
        </label>

        <label className="ml-form-field">
          <span>Priority</span>
          <select
            className="ml-form-input"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="ROUTINE">ROUTINE</option>
            <option value="URGENT">URGENT</option>
            <option value="STAT">STAT (Immediate)</option>
          </select>
        </label>

        <label className="ml-form-field" style={{ gridColumn: "1 / -1" }}>
          <span>Clinical Notes / Indication</span>
          <textarea
            className="ml-form-input"
            placeholder="Reason for test, relevant clinical history..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "8px", borderTop: "1px solid var(--ml-divider)" }}>
        <button disabled={loading} type="submit" className="ml-btn ml-btn-primary">
          <Send size={15} />
          <span>{loading ? "Routing..." : "Order Lab Test"}</span>
        </button>
      </div>
    </form>
  );
}
