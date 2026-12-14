import React, { useState } from "react";
import { PatientHeader } from "./PatientHeader";
import { SharedPatientContext } from "./SharedPatientContext";
import { ModulePatientWorkspace } from "./ModulePatientWorkspace";
import { PatientEncounterSelector } from "./PatientEncounterSelector";
import { RecordField, RecordAction } from "../layout/RecordDetailModal";

export interface PatientDetailShellProps {
  patient: any;
  moduleName: string;
  tableFields: RecordField[];
  actions: RecordAction[];
  tableName?: string;
  rawText?: string;
  onClose: () => void;
  onRefresh?: () => void;
  onPrint?: () => void;
  onCopyData?: () => void;
  onCheckIn?: () => void;
  onEditPatient?: (patient: any) => void;
  onDeletePatient?: (patient: any) => void;
  copied?: boolean;
  inline?: boolean;
}

export const PatientDetailShell: React.FC<PatientDetailShellProps> = ({
  patient,
  moduleName,
  tableFields,
  actions,
  tableName,
  rawText,
  onClose,
  onRefresh,
  onPrint: _onPrint,
  onCopyData: _onCopyData,
  onCheckIn,
  onEditPatient,
  onDeletePatient,
  copied: _copied,
  inline = false,
}) => {
  const [selectedEncounterId, setSelectedEncounterId] = useState<string>(
    patient.currentEncounterId || patient.encounters?.[0]?.id || "ENC-CURRENT"
  );

  const innerShell = (
    <div className={`hmis-record-modal hmis-patient-detail-shell ${inline ? "is-inline" : ""}`.trim()}>
      {/* ONLY THE TOPBAR IS STICKY */}
      <div className="hmis-patient-shell-sticky-top">
        <PatientHeader
          patient={patient}
          moduleName={moduleName}
          onClose={onClose}
          onRefresh={onRefresh}
          onCheckIn={onCheckIn}
        />
      </div>

      {/* FULLY SCROLLABLE WORKSPACE: Header cards, encounter bar, context cards, tabs & content */}
      <div className="hmis-patient-shell-body">
        {/* Encounter Selection & Historical Context Bar */}
        {patient.encounters && patient.encounters.length > 0 && (
          <PatientEncounterSelector
            encounters={patient.encounters}
            selectedEncounterId={selectedEncounterId}
            onSelectEncounter={setSelectedEncounterId}
            movementStatus={patient.movementStatus}
          />
        )}

        {/* LAYER 2: Shared Patient Context — relevant clinical vitals, dx, insurance & timeline */}
        <SharedPatientContext
          patient={patient}
          currentModule={moduleName}
        />

        {/* LAYER 3: Module-Specific Workspace */}
        <ModulePatientWorkspace
          moduleName={moduleName}
          patient={patient}
          tableFields={tableFields}
          actions={actions}
          tableName={tableName}
          rawText={rawText}
          onCheckIn={onCheckIn}
          onEditPatient={onEditPatient}
          onDeletePatient={onDeletePatient}
          onClose={onClose}
        />
      </div>
    </div>
  );

  if (inline) {
    return (
      <section className="ml-inspector-wrap" aria-label={`${patient.name || "Patient"} workspace details`}>
        {innerShell}
      </section>
    );
  }

  return (
    <div
      className="hmis-record-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hmis-patient-detail-title"
    >
      {innerShell}
    </div>
  );
};
export default PatientDetailShell;
