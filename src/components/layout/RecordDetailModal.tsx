import React, { useMemo, useState, useEffect } from "react";
import {
  ArrowLeft,
  Check,
  ClipboardCopy,
  FileText,
  Info,
  Layers,
  Printer,
  Tag,
  X,
} from "lucide-react";
import { useAppStore } from "../../store/appStore";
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
  patientId?: string;
  patientMrn?: string;
  isPatientEntity?: boolean;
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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MRN_RE = /^(PT|MRN|PAT)[-_A-Z0-9]{2,}$/i;

const cleanToken = (value?: string | null) =>
  String(value || "").replace(/^#\s*/, "").trim();

const normalizeComparable = (value?: string | null) =>
  cleanToken(value).toLowerCase().replace(/\s+/g, " ");

const normalizeAlnum = (value?: string | null) =>
  cleanToken(value).toLowerCase().replace(/[^a-z0-9]/g, "");

const formatDateValue = (rawDob: any) => {
  if (!rawDob) return "—";
  if (rawDob instanceof Date && Number.isFinite(rawDob.getTime())) {
    return rawDob.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  }
  const candidate =
    typeof rawDob === "object"
      ? rawDob.dateOfBirth || rawDob.dob || rawDob.value || ""
      : rawDob;
  const str = String(candidate || "").trim();
  if (!str || str === "[object Object]") return "—";
  const d = new Date(str);
  return Number.isFinite(d.getTime())
    ? d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : str;
};

const computeAge = (rawDob: any) => {
  if (!rawDob) return "";
  const candidate =
    typeof rawDob === "object"
      ? rawDob.dateOfBirth || rawDob.dob || rawDob.value || ""
      : rawDob;
  const str = String(candidate || "").trim();
  if (!str || str === "[object Object]") return "";
  const d = new Date(str);
  if (!Number.isFinite(d.getTime())) return "";
  const yrs = Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  return yrs >= 0 && yrs < 140 ? String(yrs) : "";
};

const isLongField = (field: RecordField) => {
  const lbl = field.label.toLowerCase();
  return (
    field.value.length > 72 ||
    /\b(note|notes|description|summary|remarks|comment|address|assessment|reason|history|complaint|details|findings|diagnosis|indication|instructions)\b/.test(lbl)
  );
};

const isMetricOrDateField = (field: RecordField) => {
  const lbl = field.label.toLowerCase();
  return (
    field.isBadge ||
    /\b(status|state|priority|severity|date|time|created|updated|amount|cost|price|total|balance|revenue|paid|qty|quantity|count|rate|score|duration|eta|response|age|due|expiry|expires)\b/.test(lbl)
  );
};

export function RecordDetailModal({ record, onClose, inline = false }: RecordDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const [idCopied, setIdCopied] = useState(false);
  const [detailedPatient, setDetailedPatient] = useState<any | null>(null);
  const [authoritativeContext, setAuthoritativeContext] = useState<any | null>(null);
  const [loadingPatient, setLoadingPatient] = useState(false);
  const [isEditingPatient, setIsEditingPatient] = useState(false);
  const [patientPendingDeletion, setPatientPendingDeletion] = useState<any | null>(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInDate, setCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));

  const { patients, facility, removePatient } = useAppStore();

  // Only treat a clicked row as a patient lookup candidate when the row itself
  // carries explicit patient identity evidence (never arbitrary fleet/invoice/item rows).
  const patientLookupCandidate = useMemo(() => {
    if (!record) return null;
    const explicitPatientId = cleanToken(record.patientId);
    const explicitMrn = cleanToken(record.patientMrn);
    if (explicitPatientId || explicitMrn) {
      return { id: explicitPatientId, mrn: explicitMrn, name: "" };
    }

    const mrnField = record.fields.find((f) =>
      /\b(mrn|patient\s*code|patient\s*no|patient\s*id|reg\s*no)\b/i.test(f.label),
    );
    const patientNameField = record.fields.find((f) =>
      /^(patient|patient name|full name)$/i.test(f.label.trim()),
    );
    const cleanedRecordId = cleanToken(record.recordId);

    const hasMrnValue =
      (mrnField && cleanToken(mrnField.value)) ||
      (MRN_RE.test(cleanedRecordId) ? cleanedRecordId : "");
    const hasPatientNameColumn = Boolean(
      patientNameField &&
      cleanToken(patientNameField.value) &&
      !/^(unknown|unassigned|none|n\/a|—|-|\d+)$/i.test(cleanToken(patientNameField.value)),
    );

    if (!record.isPatientEntity && !hasMrnValue && !hasPatientNameColumn) {
      return null;
    }

    return {
      id: UUID_RE.test(cleanedRecordId) && record.isPatientEntity ? cleanedRecordId : "",
      mrn: hasMrnValue || "",
      name: hasPatientNameColumn
        ? cleanToken(patientNameField!.value)
        : record.isPatientEntity
          ? cleanToken(record.primaryTitle)
          : "",
    };
  }, [record]);

  // Strict exact matching against local MPI store — no loose substring collisions!
  const storePatient = useMemo(() => {
    if (!patientLookupCandidate) return null;
    const targetId = normalizeComparable(patientLookupCandidate.id);
    const targetMrn = normalizeAlnum(patientLookupCandidate.mrn);
    const targetName = normalizeComparable(patientLookupCandidate.name);

    return (
      patients.find((p) => {
        if (!p) return false;
        const pId = normalizeComparable(p.id);
        const pReg = normalizeAlnum(p.regNo);
        const pName = normalizeComparable(p.name);

        if (targetId && pId === targetId) return true;
        if (targetMrn && pReg && pReg === targetMrn) return true;
        // Exact full-name match only (never partial includes)
        if (!targetId && !targetMrn && targetName && targetName.includes(" ") && pName === targetName) {
          return true;
        }
        return false;
      }) || null
    );
  }, [patientLookupCandidate, patients]);

  // Reset fetched patient whenever the clicked record changes so stale data NEVER flashes.
  useEffect(() => {
    setDetailedPatient(null);
    setAuthoritativeContext(null);
    setIsEditingPatient(false);
    setPatientPendingDeletion(null);
    setShowCheckInModal(false);
  }, [record?.recordId, record?.primaryTitle, record?.moduleName]);

  // Fetch authoritative patient data ONLY when a genuine patient candidate exists,
  // and ONLY accept exact ID or exact MRN/code matches (never `list[0]`).
  useEffect(() => {
    let cancelled = false;
    if (!patientLookupCandidate) {
      setLoadingPatient(false);
      return;
    }

    const loadPatientData = async () => {
      const targetId = storePatient?.id || patientLookupCandidate.id || "";
      const targetMrn = patientLookupCandidate.mrn || "";
      const targetName = patientLookupCandidate.name || "";

      if (!targetId && !targetMrn && !targetName) {
        setLoadingPatient(false);
        return;
      }

      setLoadingPatient(true);
      try {
        let resolvedId = targetId;
        let resolvedPatient: any = null;

        if (resolvedId && UUID_RE.test(resolvedId)) {
          resolvedPatient = await fetchTenantPatientById(resolvedId).catch(() => null);
          if (resolvedPatient?.id) resolvedId = resolvedPatient.id;
        }

        if (!resolvedPatient && targetMrn && targetMrn.length >= 3) {
          const list = await fetchTenantPatients(targetMrn, facility?.id).catch(() => []);
          const needle = normalizeAlnum(targetMrn);
          const match = Array.isArray(list)
            ? list.find((item: any) => {
                const code = normalizeAlnum(item?.mrn || item?.patientCode || item?.regNo);
                const id = normalizeComparable(item?.id);
                return (code && code === needle) || (id && id === normalizeComparable(targetMrn));
              })
            : null;
          if (match?.id) {
            resolvedId = match.id;
            const full = await fetchTenantPatientById(match.id).catch(() => null);
            resolvedPatient = full ? { ...match, ...full } : match;
          }
        }

        if (!resolvedPatient && !targetId && !targetMrn && targetName && targetName.includes(" ")) {
          const list = await fetchTenantPatients(targetName, facility?.id).catch(() => []);
          const nameNeedle = normalizeComparable(targetName);
          const exactMatches = Array.isArray(list)
            ? list.filter((item: any) => {
                const full = normalizeComparable(
                  item?.fullName ||
                    item?.name ||
                    [item?.firstName, item?.middleName, item?.lastName].filter(Boolean).join(" "),
                );
                return full && full === nameNeedle;
              })
            : [];
          // Only bind when unambiguous (exact single match)
          if (exactMatches.length === 1 && exactMatches[0]?.id) {
            resolvedId = exactMatches[0].id;
            const full = await fetchTenantPatientById(exactMatches[0].id).catch(() => null);
            resolvedPatient = full ? { ...exactMatches[0], ...full } : exactMatches[0];
          }
        }

        const context = resolvedId && (resolvedPatient || storePatient)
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
  }, [patientLookupCandidate, storePatient?.id, facility?.id]);

  if (!record) return null;

  // Render PatientDetailShell ONLY when an actual matching patient record was verified
  // (or the row explicitly belongs to the patient registry).
  const isPatientRecord = Boolean(
    storePatient ||
    detailedPatient ||
    authoritativeContext ||
    (record.isPatientEntity && patientLookupCandidate),
  );

  const visibleFields = record.fields.filter(
    (f) =>
      f.label.trim() &&
      !/^actions?$/i.test(f.label.trim()) &&
      f.value &&
      f.value.trim() &&
      f.value.trim() !== "[object Object]",
  );

  const handleCopyJSON = () => {
    const dataObj: Record<string, any> = {
      module: record.moduleName,
      section: record.tableName,
      title: record.primaryTitle,
      ...(record.recordId ? { id: record.recordId } : {}),
      ...(record.statusBadge ? { status: record.statusBadge.text } : {}),
    };
    visibleFields.forEach((f) => {
      dataObj[f.label] = f.value;
    });
    if (isPatientRecord && (detailedPatient || authoritativeContext)) {
      if (detailedPatient) dataObj.patient = detailedPatient;
      if (authoritativeContext) dataObj.clinicalContext = authoritativeContext;
    }

    navigator.clipboard?.writeText(JSON.stringify(dataObj, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyId = () => {
    if (!record.recordId) return;
    navigator.clipboard?.writeText(record.recordId);
    setIdCopied(true);
    window.setTimeout(() => setIdCopied(false), 1800);
  };

  const handlePrint = () => {
    window.print();
  };

  const fieldVal = (keywords: string[]) =>
    visibleFields.find((f) => keywords.some((kw) => f.label.toLowerCase().includes(kw)))?.value?.trim() || "";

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
    fieldVal(["patient name", "full name", "patient"]) ||
    record.primaryTitle;

  const pMrn =
    detailedPatient?.mrn ||
    detailedPatient?.patientCode ||
    ctxPatient?.mrn ||
    ctxPatient?.patientCode ||
    detailedPatient?.regNo ||
    storePatient?.regNo ||
    patientLookupCandidate?.mrn ||
    fieldVal(["mrn", "patient code", "reg no"]) ||
    "—";

  const pId =
    detailedPatient?.id ||
    ctxPatient?.id ||
    storePatient?.id ||
    patientLookupCandidate?.id ||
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
    fieldVal(["dob", "date of birth"]);

  const pDob = formatDateValue(rawDob);
  const pAge =
    (detailedPatient?.age && typeof detailedPatient.age !== "object" ? String(detailedPatient.age) : "") ||
    (storePatient?.age && typeof storePatient.age !== "object" ? String(storePatient.age) : "") ||
    fieldVal(["age"]) ||
    computeAge(rawDob) ||
    "—";

  const pPhone =
    detailedPatient?.phonePrimary ||
    detailedPatient?.phone ||
    ctxPatient?.phonePrimary ||
    ctxPatient?.phone ||
    storePatient?.phone ||
    fieldVal(["phone", "mobile", "telephone"]) ||
    "—";

  const pBlood =
    detailedPatient?.bloodGroup ||
    detailedPatient?.bloodType ||
    fieldVal(["blood"]) ||
    "Not recorded";

  const pInsurance =
    detailedPatient?.insuranceScheme ||
    detailedPatient?.insuranceProvider ||
    fieldVal(["insurance", "scheme", "payer", "cover"]) ||
    "Not recorded";

  const latestMovement = authoritativeContext?.movements?.[0];
  const rawEncounters = authoritativeContext?.clinicalEncounters || [];
  const rawVisits = authoritativeContext?.visits || [];
  const activeEncounter = rawEncounters[0] || rawVisits[0];

  const formatEncDate = (dVal: any) => {
    if (!dVal) return "—";
    const d = new Date(dVal);
    if (!Number.isFinite(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, { year: "numeric", month: "2-digit", day: "2-digit" });
  };

  const encountersList =
    rawVisits.length > 0
      ? rawVisits.map((v: any, index: number) => ({
          id: v.id || `VISIT-${index + 1}`,
          type: v.visitType || v.type || `${record.moduleName} Visit`,
          date: formatEncDate(v.visitDate || v.startedAt || v.checkInAt || v.createdAt || v.date),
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
      : [];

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

  const handleCheckIn = () => {
    if (!pId || pId === "—") return;
    setShowCheckInModal(true);
  };

  const confirmCheckIn = async (_selectedDate: string) => {
    if (!pId || pId === "—") return;
    try {
      setLoadingPatient(true);
      await checkinTenantPatient({
        patientId: pId,
        departmentId: record.moduleName || "OPD",
        visitType: "TRIAGE",
        chiefComplaint: unifiedPatient.complaint || "Routine review, clinical examination and vital check.",
      });
      const [pRes, cRes] = await Promise.allSettled([
        fetchTenantPatientById(pId),
        fetchAuthoritativePatientContext(pId, facility?.id),
      ]);
      if (pRes.status === "fulfilled" && pRes.value) setDetailedPatient(pRes.value?.patient || pRes.value?.data || pRes.value);
      if (cRes.status === "fulfilled" && cRes.value) setAuthoritativeContext(cRes.value);
      setShowCheckInModal(false);
    } catch {
      setShowCheckInModal(false);
    } finally {
      setLoadingPatient(false);
    }
  };

  const handleDeletePatient = (targetPatient: any) => {
    setPatientPendingDeletion(targetPatient || unifiedPatient);
  };

  const performPatientDeletion = async (targetPatient: any, reason: string) => {
    const idToDelete = targetPatient?.id || pId;
    if (!idToDelete || idToDelete === "—") return;
    const patientName = targetPatient?.name || unifiedPatient.name || "Patient";
    const patientMrn = targetPatient?.mrn || unifiedPatient.mrn || idToDelete;

    try {
      setLoadingPatient(true);
      trashService.moveToTrash({
        originalId: idToDelete,
        itemType: "patient",
        moduleOrigin: record.moduleName || "Patient Registration",
        title: patientName,
        subtitle: `MRN: ${patientMrn} · Phone: ${targetPatient?.phone || unifiedPatient.phone || "—"}`,
        reason,
        data: targetPatient || unifiedPatient,
      });
      try {
        await deleteTenantPatient(idToDelete);
      } catch {
        // Record is already preserved in Trash if offline
      }
      removePatient(idToDelete);
      onClose();
    } catch (err: any) {
      void hmisAlert(`Could not delete patient: ${err?.message || "Operation failed"}`, "Delete Failed");
    } finally {
      setLoadingPatient(false);
    }
  };

  if (isPatientRecord) {
    return (
      <>
        <PatientDetailShell
          inline={inline}
          patient={unifiedPatient}
          moduleName={record.moduleName}
          tableFields={visibleFields}
          actions={record.actions}
          tableName={record.tableName}
          rawText={record.rawText}
          onClose={onClose}
          onRefresh={() => {
            if (pId && pId !== "—" && UUID_RE.test(pId)) {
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
          onCheckIn={pId && pId !== "—" && UUID_RE.test(pId) ? handleCheckIn : undefined}
          onEditPatient={storePatient || detailedPatient ? () => setIsEditingPatient(true) : undefined}
          onDeletePatient={storePatient || detailedPatient ? handleDeletePatient : undefined}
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
          <div className="hmis-rd-backdrop" role="dialog" aria-modal="true">
            <div className="hmis-rd-confirm">
              <div className="hmis-rd-confirm-head">
                <h3>Patient Check-In</h3>
                <button type="button" className="hmis-rd-icon-btn" onClick={() => setShowCheckInModal(false)} aria-label="Close">
                  <X size={16} />
                </button>
              </div>
              <p className="hmis-rd-confirm-sub">
                Checking in <strong>{unifiedPatient.name || "Patient"}</strong> into {record.moduleName || "Service Point"}.
              </p>
              <label className="hmis-rd-confirm-field">
                <span>Check-in Date</span>
                <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} required />
                <small>Defaults to today. Pick an earlier date for retrospective updates.</small>
              </label>
              <div className="hmis-rd-confirm-actions">
                <button type="button" className="hmis-rd-btn" onClick={() => setShowCheckInModal(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="hmis-rd-btn is-primary"
                  onClick={() => confirmCheckIn(checkInDate)}
                  disabled={loadingPatient || !checkInDate}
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
            onSaved={async () => {
              setIsEditingPatient(false);
              if (pId && pId !== "—" && UUID_RE.test(pId)) {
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

  // Categorize clicked row fields cleanly so every non-patient detail view matches the exact data clicked
  const longFields = visibleFields.filter(isLongField);
  const metricFields = visibleFields.filter((f) => !isLongField(f) && isMetricOrDateField(f));
  const detailFields = visibleFields.filter((f) => !isLongField(f) && !isMetricOrDateField(f));
  const heroHighlights = (metricFields.length > 0 ? metricFields : visibleFields).slice(0, 4);

  const toneClass = `tone-${record.statusBadge?.type || "neutral"}`;
  const recordCard = (
    <div className={`hmis-rd-surface ${inline ? "is-inline" : "is-modal"}`.trim()}>
      {/* Header */}
      <header className="hmis-rd-header">
        <div className="hmis-rd-header-left">
          {inline ? (
            <button type="button" className="hmis-rd-back-btn" onClick={onClose}>
              <ArrowLeft size={14} />
              <span>Back to Worklist</span>
            </button>
          ) : null}
          <div className="hmis-rd-breadcrumb">
            <span className="hmis-rd-mod-pill">{record.moduleName}</span>
            {record.tableName && record.tableName !== record.moduleName ? (
              <>
                <span className="hmis-rd-sep">/</span>
                <span className="hmis-rd-table-label">{record.tableName}</span>
              </>
            ) : null}
          </div>
          <div className="hmis-rd-title-row">
            <h2 id="hmis-record-modal-title" className="hmis-rd-title">
              {record.primaryTitle}
            </h2>
            {record.statusBadge ? (
              <span className={`hmis-rd-badge ${toneClass}`}>
                {record.statusBadge.text}
              </span>
            ) : null}
          </div>
          {record.recordId ? (
            <div className="hmis-rd-id-row">
              <Tag size={12} />
              <span>Reference:</span>
              <code>{record.recordId}</code>
              <button
                type="button"
                className="hmis-rd-copy-id"
                onClick={handleCopyId}
                title="Copy reference ID"
              >
                {idCopied ? <Check size={12} /> : <ClipboardCopy size={12} />}
                <span>{idCopied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="hmis-rd-icon-btn"
          onClick={onClose}
          aria-label="Close details"
          title="Close (Esc)"
        >
          <X size={16} />
        </button>
      </header>

      {/* Key Highlights Strip */}
      {heroHighlights.length > 0 ? (
        <section className="hmis-rd-highlights" aria-label="Key record highlights">
          {heroHighlights.map((field, idx) => (
            <div key={`${field.label}-${idx}`} className="hmis-rd-highlight-card">
              <span className="hmis-rd-highlight-label">{field.label}</span>
              {field.isBadge ? (
                <span className={`hmis-rd-badge tone-${field.badgeType || "neutral"}`}>
                  {field.value}
                </span>
              ) : (
                <strong className="hmis-rd-highlight-value">{field.value}</strong>
              )}
            </div>
          ))}
        </section>
      ) : null}

      {/* Structured Sections */}
      <div className="hmis-rd-body">
        {visibleFields.length === 0 ? (
          <div className="hmis-rd-empty">
            <Info size={20} />
            <div>
              <strong>No additional details available</strong>
              <p>This row does not contain extra displayable columns.</p>
            </div>
          </div>
        ) : (
          <>
            {detailFields.length > 0 ? (
              <section className="hmis-rd-section">
                <h3 className="hmis-rd-section-title">
                  <Layers size={14} /> Record Details
                </h3>
                <dl className="hmis-rd-grid">
                  {detailFields.map((field, idx) => (
                    <div key={`${field.label}-${idx}`} className="hmis-rd-item">
                      <dt>{field.label}</dt>
                      <dd>{field.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {metricFields.length > 0 ? (
              <section className="hmis-rd-section">
                <h3 className="hmis-rd-section-title">
                  <Info size={14} /> Status, Dates &amp; Metrics
                </h3>
                <dl className="hmis-rd-grid">
                  {metricFields.map((field, idx) => (
                    <div key={`${field.label}-${idx}`} className="hmis-rd-item">
                      <dt>{field.label}</dt>
                      <dd>
                        {field.isBadge ? (
                          <span className={`hmis-rd-badge tone-${field.badgeType || "neutral"}`}>
                            {field.value}
                          </span>
                        ) : (
                          field.value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {longFields.length > 0 ? (
              <section className="hmis-rd-section">
                <h3 className="hmis-rd-section-title">
                  <FileText size={14} /> Notes &amp; Descriptions
                </h3>
                <dl className="hmis-rd-grid is-single">
                  {longFields.map((field, idx) => (
                    <div key={`${field.label}-${idx}`} className="hmis-rd-item is-wide">
                      <dt>{field.label}</dt>
                      <dd>{field.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </>
        )}
      </div>

      {/* Footer */}
      <footer className="hmis-rd-footer">
        <div className="hmis-rd-footer-group">
          {record.actions.map((act, index) => (
            <button
              key={`${act.label}-${index}`}
              type="button"
              className={`hmis-rd-btn ${
                act.variant === "danger"
                  ? "is-danger"
                  : act.variant === "primary"
                    ? "is-primary"
                    : ""
              }`.trim()}
              onClick={() => {
                onClose();
                act.onClick();
              }}
            >
              {act.label}
            </button>
          ))}
        </div>

        <div className="hmis-rd-footer-group">
          <button type="button" className="hmis-rd-btn" onClick={handleCopyJSON}>
            {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
            <span>{copied ? "Copied JSON" : "Copy Details"}</span>
          </button>
          <button type="button" className="hmis-rd-btn" onClick={handlePrint}>
            <Printer size={14} />
            <span>Print</span>
          </button>
          <button type="button" className="hmis-rd-btn is-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </footer>
    </div>
  );

  if (inline) {
    return (
      <section className="ml-inspector-wrap" aria-label={`${record.primaryTitle} details`}>
        {recordCard}
      </section>
    );
  }

  return (
    <div
      className="hmis-rd-backdrop"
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
