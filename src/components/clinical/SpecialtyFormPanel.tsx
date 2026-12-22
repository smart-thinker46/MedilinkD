"use client";

import { useMemo } from "react";

type SpecialtyField = {
  key: string;
  label?: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  options?: Array<string | { label: string; value: string }>;
};

type SpecialtyTemplate = {
  id: string;
  specialty: string;
  title: string;
  description?: string | null;
  fields: SpecialtyField[];
};

type SpecialtyFormPanelProps = {
  templates: SpecialtyTemplate[];
  selectedTemplateId: string;
  values: Record<string, any>;
  loading?: boolean;
  error?: string;
  disabled?: boolean;
  onSelectTemplate: (templateId: string) => void;
  onChange: (key: string, value: any) => void;
  onSubmit: () => void;
};

const normalizeOptions = (options?: SpecialtyField["options"]) => {
  if (!options) return [];
  return options.map((opt) =>
    typeof opt === "string" ? { label: opt, value: opt } : opt
  );
};

export function SpecialtyFormPanel({
  templates,
  selectedTemplateId,
  values,
  loading,
  error,
  disabled,
  onSelectTemplate,
  onChange,
  onSubmit,
}: SpecialtyFormPanelProps) {
  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId),
    [templates, selectedTemplateId]
  );

  return (
    <div className="ml-form-section" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="ml-form-section-head" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "12px" }}>
        <div>
          <h4>Specialty Clinical Form</h4>
          <p>Dynamic fields based on the selected specialty template.</p>
        </div>
        <label className="ml-form-field" style={{ minWidth: "240px" }}>
          <span>Template</span>
          <select
            value={selectedTemplateId}
            onChange={(e) => onSelectTemplate(e.target.value)}
            className="ml-form-input"
          >
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.specialty} — {template.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedTemplate?.description ? (
        <div className="ml-form-hint" style={{ padding: "8px 12px", border: "1px solid var(--ml-border)", borderRadius: "var(--ml-radius-md)", background: "var(--ml-surface-2)" }}>
          {selectedTemplate.description}
        </div>
      ) : null}

      {loading ? (
        <div className="ml-form-hint">Loading template...</div>
      ) : null}

      {error ? (
        <div className="ml-form-error" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="ml-form-grid-2">
        {(selectedTemplate?.fields || []).map((field) => {
          const fieldKey = field.key;
          const fieldValue = values?.[fieldKey] ?? "";
          const type = field.type || "text";
          const options = normalizeOptions(field.options);

          return (
            <label key={fieldKey} className="ml-form-field">
              <span>
                {field.label || fieldKey}
                {field.required ? <em className="ml-form-required">*</em> : null}
              </span>
              {type === "textarea" ? (
                <textarea
                  className="ml-form-input"
                  placeholder={field.placeholder || ""}
                  value={fieldValue}
                  onChange={(e) => onChange(fieldKey, e.target.value)}
                  disabled={disabled}
                />
              ) : type === "select" ? (
                <select
                  className="ml-form-input"
                  value={fieldValue}
                  onChange={(e) => onChange(fieldKey, e.target.value)}
                  disabled={disabled}
                >
                  <option value="">Select...</option>
                  {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : type === "checkbox" ? (
                <span className="ml-form-check-row">
                  <input
                    type="checkbox"
                    checked={Boolean(fieldValue)}
                    onChange={(e) => onChange(fieldKey, e.target.checked)}
                    disabled={disabled}
                  />
                  <span>{field.placeholder || "Yes"}</span>
                </span>
              ) : (
                <input
                  className="ml-form-input"
                  type={type}
                  placeholder={field.placeholder || ""}
                  value={fieldValue}
                  onChange={(e) => onChange(fieldKey, e.target.value)}
                  disabled={disabled}
                />
              )}
            </label>
          );
        })}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          type="button"
          onClick={onSubmit}
          disabled={disabled || !selectedTemplate}
          className="ml-btn ml-btn-primary"
        >
          Save Specialty Note
        </button>
      </div>
    </div>
  );
}
