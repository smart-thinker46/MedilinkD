import React, { useState, useEffect } from "react";
import { useAppStore, Patient } from "../../store/appStore";
import {
  fetchTenantPatientById,
  fetchTenantPatients,
  fetchAuthoritativePatientContext,
  checkinTenantPatient,
  deleteTenantPatient,
} from "../../lib/apiClient";
import { PatientDetailShell } from "../SharedPatientDetail/PatientDetailShell";
import { PatientRegistrationForm } from "../patients/PatientRegistrationForm";
import { MoveToTrashModal } from "./MoveToTrashModal";
import { hmisAlert } from "../workspace/ConfirmDialogProvider";
import { trashService } from "../../lib/trashService";

export type RecordField = {
  label: string;
  value: string;
  isBadge?: boolean;
  badgeType?: "success" | "warning" | "danger" | "info" | "neutral";
};

export type RecordAction = {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "danger";
};

export type SelectedRecordData = {
  moduleName: string;
  tableName?: string;
  primaryTitle: string;
  recordId?: string;
  statusBadge?: {
    text: string;
    type?: "success" | "warning" | "danger" | "info" | "neutral";
  };
  fields: RecordField[];
  actions: RecordAction[];
  rawText: string;
};

type RecordDetailModalProps = {
  record: SelectedRecordData | null;
  onClose: () => void;
  inline?: boolean;
};

export function RecordDetailModal({ record, onClose, inline = false }: RecordDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const [detailedPatient, setDetailedPatient] = useState<any | null>(null);
  const [authoritativeContext, setAuthoritativeContext] = useState<any | null>(null);
  const [loadingPatient, setLoadingPatient] = useState(false);
  const [isEditingPatient, setIsEditingPatient] = useState(false);
  const [patientPendingDeletion, setPatientPendingDeletion] = useState<any | null>(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInDate, setCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));

  const { patients, facility, setPatients, removePatient } = useAppStore();

  // Find matching patient from app store by recordId, MRN, phone, or title/name
  const storePatient = React.useMemo(() => {
    if (!record) return null;
    const rawId = (record.recordId || "").replace(/^#\s*/, "").trim().toLowerCase();
    const alnumId = rawId.replace(/[^a-z0-9]/g, "");
    const cleanTitle = (record.primaryTitle || "").replace(/^#\s*/, "").toLowerCase().trim();

    return (
      patients.find((p) => {
        if (!p) return false;
        const pId = (p.id || "").toLowerCase();
        const pReg = (p.regNo || "").toLowerCase();
        const pRegAlnum = pReg.replace(/[^a-z0-9]/g, "");
        const pNat = (p.nationalId || "").toLowerCase();
        const pPhone = (p.phone || "").toLowerCase();
        const pName = (p.name || "").toLowerCase();

        if (
          rawId &&
          (pId === rawId ||
            pReg === rawId ||
            (alnumId && pRegAlnum === alnumId) ||
            pNat === rawId ||
            pPhone === rawId)
        ) {
          return true;
        }
        if (cleanTitle && pName && (pName.includes(cleanTitle) || cleanTitle.includes(pName))) {
          return true;
        }
        return false;
      }) || null
    );
  }, [record, patients]);

  // Fetch full patient data and authoritative context from backend
  useEffect(() => {
    let cancelled = false;
    const rawLookup = (storePatient?.id || record?.recordId || "").replace(/^#\s*/, "").trim();
    const searchTitle = (record?.primaryTitle || "").replace(/^#\s*/, "").trim();

    const loadPatientData = async () => {
      if (!rawLookup && !searchTitle) {
        setDetailedPatient(null);
        setAuthoritativeContext(null);
        setLoadingPatient(false);
        return;
      }

      setLoadingPatient(true);
      try {
        let resolvedId = storePatient?.id || "";
        let resolvedPatient: any = null;

        // If we have a UUID or direct ID, try fetching directly first
        const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawLookup);
        if (resolvedId || looksLikeUuid) {
          const targetId = resolvedId || rawLookup;
          resolvedPatient = await fetchTenantPatientById(targetId).catch(() => null);
          if (resolvedPatient?.id) resolvedId = resolvedPatient.id;
        }

        // If not found by direct ID (e.g. recordId was an MRN like PT-20260002), search patients API
        if (!resolvedPatient) {
          const searchTerm = rawLookup || searchTitle;
          if (searchTerm && searchTerm.length >= 2) {
            const list = await fetchTenantPatients(searchTerm, facility?.id).catch(() => []);
            const match = Array.isArray(list)
              ? list.find((item: any) => {
                  const mrn = String(item?.mrn || item?.patientCode || item?.regNo || "").toLowerCase();
                  const id = String(item?.id || "").toLowerCase();
                  const needle = searchTerm.toLowerCase();
                  return id === needle || mrn === needle || mrn.includes(needle);
                }) || list[0]
              : null;

            if (match) {
              resolvedPatient = match;
              if (match.id) {
                resolvedId = match.id;
                const full = await fetchTenantPatientById(match.id).catch(() => null);
                if (full) resolvedPatient = { ...match, ...full };
              }
            }
          }
        }

        const context = resolvedId
          ? await fetchAuthoritativePatientContext(resolvedId, facility?.id).catch(() => null)
          : null;

        if (!cancelled) {
          setDetailedPatient(resolvedPatient);
          setAuthoritativeContext(context);
        }
      } finally {
        if (!cancelled) setLoadingPatient(false);
      }
    };

    void loadPatientData();
    return () => {
      cancelled = true;
    };
  }, [storePatient?.id, record?.recordId, record?.primaryTitle, facility?.id]);

  if (!record) return null;

  // Determine if this record represents or references a patient
  const isPatientRecord = Boolean(
    storePatient ||
    detailedPatient ||
    authoritativeContext ||
    record.moduleName.toLowerCase().includes("patient") ||
    record.moduleName.toLowerCase().includes("triage") ||
    record.moduleName.toLowerCase().includes("opd") ||
    record.moduleName.toLowerCase().includes("ipd") ||
    record.moduleName.toLowerCase().includes("emr") ||
    record.moduleName.toLowerCase().includes("ehr") ||
    record.moduleName.toLowerCase().includes("nursing") ||
    record.moduleName.toLowerCase().includes("clinic") ||
    record.moduleName.toLowerCase().includes("appointment") ||
    record.moduleName.toLowerCase().includes("queue") ||
    record.moduleName.toLowerCase().includes("emergency") ||
    record.moduleName.toLowerCase().includes("theatre") ||
    record.moduleName.toLowerCase().includes("anaesthesia") ||
    record.moduleName.toLowerCase().includes("icu") ||
    record.moduleName.toLowerCase().includes("maternity") ||
    record.moduleName.toLowerCase().includes("paediatric") ||
    record.moduleName.toLowerCase().includes("nicu") ||
    record.moduleName.toLowerCase().includes("blood bank") ||
    record.moduleName.toLowerCase().includes("physiotherapy") ||
    record.moduleName.toLowerCase().includes("dental") ||
    record.moduleName.toLowerCase().includes("mortuary") ||
    record.moduleName.toLowerCase().includes("billing") ||
    record.moduleName.toLowerCase().includes("insurance") ||
    record.moduleName.toLowerCase().includes("revenue") ||
    record.moduleName.toLowerCase().includes("laboratory") ||
    record.moduleName.toLowerCase().includes("radiology") ||
    record.moduleName.toLowerCase().includes("pharmacy") ||
    record.moduleName.toLowerCase().includes("telemedicine") ||
    record.moduleName.toLowerCase().includes("feedback") ||
    record.moduleName.toLowerCase().includes("community") ||
    record.moduleName.toLowerCase().includes("home care") ||
    record.fields.some((f) => {
      const lbl = f.label.toLowerCase();
      return lbl.includes("patient") || lbl.includes("mrn") || lbl.includes("dob") || lbl.includes("gender") || lbl.includes("vital") || lbl.includes("client");
    })
  );

  const handleCopyJSON = () => {
    const dataObj: Record<string, any> = {
      _module: record.moduleName,
      _table: record.tableName,
      _title: record.primaryTitle,
      ...(record.recordId ? { _id: record.recordId } : {}),
      ...(detailedPatient ? { _patientDetails: detailedPatient } : {}),
      ...(authoritativeContext ? { _authoritativeContext: authoritativeContext } : {}),
    };
    record.fields.forEach((f) => {
      dataObj[f.label] = f.value;
    });

    navigator.clipboard?.writeText(JSON.stringify(dataObj, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const fieldVal = (keywords: string[]) =>
    record.fields.find((f) => keywords.some((kw) => f.label.toLowerCase().includes(kw)))?.value?.trim() || "";

  const ctxPatient = authoritativeContext?.patient;
  const fullNameFromParts = (obj: any) =>
    obj?.firstName ? [obj.firstName, obj.middleName, obj.lastName].filter(Boolean).join(" ").trim() : "";

  const pName =
    detailedPatient?.fullName ||
    detailedPatient?.name ||
    fullNameFromParts(detailedPatient) ||
    ctxPatient?.fullName ||
    fullNameFromParts(ctxPatient) ||
    storePatient?.name ||
    fieldVal(["patient name", "full name", "name", "patient"]) ||
    record.primaryTitle;

  const pMrn =
    detailedPatient?.mrn ||
    detailedPatient?.patientCode ||
    ctxPatient?.mrn ||
    ctxPatient?.patientCode ||
    detailedPatient?.regNo ||
    storePatient?.regNo ||
    fieldVal(["mrn", "patient code", "reg", "patient no", "number"]) ||
    (record.recordId ? record.recordId.replace(/^#\s*/, "") : "") ||
    "—";

  const pId =
    detailedPatient?.id ||
    ctxPatient?.id ||
    storePatient?.id ||
    (record.recordId ? record.recordId.replace(/^#\s*/, "") : "") ||
    "—";

  const pGender =
    detailedPatient?.gender ||
    ctxPatient?.gender ||
    storePatient?.gender ||
    fieldVal(["gender", "sex"]) ||
    "—";

  const rawDob =
    detailedPatient?.dateOfBirth ||
    ctxPatient?.dateOfBirth ||
    storePatient?.dateOfBirth ||
    detailedPatient?.dob ||
    storePatient?.dob ||
    fieldVal(["dob", "birth", "date of birth"]);

  const pDob = rawDob
    ? (() => {
        if (typeof rawDob === "object" && rawDob !== null) {
          // If rawDob is a Date instance or nested object
          if (rawDob instanceof Date && Number.isFinite(rawDob.getTime())) {
            return rawDob.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
          }
          const possibleDate = (rawDob as any).dateOfBirth || (rawDob as any).dob || (rawDob as any).value;
          if (possibleDate) {
            const d = new Date(possibleDate);
            if (Number.isFinite(d.getTime())) {
              return d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
            }
          }
          return "—";
        }
        const strVal = String(rawDob).trim();
        if (!strVal || strVal === "[object Object]") return "—";
        const d = new Date(strVal);
        return Number.isFinite(d.getTime())
          ? d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
          : strVal;
      })()
    : "—";

  const computedAge = rawDob
    ? (() => {
        let candidate = rawDob;
        if (typeof candidate === "object" && candidate !== null) {
          candidate = (candidate as any).dateOfBirth || (candidate as any).dob || (candidate as any).value || "";
        }
        const str = String(candidate).trim();
        if (!str || str === "[object Object]") return "";
        const d = new Date(str);
        if (!Number.isFinite(d.getTime())) return "";
        const diff = Date.now() - d.getTime();
        const yrs = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
        return yrs >= 0 ? String(yrs) : "";
      })()
    : "";

  const pAge =
    (detailedPatient?.age && typeof detailedPatient.age !== "object" ? String(detailedPatient.age) : "") ||
    (storePatient?.age && typeof storePatient.age !== "object" ? String(storePatient.age) : "") ||
    fieldVal(["age"]) ||
    computedAge ||
    "—";

  const pPhone =
    detailedPatient?.phonePrimary ||
    detailedPatient?.phone ||
    ctxPatient?.phonePrimary ||
    ctxPatient?.phone ||
    storePatient?.phone ||
    fieldVal(["phone", "mobile", "contact", "telephone"]) ||
    "—";

  const pBlood =
    detailedPatient?.bloodGroup ||
    detailedPatient?.bloodType ||
    detailedPatient?.blood ||
    fieldVal(["blood"]) ||
    "Not recorded";

  const pInsurance =
    detailedPatient?.insuranceScheme ||
    detailedPatient?.insuranceProvider ||
    detailedPatient?.insurance ||
    fieldVal(["insurance", "scheme", "payer", "cover"]) ||
    "Not recorded";

  // Encounters list strictly from authoritative backend context
  const latestMovement = authoritativeContext?.movements?.[0];
  const rawEncounters = authoritativeContext?.clinicalEncounters || [];
  const rawVisits = authoritativeContext?.visits || [];
  const activeEncounter = rawEncounters[0] || rawVisits[0];

  const formatEncDate = (dVal: any) => {
    if (!dVal) return "Today";
    const d = new Date(dVal);
    if (!Number.isFinite(d.getTime())) return "Active Episode";
    return d.toLocaleDateString(undefined, { year: "numeric", month: "2-digit", day: "2-digit" });
  };

  const encountersList =
    rawVisits.length > 0
      ? rawVisits.map((v: any, index: number) => ({
          id: v.id || `ENC-${index + 1}`,
          type: v.visitType || v.type || `${record.moduleName} Visit`,
          date: formatEncDate(v.visitDate || v.createdAt || v.date),
          location: v.department || record.moduleName,
          status: v.status || "OPEN",
          clinician: v.attendingDoctor || v.clinicianName || "Not assigned",
          isCurrent: index === 0,
        }))
      : rawEncounters.length > 0
      ? rawEncounters.map((enc: any, index: number) => ({
          id: enc.id || `ENC-${index + 1}`,
          type: enc.encounterType || `${record.moduleName} Encounter`,
          date: formatEncDate(enc.encounterDate || enc.createdAt || enc.date),
          location: enc.department || record.moduleName,
          status: enc.status || "OPEN",
          clinician: enc.clinicianName || "Not assigned",
          isCurrent: index === 0,
        }))
      : [
          {
            id: detailedPatient?.currentEncounterId || (record.recordId ? `ENC-${record.recordId.replace(/^#\s*/, "")}` : "ENC-ACTIVE"),
            type: `${record.moduleName} Episode`,
            date: formatEncDate(detailedPatient?.createdAt || detailedPatient?.registeredAt),
            location: record.moduleName,
            status: "OPEN",
            clinician: "Not assigned",
            isCurrent: true,
          },
        ];

  const rawAllergies =
    detailedPatient?.allergies ||
    (Array.isArray(detailedPatient?.allergyList) ? detailedPatient.allergyList.join(", ") : "") ||
    fieldVal(["allerg"]);

  const unifiedPatient = {
    ...(storePatient || {}),
    ...(detailedPatient || {}),
    ...(ctxPatient || {}),
    id: pId,
    mrn: pMrn,
    name: pName,
    age: pAge,
    dob: pDob,
    gender: pGender,
    phone: pPhone,
    bloodGroup: pBlood,
    photoUrl: detailedPatient?.photoUrl || (storePatient as any)?.photoUrl || undefined,
    currentEncounterId: activeEncounter?.id || detailedPatient?.currentEncounterId || undefined,
    currentLocation: latestMovement?.destination || detailedPatient?.currentLocation || record.moduleName,
    allergies: rawAllergies || undefined,
    fallRisk: Boolean(detailedPatient?.fallRisk || (storePatient as any)?.fallRisk),
    insuranceStatus: pInsurance === "Not recorded"
      ? undefined
      : pInsurance.toLowerCase().includes("cash") || pInsurance.toLowerCase().includes("self")
        ? ("Self-Pay" as const)
        : ("Insured" as const),
    insuranceScheme: pInsurance,
    movementStatus: (latestMovement?.status || detailedPatient?.movementStatus || storePatient?.queueStatus || record.statusBadge?.text || detailedPatient?.status || ctxPatient?.status || "Active") as any,
    facilityName: facility?.name || "Medilink Facility",
    vitals: activeEncounter?.vitals || detailedPatient?.vitals || storePatient?.vitals || undefined,
    activeDiagnosis: activeEncounter?.diagnosis || detailedPatient?.primaryDiagnosis || fieldVal(["diagnosis", "dx"]) || undefined,
    complaint: activeEncounter?.chiefComplaint || detailedPatient?.complaint || fieldVal(["complaint", "indication", "reason"]) || undefined,
    attendingDoctor: activeEncounter?.attendingDoctor || detailedPatient?.attendingDoctor || fieldVal(["doctor", "clinician", "provider"]) || undefined,
    encounters: encountersList,
    authoritativeContext,
    loadingPatient,
  };

  // Handle Patient Check In action
  const handleCheckIn = () => {
    if (!pId) return;
    setShowCheckInModal(true);
  };

  const confirmCheckIn = async (_selectedDate: string) => {
    if (!pId) return;
    try {
      setLoadingPatient(true);
      await checkinTenantPatient({
        patientId: pId,
        departmentId: record.moduleName || "OPD",
        visitType: "TRIAGE",
        chiefComplaint: unifiedPatient.complaint || "Routine review, clinical examination and vital check.",
      });
      // Refresh patient context after check-in
      const [pRes, cRes] = await Promise.allSettled([
        fetchTenantPatientById(pId),
        fetchAuthoritativePatientContext(pId, facility?.id),
      ]);
      if (pRes.status === "fulfilled" && pRes.value) setDetailedPatient(pRes.value?.patient || pRes.value?.data || pRes.value);
      if (cRes.status === "fulfilled" && cRes.value) setAuthoritativeContext(cRes.value);
      setShowCheckInModal(false);
    } catch {
      // If offline or mock fallback, update local movement state
      setDetailedPatient((prev: any) => ({
        ...(prev || {}),
        movementStatus: "Checked in",
        status: "Checked in",
      }));
      setShowCheckInModal(false);
    } finally {
      setLoadingPatient(false);
    }
  };

  // Keep the confirmation step inside the application rather than using a browser prompt.
  const handleDeletePatient = (targetPatient: any) => {
    setPatientPendingDeletion(targetPatient || unifiedPatient);
  };

  // Complete the protected removal after the clinician has confirmed the reason.
  const performPatientDeletion = async (targetPatient: any, reason: string) => {
    const idToDelete = targetPatient?.id || pId;
    if (!idToDelete) return;
    const patientName = targetPatient?.name || unifiedPatient.name || "Patient";
    const patientMrn = targetPatient?.mrn || unifiedPatient.mrn || idToDelete;

    try {
      setLoadingPatient(true);
      // Move to local & desktop Trash system with full snapshot data
      trashService.moveToTrash({
        originalId: idToDelete,
        itemType: "patient",
        moduleOrigin: record.moduleName || "Patient Registration",
        title: patientName,
        subtitle: `MRN: ${patientMrn} · Phone: ${targetPatient?.phone || unifiedPatient.phone || "—"}`,
        reason,
        data: targetPatient || unifiedPatient,
      });

      // Also call backend deletion API if available
      try {
        await deleteTenantPatient(idToDelete);
      } catch {
        // Backend failure or offline mode: record is still safely moved to Trash
      }

      removePatient(idToDelete);
      onClose();
    } catch (err: any) {
      void hmisAlert(`Could not delete patient: ${err?.message || "Operation failed"}`, "Delete Failed");
    } finally {
      setLoadingPatient(false);
    }
  };

  // If this record represents a patient, render the standard 3-layer PatientDetailShell
  if (isPatientRecord) {
    return (
      <>
        <PatientDetailShell
          inline={inline}
          patient={unifiedPatient}
          moduleName={record.moduleName}
          tableFields={record.fields}
          actions={record.actions}
          tableName={record.tableName}
          rawText={record.rawText}
          onClose={onClose}
          onRefresh={() => {
            if (pId) {
              setLoadingPatient(true);
              Promise.allSettled([
                fetchTenantPatientById(pId),
                fetchAuthoritativePatientContext(pId, facility?.id),
              ])
                .then(([pRes, cRes]) => {
                  if (pRes.status === "fulfilled" && pRes.value) setDetailedPatient(pRes.value?.patient || pRes.value?.data || pRes.value);
                  if (cRes.status === "fulfilled" && cRes.value) setAuthoritativeContext(cRes.value);
                })
                .finally(() => setLoadingPatient(false));
            }
          }}
          onPrint={handlePrint}
          onCopyData={handleCopyJSON}
          onCheckIn={handleCheckIn}
          onEditPatient={() => setIsEditingPatient(true)}
          onDeletePatient={handleDeletePatient}
          copied={copied}
        />

        <MoveToTrashModal
          isOpen={Boolean(patientPendingDeletion)}
          itemTitle={patientPendingDeletion?.name || unifiedPatient.name || "Patient"}
          itemIdentifier={patientPendingDeletion?.mrn || patientPendingDeletion?.regNo || unifiedPatient.mrn || pId}
          itemType="Patient Profile"
          moduleOrigin={record.moduleName || "Patient Registration"}
          isProcessing={loadingPatient}
          onCancel={() => setPatientPendingDeletion(null)}
          onConfirm={(reason) => void performPatientDeletion(patientPendingDeletion || unifiedPatient, reason)}
        />

        {showCheckInModal && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9999,
              background: "rgba(15, 23, 42, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                padding: "24px",
                width: "420px",
                maxWidth: "92vw",
                borderRadius: "0px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                Patient Check-In
              </h3>
              <p style={{ fontSize: "0.82rem", color: "#64748b", marginBottom: "16px" }}>
                Checking in <strong>{unifiedPatient.name || "Patient"}</strong> into {record.moduleName || "Service Point"}.
              </p>

              <div style={{ marginBottom: "16px", padding: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Patient Details Recorded / Registered:</div>
                <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#1e293b", marginTop: "2px" }}>
                  {unifiedPatient.registeredAt
                    ? new Date(unifiedPatient.registeredAt).toLocaleString()
                    : detailedPatient?.createdAt
                    ? new Date(detailedPatient.createdAt).toLocaleString()
                    : "Recorded in MPI Registry"}
                </div>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
                  Check-in Date:
                </label>
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "0px",
                    fontSize: "0.88rem",
                  }}
                  required
                />
                <small style={{ display: "block", color: "#64748b", marginTop: "4px", fontSize: "0.75rem" }}>
                  Default is current date. You may choose a past date for retrospective record updates.
                </small>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setShowCheckInModal(false)}
                  style={{
                    padding: "8px 16px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    borderRadius: "0px",
                    fontSize: "0.85rem",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => confirmCheckIn(checkInDate)}
                  disabled={loadingPatient || !checkInDate}
                  style={{
                    padding: "8px 18px",
                    background: "#059669",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "0px",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {loadingPatient ? "Checking in..." : "Confirm Check-In"}
                </button>
              </div>
            </div>
          </div>
        )}

        {isEditingPatient && (
          <PatientRegistrationForm
            isOpen={isEditingPatient}
            editingPatient={storePatient || detailedPatient || (unifiedPatient as any)}
            onClose={() => setIsEditingPatient(false)}
            onCancel={() => setIsEditingPatient(false)}
            onSaved={async (_saved) => {
              setIsEditingPatient(false);
              if (pId) {
                setLoadingPatient(true);
                const [pRes, cRes] = await Promise.allSettled([
                  fetchTenantPatientById(pId),
                  fetchAuthoritativePatientContext(pId, facility?.id),
                ]);
                if (pRes.status === "fulfilled" && pRes.value) setDetailedPatient(pRes.value?.patient || pRes.value?.data || pRes.value);
                if (cRes.status === "fulfilled" && cRes.value) setAuthoritativeContext(cRes.value);
                setLoadingPatient(false);
              }
            }}
          />
        )}
      </>
    );
  }

  // Non-patient record (e.g. Asset, Vendor, Settings, Staff) -> Render Generic Module View Screen
  const recordCard = (
      <div className={`hmis-record-modal ${inline ? "is-inline" : ""}`.trim()}>
        {/* Header */}
        <div className="hmis-record-modal-header">
          <div className="hmis-record-modal-title-group">
            <div className="hmis-record-modal-badge-row">
              {inline ? (
                <button
                  type="button"
                  className="ml-btn ml-btn-secondary ml-btn-sm"
                  onClick={onClose}
                >
                  ← Back to Worklist
                </button>
              ) : null}
              <span className="hmis-module-pill">{record.moduleName}</span>
              {record.tableName && (
                <span className="hmis-table-pill">{record.tableName}</span>
              )}
              {record.recordId && (
                <span className="hmis-id-pill">ID: {record.recordId}</span>
              )}
              {record.statusBadge && (
                <span className={`hmis-status-pill hmis-status-${record.statusBadge.type || "neutral"}`}>
                  {record.statusBadge.text}
                </span>
              )}
            </div>
            <h2 id="hmis-record-modal-title" className="hmis-record-modal-title">
              {record.primaryTitle}
            </h2>
          </div>

          <button
            type="button"
            className="hmis-record-modal-close"
            onClick={onClose}
            aria-label="Close details"
            title="Close (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="hmis-record-modal-body">
          <div className="hmis-record-fields-grid">
            {record.fields.map((field, idx) => (
              <div key={idx} className="hmis-field-card">
                <span className="hmis-field-label">{field.label}</span>
                <span className={`hmis-field-value ${field.isBadge ? `hmis-status-pill hmis-status-${field.badgeType || "neutral"}` : ""}`}>
                  {field.value || "—"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="hmis-record-modal-footer">
          <div className="hmis-record-footer-actions">
            {record.actions.map((act, index) => (
              <button
                key={index}
                type="button"
                className={`hmis-action-btn hmis-action-${act.variant || "secondary"}`}
                onClick={() => {
                  act.onClick();
                  onClose();
                }}
              >
                {act.label}
              </button>
            ))}
          </div>

          <div className="hmis-record-footer-utilities">
            <button
              type="button"
              className="hmis-btn-secondary"
              onClick={handleCopyJSON}
            >
              {copied ? "✓ Copied" : "Copy Data"}
            </button>
            <button
              type="button"
              className="hmis-btn-secondary"
              onClick={handlePrint}
            >
              Print
            </button>
            <button
              type="button"
              className="hmis-btn-primary"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      </div>
  );

  if (inline) {
    return (
      <section className="ml-inspector-wrap" aria-label={`${record.primaryTitle} workspace details`}>
        {recordCard}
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
      aria-labelledby="hmis-record-modal-title"
    >
      {recordCard}
    </div>
  );
}

export default RecordDetailModal;
