
import { useEffect, useMemo, useState } from "react";
import { SimpleModulePlaceholder } from "../components/layout/SimpleModulePlaceholder";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { api } from "../lib/api";
import { parseApiFailure } from "../components/workspace/WorkspaceUi";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { useLiveRefresh } from "../lib/liveRefresh";

type AmbulanceModal = "dispatch" | "scene" | "preArrival" | "gps" | "maintenance" | "fleet" | "refusal" | "noPatient" | "deceased" | null;

const defaultDispatchForm = {
  fleetId: "",
  priority: "HIGH",
  callType: "Emergency response",
  callerName: "",
  callReceivedAt: "",
  location: "",
  landmark: "",
  county: "",
  subCounty: "",
  destination: "Emergency Department",
  patientName: "",
  patientId: "",
  callerPhone: "",
  condition: "",
  patientCount: "1",
  trauma: false,
  consciousness: "Alert",
  breathing: "Adequate",
  hazards: "",
  specialRequirements: "",
  latitude: "",
  longitude: "",
  driverId: "",
  paramedicId: "",
  nurseId: "",
  emtId: "",
  otherCrew: "",
  notes: "",
};

const defaultSceneForm = {
  sceneAssessment: "",
  mechanismOfInjury: "",
  conditionOnArrival: "",
  interventions: "",
  airwayOxygen: "",
  procedures: "",
  vitalsAtScene: "",
  vitalsOnDeparture: "",
  medications: "",
  pickupAt: "",
  hospitalArrivalAt: "",
  handoverNotes: "",
  receivingClinician: "",
  handoverCompletedBy: "",
  etaMinutes: "12",
  sendPreArrival: true,
};

const defaultPreArrivalForm = {
  message: "",
  etaMinutes: "12",
  acuity: "Critical",
  treatmentGiven: "",
  receivingUnit: "Emergency Department",
};

const defaultGpsForm = {
  latitude: "",
  longitude: "",
  address: "",
  speedKmh: "",
  etaMinutes: "",
  distanceKm: "",
};

const defaultMaintenanceForm = {
  status: "MAINTENANCE",
  odometerKm: "",
  mileageKm: "",
  liters: "",
  cost: "",
  fuelStation: "Fleet service bay",
  serviceNotes: "",
};

const localDateTime = () => new Date().toISOString().slice(0, 16);


const defaultAbcdeForm = {
  airwayStatus: "Patent",
  airwayAdjunct: "None",
  cCollarApplied: false,
  suctionUsed: false,
  breathingEffort: "Normal",
  respiratoryRate: "16",
  spo2Percent: "98",
  supplementalO2Lpm: "0",
  o2DeliveryDevice: "Room air",
  breathSounds: "Clear bilaterally",
  pulseRate: "76",
  pulseRhythm: "Regular",
  bpSystolic: "120",
  bpDiastolic: "80",
  capRefill: "<2s",
  bleedingControlled: true,
  tourniquetApplied: false,
  ivAccessGauge: "18G Left Forearm",
  ivFluidsBolus: "Normal Saline 500ml",
  avpu: "Alert",
  gcsTotal: "15",
  pupils: "Equal & Reactive (PERRLA)",
  bloodGlucoseMmol: "5.5",
  tempCelsius: "36.8",
  obviousInjuries: "None noted",
  pelvicBinderApplied: false,
  thermalBlanket: true,
};

const defaultSerialVitals = {
  scene: { bp: "120/80", hr: "78", rr: "16", spo2: "98", gcs: "15" },
  departure: { bp: "122/80", hr: "80", rr: "16", spo2: "98", gcs: "15" },
  enRoute: { bp: "120/82", hr: "76", rr: "16", spo2: "98", gcs: "15" },
  handover: { bp: "120/80", hr: "76", rr: "16", spo2: "99", gcs: "15" },
};

const defaultRefusalForm = {
  assessment: "Patient is alert, oriented x 4, with decision-making capacity intact.",
  risksExplained: true,
  patientDecision: "REFUSED_TRANSPORT",
  reason: "Patient refuses hospital conveyance after assessment",
  witness: "Bystander / Police Officer",
  familyGuardian: "",
  clinicianName: "Lead Paramedic",
};

const defaultNoPatientForm = {
  reason: "GONE_ON_ARRIVAL",
  notes: "Full search of dispatch location completed for 15 minutes. Caller unreachable.",
};

const defaultDeceasedForm = {
  injuriesIncompatibleWithLife: true,
  assessment: "Injuries incompatible with life / Rigor mortis present. Asystole verified on cardiac monitor.",
  deathTime: "",
  policeObNumber: "OB-",
  pronouncedBy: "Lead Paramedic",
  bodyHandedOverTo: "Police / Medico-legal Mortuary Team",
};

const defaultFleetForm = {
  vehicleNumber: "",
  registrationPlate: "",
  vehicleType: "ALS",
  model: "",
  year: "",
  insuranceExpiry: "",
  roadLicenseExpiry: "",
  notes: "",
};

const noticeTone = (message: string) => {
  const lower = message.toLowerCase();
  if (lower.includes("failed") || lower.includes("error") || lower.includes("not available")) return "error";
  if (lower.includes("select") || lower.includes("required") || lower.includes("due")) return "warning";
  if (lower.includes("notification") || lower.includes("gps") || lower.includes("scene")) return "info";
  return "success";
};
const noticeIcon = (message: string) => {
  const tone = noticeTone(message);
  if (tone === "error") return "error";
  if (tone === "warning") return "warning";
  if (tone === "info") return "notifications_active";
  return "check_circle";
};

const fleetIdOf = (row: any) => String(row?.id || row?.fleetId || "").trim();
const dispatchIdOf = (row: any) => String(row?.id || row?.dispatchId || "").trim();
const vehicleNumber = (row: any) =>
  String(row?.vehicleNumber || row?.vehicleRegistration || row?.metadata?.registrationPlate || fleetIdOf(row) || "Ambulance").trim();
const dispatchPatient = (row: any) => {
  const meta = row?.meta || {};
  const name = String(meta.patientName || row?.patientName || "Unknown patient").trim();
  const code = String(meta.patientCode || row?.patientCode || "").trim();
  return code && !name.includes(code) ? `${code} · ${name}` : name;
};
const dispatchPriority = (row: any) => String(row?.meta?.priority || row?.priority || "HIGH").toUpperCase();
const dispatchLocation = (row: any) => String(row?.meta?.pickupLocation || row?.pickupLocation || row?.location || "Scene").trim();
const rowsFromResponse = (value: any): any[] => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.rows)) return value.rows;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
};
const patientIdOf = (row: any) => String(row?.id || row?.patientId || "").trim();
const patientLabel = (row: any) => String(row?.fullName || `${row?.firstName || ""} ${row?.lastName || ""}`.trim() || row?.patientCode || row?.mrn || patientIdOf(row)).trim();
const staffIdOf = (row: any) => String(row?.id || row?.staffId || row?.userId || "").trim();
const staffLabel = (row: any) => String(row?.fullName || `${row?.firstName || ""} ${row?.lastName || ""}`.trim() || row?.name || row?.email || staffIdOf(row)).trim();

const formatDate = (value: any) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not set";
  return date.toLocaleDateString();
};

const daysUntil = (value: any) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return null;
  return Math.ceil((date.getTime() - Date.now()) / 86400000);
};

const nextStatus = (status: string) => {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "REQUESTED") return "ASSIGNED";
  if (normalized === "ASSIGNED") return "CREW_ASSIGNED";
  if (normalized === "CREW_ASSIGNED") return "DISPATCHED";
  if (normalized === "DISPATCHED") return "EN_ROUTE_TO_SCENE";
  if (normalized === "EN_ROUTE_TO_SCENE") return "ARRIVED_SCENE";
  if (normalized === "ARRIVED_SCENE") return "PATIENT_ASSESSED";
  if (normalized === "PATIENT_ASSESSED") return "PATIENT_LOADED";
  if (normalized === "PATIENT_LOADED") return "TRANSPORTING";
  if (normalized === "TRANSPORTING") return "ARRIVED_HOSPITAL";
  if (normalized === "ARRIVED_HOSPITAL") return "HANDED_OVER";
  if (normalized === "HANDED_OVER") return "CLEANING_REQUIRED";
  if (normalized === "CLEANING_REQUIRED") return "COMPLETED";
  if (normalized === "COMPLETED") return "CLOSED";
  return "";
};

const responseFlag = (minutes: any) => {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return "Pending";
  return value > 8 ? "Target breach" : "On target";
};

const gpsAgeLabel = (value: any) => {
  const timestamp = new Date(String(value || "")).getTime();
  if (!Number.isFinite(timestamp)) return "No GPS ping";
  const ageSeconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (ageSeconds < 90) return `GPS live · ${ageSeconds}s ago`;
  if (ageSeconds < 3600) return `GPS stale · ${Math.round(ageSeconds / 60)}m ago`;
  return `GPS stale · ${Math.round(ageSeconds / 3600)}h ago`;
};

export default function AmbulanceView() {
  const [dashboard, setDashboard] = useState<any>({});
  const [dispatches, setDispatches] = useState<any[]>([]);
  const [fleet, setFleet] = useState<any[]>([]);
  const [locationLogs, setLocationLogs] = useState<any[]>([]);
  const [fuelLogs, setFuelLogs] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [modal, setModal] = useState<AmbulanceModal>(null);
  const [selectedDispatch, setSelectedDispatch] = useState<any>(null);
  const [selectedFleet, setSelectedFleet] = useState<any>(null);
  const [dispatchForm, setDispatchForm] = useState(defaultDispatchForm);
  const [sceneForm, setSceneForm] = useState(defaultSceneForm);
  const [preArrivalForm, setPreArrivalForm] = useState(defaultPreArrivalForm);
  const [gpsForm, setGpsForm] = useState(defaultGpsForm);
  const [maintenanceForm, setMaintenanceForm] = useState(defaultMaintenanceForm);
  const [fleetForm, setFleetForm] = useState(defaultFleetForm);
  const [abcdeForm, setAbcdeForm] = useState(defaultAbcdeForm);
  const [serialVitals, setSerialVitals] = useState(defaultSerialVitals);
  const [refusalForm, setRefusalForm] = useState(defaultRefusalForm);
  const [noPatientForm, setNoPatientForm] = useState(defaultNoPatientForm);
  const [deceasedForm, setDeceasedForm] = useState(defaultDeceasedForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loadDenied, setLoadDenied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), noticeTone(notice) === "error" ? 7000 : 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError("");
      setLoadDenied(false);
      const results = await Promise.allSettled([
        api.get("/emergency/ambulance/dashboard"),
        api.get("/emergency/ambulance/dispatches", { params: { limit: 300 } }),
        api.get("/emergency/ambulance/fleet"),
        api.get("/emergency/ambulance/location-logs", { params: { limit: 300 } }),
        api.get("/emergency/ambulance/fuel-logs", { params: { limit: 300 } }),
        api.get("/patients", { params: { limit: 300 } }),
        api.get("/staff", { params: { limit: 300 } }),
      ]);
      const primaryRejected = [results[0], results[1], results[2]].find(
        (result) => result.status === "rejected",
      ) as PromiseRejectedResult | undefined;
      if (primaryRejected) {
        const info = parseApiFailure(primaryRejected.reason, "Some ambulance dispatch data could not be loaded.");
        setLoadDenied(info.denied);
        setLoadError(info.message);
        setNotice(info.message);
      }
      const valueAt = (index: number) => {
        const result = results[index];
        return result?.status === "fulfilled" ? result.value?.data : null;
      };
      setDashboard(valueAt(0) || {});
      setDispatches(rowsFromResponse(valueAt(1)));
      setFleet(rowsFromResponse(valueAt(2)));
      setLocationLogs(rowsFromResponse(valueAt(3)));
      setFuelLogs(rowsFromResponse(valueAt(4)));
      setPatients(rowsFromResponse(valueAt(5)));
      setStaff(rowsFromResponse(valueAt(6)));
    } catch (err) {
      const info = parseApiFailure(err, "Failed to load ambulance module data.");
      setLoadDenied(info.denied);
      setLoadError(info.message);
      setNotice(info.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useLiveRefresh(loadData, { intervalMs: 30000 });

  const latestLocationByFleet = useMemo(() => {
    return locationLogs.reduce<Record<string, any>>((acc, row) => {
      const id = String(row?.fleetId || "").trim();
      if (!id) return acc;
      const rowTime = new Date(String(row?.capturedAt || row?.createdAt || row?.updatedAt || "")).getTime();
      const currentTime = new Date(String(acc[id]?.capturedAt || acc[id]?.createdAt || acc[id]?.updatedAt || "")).getTime();
      if (!acc[id] || (Number.isFinite(rowTime) && (!Number.isFinite(currentTime) || rowTime > currentTime))) acc[id] = row;
      return acc;
    }, {});
  }, [locationLogs]);

  const activeDispatches = useMemo(
    () => dispatches.filter((row) => !["COMPLETED", "CLOSED", "CANCELLED"].includes(String(row?.status || "").toUpperCase())),
    [dispatches],
  );

  const availableFleet = useMemo(
    () => fleet.filter((row) => String(row?.status || "").toUpperCase() === "AVAILABLE"),
    [fleet],
  );

  const maintenanceAlerts = useMemo(() => {
    return fleet.flatMap((row) => {
      const meta = row?.metadata || {};
      const alerts: string[] = [];
      const insuranceDays = daysUntil(meta.insuranceExpiry);
      const licenseDays = daysUntil(meta.roadLicenseExpiry);
      if (insuranceDays !== null && insuranceDays <= 60) alerts.push(`${vehicleNumber(row)} insurance ${insuranceDays < 0 ? "expired" : `expires in ${insuranceDays}d`}`);
      if (licenseDays !== null && licenseDays <= 60) alerts.push(`${vehicleNumber(row)} inspection ${licenseDays < 0 ? "expired" : `expires in ${licenseDays}d`}`);
      if (String(row?.status || "").toUpperCase() === "MAINTENANCE") alerts.push(`${vehicleNumber(row)} is under maintenance`);
      return alerts;
    });
  }, [fleet]);

  const openDispatchModal = () => {
    setDispatchForm({
      ...defaultDispatchForm,
      callReceivedAt: localDateTime(),
      fleetId: availableFleet[0] ? fleetIdOf(availableFleet[0]) : "",
    });
    setModal("dispatch");
  };

  const openDispatchAction = (action: AmbulanceModal, row: any) => {
    setSelectedDispatch(row);
    setSelectedFleet(row?.fleet || fleet.find((item) => fleetIdOf(item) === String(row?.fleetId || "")) || null);
    if (action === "gps") {
      const latest = latestLocationByFleet[String(row?.fleetId || "")] || {};
      setGpsForm({
        ...defaultGpsForm,
        latitude: String(latest.latitude || row?.meta?.latitude || ""),
        longitude: String(latest.longitude || row?.meta?.longitude || ""),
        address: String(latest.address || dispatchLocation(row)),
        etaMinutes: String(latest.etaMinutes || ""),
        distanceKm: String(latest.distanceKm || ""),
      });
    }
    if (action === "preArrival") {
      setPreArrivalForm({
        ...defaultPreArrivalForm,
        etaMinutes: String(latestLocationByFleet[String(row?.fleetId || "")]?.etaMinutes || 12),
        message: `Incoming ${dispatchPriority(row)} patient from ${dispatchLocation(row)}. ${row?.meta?.condition || row?.meta?.notes || ""}`.trim(),
      });
    }
    setModal(action);
  };

  const openFleetAction = (row: any) => {
    setSelectedFleet(row);
    setMaintenanceForm(defaultMaintenanceForm);
    setModal("maintenance");
  };

  useEffect(() => {
    const handleWorkspaceAction = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleId?: number; actionId?: string; modalKey?: string }>).detail || {};
      if (Number(detail.moduleId) !== 26) return;
      const key = detail.modalKey || detail.actionId;
      if (key === "dispatch") {
        openDispatchModal();
      } else if (key === "fleet") {
        setModal("fleet");
      } else if (key === "gps") {
        if (activeDispatches[0]) {
          openDispatchAction("gps", activeDispatches[0]);
        } else {
          setNotice("Select an active dispatch before logging GPS telemetry.");
        }
      } else if (
        key === "scene" ||
        key === "preArrival" ||
        key === "refusal" ||
        key === "noPatient" ||
        key === "deceased"
      ) {
        if (activeDispatches[0]) {
          openDispatchAction(key, activeDispatches[0]);
        } else {
          setNotice("Dispatch or select an active ambulance run first.");
        }
      } else if (key === "maintenance") {
        if (fleet[0]) {
          openFleetAction(fleet[0]);
        } else {
          setNotice("Add a fleet unit before recording maintenance.");
        }
      }
    };
    const handleSectionSelect = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleId?: number; target?: { kind?: string } }>).detail || {};
      if (Number(detail.moduleId) === 26 && detail.target?.kind === "overview") {
        setModal(null);
      }
    };
    window.addEventListener("hmis:workspace-action-select", handleWorkspaceAction);
    window.addEventListener("hmis:workspace-section-select", handleSectionSelect);
    return () => {
      window.removeEventListener("hmis:workspace-action-select", handleWorkspaceAction);
      window.removeEventListener("hmis:workspace-section-select", handleSectionSelect);
    };
  }, [activeDispatches, fleet, availableFleet, latestLocationByFleet]);

  const submitDispatch = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post("/emergency/ambulance/dispatch", {
        ...dispatchForm,
        location: dispatchForm.location,
        pickupLocation: dispatchForm.location,
        status: "DISPATCHED",
        latitude: dispatchForm.latitude || 0,
        longitude: dispatchForm.longitude || 0,
        condition: dispatchForm.condition || dispatchForm.callType,
        calledAt: dispatchForm.callReceivedAt ? new Date(dispatchForm.callReceivedAt).toISOString() : new Date().toISOString(),
        dispatchedAt: new Date().toISOString(),
      });
      setNotice("Ambulance dispatched. Crew notified and fleet status changed to DISPATCHED.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Dispatch failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const createFleet = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post("/emergency/ambulance/fleet", {
        ...fleetForm,
        registrationPlate: fleetForm.registrationPlate || fleetForm.vehicleNumber,
        status: "AVAILABLE",
      });
      setNotice("Ambulance added to fleet and available for dispatch.");
      setModal(null);
      setFleetForm(defaultFleetForm);
      await loadData();
    } catch (err: any) {
      setNotice(`Fleet creation failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const updateDispatchStatus = async (row: any) => {
    const next = nextStatus(String(row?.status || ""));
    if (!next) {
      setNotice("No next status is available for this dispatch.");
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/emergency/ambulance/dispatch/${dispatchIdOf(row)}/status`, {
        status: next,
        notes: `Status updated from dispatcher board to ${next}.`,
      });
      setNotice(`Dispatch moved to ${next}. Response analytics updated.`);
      await loadData();
    } catch (err: any) {
      setNotice(`Status update failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitGps = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedDispatch) return;
    setSaving(true);
    try {
      await api.post(`/emergency/ambulance/dispatch/${dispatchIdOf(selectedDispatch)}/location`, {
        ...gpsForm,
        sourceModule: "AMBULANCE_GPS",
        capturedAt: new Date().toISOString(),
      });
      setNotice("GPS location updated. Fleet board refreshed.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`GPS update failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitSceneReport = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedDispatch) return;
    setSaving(true);
    try {
      await api.post(`/emergency/ambulance/dispatch/${dispatchIdOf(selectedDispatch)}/scene-report`, {
        ...sceneForm,
        abcde: abcdeForm,
        vitalsAtScene: serialVitals.scene,
        vitalsOnDeparture: serialVitals.departure,
        serialVitals,
        recordedAt: new Date().toISOString(),
      });
      if (sceneForm.sendPreArrival) {
        await api.post(`/emergency/ambulance/dispatch/${dispatchIdOf(selectedDispatch)}/pre-arrival`, {
          patientName: dispatchPatient(selectedDispatch),
          location: dispatchLocation(selectedDispatch),
          etaMinutes: sceneForm.etaMinutes,
          treatmentGiven: sceneForm.interventions,
          message: sceneForm.handoverNotes || `Incoming patient from ${dispatchLocation(selectedDispatch)}.`,
          sentAt: new Date().toISOString(),
        });
      }
      setNotice("Scene report saved and transmitted to receiving hospital.");
      setModal(null);
      setSceneForm(defaultSceneForm);
      await loadData();
    } catch (err: any) {
      setNotice(`Scene report failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  
  const submitRefusal = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedDispatch) return;
    setSaving(true);
    try {
      await api.post(`/emergency/ambulance/dispatch/${dispatchIdOf(selectedDispatch)}/patient-refusal`, refusalForm)
        .catch(() => api.post('/emergency/ambulance/refusals', { dispatchId: dispatchIdOf(selectedDispatch), ...refusalForm }));
      setNotice("Patient refusal (AMA) documented. Dispatch marked PATIENT_REFUSED_TRANSPORT.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Refusal recording failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitNoPatient = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedDispatch) return;
    setSaving(true);
    try {
      await api.post(`/emergency/ambulance/dispatch/${dispatchIdOf(selectedDispatch)}/no-patient-found`, noPatientForm)
        .catch(() => api.post('/emergency/ambulance/no-patient-found', { dispatchId: dispatchIdOf(selectedDispatch), ...noPatientForm }));
      setNotice("No patient found documented. Dispatch marked NO_PATIENT_FOUND.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`No patient recording failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitDeceased = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedDispatch) return;
    setSaving(true);
    try {
      await api.post(`/emergency/ambulance/dispatch/${dispatchIdOf(selectedDispatch)}/deceased-at-scene`, deceasedForm);
      setNotice("Deceased at scene documented with police details. Dispatch closed.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Deceased recording failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitPreArrival = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedDispatch) return;
    setSaving(true);
    try {
      await api.post(`/emergency/ambulance/dispatch/${dispatchIdOf(selectedDispatch)}/pre-arrival`, {
        patientName: dispatchPatient(selectedDispatch),
        location: dispatchLocation(selectedDispatch),
        ...preArrivalForm,
        sentAt: new Date().toISOString(),
      });
      setNotice("Pre-arrival notification sent to Emergency Department.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Pre-arrival notification failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitMaintenance = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedFleet) return;
    setSaving(true);
    try {
      await api.patch(`/emergency/ambulance/fleet/${fleetIdOf(selectedFleet)}/status`, {
        status: maintenanceForm.status,
      });
      await api.post("/emergency/ambulance/fuel-log", {
        fleetId: fleetIdOf(selectedFleet),
        liters: maintenanceForm.liters || 0,
        cost: maintenanceForm.cost || 0,
        mileageKm: maintenanceForm.mileageKm || 0,
        odometerKm: maintenanceForm.odometerKm || 0,
        fuelStation: maintenanceForm.fuelStation,
      }).catch(() => null);
      await api.post(`/emergency/ambulance/fleet/${fleetIdOf(selectedFleet)}/maintenance`, {
        ...maintenanceForm,
        recordedAt: new Date().toISOString(),
      });
      setNotice("Fleet maintenance record saved and vehicle availability updated.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Maintenance update failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const rows = dispatches.map((row) => {
    const status = String(row?.status || "REQUESTED").toUpperCase();
    const next = nextStatus(status);
    return {
      id: dispatchIdOf(row),
      vehicle: row?.fleet?.vehicleNumber || row?.meta?.fleetVehicleNumber || row?.fleetId,
      location: dispatchLocation(row),
      patient: dispatchPatient(row),
      priorityText: dispatchPriority(row),
      statusText: status,
      priority: <span className={`ambulance-pill is-${dispatchPriority(row).toLowerCase()}`}>{dispatchPriority(row)}</span>,
      response: (
        <span className={`ambulance-pill ${responseFlag(row?.responseMinutes) === "Target breach" ? "is-critical" : "is-info"}`}>
          {row?.responseMinutes ? `${row.responseMinutes} min` : responseFlag(row?.responseMinutes)}
        </span>
      ),
      status: <span className={`ambulance-status is-${status.toLowerCase()}`}>{status}</span>,
      actions: (
        <div className="ambulance-row-actions">
          {next ? (
            <button className="ambulance-row-btn is-progress" onClick={() => updateDispatchStatus(row)} type="button" disabled={saving}>
              <ModuleIcon name="route" className="w-3.5 h-3.5" /> {next.replace(/_/g, " ")}
            </button>
          ) : null}
          <button className="ambulance-row-btn is-gps" onClick={() => openDispatchAction("gps", row)} type="button">
            <ModuleIcon name="my_location" className="w-3.5 h-3.5" /> GPS
          </button>
          <button className="ambulance-row-btn is-scene" onClick={() => openDispatchAction("scene", row)} type="button">
            <ModuleIcon name="clinical_clipboard" className="w-3.5 h-3.5" /> Scene Report
          </button>
          <button className="ambulance-row-btn is-alert" onClick={() => openDispatchAction("preArrival", row)} type="button">
            <ModuleIcon name="notifications_active" className="w-3.5 h-3.5" /> Pre-Arrival
          </button>
          <button className="ambulance-row-btn" style={{ color: "#dc2626" }} onClick={() => openDispatchAction("refusal", row)} type="button" title="Patient Refused Transport">
            🚫 Refusal
          </button>
          <button className="ambulance-row-btn" style={{ color: "#f59e0b" }} onClick={() => openDispatchAction("noPatient", row)} type="button" title="No Patient Found">
            ❓ No Patient
          </button>
          <button className="ambulance-row-btn" style={{ color: "#475569" }} onClick={() => openDispatchAction("deceased", row)} type="button" title="Deceased at Scene">
            ✝️ Deceased
          </button>
        </div>
      ),
    };
  });

  const fleetBoard = (
    <section className="ambulance-board">
      <div className="ambulance-board-head">
        <div>
          <h3>GPS Fleet Status Board</h3>
          <p>Green available, red active dispatch, grey maintenance. GPS logs refresh every 30 seconds.</p>
        </div>
        <span>{availableFleet.length} available · {dashboard?.fleet?.maintenance || 0} maintenance</span>
      </div>
      <div className="ambulance-fleet-grid">
        {fleet.map((unit) => {
          const status = String(unit?.status || "AVAILABLE").toUpperCase();
          const latest = latestLocationByFleet[fleetIdOf(unit)] || {};
          const meta = unit?.metadata || {};
          return (
            <div key={fleetIdOf(unit)} className={`ambulance-fleet-card is-${status.toLowerCase()}`}>
              <div className="ambulance-fleet-top">
                <strong>{vehicleNumber(unit)}</strong>
                <span>{status}</span>
              </div>
              <p>{meta.model || meta.registrationPlate || "Fleet unit"} · {meta.vehicleType || meta.capabilityLevel || "ALS/BLS ready"}</p>
              <small>
                <ModuleIcon name="my_location" className="w-3.5 h-3.5" />
                {latest.address || `${latest.latitude || meta.latitude || "0"}, ${latest.longitude || meta.longitude || "0"}`}
              </small>
              <small className={new Date(String(latest.capturedAt || latest.createdAt || latest.updatedAt || "")).getTime() && Date.now() - new Date(String(latest.capturedAt || latest.createdAt || latest.updatedAt || "")).getTime() > 90000 ? "is-stale" : ""}>
                <ModuleIcon name="schedule" className="w-3.5 h-3.5" /> {gpsAgeLabel(latest.capturedAt || latest.createdAt || latest.updatedAt)}
              </small>
              <small>
                <ModuleIcon name="radio" className="w-3.5 h-3.5" />
                Crew: {unit?.activeDispatchId ? "Assigned to active dispatch" : "Available for assignment"}
              </small>
              <small>
                <ModuleIcon name="build" className="w-3.5 h-3.5" />
                Insurance {formatDate(meta.insuranceExpiry)} · Inspection {formatDate(meta.roadLicenseExpiry)}
              </small>
              <button className="ambulance-maintenance-link" onClick={() => openFleetAction(unit)} type="button">
                <ModuleIcon name="build" className="w-3.5 h-3.5" /> Maintenance
              </button>
            </div>
          );
        })}
      </div>
      {maintenanceAlerts.length > 0 ? (
        <div className="ambulance-alert-strip">
          <ModuleIcon name="warning" /> {maintenanceAlerts.slice(0, 3).join(" · ")}
        </div>
      ) : null}
    </section>
  );

  const analyticsBoard = (
    <section className="ambulance-analytics">
      <div>
        <span>Average Response</span>
        <strong>{dashboard?.dispatch?.averageResponseMinutes || 0} min</strong>
        <small>Target 8 min urban response</small>
      </div>
      <div>
        <span>Active Dispatches</span>
        <strong>{dashboard?.dispatch?.active || 0}</strong>
        <small>Tracked through call, scene, and hospital arrival</small>
      </div>
      <div>
        <span>Fuel / Distance</span>
        <strong>{Math.round(Number(dashboard?.fuel?.totalDistanceKm || 0))} km</strong>
        <small>{Number(dashboard?.fuel?.totalLiters || 0).toLocaleString()} L recorded</small>
      </div>
      <div>
        <span>Revenue</span>
        <strong>Ksh {Number(dashboard?.finance?.revenue || 0).toLocaleString()}</strong>
        <small>Ambulance dispatch billing</small>
      </div>
    </section>
  );

  return (
    <>
      <SimpleModulePlaceholder
        title="Ambulance & Dispatch"
        subtitle="Call reception, dispatch, GPS tracking, pre-hospital care, pre-arrival alerts, maintenance, and response analytics."
        icon={<ModuleIcon name="ambulance" />}
        stats={[
          { label: "Active Dispatches", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : (dashboard?.dispatch?.active || 0), color: "#dc2626" },
          { label: "Fleet Available", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : (dashboard?.fleet?.available || 0), color: "#16a34a" },
          { label: "Maintenance", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : (dashboard?.fleet?.maintenance || 0), color: "#64748b" },
          { label: "Avg Response", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : `${dashboard?.dispatch?.averageResponseMinutes || 0} min`, color: "#2563eb" },
          { label: "Total Dispatches", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : (dashboard?.dispatch?.total || 0), color: "#7c3aed" },
          { label: "Revenue", value: loadError ? (loadDenied ? "Restricted" : "Load failed") : `Ksh ${Number(dashboard?.finance?.revenue || 0).toLocaleString()}`, color: "#0d9488" },
        ]}
        errorMessage={loadError}
        errorDenied={loadDenied}
        onRetry={() => void loadData()}
        columns={[
          { label: "Vehicle", key: "vehicle" },
          { label: "Scene Address", key: "location" },
          { label: "Patient", key: "patient" },
          { label: "Priority", key: "priority" },
          { label: "Response", key: "response" },
          { label: "Status", key: "status" },
          { label: "Actions", key: "actions" },
        ]}
        rows={rows}
        searchPlaceholder="Search dispatches by vehicle, scene, patient, priority..."
        searchKeys={["vehicle", "location", "patient", "priorityText", "statusText"]}
        useProvidedStats
        useProvidedRows
        useProvidedActions
        captureActions={false}
        afterSearchContent={
          <>
            {fleetBoard}
            {analyticsBoard}
          </>
        }
        actions={
          <div className="ambulance-action-bar">
            <button className="ambulance-workflow-btn is-dispatch" onClick={openDispatchModal} type="button">
              <ModuleIcon name="ambulance" /> Dispatch Ambulance
            </button>
            <button className="ambulance-workflow-btn is-fleet" onClick={() => setModal("fleet")} type="button">
              <ModuleIcon name="add_circle" /> Add Fleet Unit
            </button>
            <button
              className="ambulance-workflow-btn is-gps"
              onClick={() => activeDispatches[0] ? openDispatchAction("gps", activeDispatches[0]) : setNotice("Select an active dispatch before logging GPS.")}
              type="button"
            >
              <ModuleIcon name="navigation" /> GPS Ping
            </button>
            <button
              className="ambulance-workflow-btn is-alert"
              onClick={() => activeDispatches[0] ? openDispatchAction("preArrival", activeDispatches[0]) : setNotice("Select an active dispatch before sending pre-arrival notification.")}
              type="button"
            >
              <ModuleIcon name="notifications_active" /> Pre-Arrival Alert
            </button>
          </div>
        }
      />

      <StagedFormModal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        moduleTitle="Ambulance & EMS"
        moduleSubtitle="Dispatch, fleet, scene care & handoff"
        stages={[
          { key: "dispatch", title: "Dispatch Call", subtitle: "Assign capable unit" },
          { key: "fleet", title: "Fleet Unit", subtitle: "Register ambulance" },
          { key: "gps", title: "GPS Ping", subtitle: "Update telemetry", disabled: !selectedDispatch },
          { key: "scene", title: "Scene Report", subtitle: "Assess & treat", disabled: !selectedDispatch },
          { key: "preArrival", title: "Pre-Arrival Alert", subtitle: "Notify ED bay", disabled: !selectedDispatch },
          { key: "refusal", title: "Refusal of Care", subtitle: "Document waiver", disabled: !selectedDispatch },
          { key: "noPatient", title: "No Patient Found", subtitle: "Close empty run", disabled: !selectedDispatch },
          { key: "deceased", title: "Pre-Hospital Death", subtitle: "Release fleet", disabled: !selectedDispatch },
          { key: "maintenance", title: "Maintenance", subtitle: "Fleet service log", disabled: !selectedFleet },
        ]}
        activeStage={modal || "dispatch"}
        onStageChange={(stage) => {
          const next = stage as NonNullable<AmbulanceModal>;
          if (next === "dispatch" || next === "fleet" || (next === "maintenance" && selectedFleet) || (selectedDispatch && next !== "maintenance")) {
            setModal(next);
          }
        }}
        banner={
          selectedDispatch && modal && !["dispatch", "fleet", "maintenance"].includes(modal)
            ? { label: "ACTIVE DISPATCH", title: dispatchPatient(selectedDispatch), chip: String(selectedDispatch.status || "ACTIVE"), chipTone: "bad" }
            : undefined
        }
        heading={modal === "dispatch" ? "Call Reception and Dispatch" : modal === "fleet" ? "Fleet Unit" : modal === "maintenance" ? "Fleet Maintenance" : `${dispatchPatient(selectedDispatch)} · ${modal || ""}`}
        description="Emergency dispatch records are audited and synced in real time."
        hideFooter
        hidePrevNext
        maxWidthClass="max-w-4xl"
      >

            {modal === "dispatch" ? (
              <form onSubmit={submitDispatch} className="module-form-body">
                <div className="module-form-grid">
                  <label className="module-form-field">
                    <span>Available ambulance</span>
                    <select className="module-form-input" required value={dispatchForm.fleetId} onChange={(e) => setDispatchForm((p) => ({ ...p, fleetId: e.target.value }))}>
                      <option value="">Select nearest capable unit</option>
                      {availableFleet.map((unit) => (
                        <option key={fleetIdOf(unit)} value={fleetIdOf(unit)}>{vehicleNumber(unit)} ({unit?.metadata?.vehicleType || "ALS/BLS"})</option>
                      ))}
                    </select>
                    {(() => {
                      const sel = availableFleet.find((u) => fleetIdOf(u) === dispatchForm.fleetId);
                      const type = sel?.metadata?.vehicleType || "BLS";
                      if (dispatchPriority({ priority: dispatchForm.priority }) === "HIGH" && type === "BLS") {
                        return <div className="text-[10px] text-amber-700 font-bold mt-1">⚠️ Acuity Note: ALS / Critical Care unit recommended for High/Critical calls.</div>;
                      }
                      return null;
                    })()}
                  </label>
                  <label className="module-form-field">
                    <span>Call type</span>
                    <input className="module-form-input" required value={dispatchForm.callType} onChange={(e) => setDispatchForm((p) => ({ ...p, callType: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Call received at</span>
                    <input className="module-form-input" type="datetime-local" required value={dispatchForm.callReceivedAt} onChange={(e) => setDispatchForm((p) => ({ ...p, callReceivedAt: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Caller name</span>
                    <input className="module-form-input" required value={dispatchForm.callerName} onChange={(e) => setDispatchForm((p) => ({ ...p, callerName: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Caller phone</span>
                    <input className="module-form-input" required value={dispatchForm.callerPhone} onChange={(e) => setDispatchForm((p) => ({ ...p, callerPhone: e.target.value }))} />
                  </label>
                  <label className="module-form-field is-wide">
                    <span>Scene address</span>
                    <input className="module-form-input" required value={dispatchForm.location} onChange={(e) => setDispatchForm((p) => ({ ...p, location: e.target.value }))} />
                  </label>
                  {([['landmark','Landmark'],['county','County'],['subCounty','Sub-county']] as const).map(([key, label]) => <label key={key} className="module-form-field"><span>{label}</span><input className="module-form-input" value={dispatchForm[key]} onChange={(e) => setDispatchForm((p) => ({ ...p, [key]: e.target.value }))} /></label>)}
                  <label className="module-form-field">
                    <span>Priority</span>
                    <select className="module-form-input" value={dispatchForm.priority} onChange={(e) => setDispatchForm((p) => ({ ...p, priority: e.target.value }))}>
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="ROUTINE">Routine</option>
                    </select>
                  </label>
                  <label className="module-form-field">
                    <span>Destination</span>
                    <input className="module-form-input" required value={dispatchForm.destination} onChange={(e) => setDispatchForm((p) => ({ ...p, destination: e.target.value }))} />
                  </label>
                  <label className="module-form-field is-wide">
                    <span>Registered patient (optional)</span>
                    <select className="module-form-input" value={dispatchForm.patientId} onChange={(e) => {
                      const selected = patients.find((patient) => patientIdOf(patient) === e.target.value);
                      setDispatchForm((p) => ({ ...p, patientId: e.target.value, patientName: selected ? patientLabel(selected) : "" }));
                    }}>
                      <option value="">Unknown / not registered yet</option>
                      {patients.map((patient) => <option key={patientIdOf(patient)} value={patientIdOf(patient)}>{patientLabel(patient)}{patient?.mrn || patient?.patientCode ? ` · ${patient.mrn || patient.patientCode}` : ""}</option>)}
                    </select>
                  </label>
                  <label className="module-form-field"><span>Patient name (if unknown)</span><input className="module-form-input" value={dispatchForm.patientName} onChange={(e) => setDispatchForm((p) => ({ ...p, patientId: "", patientName: e.target.value }))} /></label>
                  <label className="module-form-field"><span>Number of patients</span><input className="module-form-input" type="number" min="1" value={dispatchForm.patientCount} onChange={(e) => setDispatchForm((p) => ({ ...p, patientCount: e.target.value }))} /></label>
                  <label className="module-form-field"><span>Consciousness</span><select className="module-form-input" value={dispatchForm.consciousness} onChange={(e) => setDispatchForm((p) => ({ ...p, consciousness: e.target.value }))}><option>Alert</option><option>Voice</option><option>Pain</option><option>Unresponsive</option></select></label>
                  <label className="module-form-field"><span>Breathing status</span><select className="module-form-input" value={dispatchForm.breathing} onChange={(e) => setDispatchForm((p) => ({ ...p, breathing: e.target.value }))}><option>Adequate</option><option>Difficulty</option><option>Absent</option></select></label>
                  <label className="module-form-field"><span>Trauma call</span><input type="checkbox" checked={dispatchForm.trauma} onChange={(e) => setDispatchForm((p) => ({ ...p, trauma: e.target.checked }))} /></label>
                  <label className="module-form-field is-wide">
                    <span>Reported condition</span>
                    <textarea className="module-form-input min-h-[80px]" required value={dispatchForm.condition} onChange={(e) => setDispatchForm((p) => ({ ...p, condition: e.target.value }))} />
                  </label>
                  <label className="module-form-field"><span>Scene hazards</span><textarea className="module-form-input min-h-[70px]" value={dispatchForm.hazards} onChange={(e) => setDispatchForm((p) => ({ ...p, hazards: e.target.value }))} placeholder="Traffic, fire, violence, chemicals..." /></label>
                  <label className="module-form-field"><span>Special requirements</span><textarea className="module-form-input min-h-[70px]" value={dispatchForm.specialRequirements} onChange={(e) => setDispatchForm((p) => ({ ...p, specialRequirements: e.target.value }))} placeholder="Isolation, bariatric, neonatal, equipment..." /></label>
                  <label className="module-form-field">
                    <span>Latitude</span>
                    <input className="module-form-input" value={dispatchForm.latitude} onChange={(e) => setDispatchForm((p) => ({ ...p, latitude: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Longitude</span>
                    <input className="module-form-input" value={dispatchForm.longitude} onChange={(e) => setDispatchForm((p) => ({ ...p, longitude: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Driver</span>
                    <select className="module-form-input" value={dispatchForm.driverId} onChange={(e) => setDispatchForm((p) => ({ ...p, driverId: e.target.value }))}>
                      <option value="">Unassigned</option>{staff.map((member) => <option key={`driver-${staffIdOf(member)}`} value={staffIdOf(member)}>{staffLabel(member)}</option>)}
                    </select>
                  </label>
                  <label className="module-form-field">
                    <span>Paramedic</span>
                    <select className="module-form-input" value={dispatchForm.paramedicId} onChange={(e) => setDispatchForm((p) => ({ ...p, paramedicId: e.target.value }))}>
                      <option value="">Unassigned</option>{staff.map((member) => <option key={`paramedic-${staffIdOf(member)}`} value={staffIdOf(member)}>{staffLabel(member)}</option>)}
                    </select>
                  </label>
                  <label className="module-form-field">
                    <span>Nurse</span>
                    <select className="module-form-input" value={dispatchForm.nurseId} onChange={(e) => setDispatchForm((p) => ({ ...p, nurseId: e.target.value }))}>
                      <option value="">Unassigned</option>{staff.map((member) => <option key={`nurse-${staffIdOf(member)}`} value={staffIdOf(member)}>{staffLabel(member)}</option>)}
                    </select>
                  </label>
                  <label className="module-form-field">
                    <span>EMT</span>
                    <select className="module-form-input" value={dispatchForm.emtId} onChange={(e) => setDispatchForm((p) => ({ ...p, emtId: e.target.value }))}>
                      <option value="">Unassigned</option>{staff.map((member) => <option key={`emt-${staffIdOf(member)}`} value={staffIdOf(member)}>{staffLabel(member)}</option>)}
                    </select>
                  </label>
                  <label className="module-form-field is-wide">
                    <span>Additional crew</span>
                    <input className="module-form-input" value={dispatchForm.otherCrew} onChange={(e) => setDispatchForm((p) => ({ ...p, otherCrew: e.target.value }))} placeholder="Names or roles of additional crew" />
                  </label>
                  <label className="module-form-field is-wide">
                    <span>Dispatcher notes</span>
                    <textarea className="module-form-input min-h-[70px]" value={dispatchForm.notes} onChange={(e) => setDispatchForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Instructions, access notes, caller updates, or routing constraints" />
                  </label>
                </div>
                <div className="module-form-footer">
                  <button className="topbar-logout-btn module-form-submit" disabled={saving || availableFleet.length === 0} type="submit">
                    {saving ? "Dispatching..." : "Dispatch Unit"}
                  </button>
                </div>
              </form>
            ) : null}

            {modal === "fleet" ? (
              <form onSubmit={createFleet} className="module-form-body">
                <div className="module-form-grid">
                  <label className="module-form-field">
                    <span>Vehicle number</span>
                    <input className="module-form-input" required value={fleetForm.vehicleNumber} onChange={(e) => setFleetForm((p) => ({ ...p, vehicleNumber: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Capability</span>
                    <select className="module-form-input" value={fleetForm.vehicleType} onChange={(e) => setFleetForm((p) => ({ ...p, vehicleType: e.target.value }))}>
                      <option value="ALS">ALS</option>
                      <option value="BLS">BLS</option>
                      <option value="CRITICAL_CARE">Critical care</option>
                      <option value="NEONATAL">Neonatal</option>
                      <option value="PAEDIATRIC">Paediatric</option>
                      <option value="MATERNITY">Maternity</option>
                      <option value="ISOLATION">Isolation</option>
                      <option value="BARIATRIC">Bariatric</option>
                      <option value="PATIENT_TRANSFER">Patient transfer</option>
                    </select>
                  </label>
                  <label className="module-form-field">
                    <span>Model</span>
                    <input className="module-form-input" value={fleetForm.model} onChange={(e) => setFleetForm((p) => ({ ...p, model: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Year</span>
                    <input className="module-form-input" type="number" value={fleetForm.year} onChange={(e) => setFleetForm((p) => ({ ...p, year: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Insurance expiry</span>
                    <input className="module-form-input" type="date" value={fleetForm.insuranceExpiry} onChange={(e) => setFleetForm((p) => ({ ...p, insuranceExpiry: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Inspection expiry</span>
                    <input className="module-form-input" type="date" value={fleetForm.roadLicenseExpiry} onChange={(e) => setFleetForm((p) => ({ ...p, roadLicenseExpiry: e.target.value }))} />
                  </label>
                </div>
                <div className="module-form-footer">
                  <button className="topbar-logout-btn module-form-submit" disabled={saving} type="submit">
                    {saving ? "Saving..." : "Add Ambulance"}
                  </button>
                </div>
              </form>
            ) : null}

            {modal === "gps" ? (
              <form onSubmit={submitGps} className="module-form-body">
                <div className="module-form-grid">
                  {Object.keys(defaultGpsForm).map((key) => (
                    <label key={key} className="module-form-field">
                      <span>{key.replace(/([A-Z])/g, " $1").toLowerCase()}</span>
                      <input className="module-form-input" required={key === "latitude" || key === "longitude"} value={(gpsForm as any)[key]} onChange={(e) => setGpsForm((p) => ({ ...p, [key]: e.target.value }))} />
                    </label>
                  ))}
                </div>
                <div className="module-form-footer">
                  <button className="topbar-logout-btn module-form-submit" disabled={saving} type="submit">
                    {saving ? "Updating..." : "Save GPS Ping"}
                  </button>
                </div>
              </form>
            ) : null}

            {modal === "scene" ? (
              <form onSubmit={submitSceneReport} className="module-form-body max-h-[75vh] overflow-y-auto space-y-4">
                {/* 1. Primary Survey ABCDE */}
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-3">
                  <div className="font-bold text-xs uppercase tracking-wider text-red-900 flex items-center gap-1.5">
                    <ModuleIcon name="warning" className="w-4 h-4 text-red-600" /> Primary Survey (ABCDE Framework)
                  </div>

                  {/* A: Airway */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-700">A - Airway Status</span>
                      <select className="module-form-input mt-1" value={abcdeForm.airwayStatus} onChange={(e) => setAbcdeForm((p) => ({ ...p, airwayStatus: e.target.value }))}>
                        <option>Patent</option><option>Stridor / Partially Obstructed</option><option>Obstructed / Vomitus</option><option>Intubated (ETT)</option>
                      </select>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Airway Adjunct</span>
                      <select className="module-form-input mt-1" value={abcdeForm.airwayAdjunct} onChange={(e) => setAbcdeForm((p) => ({ ...p, airwayAdjunct: e.target.value }))}>
                        <option>None</option><option>Oropharyngeal (OPA)</option><option>Nasopharyngeal (NPA)</option><option>Supraglottic (iGel/LMA)</option><option>Endotracheal Tube</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2 pt-4">
                      <label className="ambulance-checkbox-line">
                        <input type="checkbox" checked={abcdeForm.cCollarApplied} onChange={(e) => setAbcdeForm((p) => ({ ...p, cCollarApplied: e.target.checked }))} />
                        C-Spine Collar Applied
                      </label>
                    </div>
                    <div className="flex items-center gap-2 pt-4">
                      <label className="ambulance-checkbox-line">
                        <input type="checkbox" checked={abcdeForm.suctionUsed} onChange={(e) => setAbcdeForm((p) => ({ ...p, suctionUsed: e.target.checked }))} />
                        Suction Performed
                      </label>
                    </div>
                  </div>

                  {/* B: Breathing */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs border-t pt-2">
                    <div>
                      <span className="font-bold text-slate-700">B - Effort</span>
                      <select className="module-form-input mt-1" value={abcdeForm.breathingEffort} onChange={(e) => setAbcdeForm((p) => ({ ...p, breathingEffort: e.target.value }))}>
                        <option>Normal</option><option>Labored / Retractions</option><option>Shallow / Agonal</option><option>Apneic (BVM Ventilated)</option>
                      </select>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Resp Rate (/min)</span>
                      <input className="module-form-input mt-1" type="number" value={abcdeForm.respiratoryRate} onChange={(e) => setAbcdeForm((p) => ({ ...p, respiratoryRate: e.target.value }))} />
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">SpO2 (%)</span>
                      <input className="module-form-input mt-1" type="number" value={abcdeForm.spo2Percent} onChange={(e) => setAbcdeForm((p) => ({ ...p, spo2Percent: e.target.value }))} />
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">O2 Therapy (Lpm)</span>
                      <input className="module-form-input mt-1" type="number" value={abcdeForm.supplementalO2Lpm} onChange={(e) => setAbcdeForm((p) => ({ ...p, supplementalO2Lpm: e.target.value }))} />
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Breath Sounds</span>
                      <select className="module-form-input mt-1" value={abcdeForm.breathSounds} onChange={(e) => setAbcdeForm((p) => ({ ...p, breathSounds: e.target.value }))}>
                        <option>Clear bilaterally</option><option>Wheezing / Bronchospasm</option><option>Crackles / Rales</option><option>Diminished / Absent</option>
                      </select>
                    </div>
                  </div>

                  {/* C: Circulation */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs border-t pt-2">
                    <div>
                      <span className="font-bold text-slate-700">C - Pulse Rate (bpm)</span>
                      <input className="module-form-input mt-1" type="number" value={abcdeForm.pulseRate} onChange={(e) => setAbcdeForm((p) => ({ ...p, pulseRate: e.target.value }))} />
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">BP Systolic / Diastolic</span>
                      <div className="flex items-center gap-1 mt-1">
                        <input className="module-form-input" placeholder="120" value={abcdeForm.bpSystolic} onChange={(e) => setAbcdeForm((p) => ({ ...p, bpSystolic: e.target.value }))} />
                        <span>/</span>
                        <input className="module-form-input" placeholder="80" value={abcdeForm.bpDiastolic} onChange={(e) => setAbcdeForm((p) => ({ ...p, bpDiastolic: e.target.value }))} />
                      </div>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Capillary Refill</span>
                      <select className="module-form-input mt-1" value={abcdeForm.capRefill} onChange={(e) => setAbcdeForm((p) => ({ ...p, capRefill: e.target.value }))}>
                        <option>&lt;2s (Normal)</option><option>&gt;2s (Delayed / Shock)</option>
                      </select>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Vascular Access</span>
                      <input className="module-form-input mt-1" placeholder="18G Left Forearm" value={abcdeForm.ivAccessGauge} onChange={(e) => setAbcdeForm((p) => ({ ...p, ivAccessGauge: e.target.value }))} />
                    </div>
                    <div className="flex flex-col gap-1 pt-3">
                      <label className="ambulance-checkbox-line text-[11px]">
                        <input type="checkbox" checked={abcdeForm.bleedingControlled} onChange={(e) => setAbcdeForm((p) => ({ ...p, bleedingControlled: e.target.checked }))} />
                        Bleeding Controlled
                      </label>
                      <label className="ambulance-checkbox-line text-[11px]">
                        <input type="checkbox" checked={abcdeForm.tourniquetApplied} onChange={(e) => setAbcdeForm((p) => ({ ...p, tourniquetApplied: e.target.checked }))} />
                        Tourniquet Applied
                      </label>
                    </div>
                  </div>

                  {/* D & E: Disability & Exposure */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs border-t pt-2">
                    <div>
                      <span className="font-bold text-slate-700">D - AVPU Score</span>
                      <select className="module-form-input mt-1 font-bold" value={abcdeForm.avpu} onChange={(e) => setAbcdeForm((p) => ({ ...p, avpu: e.target.value }))}>
                        <option>Alert</option><option>Voice</option><option>Pain</option><option>Unresponsive</option>
                      </select>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">GCS Total (3-15)</span>
                      <input className="module-form-input mt-1" type="number" min="3" max="15" value={abcdeForm.gcsTotal} onChange={(e) => setAbcdeForm((p) => ({ ...p, gcsTotal: e.target.value }))} />
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Blood Glucose (mmol/L)</span>
                      <input className="module-form-input mt-1" type="number" step="0.1" value={abcdeForm.bloodGlucoseMmol} onChange={(e) => setAbcdeForm((p) => ({ ...p, bloodGlucoseMmol: e.target.value }))} />
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">E - Core Temp (°C)</span>
                      <input className="module-form-input mt-1" type="number" step="0.1" value={abcdeForm.tempCelsius} onChange={(e) => setAbcdeForm((p) => ({ ...p, tempCelsius: e.target.value }))} />
                    </div>
                    <div className="flex items-center gap-2 pt-4">
                      <label className="ambulance-checkbox-line">
                        <input type="checkbox" checked={abcdeForm.thermalBlanket} onChange={(e) => setAbcdeForm((p) => ({ ...p, thermalBlanket: e.target.checked }))} />
                        Thermal Blanket
                      </label>
                    </div>
                  </div>
                </div>

                {/* 2. Serial 4-Point Milestone Vitals */}
                <div className="p-3 bg-slate-50 border rounded-xl space-y-2">
                  <div className="font-bold text-xs uppercase tracking-wider text-slate-700">
                    Serial Timestamped Vitals (4-Point Milestone Tracking)
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    {(["scene", "departure", "enRoute", "handover"] as const).map((col) => (
                      <div key={col} className="p-2 border rounded-lg bg-white space-y-1">
                        <div className="font-bold text-slate-800 text-center uppercase tracking-wider text-[11px] border-b pb-1">
                          {col === "scene" ? "1. Scene Arrival" : col === "departure" ? "2. Departure" : col === "enRoute" ? "3. En-Route" : "4. Handover"}
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500">BP (mmHg)</span>
                          <input className="module-form-input text-xs p-1" placeholder="120/80" value={serialVitals[col].bp} onChange={(e) => setSerialVitals((p) => ({ ...p, [col]: { ...p[col], bp: e.target.value } }))} />
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <div>
                            <span className="text-[10px] text-slate-500">HR</span>
                            <input className="module-form-input text-xs p-1" placeholder="78" value={serialVitals[col].hr} onChange={(e) => setSerialVitals((p) => ({ ...p, [col]: { ...p[col], hr: e.target.value } }))} />
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500">RR</span>
                            <input className="module-form-input text-xs p-1" placeholder="16" value={serialVitals[col].rr} onChange={(e) => setSerialVitals((p) => ({ ...p, [col]: { ...p[col], rr: e.target.value } }))} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <div>
                            <span className="text-[10px] text-slate-500">SpO2 %</span>
                            <input className="module-form-input text-xs p-1" placeholder="98" value={serialVitals[col].spo2} onChange={(e) => setSerialVitals((p) => ({ ...p, [col]: { ...p[col], spo2: e.target.value } }))} />
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500">GCS</span>
                            <input className="module-form-input text-xs p-1" placeholder="15" value={serialVitals[col].gcs} onChange={(e) => setSerialVitals((p) => ({ ...p, [col]: { ...p[col], gcs: e.target.value } }))} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Handover & Pre-Arrival Alert */}
                <div className="p-3 bg-slate-50 border rounded-xl space-y-2">
                  <div className="font-bold text-xs uppercase tracking-wider text-slate-700">Hospital Handover & Transmission</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-700">Receiving Clinician</span>
                      <input className="module-form-input mt-1" placeholder="Dr. / Nurse Name" value={sceneForm.receivingClinician} onChange={(e) => setSceneForm((p) => ({ ...p, receivingClinician: e.target.value }))} />
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Handover Completed By</span>
                      <input className="module-form-input mt-1" placeholder="Paramedic Name" value={sceneForm.handoverCompletedBy} onChange={(e) => setSceneForm((p) => ({ ...p, handoverCompletedBy: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700 text-xs">Handover Summary Notes</span>
                    <textarea rows={2} className="module-form-input mt-1 text-xs" placeholder="Summary of clinical status, pre-hospital response, and belongings handed over..." value={sceneForm.handoverNotes} onChange={(e) => setSceneForm((p) => ({ ...p, handoverNotes: e.target.value }))} />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <label className="ambulance-checkbox-line text-xs font-bold text-blue-900">
                      <input type="checkbox" checked={sceneForm.sendPreArrival} onChange={(e) => setSceneForm((p) => ({ ...p, sendPreArrival: e.target.checked }))} />
                      Transmit Real-Time Pre-Arrival Alert to Receiving ED
                    </label>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-600">ETA:</span>
                      <input type="number" className="module-form-input w-16 p-1 text-xs" value={sceneForm.etaMinutes} onChange={(e) => setSceneForm((p) => ({ ...p, etaMinutes: e.target.value }))} />
                      <span className="text-slate-600">min</span>
                    </div>
                  </div>
                </div>

                <div className="module-form-footer pt-2">
                  <button className="topbar-logout-btn module-form-submit w-full" disabled={saving} type="submit">
                    {saving ? "Transmitting Pre-Hospital Report..." : "Transmit ABCDE Scene Report"}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Special Transport Outcome 1: Patient Refusal (AMA) */}
            {modal === "refusal" ? (
              <form onSubmit={submitRefusal} className="module-form-body space-y-3">
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-1">
                  <div className="font-bold text-xs uppercase text-red-900">Patient Refusal of Transport Against Medical Advice (AMA)</div>
                  <div className="text-[11px] text-red-700">
                    Document that the patient has capacity, understands the potential risks (including clinical deterioration and death), and refuses transport.
                  </div>
                </div>

                <label className="module-form-field is-wide">
                  <span>Mental Capacity Assessment</span>
                  <input className="module-form-input" required value={refusalForm.assessment} onChange={(e) => setRefusalForm((p) => ({ ...p, assessment: e.target.value }))} />
                </label>

                <label className="module-form-field is-wide">
                  <span>Reason for Refusing Transport</span>
                  <input className="module-form-input" required value={refusalForm.reason} onChange={(e) => setRefusalForm((p) => ({ ...p, reason: e.target.value }))} />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="module-form-field">
                    <span>Witness Name / Relation</span>
                    <input className="module-form-input" required value={refusalForm.witness} onChange={(e) => setRefusalForm((p) => ({ ...p, witness: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Lead Clinician / Paramedic</span>
                    <input className="module-form-input" required value={refusalForm.clinicianName} onChange={(e) => setRefusalForm((p) => ({ ...p, clinicianName: e.target.value }))} />
                  </label>
                </div>

                <label className="ambulance-checkbox-line text-xs font-bold text-slate-800 pt-2">
                  <input type="checkbox" checked={refusalForm.risksExplained} onChange={(e) => setRefusalForm((p) => ({ ...p, risksExplained: e.target.checked }))} />
                  Risks of refusing care (including death/disability) were explained and acknowledged
                </label>

                <div className="module-form-footer pt-3">
                  <button className="topbar-logout-btn module-form-submit w-full" style={{ backgroundColor: "#dc2626" }} disabled={saving} type="submit">
                    {saving ? "Documenting Refusal..." : "Confirm Patient Refusal (Close Dispatch)"}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Special Transport Outcome 2: No Patient Found */}
            {modal === "noPatient" ? (
              <form onSubmit={submitNoPatient} className="module-form-body space-y-3">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                  <div className="font-bold text-xs uppercase text-amber-900">No Patient Found at Scene</div>
                  <div className="text-[11px] text-amber-700">
                    Document search efforts at the dispatch location when no patient is located.
                  </div>
                </div>

                <label className="module-form-field">
                  <span>Reason Category</span>
                  <select className="module-form-input" value={noPatientForm.reason} onChange={(e) => setNoPatientForm((p) => ({ ...p, reason: e.target.value }))}>
                    <option value="GONE_ON_ARRIVAL">Gone on Arrival / Left Scene</option>
                    <option value="FALSE_ALARM">False Alarm / Hoax Call</option>
                    <option value="INACCURATE_ADDRESS">Inaccurate Address / Unable to Locate</option>
                    <option value="CANCELLED_BY_CALLER">Cancelled by Caller / Alternate Transport</option>
                  </select>
                </label>

                <label className="module-form-field is-wide">
                  <span>Search Documentation & Area Notes</span>
                  <textarea rows={3} className="module-form-input" required value={noPatientForm.notes} onChange={(e) => setNoPatientForm((p) => ({ ...p, notes: e.target.value }))} />
                </label>

                <div className="module-form-footer pt-3">
                  <button className="topbar-logout-btn module-form-submit w-full" style={{ backgroundColor: "#d97706" }} disabled={saving} type="submit">
                    {saving ? "Submitting..." : "Confirm No Patient Found (Release Fleet)"}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Special Transport Outcome 3: Deceased at Scene */}
            {modal === "deceased" ? (
              <form onSubmit={submitDeceased} className="module-form-body space-y-3">
                <div className="p-3 bg-slate-900 text-white rounded-xl space-y-1">
                  <div className="font-bold text-xs uppercase text-red-400">Pre-Hospital Pronouncement / Deceased at Scene</div>
                  <div className="text-[11px] text-slate-300">
                    Document irreversible cessation of vital signs, legal police notification, and chain of custody.
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="module-form-field">
                    <span>Pronouncement Time</span>
                    <input type="datetime-local" className="module-form-input" value={deceasedForm.deathTime} onChange={(e) => setDeceasedForm((p) => ({ ...p, deathTime: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Pronounced By</span>
                    <input className="module-form-input" required value={deceasedForm.pronouncedBy} onChange={(e) => setDeceasedForm((p) => ({ ...p, pronouncedBy: e.target.value }))} />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="module-form-field">
                    <span>Police Occurrence Book (OB) No.</span>
                    <input className="module-form-input" required placeholder="OB 12/23/11/2026" value={deceasedForm.policeObNumber} onChange={(e) => setDeceasedForm((p) => ({ ...p, policeObNumber: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Body Custody Handover</span>
                    <input className="module-form-input" value={deceasedForm.bodyHandedOverTo} onChange={(e) => setDeceasedForm((p) => ({ ...p, bodyHandedOverTo: e.target.value }))} />
                  </label>
                </div>

                <label className="module-form-field is-wide">
                  <span>Clinical Assessment & Findings</span>
                  <textarea rows={2} className="module-form-input" value={deceasedForm.assessment} onChange={(e) => setDeceasedForm((p) => ({ ...p, assessment: e.target.value }))} />
                </label>

                <div className="module-form-footer pt-3">
                  <button className="topbar-logout-btn module-form-submit w-full" style={{ backgroundColor: "#1e293b" }} disabled={saving} type="submit">
                    {saving ? "Recording..." : "Record Pre-Hospital Death & Release Fleet"}
                  </button>
                </div>
              </form>
            ) : null}

            {modal === "preArrival" ? (
              <form onSubmit={submitPreArrival} className="module-form-body">
                <div className="module-form-grid">
                  <label className="module-form-field is-wide">
                    <span>Notification message</span>
                    <textarea className="module-form-input min-h-[100px]" required value={preArrivalForm.message} onChange={(e) => setPreArrivalForm((p) => ({ ...p, message: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>ETA minutes</span>
                    <input className="module-form-input" type="number" min="0" value={preArrivalForm.etaMinutes} onChange={(e) => setPreArrivalForm((p) => ({ ...p, etaMinutes: e.target.value }))} />
                  </label>
                  <label className="module-form-field">
                    <span>Acuity</span>
                    <select className="module-form-input" value={preArrivalForm.acuity} onChange={(e) => setPreArrivalForm((p) => ({ ...p, acuity: e.target.value }))}>
                      <option>Critical</option>
                      <option>Urgent</option>
                      <option>Stable</option>
                    </select>
                  </label>
                  <label className="module-form-field">
                    <span>Receiving unit</span>
                    <input className="module-form-input" required value={preArrivalForm.receivingUnit} onChange={(e) => setPreArrivalForm((p) => ({ ...p, receivingUnit: e.target.value }))} />
                  </label>
                  <label className="module-form-field is-wide">
                    <span>Treatment given</span>
                    <textarea className="module-form-input min-h-[80px]" value={preArrivalForm.treatmentGiven} onChange={(e) => setPreArrivalForm((p) => ({ ...p, treatmentGiven: e.target.value }))} />
                  </label>
                </div>
                <div className="module-form-footer">
                  <button className="topbar-logout-btn module-form-submit" disabled={saving} type="submit">
                    {saving ? "Sending..." : "Send Alert"}
                  </button>
                </div>
              </form>
            ) : null}

            {modal === "maintenance" ? (
              <form onSubmit={submitMaintenance} className="module-form-body">
                <div className="module-form-grid">
                  <label className="module-form-field">
                    <span>Fleet status</span>
                    <select className="module-form-input" value={maintenanceForm.status} onChange={(e) => setMaintenanceForm((p) => ({ ...p, status: e.target.value }))}>
                      <option value="AVAILABLE">Available</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="OUT_OF_SERVICE">Out of service</option>
                    </select>
                  </label>
                  {(["odometerKm", "mileageKm", "liters", "cost"] as const).map((key) => (
                    <label key={key} className="module-form-field">
                      <span>{key}</span>
                      <input className="module-form-input" type="number" value={maintenanceForm[key]} onChange={(e) => setMaintenanceForm((p) => ({ ...p, [key]: e.target.value }))} />
                    </label>
                  ))}
                  <label className="module-form-field is-wide">
                    <span>Service notes</span>
                    <textarea className="module-form-input min-h-[90px]" value={maintenanceForm.serviceNotes} onChange={(e) => setMaintenanceForm((p) => ({ ...p, serviceNotes: e.target.value }))} />
                  </label>
                </div>
                <div className="module-form-footer">
                  <button className="topbar-logout-btn module-form-submit" disabled={saving} type="submit">
                    {saving ? "Saving..." : "Save Maintenance"}
                  </button>
                </div>
              </form>
            ) : null}
      </StagedFormModal>

      {notice ? (
        <div className={`ambulance-notification is-${noticeTone(notice)}`} role="status" aria-live="polite">
          <div className="ambulance-notification-icon"><ModuleIcon name={noticeIcon(notice)} /></div>
          <div className="ambulance-notification-copy">
            <strong>{noticeTone(notice) === "success" ? "Completed" : noticeTone(notice)}</strong>
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice("")} className="ambulance-notification-close" type="button" aria-label="Dismiss notification">×</button>
          <div className="ambulance-notification-progress" aria-hidden="true" />
        </div>
      ) : null}

      {loading ? <div className="module-toast">Loading ambulance module...</div> : null}
    </>
  );
}
