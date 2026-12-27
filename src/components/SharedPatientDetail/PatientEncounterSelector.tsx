import React from "react";
import { Stethoscope, Lock, UserCheck } from "lucide-react";

export interface EncounterOption {
  id: string;
  type: string;
  date: string;
  location: string;
  status: string;
  clinician?: string;
  isCurrent?: boolean;
}

export interface PatientEncounterSelectorProps {
  encounters: EncounterOption[];
  selectedEncounterId: string;
  onSelectEncounter: (encounterId: string) => void;
  movementStatus?: string;
}

const formatEncounterOption = (enc: EncounterOption) => {
  const prefix = enc.isCurrent ? "ACTIVE" : "HISTORY";
  const parts = [enc.type || "Encounter"];
  if (enc.date && enc.date !== "—" && enc.date !== "Invalid Date") {
    parts.push(enc.date);
  }
  const location = enc.location ? `(${enc.location})` : "";
  const status = enc.status ? `· ${enc.status}` : "";
  return `[${prefix}] ${parts.join(" · ")} ${location} ${status}`.replace(/\s+/g, " ").trim();
};

export const PatientEncounterSelector: React.FC<PatientEncounterSelectorProps> = ({
  encounters,
  selectedEncounterId,
  onSelectEncounter,
  movementStatus,
}) => {
  const selected = encounters.find((e) => e.id === selectedEncounterId) || encounters[0];
  const isHistorical = selected && !selected.isCurrent;

  return (
    <div className="hmis-encounter-selector-bar">
      <div className="hmis-encounter-selector-left">
        <span className="hmis-encounter-label">
          <Stethoscope className="w-3.5 h-3.5" />
          Care Encounter
        </span>
        <div className="hmis-encounter-select-wrap">
          <select
            value={selectedEncounterId}
            onChange={(e) => onSelectEncounter(e.target.value)}
            className="hmis-encounter-dropdown"
            aria-label="Select Patient Encounter"
          >
            {encounters.map((enc) => (
              <option key={enc.id} value={enc.id}>
                {formatEncounterOption(enc)}
              </option>
            ))}
          </select>
        </div>

        {isHistorical ? (
          <span
            className="hmis-encounter-pill hmis-encounter-historical"
            title="Past encounter. Operational records are locked to read-only."
          >
            <Lock className="w-3 h-3" /> Read-Only Episode
          </span>
        ) : (
          <span
            className="hmis-encounter-pill hmis-encounter-active"
            title="Active clinical episode."
          >
            <span className="hmis-pulse-dot" />
            Active · {movementStatus || selected?.status || "Waiting"}
          </span>
        )}
      </div>

      <div className="hmis-encounter-selector-right">
        <span className="hmis-attending-pill">
          <UserCheck className="w-3.5 h-3.5" />
          <span>Attending:</span>
          <strong>{selected?.clinician || "Not assigned"}</strong>
        </span>
      </div>
    </div>
  );
};
