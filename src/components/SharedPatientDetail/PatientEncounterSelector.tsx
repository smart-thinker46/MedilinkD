import React from "react";
import { Stethoscope, CheckCircle2, Clock } from "lucide-react";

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
          <Stethoscope className="w-4 h-4 text-sky-600 inline mr-1" />
          CARE ENCOUNTER:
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
                {enc.isCurrent ? "● [ACTIVE] " : "○ [HISTORICAL] "}
                {enc.type} — {enc.date} ({enc.location}) · {enc.status}
              </option>
            ))}
          </select>
        </div>

        {isHistorical ? (
          <span className="hmis-encounter-pill hmis-encounter-historical" title="Past encounter. Operational records are locked to read-only.">
            🔒 READ-ONLY HISTORICAL EPISODE
          </span>
        ) : (
          <span className="hmis-encounter-pill hmis-encounter-active" title="Active clinical episode.">
            <span className="hmis-pulse-dot">●</span> ACTIVE ENCOUNTER ({movementStatus || "WAITING"})
          </span>
        )}
      </div>

      <div className="hmis-encounter-selector-right">
        {selected?.clinician ? (
          <span className="hmis-attending-text">
            <Clock className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
            Attending: <strong>{selected.clinician}</strong>
          </span>
        ) : (
          <span className="hmis-attending-text">
            <Clock className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
            Attending: <strong>Not assigned</strong>
          </span>
        )}
      </div>
    </div>
  );
};
