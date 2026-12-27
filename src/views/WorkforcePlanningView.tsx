import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BriefcaseBusiness,
  CalendarClock,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  Clock3,
  Download,
  Info,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  UserCheck,
  UsersRound,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { parseApiFailure, WorkspaceErrorBanner } from "../components/workspace/WorkspaceUi";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";

const today = new Date().toISOString().slice(0, 10);
const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  for (const candidate of [data?.items, data?.rows, data?.results, data?.tokens, data?.staff, data?.data]) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
};

const emptyEstablishment = { departmentName: "", departmentId: "", jobTitle: "", authorisedPosts: "", recruitmentPosts: "0", budgetedSalary: "", approvedByBoard: true, effectiveDate: today, notes: "" };
const emptyRatio = { departmentName: "", departmentId: "", staffGroup: "NURSE", forecastPeriod: "Current quarter", patientVolume: "", currentStaff: "", standardRatio: "5", benchmark: "MOH / professional standard", notes: "" };
const emptySuccession = { departmentName: "", keyRole: "", incumbentName: "", successorStaffId: "", successorName: "", readiness: "DEVELOPMENT_NEEDED", developmentActivities: "", reviewDate: today, status: "ACTIVE" };
const emptyForecast = { fromDate: today, toDate: today, outpatientPerNurse: "12", inpatientPerNurse: "5", outpatientPerDoctor: "25", note: "" };
const emptyOvertime = { staffId: "", occurredAt: today, minutes: "60", reason: "" };
const emptySkill = { staffId: "", skillName: "", level: "", tags: "" };
const emptyTemplate = { name: "", departmentId: "", shiftType: "DAY", roleTitle: "Registered Nurse", startTime: "07:00", endTime: "19:00", breakMinutes: "30", requiredStaff: "2", daysOfWeek: "1,2,3,4,5" };
const emptyRoster = { title: "", departmentId: "", periodStart: today, periodEnd: nextWeek, autoGenerateSlots: true, notes: "" };
const emptySwap = { sourceShiftId: "", requesterStaffId: "", targetStaffId: "", swapType: "REPLACEMENT", reason: "" };
const emptyOnCall = { staffId: "", departmentId: "", callDate: today, startTime: `${today}T17:00`, endTime: `${nextWeek.slice(0, 10)}T08:00`, escalationTier: "PRIMARY", callType: "FIRST_CALL", specialty: "", contactPhone: "" };

export default function WorkforcePlanningView() {
  const [activeTab, setActiveTab] = useState<"planning" | "rosters" | "swaps" | "policy">("rosters");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"planning" | "rosters" | "swaps" | "policy">({
    moduleId: 40,
    validTabs: ["planning", "rosters", "swaps", "policy"],
    onTab: (next) => {
      setModal("");
      setActiveTab(next);
    },
    onOverview: () => {
      setModal("");
      setActiveTab("rosters");
    },
    onAction: (action) => {
      const valid = [
        "template",
        "roster",
        "swap",
        "oncall",
        "establishment",
        "ratio",
        "succession",
        "forecast",
        "overtime",
        "skill",
      ] as const;
      const matched = valid.find((k) => k === action);
      if (matched) setModal(matched);
    },
  });
  const [dashboard, setDashboard] = useState<any>(null);
  const [establishments, setEstablishments] = useState<any[]>([]);
  const [ratios, setRatios] = useState<any[]>([]);
  const [succession, setSuccession] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [forecasts, setForecasts] = useState<any[]>([]);
  const [shiftTemplates, setShiftTemplates] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [rosters, setRosters] = useState<any[]>([]);
  const [swaps, setSwaps] = useState<any[]>([]);
  const [onCall, setOnCall] = useState<any[]>([]);
  const [activeDuty, setActiveDuty] = useState<any>(null);
  const [policy, setPolicy] = useState<any>(null);
  const [reports, setReports] = useState<any>(null);
  const [overtime, setOvertime] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [selected, setSelected] = useState<any>(null);
  const [modal, setModal] = useState<
    "establishment" | "ratio" | "succession" | "forecast" | "overtime" | "skill" | "template" | "roster" | "swap" | "oncall" | ""
  >("");
  const [establishmentForm, setEstablishmentForm] = useState(emptyEstablishment);
  const [ratioForm, setRatioForm] = useState(emptyRatio);
  const [successionForm, setSuccessionForm] = useState(emptySuccession);
  const [forecastForm, setForecastForm] = useState(emptyForecast);
  const [overtimeForm, setOvertimeForm] = useState(emptyOvertime);
  const [skillForm, setSkillForm] = useState(emptySkill);
  const [templateForm, setTemplateForm] = useState(emptyTemplate);
  const [rosterForm, setRosterForm] = useState(emptyRoster);
  const [swapForm, setSwapForm] = useState(emptySwap);
  const [onCallForm, setOnCallForm] = useState(emptyOnCall);
  const [assignPick, setAssignPick] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadDenied, setLoadDenied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "error"; text: string } | null>(null);

  const showNotice = (text: string, tone: "success" | "warning" | "error" = "success") => {
    setNotice({ text, tone });
    if (typeof window !== "undefined") {
      window.setTimeout(() => setNotice(null), tone === "success" ? 2800 : 4800);
    }
  };

  const loadData = async () => {
    setLoading(true);
    setLoadError("");
    setLoadDenied(false);
    try {
      const results = await Promise.allSettled([
        api.get("/workforce-planning/planning-dashboard"),
        api.get("/workforce-planning/establishments"),
        api.get("/workforce-planning/ratio-analyses"),
        api.get("/workforce-planning/succession-plans"),
        api.get("/staff"),
        api.get("/staff/departments"),
        api.get("/workforce-planning/forecasts"),
        api.get("/workforce-planning/shift-templates"),
        api.get("/workforce-planning/shifts"),
        api.get("/workforce-planning/overtime"),
        api.get("/workforce-planning/skills"),
        api.get("/workforce-planning/rosters"),
        api.get("/workforce-planning/swaps"),
        api.get("/workforce-planning/on-call"),
        api.get("/workforce-planning/active-duty"),
        api.get("/workforce-planning/policies"),
        api.get("/workforce-planning/reports"),
      ]);
      const val = (i: number) =>
        results[i].status === "fulfilled" ? (results[i] as PromiseFulfilledResult<any>).value?.data : null;

      setDashboard(val(0) || null);
      setEstablishments(unwrapRows(val(1)));
      setRatios(unwrapRows(val(2)));
      setSuccession(unwrapRows(val(3)));
      setStaff(unwrapRows(val(4)));
      setDepartments(unwrapRows(val(5)));
      setForecasts(unwrapRows(val(6)));
      setShiftTemplates(unwrapRows(val(7)));
      setShifts(unwrapRows(val(8)));
      setOvertime(unwrapRows(val(9)));
      setSkills(unwrapRows(val(10)));
      setRosters(unwrapRows(val(11)));
      setSwaps(unwrapRows(val(12)));
      setOnCall(unwrapRows(val(13)));
      setActiveDuty(val(14) || null);
      setPolicy(val(15) || null);
      setReports(val(16) || null);

      const firstRejected = [results[0], results[11], results[8]].find(
        (res) => res?.status === "rejected",
      ) as PromiseRejectedResult | undefined;
      if (firstRejected) {
        const info = parseApiFailure(firstRejected.reason, "Workforce planning data could not be loaded.");
        setLoadDenied(info.denied);
        setLoadError(info.message);
      }
    } catch (err: any) {
      const info = parseApiFailure(err, "Workforce data load failed.");
      setLoadDenied(info.denied);
      setLoadError(info.message);
      showNotice(info.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);
  useLiveRefresh(() => void loadData(), { intervalMs: 30000 });

  const matchesSearch = (row: any) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return JSON.stringify(row || {}).toLowerCase().includes(q);
  };

  const filteredEstablishments = useMemo(() => establishments.filter(matchesSearch), [establishments, search]);
  const filteredRatios = useMemo(
    () => ratios.filter((r) => matchesSearch(r) && (riskFilter === "ALL" || r.riskLevel === riskFilter)),
    [ratios, search, riskFilter],
  );
  const filteredShifts = useMemo(
    () =>
      shifts.filter(
        (s) =>
          matchesSearch(s) &&
          (deptFilter === "ALL" || s.departmentId === deptFilter || s.template?.departmentId === deptFilter),
      ),
    [shifts, search, deptFilter],
  );

  const unfilledCount = shifts.filter((s) => !s.staffId && s.status !== "CANCELLED").length;
  const conflictCount = shifts.filter((s) => s.coverageConflict).length;
  const pendingSwapsCount = swaps.filter((s) => s.status === "PENDING").length;
  const stats = [
    { label: "Active Staff", value: dashboard?.activeStaff ?? staff.length, color: "#16a34a", icon: <UsersRound size={20} /> },
    { label: "Department Rosters", value: rosters.length, color: "#2563eb", icon: <CalendarClock size={20} /> },
    { label: "Unfilled Shifts", value: unfilledCount, color: "#d97706", icon: <Clock3 size={20} /> },
    { label: "Coverage Conflicts", value: conflictCount, color: "#dc2626", icon: <AlertTriangle size={20} /> },
    { label: "Pending Swaps", value: pendingSwapsCount, color: "#7c3aed", icon: <ShieldCheck size={20} /> },
    { label: "On-Call Active", value: onCall.filter((c) => c.status === "ACTIVE").length, color: "#0891b2", icon: <UserCheck size={20} /> },
  ];

  const assignStaffToShift = async (shiftId: string) => {
    const staffId = assignPick[shiftId];
    if (!staffId) return;
    try {
      await api.patch(`/workforce-planning/shifts/${shiftId}/assign`, { staffId });
      showNotice("Staff assigned to shift cleanly.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Assignment blocked by workforce policy."), "error");
    }
  };

  const transitionRoster = async (rosterId: string, status: string) => {
    try {
      await api.patch(`/workforce-planning/rosters/${rosterId}/status`, { status });
      showNotice(`Roster transitioned to ${status}.`);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Roster transition failed."), "error");
    }
  };

  const reviewSwap = async (swapId: string, decision: "APPROVED" | "REJECTED") => {
    try {
      await api.patch(`/workforce-planning/swaps/${swapId}/review`, { decision });
      showNotice(`Swap request ${decision.toLowerCase()}.`);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Swap approval failed."), "error");
    }
  };

  const savePolicyForm = async (event: FormEvent) => {
    event.preventDefault();
    if (!policy) return;
    setSaving(true);
    try {
      await api.put("/workforce-planning/policies", {
        maxShiftHours: Number(policy.maxShiftHours),
        maxWeeklyHours: Number(policy.maxWeeklyHours),
        minRestHoursBetweenShifts: Number(policy.minRestHoursBetweenShifts),
        maxConsecutiveDays: Number(policy.maxConsecutiveDays),
        overtimeThresholdDailyHours: Number(policy.overtimeThresholdDailyHours),
        blockOverlappingShifts: Boolean(policy.blockOverlappingShifts),
        blockShiftDuringApprovedLeave: Boolean(policy.blockShiftDuringApprovedLeave),
        enforceCredentialForClinicalShift: Boolean(policy.enforceCredentialForClinicalShift),
        allowSelfLeaveApproval: Boolean(policy.allowSelfLeaveApproval),
        requireSwapApproval: Boolean(policy.requireSwapApproval),
      });
      showNotice("Institutional workforce policy saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Failed to update policy."), "error");
    } finally {
      setSaving(false);
    }
  };

  const exportCsvReport = () => {
    const rows = reports?.departmentBreakdown || [];
    const lines = [
      "Department,Type,Active,Headcount,ActiveHeadcount,TotalShifts,FilledShifts,UnfilledShifts,Conflicts",
      ...rows.map((r: any) =>
        [
          `"${String(r.departmentName || "").replace(/"/g, '""')}"`,
          r.type,
          r.isActive,
          r.headcount,
          r.activeHeadcount,
          r.totalShifts,
          r.filledShifts,
          r.unfilledShifts,
          r.conflictShifts,
        ].join(","),
      ),
    ];
    if (typeof document === "undefined") return;
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `workforce-report-${today}.csv`;
    link.click();
  };

  const submitTemplate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/shift-templates", {
        ...templateForm,
        departmentId: templateForm.departmentId || undefined,
        breakMinutes: Number(templateForm.breakMinutes || 0),
        requiredStaff: Number(templateForm.requiredStaff || 1),
        daysOfWeek: templateForm.daysOfWeek.split(",").map((d) => Number(d.trim())).filter((n) => !Number.isNaN(n)),
      });
      setTemplateForm(emptyTemplate);
      setModal("");
      showNotice("Shift template saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Template creation failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitRoster = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/rosters", {
        ...rosterForm,
        departmentId: rosterForm.departmentId || undefined,
      });
      setRosterForm(emptyRoster);
      setModal("");
      showNotice("Draft roster created.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Roster creation failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitSwap = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const sourceShift = shifts.find((s) => s.id === swapForm.sourceShiftId);
      await api.post("/workforce-planning/swaps", {
        ...swapForm,
        requesterStaffId: swapForm.requesterStaffId || sourceShift?.staffId,
      });
      setSwapForm(emptySwap);
      setModal("");
      showNotice("Shift swap/replacement request submitted for supervisor approval.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Swap request failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitOnCall = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/on-call", onCallForm);
      setOnCallForm(emptyOnCall);
      setModal("");
      showNotice("On-call schedule saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "On-call schedule blocked."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitEstablishment = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/establishments", {
        ...establishmentForm,
        authorisedPosts: Number(establishmentForm.authorisedPosts || 0),
        recruitmentPosts: Number(establishmentForm.recruitmentPosts || 0),
        budgetedSalary: Number(establishmentForm.budgetedSalary || 0),
      });
      setEstablishmentForm(emptyEstablishment);
      setModal("");
      showNotice("Establishment saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Save failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitRatio = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/ratio-analyses/run", {
        ...ratioForm,
        patientVolume: Number(ratioForm.patientVolume || 0),
        currentStaff: ratioForm.currentStaff === "" ? undefined : Number(ratioForm.currentStaff),
        standardRatio: Number(ratioForm.standardRatio || 1),
      });
      setRatioForm(emptyRatio);
      setModal("");
      showNotice("Ratio analysis generated.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Ratio analysis failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitSuccession = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/succession-plans", successionForm);
      setSuccessionForm(emptySuccession);
      setModal("");
      showNotice("Succession plan saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Save failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitForecast = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/forecasts/run", {
        ...forecastForm,
        outpatientPerNurse: Number(forecastForm.outpatientPerNurse),
        inpatientPerNurse: Number(forecastForm.inpatientPerNurse),
        outpatientPerDoctor: Number(forecastForm.outpatientPerDoctor),
      });
      setForecastForm(emptyForecast);
      setModal("");
      showNotice("Demand forecast generated.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Forecast failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitOvertime = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/overtime", { ...overtimeForm, minutes: Number(overtimeForm.minutes) });
      setOvertimeForm(emptyOvertime);
      setModal("");
      showNotice("Overtime recorded.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Overtime failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const submitSkill = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/workforce-planning/skills", {
        ...skillForm,
        tags: skillForm.tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
      setSkillForm(emptySkill);
      setModal("");
      showNotice("Staff skill saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Save failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="wf-page">
      <header className="wf-header">
        <div>
          <h1>Workforce Planning &amp; Shift Rostering</h1>
          <p>Shift templates, department rosters, leave/overlap conflict enforcement, swaps, on-call tiers, configurable policies &amp; live duty visibility.</p>
        </div>
        <div className="wf-actions">
          <button className="wf-btn ghost" type="button" onClick={() => void loadData()} disabled={loading}><RefreshCw size={17} /> Refresh</button>
          <button className="wf-btn green" type="button" onClick={() => setModal("roster")}><CalendarClock size={17} /> New Roster</button>
          <button className="wf-btn blue" type="button" onClick={() => setModal("template")}><Clock3 size={17} /> Shift Template</button>
          <button className="wf-btn purple" type="button" onClick={() => setModal("swap")}><ShieldCheck size={17} /> Swap Request</button>
          <button className="wf-btn teal" type="button" onClick={() => setModal("oncall")}><UserCheck size={17} /> On-Call</button>
        </div>
      </header>

      {!inWorkspace ? (
        <div className="flex flex-wrap gap-2 mb-4">
          <button type="button" className={`wf-btn ${activeTab === "rosters" ? "blue" : "ghost"}`} onClick={() => setActiveTab("rosters")}>Templates &amp; Roster Schedule</button>
          <button type="button" className={`wf-btn ${activeTab === "swaps" ? "blue" : "ghost"}`} onClick={() => setActiveTab("swaps")}>Swaps, On-Call &amp; Live Duty ({pendingSwapsCount})</button>
          <button type="button" className={`wf-btn ${activeTab === "planning" ? "blue" : "ghost"}`} onClick={() => setActiveTab("planning")}>Establishments, Ratios &amp; Overtime</button>
          <button type="button" className={`wf-btn ${activeTab === "policy" ? "blue" : "ghost"}`} onClick={() => setActiveTab("policy")}>Policies &amp; Reports</button>
        </div>
      ) : null}

      {loadError ? (
        <WorkspaceErrorBanner
          title={loadDenied ? "Workforce Planning Restricted" : "Workforce Data Load Error"}
          message={loadError}
          denied={loadDenied}
          onRetry={loadDenied ? undefined : () => void loadData()}
        />
      ) : null}

      <section className="wf-stats">
        {stats.map((stat) => (
          <article className="wf-stat" style={{ borderLeftColor: stat.color }} key={stat.label}>
            <div><span>{stat.label}</span><strong>{loadError ? (loadDenied ? "Restricted" : "Load failed") : stat.value}</strong></div>
            <i style={{ color: stat.color }}>{stat.icon}</i>
          </article>
        ))}
      </section>

      <ChartRow>
        <DonutChartCard
          title="Shift Type Distribution"
          subtitle="Coverage mix across scheduled shifts"
          centerLabel="Shifts"
          data={Object.entries(
            shifts.reduce<Record<string, number>>((acc, s) => {
              const t = String(s.shiftType || "DAY").toUpperCase();
              acc[t] = (acc[t] || 0) + 1;
              return acc;
            }, {}),
          ).map(([label, value], idx) => ({
            label: label.replace(/_/g, " "),
            value,
            color: ["#059669", "#2563eb", "#7c3aed", "#f59e0b", "#0d9488"][idx % 5],
          }))}
          emptyText="No shift slots generated yet."
        />
        <BarChartCard
          title="Authorised Posts by Department"
          subtitle="Approved establishment ceiling across departments"
          data={Object.entries(
            establishments.reduce<Record<string, number>>((acc, e) => {
              const dept = String(e.departmentName || e.department?.name || "General");
              acc[dept] = (acc[dept] || 0) + Number(e.authorisedPosts || 0);
              return acc;
            }, {}),
          )
            .sort((a, b) => b[1] - a[1])
            .map(([label, value], idx) => ({
              label,
              value,
              color: ["#2563eb", "#059669", "#7c3aed", "#0d9488", "#f59e0b"][idx % 5],
            }))}
          emptyText="No staffing establishments configured yet."
        />
      </ChartRow>

      <section className="wf-filter-panel">
        <label className="wf-search"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search department, staff, shift, roster..." /></label>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
          <option value="ALL">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {activeTab === "planning" ? (
          <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
            <option value="ALL">All ratio status</option>
            <option value="CRITICAL">Critical</option>
            <option value="UNDERSTAFFED">Understaffed</option>
            <option value="MEETS_STANDARD">Meets standard</option>
          </select>
        ) : null}
      </section>

      {activeTab === "rosters" ? (
        <section className="wf-grid">
          <div className="wf-main">
            <WfPanel title="Department Rosters &amp; Publishing Lifecycle">
              <WfTable>
                <thead>
                  <tr><th>Roster Title</th><th>Department</th><th>Period</th><th>Coverage</th><th>Status</th><th>Workflow</th></tr>
                </thead>
                <tbody>
                  {rosters.length ? (
                    rosters.map((r) => (
                      <tr key={r.id} onClick={() => setSelected(r)}>
                        <td><strong>{r.title}</strong><small>v{r.version || 1}</small></td>
                        <td>{r.department?.name || "Facility-wide"}</td>
                        <td>{new Date(r.periodStart).toLocaleDateString()} – {new Date(r.periodEnd).toLocaleDateString()}</td>
                        <td>{r.coverageSummary?.filledSlots ?? 0}/{r.coverageSummary?.totalSlots ?? 0} ({r.coverageSummary?.coveragePct ?? 100}%)</td>
                        <td><span className="wf-pill">{r.status}</span></td>
                        <td>
                          <div className="flex flex-wrap gap-1 text-xs">
                            {r.status === "DRAFT" ? <button type="button" className="px-2 py-0.5 border rounded" onClick={(e) => { e.stopPropagation(); void transitionRoster(r.id, "APPROVED"); }}>Approve</button> : null}
                            {r.status === "APPROVED" ? <button type="button" className="px-2 py-0.5 border rounded bg-blue-600 text-white" onClick={(e) => { e.stopPropagation(); void transitionRoster(r.id, "PUBLISHED"); }}>Publish</button> : null}
                            {r.status === "PUBLISHED" ? <button type="button" className="px-2 py-0.5 border rounded" onClick={(e) => { e.stopPropagation(); void transitionRoster(r.id, "ACTIVE"); }}>Activate</button> : null}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={6} className="wf-empty">No rosters created yet. Click New Roster to generate slots.</td></tr>
                  )}
                </tbody>
              </WfTable>
            </WfPanel>

            <WfPanel title="Shift Schedule &amp; Concurrency-Safe Staff Assignment">
              <WfTable>
                <thead>
                  <tr><th>Date</th><th>Shift &amp; Time</th><th>Department &amp; Role</th><th>Assigned Staff</th><th>Status</th><th>Assign / Reassign</th></tr>
                </thead>
                <tbody>
                  {filteredShifts.length ? (
                    filteredShifts.slice(0, 30).map((row) => (
                      <tr key={row.id} onClick={() => setSelected(row)}>
                        <td>{new Date(row.shiftDate).toLocaleDateString()}</td>
                        <td>
                          <strong>{row.shiftType}</strong>
                          <small>{row.startTime}–{row.endTime}{row.crossesMidnight ? " (+1d Overnight)" : ""}</small>
                        </td>
                        <td>{row.department?.name || "-"}<small>{row.roleTitle || "-"}</small></td>
                        <td>
                          {row.staff ? `${row.staff.firstName} ${row.staff.lastName}` : <span className="text-amber-700 font-medium">Unfilled Gap</span>}
                          {row.coverageConflict ? <small className="text-red-600 font-semibold">{row.conflictReason || "CONFLICT"}</small> : null}
                        </td>
                        <td><span className="wf-pill">{row.status}</span></td>
                        <td>
                          <div className="flex gap-1 items-center" onClick={(e) => e.stopPropagation()}>
                            <select className="module-form-input text-xs" value={assignPick[row.id] ?? row.staffId ?? ""} onChange={(e) => setAssignPick((p) => ({ ...p, [row.id]: e.target.value }))}>
                              <option value="">Pick staff</option>
                              {staff.filter((s) => s.employmentStatus === "ACTIVE").map((s) => (
                                <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
                              ))}
                            </select>
                            <button type="button" className="px-2 py-1 text-xs rounded bg-blue-600 text-white" onClick={() => void assignStaffToShift(row.id)}>Assign</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={6} className="wf-empty">No shift slots found.</td></tr>
                  )}
                </tbody>
              </WfTable>
            </WfPanel>
          </div>

          <aside className="wf-side">
            <WfPanel title="Shift Templates">
              {shiftTemplates.length ? (
                <div className="wf-list">
                  {shiftTemplates.map((t) => (
                    <button key={t.id} type="button" onClick={() => setSelected(t)}>
                      <span><strong>{t.name}</strong><small>{t.department?.name || "Facility"} · {t.startTime}–{t.endTime}{t.crossesMidnight ? " (+1d)" : ""}</small></span>
                      <b>{t.requiredStaff} staff</b>
                    </button>
                  ))}
                </div>
              ) : <p className="wf-note">No shift templates configured.</p>}
            </WfPanel>
          </aside>
        </section>
      ) : null}

      {activeTab === "swaps" ? (
        <section className="wf-grid">
          <div className="wf-main">
            <WfPanel title="Shift Swap &amp; Replacement Approval Queue">
              <WfTable>
                <thead><tr><th>Type</th><th>Requester</th><th>Incoming Staff</th><th>Reason</th><th>Status</th><th>Decision</th></tr></thead>
                <tbody>
                  {swaps.length ? swaps.map((sw) => (
                    <tr key={sw.id}>
                      <td><strong>{sw.swapType}</strong></td>
                      <td>{sw.requesterStaff ? `${sw.requesterStaff.firstName} ${sw.requesterStaff.lastName}` : sw.requesterStaffId}</td>
                      <td>{sw.targetStaff ? `${sw.targetStaff.firstName} ${sw.targetStaff.lastName}` : sw.targetStaffId || "-"}</td>
                      <td>{sw.reason || "-"}</td>
                      <td><span className="wf-pill">{sw.status}</span></td>
                      <td>
                        <div className="flex gap-1 text-xs">
                          <button type="button" disabled={sw.status !== "PENDING"} className="px-2 py-0.5 border rounded" onClick={() => void reviewSwap(sw.id, "APPROVED")}>Approve</button>
                          <button type="button" disabled={sw.status !== "PENDING"} className="px-2 py-0.5 border rounded" onClick={() => void reviewSwap(sw.id, "REJECTED")}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  )) : <tr><td colSpan={6} className="wf-empty">No shift swap requests.</td></tr>}
                </tbody>
              </WfTable>
            </WfPanel>

            <WfPanel title="Department On-Call &amp; Escalation Roster">
              <WfTable>
                <thead><tr><th>Department</th><th>Staff</th><th>Escalation</th><th>Window</th><th>Contact</th><th>Status</th></tr></thead>
                <tbody>
                  {onCall.length ? onCall.map((oc) => (
                    <tr key={oc.id}>
                      <td>{oc.department?.name || oc.departmentId}<small>{oc.specialty || oc.callType}</small></td>
                      <td><strong>{oc.staff ? `${oc.staff.firstName} ${oc.staff.lastName}` : oc.staffId}</strong></td>
                      <td><span className="wf-pill">{oc.escalationTier || "PRIMARY"}</span></td>
                      <td>{new Date(oc.startTime).toLocaleString()} – {new Date(oc.endTime).toLocaleTimeString()}</td>
                      <td>{oc.contactPhone}</td>
                      <td>{oc.status}</td>
                    </tr>
                  )) : <tr><td colSpan={6} className="wf-empty">No on-call schedules recorded.</td></tr>}
                </tbody>
              </WfTable>
            </WfPanel>
          </div>

          <aside className="wf-side">
            <WfPanel title={`Live Operational Visibility (${activeDuty?.date || today})`}>
              <div className="space-y-2 text-xs">
                <div><strong>Scheduled On-Duty Roster:</strong> {activeDuty?.onDutyRoster?.length || 0} clinician(s)</div>
                <div><strong>Clocked-In Physical Attendance:</strong> {activeDuty?.actualAttendanceClockedIn?.length || 0} (tracked separately from roster)</div>
                <div><strong>Active On-Call Contacts:</strong> {activeDuty?.activeOnCall?.length || 0}</div>
                <div className="text-amber-700"><strong>Unfilled Coverage Gaps:</strong> {activeDuty?.unfilledSlots?.length || 0}</div>
                <div className="text-red-700"><strong>Leave/Inactive Conflicts:</strong> {activeDuty?.conflictAlerts?.length || 0}</div>
              </div>
            </WfPanel>
          </aside>
        </section>
      ) : null}

      {activeTab === "planning" ? (
        <>
          <div className="flex flex-wrap gap-2 mb-3">
            <button type="button" className="wf-btn green" onClick={() => setModal("establishment")}>New Establishment</button>
            <button type="button" className="wf-btn blue" onClick={() => setModal("ratio")}>Run Ratio Analysis</button>
            <button type="button" className="wf-btn purple" onClick={() => setModal("succession")}>Add Succession</button>
            <button type="button" className="wf-btn teal" onClick={() => setModal("forecast")}>Run Forecast</button>
            <button type="button" className="wf-btn amber" onClick={() => setModal("overtime")}>Record Overtime</button>
            <button type="button" className="wf-btn slate" onClick={() => setModal("skill")}>Record Skill</button>
          </div>
          <section className="wf-grid">
            <div className="wf-main">
              <WfPanel title="Staffing Establishments">
                <WfTable>
                  <thead><tr><th>Department</th><th>Job Title</th><th>Authorised</th><th>Filled</th><th>Vacant</th><th>Status</th></tr></thead>
                  <tbody>{filteredEstablishments.length ? filteredEstablishments.map((r) => <tr key={r.establishmentId}><td><strong>{r.departmentName}</strong></td><td>{r.jobTitle}</td><td>{r.authorisedPosts}</td><td>{r.filledPosts}</td><td>{r.vacantPosts}</td><td><span className="wf-pill">{r.status}</span></td></tr>) : <tr><td colSpan={6} className="wf-empty">No establishment rows.</td></tr>}</tbody>
                </WfTable>
              </WfPanel>
              <WfPanel title="Ratio Analyses">
                <WfTable>
                  <thead><tr><th>Department</th><th>Group</th><th>Current</th><th>Required</th><th>Risk</th></tr></thead>
                  <tbody>{filteredRatios.length ? filteredRatios.map((r) => <tr key={r.ratioAnalysisId || r.id}><td>{r.departmentName || "Facility"}</td><td>{r.staffGroup}</td><td>{r.currentStaff}</td><td>{r.requiredStaff}</td><td><span className="wf-pill">{r.riskLevel}</span></td></tr>) : <tr><td colSpan={5} className="wf-empty">No ratio analysis generated.</td></tr>}</tbody>
                </WfTable>
              </WfPanel>
            </div>
            <aside className="wf-side">
              <WfPanel title="Overtime Approvals">
                {overtime.length ? (
                  <div className="space-y-2 text-xs">
                    {overtime.slice(0, 8).map((o) => (
                      <div key={o.id} className="flex items-center justify-between border-b pb-1">
                        <span><strong>{o.staff ? `${o.staff.firstName} ${o.staff.lastName}` : o.staffId}</strong> · {o.minutes}m</span>
                        {o.approved ? <span className="wf-pill">APPROVED</span> : <button type="button" className="px-2 py-0.5 border rounded" onClick={() => void api.patch(`/workforce-planning/overtime/${o.id}/approve`, { approved: true }).then(() => loadData())}>Approve</button>}
                      </div>
                    ))}
                  </div>
                ) : <p className="wf-note">No overtime requests.</p>}
              </WfPanel>
              <WfPanel title="Succession &amp; Demand Forecasts">
                <p className="wf-note">{succession.length} succession plans · {forecasts.length} forecasts · {skills.length} skill records</p>
              </WfPanel>
            </aside>
          </section>
        </>
      ) : null}

      {activeTab === "policy" ? (
        <section className="wf-grid">
          <div className="wf-main">
            <WfPanel title="Institutional Workforce &amp; Rest Policy Configuration">
              {policy ? (
                <form className="module-form-grid" onSubmit={savePolicyForm}>
                  <Text label="Max Shift Hours" type="number" value={String(policy.maxShiftHours ?? 12)} onChange={(v) => setPolicy((p: any) => ({ ...p, maxShiftHours: v }))} />
                  <Text label="Max Weekly Hours" type="number" value={String(policy.maxWeeklyHours ?? 48)} onChange={(v) => setPolicy((p: any) => ({ ...p, maxWeeklyHours: v }))} />
                  <Text label="Min Rest Between Shifts (hrs)" type="number" value={String(policy.minRestHoursBetweenShifts ?? 11)} onChange={(v) => setPolicy((p: any) => ({ ...p, minRestHoursBetweenShifts: v }))} />
                  <Text label="Max Consecutive Days" type="number" value={String(policy.maxConsecutiveDays ?? 6)} onChange={(v) => setPolicy((p: any) => ({ ...p, maxConsecutiveDays: v }))} />
                  <label className="wf-check"><input type="checkbox" checked={Boolean(policy.blockOverlappingShifts)} onChange={(e) => setPolicy((p: any) => ({ ...p, blockOverlappingShifts: e.target.checked }))} /> Block overlapping shifts (including cross-midnight)</label>
                  <label className="wf-check"><input type="checkbox" checked={Boolean(policy.blockShiftDuringApprovedLeave)} onChange={(e) => setPolicy((p: any) => ({ ...p, blockShiftDuringApprovedLeave: e.target.checked }))} /> Block assignment during approved leave</label>
                  <label className="wf-check"><input type="checkbox" checked={Boolean(policy.enforceCredentialForClinicalShift)} onChange={(e) => setPolicy((p: any) => ({ ...p, enforceCredentialForClinicalShift: e.target.checked }))} /> Require verified active credential for clinical shifts</label>
                  <label className="wf-check"><input type="checkbox" checked={Boolean(policy.allowSelfLeaveApproval)} onChange={(e) => setPolicy((p: any) => ({ ...p, allowSelfLeaveApproval: e.target.checked }))} /> Allow self-approval of leave requests</label>
                  <div className="module-form-field is-wide"><button type="submit" disabled={saving} className="wf-btn blue"><Settings2 size={16} /> Save Policy Rules</button></div>
                </form>
              ) : <p className="wf-note">Loading policy configuration...</p>}
            </WfPanel>

            <WfPanel title="Workforce Coverage &amp; Compliance Report">
              <div className="mb-3 flex justify-end">
                <button type="button" className="wf-btn teal" onClick={exportCsvReport}><Download size={16} /> Export CSV Report</button>
              </div>
              <WfTable>
                <thead><tr><th>Department</th><th>Headcount</th><th>Total Shifts</th><th>Filled</th><th>Unfilled</th><th>Conflicts</th></tr></thead>
                <tbody>
                  {(reports?.departmentBreakdown || []).map((r: any) => (
                    <tr key={r.departmentId}>
                      <td><strong>{r.departmentName}</strong><small>{r.type}</small></td>
                      <td>{r.activeHeadcount}/{r.headcount}</td>
                      <td>{r.totalShifts}</td>
                      <td>{r.filledShifts}</td>
                      <td>{r.unfilledShifts}</td>
                      <td>{r.conflictShifts}</td>
                    </tr>
                  ))}
                </tbody>
              </WfTable>
            </WfPanel>
          </div>

          <aside className="wf-side">
            <WfPanel title="Facility Compliance Snapshot">
              <div className="space-y-1.5 text-xs">
                <div><strong>Verified Credentials:</strong> {reports?.credentialComplianceSummary?.verifiedValid ?? 0}</div>
                <div><strong>Pending Verification:</strong> {reports?.credentialComplianceSummary?.pendingVerification ?? 0}</div>
                <div><strong>Expired Credentials:</strong> {reports?.credentialComplianceSummary?.expired ?? 0}</div>
                <div><strong>Active Clinical Privileges:</strong> {reports?.credentialComplianceSummary?.activeClinicalPrivileges ?? 0}</div>
                <div><strong>Approved Overtime:</strong> {reports?.overtimeSummary?.approvedHours ?? 0} hrs</div>
              </div>
            </WfPanel>
          </aside>
        </section>
      ) : null}

      {notice ? <div className={`wf-toast ${notice.tone}`} role="status"><div className="wf-toast-icon">{notice.tone === "error" ? <AlertTriangle size={18} /> : notice.tone === "warning" ? <Info size={18} /> : <CheckCircle2 size={18} />}</div><div className="wf-toast-content"><strong>{notice.tone === "error" ? "Action blocked" : "Workforce Update"}</strong><span>{notice.text}</span></div><button type="button" onClick={() => setNotice(null)}><X size={15} /></button></div> : null}

      {modal === "template" ? <WfModal stage="template" onStageChange={setModal} title="Create Shift Template" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitTemplate}><Text label="Template name" value={templateForm.name} onChange={(v) => setTemplateForm((f) => ({ ...f, name: v }))} required /><Select label="Department" value={templateForm.departmentId} onChange={(v) => setTemplateForm((f) => ({ ...f, departmentId: v }))} options={["", ...departments.map((d) => d.id)]} labels={Object.fromEntries(departments.map((d) => [d.id, d.name]))} /><Select label="Shift Type" value={templateForm.shiftType} onChange={(v) => setTemplateForm((f) => ({ ...f, shiftType: v }))} options={["DAY", "NIGHT", "MORNING", "AFTERNOON", "ON_CALL"]} /><Text label="Role Title" value={templateForm.roleTitle} onChange={(v) => setTemplateForm((f) => ({ ...f, roleTitle: v }))} /><Text label="Start Time (HH:mm)" value={templateForm.startTime} onChange={(v) => setTemplateForm((f) => ({ ...f, startTime: v }))} required /><Text label="End Time (HH:mm)" value={templateForm.endTime} onChange={(v) => setTemplateForm((f) => ({ ...f, endTime: v }))} required /><Text label="Break Minutes" type="number" value={templateForm.breakMinutes} onChange={(v) => setTemplateForm((f) => ({ ...f, breakMinutes: v }))} /><Text label="Required Staff" type="number" value={templateForm.requiredStaff} onChange={(v) => setTemplateForm((f) => ({ ...f, requiredStaff: v }))} required /><Text label="Days of Week (0=Sun..6=Sat)" value={templateForm.daysOfWeek} onChange={(v) => setTemplateForm((f) => ({ ...f, daysOfWeek: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Save Shift Template" /></form></WfModal> : null}

      {modal === "roster" ? <WfModal stage="roster" onStageChange={setModal} title="Create Department Roster" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitRoster}><Text label="Roster Title" value={rosterForm.title} onChange={(v) => setRosterForm((f) => ({ ...f, title: v }))} required /><Select label="Department" value={rosterForm.departmentId} onChange={(v) => setRosterForm((f) => ({ ...f, departmentId: v }))} options={["", ...departments.map((d) => d.id)]} labels={Object.fromEntries(departments.map((d) => [d.id, d.name]))} /><Text label="Period Start" type="date" value={rosterForm.periodStart} onChange={(v) => setRosterForm((f) => ({ ...f, periodStart: v }))} required /><Text label="Period End" type="date" value={rosterForm.periodEnd} onChange={(v) => setRosterForm((f) => ({ ...f, periodEnd: v }))} required /><label className="wf-check"><input type="checkbox" checked={rosterForm.autoGenerateSlots} onChange={(e) => setRosterForm((f) => ({ ...f, autoGenerateSlots: e.target.checked }))} /> Auto-generate slots from active shift templates</label><Area label="Notes" value={rosterForm.notes} onChange={(v) => setRosterForm((f) => ({ ...f, notes: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Create Draft Roster" /></form></WfModal> : null}

      {modal === "swap" ? <WfModal stage="swap" onStageChange={setModal} title="Request Shift Swap / Replacement" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitSwap}><Select label="Assigned Shift Slot" value={swapForm.sourceShiftId} onChange={(v) => setSwapForm((f) => ({ ...f, sourceShiftId: v }))} options={["", ...shifts.filter((s) => s.staffId).map((s) => s.id)]} labels={Object.fromEntries(shifts.filter((s) => s.staffId).map((s) => [s.id, `${new Date(s.shiftDate).toLocaleDateString()} ${s.shiftType} · ${s.staff?.firstName || ""} ${s.staff?.lastName || ""}`]))} /><Select label="Replacement / Target Staff" value={swapForm.targetStaffId} onChange={(v) => setSwapForm((f) => ({ ...f, targetStaffId: v }))} options={["", ...staff.filter((s) => s.employmentStatus === "ACTIVE").map((s) => s.id)]} labels={Object.fromEntries(staff.map((s) => [s.id, `${s.firstName} ${s.lastName}`]))} /><Select label="Request Type" value={swapForm.swapType} onChange={(v) => setSwapForm((f) => ({ ...f, swapType: v }))} options={["REPLACEMENT", "SWAP", "COVER"]} /><Area label="Reason" value={swapForm.reason} onChange={(v) => setSwapForm((f) => ({ ...f, reason: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Submit Swap Request" /></form></WfModal> : null}

      {modal === "oncall" ? <WfModal stage="oncall" onStageChange={setModal} title="Schedule On-Call Coverage" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitOnCall}><StaffSelect staff={staff} value={onCallForm.staffId} onChange={(v) => setOnCallForm((f) => ({ ...f, staffId: v }))} /><Select label="Department" value={onCallForm.departmentId} onChange={(v) => setOnCallForm((f) => ({ ...f, departmentId: v }))} options={["", ...departments.map((d) => d.id)]} labels={Object.fromEntries(departments.map((d) => [d.id, d.name]))} /><Select label="Escalation Tier" value={onCallForm.escalationTier} onChange={(v) => setOnCallForm((f) => ({ ...f, escalationTier: v }))} options={["PRIMARY", "BACKUP", "CONSULTANT"]} /><Text label="Start Date/Time" type="datetime-local" value={onCallForm.startTime} onChange={(v) => setOnCallForm((f) => ({ ...f, startTime: v }))} required /><Text label="End Date/Time" type="datetime-local" value={onCallForm.endTime} onChange={(v) => setOnCallForm((f) => ({ ...f, endTime: v }))} required /><Text label="Contact Phone" value={onCallForm.contactPhone} onChange={(v) => setOnCallForm((f) => ({ ...f, contactPhone: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save On-Call" /></form></WfModal> : null}

      {modal === "establishment" ? <WfModal stage="establishment" onStageChange={setModal} title="Staffing Establishment" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitEstablishment}><Text label="Department name" value={establishmentForm.departmentName} onChange={(v) => setEstablishmentForm((f) => ({ ...f, departmentName: v }))} required /><Text label="Job title" value={establishmentForm.jobTitle} onChange={(v) => setEstablishmentForm((f) => ({ ...f, jobTitle: v }))} required /><Text label="Authorised posts" type="number" value={establishmentForm.authorisedPosts} onChange={(v) => setEstablishmentForm((f) => ({ ...f, authorisedPosts: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Save Establishment" /></form></WfModal> : null}
      {modal === "ratio" ? <WfModal stage="ratio" onStageChange={setModal} title="Staffing Ratio Analysis" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitRatio}><Select label="Staff group" value={ratioForm.staffGroup} onChange={(v) => setRatioForm((f) => ({ ...f, staffGroup: v }))} options={["NURSE", "DOCTOR", "LAB", "PHARMACY", "RADIOLOGY", "SUPPORT"]} /><Text label="Patient volume" type="number" value={ratioForm.patientVolume} onChange={(v) => setRatioForm((f) => ({ ...f, patientVolume: v }))} required /><Text label="Standard ratio" type="number" value={ratioForm.standardRatio} onChange={(v) => setRatioForm((f) => ({ ...f, standardRatio: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Run Analysis" /></form></WfModal> : null}
      {modal === "succession" ? <WfModal stage="succession" onStageChange={setModal} title="Succession Plan" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitSuccession}><Text label="Key role" value={successionForm.keyRole} onChange={(v) => setSuccessionForm((f) => ({ ...f, keyRole: v }))} required /><StaffSelect staff={staff} value={successionForm.successorStaffId} onChange={(v) => setSuccessionForm((f) => ({ ...f, successorStaffId: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Plan" /></form></WfModal> : null}
      {modal === "forecast" ? <WfModal stage="forecast" onStageChange={setModal} title="Demand Forecast" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitForecast}><Text label="From date" type="date" value={forecastForm.fromDate} onChange={(v) => setForecastForm((f) => ({ ...f, fromDate: v }))} required /><Text label="To date" type="date" value={forecastForm.toDate} onChange={(v) => setForecastForm((f) => ({ ...f, toDate: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Run Forecast" /></form></WfModal> : null}
      {modal === "overtime" ? <WfModal stage="overtime" onStageChange={setModal} title="Record Overtime" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitOvertime}><StaffSelect staff={staff} value={overtimeForm.staffId} onChange={(v) => setOvertimeForm((f) => ({ ...f, staffId: v }))} /><Text label="Minutes" type="number" value={overtimeForm.minutes} onChange={(v) => setOvertimeForm((f) => ({ ...f, minutes: v }))} required /><Area label="Reason" value={overtimeForm.reason} onChange={(v) => setOvertimeForm((f) => ({ ...f, reason: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Overtime" /></form></WfModal> : null}
      {modal === "skill" ? <WfModal stage="skill" onStageChange={setModal} title="Record Staff Skill" onClose={() => setModal("")}><form className="module-form-grid" onSubmit={submitSkill}><StaffSelect staff={staff} value={skillForm.staffId} onChange={(v) => setSkillForm((f) => ({ ...f, staffId: v }))} /><Text label="Skill name" value={skillForm.skillName} onChange={(v) => setSkillForm((f) => ({ ...f, skillName: v }))} required /><Footer saving={saving} onCancel={() => setModal("")} label="Save Skill" /></form></WfModal> : null}
    </main>
  );
}

function WfPanel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="wf-panel"><div className="wf-panel-title"><h2>{title}</h2></div>{children}</section>;
}

function WfTable({ children }: { children: ReactNode }) {
  return <div className="wf-table-wrap"><table className="wf-table">{children}</table></div>;
}

const WORKFORCE_STAGES = [
  { key: "template", title: "Shift Template", subtitle: "Standard pattern" },
  { key: "roster", title: "Dept Roster", subtitle: "Schedule draft" },
  { key: "swap", title: "Shift Swap", subtitle: "Cover / replace" },
  { key: "oncall", title: "On-Call Rota", subtitle: "Escalation tier" },
  { key: "establishment", title: "Establishment", subtitle: "Authorised posts" },
  { key: "ratio", title: "Staffing Ratio", subtitle: "Workload check" },
  { key: "forecast", title: "Demand Forecast", subtitle: "Patient load" },
  { key: "succession", title: "Succession Plan", subtitle: "Key role backup" },
  { key: "overtime", title: "Overtime Log", subtitle: "Extra hours" },
  { key: "skill", title: "Staff Skill", subtitle: "Competency tag" },
] as const;

type WorkforceModalKey = (typeof WORKFORCE_STAGES)[number]["key"];

function WfModal({
  stage,
  onStageChange,
  title,
  onClose,
  children,
}: {
  stage: WorkforceModalKey;
  onStageChange: (next: WorkforceModalKey) => void;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Workforce Planning"
      moduleSubtitle="Rosters, staffing ratios & succession"
      stages={WORKFORCE_STAGES}
      activeStage={stage}
      onStageChange={onStageChange}
      heading={title}
      banner={{
        label: "WORKFORCE PLANNING",
        title,
        line: "Aligned with facility establishment & safe staffing ratios.",
        chip: "PLANNING",
        chipTone: "mid",
      }}
      hideFooter
    >
      {children}
    </StagedFormModal>
  );
}

function StaffSelect({ staff, value, onChange }: { staff: any[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="module-form-field is-wide">
      <label className="form-label">Staff member</label>
      <select className="module-form-input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select staff member</option>
        {staff.map((row) => <option value={row.id} key={row.id}>{[row.firstName, row.lastName].filter(Boolean).join(" ")} - {row.jobTitle || row.staffNumber || row.id}</option>)}
      </select>
    </div>
  );
}

function Text({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <div className="module-form-field"><label className="form-label">{label}</label><input className="module-form-input" type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} /></div>;
}

function Area({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <div className="module-form-field is-wide"><label className="form-label">{label}</label><textarea className="module-form-input" value={value} onChange={(e) => onChange(e.target.value)} /></div>;
}

function Select({ label, value, onChange, options, labels = {} }: { label: string; value: string; onChange: (value: string) => void; options: string[]; labels?: Record<string, string> }) {
  return (
    <div className="module-form-field">
      <label className="form-label">{label}</label>
      <select className="module-form-input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => <option value={option} key={option}>{option ? labels[option] || option.replaceAll("_", " ") : "None"}</option>)}
      </select>
    </div>
  );
}

function Footer({ saving, onCancel, label }: { saving: boolean; onCancel: () => void; label: string }) {
  return <div className="module-form-footer"><button type="button" className="form-btn form-btn-cancel" onClick={onCancel}>Cancel</button><button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>{saving ? "Saving..." : label}</button></div>;
}
