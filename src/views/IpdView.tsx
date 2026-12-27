import React, { useEffect, useMemo, useRef, useState } from "react";
import { SimpleModulePlaceholder } from "../components/layout/SimpleModulePlaceholder";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { api } from "../lib/api";
import { navigateToPath } from "../lib/navigation";
import { useLiveRefresh } from "../lib/liveRefresh";
import { ArrowLeft, BedDouble, Activity, ClipboardList, Layers } from "lucide-react";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";
import { IpdWorkflowFormsModal, type IpdModal } from "../components/ipd/IpdWorkflowFormsModal";

const ipdQueueDestinations = [
  { label: "Nursing", departmentId: "NURSING", queueType: "NURSING", tokenPrefix: "NUR" },
  { label: "ICU", departmentId: "ICU", queueType: "ICU", tokenPrefix: "ICU" },
  { label: "Emergency", departmentId: "EMERGENCY", queueType: "EMERGENCY", tokenPrefix: "ER" },
  { label: "Operating Theatre", departmentId: "THEATRE", queueType: "THEATRE", tokenPrefix: "OT" },
  { label: "Pharmacy", departmentId: "PHARMACY", queueType: "PHARMACY", tokenPrefix: "PHR" },
];

const defaultAdmissionForm = {
  admissionType: "ELECTIVE",
  admissionSource: "OPD",
  admissionSeverity: "ROUTINE",
  requiredCareLevel: "GENERAL_WARD",
  admittingClinician: "",
  initialDiagnosis: "",
  admissionReason: "",
  allergies: "",
  insuranceScheme: "",
  insurancePreAuth: "",
  authorizationStatus: "PENDING",
  expectedLengthOfStayDays: "3",
  expectedDischargeDate: "",
  paymentMode: "CASH",
  initialDeposit: "",
  bedId: "",
  consentObtained: false,
  notes: "",
};

const defaultTransferForm = {
  toBedId: "",
  reason: "",
  authorizedBy: "",
};

const defaultChargeForm = {
  description: "Daily bed charge",
  quantity: "1",
  unitPrice: "3000",
  notes: "Automatic daily accommodation charge posted from IPD.",
};

const defaultDischargeForm = {
  finalDiagnosis: "",
  dischargeSummary: "",
  outcome: "Improved",
  conditionAtDischarge: "Improved",
  dischargeMedications: "",
  followUpDate: "",
  followUpDoctor: "",
  followUpInstructions: "",
  woundCareInstructions: "",
  dietaryInstructions: "",
  referringBackTo: "",
  forceDischarge: false,
  amaReason: "",
  risksExplained: false,
  witness: "",
  deathVerifiedBy: "",
  lastKnownLocation: "",
  abscondedReportedBy: "",
  notificationNotes: "",
};

const noticeTone = (message: string) => {
  const lower = message.toLowerCase();
  if (lower.includes("failed") || lower.includes("error") || lower.includes("outstanding")) return "error";
  if (lower.includes("select") || lower.includes("missing") || lower.includes("check in")) return "warning";
  if (lower.includes("requested") || lower.includes("posted") || lower.includes("transferred")) return "info";
  return "success";
};

const readCheckedInPatient = () => {
  if (typeof window === "undefined") return {};
  try {
    const states = JSON.parse(window.localStorage.getItem("hmis_patient_module_states") || "{}");
    return states?.ipd || {};
  } catch {
    return {};
  }
};

const patientName = (row: any) => {
  const direct = String(row?.patientName || row?.name || "").trim();
  if (direct) return direct;
  return [row?.patient?.firstName, row?.patient?.middleName, row?.patient?.lastName]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(" ") || "Unknown patient";
};

const admissionBedLabel = (row: any) => {
  const bed = row?.currentBed;
  if (!bed) return "No bed assigned";
  return `${bed?.ward?.name || "Ward"} - ${bed?.bedNumber || bed?.name || "Bed"}`;
};

const admissionWardLabel = (row: any) => row?.currentBed?.ward?.name || row?.admissionType || "Pending ward";

const losLabel = (days: number) => {
  const safeDays = Number.isFinite(days) ? days : 0;
  const wholeDays = Math.floor(safeDays);
  const hours = Math.round((safeDays - wholeDays) * 24);
  if (wholeDays <= 0) return `${hours}h`;
  return `${wholeDays}d ${hours}h`;
};

export default function IpdView() {
  const [dashboard, setDashboard] = useState<any>({});
  const [wards, setWards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadDenied, setLoadDenied] = useState(false);
  const [modal, setModal] = useState<IpdModal>(null);
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null);
  const [admissionForm, setAdmissionForm] = useState(defaultAdmissionForm);
  const [transferForm, setTransferForm] = useState(defaultTransferForm);
  const [chargeForm, setChargeForm] = useState(defaultChargeForm);
  const [dischargeForm, setDischargeForm] = useState(defaultDischargeForm);
  const [queuePatientId, setQueuePatientId] = useState("");
  const [queueDestination, setQueueDestination] = useState("NURSING");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [checkedInPatient, setCheckedInPatient] = useState<any>({});
  const [patients, setPatients] = useState<any[]>([]);
  const [admissionPatientId, setAdmissionPatientId] = useState("");
  const [waitingTokens, setWaitingTokens] = useState<any[]>([]);
  const [waitingLoading, setWaitingLoading] = useState(false);
  const loadInFlight = useRef<Promise<void> | null>(null);

  useEffect(() => {
    if (!notice) return;
    const tone = noticeTone(notice);
    const delay = tone === "error" || tone === "warning" ? 6000 : 3200;
    const timer = window.setTimeout(() => setNotice(""), delay);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const loadPatientsList = async () => {
    try {
      const res = await api.get("/patients", { params: { limit: 200 } });
      const payload = res.data;
      const rows = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data?.items)
          ? payload.data.items
          : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload?.items)
              ? payload.items
              : [];
      setPatients(rows);
    } catch {
      // keep existing list
    }
  };

  const loadWaitingQueue = async () => {
    setWaitingLoading(true);
    try {
      const res = await api.get("/opd/queue/board", {
        params: { departmentId: "INPATIENT" },
      });
      const payload = res.data?.data || res.data || {};
      const tokens = Array.isArray(payload?.tokens) ? payload.tokens : [];
      setWaitingTokens(tokens);
    } catch {
      setWaitingTokens([]);
    } finally {
      setWaitingLoading(false);
    }
  };

  const loadData = async () => {
    if (loadInFlight.current) return loadInFlight.current;
    loadInFlight.current = (async () => {
      try {
        setLoading(true);
        setLoadError("");
        setLoadDenied(false);
        const [dashboardResult, wardsResult] = await Promise.allSettled([
          api.get("/ipd/dashboard"),
          api.get("/wards"),
        ]);
        const dashboardError = dashboardResult.status === "rejected" ? dashboardResult.reason : null;
        const wardsError = wardsResult.status === "rejected" ? wardsResult.reason : null;
        if (dashboardResult.status === "fulfilled") {
          const payload = dashboardResult.value.data;
          const normalized = payload?.data?.data || payload?.data || payload;
          setDashboard(normalized && typeof normalized === "object" ? normalized : {});
        }
        if (wardsResult.status === "fulfilled") {
          const payload = wardsResult.value.data;
          const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : payload?.data?.wards;
          setWards(Array.isArray(rows) ? rows : []);
        }
        const firstErr: any = dashboardError || wardsError;
        if (firstErr) {
          const status = Number(firstErr?.response?.status || 0);
          const serverMsg = String(firstErr?.response?.data?.message || firstErr?.message || "").trim();
          const denied = status === 403;
          setLoadDenied(denied);
          if (status === 429) {
            setLoadError("Inpatient endpoints are temporarily rate-limited. Retrying automatically shortly.");
            setNotice("IPD data is temporarily rate-limited. Existing data remains visible; it will refresh automatically.");
          } else if (status === 401) {
            setLoadError("Your HMIS session has expired. Sign in again to load inpatient admissions and beds.");
          } else if (denied) {
            setLoadError(serverMsg || "Your role does not have permission to view inpatient dashboard records.");
          } else {
            setLoadError(serverMsg || "Some inpatient data could not be loaded from the server.");
          }
        }
      } finally {
        setLoading(false);
      }
    })().finally(() => {
      loadInFlight.current = null;
    });
    return loadInFlight.current;
  };

  useEffect(() => {
    const syncCheckedInPatient = () => setCheckedInPatient(readCheckedInPatient());
    syncCheckedInPatient();
    const handlePatientState = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string; state?: any }>).detail;
      if (detail?.moduleKey === "ipd") setCheckedInPatient(detail.state || {});
    };
    window.addEventListener("hmis:patient-module-state", handlePatientState);
    window.addEventListener("storage", syncCheckedInPatient);
    void loadData();
    return () => {
      window.removeEventListener("hmis:patient-module-state", handlePatientState);
      window.removeEventListener("storage", syncCheckedInPatient);
    };
  }, []);

  useLiveRefresh(loadData, { intervalMs: 45000 });

  const activeAdmissions = useMemo(
    () =>
      (dashboard?.admissions || dashboard?.activeAdmissions || []).filter((row: any) =>
        ["BED_PENDING", "ADMITTED", "UNDER_TREATMENT", "TRANSFERRED", "DISCHARGE_REQUESTED"].includes(String(row?.status || "").toUpperCase()),
      ),
    [dashboard],
  );

  useEffect(() => {
    const handleSidebarAction = (event: Event) => {
      const action = (event as CustomEvent<{ action?: string }>).detail?.action;
      if (action === "monitor-patient") {
        window.setTimeout(() => document.querySelector(".ipd-table-wrap, .pv-table-wrap")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        setNotice("Inpatient monitoring view is ready. Select an admission row to continue.");
      }
      if (action === "queue-patient") {
        const target = selectedAdmission || activeAdmissions[0];
        if (!target?.patientId) {
          setNotice("No active inpatient is available to queue.");
          return;
        }
        setSelectedAdmission(target);
        setQueuePatientId(String(target.patientId));
        setQueueDestination("NURSING");
        setModal("queue");
      }
    };

    const handleWaitingListOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleKey?: string; departmentId?: string }>).detail || {};
      if (detail.moduleKey !== "ipd" && String(detail.departmentId || "").toUpperCase() !== "INPATIENT") return;
      setModal("waiting");
      void loadWaitingQueue();
    };

    window.addEventListener("hmis:ipd-sidebar-action", handleSidebarAction);
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingListOpen);
    return () => {
      window.removeEventListener("hmis:ipd-sidebar-action", handleSidebarAction);
      window.removeEventListener("hmis:open-module-waiting-list", handleWaitingListOpen);
    };
  }, [activeAdmissions, selectedAdmission]);

  const availableBeds = useMemo(
    () =>
      wards.flatMap((ward) =>
        (ward?.beds || [])
          .filter((bed: any) => String(bed?.status || "").toUpperCase() === "AVAILABLE")
          .map((bed: any) => ({ ...bed, wardName: ward?.name || "Ward", wardType: ward?.wardType || ward?.type || ward?.name })),
      ),
    [wards],
  );

  const cleaningBeds = useMemo(
    () =>
      wards.flatMap((ward) =>
        (ward?.beds || [])
          .filter((bed: any) => String(bed?.status || "").toUpperCase() === "CLEANING")
          .map((bed: any) => ({ ...bed, wardName: ward?.name || "Ward" })),
      ),
    [wards],
  );

  const losReviewCount = activeAdmissions.filter((row: any) => Number(row?.lengthOfStayDays || 0) >= 7).length;

  useWorkspaceSectionSync({
    moduleId: 2,
    onOverview: () => {
      setModal(null);
    },
      onAction: (action) => {
      if (action === "admission") {
        startAdmission();
      } else if (action === "allocate") {
        const target = activeAdmissions.find((row: any) => !row?.currentBed) || activeAdmissions[0] || null;
        if (target) openAdmissionAction("allocate", target);
        else {
          setSelectedAdmission(null);
          setModal("allocate");
        }
      } else if (action === "chart") {
        const target = selectedAdmission || activeAdmissions[0] || null;
        if (target) openAdmissionAction("chart", target);
        else setNotice("No active inpatient is available for ward round.");
      } else if (action === "charge") {
        const target = selectedAdmission || activeAdmissions[0] || null;
        if (target) openAdmissionAction("charge", target);
        else setNotice("No active admission available for daily charge.");
      } else if (action === "plan-discharge") {
        const target = selectedAdmission || activeAdmissions[0] || null;
        if (target) void requestDischarge(target);
        else setNotice("No active admission available for discharge planning.");
      } else if (action === "transfer") {
        if (activeAdmissions[0]) openAdmissionAction("transfer", activeAdmissions[0]);
        else {
          setSelectedAdmission(null);
          setModal("transfer");
        }
      } else if (action === "discharge") {
        if (activeAdmissions[0]) openAdmissionAction("discharge", activeAdmissions[0]);
        else {
          setSelectedAdmission(null);
          setModal("discharge");
        }
      }
    },
  });
  const pendingDischarges = activeAdmissions.filter((row: any) => String(row?.status || "").toUpperCase() === "DISCHARGE_REQUESTED").length;

  const startAdmission = (prefill?: { patientId?: string; diagnosis?: string }) => {
    const patientId = String(
      prefill?.patientId || checkedInPatient?.patientId || checkedInPatient?.id || "",
    ).trim();
    setAdmissionPatientId(patientId);
    if (patients.length === 0) void loadPatientsList();
    setAdmissionForm((previous) => ({
      ...previous,
      initialDiagnosis: String(
        prefill?.diagnosis ||
          checkedInPatient?.diagnosis ||
          checkedInPatient?.admittingDiagnosis ||
          previous.initialDiagnosis ||
          "",
      ).trim(),
    }));
    setSelectedAdmission(null);
    setModal("admission");
  };

  const openAdmissionAction = (action: IpdModal, admission: any) => {
    setSelectedAdmission(admission);
    if (action === "transfer") {
      setTransferForm({
        ...defaultTransferForm,
        reason: `Transfer from ${admissionBedLabel(admission)}`,
      });
    }
    if (action === "charge") {
      const wardName = String(admission?.currentBed?.ward?.name || "").toLowerCase();
      const unitPrice = wardName.includes("icu") ? "12000" : wardName.includes("private") ? "8000" : "3000";
      setChargeForm({
        ...defaultChargeForm,
        unitPrice,
        description: `${admissionWardLabel(admission)} daily bed charge`,
      });
    }
    if (action === "discharge") {
      setDischargeForm(defaultDischargeForm);
    }
    setModal(action);
  };

  const submitAdmission = async () => {
    const patientId = String(
      admissionPatientId || checkedInPatient?.patientId || checkedInPatient?.id || "",
    ).trim();
    if (!patientId) {
      setNotice("Select a patient before creating an inpatient admission.");
      return;
    }
    setSaving(true);
    try {
      const matchesCheckedIn =
        patientId === String(checkedInPatient?.patientId || checkedInPatient?.id || "");
      await api.post("/ipd/admit", {
        patientId,
        visitId: matchesCheckedIn
          ? checkedInPatient?.visitId || checkedInPatient?.activeVisitId
          : undefined,
        admissionType: admissionForm.admissionType,
        admissionSource: admissionForm.admissionSource,
        admissionSeverity: admissionForm.admissionSeverity,
        requiredCareLevel: admissionForm.requiredCareLevel,
        admittingClinician: admissionForm.admittingClinician,
        initialDiagnosis: admissionForm.initialDiagnosis,
        admissionReason: admissionForm.admissionReason,
        allergies: admissionForm.allergies,
        insuranceScheme: admissionForm.insuranceScheme,
        insurancePreAuth: admissionForm.insurancePreAuth || undefined,
        authorizationStatus: admissionForm.authorizationStatus,
        expectedLengthOfStayDays: Number(admissionForm.expectedLengthOfStayDays || 0),
        expectedDischargeDate: admissionForm.expectedDischargeDate || undefined,
        paymentMode: admissionForm.paymentMode,
        initialDeposit: admissionForm.initialDeposit || 0,
        bedId: admissionForm.bedId || undefined,
        consentObtained: Boolean(admissionForm.consentObtained),
        notes: admissionForm.notes,
      });
      setNotice("Patient admitted. Bed, ward worklist, and inpatient billing mode updated.");
      setModal(null);
      setAdmissionForm(defaultAdmissionForm);
      await loadData();
    } catch (err: any) {
      setNotice(`Admission failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const [bedAllocationMode, setBedAllocationMode] = useState<"occupy" | "reserve">("occupy");

  const allocateBed = async () => {
    if (!selectedAdmission?.id || !admissionForm.bedId) {
      setNotice("Select an admission and available bed.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/ipd/${selectedAdmission.id}/allocate-bed`, { bedId: admissionForm.bedId });
      if (bedAllocationMode === "reserve") {
        await api.patch(`/ipd/${selectedAdmission.id}/lifecycle`, {
          status: "BED_RESERVED",
          reason: "Bed reserved pending physical patient transfer",
        });
        setNotice("Bed reserved successfully. Status marked as BED_RESERVED.");
      } else {
        setNotice("Bed allocated. Ward map and nursing worklist updated.");
      }
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Bed allocation failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const transferBed = async () => {
    if (!selectedAdmission?.id || !transferForm.toBedId) {
      setNotice("Select a destination bed for transfer.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/ipd/${selectedAdmission.id}/transfer-bed`, {
        toBedId: transferForm.toBedId,
        reason: transferForm.reason,
        authorizedBy: transferForm.authorizedBy,
      });
      setNotice("Patient transferred. Previous bed moved to cleaning and new ward worklist updated.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Transfer failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const queuePatient = async () => {
    const admission = activeAdmissions.find((row: any) => String(row?.patientId || "") === queuePatientId);
    const destination = ipdQueueDestinations.find((item) => item.departmentId === queueDestination);
    if (!admission?.patientId || !destination) {
      setNotice("Select an inpatient and destination before queueing.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        patientId: admission.patientId,
        visitId: admission.visitId,
        departmentId: destination.departmentId,
        queueType: destination.queueType,
        tokenPrefix: destination.tokenPrefix,
        priority: "URGENT",
        source: "ipd",
        notes: `Queued from Inpatient / IPD to ${destination.label}`,
      };
      await api.post("/opd/queue/token", payload).catch((error) => {
        if ([404, 405].includes(error?.response?.status)) return api.post("/queue/token", payload);
        throw error;
      });
      setNotice(`${patientName(admission)} queued to ${destination.label}.`);
      setModal(null);
      window.dispatchEvent(new CustomEvent("hmis:patient-queued", { detail: { patient: admission, destination } }));
    } catch (err: any) {
      setNotice(`Queue failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const postDailyCharge = async () => {
    if (!selectedAdmission?.id) return;
    setSaving(true);
    try {
      await api.post(`/ipd/${selectedAdmission.id}/daily-charge`, {
        description: chargeForm.description,
        quantity: chargeForm.quantity,
        unitPrice: chargeForm.unitPrice,
        notes: chargeForm.notes,
      });
      setNotice("Daily inpatient bed charge posted to billing.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Daily charge failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const requestDischarge = async (admission: any) => {
    if (!admission?.id) {
      setNotice("Select an active admission before starting discharge planning.");
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/ipd/${admission.id}/request-discharge`, {
        notes: "Doctor discharge order started. Pharmacy, billing, and nursing clearance required.",
      });
      setNotice("Discharge planning requested. Pharmacy, billing, and nursing tasks are now pending.");
      await loadData();
    } catch (err: any) {
      setNotice(`Discharge request failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const finalDischarge = async () => {
    if (!selectedAdmission?.id) return;
    setSaving(true);
    try {
      await api.patch(`/ipd/${selectedAdmission.id}/discharge`, {
        finalDiagnosis: dischargeForm.finalDiagnosis,
        dischargeSummary: dischargeForm.dischargeSummary,
        outcome: dischargeForm.outcome,
        conditionAtDischarge: dischargeForm.conditionAtDischarge,
        dischargeMedications: dischargeForm.dischargeMedications,
        followUpDate: dischargeForm.followUpDate || undefined,
        followUpDoctor: dischargeForm.followUpDoctor || undefined,
        followUpInstructions: dischargeForm.followUpInstructions,
        woundCareInstructions: dischargeForm.woundCareInstructions || undefined,
        dietaryInstructions: dischargeForm.dietaryInstructions || undefined,
        referringBackTo: dischargeForm.referringBackTo || undefined,
        forceDischarge: dischargeForm.forceDischarge,
        amaReason: dischargeForm.amaReason,
        risksExplained: dischargeForm.risksExplained,
        witness: dischargeForm.witness,
        deathVerifiedBy: dischargeForm.deathVerifiedBy,
        lastKnownLocation: dischargeForm.lastKnownLocation,
        abscondedReportedBy: dischargeForm.abscondedReportedBy,
        notificationNotes: dischargeForm.notificationNotes,
      });
      setNotice("Patient officially discharged. Bed released for cleaning and visit closed.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Discharge failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const tableRows = activeAdmissions.map((row: any) => {
    const losDays = Number(row?.lengthOfStayDays || 0);
    return {
      id: row.id,
      patient: patientName(row),
      ward: admissionWardLabel(row),
      bed: admissionBedLabel(row),
      diagnosis: row?.initialDiagnosis || row?.admissionReason || row?.visit?.chiefComplaint || "Not recorded",
      los: (
        <span className={`ipd-los-pill ${losDays >= 7 ? "is-alert" : ""}`}>
          {losLabel(losDays)}
        </span>
      ),
      status: (
        <span className={`ipd-status-pill ${!row?.currentBed ? "is-pending" : String(row?.status || "").toLowerCase().includes("discharge") ? "is-discharge" : "is-active"}`}>
          {!row?.currentBed ? "PENDING BED" : row?.status}
        </span>
      ),
      actions: (
        <div className="ipd-row-actions">
          {!row?.currentBed ? (
            <button
              onClick={() => {
                setSelectedAdmission(row);
                setAdmissionForm((previous) => ({ ...previous, bedId: "" }));
                setModal("allocate");
              }}
              className="ipd-row-btn is-bed"
              type="button"
            >
              <ModuleIcon name="hotel" className="w-3.5 h-3.5" /> Allocate Bed
            </button>
          ) : (
            <button onClick={() => { setSelectedAdmission(row); setModal("chart"); }} className="ipd-row-btn is-chart" type="button">
              <ModuleIcon name="edit_note" className="w-3.5 h-3.5" /> Ward Chart
            </button>
          )}
          <button onClick={() => openAdmissionAction("transfer", row)} className="ipd-row-btn is-transfer" type="button" disabled={!row?.currentBed}>
            <ModuleIcon name="sync_alt" className="w-3.5 h-3.5" /> Transfer
          </button>
          <button onClick={() => openAdmissionAction("charge", row)} className="ipd-row-btn is-charge" type="button">
            <ModuleIcon name="payments" className="w-3.5 h-3.5" /> Charge
          </button>
          <button onClick={() => requestDischarge(row)} className="ipd-row-btn is-plan" type="button" disabled={saving}>
            <ModuleIcon name="fact_check" className="w-3.5 h-3.5" /> Plan Discharge
          </button>
          <button onClick={() => openAdmissionAction("discharge", row)} className="ipd-row-btn is-discharge" type="button" disabled={String(row?.status || "").toUpperCase() !== "DISCHARGE_REQUESTED"}>
            <ModuleIcon name="logout" className="w-3.5 h-3.5" /> Final Discharge
          </button>
        </div>
      ),
    };
  });

  const bedBoard = (
    <section className="ipd-board">
      <div className="ipd-board-header">
        <div>
          <h3>Ward Bed Map</h3>
          <p>Green available, red occupied, amber cleaning. Transfers and discharges update this map immediately.</p>
        </div>
        <span>{availableBeds.length} available · {cleaningBeds.length} cleaning</span>
      </div>
      <div className="ipd-ward-grid">
        {wards.map((ward) => (
          <div key={ward.id || ward.name} className="ipd-ward-panel">
            <div className="ipd-ward-title">
              <strong>{ward.name}</strong>
              <span>{(ward.beds || []).length} beds</span>
            </div>
            <div className="ipd-bed-grid">
              {(ward.beds || []).map((bed: any) => {
                const status = String(bed?.status || "AVAILABLE").toUpperCase();
                return (
                  <span key={bed.id || bed.bedNumber} className={`ipd-bed is-${status.toLowerCase()}`} title={`${bed.bedNumber} - ${status}`}>
                    {bed.bedNumber || bed.name || "Bed"}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {losReviewCount > 0 ? (
        <div className="ipd-review-alert">
          <ModuleIcon name="warning" /> {losReviewCount} inpatient{losReviewCount === 1 ? "" : "s"} exceed the 7 day review threshold.
        </div>
      ) : null}
    </section>
  );

  return (
    <>
      <SimpleModulePlaceholder
        title="Inpatient Management"
        subtitle="Admissions, ward worklists, bed allocation, transfer, daily billing, discharge control, and LOS review."
        icon={<ModuleIcon name="local_hospital" />}
        stats={[
          { label: "Active Admissions", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : (dashboard?.totals?.activeAdmissions ?? activeAdmissions.length), color: "#1e3a8a" },
          { label: "Available Beds", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : (dashboard?.totals?.bedsAvailable ?? availableBeds.length), color: "#16a34a" },
          { label: "Pending Discharges", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : pendingDischarges, color: "#d97706" },
          { label: "Bed Occupancy", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : `${dashboard?.totals?.bedOccupancyRate || 0}%`, color: "#0891b2" },
          { label: "Avg LOS", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : `${dashboard?.totals?.averageLengthOfStayDays || 0}d`, color: "#7c3aed" },
          { label: "LOS Review Alerts", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : losReviewCount, color: "#dc2626" },
        ]}
        errorMessage={loadError}
        errorDenied={loadDenied}
        onRetry={() => void loadData()}
        columns={[
          { label: "Patient", key: "patient" },
          { label: "Ward", key: "ward" },
          { label: "Bed", key: "bed" },
          { label: "Diagnosis / Reason", key: "diagnosis" },
          { label: "LOS", key: "los" },
          { label: "Status", key: "status" },
          { label: "Actions", key: "actions" },
        ]}
        rows={tableRows}
        searchPlaceholder="Search active admissions, ward, bed, diagnosis..."
        searchKeys={["patient", "ward", "bed", "diagnosis"]}
        useProvidedStats
        useProvidedRows
        useProvidedActions
        captureActions={false}
        afterSearchContent={bedBoard}
        actions={
          <div className="ipd-action-bar">
            <button
              className="ipd-workflow-btn is-orders"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("hmis:open-module-orders", {
                    detail: { destinationModule: "INPATIENT" },
                  }),
                )
              }
              type="button"
            >
              <Layers size={14} /> Orders Worklist
            </button>
            <button className="ipd-workflow-btn is-admit" onClick={() => startAdmission()} type="button">
              <ModuleIcon name="add_circle" /> Admission Order
            </button>
            <button
              className="ipd-workflow-btn is-round"
              onClick={() => activeAdmissions[0] ? openAdmissionAction("chart", activeAdmissions[0]) : setNotice("No active inpatient is available for ward round.")}
              type="button"
            >
              <ModuleIcon name="clinical_notes" /> Ward Round
            </button>
            <button
              className="ipd-workflow-btn is-billing"
              onClick={() => activeAdmissions[0] ? openAdmissionAction("charge", activeAdmissions[0]) : setNotice("No active admission available for daily charge.")}
              type="button"
            >
              <ModuleIcon name="payments" /> Daily Bed Charge
            </button>
            <button
              className="ipd-workflow-btn is-discharge"
              onClick={() => activeAdmissions[0] ? requestDischarge(activeAdmissions[0]) : setNotice("No active admission available for discharge planning.")}
              type="button"
            >
              <ModuleIcon name="fact_check" /> Discharge Planning
            </button>
          </div>
        }
      />

      <IpdWorkflowFormsModal
        modal={modal}
        onClose={() => setModal(null)}
        onStageChange={(stage) => {
          if (stage === "admission") {
            startAdmission();
          } else if (stage === "waiting") {
            setModal("waiting");
            void loadWaitingQueue();
          } else if (stage === "chart" || stage === "allocate" || stage === "transfer" || stage === "charge" || stage === "discharge") {
            const target = selectedAdmission || activeAdmissions[0] || null;
            if (target) {
              openAdmissionAction(stage, target);
            } else {
              setModal(stage);
            }
          } else {
            setModal(stage);
          }
        }}
        saving={saving}
        checkedInPatient={checkedInPatient}
        selectedAdmission={selectedAdmission}
        activeAdmissions={activeAdmissions}
        availableBeds={availableBeds}
        patients={patients}
        admissionPatientId={admissionPatientId}
        onAdmissionPatientIdChange={setAdmissionPatientId}
        onSelectAdmission={(admission) => {
          if (modal) openAdmissionAction(modal, admission);
          else setSelectedAdmission(admission);
        }}
        onRequestDischarge={(admission) => void requestDischarge(admission)}
        waitingTokens={waitingTokens}
        waitingLoading={waitingLoading}
        onRefreshWaiting={() => void loadWaitingQueue()}
        onAdmitWaitingToken={(token) => {
          startAdmission({
            patientId: String(token?.patientId || token?.id || ""),
            diagnosis: String(token?.statusReason || token?.notes || ""),
          });
        }}
        patientNameFn={patientName}
        admissionBedLabelFn={admissionBedLabel}
        losLabelFn={losLabel}
        admissionForm={admissionForm}
        onAdmissionFieldChange={(key, val) => setAdmissionForm((p) => ({ ...p, [key]: val }))}
        onSubmitAdmission={() => void submitAdmission()}
        bedAllocationMode={bedAllocationMode}
        onBedAllocationModeChange={setBedAllocationMode}
        onSubmitAllocate={() => void allocateBed()}
        transferForm={transferForm}
        onTransferFieldChange={(key, val) => setTransferForm((p) => ({ ...p, [key]: val }))}
        onSubmitTransfer={() => void transferBed()}
        chargeForm={chargeForm}
        onChargeFieldChange={(key, val) => setChargeForm((p) => ({ ...p, [key]: val }))}
        onSubmitCharge={() => void postDailyCharge()}
        queuePatientId={queuePatientId}
        onQueuePatientIdChange={setQueuePatientId}
        queueDestination={queueDestination}
        onQueueDestinationChange={setQueueDestination}
        queueDestinations={ipdQueueDestinations}
        onSubmitQueue={() => void queuePatient()}
        onOpenWardWorkspace={() => {
          if (selectedAdmission?.id) {
            sessionStorage.setItem("hmis_ipd_workspace_admission", String(selectedAdmission.id));
            navigateToPath("/ipd/ward-workspace");
          }
        }}
        dischargeForm={dischargeForm}
        onDischargeFieldChange={(key, val) => setDischargeForm((p) => ({ ...p, [key]: val }))}
        onSubmitDischarge={() => void finalDischarge()}
      />

      {notice ? (
        <div className={`module-toast patient-action-toast ${noticeTone(notice) === "error" ? "is-error" : noticeTone(notice) === "warning" ? "is-warning" : "is-success"}`} role="status" aria-live="polite">
          <span className="patient-action-toast-icon" aria-hidden="true">{noticeTone(notice) === "success" ? "✓" : "!"}</span>
          <div className="patient-action-toast-content">
            <strong>{noticeTone(notice) === "error" ? "Action needs attention" : noticeTone(notice) === "warning" ? "Review required" : "Action completed"}</strong>
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice("")} className="patient-action-toast-close" type="button" aria-label="Dismiss notification">×</button>
        </div>
      ) : null}

      {loading ? <div className="module-toast">Loading inpatient module...</div> : null}

    </>
  );
}
