import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
const useRouter = () => ({
  push: (path: string) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hmis:navigate", { detail: { path } }));
    }
  },
});
import {
  AlertTriangle,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  FileWarning,
  FileUp,
  KeyRound,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  UserPlus,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { hmisPrompt } from "../components/workspace/ConfirmDialogProvider";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";
import { StagedFormModal } from "../components/workspace/StagedFormModal";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";

const today = new Date().toISOString().slice(0, 10);
const DEFAULT_JOB_CATEGORIES = ["CLINICAL", "NURSING", "PHARMACY", "LAB", "ADMIN", "SUPPORT"];
const money = (value: unknown) =>
  `KES ${Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
const daysBetween = (start?: string, end?: string) => {
  const a = start ? new Date(start) : null;
  const b = end ? new Date(end) : null;
  if (!a || !b || Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.max(1, Math.ceil((b.getTime() - a.getTime()) / 86400000) + 1);
};
const staffName = (staff: any) =>
  [staff?.firstName, staff?.lastName].filter(Boolean).join(" ") ||
  staff?.staffName ||
  staff?.staffId ||
  "Staff";
const selectedTitle = (row: any) => {
  if (!row) return "No record selected";
  if (row.firstName || row.lastName || row.staffName || row.staffId) return staffName(row);
  return row.title || row.privilegeName || row.regulatoryBody || row.recordType || "Selected record";
};
const fmtDate = (value?: string) => {
  if (!value) return "-";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "-" : parsed.toLocaleDateString();
};

const unwrapRows = (value: any): any[] => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  for (const candidate of [data?.items, data?.rows, data?.results, data?.staff, data?.records, data?.data]) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
};

const unwrapObject = (value: any): any => {
  const data = value?.data ?? value;
  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
};

const configuredJobCategories = (snapshot: any): string[] => {
  const root = unwrapObject(snapshot);
  const values = { ...(root.fullSetupPrefill || {}), ...(root.fullSetupValues || {}), ...root };
  const rawCandidates = [
    values.jobCategories,
    values.jobCategoryCatalogue,
    values.staffCategories,
    values.staffCategoryCatalogue,
    values.rolesCatalogue,
  ];
  const parsed = rawCandidates
    .flatMap((raw) => (Array.isArray(raw) ? raw : String(raw || "").split(/[\n,|]/)))
    .map((item) => String(item).trim())
    .filter(Boolean);
  return Array.from(new Set([...parsed, ...DEFAULT_JOB_CATEGORIES]));
};

const emptyEmployee = {
  firstName: "",
  lastName: "",
  gender: "UNKNOWN",
  dateOfBirth: "",
  idNumber: "",
  phone: "",
  email: "",
  staffNumber: "",
  jobTitle: "",
  jobCategory: "CLINICAL",
  departmentId: "",
  contractType: "FULL_TIME",
  hireDate: today,
  contractEndDate: "",
  basicSalary: "",
  bankName: "",
  bankAccount: "",
  professionalRegNumber: "",
  regExpiryDate: "",
  photoUrl: "",
  nextOfKinName: "",
  nextOfKinPhone: "",
  education: "",
};
const emptyRegistration = {
  staffId: "",
  board: "KMPDB",
  credentialType: "PRACTICE_LICENSE",
  professionalRegNumber: "",
  issueDate: today,
  expiryDate: today,
  certificateUrl: "",
  notes: "",
  isPrimary: true,
};
const emptyPrivilege = {
  staffId: "",
  departmentId: "",
  privilegeCode: "",
  privilegeName: "",
  category: "PROCEDURE",
  privilegeLevel: "INDEPENDENT",
  scope: "",
  requiredCredentialId: "",
  validUntil: "",
  notes: "",
};
const emptyAssignment = {
  staffId: "",
  departmentId: "",
  roleTitle: "",
  assignmentType: "PRIMARY",
  effectiveFrom: today,
  effectiveTo: "",
  notes: "",
};
const emptyLeave = {
  staffId: "",
  leaveType: "ANNUAL",
  startDate: today,
  endDate: today,
  reason: "",
  medicalCertificateUrl: "",
};
const emptyDiscipline = {
  staffId: "",
  incidentDate: today,
  category: "CONDUCT",
  severity: "STANDARD",
  description: "",
  step: "VERBAL_WARNING",
  documentUrl: "",
  hearingDate: "",
  outcome: "",
  sanction: "",
};
const emptyAppraisal = {
  staffId: "",
  reviewPeriod: `${new Date().getFullYear()} Annual`,
  reviewDate: today,
  selfEvaluation: "",
  managerEvaluation: "",
  rating: "MEETS_EXPECTATIONS",
  meetingDate: "",
  goals: "",
  developmentNeeds: "",
  signedByStaff: false,
  signedByManager: false,
};
const emptyLifecycle = {
  staffId: "",
  eventType: "PROBATION_REVIEW",
  effectiveDate: today,
  title: "",
  notes: "",
  newDepartment: "",
  salaryAmount: "",
  clearanceStatus: "PENDING",
};

export default function HRDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"directory" | "credentials" | "operations">("directory");
  const { inWorkspace } = useWorkspaceShell();

  useWorkspaceSectionSync<"directory" | "credentials" | "operations">({
    moduleId: 16,
    validTabs: ["directory", "credentials", "operations"],
    onTab: (next) => {
      setModal("");
      setActiveTab(next);
    },
    onOverview: () => {
      setModal("");
      setActiveTab("directory");
    },
    onAction: (action) => {
      const valid = [
        "employee",
        "registration",
        "privilege",
        "assignment",
        "leave",
        "discipline",
        "appraisal",
        "lifecycle",
        "clock",
      ] as const;
      const matched = valid.find((k) => k === action);
      if (matched) setModal(matched);
    },
  });
  const [dashboard, setDashboard] = useState<any>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [credentialAlerts, setCredentialAlerts] = useState<any[]>([]);
  const [credentialQueue, setCredentialQueue] = useState<any[]>([]);
  const [clinicalPrivileges, setClinicalPrivileges] = useState<any[]>([]);
  const [tenantUsers, setTenantUsers] = useState<any[]>([]);
  const [jobCategories, setJobCategories] = useState<string[]>(DEFAULT_JOB_CATEGORIES);
  const [departments, setDepartments] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [selected, setSelected] = useState<any>(null);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [linkUserId, setLinkUserId] = useState("");
  const [privCheckResult, setPrivCheckResult] = useState<any>(null);
  const [privCheckForm, setPrivCheckForm] = useState({ staffId: "", privilegeCode: "", departmentId: "" });

  const [modal, setModal] = useState<
    | "employee"
    | "registration"
    | "privilege"
    | "assignment"
    | "leave"
    | "discipline"
    | "appraisal"
    | "lifecycle"
    | "clock"
    | ""
  >("");
  const [employeeForm, setEmployeeForm] = useState(emptyEmployee);
  const [registrationForm, setRegistrationForm] = useState(emptyRegistration);
  const [privilegeForm, setPrivilegeForm] = useState(emptyPrivilege);
  const [assignmentForm, setAssignmentForm] = useState(emptyAssignment);
  const [leaveForm, setLeaveForm] = useState(emptyLeave);
  const [disciplineForm, setDisciplineForm] = useState(emptyDiscipline);
  const [appraisalForm, setAppraisalForm] = useState(emptyAppraisal);
  const [lifecycleForm, setLifecycleForm] = useState(emptyLifecycle);
  const [clockStaffId, setClockStaffId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "error"; text: string } | null>(null);
  const [sourceErrors, setSourceErrors] = useState<string[]>([]);

  const showNotice = (text: string, tone: "success" | "warning" | "error" = "success") => {
    setNotice({ text, tone });
    if (typeof window !== "undefined") {
      window.setTimeout(() => setNotice(null), tone === "success" ? 2800 : 4500);
    }
  };

  const loadProfile = async (staffId: string) => {
    if (!staffId) return;
    try {
      const res = await api.get(`/staff/${staffId}/profile`);
      setSelectedProfile(res.data || null);
      setLinkUserId(res.data?.account?.id || "");
    } catch {
      setSelectedProfile(null);
    }
  };

  const loadData = async () => {
    setLoading(true);
    const sources: Array<[string, Promise<any>]> = [
      ["dashboard", api.get("/hr/dashboard/summary")],
      ["staff", api.get("/staff")],
      ["attendance", api.get("/hr/attendance")],
      ["leave", api.get("/hr/leaves")],
      ["HR records", api.get("/hr/records", { params: { limit: 1500 } })],
      ["registration alerts", api.get("/hr/credentials/expiry-alerts", { params: { days: 90 } })],
      ["setup categories", api.get("/facilities/current/setup-snapshot")],
      ["departments", api.get("/staff/departments")],
      ["credential queue", api.get("/staff/credentials/queue").catch(() => ({ data: [] }))],
      ["clinical privileges", api.get("/staff/privileges").catch(() => ({ data: [] }))],
      ["leave balances", api.get("/hr/leave/balances").catch(() => ({ data: [] }))],
      ["tenant accounts", api.get("/tenant-users").catch(() => ({ data: [] }))],
    ];
    const results = await Promise.allSettled(sources.map(([, request]) => request));
    const failed: string[] = [];
    const value = (index: number) => {
      const result = results[index];
      if (result.status === "fulfilled") return result.value;
      const status = result.reason?.response?.status;
      if (index < 8) failed.push(`${sources[index][0]}${status ? ` (${status})` : ""}`);
      return null;
    };
    const dashRes = value(0);
    const staffRes = value(1);
    const attRes = value(2);
    const leaveRes = value(3);
    const recordsRes = value(4);
    const credentialRes = value(5);
    const setupRes = value(6);
    const departmentsRes = value(7);
    const queueRes = value(8);
    const privRes = value(9);
    const balRes = value(10);
    const usersRes = value(11);

    if (dashRes) setDashboard(unwrapObject(dashRes.data));
    if (staffRes) setStaff(unwrapRows(staffRes.data));
    if (attRes) setAttendance(unwrapRows(attRes.data));
    if (leaveRes) setLeaves(unwrapRows(leaveRes.data));
    if (recordsRes) setRecords(unwrapRows(recordsRes.data));
    if (credentialRes) setCredentialAlerts(unwrapRows(credentialRes.data));
    if (setupRes) setJobCategories(configuredJobCategories(setupRes.data));
    if (departmentsRes) setDepartments(unwrapRows(departmentsRes.data));
    if (queueRes) setCredentialQueue(unwrapRows(queueRes.data));
    if (privRes) setClinicalPrivileges(unwrapRows(privRes.data));
    if (balRes) setLeaveBalances(unwrapRows(balRes.data));
    if (usersRes) setTenantUsers(unwrapRows(usersRes.data));
    setSourceErrors(failed);
    if (failed.length) {
      showNotice(
        `${failed.length} HR data source${failed.length === 1 ? "" : "s"} could not be loaded: ${failed.join(", ")}.`,
        "warning",
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  useLiveRefresh(() => loadData(), { intervalMs: 60000 });

  const recordsByType = useMemo(() => {
    return records.reduce<Record<string, any[]>>((acc, row) => {
      const key = String(row.recordType || "general");
      acc[key] = acc[key] || [];
      acc[key].push(row);
      return acc;
    }, {});
  }, [records]);

  const deptNameById = useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments],
  );

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((row) => {
      const hay = [
        staffName(row),
        row.staffNumber,
        row.jobTitle,
        row.jobCategory,
        row.phone,
        row.email,
        row.professionalRegNumber,
      ]
        .join(" ")
        .toLowerCase();
      const status = String(row.employmentStatus || row.status || "ACTIVE");
      return (
        (!q || hay.includes(q)) &&
        (statusFilter === "ALL" || status === statusFilter) &&
        (deptFilter === "ALL" || row.departmentId === deptFilter)
      );
    });
  }, [staff, search, statusFilter, deptFilter]);

  const pendingLeave = leaves.filter((row) => row.status === "PENDING");
  const openDiscipline = (recordsByType.disciplinary_case || []).filter((row) => row.status !== "CLOSED");
  const appraisalOpen = (recordsByType.performance_appraisal || []).filter((row) => row.status !== "SIGNED");
  const lifecycleEvents = recordsByType.lifecycle_event || [];
  const pendingCredCount = credentialQueue.filter((c) =>
    ["DRAFT", "SUBMITTED", "PENDING_VERIFICATION"].includes(c.verificationStatus),
  ).length;
  const clinicalRisk = credentialAlerts.filter((row) => Number(row.daysLeft ?? 999) <= 30).length;

  const stats = [
    { label: "Total Staff", value: dashboard?.totalStaff ?? staff.length, color: "#2563eb", icon: <Users size={20} /> },
    { label: "Active Staff", value: dashboard?.activeStaffCount ?? staff.filter((row) => row.employmentStatus === "ACTIVE").length, color: "#16a34a", icon: <BriefcaseBusiness size={20} /> },
    { label: "Pending Leave", value: pendingLeave.length, color: "#d97706", icon: <CalendarDays size={20} /> },
    { label: "Pending Verify", value: pendingCredCount, color: "#7c3aed", icon: <ShieldCheck size={20} /> },
    { label: "Registration Risk", value: clinicalRisk, color: "#dc2626", icon: <AlertTriangle size={20} /> },
    { label: "Open Cases", value: openDiscipline.length, color: "#b91c1c", icon: <FileWarning size={20} /> },
  ];

  const saveRecord = async (recordType: string, payload: any, success: string, reset?: () => void) => {
    setSaving(true);
    try {
      await api.post("/hr/records", {
        recordType,
        title: payload.title,
        staffId: payload.staffId,
        status: payload.status || "ACTIVE",
        effectiveDate: payload.effectiveDate || payload.reviewDate || payload.incidentDate || today,
        tags: payload.tags || [],
        data: payload,
      });
      reset?.();
      setModal("");
      showNotice(success);
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Save failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const saveEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const staffPayload: any = {
        firstName: employeeForm.firstName,
        lastName: employeeForm.lastName,
        gender: employeeForm.gender,
        dateOfBirth: employeeForm.dateOfBirth || undefined,
        idNumber: employeeForm.idNumber || undefined,
        phone: employeeForm.phone || undefined,
        email: employeeForm.email || undefined,
        staffNumber: employeeForm.staffNumber || undefined,
        jobTitle: employeeForm.jobTitle,
        jobCategory: employeeForm.jobCategory,
        departmentId: employeeForm.departmentId || undefined,
        contractType: employeeForm.contractType,
        hireDate: employeeForm.hireDate || today,
        contractEndDate: employeeForm.contractEndDate || undefined,
        basicSalary: Number(employeeForm.basicSalary || 0),
        bankName: employeeForm.bankName || undefined,
        bankAccount: employeeForm.bankAccount || undefined,
        professionalRegNumber: employeeForm.professionalRegNumber || undefined,
        licenseNumber: employeeForm.professionalRegNumber || undefined,
        regExpiryDate: employeeForm.regExpiryDate || undefined,
        photoUrl: employeeForm.photoUrl || undefined,
        employmentStatus: "ACTIVE",
        status: "ACTIVE",
      };
      const created = await api.post("/staff", {
        data: staffPayload,
        roleTitle: employeeForm.jobTitle,
        departmentId: employeeForm.departmentId || undefined,
      });
      await api.post("/hr/records", {
        recordType: "lifecycle_event",
        title: "Employee profile created",
        staffId: created.data?.id,
        status: "ACTIVE",
        effectiveDate: employeeForm.hireDate,
        tags: ["onboarding", "profile"],
        data: {
          eventType: "ONBOARDING",
          nextOfKinName: employeeForm.nextOfKinName,
          nextOfKinPhone: employeeForm.nextOfKinPhone,
          education: employeeForm.education,
          contractType: employeeForm.contractType,
          bankName: employeeForm.bankName,
          photoUrl: employeeForm.photoUrl.trim() || undefined,
        },
      });
      setEmployeeForm(emptyEmployee);
      setModal("");
      showNotice("Employee profile and onboarding record saved.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Employee could not be saved."), "error");
    } finally {
      setSaving(false);
    }
  };

  const saveRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post(`/staff/${registrationForm.staffId}/credentials`, {
        credentialType: registrationForm.credentialType,
        regulatoryBody: registrationForm.board,
        licenseNumber: registrationForm.professionalRegNumber,
        issueDate: registrationForm.issueDate || undefined,
        expiryDate: registrationForm.expiryDate,
        documentUrl: registrationForm.certificateUrl || undefined,
        notes: registrationForm.notes || undefined,
        isPrimary: registrationForm.isPrimary,
      });
      setRegistrationForm(emptyRegistration);
      setModal("");
      showNotice("Credential submitted to verification queue (unverified until reviewed).");
      await loadData();
      if (selected?.id) void loadProfile(selected.id);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Credential submission failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const savePrivilege = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post(`/staff/${privilegeForm.staffId}/privileges`, {
        departmentId: privilegeForm.departmentId || undefined,
        privilegeCode: privilegeForm.privilegeCode,
        privilegeName: privilegeForm.privilegeName,
        category: privilegeForm.category,
        privilegeLevel: privilegeForm.privilegeLevel,
        scope: privilegeForm.scope || undefined,
        requiredCredentialId: privilegeForm.requiredCredentialId || undefined,
        validUntil: privilegeForm.validUntil || undefined,
        notes: privilegeForm.notes || undefined,
      });
      setPrivilegeForm(emptyPrivilege);
      setModal("");
      showNotice("Clinical privilege requested (pending formal review).");
      await loadData();
      if (selected?.id) void loadProfile(selected.id);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Privilege request failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const saveAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post(`/staff/${assignmentForm.staffId}/assignments`, {
        departmentId: assignmentForm.departmentId,
        roleTitle: assignmentForm.roleTitle || undefined,
        assignmentType: assignmentForm.assignmentType,
        effectiveFrom: assignmentForm.effectiveFrom || undefined,
        effectiveTo: assignmentForm.effectiveTo || undefined,
        notes: assignmentForm.notes || undefined,
      });
      setAssignmentForm(emptyAssignment);
      setModal("");
      showNotice("Department assignment / transfer saved.");
      await loadData();
      if (selected?.id) void loadProfile(selected.id);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Department assignment failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleStaffStatusChange = async (staffId: string, employmentStatus: string, disableAccount = false) => {
    try {
      const res = await api.patch(`/staff/${staffId}/status`, {
        employmentStatus,
        reason: `Updated to ${employmentStatus}`,
        disableAccount,
      });
      const flagged = res.data?.flaggedShiftsCount || 0;
      showNotice(
        `Staff marked ${employmentStatus}.${flagged ? ` ${flagged} future shift(s) flagged for replacement coverage.` : ""}`,
        flagged ? "warning" : "success",
      );
      await loadData();
      void loadProfile(staffId);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Status update failed."), "error");
    }
  };

  const handleLinkAccount = async (staffId: string) => {
    if (!linkUserId) return;
    try {
      await api.post(`/staff/${staffId}/link-account`, { tenantUserId: linkUserId });
      showNotice("Login account linked cleanly (RBAC roles & clinical privileges remain separate).");
      await loadData();
      void loadProfile(staffId);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Account linkage failed."), "error");
    }
  };

  const handleUnlinkAccount = async (staffId: string) => {
    try {
      await api.post(`/staff/${staffId}/unlink-account`, {});
      setLinkUserId("");
      showNotice("Login account unlinked; staff clinical history preserved.");
      await loadData();
      void loadProfile(staffId);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Unlink failed."), "error");
    }
  };

  const handleToggleAccountStatus = async (staffId: string, status: string) => {
    try {
      await api.patch(`/staff/${staffId}/account-status`, { status });
      showNotice(`Login account marked ${status} without removing staff profile or history.`);
      await loadData();
      void loadProfile(staffId);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Account status change failed."), "error");
    }
  };

  const verifyCredentialDecision = async (credId: string, decision: "VERIFIED" | "REJECTED" | "REVOKED") => {
    try {
      const reason =
        decision === "VERIFIED"
          ? undefined
          : ((typeof window !== "undefined" ? await hmisPrompt(`Reason to ${decision.toLowerCase()} credential:`, "", { title: "Credential Decision" }) : "Failed review") || "Verification rejected");
      await api.patch(`/staff/credentials/${credId}/verify`, { decision, rejectionReason: reason });
      showNotice(`Credential marked ${decision}.`);
      await loadData();
      if (selected?.id) void loadProfile(selected.id);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Credential decision failed."), "error");
    }
  };

  const reviewPrivilegeDecision = async (privId: string, decision: "ACTIVE" | "SUSPENDED" | "REVOKED") => {
    try {
      const reason =
        decision === "ACTIVE"
          ? undefined
          : ((typeof window !== "undefined" ? await hmisPrompt(`Reason to ${decision.toLowerCase()} privilege:`, "", { title: "Privilege Decision" }) : "Governance action") || "Governance review");
      await api.patch(`/staff/privileges/${privId}/review`, { decision, reason });
      showNotice(`Clinical privilege marked ${decision}.`);
      await loadData();
      if (selected?.id) void loadProfile(selected.id);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Privilege review failed."), "error");
    }
  };

  const runPrivilegeCheck = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const res = await api.post("/staff/privileges/check", privCheckForm);
      setPrivCheckResult(res.data || null);
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Check failed."), "error");
    }
  };

  const saveLeave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const created = await api.post("/hr/leave/request", {
        staffId: leaveForm.staffId,
        leaveType: leaveForm.leaveType,
        startDate: leaveForm.startDate,
        endDate: leaveForm.endDate,
        reason: leaveForm.reason,
        documentUrl: leaveForm.medicalCertificateUrl || undefined,
      });
      const overlaps = created.data?.overlappingShifts?.length || 0;
      setLeaveForm(emptyLeave);
      setModal("");
      showNotice(
        `Leave request submitted.${overlaps ? ` Warning: ${overlaps} scheduled shift(s) overlap and will need cover if approved.` : ""}`,
        overlaps ? "warning" : "success",
      );
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Leave request failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const updateLeave = async (id: string, status: string) => {
    try {
      const res = await api.patch(`/hr/leave/${id}/status`, { status });
      const conflicts = res.data?.flaggedShiftConflicts?.length || 0;
      showNotice(
        `Leave marked ${status.toLowerCase()}.${conflicts ? ` ${conflicts} published/assigned shift(s) flagged for coverage replacement!` : ""}`,
        conflicts ? "warning" : "success",
      );
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Leave update failed."), "error");
    }
  };

  const saveDiscipline = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const bypassWarning = disciplineForm.severity === "GROSS_MISCONDUCT";
    void saveRecord(
      "disciplinary_case",
      {
        ...disciplineForm,
        title: `${disciplineForm.category} disciplinary case`,
        status: disciplineForm.hearingDate ? "HEARING_SCHEDULED" : "OPEN",
        effectiveDate: disciplineForm.incidentDate,
        proceduralCheck:
          disciplineForm.step === "WRITTEN_WARNING" && !bypassWarning
            ? "Confirm verbal warning was documented first."
            : "Compliant",
        tags: ["discipline", disciplineForm.category, disciplineForm.severity],
      },
      "Disciplinary case saved.",
      () => setDisciplineForm(emptyDiscipline),
    );
  };

  const saveAppraisal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void saveRecord(
      "performance_appraisal",
      {
        ...appraisalForm,
        title: `${appraisalForm.reviewPeriod} appraisal`,
        status: appraisalForm.signedByStaff && appraisalForm.signedByManager ? "SIGNED" : "IN_PROGRESS",
        effectiveDate: appraisalForm.reviewDate,
        triggersPip: appraisalForm.rating === "BELOW_EXPECTATIONS",
        meritIncrementEligible: appraisalForm.rating === "OUTSTANDING",
        tags: ["appraisal", appraisalForm.rating],
      },
      "Performance appraisal saved.",
      () => setAppraisalForm(emptyAppraisal),
    );
  };

  const saveLifecycle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const isExit = lifecycleForm.eventType === "EXIT_PROCESS";
    await saveRecord(
      isExit ? "exit_clearance" : "lifecycle_event",
      {
        ...lifecycleForm,
        title: lifecycleForm.title || lifecycleForm.eventType.replaceAll("_", " "),
        status: isExit ? lifecycleForm.clearanceStatus : "RECORDED",
        tags: ["lifecycle", lifecycleForm.eventType],
      },
      isExit ? "Exit clearance record saved." : "Lifecycle event saved.",
      () => setLifecycleForm(emptyLifecycle),
    );
  };

  const clockIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post("/hr/attendance/clock-in", { staffId: clockStaffId });
      setClockStaffId("");
      setModal("");
      showNotice("Clock-in recorded.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Clock-in failed."), "error");
    } finally {
      setSaving(false);
    }
  };

  const clockOut = async (id: string) => {
    try {
      await api.patch(`/hr/attendance/${id}/clock-out`);
      showNotice("Clock-out recorded.");
      await loadData();
    } catch (err: any) {
      showNotice(String(err?.response?.data?.message || err?.message || "Clock-out failed."), "error");
    }
  };

  return (
    <main className="hr-page">
      <header className="hr-header">
        <div>
          <h1>Human Resources &amp; Staff Governance</h1>
          <p>
            Staff directory, department transfers, login account linkage, professional credential verification,
            clinical privileges, leave governance, and attendance separation.
          </p>
        </div>
        <div className="hr-actions">
          <button className="hr-btn ghost" type="button" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw size={17} /> Refresh
          </button>
          <button className="hr-btn green" type="button" onClick={() => setModal("employee")}>
            <UserPlus size={17} /> New Staff
          </button>
          <button className="hr-btn blue" type="button" onClick={() => setModal("registration")}>
            <ShieldCheck size={17} /> Add Credential
          </button>
          <button className="hr-btn purple" type="button" onClick={() => setModal("privilege")}>
            <KeyRound size={17} /> Clinical Privilege
          </button>
          <button className="hr-btn ghost" type="button" onClick={() => router.push("/payroll")}>
            <WalletCards size={17} /> Payroll
          </button>
        </div>
      </header>

      {!inWorkspace ? (
        <div className="flex flex-wrap gap-2 mb-4">
          <button type="button" className={`hr-btn ${activeTab === "directory" ? "blue" : "ghost"}`} onClick={() => setActiveTab("directory")}>
            Staff Directory &amp; Profiles
          </button>
          <button type="button" className={`hr-btn ${activeTab === "credentials" ? "blue" : "ghost"}`} onClick={() => setActiveTab("credentials")}>
            Credentials &amp; Clinical Privileges ({pendingCredCount})
          </button>
          <button type="button" className={`hr-btn ${activeTab === "operations" ? "blue" : "ghost"}`} onClick={() => setActiveTab("operations")}>
            Leave, Attendance &amp; HR Cases ({pendingLeave.length})
          </button>
        </div>
      ) : null}

      <section className="hr-stats">
        {stats.map((stat) => (
          <article className="hr-stat" style={{ borderLeftColor: stat.color }} key={stat.label}>
            <div>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
            <i style={{ color: stat.color }}>{stat.icon}</i>
          </article>
        ))}
      </section>

      <ChartRow>
        <DonutChartCard
          title="Workforce Status Breakdown"
          subtitle="Employment status across all staff profiles"
          centerLabel="Staff"
          data={Object.entries(
            staff.reduce<Record<string, number>>((acc, s) => {
              const st = String(s.employmentStatus || s.status || "ACTIVE").toUpperCase();
              acc[st] = (acc[st] || 0) + 1;
              return acc;
            }, {}),
          ).map(([label, value]) => ({
            label: label.replace(/_/g, " "),
            value,
            color:
              label === "ACTIVE"
                ? "#16a34a"
                : label === "ON_LEAVE" || label === "PROBATION"
                  ? "#f59e0b"
                  : label === "SUSPENDED" || label === "TERMINATED"
                    ? "#dc2626"
                    : "#2563eb",
          }))}
        />
        <BarChartCard
          title="Headcount by Department"
          subtitle="Staff distribution across hospital departments"
          data={Object.entries(
            staff.reduce<Record<string, number>>((acc, s) => {
              const deptName =
                s.department?.name ||
                departments.find((d) => d.id === s.departmentId)?.name ||
                s.departmentName ||
                "Unassigned";
              acc[deptName] = (acc[deptName] || 0) + 1;
              return acc;
            }, {}),
          )
            .sort((a, b) => b[1] - a[1])
            .map(([label, value], idx) => ({
              label,
              value,
              color: ["#059669", "#2563eb", "#7c3aed", "#0d9488", "#f59e0b", "#ea580c"][idx % 6],
            }))}
        />
      </ChartRow>

      {sourceErrors.length ? (
        <div className="hr-source-warning" role="status">
          <AlertTriangle size={16} /> Some HR data may be incomplete ({sourceErrors.join(", ")}).
        </div>
      ) : null}

      {activeTab === "directory" ? (
        <>
          <section className="hr-filter-panel">
            <label className="hr-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search staff, number, role, phone, registration..."
              />
            </label>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="ALL">All status</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="INACTIVE">Inactive</option>
              <option value="TERMINATED">Terminated</option>
            </select>
            <select value={deptFilter} onChange={(event) => setDeptFilter(event.target.value)}>
              <option value="ALL">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <button type="button" onClick={() => setModal("assignment")}>Department Transfer</button>
            <button type="button" onClick={() => setModal("leave")}>Leave Request</button>
          </section>

          <section className="hr-grid">
            <div className="hr-main">
              <HrPanel title="Hospital Staff Directory">
                <HrTable>
                  <thead>
                    <tr>
                      <th>Staff</th>
                      <th>Role &amp; Department</th>
                      <th>Account Link</th>
                      <th>Registration</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.length ? (
                      filteredStaff.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() => {
                            setSelected(row);
                            void loadProfile(row.id);
                          }}
                        >
                          <td>
                            <strong>{staffName(row)}</strong>
                            <small>{row.staffNumber || row.id}</small>
                          </td>
                          <td>
                            {row.jobTitle || "-"} · {deptNameById.get(row.departmentId) || "-"}
                            <small>{row.jobCategory || "-"} · {row.contractType || "FULL_TIME"}</small>
                          </td>
                          <td>
                            <span className="hr-pill">{row.tenantUserId ? "LINKED" : "UNLINKED"}</span>
                            <small>{row.email || "-"}</small>
                          </td>
                          <td>
                            {row.professionalRegNumber || row.licenseNumber || "-"}
                            <small>{fmtDate(row.regExpiryDate)}</small>
                          </td>
                          <td>
                            <span className="hr-pill">{row.employmentStatus || row.status || "ACTIVE"}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="hr-empty">
                          No staff profiles found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </HrTable>
              </HrPanel>
            </div>

            <aside className="hr-side">
              <section className="hr-selected">
                <span>Staff Profile Workspace</span>
                <h2>{selectedTitle(selected)}</h2>
                <dl>
                  <div><dt>Employment</dt><dd>{selected?.employmentStatus || "-"}</dd></div>
                  <div><dt>Department</dt><dd>{selectedProfile?.department?.name || deptNameById.get(selected?.departmentId) || "-"}</dd></div>
                  <div><dt>Account</dt><dd>{selectedProfile?.account ? `${selectedProfile.account.email} (${selectedProfile.account.status})` : "No linked user"}</dd></div>
                </dl>

                {selected?.id ? (
                  <div className="mt-3 space-y-3 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      {["ACTIVE", "ON_LEAVE", "SUSPENDED", "INACTIVE", "TERMINATED"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          className="px-2 py-1 rounded border bg-white hover:bg-slate-100"
                          onClick={() => void handleStaffStatusChange(selected.id, st, st === "TERMINATED" || st === "SUSPENDED")}
                        >
                          Set {st}
                        </button>
                      ))}
                    </div>

                    <div className="p-2 border rounded bg-white space-y-1.5">
                      <strong>Login Account Linkage (Separate from Clinical Privileges)</strong>
                      <div className="flex gap-1">
                        <select className="module-form-input text-xs" value={linkUserId} onChange={(e) => setLinkUserId(e.target.value)}>
                          <option value="">Select login user account</option>
                          {tenantUsers.map((u) => (
                            <option key={u.id} value={u.id}>{u.email} ({u.role?.name || u.status})</option>
                          ))}
                        </select>
                        <button type="button" className="px-2 py-1 rounded bg-blue-600 text-white" onClick={() => void handleLinkAccount(selected.id)}>
                          Link
                        </button>
                      </div>
                      {selectedProfile?.account ? (
                        <div className="flex flex-wrap gap-1">
                          <button type="button" className="px-2 py-0.5 border rounded" onClick={() => void handleToggleAccountStatus(selected.id, selectedProfile.account.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE")}>
                            {selectedProfile.account.status === "ACTIVE" ? "Disable Login" : "Enable Login"}
                          </button>
                          <button type="button" className="px-2 py-0.5 border rounded text-red-700" onClick={() => void handleUnlinkAccount(selected.id)}>
                            Unlink
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {selectedProfile ? (
                      <div className="p-2 border rounded bg-white space-y-1">
                        <strong>Memberships ({selectedProfile.assignments?.length || 0}) · Credentials ({selectedProfile.credentials?.length || 0}) · Privileges ({selectedProfile.clinicalPrivileges?.length || 0})</strong>
                        {(selectedProfile.assignments || []).slice(0, 3).map((a: any) => (
                          <div key={a.id} className="text-slate-600">
                            {a.assignmentType}: {a.department?.name || a.departmentId} ({a.isActive === false ? "Ended" : "Active"})
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>

              <HrPanel title="Expiry Watchlist">
                {credentialAlerts.length ? (
                  <div className="hr-list">
                    {credentialAlerts.slice(0, 7).map((row) => (
                      <button key={row.id} type="button" onClick={() => setSelected(row)}>
                        <span>
                          <strong>{row.staffName || row.title}</strong>
                          <small>{row.board || "Board"} · expires {fmtDate(row.expiryDate)}</small>
                        </span>
                        <b>{row.daysLeft}d</b>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="hr-note">No expiry alerts within configured window.</p>
                )}
              </HrPanel>
            </aside>
          </section>
        </>
      ) : null}

      {activeTab === "credentials" ? (
        <section className="hr-grid">
          <div className="hr-main">
            <HrPanel title="Professional Credential Verification Queue">
              <HrTable>
                <thead>
                  <tr>
                    <th>Clinician</th>
                    <th>Regulatory Body &amp; License</th>
                    <th>Expiry</th>
                    <th>Status</th>
                    <th>Verify / Review</th>
                  </tr>
                </thead>
                <tbody>
                  {credentialQueue.length ? (
                    credentialQueue.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{staffName(c.staff)}</strong>
                          <small>{c.staff?.jobTitle || c.staffId}</small>
                        </td>
                        <td>
                          {c.regulatoryBody} · {c.licenseNumber}
                          <small>{c.credentialType}</small>
                        </td>
                        <td>
                          {fmtDate(c.expiryDate)}
                          <small>{c.warningTier || (c.daysLeft !== null ? `${c.daysLeft}d left` : "-")}</small>
                        </td>
                        <td><span className="hr-pill">{c.effectiveStatus || c.verificationStatus}</span></td>
                        <td>
                          <div className="hr-row-actions">
                            <button type="button" disabled={c.verificationStatus === "VERIFIED"} onClick={() => void verifyCredentialDecision(c.id, "VERIFIED")}>Verify</button>
                            <button type="button" onClick={() => void verifyCredentialDecision(c.id, "REJECTED")}>Reject</button>
                            <button type="button" onClick={() => void verifyCredentialDecision(c.id, "REVOKED")}>Revoke</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={5} className="hr-empty">No credentials submitted yet.</td></tr>
                  )}
                </tbody>
              </HrTable>
            </HrPanel>

            <HrPanel title="Clinical Privilege Authorizations (Separate from Role)">
              <HrTable>
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Privilege</th>
                    <th>Department Scope</th>
                    <th>Status</th>
                    <th>Authorization</th>
                  </tr>
                </thead>
                <tbody>
                  {clinicalPrivileges.length ? (
                    clinicalPrivileges.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{staffName(p.staff)}</strong><small>{p.staff?.jobTitle || "-"}</small></td>
                        <td>{p.privilegeName} ({p.privilegeCode})<small>{p.category} · {p.privilegeLevel}</small></td>
                        <td>{p.department?.name || "Facility-wide"}<small>{p.scope || "-"}</small></td>
                        <td><span className="hr-pill">{p.status}</span></td>
                        <td>
                          <div className="hr-row-actions">
                            <button type="button" disabled={p.status === "ACTIVE"} onClick={() => void reviewPrivilegeDecision(p.id, "ACTIVE")}>Approve</button>
                            <button type="button" onClick={() => void reviewPrivilegeDecision(p.id, "SUSPENDED")}>Suspend</button>
                            <button type="button" onClick={() => void reviewPrivilegeDecision(p.id, "REVOKED")}>Revoke</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={5} className="hr-empty">No clinical privileges requested yet.</td></tr>
                  )}
                </tbody>
              </HrTable>
            </HrPanel>
          </div>

          <aside className="hr-side">
            <HrPanel title="Clinical Authorization Gate Tester">
              <form className="space-y-2 text-sm" onSubmit={runPrivilegeCheck}>
                <select className="module-form-input" value={privCheckForm.staffId} onChange={(e) => setPrivCheckForm((f) => ({ ...f, staffId: e.target.value }))} required>
                  <option value="">Select staff member</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{staffName(s)}</option>)}
                </select>
                <input className="module-form-input" placeholder="Privilege code (e.g. C_SECTION)" value={privCheckForm.privilegeCode} onChange={(e) => setPrivCheckForm((f) => ({ ...f, privilegeCode: e.target.value }))} />
                <select className="module-form-input" value={privCheckForm.departmentId} onChange={(e) => setPrivCheckForm((f) => ({ ...f, departmentId: e.target.value }))}>
                  <option value="">Any department</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <button type="submit" className="hr-btn blue w-full">Verify Authorization</button>
              </form>
              {privCheckResult ? (
                <div className={`mt-3 p-2.5 rounded text-xs ${privCheckResult.authorized ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"}`}>
                  <strong>{privCheckResult.authorized ? "AUTHORIZED" : "BLOCKED"}</strong>
                  {(privCheckResult.reasons || []).map((r: string, i: number) => <div key={i}>• {r}</div>)}
                </div>
              ) : null}
            </HrPanel>
          </aside>
        </section>
      ) : null}

      {activeTab === "operations" ? (
        <>
          <section className="hr-filter-panel">
            <button type="button" className="hr-btn blue" onClick={() => setModal("leave")}>Request Leave</button>
            <button type="button" onClick={() => setModal("clock")}>Clock In (Attendance)</button>
            <button type="button" onClick={() => setModal("discipline")}>Disciplinary Case</button>
            <button type="button" onClick={() => setModal("appraisal")}>Appraisal</button>
            <button type="button" onClick={() => setModal("lifecycle")}>Lifecycle / Exit</button>
          </section>
          <section className="hr-grid">
            <div className="hr-main">
              <HrPanel title="Leave Calendar &amp; Shift Conflict Detection">
                <HrTable>
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Leave</th>
                      <th>Dates</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaves.length ? (
                      leaves.slice(0, 15).map((row) => (
                        <tr key={row.id} onClick={() => setSelected(row)}>
                          <td><strong>{staffName(row.staff)}</strong><small>{row.reason || row.staff?.staffNumber || row.staffId}</small></td>
                          <td>{row.leaveType}</td>
                          <td>{fmtDate(row.startDate)} to {fmtDate(row.endDate)}</td>
                          <td>{row.daysRequested || daysBetween(row.startDate, row.endDate)}</td>
                          <td>
                            <span className="hr-pill">{row.status}</span>
                            {Array.isArray(row.conflictShiftIds) && row.conflictShiftIds.length ? (
                              <small className="text-red-600">{row.conflictShiftIds.length} roster conflict(s)</small>
                            ) : null}
                          </td>
                          <td>
                            <div className="hr-row-actions">
                              <button type="button" disabled={row.status !== "PENDING"} onClick={(e) => { e.stopPropagation(); void updateLeave(row.id, "APPROVED"); }}>Approve</button>
                              <button type="button" disabled={row.status !== "PENDING"} onClick={(e) => { e.stopPropagation(); void updateLeave(row.id, "REJECTED"); }}>Reject</button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={6} className="hr-empty">No leave applications recorded.</td></tr>
                    )}
                  </tbody>
                </HrTable>
              </HrPanel>

              <HrPanel title="Physical &amp; Manual Attendance (Separated from Planned Roster)">
                <HrTable>
                  <thead>
                    <tr>
                      <th>Staff</th>
                      <th>Date</th>
                      <th>Clock In</th>
                      <th>Clock Out</th>
                      <th>Source</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.length ? (
                      attendance.slice(0, 12).map((row) => (
                        <tr key={row.id}>
                          <td><strong>{staffName(row.staff)}</strong></td>
                          <td>{fmtDate(row.date)}</td>
                          <td>{row.clockIn ? new Date(row.clockIn).toLocaleTimeString() : "-"}</td>
                          <td>{row.clockOut ? new Date(row.clockOut).toLocaleTimeString() : "Open"}</td>
                          <td><span className="hr-pill">{row.source || "CLOCK"}</span></td>
                          <td>
                            {row.clockIn && !row.clockOut ? (
                              <button type="button" className="px-2 py-0.5 border rounded" onClick={() => void clockOut(row.id)}>Clock Out</button>
                            ) : row.verifiedAt ? "Verified" : "-"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={6} className="hr-empty">No physical attendance records.</td></tr>
                    )}
                  </tbody>
                </HrTable>
              </HrPanel>
            </div>

            <aside className="hr-side">
              <HrPanel title="Leave Balances">{leaveBalances.length ? <div className="hr-list">{leaveBalances.slice(0, 6).map((b) => <div key={b.id} className="flex justify-between text-xs py-1"><span><strong>{staffName(b.staff)}</strong> ({b.leaveType})</span><span>{Math.max(0, Number(b.entitledDays || 0) - Number(b.usedDays || 0))}d left</span></div>)}</div> : <p className="hr-note">No custom leave balances allocated yet.</p>}</HrPanel>
              <HrPanel title="Disciplinary Cases">{openDiscipline.length ? <div className="hr-list">{openDiscipline.slice(0, 5).map((row) => <button key={row.id} type="button" onClick={() => setSelected(row)}><span><strong>{row.title}</strong><small>{row.data?.step || "Process"}</small></span><b>{row.status}</b></button>)}</div> : <p className="hr-note">No open disciplinary cases.</p>}</HrPanel>
              <HrPanel title="Performance Appraisals">{appraisalOpen.length ? <div className="hr-list">{appraisalOpen.slice(0, 5).map((row) => <button key={row.id} type="button" onClick={() => setSelected(row)}><span><strong>{row.title}</strong><small>{row.data?.rating || "-"}</small></span><b>{row.status}</b></button>)}</div> : <p className="hr-note">No pending appraisals.</p>}</HrPanel>
              <HrPanel title="Lifecycle Events">{lifecycleEvents.length ? <div className="hr-list">{lifecycleEvents.slice(0, 5).map((row) => <button key={row.id} type="button" onClick={() => setSelected(row)}><span><strong>{row.title}</strong><small>{fmtDate(row.effectiveDate)}</small></span><b>{row.status}</b></button>)}</div> : <p className="hr-note">No lifecycle events.</p>}</HrPanel>
            </aside>
          </section>
        </>
      ) : null}

      {notice ? (
        <div className={`hr-toast ${notice.tone}`} role="status">
          <div className="hr-toast-icon">{notice.tone === "success" ? <CheckCircle2 size={19} /> : <AlertTriangle size={19} />}</div>
          <div className="hr-toast-copy">
            <strong>{notice.tone === "error" ? "Error" : notice.tone === "warning" ? "Attention" : "Saved"}</strong>
            <span>{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notification">×</button>
        </div>
      ) : null}
      {loading ? <div className="hr-loading">Loading human resources...</div> : null}

      {modal === "employee" ? <HrModal stage="employee" onStageChange={setModal} title="Complete Employee Profile" tone="green" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={saveEmployee}><Text label="First name" value={employeeForm.firstName} onChange={(v) => setEmployeeForm((f) => ({ ...f, firstName: v }))} required /><Text label="Last name" value={employeeForm.lastName} onChange={(v) => setEmployeeForm((f) => ({ ...f, lastName: v }))} required /><Select label="Gender" value={employeeForm.gender} onChange={(v) => setEmployeeForm((f) => ({ ...f, gender: v }))} options={["UNKNOWN", "FEMALE", "MALE", "OTHER"]} /><Text label="Date of birth" type="date" value={employeeForm.dateOfBirth} onChange={(v) => setEmployeeForm((f) => ({ ...f, dateOfBirth: v }))} /><Text label="National ID" value={employeeForm.idNumber} onChange={(v) => setEmployeeForm((f) => ({ ...f, idNumber: v }))} /><Text label="Phone" value={employeeForm.phone} onChange={(v) => setEmployeeForm((f) => ({ ...f, phone: v }))} /><Text label="Email" type="email" value={employeeForm.email} onChange={(v) => setEmployeeForm((f) => ({ ...f, email: v }))} /><Text label="Staff number" value={employeeForm.staffNumber} onChange={(v) => setEmployeeForm((f) => ({ ...f, staffNumber: v }))} /><Text label="Job title" value={employeeForm.jobTitle} onChange={(v) => setEmployeeForm((f) => ({ ...f, jobTitle: v }))} required /><Select label="Job category" value={employeeForm.jobCategory} onChange={(v) => setEmployeeForm((f) => ({ ...f, jobCategory: v }))} options={jobCategories} /><Select label="Department" value={employeeForm.departmentId} onChange={(v) => setEmployeeForm((f) => ({ ...f, departmentId: v }))} options={departments.length ? departments.map((row) => row.id) : [""]} labels={Object.fromEntries(departments.map((row) => [row.id, row.name]))} /><Select label="Contract type" value={employeeForm.contractType} onChange={(v) => setEmployeeForm((f) => ({ ...f, contractType: v }))} options={["FULL_TIME", "PART_TIME", "LOCUM", "CONTRACT", "INTERN"]} /><Text label="Hire date" type="date" value={employeeForm.hireDate} onChange={(v) => setEmployeeForm((f) => ({ ...f, hireDate: v }))} /><Text label="Basic salary" type="number" value={employeeForm.basicSalary} onChange={(v) => setEmployeeForm((f) => ({ ...f, basicSalary: v }))} /><Text label="Professional reg no." value={employeeForm.professionalRegNumber} onChange={(v) => setEmployeeForm((f) => ({ ...f, professionalRegNumber: v }))} /><Text label="Reg expiry" type="date" value={employeeForm.regExpiryDate} onChange={(v) => setEmployeeForm((f) => ({ ...f, regExpiryDate: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Employee" /></form></HrModal> : null}

      {modal === "registration" ? <HrModal stage="registration" onStageChange={setModal} title="Submit Professional Credential" tone="blue" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={saveRegistration}><StaffSelect staff={staff} label="Staff Member" value={registrationForm.staffId} onChange={(v) => setRegistrationForm((f) => ({ ...f, staffId: v }))} /><Select label="Regulatory Board" value={registrationForm.board} onChange={(v) => setRegistrationForm((f) => ({ ...f, board: v }))} options={["KMPDB", "NCK", "KPS", "KMLTTB", "KPA", "KDA"]} /><Select label="Credential Type" value={registrationForm.credentialType} onChange={(v) => setRegistrationForm((f) => ({ ...f, credentialType: v }))} options={["PRACTICE_LICENSE", "BOARD_CERTIFICATION", "SPECIALIST_CERT", "CPR_ACLS", "BLS"]} /><Text label="License Number" value={registrationForm.professionalRegNumber} onChange={(v) => setRegistrationForm((f) => ({ ...f, professionalRegNumber: v }))} required /><Text label="Issue Date" type="date" value={registrationForm.issueDate} onChange={(v) => setRegistrationForm((f) => ({ ...f, issueDate: v }))} /><Text label="Expiry Date" type="date" value={registrationForm.expiryDate} onChange={(v) => setRegistrationForm((f) => ({ ...f, expiryDate: v }))} required /><UploadField label="Certificate URL / upload" value={registrationForm.certificateUrl} onChange={(v) => setRegistrationForm((f) => ({ ...f, certificateUrl: v }))} accept=".pdf,image/*" /><Area label="Notes" value={registrationForm.notes} onChange={(v) => setRegistrationForm((f) => ({ ...f, notes: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Submit for Verification" /></form></HrModal> : null}

      {modal === "privilege" ? <HrModal stage="privilege" onStageChange={setModal} title="Request Clinical Privilege" tone="purple" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={savePrivilege}><StaffSelect staff={staff} label="Staff Member" value={privilegeForm.staffId} onChange={(v) => setPrivilegeForm((f) => ({ ...f, staffId: v }))} /><Select label="Department (optional)" value={privilegeForm.departmentId} onChange={(v) => setPrivilegeForm((f) => ({ ...f, departmentId: v }))} options={["", ...departments.map((d) => d.id)]} labels={Object.fromEntries(departments.map((d) => [d.id, d.name]))} /><Text label="Privilege Code" value={privilegeForm.privilegeCode} onChange={(v) => setPrivilegeForm((f) => ({ ...f, privilegeCode: v }))} required /><Text label="Privilege Name" value={privilegeForm.privilegeName} onChange={(v) => setPrivilegeForm((f) => ({ ...f, privilegeName: v }))} required /><Select label="Category" value={privilegeForm.category} onChange={(v) => setPrivilegeForm((f) => ({ ...f, category: v }))} options={["PROCEDURE", "PRESCRIBING", "SURGERY", "ANESTHESIA", "ICU", "ED", "MATERNITY", "RADIOLOGY", "LAB", "DISPENSING", "GENERAL"]} /><Select label="Privilege Level" value={privilegeForm.privilegeLevel} onChange={(v) => setPrivilegeForm((f) => ({ ...f, privilegeLevel: v }))} options={["SUPERVISED", "INDEPENDENT", "LEAD"]} /><Text label="Valid Until" type="date" value={privilegeForm.validUntil} onChange={(v) => setPrivilegeForm((f) => ({ ...f, validUntil: v }))} /><Area label="Clinical Scope / Conditions" value={privilegeForm.scope} onChange={(v) => setPrivilegeForm((f) => ({ ...f, scope: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Request Privilege" /></form></HrModal> : null}

      {modal === "assignment" ? <HrModal stage="assignment" onStageChange={setModal} title="Department Membership & Transfer" tone="blue" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={saveAssignment}><StaffSelect staff={staff} label="Staff Member" value={assignmentForm.staffId} onChange={(v) => setAssignmentForm((f) => ({ ...f, staffId: v }))} /><Select label="Department" value={assignmentForm.departmentId} onChange={(v) => setAssignmentForm((f) => ({ ...f, departmentId: v }))} options={departments.length ? departments.map((d) => d.id) : [""]} labels={Object.fromEntries(departments.map((d) => [d.id, d.name]))} /><Select label="Membership Type" value={assignmentForm.assignmentType} onChange={(v) => setAssignmentForm((f) => ({ ...f, assignmentType: v }))} options={["PRIMARY", "SECONDARY", "TEMPORARY", "ACTING"]} /><Text label="Role Title" value={assignmentForm.roleTitle} onChange={(v) => setAssignmentForm((f) => ({ ...f, roleTitle: v }))} /><Text label="Effective From" type="date" value={assignmentForm.effectiveFrom} onChange={(v) => setAssignmentForm((f) => ({ ...f, effectiveFrom: v }))} /><Text label="Effective To (optional)" type="date" value={assignmentForm.effectiveTo} onChange={(v) => setAssignmentForm((f) => ({ ...f, effectiveTo: v }))} /><Area label="Notes" value={assignmentForm.notes} onChange={(v) => setAssignmentForm((f) => ({ ...f, notes: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Assignment" /></form></HrModal> : null}

      {modal === "leave" ? <HrModal stage="leave" onStageChange={setModal} title="Leave Application" tone="blue" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={saveLeave}><StaffSelect staff={staff} label="Employee" value={leaveForm.staffId} onChange={(v) => setLeaveForm((f) => ({ ...f, staffId: v }))} /><Select label="Leave type" value={leaveForm.leaveType} onChange={(v) => setLeaveForm((f) => ({ ...f, leaveType: v }))} options={["ANNUAL", "SICK", "MATERNITY", "PATERNITY", "COMPASSIONATE", "STUDY"]} /><Text label="Start date" type="date" value={leaveForm.startDate} onChange={(v) => setLeaveForm((f) => ({ ...f, startDate: v }))} required /><Text label="End date" type="date" value={leaveForm.endDate} onChange={(v) => setLeaveForm((f) => ({ ...f, endDate: v }))} required /><UploadField label="Medical certificate URL" value={leaveForm.medicalCertificateUrl} onChange={(v) => setLeaveForm((f) => ({ ...f, medicalCertificateUrl: v }))} accept=".pdf,image/*" /><Area label={`Reason (${daysBetween(leaveForm.startDate, leaveForm.endDate)} day(s))`} value={leaveForm.reason} onChange={(v) => setLeaveForm((f) => ({ ...f, reason: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Submit Leave" /></form></HrModal> : null}
      {modal === "discipline" ? <HrModal stage="discipline" onStageChange={setModal} title="Disciplinary Case" tone="red" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={saveDiscipline}><StaffSelect staff={staff} label="Employee" value={disciplineForm.staffId} onChange={(v) => setDisciplineForm((f) => ({ ...f, staffId: v }))} /><Text label="Incident date" type="date" value={disciplineForm.incidentDate} onChange={(v) => setDisciplineForm((f) => ({ ...f, incidentDate: v }))} /><Select label="Category" value={disciplineForm.category} onChange={(v) => setDisciplineForm((f) => ({ ...f, category: v }))} options={["CONDUCT", "ABSENTEEISM", "NEGLIGENCE", "GROSS_MISCONDUCT", "PATIENT_COMPLAINT"]} /><Select label="Process step" value={disciplineForm.step} onChange={(v) => setDisciplineForm((f) => ({ ...f, step: v }))} options={["VERBAL_WARNING", "WRITTEN_WARNING", "NOTICE_TO_SHOW_CAUSE", "HEARING", "SUSPENSION", "FINAL_SANCTION"]} /><Area label="Description" value={disciplineForm.description} onChange={(v) => setDisciplineForm((f) => ({ ...f, description: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Case" /></form></HrModal> : null}
      {modal === "appraisal" ? <HrModal stage="appraisal" onStageChange={setModal} title="Performance Appraisal" tone="purple" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={saveAppraisal}><StaffSelect staff={staff} label="Employee" value={appraisalForm.staffId} onChange={(v) => setAppraisalForm((f) => ({ ...f, staffId: v }))} /><Text label="Review period" value={appraisalForm.reviewPeriod} onChange={(v) => setAppraisalForm((f) => ({ ...f, reviewPeriod: v }))} /><Select label="Rating" value={appraisalForm.rating} onChange={(v) => setAppraisalForm((f) => ({ ...f, rating: v }))} options={["OUTSTANDING", "MEETS_EXPECTATIONS", "BELOW_EXPECTATIONS"]} /><Area label="Manager evaluation" value={appraisalForm.managerEvaluation} onChange={(v) => setAppraisalForm((f) => ({ ...f, managerEvaluation: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Appraisal" /></form></HrModal> : null}
      {modal === "lifecycle" ? <HrModal stage="lifecycle" onStageChange={setModal} title="Lifecycle / Exit Event" tone="orange" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={saveLifecycle}><StaffSelect staff={staff} label="Employee" value={lifecycleForm.staffId} onChange={(v) => setLifecycleForm((f) => ({ ...f, staffId: v }))} /><Select label="Event type" value={lifecycleForm.eventType} onChange={(v) => setLifecycleForm((f) => ({ ...f, eventType: v }))} options={["PROBATION_REVIEW", "CONFIRMATION", "SALARY_INCREMENT", "PROMOTION", "TRANSFER", "TRAINING", "EXIT_PROCESS"]} /><Text label="Effective date" type="date" value={lifecycleForm.effectiveDate} onChange={(v) => setLifecycleForm((f) => ({ ...f, effectiveDate: v }))} /><Area label="Notes" value={lifecycleForm.notes} onChange={(v) => setLifecycleForm((f) => ({ ...f, notes: v }))} /><Footer saving={saving} onCancel={() => setModal("")} label="Save Event" /></form></HrModal> : null}
      {modal === "clock" ? <HrModal stage="clock" onStageChange={setModal} title="Staff Clock-In" tone="green" onClose={() => setModal("")}><form className="module-form-grid hr-form" onSubmit={clockIn}><StaffSelect staff={staff} label="Employee" value={clockStaffId} onChange={setClockStaffId} /><Footer saving={saving} onCancel={() => setModal("")} label="Clock In" /></form></HrModal> : null}
    </main>
  );
}

function HrPanel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="hr-panel"><div className="hr-panel-title"><h2>{title}</h2></div>{children}</section>;
}

function HrTable({ children }: { children: ReactNode }) {
  return <div className="hr-table-wrap"><table className="hr-table">{children}</table></div>;
}

const HR_STAGES = [
  { key: "employee", title: "Employee Profile", subtitle: "Onboarding" },
  { key: "registration", title: "Credential", subtitle: "Board license" },
  { key: "privilege", title: "Clinical Privilege", subtitle: "Scope approval" },
  { key: "assignment", title: "Dept Transfer", subtitle: "Membership" },
  { key: "leave", title: "Leave Request", subtitle: "Absence log" },
  { key: "clock", title: "Clock-In", subtitle: "Attendance" },
  { key: "appraisal", title: "Appraisal", subtitle: "Performance" },
  { key: "discipline", title: "Disciplinary", subtitle: "HR case" },
  { key: "lifecycle", title: "Lifecycle / Exit", subtitle: "Status event" },
] as const;

type HrModalKey = (typeof HR_STAGES)[number]["key"];

function HrModal({
  stage,
  onStageChange,
  title,
  tone,
  onClose,
  children,
}: {
  stage: HrModalKey;
  onStageChange: (next: HrModalKey) => void;
  title: string;
  tone: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <StagedFormModal
      open
      onClose={onClose}
      moduleTitle="Human Resources"
      moduleSubtitle="Directory, credentials, leave & compliance"
      stages={HR_STAGES}
      activeStage={stage}
      onStageChange={onStageChange}
      heading={title}
      banner={{
        label: "HUMAN RESOURCES",
        title,
        line: "HR record changes are audit-logged for governance.",
        chip: tone.toUpperCase(),
        chipTone: tone === "red" ? "bad" : tone === "orange" ? "warn" : tone === "green" ? "ok" : "mid",
      }}
      hideFooter
    >
      {children}
    </StagedFormModal>
  );
}

function StaffSelect({ staff, label, value, onChange }: { staff: any[]; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="module-form-field">
      <span>{label}</span>
      <select className="module-form-input" value={value} onChange={(event) => onChange(event.target.value)} required>
        <option value="">Select employee</option>
        {staff.map((row) => (
          <option value={row.id} key={row.id}>{staffName(row)} - {row.staffNumber || row.jobTitle || row.id}</option>
        ))}
      </select>
    </label>
  );
}

function UploadField({ label, value, onChange, accept }: { label: string; value: string; onChange: (value: string) => void; accept: string }) {
  const handleFile = (file?: File) => {
    if (!file || file.size > 5 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  return (
    <label className="hr-upload-field module-form-field">
      <span>{label}</span>
      <input type="url" className="module-form-input" value={value.startsWith("data:") ? "" : value} onChange={(event) => onChange(event.target.value)} placeholder="Paste URL or pick file" />
      <span className="hr-upload-control"><FileUp size={15} /><input type="file" accept={accept} onChange={(event) => handleFile(event.target.files?.[0])} /></span>
    </label>
  );
}

function Text({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="module-form-field"><span>{label}</span><input type={type} className="module-form-input" value={value} onChange={(event) => onChange(event.target.value)} required={required} /></label>;
}

function Area({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="module-form-field is-wide"><span>{label}</span><textarea className="module-form-input" value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function Select({ label, value, onChange, options, labels = {} }: { label: string; value: string; onChange: (value: string) => void; options: string[]; labels?: Record<string, string> }) {
  return (
    <label className="module-form-field">
      <span>{label}</span>
      <select className="module-form-input" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option value={option} key={option}>{option ? labels[option] || option.replaceAll("_", " ") : "None"}</option>
        ))}
      </select>
    </label>
  );
}

function Footer({ saving, onCancel, label }: { saving: boolean; onCancel: () => void; label: string }) {
  return (
    <div className="module-form-footer" style={{ gridColumn: "1 / -1" }}>
      <button type="button" className="form-btn form-btn-cancel" onClick={onCancel}>Cancel</button>
      <button type="submit" className="form-btn form-btn-primary module-form-submit" disabled={saving}>{saving ? "Saving..." : label}</button>
    </div>
  );
}
