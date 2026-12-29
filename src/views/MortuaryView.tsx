
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { api } from "../lib/api";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { useLiveRefresh } from "../lib/liveRefresh";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";

type MortuaryRecord = {
  id: string;
  mortuaryNumber?: string;
  source?: string;
  patientId?: string | null;
  patientCode?: string;
  deceasedName?: string;
  isUnidentified?: boolean;
  clothingDescription?: string;
  physicalMarks?: string;
  foundLocation?: string;
  gender?: string;
  age?: number | null;
  nationalId?: string;
  nextOfKinName?: string;
  nextOfKinPhone?: string;
  certifyingDoctor?: string;
  placeOfDeath?: string;
  deathClassification?: string;
  attendingDepartment?: string;
  ward?: string;
  room?: string;
  bed?: string;
  bodyTag?: string;
  identityVerified?: boolean;
  dateOfDeath?: string;
  causeOfDeath?: string;
  bodyReleased?: boolean;
  status?: string;
  daysInMortuary?: number;
  policeHold?: boolean;
  policeCaseNumber?: string;
  holdReason?: string;
  storage?: { unit?: string; room?: string; rack?: string; tray?: string };
  movements?: Array<{ fromLocation?: string; toLocation?: string; reason?: string; movedBy?: string; witnessedBy?: string; movedAt?: string; notes?: string }>;
  belongings?: { items?: Array<{ itemType: string; description: string; category?: string; serialOrTag?: string; storageLocation?: string }>; bagTagNumber?: string; intakeStaffName?: string; mortuaryAttendantName?: string; recordedAt?: string; released?: boolean; releaseDetails?: any } | null;
  verificationMatrix?: { gate1Certificate: boolean; gate2LegalPolice: boolean; gate3Financial: boolean; gate4Identity: boolean; allGatesCleared: boolean };
  certificate?: { certificateSerial?: string; issuedAt?: string; receivedBy?: string; signed?: boolean } | null;
  police?: { policeCaseNumber?: string; clearanceReceived?: boolean; investigatingOfficer?: string; policeStation?: string } | null;
  embalming?: { embalmedAt?: string; fluidType?: string; feeAmount?: number; billing?: any } | null;
  release?: any;
  billing?: { outstandingAmount?: number; totalAmount?: number; paidAmount?: number };
  notes?: string;
};

type Dashboard = {
  totals?: {
    capacity?: number;
    activeBodies?: number;
    availableSpaces?: number;
    releasesToday?: number;
    policeHolds?: number;
    overstayCount?: number;
    unclaimedBodies?: number;
  };
  storageMap?: Array<{ unit: string; total: number; holds: number; overstay: number }>;
};

type Modal = "reception" | "allocate" | "certificate" | "police" | "embalming" | "release" | "movement" | "belongings" | "releaseBelongings" | null;

const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const today = () => new Date().toISOString().slice(0, 10);
const MORTUARY_API = "/tenant/mortuary";

const readCheckedInPatient = () => {
  if (typeof window === "undefined") return {};
  try {
    const states = JSON.parse(window.localStorage.getItem("hmis_patient_module_states") || "{}");
    return states?.mortuary || {};
  } catch {
    return {};
  }
};

const numberValue = (value: unknown, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const noticeTone = (message: string) => {
  const lower = message.toLowerCase();
  if (lower.includes("failed") || lower.includes("cannot") || lower.includes("requires")) return "error";
  if (lower.includes("hold") || lower.includes("maternal") || lower.includes("alert")) return "warning";
  if (lower.includes("saved") || lower.includes("issued") || lower.includes("released") || lower.includes("assigned")) return "success";
  return "info";
};

const patientNameFromState = (state: any) =>
  String(state?.patientName || state?.name || [state?.firstName, state?.lastName].filter(Boolean).join(" ")).trim();

const storageKey = (row: MortuaryRecord) =>
  [row.storage?.unit, row.storage?.room, row.storage?.rack, row.storage?.tray].map((part) => String(part || "").trim()).filter(Boolean).join("-");

const formatDate = (value?: string) => {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Not recorded";
  return date.toLocaleDateString();
};

export default function MortuaryView() {
  const [dashboard, setDashboard] = useState<Dashboard>({});
  const [records, setRecords] = useState<MortuaryRecord[]>([]);
  const [selected, setSelected] = useState<MortuaryRecord | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkedInPatient, setCheckedInPatient] = useState<any>({});
  const [storageCollapsed, setStorageCollapsed] = useState(false);
  const [detailRecord, setDetailRecord] = useState<MortuaryRecord | null>(null);
  const [waitingListOpen, setWaitingListOpen] = useState(false);
  const [waitingListLoading, setWaitingListLoading] = useState(false);
  const [waitingListRows, setWaitingListRows] = useState<any[]>([]);

  const [reception, setReception] = useState({
    source: "INTERNAL",
    patientId: "",
    deceasedName: "",
    isUnidentified: false,
    clothingDescription: "",
    physicalMarks: "",
    foundLocation: "",
    dateOfDeath: nowLocal(),
    causeOfDeath: "",
    gender: "",
    age: "",
    nationalId: "",
    nextOfKinName: "",
    nextOfKinPhone: "",
    certifyingDoctor: "",
    placeOfDeath: "Hospital",
    deathClassification: "UNKNOWN_CAUSE",
    attendingDepartment: "",
    ward: "",
    room: "",
    bed: "",
    bodyTag: "",
    identityVerified: false,
    bodyReceivedFrom: "Ward",
    bodyCondition: "Fresh",
    belongingsReceived: "No",
    storageUnit: "STANDARD-4C",
    storageRoom: "Cold Room A",
    storageRack: "Rack 1",
    storageTray: "C-001",
    policeHold: false,
    policeCaseNumber: "",
    holdReason: "",
    notes: "",
  });
  const [allocation, setAllocation] = useState({ storageUnit: "STANDARD-4C", storageRoom: "Cold Room A", storageRack: "Rack 1", storageTray: "C-001", policeHold: false, holdReason: "", notes: "" });
  const [certificate, setCertificate] = useState({ certificateSerial: "", issuedAt: today(), receivedBy: "", placeOfDeath: "Hospital", immediateCause: "", underlyingCause: "", certifyingDoctor: "", doctorSignature: "", hospitalStamp: true, notes: "" });
  const [police, setPolice] = useState({ policeCaseNumber: "", investigatingOfficer: "", policeStation: "", policeSurgeonExamDate: today(), p3Reference: "", clearanceReceived: false, clearanceDocument: "", notes: "" });
  const [embalming, setEmbalming] = useState({ embalmedAt: nowLocal(), fluidType: "Formalin based arterial fluid", fluidVolumeMl: "4000", bodyConditionBefore: "Fresh", techniqueUsed: "Arterial embalming", durationMinutes: "90", contractorName: "", contractorCharge: "0", feeAmount: "0", notes: "" });
  const [release, setRelease] = useState({ releaseDate: nowLocal(), releasedToName: "", releasedToNationalId: "", releasedToPhone: "", relationship: "", paymentVerified: false, docsVerified: false, signatureCaptured: false, legalClearanceVerified: false, policeClearanceVerified: false, deathCertificateIssued: false, releaseCertificateNo: "", billAmount: "0", paidAmount: "0", financialWaiverApproved: false, waiverReason: "", claimantIdVerified: false, notes: "" });
  const [movement, setMovement] = useState({ fromLocation: "Cold Storage", toLocation: "Autopsy Suite", reason: "Post-Mortem Examination", movedBy: "", witnessedBy: "", notes: "" });
  const [belongings, setBelongings] = useState({ itemsText: "Watch, Wallet, Mobile phone, Clothing", bagTagNumber: "", intakeStaffName: "", mortuaryAttendantName: "", notes: "" });
  const [releaseBelongings, setReleaseBelongings] = useState({ releasedToName: "", releasedToNationalId: "", relationship: "Next of Kin", attendantName: "", signatureConfirmed: true, notes: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashboardResult, recordsResult] = await Promise.allSettled([
        api.get(`${MORTUARY_API}/dashboard`),
        api.get(`${MORTUARY_API}/records`, { params: { limit: 300, search: search.trim() || undefined, status: status === "ALL" ? undefined : status } }),
      ]);
      setDashboard(dashboardResult.status === "fulfilled" ? dashboardResult.value.data || {} : {});
      if (recordsResult.status === "fulfilled") {
        const payload = recordsResult.value.data;
        setRecords(Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : []);
      }
      const failed = [dashboardResult, recordsResult].filter((result) => result.status === "rejected");
      if (failed.length) {
        const firstError = failed[0].status === "rejected" ? failed[0].reason : null;
        setNotice(`Mortuary data partially unavailable: ${firstError?.response?.data?.message || firstError?.message || "refresh to retry"}`);
      }
    } catch (err: any) {
      setNotice(`Mortuary data failed to load: ${err?.response?.data?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const patient = readCheckedInPatient();
    setCheckedInPatient(patient);
    setReception((prev) => ({
      ...prev,
      patientId: String(patient?.patientId || patient?.id || ""),
      deceasedName: patientNameFromState(patient),
      gender: String(patient?.gender || ""),
      nationalId: String(patient?.idNumber || patient?.nationalId || ""),
      nextOfKinName: String(patient?.nextOfKinName || ""),
      nextOfKinPhone: String(patient?.nextOfKinPhone || ""),
      causeOfDeath: String(patient?.diagnosis || patient?.admittingDiagnosis || ""),
      source: patient?.patientId || patient?.id ? "INTERNAL" : "EXTERNAL",
    }));
    void loadData();
  }, []);

  useLiveRefresh(loadData, { intervalMs: 30000 });

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 250);
    return () => window.clearTimeout(timer);
    // Search and status are authoritative backend filters; refresh the register when either changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  const loadWaitingList = async () => {
    setWaitingListLoading(true);
    try {
      const response = await api.get("/opd/queue/board", { params: { departmentId: "MORTUARY" } });
      const payload = response.data?.data || response.data || {};
      setWaitingListRows(Array.isArray(payload?.tokens) ? payload.tokens : Array.isArray(payload) ? payload : []);
    } catch (error: any) {
      setWaitingListRows([]);
      setNotice(`Mortuary waiting list could not be loaded: ${error?.response?.data?.message || error?.message || "retry"}`);
    } finally {
      setWaitingListLoading(false);
    }
  };

  useEffect(() => {
    const handleWaitingList = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleId?: number; departmentId?: string }>).detail || {};
      if (Number(detail.moduleId) !== 27 && detail.departmentId !== "MORTUARY") return;
      setModal(null);
      setDetailRecord(null);
      setWaitingListOpen(true);
      void loadWaitingList();
    };
    window.addEventListener("hmis:open-module-waiting-list", handleWaitingList);
    return () => window.removeEventListener("hmis:open-module-waiting-list", handleWaitingList);
  }, []);

  useWorkspaceSectionSync({
    moduleId: 27,
    onOverview: () => {
      setModal(null);
      setDetailRecord(null);
      setWaitingListOpen(false);
    },
    onAction: (action) => {
      setWaitingListOpen(false);
      const targetRecord =
        selected ||
        detailRecord ||
        records.find((row) => !row.bodyReleased) ||
        records[0] ||
        undefined;
      if (action === "reception") {
        setDetailRecord(null);
        openModal("reception");
      } else if (
        action === "allocate" ||
        action === "movement" ||
        action === "belongings" ||
        action === "releaseBelongings" ||
        action === "certificate" ||
        action === "police" ||
        action === "embalming" ||
        action === "release"
      ) {
        setDetailRecord(null);
        openModal(action, targetRecord);
      }
    },
  });

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((row) => {
      if (status !== "ALL" && String(row.status || "").toUpperCase() !== status) return false;
      if (!q) return true;
      return [
        row.mortuaryNumber,
        row.deceasedName,
        row.patientCode,
        row.patientId,
        row.nationalId,
        row.nextOfKinName,
        row.nextOfKinPhone,
        row.causeOfDeath,
        row.certifyingDoctor,
        row.status,
        row.storage?.unit,
        row.storage?.room,
        row.storage?.rack,
        row.storage?.tray,
        row.policeCaseNumber,
        row.police?.policeCaseNumber,
        row.police?.investigatingOfficer,
        row.police?.policeStation,
        row.certificate?.certificateSerial,
        row.certificate?.receivedBy,
        row.release?.releasedToName,
        row.release?.releasedToNationalId,
      ].join(" ").toLowerCase().includes(q);
    });
  }, [records, search, status]);

  const activeRecords = records.filter((row) => !row.bodyReleased);
  const stats = dashboard.totals || {};
  const capacity = numberValue(stats.capacity, 24);
  const liveStats = {
    capacity,
    activeBodies: numberValue(stats.activeBodies, activeRecords.length),
    availableSpaces: numberValue(stats.availableSpaces, Math.max(0, capacity - activeRecords.length)),
    releasesToday: numberValue(stats.releasesToday, records.filter((row) => row.bodyReleased && String(row.release?.releaseDate || "").slice(0, 10) === today()).length),
    policeHolds: numberValue(stats.policeHolds, activeRecords.filter((row) => row.policeHold).length),
    overstayCount: numberValue(stats.overstayCount, activeRecords.filter((row) => numberValue(row.daysInMortuary) >= 14).length),
  };
  const compartments = Array.from({ length: 24 }, (_, index) => {
    const tray = `C-${String(index + 1).padStart(3, "0")}`;
    const key = `STANDARD-4C-Cold Room A-Rack ${Math.floor(index / 8) + 1}-${tray}`;
    const occupant = activeRecords.find((row) => storageKey(row) === key);
    return { tray, key, rack: `Rack ${Math.floor(index / 8) + 1}`, occupant, maintenance: index === 23 && !occupant };
  });

  const mohStats = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthRecords = records.filter((row) => String(row.dateOfDeath || "").slice(0, 7) === currentMonth);
    const maternal = monthRecords.filter((row) => /maternal|pregnan|postpartum|delivery/i.test(`${row.causeOfDeath} ${row.notes || ""}`)).length;
    const neonatal = monthRecords.filter((row) => numberValue(row.age, 999) === 0).length;
    const under5 = monthRecords.filter((row) => numberValue(row.age, 999) < 5).length;
    const autopsy = monthRecords.filter((row) => /autopsy|post.?mortem/i.test(`${row.causeOfDeath} ${row.notes || ""}`)).length;
    return { month: currentMonth, total: monthRecords.length, maternal, neonatal, under5, autopsy };
  }, [records]);

  const openModal = (next: Modal, row?: MortuaryRecord) => {
    setSelected(row || null);
    if (next === "allocate" && row) {
      setAllocation({
        storageUnit: row.storage?.unit || "STANDARD-4C",
        storageRoom: row.storage?.room || "Cold Room A",
        storageRack: row.storage?.rack || "Rack 1",
        storageTray: row.storage?.tray || "C-001",
        policeHold: Boolean(row.policeHold),
        holdReason: row.holdReason || "",
        notes: "",
      });
    }
    if (next === "certificate" && row) {
      setCertificate((prev) => ({ ...prev, immediateCause: row.causeOfDeath || "", certifyingDoctor: row.certifyingDoctor || "", receivedBy: row.nextOfKinName || "" }));
    }
    if (next === "police" && row) {
      setPolice((prev) => ({ ...prev, policeCaseNumber: row.police?.policeCaseNumber || row.policeCaseNumber || "" }));
    }
    if (next === "release" && row) {
      const bill = numberValue(row.billing?.totalAmount || 0);
      setRelease({
        releaseDate: nowLocal(),
        releasedToName: row.nextOfKinName || "",
        releasedToNationalId: "",
        releasedToPhone: row.nextOfKinPhone || "",
        relationship: "",
        paymentVerified: false,
        docsVerified: Boolean(row.certificate?.certificateSerial),
        deathCertificateIssued: Boolean(row.certificate?.certificateSerial),
        legalClearanceVerified: !row.policeHold || Boolean(row.police?.clearanceReceived),
        policeClearanceVerified: !row.policeHold || Boolean(row.police?.clearanceReceived),
        signatureCaptured: false,
        releaseCertificateNo: "",
        billAmount: String(bill),
        paidAmount: String(bill),
        financialWaiverApproved: false,
        waiverReason: "",
        claimantIdVerified: false,
        notes: "",
      });
    }
    if (next === "movement" && row) {
      setMovement({
        fromLocation: row.storage?.room ? `${row.storage.room} (${row.storage.tray || 'Tray'})` : "Cold Storage",
        toLocation: "Autopsy Suite",
        reason: "Post-Mortem Examination",
        movedBy: "",
        witnessedBy: "",
        notes: "",
      });
    }
    if (next === "belongings" && row) {
      setBelongings({
        itemsText: row.belongings?.items?.map((i) => i.description).join(", ") || "Watch, Wallet, Mobile phone, Clothing",
        bagTagNumber: row.belongings?.bagTagNumber || `BAG-${row.mortuaryNumber || row.id.slice(0, 6)}`,
        intakeStaffName: row.belongings?.intakeStaffName || "",
        mortuaryAttendantName: row.belongings?.mortuaryAttendantName || "",
        notes: "",
      });
    }
    if (next === "releaseBelongings" && row) {
      setReleaseBelongings({
        releasedToName: row.nextOfKinName || "",
        releasedToNationalId: row.nationalId || "",
        relationship: "Next of Kin",
        attendantName: "",
        signatureConfirmed: true,
        notes: "",
      });
    }
    setModal(next);
  };

  const openReceptionForCompartment = (slot: { tray: string; rack: string }) => {
    setReception((prev) => ({
      ...prev,
      storageUnit: "STANDARD-4C",
      storageRoom: "Cold Room A",
      storageRack: slot.rack,
      storageTray: slot.tray,
    }));
    setSelected(null);
    setModal("reception");
  };

  const submitReception = async (event: FormEvent) => {
    event.preventDefault();
    if (!reception.isUnidentified && reception.source === "INTERNAL" && !reception.identityVerified) {
      setNotice("Reception blocked: verify the patient identity before receiving an internal body.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`${MORTUARY_API}/records`, {
        ...reception,
        source: reception.isUnidentified ? "EXTERNAL" : reception.source,
        patientId: !reception.isUnidentified && reception.source === "INTERNAL" ? reception.patientId || undefined : undefined,
        deceasedName: reception.deceasedName.trim() || undefined,
        dateOfDeath: new Date(reception.dateOfDeath).toISOString(),
        age: reception.age ? Number(reception.age) : undefined,
        policeHold: Boolean(reception.policeHold),
        notes: `Received from: ${reception.bodyReceivedFrom}. Body condition: ${reception.bodyCondition}. Personal belongings: ${reception.belongingsReceived}. ${reception.notes}`.trim(),
      });
      setNotice("Body reception registered. Mortuary reference number generated and storage assigned.");
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`Reception failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const submitForRecord = async (
    event: FormEvent,
    action: "allocate" | "certificate" | "police" | "embalming" | "release" | "movement" | "belongings" | "releaseBelongings",
  ) => {
    event.preventDefault();
    if (!selected?.id) return setNotice("Select a mortuary record first.");
    setSaving(true);
    try {
      if (action === "allocate") {
        await api.post(`${MORTUARY_API}/records/${selected.id}/allocate`, allocation);
        setNotice("Cold storage compartment assigned and map updated.");
      } else if (action === "certificate") {
        await api.post(`${MORTUARY_API}/records/${selected.id}/certificate`, certificate);
        setNotice("Death certificate issued and chain of custody recorded.");
      } else if (action === "police") {
        await api.post(`${MORTUARY_API}/records/${selected.id}/police-case`, police);
        setNotice(police.clearanceReceived ? "Police case updated with clearance." : "Medico-legal case recorded and release locked.");
      } else if (action === "embalming") {
        await api.post(`${MORTUARY_API}/records/${selected.id}/embalming`, {
          ...embalming,
          fluidVolumeMl: Number(embalming.fluidVolumeMl || 0),
          durationMinutes: Number(embalming.durationMinutes || 0),
          contractorCharge: Number(embalming.contractorCharge || 0),
          feeAmount: Number(embalming.feeAmount || 0),
          embalmedAt: new Date(embalming.embalmedAt).toISOString(),
        });
        setNotice("Embalming record saved and fee posted where applicable.");
      } else if (action === "movement") {
        await api.post(`${MORTUARY_API}/records/${selected.id}/movement`, movement);
        setNotice("Chain-of-custody body movement logged.");
      } else if (action === "belongings") {
        const items = belongings.itemsText
          .split(/[\n,]+/)
          .map((item) => item.trim())
          .filter(Boolean)
          .map((item) => ({ itemType: "BELONGING", description: item, category: "PERSONAL" }));
        await api.post(`${MORTUARY_API}/records/${selected.id}/belongings`, {
          items,
          bagTagNumber: belongings.bagTagNumber || undefined,
          intakeStaffName: belongings.intakeStaffName || "Intake Staff",
          mortuaryAttendantName: belongings.mortuaryAttendantName || "Mortuary Attendant",
          notes: belongings.notes || undefined,
        });
        setNotice("Dual-control personal belongings registered.");
      } else if (action === "releaseBelongings") {
        await api.post(`${MORTUARY_API}/records/${selected.id}/belongings/release`, releaseBelongings);
        setNotice("Personal belongings released with claimant verification.");
      } else {
        await api.post(`${MORTUARY_API}/records/${selected.id}/release`, {
          ...release,
          releaseDate: new Date(release.releaseDate).toISOString(),
          billAmount: Number(release.billAmount || 0),
          paidAmount: Number(release.paidAmount || 0),
        });
        setNotice("Body released. Clearance document and billing chain recorded.");
      }
      setModal(null);
      await loadData();
    } catch (err: any) {
      setNotice(`${action} failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="patients-view mortuary-view">
      <div className="pv-header">
        <div>
          <div className="pv-title flex items-center gap-2"><ModuleIcon name="fact_check" /> Mortuary</div>
          <div className="pv-subtitle">Body reception, cold storage, certificates, medico-legal holds, release, embalming, and MOH reporting</div>
        </div>
        <div className="module-actions">
          <button type="button" onClick={() => openModal("reception")}><ModuleIcon name="add_circle" /> Body Reception</button>
          <button type="button" className="mortuary-release-header-btn" disabled={!detailRecord || Boolean(detailRecord.bodyReleased)} onClick={() => { if (!detailRecord) return; setDetailRecord(null); openModal("release", detailRecord); }}><ModuleIcon name="verified" /> Release Body</button>
          <button type="button" onClick={loadData}><ModuleIcon name="sync_alt" /> Refresh</button>
        </div>
      </div>

      <div className="pv-stats">
        <div className="pv-stat-card" style={{ borderLeftColor: "#0f766e" }}><p className="pv-stat-label">Capacity</p><p className="pv-stat-value">{liveStats.capacity}</p></div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#dc2626" }}><p className="pv-stat-label">Bodies In Care</p><p className="pv-stat-value">{liveStats.activeBodies}</p></div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#16a34a" }}><p className="pv-stat-label">Available</p><p className="pv-stat-value">{liveStats.availableSpaces}</p></div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#d97706" }}><p className="pv-stat-label">Police Holds</p><p className="pv-stat-value">{liveStats.policeHolds}</p></div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#2563eb" }}><p className="pv-stat-label">Releases Today</p><p className="pv-stat-value">{liveStats.releasesToday}</p></div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#7c3aed" }}><p className="pv-stat-label">Overstay</p><p className="pv-stat-value">{liveStats.overstayCount}</p></div>
      </div>

      {mohStats.maternal > 0 ? (
        <div className="mortuary-alert"><ModuleIcon name="notifications_active" /> Maternal death alert: notify Medical Director, Nursing Director, and county health office within 24 hours.</div>
      ) : null}

      <div className="pv-search-bar">
        <div className="pv-search-wrap"><ModuleIcon name="search" /><input className="pv-search" placeholder="Search mortuary number, deceased, MRN, storage, police case" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <select className="module-form-input mortuary-status-filter" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="ALL">All statuses</option>
          <option value="REGISTERED">Registered</option>
          <option value="STORED">Stored</option>
          <option value="POLICE_HOLD">Police hold</option>
          <option value="READY_FOR_RELEASE">Ready for release</option>
          <option value="RELEASED">Released</option>
        </select>
      </div>

      <section className="mortuary-storage-board">
        <div className="bed-map-toolbar">
          <div>
            <div className="bed-table-title mortuary-storage-title"><ModuleIcon name="hotel" /> Cold Storage Map</div>
            <div className="bed-map-legend">
              <span><i className="bed-dot occupied" /> Occupied</span>
              <span><i className="bed-dot empty" /> Empty</span>
              <span><i className="bed-dot maintenance" /> Maintenance</span>
            </div>
          </div>
          <div className="mortuary-storage-actions">
            <div className="bed-map-live"><ModuleIcon name="my_location" /> Updates every 30 seconds</div>
            <button type="button" className="mortuary-collapse-btn" onClick={() => setStorageCollapsed((prev) => !prev)} aria-expanded={!storageCollapsed}>
              <ModuleIcon name="sync_alt" /> {storageCollapsed ? "Show Map" : "Hide Map"}
            </button>
          </div>
        </div>
        {!storageCollapsed ? <div className="mortuary-compartment-grid">
          {compartments.map((slot) => (
            <button
              key={slot.key}
              type="button"
              className={`mortuary-compartment ${slot.occupant ? "is-occupied" : slot.maintenance ? "is-maintenance" : "is-empty"}`}
              onClick={() => slot.occupant ? openModal("allocate", slot.occupant) : openReceptionForCompartment(slot)}
            >
              <strong>{slot.tray}</strong>
              <span>{slot.occupant ? slot.occupant.deceasedName : slot.maintenance ? "Maintenance" : "Empty"}</span>
              <small>{slot.occupant ? `${slot.occupant.daysInMortuary || 0} days held` : slot.rack}</small>
            </button>
          ))}
        </div> : null}
      </section>

      <div className="mortuary-panels">
        <div className="pv-table-wrap">
          <div className="bed-table-title"><ModuleIcon name="description" /> Mortuary Register</div>
          <table className="pv-table mortuary-register-table">
            <thead><tr><th>Mortuary Ref</th><th>Deceased</th><th>Storage</th><th>Clearance</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="pv-empty">Loading mortuary records...</td></tr> : null}
              {!loading && filteredRecords.length === 0 ? <tr><td colSpan={6} className="pv-empty">No mortuary records found.</td></tr> : null}
              {filteredRecords.map((row) => (
                <tr key={row.id} className="mortuary-click-row" onClick={() => setDetailRecord(row)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") setDetailRecord(row); }}>
                  <td>
                    <strong className="mortuary-ref">{row.mortuaryNumber || row.id.slice(0, 8)}</strong>
                    <small>{row.source || "EXTERNAL"}</small>
                  </td>
                  <td className="pv-name">
                    {row.deceasedName || "Unnamed body"}
                    <small>{row.patientCode || row.nationalId || "No MRN / ID"}</small>
                  </td>
                  <td>
                    <span>{storageKey(row) || "Unassigned"}</span>
                    <small>{row.daysInMortuary || 0} day{Number(row.daysInMortuary || 0) === 1 ? "" : "s"} held</small>
                  </td>
                  <td>
                    <div className="mortuary-clearance-stack">
                      <span className={`mortuary-pill ${row.certificate?.certificateSerial ? "is-ok" : "is-warn"}`}>Cert: {row.certificate?.certificateSerial || "Pending"}</span>
                      <span className={`mortuary-pill ${row.policeHold ? row.police?.clearanceReceived ? "is-ok" : "is-hold" : "is-ok"}`}>Police: {row.policeHold ? row.police?.clearanceReceived ? "Cleared" : "Hold" : "N/A"}</span>
                      <span className={`mortuary-pill ${numberValue(row.billing?.outstandingAmount, 0) > 0 ? "is-warn" : "is-ok"}`}>Bill: {numberValue(row.billing?.outstandingAmount, 0) > 0 ? "Outstanding" : "Clear"}</span>
                    </div>
                  </td>
                  <td><span className={`mortuary-pill ${row.bodyReleased ? "is-ok" : row.policeHold ? "is-hold" : "is-info"}`}>{row.status || "REGISTERED"}</span></td>
                  <td>
                    <div className="mortuary-row-actions" onClick={(event) => event.stopPropagation()}>
                      <button type="button" onClick={() => setDetailRecord(row)}><ModuleIcon name="description" /> View</button>
                      <button type="button" onClick={() => openModal("allocate", row)} disabled={Boolean(row.bodyReleased)}><ModuleIcon name="hotel" /> Store</button>
                      <button type="button" onClick={() => openModal("release", row)} disabled={Boolean(row.bodyReleased)}><ModuleIcon name="verified" /> Release</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pv-table-wrap">
          <div className="bed-table-title"><ModuleIcon name="analytics" /> MOH Statistics</div>
          <table className="pv-table">
            <tbody>
              <tr><td>Reporting month</td><td>{mohStats.month}</td></tr>
              <tr><td>Total deaths</td><td>{mohStats.total}</td></tr>
              <tr><td>Maternal deaths</td><td>{mohStats.maternal}</td></tr>
              <tr><td>Neonatal deaths</td><td>{mohStats.neonatal}</td></tr>
              <tr><td>Under-5 deaths</td><td>{mohStats.under5}</td></tr>
              <tr><td>Autopsy indicators</td><td>{mohStats.autopsy}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      {modal === "reception" ? (
        <MortuaryFormShell title="Body Reception" icon="add_circle" saving={saving} submitLabel="Register Body" onClose={() => setModal(null)} onSubmit={submitReception} activeStage="reception" onStageChange={(stage) => openModal(stage as Modal, selected || records[0])} hasRecord={Boolean(selected || records[0])}>
            {checkedInPatient?.patientId || checkedInPatient?.id ? <div className="mortuary-alert is-info"><ModuleIcon name="verified" /> Checked-in patient details were pre-filled for reception.</div> : null}
            <div className="module-form-grid">
              <MortuaryCheckbox label="Unidentified / Unknown deceased (generates TEMP-DECEASED ID)" checked={reception.isUnidentified} onChange={(v) => setReception({ ...reception, isUnidentified: v, source: v ? "EXTERNAL" : reception.source, deceasedName: v ? "" : reception.deceasedName })} />
              {reception.isUnidentified ? (
                <>
                  <MortuaryInput label="Estimated age" type="number" value={reception.age} onChange={(v) => setReception({ ...reception, age: v })} />
                  <MortuarySelect label="Estimated gender" value={reception.gender} onChange={(v) => setReception({ ...reception, gender: v })} options={["UNKNOWN", "MALE", "FEMALE"]} />
                  <MortuaryInput label="Location body found" value={reception.foundLocation} onChange={(v) => setReception({ ...reception, foundLocation: v })} placeholder="e.g. Highway bypass, River bank" />
                  <MortuaryInput label="Clothing description" value={reception.clothingDescription} onChange={(v) => setReception({ ...reception, clothingDescription: v })} placeholder="Colour, fabric, shoes, accessories" />
                  <MortuaryInput label="Physical marks / scars / tattoos" value={reception.physicalMarks} onChange={(v) => setReception({ ...reception, physicalMarks: v })} placeholder="Identifying marks or features" />
                </>
              ) : null}
              <MortuarySelect label="Source" value={reception.source} onChange={(v) => setReception({ ...reception, source: v })} options={["INTERNAL", "EXTERNAL"]} disabled={reception.isUnidentified} />
              <MortuaryInput label="Patient ID" value={reception.patientId} onChange={(v) => setReception({ ...reception, patientId: v })} disabled={reception.source === "EXTERNAL" || reception.isUnidentified} />
              <MortuaryInput label="Deceased name" value={reception.deceasedName} onChange={(v) => setReception({ ...reception, deceasedName: v })} required={!reception.isUnidentified} placeholder={reception.isUnidentified ? "Auto-generated TEMP-DECEASED ID" : "Full name"} />
              <MortuaryInput label="Date/time of death" type="datetime-local" value={reception.dateOfDeath} onChange={(v) => setReception({ ...reception, dateOfDeath: v })} required />
              <MortuaryInput label="Cause/admitting diagnosis" value={reception.causeOfDeath} onChange={(v) => setReception({ ...reception, causeOfDeath: v })} />
              <MortuarySelect label="Death classification" value={reception.deathClassification} onChange={(v) => setReception({ ...reception, deathClassification: v })} options={["NATURAL", "EXPECTED", "UNEXPECTED", "SUDDEN", "TRAUMA", "SUSPECTED_POISONING", "SUSPECTED_SUICIDE", "SUSPECTED_HOMICIDE", "MATERNAL", "NEONATAL", "STILLBIRTH", "PAEDIATRIC", "UNKNOWN_CAUSE", "MEDICO_LEGAL", "OTHER"]} />
              <MortuaryInput label="Place of death" value={reception.placeOfDeath} onChange={(v) => setReception({ ...reception, placeOfDeath: v })} />
              <MortuaryInput label="Certifying doctor" value={reception.certifyingDoctor} onChange={(v) => setReception({ ...reception, certifyingDoctor: v })} />
              <MortuaryInput label="Attending department" value={reception.attendingDepartment} onChange={(v) => setReception({ ...reception, attendingDepartment: v })} />
              <MortuaryInput label="Ward" value={reception.ward} onChange={(v) => setReception({ ...reception, ward: v })} />
              <MortuaryInput label="Room" value={reception.room} onChange={(v) => setReception({ ...reception, room: v })} />
              <MortuaryInput label="Bed" value={reception.bed} onChange={(v) => setReception({ ...reception, bed: v })} />
              <MortuarySelect label="Received from" value={reception.bodyReceivedFrom} onChange={(v) => setReception({ ...reception, bodyReceivedFrom: v })} options={["Ward", "ICU", "Theatre", "Emergency", "Police", "Home", "Scene"]} />
              <MortuarySelect label="Body condition" value={reception.bodyCondition} onChange={(v) => setReception({ ...reception, bodyCondition: v })} options={["Fresh", "Early decomposition", "Advanced decomposition", "Embalmed", "Trauma"]} />
              <MortuaryInput label="Storage tray" value={reception.storageTray} onChange={(v) => setReception({ ...reception, storageTray: v })} required />
              <MortuaryInput label="Storage room" value={reception.storageRoom} onChange={(v) => setReception({ ...reception, storageRoom: v })} />
              <MortuaryInput label="Storage rack" value={reception.storageRack} onChange={(v) => setReception({ ...reception, storageRack: v })} />
              <MortuaryInput label="Personal belongings" value={reception.belongingsReceived} onChange={(v) => setReception({ ...reception, belongingsReceived: v })} />
              <MortuaryInput label="Body tag / barcode" value={reception.bodyTag} onChange={(v) => setReception({ ...reception, bodyTag: v })} placeholder="Optional tag or QR reference" />
              <MortuaryCheckbox label="Clinical identity verified against death documentation" checked={reception.identityVerified} onChange={(v) => setReception({ ...reception, identityVerified: v })} />
              <MortuaryCheckbox label="Medico-legal / police hold" checked={reception.policeHold} onChange={(v) => setReception({ ...reception, policeHold: v })} />
              <MortuaryInput label="Police case number" value={reception.policeCaseNumber} onChange={(v) => setReception({ ...reception, policeCaseNumber: v })} />
              <MortuaryTextarea label="Notes" value={reception.notes} onChange={(v) => setReception({ ...reception, notes: v })} />
            </div>
        </MortuaryFormShell>
      ) : null}

      {modal && modal !== "reception" && !selected ? (
        <MortuaryFormShell
          title="Select Mortuary Record"
          icon="badge"
          saving={false}
          submitLabel="Open Body Reception"
          onClose={() => setModal(null)}
          onSubmit={(e) => {
            e.preventDefault();
            openModal("reception");
          }}
        >
          <div className="module-form-grid">
            <label className="module-form-field is-wide">
              <span className="form-label">Select an existing deceased record to continue</span>
              <select
                className="module-form-input"
                defaultValue=""
                onChange={(event) => {
                  const found = records.find((row) => row.id === event.target.value);
                  if (found) openModal(modal, found);
                }}
              >
                <option value="">Choose a mortuary record...</option>
                {records.map((row) => (
                  <option key={row.id} value={row.id}>
                    {(row.mortuaryNumber || row.id.slice(0, 8))} — {row.deceasedName || "Unnamed body"} {row.bodyReleased ? "(Released)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <p className="module-form-field is-wide" style={{ fontSize: 13, color: "var(--muted, #64748b)", margin: 0 }}>
              {records.length === 0
                ? "No mortuary records are available yet. Register a body first using Body Reception."
                : "Choose a record above to open the requested form, or click Open Body Reception to register a new body."}
            </p>
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "allocate" && selected ? (
        <MortuaryFormShell title="Cold Storage Assignment" icon="hotel" saving={saving} submitLabel="Assign Compartment" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "allocate")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="module-form-grid">
            <MortuaryInput label="Storage unit" value={allocation.storageUnit} onChange={(v) => setAllocation({ ...allocation, storageUnit: v })} required />
            <MortuaryInput label="Room" value={allocation.storageRoom} onChange={(v) => setAllocation({ ...allocation, storageRoom: v })} />
            <MortuaryInput label="Rack" value={allocation.storageRack} onChange={(v) => setAllocation({ ...allocation, storageRack: v })} />
            <MortuaryInput label="Tray / compartment" value={allocation.storageTray} onChange={(v) => setAllocation({ ...allocation, storageTray: v })} required />
            <MortuaryCheckbox label="Police hold" checked={allocation.policeHold} onChange={(v) => setAllocation({ ...allocation, policeHold: v })} />
            <MortuaryTextarea label="Hold reason / notes" value={allocation.holdReason || allocation.notes} onChange={(v) => setAllocation({ ...allocation, holdReason: v, notes: v })} />
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "certificate" && selected ? (
        <MortuaryFormShell title="Death Certificate" icon="badge" saving={saving} submitLabel="Issue Certificate" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "certificate")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="module-form-grid">
            <MortuaryInput label="Certificate serial" value={certificate.certificateSerial} onChange={(v) => setCertificate({ ...certificate, certificateSerial: v })} required />
            <MortuaryInput label="Issued date" type="date" value={certificate.issuedAt} onChange={(v) => setCertificate({ ...certificate, issuedAt: v })} />
            <MortuaryInput label="Received by" value={certificate.receivedBy} onChange={(v) => setCertificate({ ...certificate, receivedBy: v })} required />
            <MortuaryInput label="Place of death" value={certificate.placeOfDeath} onChange={(v) => setCertificate({ ...certificate, placeOfDeath: v })} />
            <MortuaryInput label="Immediate cause" value={certificate.immediateCause} onChange={(v) => setCertificate({ ...certificate, immediateCause: v })} />
            <MortuaryInput label="Certifying doctor" value={certificate.certifyingDoctor} onChange={(v) => setCertificate({ ...certificate, certifyingDoctor: v })} />
            <MortuaryInput label="Doctor signature reference" value={certificate.doctorSignature} onChange={(v) => setCertificate({ ...certificate, doctorSignature: v })} />
            <MortuaryCheckbox label="Hospital stamp applied" checked={certificate.hospitalStamp} onChange={(v) => setCertificate({ ...certificate, hospitalStamp: v })} />
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "police" && selected ? (
        <MortuaryFormShell title="Police / Coroner Case" icon="shield" saving={saving} submitLabel="Save Police Case" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "police")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="module-form-grid">
            <MortuaryInput label="Police case / OB number" value={police.policeCaseNumber} onChange={(v) => setPolice({ ...police, policeCaseNumber: v })} required />
            <MortuaryInput label="Investigating officer" value={police.investigatingOfficer} onChange={(v) => setPolice({ ...police, investigatingOfficer: v })} />
            <MortuaryInput label="Police station" value={police.policeStation} onChange={(v) => setPolice({ ...police, policeStation: v })} />
            <MortuaryInput label="Police surgeon exam date" type="date" value={police.policeSurgeonExamDate} onChange={(v) => setPolice({ ...police, policeSurgeonExamDate: v })} />
            <MortuaryInput label="P3 / coroner reference" value={police.p3Reference} onChange={(v) => setPolice({ ...police, p3Reference: v })} />
            <MortuaryCheckbox label="Police clearance received" checked={police.clearanceReceived} onChange={(v) => setPolice({ ...police, clearanceReceived: v })} />
            <MortuaryInput label="Clearance document ref" value={police.clearanceDocument} onChange={(v) => setPolice({ ...police, clearanceDocument: v })} />
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "embalming" && selected ? (
        <MortuaryFormShell title="Embalming Record" icon="clinical_clipboard" saving={saving} submitLabel="Save Embalming" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "embalming")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="module-form-grid">
            <MortuaryInput label="Date/time" type="datetime-local" value={embalming.embalmedAt} onChange={(v) => setEmbalming({ ...embalming, embalmedAt: v })} />
            <MortuaryInput label="Fluid type" value={embalming.fluidType} onChange={(v) => setEmbalming({ ...embalming, fluidType: v })} required />
            <MortuaryInput label="Fluid volume ml" type="number" value={embalming.fluidVolumeMl} onChange={(v) => setEmbalming({ ...embalming, fluidVolumeMl: v })} />
            <MortuaryInput label="Technique" value={embalming.techniqueUsed} onChange={(v) => setEmbalming({ ...embalming, techniqueUsed: v })} />
            <MortuaryInput label="Duration minutes" type="number" value={embalming.durationMinutes} onChange={(v) => setEmbalming({ ...embalming, durationMinutes: v })} />
            <MortuaryInput label="External contractor" value={embalming.contractorName} onChange={(v) => setEmbalming({ ...embalming, contractorName: v })} />
            <MortuaryInput label="Embalming fee" type="number" value={embalming.feeAmount} onChange={(v) => setEmbalming({ ...embalming, feeAmount: v })} />
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "movement" && selected ? (
        <MortuaryFormShell title="Continuous Chain-of-Custody Movement" icon="sync" saving={saving} submitLabel="Log Movement" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "movement")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="module-form-grid">
            <MortuaryInput label="From location" value={movement.fromLocation} onChange={(v) => setMovement({ ...movement, fromLocation: v })} required />
            <MortuarySelect label="To location" value={movement.toLocation} onChange={(v) => setMovement({ ...movement, toLocation: v })} options={["Cold Room A", "Cold Room B", "Autopsy Suite", "Embalming Bay", "Viewing Room", "Forensic Lab", "Hearse Bay"]} />
            <MortuarySelect label="Movement reason" value={movement.reason} onChange={(v) => setMovement({ ...movement, reason: v })} options={["Cold Storage Transfer", "Post-Mortem Examination", "Embalming Procedure", "Family Viewing", "Body Preparation", "Coroner Inspection", "Dispatch for Burial"]} />
            <MortuaryInput label="Moved by (Staff Name)" value={movement.movedBy} onChange={(v) => setMovement({ ...movement, movedBy: v })} placeholder="Attendant / Porter name" required />
            <MortuaryInput label="Witnessed by (Staff Name)" value={movement.witnessedBy} onChange={(v) => setMovement({ ...movement, witnessedBy: v })} placeholder="Nurse / Supervisor witness" />
            <MortuaryTextarea label="Movement notes" value={movement.notes} onChange={(v) => setMovement({ ...movement, notes: v })} />
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "belongings" && selected ? (
        <MortuaryFormShell title="Dual-Control Belongings & Valuables Register" icon="inventory" saving={saving} submitLabel="Save Belongings" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "belongings")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="module-form-grid">
            <MortuaryInput label="Sealed bag tag number" value={belongings.bagTagNumber} onChange={(v) => setBelongings({ ...belongings, bagTagNumber: v })} placeholder="e.g. BAG-00918" required />
            <MortuaryInput label="Intake nurse / staff name" value={belongings.intakeStaffName} onChange={(v) => setBelongings({ ...belongings, intakeStaffName: v })} placeholder="Ward Nurse / Transferring Staff" required />
            <MortuaryInput label="Mortuary attendant name" value={belongings.mortuaryAttendantName} onChange={(v) => setBelongings({ ...belongings, mortuaryAttendantName: v })} placeholder="Receiving Mortuary Attendant" required />
            <MortuaryTextarea label="Itemized inventory (items, jewellery, cash)" value={belongings.itemsText} onChange={(v) => setBelongings({ ...belongings, itemsText: v })} required />
            <MortuaryTextarea label="Valuables safe / locker notes" value={belongings.notes} onChange={(v) => setBelongings({ ...belongings, notes: v })} />
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "releaseBelongings" && selected ? (
        <MortuaryFormShell title="Release Personal Belongings" icon="check_circle" saving={saving} submitLabel="Handover Belongings" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "releaseBelongings")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="module-form-grid">
            <MortuaryInput label="Released to (Claimant Name)" value={releaseBelongings.releasedToName} onChange={(v) => setReleaseBelongings({ ...releaseBelongings, releasedToName: v })} required />
            <MortuaryInput label="Claimant national ID" value={releaseBelongings.releasedToNationalId} onChange={(v) => setReleaseBelongings({ ...releaseBelongings, releasedToNationalId: v })} required />
            <MortuaryInput label="Relationship to deceased" value={releaseBelongings.relationship} onChange={(v) => setReleaseBelongings({ ...releaseBelongings, relationship: v })} required />
            <MortuaryInput label="Handover attendant name" value={releaseBelongings.attendantName} onChange={(v) => setReleaseBelongings({ ...releaseBelongings, attendantName: v })} required />
            <MortuaryCheckbox label="Dual identity check verified & claimant physical signature confirmed" checked={releaseBelongings.signatureConfirmed} onChange={(v) => setReleaseBelongings({ ...releaseBelongings, signatureConfirmed: v })} />
            <MortuaryTextarea label="Handover notes" value={releaseBelongings.notes} onChange={(v) => setReleaseBelongings({ ...releaseBelongings, notes: v })} />
          </div>
        </MortuaryFormShell>
      ) : null}

      {modal === "release" && selected ? (
        <MortuaryFormShell title="Body Release 4-Gate Clearance" icon="verified" saving={saving} submitLabel="Release Body" onClose={() => setModal(null)} onSubmit={(e) => submitForRecord(e, "release")} onStageChange={(stage) => openModal(stage as Modal, selected)}>
          <div className="mortuary-clearance-grid">
            <MortuaryCheckbox label="Gate 1: Death certificate issued & doctor signed" checked={release.deathCertificateIssued} onChange={(v) => setRelease({ ...release, deathCertificateIssued: v, docsVerified: v })} />
            <MortuaryCheckbox label="Gate 2: Medico-legal / Police clearance cleared" checked={release.legalClearanceVerified} onChange={(v) => setRelease({ ...release, legalClearanceVerified: v, policeClearanceVerified: v })} />
            <MortuaryCheckbox label="Gate 3: Financial settlement verified" checked={release.paymentVerified} onChange={(v) => setRelease({ ...release, paymentVerified: v })} />
            <MortuaryCheckbox label="Gate 3 Alt: Hospital fee waiver approved" checked={release.financialWaiverApproved} onChange={(v) => setRelease({ ...release, financialWaiverApproved: v })} />
            <MortuaryCheckbox label="Gate 4: Claimant National ID verified & dual sign-off" checked={release.claimantIdVerified} onChange={(v) => setRelease({ ...release, claimantIdVerified: v, signatureCaptured: v })} />
          </div>
          <div className="module-form-grid">
            <MortuaryInput label="Released to (Claimant)" value={release.releasedToName} onChange={(v) => setRelease({ ...release, releasedToName: v })} required />
            <MortuaryInput label="Claimant national ID" value={release.releasedToNationalId} onChange={(v) => setRelease({ ...release, releasedToNationalId: v })} required />
            <MortuaryInput label="Phone" value={release.releasedToPhone} onChange={(v) => setRelease({ ...release, releasedToPhone: v })} />
            <MortuaryInput label="Relationship" value={release.relationship} onChange={(v) => setRelease({ ...release, relationship: v })} />
            <MortuaryInput label="Release permit / doc no." value={release.releaseCertificateNo} onChange={(v) => setRelease({ ...release, releaseCertificateNo: v })} />
            <MortuaryInput label="Bill amount" type="number" value={release.billAmount} onChange={(v) => setRelease({ ...release, billAmount: v })} />
            <MortuaryInput label="Paid amount" type="number" value={release.paidAmount} onChange={(v) => setRelease({ ...release, paidAmount: v })} />
            {release.financialWaiverApproved ? <MortuaryInput label="Waiver justification" value={release.waiverReason} onChange={(v) => setRelease({ ...release, waiverReason: v })} placeholder="Admin approval reference" /> : null}
          </div>
        </MortuaryFormShell>
      ) : null}

      <StagedFormModal
        open={Boolean(detailRecord)}
        onClose={() => setDetailRecord(null)}
        moduleTitle="Mortuary Record"
        moduleSubtitle="Custody, clearance & 4-gate verification"
        stages={[{ key: "dossier", title: "Case Dossier", subtitle: "Identity & clearance" }]}
        activeStage="dossier"
        heading={detailRecord ? `${detailRecord.deceasedName || "Unnamed body"}${detailRecord.isUnidentified ? " (Unidentified)" : ""}` : "Mortuary Record"}
        description={detailRecord ? `Ref: ${detailRecord.mortuaryNumber || detailRecord.id.slice(0, 8)} · ${detailRecord.bodyReleased ? "RELEASED" : "IN CUSTODY"}` : ""}
        banner={{
          label: "MORTUARY RECORD",
          title: detailRecord?.mortuaryNumber || detailRecord?.id?.slice(0, 8) || "Record",
          line: detailRecord?.bodyReleased ? "Released to claimant" : "Active custody",
          chip: detailRecord?.policeHold ? "POLICE HOLD" : detailRecord?.bodyReleased ? "RELEASED" : "ACTIVE",
          chipTone: detailRecord?.policeHold ? "bad" : detailRecord?.bodyReleased ? "mid" : "ok",
        }}
        cancelLabel="Close"
        hidePrevNext
      >
        {detailRecord ? (
          <div style={{ display: "grid", gap: "16px" }}>
            <div className="mortuary-detail-actions" style={{ display: "flex", flexWrap: "wrap", gap: "8px", padding: 0 }}>
              <button type="button" onClick={() => { setDetailRecord(null); openModal("allocate", detailRecord); }} disabled={Boolean(detailRecord.bodyReleased)}><ModuleIcon name="hotel" /> Storage</button>
              <button type="button" onClick={() => { setDetailRecord(null); openModal("movement", detailRecord); }} disabled={Boolean(detailRecord.bodyReleased)}><ModuleIcon name="sync" /> Move</button>
              <button type="button" onClick={() => { setDetailRecord(null); openModal("belongings", detailRecord); }}><ModuleIcon name="inventory" /> Belongings</button>
              {detailRecord.belongings && !detailRecord.belongings.released ? (
                <button type="button" onClick={() => { setDetailRecord(null); openModal("releaseBelongings", detailRecord); }}><ModuleIcon name="check_circle" /> Handover Belongings</button>
              ) : null}
              <button type="button" onClick={() => { setDetailRecord(null); openModal("certificate", detailRecord); }} disabled={Boolean(detailRecord.bodyReleased)}><ModuleIcon name="badge" /> Certificate</button>
              <button type="button" onClick={() => { setDetailRecord(null); openModal("police", detailRecord); }} disabled={Boolean(detailRecord.bodyReleased)}><ModuleIcon name="shield" /> Police</button>
              <button type="button" onClick={() => { setDetailRecord(null); openModal("embalming", detailRecord); }} disabled={Boolean(detailRecord.bodyReleased)}><ModuleIcon name="clinical_clipboard" /> Embalming</button>
              <button type="button" onClick={() => { setDetailRecord(null); openModal("release", detailRecord); }} disabled={Boolean(detailRecord.bodyReleased)}><ModuleIcon name="verified" /> Release</button>
            </div>
            <div className="mortuary-detail-body" style={{ padding: 0 }}>
              <MortuaryDetailSection title="4-Gate Release Verification Matrix" rows={[
                ["Gate 1: Death Certificate", detailRecord.verificationMatrix?.gate1Certificate || detailRecord.certificate?.certificateSerial ? "CLEARED" : "PENDING CERTIFICATE"],
                ["Gate 2: Medico-legal Clearance", detailRecord.verificationMatrix?.gate2LegalPolice || !detailRecord.policeHold ? "CLEARED" : "POLICE HOLD ACTIVE"],
                ["Gate 3: Financial Settlement", detailRecord.verificationMatrix?.gate3Financial || numberValue(detailRecord.billing?.outstandingAmount, 0) <= 0 ? "CLEARED" : `OUTSTANDING KES ${detailRecord.billing?.outstandingAmount}`],
                ["Gate 4: Identity & Dual Sign-off", detailRecord.verificationMatrix?.gate4Identity || detailRecord.release?.docsVerified ? "CLEARED" : "PENDING CLAIMANT CHECK"],
              ]} />
              <MortuaryDetailSection title="Identity" rows={[
                ["Mortuary ref", detailRecord.mortuaryNumber || detailRecord.id],
                ["Source", detailRecord.source || "EXTERNAL"],
                ["Unidentified body", detailRecord.isUnidentified ? "Yes (Temporary Record)" : "No"],
                ["MRN / Patient code", detailRecord.patientCode || "Not recorded"],
                ["Patient ID", detailRecord.patientId || "Not linked"],
                ["National ID", detailRecord.nationalId || "Not recorded"],
                ["Gender / age", `${detailRecord.gender || "Unknown"} / ${detailRecord.age ?? "Unknown"}`],
                ["Location found", detailRecord.foundLocation || "Not recorded"],
                ["Clothing / description", detailRecord.clothingDescription || "Not recorded"],
                ["Physical marks / scars", detailRecord.physicalMarks || "Not recorded"],
              ]} />
              <MortuaryDetailSection title="Reception & Certification" rows={[
                ["Date of death", formatDate(detailRecord.dateOfDeath)],
                ["Place of death", detailRecord.placeOfDeath || "Not recorded"],
                ["Death classification", detailRecord.deathClassification || "Unknown"],
                ["Cause of death", detailRecord.causeOfDeath || "Not recorded"],
                ["Certifying doctor", detailRecord.certifyingDoctor || "Not recorded"],
                ["Identity verified", detailRecord.identityVerified ? "Yes" : "Not recorded"],
                ["Body tag", detailRecord.bodyTag || "Not recorded"],
                ["Days in mortuary", `${detailRecord.daysInMortuary || 0}`],
                ["Notes", detailRecord.notes || "None"],
              ]} />
              <MortuaryDetailSection title="Next of Kin" rows={[
                ["Name", detailRecord.nextOfKinName || "Not recorded"],
                ["Phone", detailRecord.nextOfKinPhone || "Not recorded"],
              ]} />
              <MortuaryDetailSection title="Storage & Custody Movements" rows={[
                ["Unit", detailRecord.storage?.unit || "Unassigned"],
                ["Room", detailRecord.storage?.room || "Unassigned"],
                ["Rack", detailRecord.storage?.rack || "Unassigned"],
                ["Tray", detailRecord.storage?.tray || "Unassigned"],
                ["Recorded Movements", String(detailRecord.movements?.length || 0)],
                ...(detailRecord.movements || []).slice(0, 3).map((m, idx): [string, string] => [
                  `Movement #${idx + 1}`,
                  `${m.fromLocation || "Origin"} -> ${m.toLocation || "Dest"} (${m.reason || "Moved"}) by ${m.movedBy || "Staff"} at ${formatDate(m.movedAt)}`,
                ]),
              ]} />
              <MortuaryDetailSection title="Personal Belongings Register" rows={[
                ["Sealed Bag Tag", detailRecord.belongings?.bagTagNumber || "No bag registered"],
                ["Intake Staff Sign-off", detailRecord.belongings?.intakeStaffName || "Not recorded"],
                ["Attendant Sign-off", detailRecord.belongings?.mortuaryAttendantName || "Not recorded"],
                ["Belongings Status", detailRecord.belongings?.released ? "HANDED OVER" : detailRecord.belongings ? "IN SAFE CUSTODY" : "NONE LOGGED"],
                ["Items", (detailRecord.belongings?.items || []).map((i) => i.description).join(", ") || "None"],
              ]} />
              <MortuaryDetailSection title="Clearance" rows={[
                ["Death certificate", detailRecord.certificate?.certificateSerial || "Pending"],
                ["Certificate receiver", detailRecord.certificate?.receivedBy || "Not recorded"],
                ["Police status", detailRecord.policeHold ? detailRecord.police?.clearanceReceived ? "Cleared" : "On hold" : "Not applicable"],
                ["Police case", detailRecord.police?.policeCaseNumber || detailRecord.policeCaseNumber || "Not recorded"],
                ["Investigating officer", detailRecord.police?.investigatingOfficer || "Not recorded"],
                ["Police station", detailRecord.police?.policeStation || "Not recorded"],
                ["Billing", numberValue(detailRecord.billing?.outstandingAmount, 0) > 0 ? `Outstanding ${detailRecord.billing?.outstandingAmount}` : "Clear"],
              ]} />
              <MortuaryDetailSection title="Embalming & Release" rows={[
                ["Embalming", detailRecord.embalming?.embalmedAt ? `${formatDate(detailRecord.embalming.embalmedAt)} - ${detailRecord.embalming.fluidType || "Fluid not recorded"}` : "Not recorded"],
                ["Embalming fee", String(detailRecord.embalming?.feeAmount || 0)],
                ["Released", detailRecord.bodyReleased ? "Yes" : "No"],
                ["Released to", detailRecord.release?.releasedToName || "Not released"],
                ["Release date", detailRecord.release?.releaseDate ? formatDate(detailRecord.release.releaseDate) : "Not released"],
              ]} />
            </div>
          </div>
        ) : null}
      </StagedFormModal>

      <StagedFormModal
        open={waitingListOpen}
        onClose={() => setWaitingListOpen(false)}
        moduleTitle="Mortuary Queue"
        moduleSubtitle="Reception & clearance waiting list"
        stages={[{ key: "waiting", title: "Waiting List", subtitle: `${waitingListRows.length} queued` }]}
        activeStage="waiting"
        heading="Mortuary Waiting List"
        description="Cases currently queued for mortuary reception or clearance."
        banner={{
          label: "MORTUARY QUEUE",
          title: `${waitingListRows.length} Waiting`,
          line: "Reception & clearance desk",
          chip: waitingListLoading ? "SYNCING" : waitingListRows.length > 0 ? "ACTIVE" : "EMPTY",
          chipTone: waitingListRows.length > 0 ? "ok" : "mid",
        }}
        cancelLabel="Close"
        hidePrevNext
        footerExtra={
          <button type="button" className="prf-btn" onClick={() => void loadWaitingList()} disabled={waitingListLoading}>
            {waitingListLoading ? "Refreshing..." : "Refresh"}
          </button>
        }
      >
        <div className="pv-table-wrap">
          <table className="pv-table">
            <thead><tr><th>Token</th><th>Patient / Deceased</th><th>Priority</th><th>Queued</th><th>Status</th></tr></thead>
            <tbody>
              {waitingListLoading ? (
                <tr><td colSpan={5} className="pv-empty">Loading mortuary waiting list...</td></tr>
              ) : waitingListRows.length === 0 ? (
                <tr><td colSpan={5} className="pv-empty">No cases are waiting in the mortuary queue.</td></tr>
              ) : (
                waitingListRows.map((row, index) => (
                  <tr key={row.tokenId || row.id || `${row.patientId}-${index}`}>
                    <td>{row.tokenNumber || "-"}</td>
                    <td>{row.patientName || row.name || row.patientCode || row.patientId || "Unnamed case"}</td>
                    <td>{row.priority || "ROUTINE"}</td>
                    <td>{row.issuedAt ? formatDate(row.issuedAt) : "-"}</td>
                    <td>{row.status || "WAITING"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </StagedFormModal>

      {notice ? <div className={`module-notice-toast is-${noticeTone(notice)}`}><div><strong>Mortuary</strong><span>{notice}</span></div><button type="button" className="module-notice-close" onClick={() => setNotice("")}>x</button></div> : null}
    </div>
  );
}

function MortuaryFormShell({
  title,
  icon,
  saving,
  submitLabel,
  onClose,
  onSubmit,
  activeStage,
  onStageChange,
  hasRecord = true,
  children,
}: {
  title: string;
  icon: string;
  saving: boolean;
  submitLabel: string;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
  activeStage?: string;
  onStageChange?: (stage: string) => void;
  hasRecord?: boolean;
  children: ReactNode;
}) {
  const resolvedStage =
    activeStage ||
    (title.includes("Reception") ? "reception"
      : title.includes("Cold Storage") ? "allocate"
      : title.includes("Movement") ? "movement"
      : title.includes("Release Personal") ? "releaseBelongings"
      : title.includes("Belongings") ? "belongings"
      : title.includes("Certificate") ? "certificate"
      : title.includes("Police") ? "police"
      : title.includes("Embalming") ? "embalming"
      : "release");
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Mortuary"
      moduleSubtitle="Chain-of-custody workflow"
      stages={[
        { key: "reception", title: "Body Reception", subtitle: "Intake & tag" },
        { key: "allocate", title: "Cold Storage", subtitle: "Unit & tray", disabled: !hasRecord, requiresSelection: true },
        { key: "movement", title: "Movement", subtitle: "Custody transfer", disabled: !hasRecord, requiresSelection: true },
        { key: "belongings", title: "Belongings", subtitle: "Dual-control bag", disabled: !hasRecord, requiresSelection: true },
        { key: "releaseBelongings", title: "Handover Bag", subtitle: "Claimant signoff", disabled: !hasRecord, requiresSelection: true },
        { key: "certificate", title: "Certificate", subtitle: "Death cert.", disabled: !hasRecord, requiresSelection: true },
        { key: "police", title: "Police Case", subtitle: "Coroner / OB", disabled: !hasRecord, requiresSelection: true },
        { key: "embalming", title: "Embalming", subtitle: "Preservation", disabled: !hasRecord, requiresSelection: true },
        { key: "release", title: "4-Gate Release", subtitle: "Final clearance", disabled: !hasRecord, requiresSelection: true },
      ]}
      activeStage={resolvedStage}
      onStageChange={onStageChange}
      heading={title}
      description="Verify all identity and chain-of-custody details before saving."
      banner={{ label: "MORTUARY ACTION", title, chip: icon ? "ACTIVE" : "READY", chipTone: "ok" }}
      saving={saving}
      onSubmit={onSubmit}
      submitLabel={submitLabel}
      hidePrevNext
    >
      {children}
    </StagedFormModal>
  );
}

function MortuaryInput({ label, value, onChange, type = "text", required, disabled, placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; disabled?: boolean; placeholder?: string }) {
  return <label className="module-form-field"><span className="form-label">{label}</span><input className="module-form-input" type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled} placeholder={placeholder} /></label>;
}

function MortuaryTextarea({ label, value, onChange, required, placeholder }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; placeholder?: string }) {
  return <label className="module-form-field is-wide"><span className="form-label">{label}</span><textarea className="module-form-input min-h-[100px]" value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} /></label>;
}

function MortuarySelect({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (value: string) => void; options: string[]; disabled?: boolean }) {
  return <label className="module-form-field"><span className="form-label">{label}</span><select className="module-form-input" value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}

function MortuaryCheckbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="mortuary-check"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span>{label}</span></label>;
}

function MortuaryDetailSection({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  return (
    <section className="mortuary-detail-section">
      <h3>{title}</h3>
      <dl>
        {rows.map(([label, value], index) => (
          <div key={`${label}-${index}`}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
