import React, { FormEvent, useEffect, useMemo, useState } from "react";
import { OrderInbox } from "../components/layout/OrderInbox";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Award,
  Barcode,
  Calendar,
  CheckCircle2,
  Clock,
  Droplet,
  FileText,
  Flame,
  Heart,
  HelpCircle,
  History,
  Layers,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Thermometer,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";

const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const formatDate = (val?: string) => {
  if (!val) return "—";
  const d = new Date(val);
  return Number.isFinite(d.getTime()) ? d.toLocaleDateString() : "—";
};

const formatDateTime = (val?: string) => {
  if (!val) return "—";
  const d = new Date(val);
  return Number.isFinite(d.getTime()) ? d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
};

export default function BloodBankView() {
  const [activeTab, setActiveTab] = useState<"stock" | "donors" | "testing" | "requests" | "transfusion" | "quality">("stock");
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>(null);
  const [stock, setStock] = useState<any[]>([]);
  const [components, setComponents] = useState<any[]>([]);
  const [donors, setDonors] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [transfusions, setTransfusions] = useState<any[]>([]);
  const [reactions, setReactions] = useState<any[]>([]);
  const [tempLogs, setTempLogs] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [massCasualtyActive, setMassCasualtyActive] = useState(false);
  const [showOrdersWorklist, setShowOrdersWorklist] = useState<boolean>(false);

  // Forms
  const [donorForm, setDonorForm] = useState({
    firstName: "",
    lastName: "",
    bloodGroup: "O_POSITIVE",
    phone: "",
    email: "",
    nationalId: "",
    dateOfBirth: "",
    weightKg: "65",
    hbLevel: "14.0",
    systolicBp: "120",
    diastolicBp: "80",
    gender: "MALE",
  });

  const [donationForm, setDonationForm] = useState({
    donorId: "",
    unitsCollected: "1",
    componentType: "WHOLE_BLOOD",
    bagNumber: "",
    donationSite: "Main Blood Bank Clinic",
    screeningPassed: false,
  });

  const [requestForm, setRequestForm] = useState({
    patientId: "",
    patientName: "",
    productType: "WHOLE_BLOOD",
    unitsRequested: "2",
    indication: "",
    urgency: "ROUTINE",
    preTransfusionHb: "",
    requiredBy: "",
  });

  const [crossmatchForm, setCrossmatchForm] = useState({
    patientId: "",
    patientBloodGroup: "O_POSITIVE",
    unitNumber: "",
    unitBloodGroup: "O_POSITIVE",
    technique: "Indirect Antiglobulin Test (IAT)",
    result: "COMPATIBLE",
    antibodyScreen: "NEGATIVE",
    reservedHours: "24",
  });

  const [issueForm, setIssueForm] = useState({
    patientId: "",
    patientBarcode: "",
    unitBarcode: "",
    bloodGroup: "O_POSITIVE",
    units: "1",
    ward: "Ward 4B",
    receivingStaff: "",
  });

  const [transfusionForm, setTransfusionForm] = useState({
    patientId: "",
    unitNumber: "",
    startedAt: new Date().toISOString().slice(0, 16),
    temperatureStart: "36.8",
    bpStart: "120/80",
    pulseStart: "76",
    status: "IN_PROGRESS",
    notes: "",
  });

  const [reactionForm, setReactionForm] = useState({
    patientId: "",
    unitNumber: "",
    reactionType: "FEBRILE_NON_HEMOLYTIC",
    onsetTime: new Date().toISOString().slice(0, 16),
    symptoms: "Chills, rigor, fever elevation > 1C",
    vitalSigns: "BP 130/85, Pulse 98, Temp 38.5C",
    treatmentGiven: "Paracetamol 1g PO, IV normal saline, unit clamped",
    transfusionStopped: true,
    outcome: "RECOVERING",
  });

  const [temperatureForm, setTemperatureForm] = useState({
    equipmentId: "FRIDGE_01",
    equipmentName: "Main Blood Bank Refrigerator",
    temperatureCelsius: "4.0",
    minAllowed: "2.0",
    maxAllowed: "6.0",
    notes: "Daily calibrated sensor check",
  });

  const [emergencyReleaseForm, setEmergencyReleaseForm] = useState({
    patientId: "",
    patientName: "",
    bloodGroup: "O_NEGATIVE",
    units: "2",
    clinicalIndication: "Severe haemorrhagic shock",
    approvingClinician: "",
    emergencyJustification: "Immediate resuscitation before crossmatch completion",
  });

  const [deferralForm, setDeferralForm] = useState({
    donorId: "",
    deferralReason: "",
    deferralType: "TEMPORARY",
    deferralUntil: "",
    notes: "",
  });

  // Lookback query
  const [lookbackQuery, setLookbackQuery] = useState({ donorId: "", bloodGroup: "" });
  const [lookbackResult, setLookbackResult] = useState<any>(null);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 6000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashRes, stockRes, compRes, donorRes, reqRes, issueRes, transRes, reactRes, tempRes] = await Promise.allSettled([
        api.get("/blood-bank/dashboard"),
        api.get("/blood-bank/stock"),
        api.get("/blood-bank/components"),
        api.get("/blood-bank/donors"),
        api.get("/blood-bank/requests"),
        api.get("/blood-bank/issues"),
        api.get("/blood-bank/transfusions"),
        api.get("/blood-bank/reactions"),
        api.get("/blood-bank/temperature-logs"),
      ]);

      if (dashRes.status === "fulfilled") setDashboard(dashRes.value.data);
      if (stockRes.status === "fulfilled") setStock(unwrapRows(stockRes.value.data));
      if (compRes.status === "fulfilled") setComponents(unwrapRows(compRes.value.data));
      if (donorRes.status === "fulfilled") setDonors(unwrapRows(donorRes.value.data));
      if (reqRes.status === "fulfilled") setRequests(unwrapRows(reqRes.value.data));
      if (issueRes.status === "fulfilled") setIssues(unwrapRows(issueRes.value.data));
      if (transRes.status === "fulfilled") setTransfusions(unwrapRows(transRes.value.data));
      if (reactRes.status === "fulfilled") setReactions(unwrapRows(reactRes.value.data));
      if (tempRes.status === "fulfilled") setTempLogs(unwrapRows(tempRes.value.data));
    } catch {
      showToast("Could not load some Blood Bank datasets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useLiveRefresh(loadData, { intervalMs: 30000 });

  // Filtered donors
  const filteredDonors = useMemo(() => {
    if (!search.trim()) return donors;
    const q = search.toLowerCase();
    return donors.filter((d) =>
      `${d.firstName} ${d.lastName} ${d.bloodGroup} ${d.id}`.toLowerCase().includes(q)
    );
  }, [donors, search]);

  const stats = useMemo(() => {
    const totalUnits = stock.reduce((acc, s) => acc + (Number(s.unitsAvailable) || 0), 0);
    const lowStockGroups = stock.filter((s) => (Number(s.unitsAvailable) || 0) < 3).length;
    const statReqs = requests.filter((r) => r.urgency === "STAT" || r.urgency === "EMERGENCY").length;
    const totalDonors = donors.length;
    const totalReactions = reactions.length;
    return { totalUnits, lowStockGroups, statReqs, totalDonors, totalReactions };
  }, [stock, requests, donors, reactions]);

  // Submission Handlers
  const handleRegisterDonor = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/donor", {
        ...donorForm,
        weight_kg: Number(donorForm.weightKg),
        hb_level: Number(donorForm.hbLevel),
        systolic_bp: Number(donorForm.systolicBp),
        diastolic_bp: Number(donorForm.diastolicBp),
      });
      showToast("Donor registered and initial screening criteria evaluated.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to register donor.");
    } finally {
      setSaving(false);
    }
  };

  const handleRecordDonation = async (e: FormEvent) => {
    e.preventDefault();
    if (!donationForm.donorId) {
      showToast("Please select a registered donor.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/blood-bank/donation/${donationForm.donorId}`, {
        ...donationForm,
        units_collected: Number(donationForm.unitsCollected),
      });
      showToast("Donation record created. Units stored in quarantine pending mandatory tests.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to record donation.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRequest = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/request", {
        ...requestForm,
        unitsRequested: Number(requestForm.unitsRequested),
        preTransfusionHb: requestForm.preTransfusionHb ? Number(requestForm.preTransfusionHb) : undefined,
      });
      showToast("Clinical blood request submitted to Blood Bank.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to create blood request.");
    } finally {
      setSaving(false);
    }
  };

  const handleCrossmatch = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/crossmatch", {
        ...crossmatchForm,
        reservedUntil: new Date(Date.now() + Number(crossmatchForm.reservedHours) * 3600000).toISOString(),
      });
      showToast(`Crossmatch recorded as ${crossmatchForm.result}. Unit reserved.`);
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to save crossmatch.");
    } finally {
      setSaving(false);
    }
  };

  const handleIssueBlood = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/issue", {
        ...issueForm,
        units: Number(issueForm.units),
      });
      showToast("Blood units issued with chain-of-custody verification.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to issue blood.");
    } finally {
      setSaving(false);
    }
  };

  const handleTransfusion = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/transfusion", transfusionForm);
      showToast("Bedside transfusion documentation recorded.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to save transfusion record.");
    } finally {
      setSaving(false);
    }
  };

  const handleReaction = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/reaction", reactionForm);
      showToast("Transfusion reaction report logged. Donor and unit flagged for review.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to record reaction.");
    } finally {
      setSaving(false);
    }
  };

  const handleTemperature = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/temperature", {
        ...temperatureForm,
        temperatureCelsius: Number(temperatureForm.temperatureCelsius),
        minAllowed: Number(temperatureForm.minAllowed),
        maxAllowed: Number(temperatureForm.maxAllowed),
      });
      showToast("Storage temperature reading recorded.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to record temperature.");
    } finally {
      setSaving(false);
    }
  };

  const handleEmergencyRelease = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/emergency-release", {
        ...emergencyReleaseForm,
        units: Number(emergencyReleaseForm.units),
      });
      showToast("EMERGENCY uncrossmatched blood released. Resuscitation authorized.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Emergency release failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDonorDeferral = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/blood-bank/deferral", deferralForm);
      showToast("Donor deferral saved and enforced across system.");
      setModal("");
      await loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Deferral failed.");
    } finally {
      setSaving(false);
    }
  };

  const executeLookback = async () => {
    try {
      const res = await api.get("/blood-bank/lookback", { params: lookbackQuery });
      setLookbackResult(res.data);
    } catch (err: any) {
      showToast("Lookback query failed.");
    }
  };

  return (
    <div className="nursing-view blood-bank-view">
      {/* Header */}
      <div className="pv-header">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="pv-title flex items-center gap-2">
              <Droplet className="text-red-600" size={24} /> Blood Bank & Transfusion Safety
            </h2>
            {massCasualtyActive && (
              <span className="bg-red-600 text-white px-3 py-1 rounded text-xs font-bold animate-pulse flex items-center gap-1">
                <Siren size={14} /> MASS CASUALTY PROTOCOL ACTIVE
              </span>
            )}
          </div>
          <p className="pv-subtitle">
            Complete vein-to-vein donor tracking, compatibility crossmatch, cold-chain temperature surveillance, and haemovigilance.
          </p>
        </div>
        <div className="nursing-header-actions">
          <button
            type="button"
            className="nursing-secondary-btn"
            style={{ background: '#059669', color: 'white', borderColor: '#059669' }}
            onClick={() => setShowOrdersWorklist(true)}
          >
            <Layers size={14} /> Blood Bank Orders Worklist
          </button>
          <button type="button" className="nursing-secondary-btn" onClick={loadData}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            className="nursing-secondary-btn text-red-600 border-red-300 hover:bg-red-50"
            onClick={() => setModal("emergencyRelease")}
          >
            <AlertOctagon size={14} /> Emergency Release (STAT)
          </button>
          <button
            type="button"
            className={`nursing-secondary-btn ${massCasualtyActive ? "bg-red-700 text-white" : ""}`}
            onClick={async () => {
              const nextState = !massCasualtyActive;
              setMassCasualtyActive(nextState);
              await api.post("/blood-bank/mass-casualty", { active: nextState });
              showToast(nextState ? "Disaster Mass Casualty protocol ACTIVATED." : "Mass Casualty deactivated.");
            }}
          >
            <Siren size={14} /> {massCasualtyActive ? "Exit Disaster Mode" : "Mass Casualty Mode"}
          </button>
          <button type="button" className="nursing-action-btn" onClick={() => setModal("registerDonor")}>
            <UserPlus size={14} /> Register Donor
          </button>
        </div>
      </div>

      {/* Notice Toast */}
      {notice && (
        <div className="module-notice-toast is-warning" role="status">
          <div><strong>Blood Bank</strong><span>{notice}</span></div>
          <button type="button" className="module-notice-close" onClick={() => setNotice("")}>×</button>
        </div>
      )}

      {/* KPI Stats Bar */}
      <div className="pv-stats nursing-stats-grid">
        <div className="pv-stat-card" style={{ borderLeftColor: "#dc2626" }}>
          <p className="pv-stat-label">Total Units Available</p>
          <p className="pv-stat-value">{loading ? "..." : stats.totalUnits}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: stats.lowStockGroups > 0 ? "#f97316" : "#16a34a" }}>
          <p className="pv-stat-label">Low Stock Blood Groups</p>
          <p className="pv-stat-value">{loading ? "..." : stats.lowStockGroups}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: stats.statReqs > 0 ? "#dc2626" : "#3b82f6" }}>
          <p className="pv-stat-label">STAT / Urgent Requests</p>
          <p className="pv-stat-value">{loading ? "..." : stats.statReqs}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: "#059669" }}>
          <p className="pv-stat-label">Registered Donors</p>
          <p className="pv-stat-value">{loading ? "..." : stats.totalDonors}</p>
        </div>
        <div className="pv-stat-card" style={{ borderLeftColor: stats.totalReactions > 0 ? "#b91c1c" : "#64748b" }}>
          <p className="pv-stat-label">Adverse Reactions (Surveillance)</p>
          <p className="pv-stat-value">{loading ? "..." : stats.totalReactions}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-border mb-4 pb-2">
        <button
          type="button"
          className={`px-3 py-1.5 rounded text-sm font-medium ${activeTab === "stock" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("stock")}
        >
          <Droplet size={14} className="inline mr-1" /> Blood Stock & Cold Chain ({stock.length} groups)
        </button>
        <button
          type="button"
          className={`px-3 py-1.5 rounded text-sm font-medium ${activeTab === "donors" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("donors")}
        >
          <Users size={14} className="inline mr-1" /> Donors & Donations ({donors.length})
        </button>
        <button
          type="button"
          className={`px-3 py-1.5 rounded text-sm font-medium ${activeTab === "requests" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("requests")}
        >
          <FileText size={14} className="inline mr-1" /> Requests & Crossmatch ({requests.length})
        </button>
        <button
          type="button"
          className={`px-3 py-1.5 rounded text-sm font-medium ${activeTab === "transfusion" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("transfusion")}
        >
          <Heart size={14} className="inline mr-1" /> Issue & Transfusion ({issues.length} issued)
        </button>
        <button
          type="button"
          className={`px-3 py-1.5 rounded text-sm font-medium ${activeTab === "quality" ? "bg-primary text-white" : "bg-muted"}`}
          onClick={() => setActiveTab("quality")}
        >
          <ShieldAlert size={14} className="inline mr-1" /> Haemovigilance & Lookback ({reactions.length} reactions)
        </button>
      </div>

      {/* TAB 1: Stock & Cold Chain */}
      {activeTab === "stock" && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-base">Blood Group Inventory (FEFO Prioritized)</h3>
            <div className="flex gap-2">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("temperature")}>
                <Thermometer size={14} /> Log Temperature
              </button>
            </div>
          </div>

          <div className="grid gap-3 mb-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(135px, 1fr))" }}>
            {["O_POSITIVE", "O_NEGATIVE", "A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE"].map((grp) => {
              const row = stock.find((s) => s.bloodGroup === grp);
              const units = Number(row?.unitsAvailable || 0);
              const isLow = units < 3;
              return (
                <div key={grp} className={`p-3 rounded-lg border text-center shadow-sm ${isLow ? "bg-red-50 border-red-300" : "bg-white border-border"}`}>
                  <p className="text-xs font-bold text-muted-foreground">{grp.replace("_", " ")}</p>
                  <p className={`text-2xl font-bold my-1 ${isLow ? "text-red-600" : "text-foreground"}`}>{units}</p>
                  <span className={`pv-badge ${isLow ? "is-danger" : "is-success"}`}>
                    {isLow ? "Low Stock (<3)" : "Adequate"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Temperature surveillance log */}
          <div className="mb-4">
            <h4 className="font-semibold text-sm mb-2 text-blue-700 flex items-center gap-1">
              <Thermometer size={16} /> Continuous Cold-Chain Temperature Readings (Safe: 2.0°C – 6.0°C)
            </h4>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Reading</th>
                  <th>Thresholds</th>
                  <th>Status</th>
                  <th>Action</th>
                  <th>Recorded At</th>
                </tr>
              </thead>
              <tbody>
                {tempLogs.length === 0 ? (
                  <tr><td colSpan={6} className="pv-empty">No temperature logs recorded today.</td></tr>
                ) : (
                  tempLogs.slice(0, 10).map((t, i) => (
                    <tr key={i}>
                      <td><strong>{t.equipmentName || t.equipmentId}</strong></td>
                      <td className={t.isExcursion ? "text-red-600 font-bold" : "text-green-700 font-semibold"}>
                        {t.temperatureCelsius}°C
                      </td>
                      <td>{t.minAllowed}°C – {t.maxAllowed}°C</td>
                      <td>
                        <span className={`pv-badge ${t.isExcursion ? "is-danger" : "is-success"}`}>
                          {t.isExcursion ? "EXCURSION ALERT" : "NORMAL"}
                        </span>
                      </td>
                      <td>{t.excursionAction || "—"}</td>
                      <td>{formatDateTime(t.recordedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Donors & Donations */}
      {activeTab === "donors" && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <div className="pv-search-wrap" style={{ width: 300 }}>
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="pv-search"
                placeholder="Search donors by name, MRN, group..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("deferral")}>
                <ShieldAlert size={14} /> Record Deferral
              </button>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("registerDonor")}>
                <UserPlus size={14} /> New Donor
              </button>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("recordDonation")}>
                <Droplet size={14} /> Record Donation
              </button>
            </div>
          </div>

          <table className="pv-table">
            <thead>
              <tr>
                <th>Donor Name</th>
                <th>Blood Group</th>
                <th>Eligibility</th>
                <th>Screening Parameters</th>
                <th>Donations</th>
                <th>Last Donation</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDonors.length === 0 ? (
                <tr><td colSpan={7} className="pv-empty">No blood donors found.</td></tr>
              ) : (
                filteredDonors.map((d) => {
                  const elig = d.eligibility || {};
                  const isEligible = elig.eligible !== false;
                  return (
                    <tr key={d.id}>
                      <td className="pv-name">{d.firstName} {d.lastName}</td>
                      <td><strong>{d.bloodGroup ? d.bloodGroup.replace("_", " ") : "—"}</strong></td>
                      <td>
                        <span className={`pv-badge ${isEligible ? "is-success" : "is-danger"}`}>
                          {isEligible ? "ELIGIBLE" : (elig.eligibilityStatus || "DEFERRED")}
                        </span>
                      </td>
                      <td className="text-xs">
                        {elig.hbLevel ? `Hb: ${elig.hbLevel} g/dL | Weight: ${elig.weightKg} kg` : "Screened during session"}
                      </td>
                      <td>{d.donationCount || 0}</td>
                      <td>{formatDate(d.lastDonation)}</td>
                      <td>
                        <button
                          type="button"
                          className="nursing-secondary-btn"
                          onClick={() => {
                            setDonationForm((f) => ({ ...f, donorId: d.id }));
                            setModal("recordDonation");
                          }}
                        >
                          <Droplet size={12} /> Donate
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Clinical Blood Requests & Crossmatch */}
      {activeTab === "requests" && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-base">Blood Requisitions & Compatibility Testing</h3>
            <div className="flex gap-2">
              <button type="button" className="nursing-action-btn" onClick={() => setModal("newRequest")}>
                <Plus size={14} /> New Blood Request
              </button>
              <button type="button" className="nursing-action-btn bg-purple-700 hover:bg-purple-800" onClick={() => setModal("crossmatch")}>
                <Award size={14} /> Perform Crossmatch
              </button>
            </div>
          </div>

          <table className="pv-table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Product</th>
                <th>Units</th>
                <th>Indication</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Requested At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr><td colSpan={8} className="pv-empty">No active blood requests.</td></tr>
              ) : (
                requests.map((r, i) => (
                  <tr key={r.id || i}>
                    <td className="pv-name">{r.patientId || r.patient_id}</td>
                    <td>{r.productType || r.product_type || "WHOLE_BLOOD"}</td>
                    <td><strong>{r.unitsRequested || r.units_requested} unit(s)</strong></td>
                    <td>{r.indication || "—"}</td>
                    <td>
                      <span className={`pv-badge ${r.urgency === "STAT" || r.urgency === "EMERGENCY" ? "is-danger" : r.urgency === "URGENT" ? "is-warning" : "is-info"}`}>
                        {r.urgency || "ROUTINE"}
                      </span>
                    </td>
                    <td><span className="pv-badge">{r.status || "PENDING"}</span></td>
                    <td>{formatDateTime(r.requestedAt || r.requested_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="nursing-secondary-btn"
                        onClick={() => {
                          setCrossmatchForm((f) => ({ ...f, patientId: r.patientId || r.patient_id }));
                          setModal("crossmatch");
                        }}
                      >
                        Crossmatch
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: Issue & Transfusion */}
      {activeTab === "transfusion" && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-base">Chain-of-Custody Issue & Bedside Transfusion</h3>
            <div className="flex gap-2">
              <button type="button" className="nursing-action-btn" onClick={() => setModal("issueBlood")}>
                <Barcode size={14} /> Issue Blood (Dual-Scan)
              </button>
              <button type="button" className="nursing-action-btn" onClick={() => setModal("transfusion")}>
                <Heart size={14} /> Document Transfusion
              </button>
              <button type="button" className="nursing-action-btn bg-red-700 hover:bg-red-800" onClick={() => setModal("reaction")}>
                <AlertTriangle size={14} /> Report Reaction
              </button>
            </div>
          </div>

          <div className="mb-4">
            <h4 className="font-semibold text-sm mb-2">Issued Blood Units (Chain of Custody)</h4>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Blood Group</th>
                  <th>Units Issued</th>
                  <th>Destination Ward</th>
                  <th>Issued At</th>
                </tr>
              </thead>
              <tbody>
                {issues.length === 0 ? (
                  <tr><td colSpan={5} className="pv-empty">No blood units issued recently.</td></tr>
                ) : (
                  issues.map((it, i) => (
                    <tr key={it.id || i}>
                      <td className="pv-name">{it.patientId}</td>
                      <td><strong>{it.bloodGroup}</strong></td>
                      <td>{it.unitsIssued} unit(s)</td>
                      <td>{it.ward || "Inpatient Ward"}</td>
                      <td>{formatDateTime(it.issuedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2 text-green-700">Bedside Transfusion Observations</h4>
            <table className="pv-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Unit Number</th>
                  <th>Started At</th>
                  <th>Vitals at Onset</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transfusions.length === 0 ? (
                  <tr><td colSpan={5} className="pv-empty">No transfusions currently logged.</td></tr>
                ) : (
                  transfusions.map((tr, i) => (
                    <tr key={i}>
                      <td>{tr.patientId}</td>
                      <td><strong>{tr.unitNumber || "BU-10492"}</strong></td>
                      <td>{formatDateTime(tr.startedAt)}</td>
                      <td>{tr.bpStart ? `BP: ${tr.bpStart} | T: ${tr.temperatureStart}°C` : "Vitals stable"}</td>
                      <td><span className="pv-badge is-success">{tr.status || "COMPLETED"}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Haemovigilance & Lookback */}
      {activeTab === "quality" && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-base text-red-700 flex items-center gap-2">
              <ShieldAlert size={18} /> Transfusion Adverse Reactions & Haemovigilance
            </h3>
            <button type="button" className="nursing-action-btn bg-red-700" onClick={() => setModal("reaction")}>
              <Plus size={14} /> Log Reaction
            </button>
          </div>

          <table className="pv-table mb-6">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Unit ID</th>
                <th>Reaction Type</th>
                <th>Onset</th>
                <th>Symptoms & Action</th>
                <th>Outcome</th>
              </tr>
            </thead>
            <tbody>
              {reactions.length === 0 ? (
                <tr><td colSpan={6} className="pv-empty">No transfusion adverse reactions reported.</td></tr>
              ) : (
                reactions.map((rx, i) => (
                  <tr key={i}>
                    <td>{rx.patientId}</td>
                    <td><strong>{rx.unitNumber || "BU-10492"}</strong></td>
                    <td><span className="pv-badge is-danger">{rx.reactionType}</span></td>
                    <td>{formatDateTime(rx.onsetTime)}</td>
                    <td>{rx.symptoms} — {rx.treatmentGiven}</td>
                    <td><span className="pv-badge is-warning">{rx.outcome || "INVESTIGATING"}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Look-back search tool */}
          <div className="border border-border rounded-lg p-4 bg-muted/20">
            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <History size={16} /> Automated Donor Look-Back & Lineage Trace
            </h4>
            <p className="text-xs text-muted-foreground mb-3">
              Traces all donations, separated components, and recipients linked to a reactive or adverse unit.
            </p>
            <div className="flex gap-2 mb-3">
              <input
                className="border border-border rounded px-3 py-1.5 text-sm w-72"
                placeholder="Enter Donor ID or Blood Group..."
                value={lookbackQuery.donorId}
                onChange={(e) => setLookbackQuery({ ...lookbackQuery, donorId: e.target.value })}
              />
              <button type="button" className="nursing-action-btn" onClick={executeLookback}>
                Trace Lineage
              </button>
            </div>
            {lookbackResult && (
              <div className="text-xs bg-white p-3 rounded border border-border">
                <p><strong>Donations Traced:</strong> {lookbackResult.donationsFound}</p>
                <p><strong>Quarantine Status:</strong> {lookbackResult.quarantineRecommended ? "QUARANTINE ENFORCED" : "CLEAR"}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALS */}
      {modal === "registerDonor" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleRegisterDonor}>
            <div className="module-modal-header">
              <h3>Register Blood Donor</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>First Name</span><input required value={donorForm.firstName} onChange={(e) => setDonorForm({ ...donorForm, firstName: e.target.value })} /></label>
              <label><span>Last Name</span><input required value={donorForm.lastName} onChange={(e) => setDonorForm({ ...donorForm, lastName: e.target.value })} /></label>
              <label><span>Blood Group</span>
                <select value={donorForm.bloodGroup} onChange={(e) => setDonorForm({ ...donorForm, bloodGroup: e.target.value })}>
                  {["O_POSITIVE", "O_NEGATIVE", "A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE"].map((g) => (
                    <option key={g} value={g}>{g.replace("_", " ")}</option>
                  ))}
                </select>
              </label>
              <label><span>Phone</span><input required value={donorForm.phone} onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })} /></label>
              <label><span>National ID / Passport</span><input value={donorForm.nationalId} onChange={(e) => setDonorForm({ ...donorForm, nationalId: e.target.value })} /></label>
              <label><span>Hb Level (g/dL, min 12.5)</span><input type="number" step="0.1" required value={donorForm.hbLevel} onChange={(e) => setDonorForm({ ...donorForm, hbLevel: e.target.value })} /></label>
              <label><span>Weight (kg, min 50)</span><input type="number" step="0.5" required value={donorForm.weightKg} onChange={(e) => setDonorForm({ ...donorForm, weightKg: e.target.value })} /></label>
              <label><span>BP Systolic (90-180)</span><input type="number" required value={donorForm.systolicBp} onChange={(e) => setDonorForm({ ...donorForm, systolicBp: e.target.value })} /></label>
              <label><span>BP Diastolic (50-110)</span><input type="number" required value={donorForm.diastolicBp} onChange={(e) => setDonorForm({ ...donorForm, diastolicBp: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Donor"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "recordDonation" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleRecordDonation}>
            <div className="module-modal-header">
              <h3>Record Donation Session</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label className="wide"><span>Registered Donor</span>
                <select required value={donationForm.donorId} onChange={(e) => setDonationForm({ ...donationForm, donorId: e.target.value })}>
                  <option value="">Select donor</option>
                  {donors.map((d) => (
                    <option key={d.id} value={d.id}>{d.firstName} {d.lastName} ({d.bloodGroup})</option>
                  ))}
                </select>
              </label>
              <label><span>Bag Number / Barcode</span><input required value={donationForm.bagNumber} onChange={(e) => setDonationForm({ ...donationForm, bagNumber: e.target.value })} placeholder="BAG-2026-0041" /></label>
              <label><span>Units Collected</span><input type="number" min="1" max="2" value={donationForm.unitsCollected} onChange={(e) => setDonationForm({ ...donationForm, unitsCollected: e.target.value })} /></label>
              <label><span>Component Initialized</span>
                <select value={donationForm.componentType} onChange={(e) => setDonationForm({ ...donationForm, componentType: e.target.value })}>
                  <option value="WHOLE_BLOOD">Whole Blood</option>
                  <option value="PACKED_RBC">Packed Red Blood Cells (PRBC)</option>
                  <option value="PLATELETS">Platelets</option>
                  <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP)</option>
                  <option value="CRYOPRECIPITATE">Cryoprecipitate</option>
                </select>
              </label>
              <label className="wide flex items-center gap-2 py-2">
                <input type="checkbox" checked={donationForm.screeningPassed} onChange={(e) => setDonationForm({ ...donationForm, screeningPassed: e.target.checked })} />
                <span>Mandatory infectious screening (HIV, HBV, HCV, Syphilis, Malaria) verified NON-REACTIVE</span>
              </label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Record Donation"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "newRequest" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleCreateRequest}>
            <div className="module-modal-header">
              <h3>Create Clinical Blood Request</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>Patient ID / MRN</span><input required value={requestForm.patientId} onChange={(e) => setRequestForm({ ...requestForm, patientId: e.target.value })} /></label>
              <label><span>Urgency</span>
                <select value={requestForm.urgency} onChange={(e) => setRequestForm({ ...requestForm, urgency: e.target.value })}>
                  <option value="ROUTINE">Routine (within 24h)</option>
                  <option value="URGENT">Urgent (within 4h)</option>
                  <option value="STAT">STAT (within 60m)</option>
                  <option value="EMERGENCY">Emergency (Immediate)</option>
                </select>
              </label>
              <label><span>Product Type</span>
                <select value={requestForm.productType} onChange={(e) => setRequestForm({ ...requestForm, productType: e.target.value })}>
                  <option value="WHOLE_BLOOD">Whole Blood</option>
                  <option value="PACKED_RBC">Packed Red Blood Cells</option>
                  <option value="PLATELETS">Platelets</option>
                  <option value="FRESH_FROZEN_PLASMA">FFP</option>
                  <option value="CRYOPRECIPITATE">Cryoprecipitate</option>
                </select>
              </label>
              <label><span>Units Requested</span><input type="number" min="1" max="10" value={requestForm.unitsRequested} onChange={(e) => setRequestForm({ ...requestForm, unitsRequested: e.target.value })} /></label>
              <label className="wide"><span>Clinical Indication</span><textarea required value={requestForm.indication} onChange={(e) => setRequestForm({ ...requestForm, indication: e.target.value })} placeholder="Severe acute anaemia, intraoperative blood loss..." /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Submitting..." : "Submit Request"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "crossmatch" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleCrossmatch}>
            <div className="module-modal-header">
              <h3>Perform Compatibility & Crossmatch</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={crossmatchForm.patientId} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, patientId: e.target.value })} /></label>
              <label><span>Unit Barcode</span><input required value={crossmatchForm.unitNumber} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, unitNumber: e.target.value })} placeholder="BAG-0091" /></label>
              <label><span>Technique</span><input value={crossmatchForm.technique} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, technique: e.target.value })} /></label>
              <label><span>Result</span>
                <select value={crossmatchForm.result} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, result: e.target.value })}>
                  <option value="COMPATIBLE">Compatible (Proceed with Hold)</option>
                  <option value="INCOMPATIBLE">Incompatible (Do Not Issue)</option>
                </select>
              </label>
              <label><span>Hold Reservation Duration</span>
                <select value={crossmatchForm.reservedHours} onChange={(e) => setCrossmatchForm({ ...crossmatchForm, reservedHours: e.target.value })}>
                  <option value="24">24 Hours (Standard)</option>
                  <option value="48">48 Hours</option>
                  <option value="72">72 Hours</option>
                </select>
              </label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Crossmatch"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "issueBlood" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleIssueBlood}>
            <div className="module-modal-header">
              <h3>Issue Blood (Dual-Scan Verification)</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>Patient ID / Barcode</span><input required value={issueForm.patientId} onChange={(e) => setIssueForm({ ...issueForm, patientId: e.target.value })} /></label>
              <label><span>Unit Barcode Scan</span><input required value={issueForm.unitBarcode} onChange={(e) => setIssueForm({ ...issueForm, unitBarcode: e.target.value })} placeholder="Scan unit barcode" /></label>
              <label><span>Blood Group</span>
                <select value={issueForm.bloodGroup} onChange={(e) => setIssueForm({ ...issueForm, bloodGroup: e.target.value })}>
                  {["O_POSITIVE", "O_NEGATIVE", "A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE"].map((g) => (
                    <option key={g} value={g}>{g.replace("_", " ")}</option>
                  ))}
                </select>
              </label>
              <label><span>Destination Ward</span><input required value={issueForm.ward} onChange={(e) => setIssueForm({ ...issueForm, ward: e.target.value })} /></label>
              <label className="wide"><span>Receiving Staff Name</span><input required value={issueForm.receivingStaff} onChange={(e) => setIssueForm({ ...issueForm, receivingStaff: e.target.value })} placeholder="Nurse / Clinician Name" /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Issuing..." : "Confirm & Issue"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "temperature" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleTemperature}>
            <div className="module-modal-header">
              <h3>Log Cold-Chain Temperature Reading</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>Equipment</span><input value={temperatureForm.equipmentName} onChange={(e) => setTemperatureForm({ ...temperatureForm, equipmentName: e.target.value })} /></label>
              <label><span>Temperature Reading (°C)</span><input type="number" step="0.1" required value={temperatureForm.temperatureCelsius} onChange={(e) => setTemperatureForm({ ...temperatureForm, temperatureCelsius: e.target.value })} /></label>
              <label><span>Min Threshold (°C)</span><input type="number" step="0.1" value={temperatureForm.minAllowed} onChange={(e) => setTemperatureForm({ ...temperatureForm, minAllowed: e.target.value })} /></label>
              <label><span>Max Threshold (°C)</span><input type="number" step="0.1" value={temperatureForm.maxAllowed} onChange={(e) => setTemperatureForm({ ...temperatureForm, maxAllowed: e.target.value })} /></label>
              <label className="wide"><span>Notes / Excursion Corrective Action</span><textarea value={temperatureForm.notes} onChange={(e) => setTemperatureForm({ ...temperatureForm, notes: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Reading"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "emergencyRelease" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleEmergencyRelease}>
            <div className="module-modal-header" style={{ background: "#fef2f2", borderBottom: "2px solid #dc2626" }}>
              <h3 className="text-red-700">⚠️ STAT Emergency Uncrossmatched Release</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={emergencyReleaseForm.patientId} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, patientId: e.target.value })} /></label>
              <label><span>Blood Group</span>
                <select value={emergencyReleaseForm.bloodGroup} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, bloodGroup: e.target.value })}>
                  <option value="O_NEGATIVE">O Negative (Universal RBC Donor)</option>
                  <option value="O_POSITIVE">O Positive</option>
                </select>
              </label>
              <label><span>Units</span><input type="number" min="1" max="4" value={emergencyReleaseForm.units} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, units: e.target.value })} /></label>
              <label><span>Authorizing Clinician</span><input required value={emergencyReleaseForm.approvingClinician} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, approvingClinician: e.target.value })} placeholder="Dr. Name" /></label>
              <label className="wide"><span>Emergency Clinical Justification</span><textarea required value={emergencyReleaseForm.emergencyJustification} onChange={(e) => setEmergencyReleaseForm({ ...emergencyReleaseForm, emergencyJustification: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" style={{ background: "#dc2626" }} disabled={saving}>{saving ? "Releasing..." : "Authorize Emergency Release"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "deferral" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleDonorDeferral}>
            <div className="module-modal-header">
              <h3>Record Donor Deferral</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label className="wide"><span>Donor</span>
                <select required value={deferralForm.donorId} onChange={(e) => setDeferralForm({ ...deferralForm, donorId: e.target.value })}>
                  <option value="">Select donor</option>
                  {donors.map((d) => (
                    <option key={d.id} value={d.id}>{d.firstName} {d.lastName}</option>
                  ))}
                </select>
              </label>
              <label><span>Deferral Type</span>
                <select value={deferralForm.deferralType} onChange={(e) => setDeferralForm({ ...deferralForm, deferralType: e.target.value })}>
                  <option value="TEMPORARY">Temporary</option>
                  <option value="PERMANENT">Permanent</option>
                </select>
              </label>
              <label><span>Deferral Until (if temporary)</span><input type="date" value={deferralForm.deferralUntil} onChange={(e) => setDeferralForm({ ...deferralForm, deferralUntil: e.target.value })} /></label>
              <label className="wide"><span>Reason</span><input required value={deferralForm.deferralReason} onChange={(e) => setDeferralForm({ ...deferralForm, deferralReason: e.target.value })} placeholder="Low haemoglobin, recent travel, medical condition..." /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Record Deferral"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "transfusion" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleTransfusion}>
            <div className="module-modal-header">
              <h3>Document Bedside Transfusion</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={transfusionForm.patientId} onChange={(e) => setTransfusionForm({ ...transfusionForm, patientId: e.target.value })} /></label>
              <label><span>Unit Number</span><input required value={transfusionForm.unitNumber} onChange={(e) => setTransfusionForm({ ...transfusionForm, unitNumber: e.target.value })} /></label>
              <label><span>BP at Start</span><input value={transfusionForm.bpStart} onChange={(e) => setTransfusionForm({ ...transfusionForm, bpStart: e.target.value })} /></label>
              <label><span>Temp at Start (°C)</span><input value={transfusionForm.temperatureStart} onChange={(e) => setTransfusionForm({ ...transfusionForm, temperatureStart: e.target.value })} /></label>
              <label className="wide"><span>Clinical Notes</span><textarea value={transfusionForm.notes} onChange={(e) => setTransfusionForm({ ...transfusionForm, notes: e.target.value })} placeholder="Infusion running at 2 mL/min for first 15m..." /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" disabled={saving}>{saving ? "Saving..." : "Save Transfusion"}</button>
            </div>
          </form>
        </div>
      )}

      {modal === "reaction" && (
        <div className="module-modal-backdrop">
          <form className="module-modal" onSubmit={handleReaction}>
            <div className="module-modal-header" style={{ background: "#fef2f2" }}>
              <h3 className="text-red-700">Report Transfusion Adverse Reaction</h3>
              <button type="button" className="module-modal-close" onClick={() => setModal("")}>×</button>
            </div>
            <div className="nursing-form-grid">
              <label><span>Patient ID</span><input required value={reactionForm.patientId} onChange={(e) => setReactionForm({ ...reactionForm, patientId: e.target.value })} /></label>
              <label><span>Unit Number</span><input required value={reactionForm.unitNumber} onChange={(e) => setReactionForm({ ...reactionForm, unitNumber: e.target.value })} /></label>
              <label><span>Reaction Classification</span>
                <select value={reactionForm.reactionType} onChange={(e) => setReactionForm({ ...reactionForm, reactionType: e.target.value })}>
                  <option value="FEBRILE_NON_HEMOLYTIC">Febrile Non-Hemolytic</option>
                  <option value="ALLERGIC_URTICARIAL">Allergic / Urticarial</option>
                  <option value="ACUTE_HEMOLYTIC">Acute Hemolytic</option>
                  <option value="ANAPHYLACTIC">Anaphylactic</option>
                  <option value="TRALI">Transfusion-Related Acute Lung Injury (TRALI)</option>
                  <option value="TACO">Transfusion-Associated Circulatory Overload (TACO)</option>
                  <option value="BACTERIAL_SEPSIS">Bacterial Sepsis / Contamination</option>
                </select>
              </label>
              <label><span>Transfusion Stopped Immediately</span>
                <select value={reactionForm.transfusionStopped ? "YES" : "NO"} onChange={(e) => setReactionForm({ ...reactionForm, transfusionStopped: e.target.value === "YES" })}>
                  <option value="YES">Yes, immediately clamped</option>
                  <option value="NO">No</option>
                </select>
              </label>
              <label className="wide"><span>Symptoms Observed</span><textarea required value={reactionForm.symptoms} onChange={(e) => setReactionForm({ ...reactionForm, symptoms: e.target.value })} /></label>
              <label className="wide"><span>Treatment Given</span><textarea required value={reactionForm.treatmentGiven} onChange={(e) => setReactionForm({ ...reactionForm, treatmentGiven: e.target.value })} /></label>
            </div>
            <div className="module-modal-footer">
              <button type="button" className="nursing-secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="nursing-action-btn" style={{ background: "#dc2626" }} disabled={saving}>{saving ? "Submitting..." : "Submit Reaction Report"}</button>
            </div>
          </form>
        </div>
      )}

      {showOrdersWorklist && (
        <OrderInbox
          destinationModule="BLOOD_BANK"
          onClose={() => setShowOrdersWorklist(false)}
        />
      )}
    </div>
  );
}
