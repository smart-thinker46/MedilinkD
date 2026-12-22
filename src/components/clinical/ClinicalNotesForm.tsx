"use client";

import { useState } from "react";
import { FileText, Save, Lock } from "lucide-react";
import { api } from "../../lib/api";
import { hmisAlert } from "../workspace/ConfirmDialogProvider";

interface ClinicalNotesFormProps {
  visitId: string;
  initialData?: any;
  isReadOnly?: boolean;
}

export function ClinicalNotesForm({
  visitId,
  initialData,
  isReadOnly,
}: ClinicalNotesFormProps) {
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState({
    chiefComplaint: initialData?.chiefComplaint || "",
    history: initialData?.history || "",
    examination: initialData?.examination || "",
    assessment: initialData?.assessment || "",
    plan: initialData?.plan || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/medical-records", {
        ...notes,
        visitId,
      });
      await hmisAlert("Notes saved successfully!", "Clinical Notes");
    } catch (err) {
      console.error("Failed to save clinical notes", err);
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      key: "chiefComplaint",
      label: "Chief Complaint",
      placeholder: "Reason for visit...",
    },
    {
      key: "history",
      label: "History of Presenting Illness",
      placeholder: "Detailed history...",
    },
    {
      key: "examination",
      label: "Physical Examination",
      placeholder: "Findings from exam...",
    },
    {
      key: "assessment",
      label: "Clinical Assessment / Diagnosis",
      placeholder: "ICD-10 or clinical diagnosis...",
    },
    {
      key: "plan",
      label: "Management Plan",
      placeholder: "Medications, tests, follow-up...",
    },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="ml-form-section"
      style={{ display: "flex", flexDirection: "column", gap: "14px" }}
    >
      <div className="ml-form-section-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
        <div>
          <h4 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <FileText size={18} aria-hidden="true" />
            <span>Clinical Consultation Notes</span>
          </h4>
          <p>Document assessment, diagnosis, and management plan for this visit.</p>
        </div>
        {isReadOnly && (
          <span className="ml-status-badge tone-warning">
            <Lock size={12} style={{ marginRight: 4 }} /> Finalized Record
          </span>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {fields.map((f) => (
          <label key={f.key} className="ml-form-field">
            <span>{f.label}</span>
            <textarea
              readOnly={isReadOnly}
              className="ml-form-input"
              value={(notes as any)[f.key]}
              onChange={(e) => setNotes({ ...notes, [f.key]: e.target.value })}
              placeholder={f.placeholder}
            />
          </label>
        ))}
      </div>

      {!isReadOnly && (
        <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "8px", borderTop: "1px solid var(--ml-divider)" }}>
          <button disabled={loading} type="submit" className="ml-btn ml-btn-primary">
            <Save size={15} />
            <span>{loading ? "Saving..." : "Save Clinical Record"}</span>
          </button>
        </div>
      )}
    </form>
  );
}
