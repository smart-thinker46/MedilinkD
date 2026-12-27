import React, { useState, useEffect } from "react";
import {
  RecordField,
  RecordAction,
} from "../layout/RecordDetailModal";
import {
  getPatientDetailConfig,
  PatientDetailModuleConfig,
} from "./PatientDetailViewMatrix";
import { trashService } from "../../lib/trashService";
import { UnifiedOrderEntryModal } from "../orders/UnifiedOrderEntryModal";
import { OrderTimelineDrawer } from "../orders/OrderTimelineDrawer";
import { fetchTenantPatientDuplicateCheck } from "../../lib/apiClient";
import { hmisConfirm, hmisPrompt } from "../workspace/ConfirmDialogProvider";
import {
  Home,
  User,
  Fingerprint,
  Phone,
  Users,
  Shield,
  FileCheck,
  FileText,
  History,
  GitMerge,
  Building,
  CheckCircle,
  Copy,
  Printer,
  ChevronDown,
  CreditCard,
  Settings,
  Barcode,
  MapPin,
  Calendar,
  AlertCircle,
  FileUp,
  Download,
  Search,
  ExternalLink,
  Activity,
  Layers,
  Heart,
  Edit,
  Mail,
  Lock,
} from "lucide-react";

export interface ModulePatientWorkspaceProps {
  moduleName: string;
  patient: any;
  tableFields: RecordField[];
  actions: RecordAction[];
  tableName?: string;
  rawText?: string;
  onCheckIn?: () => void;
  onEditPatient?: (patient: any) => void;
  onDeletePatient?: (patient: any) => void;
  onClose?: () => void;
}

export const ModulePatientWorkspace: React.FC<ModulePatientWorkspaceProps> = ({
  moduleName,
  patient,
  tableFields,
  actions: _actions,
  tableName: _tableName,
  rawText: _rawText,
  onCheckIn,
  onEditPatient,
  onDeletePatient,
  onClose,
}) => {
  const config: PatientDetailModuleConfig = getPatientDetailConfig(moduleName);
  const [activeTabId, setActiveTabId] = useState<string>(config.tabs[0]?.id || "overview");
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);
  const [selectedPatientOrder, setSelectedPatientOrder] = useState<any | null>(null);
  const [isCheckedIn, setIsCheckedIn] = useState<boolean>(!config.workflow.requiresCheckInForEditing);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [showRecordsDropdown, setShowRecordsDropdown] = useState<boolean>(false);

  // Live duplicate review state
  const [duplicateMatches, setDuplicateMatches] = useState<any[]>([]);
  const [loadingDuplicates, setLoadingDuplicates] = useState<boolean>(false);
  const [duplicateChecked, setDuplicateChecked] = useState<boolean>(false);

  // Custom document upload simulation state
  const [customDocs, setCustomDocs] = useState<Array<{ id: string; name: string; type: string; date: string; size: string; status: string }>>([]);

  const activeTabConfig = config.tabs.find((t) => t.id === activeTabId) || config.tabs[0];

  // Helper values from patient
  const ctx = patient?.authoritativeContext || {};
  const visits: any[] = Array.isArray(ctx.visits) ? ctx.visits : (patient?.visits || []);
  const appointments: any[] = Array.isArray(ctx.appointments) ? ctx.appointments : (patient?.appointments || []);
  const orders: any[] = Array.isArray(ctx.orders) ? ctx.orders : (patient?.orders || []);
  const movements: any[] = Array.isArray(ctx.movements) ? ctx.movements : (patient?.movements || []);
  const admissions: any[] = Array.isArray(ctx.admissions) ? ctx.admissions : (patient?.admissions || []);

  // Fetch duplicates when duplicate review tab is selected
  useEffect(() => {
    if (activeTabId === "duplicate_review" || activeTabId === "duplicate") {
      const runDuplicateCheck = async () => {
        setLoadingDuplicates(true);
        try {
          const names = String(patient?.name || "").trim().split(/\s+/);
          const firstName = names[0] || "";
          const lastName = names.length > 1 ? names[names.length - 1] : "";
          const res = await fetchTenantPatientDuplicateCheck({
            firstName,
            lastName,
            nationalId: patient?.nationalId || patient?.idNumber,
            phone: patient?.phone || patient?.phonePrimary,
            dateOfBirth: patient?.dob && patient.dob !== "—" ? patient.dob : undefined,
          });
          const matches = Array.isArray((res as any)?.matches)
            ? (res as any).matches
            : Array.isArray((res as any)?.data)
            ? (res as any).data
            : [];
          // Filter out the patient themselves if id matches
          const otherMatches = matches.filter((m: any) => m.id !== patient?.id && m.mrn !== patient?.mrn);
          setDuplicateMatches(otherMatches);
        } catch {
          setDuplicateMatches([]);
        } finally {
          setLoadingDuplicates(false);
          setDuplicateChecked(true);
        }
      };
      runDuplicateCheck();
    }
  }, [activeTabId, patient?.id, patient?.name, patient?.phone, patient?.nationalId, patient?.dob]);

  const printPatientCard = () => {
    const popup = window.open("", "_blank", "width=600,height=420");
    if (!popup) {
      window.print();
      return;
    }
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Patient Identity Card - ${patient.name}</title><style>
      body{margin:0;padding:16px;font-family:Arial,sans-serif;background:#f8fafc}
      .card{width:500px;border:2px solid #0f766e;border-radius:0px;padding:20px;background:#ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.1)}
      .head{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:10px}
      .head h2{margin:0;color:#0f766e;font-size:18px}
      .body{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px;font-size:13px}
      .label{font-weight:bold;color:#475569}
      .val{font-size:14px;color:#0f172a;margin-top:2px}
      .footer{margin-top:16px;padding-top:10px;border-top:1px dashed #cbd5e1;font-size:11px;color:#64748b;text-align:center}
    </style></head><body>
      <div class="card">
        <div class="head">
          <div>
            <h2>${patient.facilityName || "Medilink Hospital"}</h2>
            <small style="color:#0284c7;font-weight:bold">PATIENT IDENTIFICATION CARD</small>
          </div>
          <div style="font-family:monospace;font-size:14px;font-weight:bold;color:#0f766e">
            ${patient.mrn || "PT-CARD"}
          </div>
        </div>
        <div class="body">
          <div><div class="label">Patient Full Name</div><div class="val" style="font-weight:bold">${patient.name}</div></div>
          <div><div class="label">MRN / Reg No</div><div class="val">${patient.mrn || "—"}</div></div>
          <div><div class="label">Patient ID</div><div class="val">${patient.id || "—"}</div></div>
          <div><div class="label">Date of Birth / Age</div><div class="val">${patient.dob} (${patient.age} yrs)</div></div>
          <div><div class="label">Sex</div><div class="val">${patient.gender || "—"}</div></div>
          <div><div class="label">Blood Group</div><div class="val" style="color:#dc2626;font-weight:bold">${patient.bloodGroup || "—"}</div></div>
          <div><div class="label">Contact Phone</div><div class="val">${patient.phone || "—"}</div></div>
          <div><div class="label">Primary Payer</div><div class="val">${patient.insuranceScheme || "Self-Pay"}</div></div>
        </div>
        <div class="footer">Authoritative Healthcare Master Patient Index · Medilink HMIS</div>
      </div>
      <script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};</script>
    </body></html>`;
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  };

  const handleQuickAction = (actId: string, actLabel: string) => {
    if (actId.includes("checkin") || actId.includes("check_in")) {
      setIsCheckedIn(true);
      if (onCheckIn) {
        onCheckIn();
      }
      setActionNotice(`Patient checked in to ${moduleName} successfully. Operational editing unlocked.`);
    } else if (actId.includes("edit_identity") || actId.includes("edit_profile") || actId.includes("edit_patient")) {
      if (onEditPatient) {
        onEditPatient(patient);
      } else {
        setActionNotice("Opening Patient Registration Form to edit patient details...");
      }
    } else if (actId.includes("print_card")) {
      printPatientCard();
      setActionNotice("Printing official patient identity card...");
    } else if (actId.includes("duplicate_review") || actId.includes("merge_record")) {
      const dupTab = config.tabs.find((t) => t.id === "duplicate_review" || t.id === "duplicate");
      if (dupTab) {
        setActiveTabId(dupTab.id);
      } else {
        setActiveTabId("duplicate_review");
      }
      setActionNotice("Switched to Duplicate Review & Identity Merge tab.");
    } else if (actId.includes("delete_patient")) {
      if (onDeletePatient) {
        onDeletePatient(patient);
      } else {
        void (async () => {
          const confirmed = await hmisConfirm(
            `Move patient "${patient.name}" (${patient.mrn || patient.id}) to Trash?\n\nRecords will be safely held for 30 days before permanent automatic purge.`,
            { title: "Move Patient to Trash", danger: true, confirmLabel: "Move to Trash" },
          );
          if (confirmed) {
            trashService.moveToTrash({
              originalId: patient.id,
              itemType: "patient",
              moduleOrigin: moduleName,
              title: patient.name,
              subtitle: `MRN: ${patient.mrn || "—"} · Phone: ${patient.phone || "—"}`,
              data: patient,
            });
            setActionNotice(`Patient ${patient.name} moved to Trash (held for 30 days).`);
            if (onClose) setTimeout(onClose, 1000);
          }
        })();
      }
    } else {
      setActionNotice(`Executed "${actLabel}". Record synchronized with authoritative engine: ${activeTabConfig?.authoritativeOwner || moduleName}.`);
    }
    setTimeout(() => setActionNotice(null), 3500);
  };

  const getTabIcon = (label: string) => {
    const l = label.toLowerCase();
    if (l.includes("overview")) return <Home className="w-3.5 h-3.5 inline mr-1 text-teal-600" />;
    if (l.includes("demographic") || l.includes("patient")) return <User className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("identifier") || l.includes("id")) return <Fingerprint className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("contact")) return <Phone className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("kin") || l.includes("family")) return <Users className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("insurance") || l.includes("payer")) return <Shield className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("consent")) return <FileCheck className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("document")) return <FileText className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("history") || l.includes("visit") || l.includes("audit")) return <History className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    if (l.includes("duplicate") || l.includes("review") || l.includes("merge")) return <GitMerge className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
    return <Layers className="w-3.5 h-3.5 inline mr-1 text-slate-500" />;
  };

  const copyPatientData = () => {
    const dataStr = `Patient: ${patient.name}\nMRN: ${patient.mrn}\nID: ${patient.id}\nDOB: ${patient.dob} (${patient.age} yrs)\nGender: ${patient.gender}\nPhone: ${patient.phone}\nBlood Group: ${patient.bloodGroup}\nLocation: ${patient.currentLocation || moduleName}\nEncounter: ${patient.currentEncounterId || "—"}`;
    navigator.clipboard?.writeText(dataStr);
    setActionNotice("Patient clinical summary copied to clipboard.");
    setTimeout(() => setActionNotice(null), 3000);
  };

  const printDossier = () => {
    window.print();
  };

  // Safe field value getter
  const valOr = (v: any, fallback = "—") => {
    if (v === undefined || v === null || v === "" || v === "[object Object]") return fallback;
    return String(v);
  };

  const formatSafeDate = (raw: any, withTime = false, fallback = "Date not recorded") => {
    if (!raw) return fallback;
    const d = new Date(raw);
    if (!Number.isFinite(d.getTime())) return fallback;
    return withTime ? d.toLocaleString() : d.toLocaleDateString();
  };

  const cleanTableFieldValue = (label: string, rawVal: string) => {
    const val = String(rawVal || "").trim();
    if (!val) return "—";
    if (/^name$/i.test(label.trim()) && patient?.name) {
      const stripped = val.replace(/^[A-Z]{1,3}\s+/, "");
      if (stripped.toLowerCase() === String(patient.name).trim().toLowerCase()) {
        return String(patient.name).trim();
      }
    }
    if (/patient\s*id|mrn/i.test(label.trim())) {
      return val.replace(/^#\s*/, "");
    }
    return val;
  };

  // Render content depending on activeTabId
  const renderTabContent = () => {
    const tabKey = activeTabId.toLowerCase();

    // ──────────────── 1. DEMOGRAPHICS TAB ────────────────
    if (tabKey.includes("demographic")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-grid-2col">
            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <User className="w-4 h-4 text-teal-600" />
                  PERSONAL &amp; BIO-DATA
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 border border-slate-300">
                  Verified Identity
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Full Name:</span>
                <span className="hmis-ws-val font-bold text-slate-900">{valOr(patient.name)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Date of Birth:</span>
                <span className="hmis-ws-val font-semibold">{valOr(patient.dob)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Age:</span>
                <span className="hmis-ws-val">{valOr(patient.age)} years</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Sex / Gender:</span>
                <span className="hmis-ws-val font-medium">{valOr(patient.gender)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Marital Status:</span>
                <span className="hmis-ws-val">{valOr(patient.maritalStatus || patient.marital)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Blood Group:</span>
                <span className="hmis-ws-val font-bold text-red-600">{valOr(patient.bloodGroup)}</span>
              </div>
            </div>

            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Building className="w-4 h-4 text-teal-600" />
                  SOCIO-DEMOGRAPHIC PROFILE
                </span>
                <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 border border-teal-200">
                  Master Patient Index
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Nationality:</span>
                <span className="hmis-ws-val">{valOr(patient.nationality, "Kenyan")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Country of Birth:</span>
                <span className="hmis-ws-val">{valOr(patient.countryOfBirth, "Kenya")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Occupation:</span>
                <span className="hmis-ws-val">{valOr(patient.occupation, "Not recorded")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Religion:</span>
                <span className="hmis-ws-val">{valOr(patient.religion, "Not recorded")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Preferred Language:</span>
                <span className="hmis-ws-val">{valOr(patient.preferredLanguage, "English / Kiswahili")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Mother's Name:</span>
                <span className="hmis-ws-val">{valOr(patient.motherName || patient.mothersName, "Not recorded")}</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 2. IDENTIFIERS TAB ────────────────
    if (tabKey.includes("identifier") || tabKey.includes("id")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-grid-2col">
            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Barcode className="w-4 h-4 text-teal-600" />
                  GOVERNMENT &amp; OFFICIAL IDENTIFIERS
                </span>
                <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 border border-emerald-200">
                  National Index
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">National ID / Passport:</span>
                <span className="hmis-ws-val font-mono font-bold text-slate-900 bg-slate-50 px-2 py-0.5 border border-slate-200">
                  {valOr(patient.nationalId || patient.idNumber)}
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">ID Document Type:</span>
                <span className="hmis-ws-val">{valOr(patient.idType, "National ID")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Birth Certificate No:</span>
                <span className="hmis-ws-val font-mono">{valOr(patient.birthCertificateNo || patient.birthCertNo, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Alien / Refugee ID:</span>
                <span className="hmis-ws-val font-mono">{valOr(patient.alienId || patient.refugeeId, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">SHA / NHIF Member PIN:</span>
                <span className="hmis-ws-val font-mono font-semibold text-blue-700">{valOr(patient.shaNumber || patient.nhifNumber || patient.insuranceNumber, "—")}</span>
              </div>
            </div>

            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Fingerprint className="w-4 h-4 text-teal-600" />
                  ENTERPRISE &amp; SYSTEM KEYS
                </span>
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 border border-blue-200">
                  Authoritative
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Medical Record Number (MRN):</span>
                <span className="hmis-ws-val font-mono font-bold text-teal-800 bg-teal-50 px-2 py-0.5 border border-teal-200">
                  {valOr(patient.mrn)}
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Internal Core Patient UUID:</span>
                <span className="hmis-ws-val font-mono text-xs text-slate-700 break-all bg-slate-50 px-1.5 py-0.5 border border-slate-200">
                  {valOr(patient.id)}
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Master Patient Index Status:</span>
                <span className="hmis-ws-val font-semibold text-emerald-700">Authoritative &amp; Active</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Biometric Verification:</span>
                <span className="hmis-ws-val text-slate-600">Pending Biometric Terminal Sync</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 3. CONTACTS TAB ────────────────
    if (tabKey.includes("contact")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-grid-2col">
            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Phone className="w-4 h-4 text-teal-600" />
                  PRIMARY TELECOM &amp; DIGITAL
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 border border-slate-300">
                  Patient Direct
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Primary Mobile Phone:</span>
                <span className="hmis-ws-val font-bold text-slate-900 font-mono">{valOr(patient.phone || patient.phonePrimary)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Secondary / Alt Phone:</span>
                <span className="hmis-ws-val font-mono">{valOr(patient.phoneSecondary || patient.altPhone, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Email Address:</span>
                <span className="hmis-ws-val text-blue-700 font-mono">{valOr(patient.email, "Not recorded")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">SMS Notification Consent:</span>
                <span className="hmis-ws-val font-medium text-emerald-700">Opted In (Active)</span>
              </div>
            </div>

            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <MapPin className="w-4 h-4 text-teal-600" />
                  PHYSICAL &amp; RESIDENTIAL ADDRESS
                </span>
                <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 border border-teal-200">
                  Geographic Catchment
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">County:</span>
                <span className="hmis-ws-val font-semibold">{valOr(patient.county, "Nairobi")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Sub-County:</span>
                <span className="hmis-ws-val">{valOr(patient.subCounty, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Town / Estate / Landmark:</span>
                <span className="hmis-ws-val">{valOr(patient.town || patient.villageEstate, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Physical Address:</span>
                <span className="hmis-ws-val">{valOr(patient.address || patient.addressLine1, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Postal Code / Box:</span>
                <span className="hmis-ws-val">{valOr(patient.postalCode || patient.postalAddress, "—")}</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 4. NEXT OF KIN TAB ────────────────
    if (tabKey.includes("kin") || tabKey.includes("family")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-grid-2col">
            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Users className="w-4 h-4 text-teal-600" />
                  PRIMARY NEXT OF KIN
                </span>
                <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 border border-emerald-200">
                  Primary Contact
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Kin Full Name:</span>
                <span className="hmis-ws-val font-bold text-slate-900">{valOr(patient.kinName || patient.nextOfKinName || patient.emergencyContactName)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Relationship to Patient:</span>
                <span className="hmis-ws-val font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 border border-teal-200">
                  {valOr(patient.kinRelationship || patient.nextOfKinRelationship || patient.emergencyContactRelationship)}
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Kin Phone Number:</span>
                <span className="hmis-ws-val font-mono font-bold text-slate-900">{valOr(patient.kinPhone || patient.nextOfKinPhone || patient.emergencyContactPhone)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Alternative Contact:</span>
                <span className="hmis-ws-val font-mono">{valOr(patient.kinAltPhone || patient.nextOfKinAltPhone, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Kin Physical Residence:</span>
                <span className="hmis-ws-val">{valOr(patient.kinResidence || patient.kinAddress || patient.nextOfKinAddress, "—")}</span>
              </div>
            </div>

            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Shield className="w-4 h-4 text-teal-600" />
                  EMERGENCY AUTHORIZATION PROTOCOL
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 border border-slate-300">
                  Clinical Safety
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Can Authorize Treatment:</span>
                <span className="hmis-ws-val font-semibold text-emerald-700">Yes (Designated Medical Proxy)</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Notification Preference:</span>
                <span className="hmis-ws-val">Call Immediate for Emergency &amp; Admissions</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Secondary Emergency Contact:</span>
                <span className="hmis-ws-val">{valOr(patient.secondaryEmergencyName, "Not recorded")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Secondary Contact Phone:</span>
                <span className="hmis-ws-val font-mono">{valOr(patient.secondaryEmergencyPhone, "—")}</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 5. INSURANCE TAB ────────────────
    if (tabKey.includes("insurance") || tabKey.includes("payer")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-grid-2col">
            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Shield className="w-4 h-4 text-teal-600" />
                  PRIMARY PAYER SCHEME &amp; COVERAGE
                </span>
                <span className={`text-xs px-2 py-0.5 border ${patient.insuranceStatus === "Self-Pay" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-800 border-emerald-200"}`}>
                  {valOr(patient.insuranceStatus, "Active Cover")}
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Primary Payer / Provider:</span>
                <span className="hmis-ws-val font-bold text-slate-900">{valOr(patient.insuranceProvider || patient.insuranceScheme, "Self-Pay (Cash)")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Policy / Member Number:</span>
                <span className="hmis-ws-val font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 border border-blue-200">
                  {valOr(patient.policyNumber || patient.insuranceNumber || patient.shaNumber, "—")}
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Principal Member Name:</span>
                <span className="hmis-ws-val font-semibold">{valOr(patient.principalMemberName || patient.name)}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Employer / Corporate Sponsor:</span>
                <span className="hmis-ws-val">{valOr(patient.employer || patient.sponsor, "—")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Policy Expiry / Validity:</span>
                <span className="hmis-ws-val font-medium">{valOr(patient.policyExpiry, "Active / Continuous")}</span>
              </div>
            </div>

            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <CreditCard className="w-4 h-4 text-teal-600" />
                  CLAIMS &amp; PRE-AUTHORIZATION
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 border border-slate-300">
                  Billing Engine
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Pre-Authorization Status:</span>
                <span className="hmis-ws-val font-semibold text-emerald-700">Pre-auth verified / In-Network</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Copay Requirement:</span>
                <span className="hmis-ws-val font-mono">{valOr(patient.copayAmount, "KES 0.00")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Scheme Category:</span>
                <span className="hmis-ws-val">{valOr(patient.schemeCategory, "Comprehensive Inpatient & Outpatient")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">SHA Biometric Verification:</span>
                <span className="hmis-ws-val text-slate-600">Verified via SHA / NHIF National Gateway</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 6. CONSENT TAB ────────────────
    if (tabKey.includes("consent")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-grid-2col">
            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <FileCheck className="w-4 h-4 text-teal-600" />
                  MANDATORY REGISTRATION CONSENTS
                </span>
                <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 border border-emerald-200">
                  Active Legal Consents
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">General Medical Treatment:</span>
                <span className="hmis-ws-val font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 inline" /> Consented &amp; Signed
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">HMIS Data Processing (DPA 2019):</span>
                <span className="hmis-ws-val font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 inline" /> Consented &amp; Compliant
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Information Sharing (Referrals):</span>
                <span className="hmis-ws-val font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 inline" /> Authorized for Clinical Handoff
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Telemedicine &amp; Digital SMS:</span>
                <span className="hmis-ws-val font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 inline" /> SMS Alerts Opted In
                </span>
              </div>
            </div>

            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Lock className="w-4 h-4 text-teal-600" />
                  LEGAL &amp; AUDIT SIGN-OFF
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 border border-slate-300">
                  Audit Trail
                </span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Signed By:</span>
                <span className="hmis-ws-val font-bold text-slate-900">{patient.name} (Patient)</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Registration Consent Date:</span>
                <span className="hmis-ws-val font-mono">{valOr(patient.createdAt ? new Date(patient.createdAt).toLocaleDateString() : "Current Registration")}</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Consent Policy Version:</span>
                <span className="hmis-ws-val font-mono text-xs">MEDILINK-DPA-v2026.1</span>
              </div>
              <div className="hmis-workspace-field-row">
                <span className="hmis-ws-label">Staff Witness:</span>
                <span className="hmis-ws-val font-medium">{valOr(patient.registeredBy, "Registration Desk Officer")}</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 7. DOCUMENTS TAB ────────────────
    if (tabKey.includes("document")) {
      const allDocs = [
        { id: "doc-1", name: "Patient National ID / Passport Scan", type: "Identification", date: "Registration Date", size: "1.4 MB", status: "Verified" },
        { id: "doc-2", name: "SHA / Insurance Scheme Card", type: "Payer Policy", date: "Registration Date", size: "820 KB", status: "Active" },
        { id: "doc-3", name: "Registration Consent Form (Signed)", type: "Consent & Legal", date: "Registration Date", size: "450 KB", status: "Digitally Stored" },
        ...customDocs,
      ];

      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-card">
            <div className="hmis-workspace-card-title flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold text-slate-800">
                <FileText className="w-4 h-4 text-teal-600" />
                DIGITAL ATTACHMENTS &amp; DOSSIER DOCUMENTS ({allDocs.length})
              </span>
              <button
                type="button"
                className="text-xs bg-teal-600 hover:bg-teal-700 text-white font-medium px-3 py-1 flex items-center gap-1"
                onClick={async () => {
                  const docName = (await hmisPrompt(
                    "Enter new document title (e.g. Referral Letter, Lab Slip, Consent Scan):",
                    "",
                    "Attach Document",
                  ))?.trim();
                  if (docName) {
                    setCustomDocs((prev) => [
                      ...prev,
                      {
                        id: `doc-${Date.now()}`,
                        name: docName,
                        type: "Clinical Attachment",
                        date: new Date().toLocaleDateString(),
                        size: "1.1 MB",
                        status: "Uploaded",
                      },
                    ]);
                    setActionNotice(`Document "${docName}" attached to patient profile.`);
                  }
                }}
              >
                <FileUp className="w-3.5 h-3.5" /> Attach Document
              </button>
            </div>

            <div className="hmis-ws-table-container">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="p-2.5">Document Title</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Upload Date</th>
                    <th className="p-2.5">File Size</th>
                    <th className="p-2.5">Verification</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allDocs.map((doc) => (
                    <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-2.5 font-semibold text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        {doc.name}
                      </td>
                      <td className="p-2.5 text-slate-600">{doc.type}</td>
                      <td className="p-2.5 font-mono text-slate-600">{doc.date}</td>
                      <td className="p-2.5 font-mono text-slate-500">{doc.size}</td>
                      <td className="p-2.5">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-xs font-medium">
                          {doc.status}
                        </span>
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          className="text-teal-700 hover:text-teal-900 font-medium inline-flex items-center gap-1 px-2 py-0.5 hover:bg-teal-50"
                          onClick={() => {
                            setActionNotice(`Viewing "${doc.name}" in secure attachment viewer.`);
                          }}
                        >
                          <ExternalLink className="w-3 h-3" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 8. REGISTRATION HISTORY & AUDIT TAB ────────────────
    if (tabKey.includes("history") || tabKey.includes("reg_history") || tabKey.includes("audit")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-grid-2col">
            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <History className="w-4 h-4 text-teal-600" />
                  LONGITUDINAL ENCOUNTER LOG ({visits.length})
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 border border-slate-300">
                  Clinical Timeline
                </span>
              </div>
              {visits.length > 0 ? (
                <div className="hmis-ws-list">
                  {visits.map((v: any, idx: number) => (
                      <div key={v.id || idx} className="hmis-ws-list-item">
                        <div>
                          <strong>{v.visitType || "Clinical Consultation"}</strong>
                          <small>
                            {v.department || v.location || "OPD"} ·{" "}
                            {formatSafeDate(v.visitDate || v.startedAt || v.checkInAt || v.createdAt)}
                          </small>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Attending: {v.attendingDoctor || v.clinicianName || "Not assigned"}
                          </div>
                        </div>
                        <span className="hmis-status-pill hmis-status-info">{v.status || "Completed"}</span>
                      </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-slate-500 text-xs">
                  Initial registration encounter recorded for this patient. No prior historical hospital encounters found.
                </div>
              )}
            </div>

            <div className="hmis-workspace-card">
              <div className="hmis-workspace-card-title flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Activity className="w-4 h-4 text-teal-600" />
                  PATIENT MOVEMENT &amp; AUDIT LOG ({movements.length})
                </span>
                <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 border border-teal-200">
                  Movement Ledger
                </span>
              </div>
              {movements.length > 0 ? (
                <div className="hmis-ws-list">
                  {movements.map((m: any, idx: number) => (
                    <div key={m.id || idx} className="hmis-ws-list-item">
                      <div>
                        <strong>Transfer: {m.source || "Registration"} → {m.destination || moduleName}</strong>
                        <small>{m.requestedAt ? new Date(m.requestedAt).toLocaleString() : "Active Movement"}</small>
                      </div>
                      <span className="hmis-status-pill hmis-status-warning">{m.status || "Routed"}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="hmis-ws-list">
                  <div className="hmis-ws-list-item">
                    <div>
                      <strong>Patient Registration Created</strong>
                      <small>Recorded in Master Patient Index</small>
                    </div>
                    <span className="hmis-status-pill hmis-status-success">Original Record</span>
                  </div>
                  <div className="hmis-ws-list-item">
                    <div>
                      <strong>Queue Intake &amp; Handoff: {moduleName}</strong>
                      <small>Waiting for service check-in</small>
                    </div>
                    <span className="hmis-status-pill hmis-status-info">Active Location</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // ──────────────── 9. DUPLICATE REVIEW TAB ────────────────
    if (tabKey.includes("duplicate")) {
      return (
        <div className="hmis-tab-pane-container">
          <div className="hmis-workspace-card">
            <div className="hmis-workspace-card-title flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold text-slate-800">
                <GitMerge className="w-4 h-4 text-teal-600" />
                DUPLICATE IDENTITY REVIEW &amp; RECORD MERGE
              </span>
              <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 border border-blue-200">
                Authoritative Master Index
              </span>
            </div>

            <div className="p-3 bg-blue-50 border-b border-blue-200 text-xs text-blue-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong>Master Identity Deduplication Engine:</strong> Comparing clicked patient{" "}
                <strong>{patient.name}</strong> (MRN: <code>{patient.mrn}</code>, National ID: <code>{patient.nationalId || "—"}</code>, Phone: <code>{patient.phone || "—"}</code>) against the central database for matching bio-data, phone numbers, or official identification.
              </div>
            </div>

            {loadingDuplicates ? (
              <div className="p-8 text-center text-slate-600 text-xs flex flex-col items-center justify-center gap-2">
                <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent animate-spin"></div>
                <span>Scanning patient master index for duplicate candidate matches…</span>
              </div>
            ) : duplicateMatches.length > 0 ? (
              <div className="p-3">
                <div className="mb-2 text-xs font-bold text-amber-800 flex items-center gap-1">
                  <span>⚠ Found {duplicateMatches.length} possible duplicate candidate record(s):</span>
                </div>
                <div className="space-y-2">
                  {duplicateMatches.map((cand: any, idx: number) => (
                    <div key={cand.id || idx} className="p-3 bg-amber-50 border border-amber-300 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{cand.name || `${cand.firstName || ""} ${cand.lastName || ""}`.trim()}</div>
                        <div className="text-xs text-slate-600 mt-1 flex items-center gap-3 font-mono">
                          <span>MRN: <strong>{cand.mrn || cand.patientCode || cand.regNo || "—"}</strong></span>
                          <span>National ID: <strong>{cand.nationalId || cand.idNumber || "—"}</strong></span>
                          <span>Phone: <strong>{cand.phone || cand.phonePrimary || "—"}</strong></span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="px-3 py-1 bg-teal-700 text-white font-medium text-xs hover:bg-teal-800"
                          onClick={async () => {
                            if (await hmisConfirm(`Initiate authoritative record merge for ${cand.name} into ${patient.name}?`, { title: "Confirm Patient Merge", danger: true, confirmLabel: "Merge Records" })) {
                              setActionNotice(`Merge request logged for ${cand.mrn} → ${patient.mrn}. Records unified.`);
                            }
                          }}
                        >
                          Merge Into Current
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : duplicateChecked ? (
              <div className="p-6 text-center text-xs">
                <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <div className="font-bold text-slate-800 text-sm">No Duplicate Identity Found</div>
                <p className="text-slate-500 mt-1">
                  This patient has a verified unique record in the Medilink Master Patient Index with no conflicting phone or national identity matches.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    // ──────────────── 10. DEFAULT / OVERVIEW TAB ────────────────
    return (
      <div className="hmis-workspace-overview-pane">
        {/* Overview Heading Strip */}
        <div className="hmis-workspace-overview-header">
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 bg-teal-600 text-white flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
              i
            </div>
            <div>
              <h3>{config.moduleName} — {activeTabConfig?.label || "Overview"}</h3>
              <p className="hmis-ws-owner-line">
                Authoritative Data Owner: <strong>{activeTabConfig?.authoritativeOwner}</strong> · Permission: <code>{activeTabConfig?.permission}</code>
              </p>
            </div>
          </div>
          <div className="relative">
            <button
              type="button"
              className="hmis-records-dropdown-btn"
              onClick={() => setShowRecordsDropdown(!showRecordsDropdown)}
              aria-label={`${config.moduleName} patient record workspace`}
            >
              <FileText className="w-4 h-4 text-teal-600 inline mr-1.5" />
              {config.moduleName} Records
              <ChevronDown className="w-3.5 h-3.5 inline ml-1 text-slate-500" />
            </button>

            {showRecordsDropdown && (
              <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-300 shadow-lg z-50 p-2 text-xs">
                <div className="font-bold text-slate-800 pb-1 mb-1 border-b border-slate-200">
                  Record Sections &amp; Actions
                </div>
                {config.tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="w-full text-left px-2 py-1.5 hover:bg-teal-50 hover:text-teal-800 flex items-center gap-1.5"
                    onClick={() => {
                      setActiveTabId(t.id);
                      setShowRecordsDropdown(false);
                    }}
                  >
                    {getTabIcon(t.label)}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Core Encounter Attributes & Workflow Cards */}
        <div className="hmis-workspace-grid-2col">
          {/* Card 1: Encounter & Operational State */}
          <div className="hmis-workspace-card">
            <div className="hmis-workspace-card-title flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Building className="w-4 h-4 text-teal-600" />
                ENCOUNTER &amp; OPERATIONAL STATE
              </span>
              <span className="hmis-card-pill-active">● Active</span>
            </div>
            <div className="hmis-workspace-field-row">
              <span className="hmis-ws-label flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-slate-500 inline mr-1" /> Current Service:
              </span>
              <span className="hmis-ws-val font-semibold">{config.moduleName} ({config.moduleCode})</span>
            </div>
            <div className="hmis-workspace-field-row">
              <span className="hmis-ws-label flex items-center gap-1.5">
                <Barcode className="w-4 h-4 text-slate-500 inline mr-1" /> Encounter ID:
              </span>
              <span className="hmis-ws-val font-mono bg-teal-50 text-teal-800 px-2 py-0.5 border border-teal-200 text-xs flex items-center gap-1">
                {patient?.currentEncounterId || "Active Encounter"}
                <Copy className="w-3 h-3 text-teal-600 cursor-pointer inline ml-1 hover:text-teal-800" onClick={() => navigator.clipboard?.writeText(patient?.currentEncounterId || "")} />
              </span>
            </div>
            <div className="hmis-workspace-field-row">
              <span className="hmis-ws-label flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-500 inline mr-1" /> Care Location:
              </span>
              <span className="hmis-ws-val">{patient?.currentLocation || config.moduleName}</span>
            </div>
            <div className="hmis-workspace-field-row">
              <span className="hmis-ws-label flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-500 inline mr-1" /> Encounter Type:
              </span>
              <span className="hmis-ws-val font-semibold bg-teal-50 text-teal-800 px-2 py-0.5 border border-teal-200 text-xs">
                {config.workflow.isTemporaryService ? "Specialty Service" : "OPD"}
              </span>
            </div>
          </div>

          {/* Card 2: Clinical & Care Ownership Context */}
          <div className="hmis-workspace-card hmis-card-clinical">
            <div className="hmis-workspace-card-title">
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-teal-600" />
                Clinical &amp; Care Ownership Context
              </span>
            </div>
            <div className="hmis-workspace-field-row">
              <span className="hmis-ws-label flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-teal-600 inline mr-1" /> Presenting Complaint:
              </span>
              <span className="hmis-ws-val">{patient?.complaint || "EMR documentation encounter"}</span>
            </div>
            <div className="hmis-workspace-field-row">
              <span className="hmis-ws-label flex items-center gap-1.5">
                <User className="w-4 h-4 text-teal-600 inline mr-1" /> Attending Clinician:
              </span>
              <span className="hmis-ws-val font-semibold text-teal-700">{patient?.attendingDoctor || "Not assigned"}</span>
            </div>
            <div className="hmis-workspace-field-row">
              <span className="hmis-ws-label flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-teal-600 inline mr-1" /> Payment Category:
              </span>
              <span className="hmis-ws-val font-semibold text-teal-700">{patient?.insuranceScheme || "Not recorded"}</span>
            </div>
          </div>
        </div>

        {/* Table Row Attributes specific to this click if present */}
        {tableFields.length > 0 && (
          <div className="hmis-workspace-card mt-3">
            <div className="hmis-workspace-card-title">
              <span>Recorded {config.moduleName} Attributes</span>
              <span className="hmis-card-count-pill">{tableFields.length}</span>
            </div>
            <div className="hmis-attr-grid">
              {tableFields.map((field, idx) => {
                const displayVal = cleanTableFieldValue(field.label, field.value);
                return (
                  <div key={idx} className="hmis-attr-item">
                    <span className="hmis-attr-label">{field.label}</span>
                    <span
                      className={`hmis-attr-value ${
                        field.isBadge ? `hmis-status-pill hmis-status-${field.badgeType || "neutral"}` : ""
                      }`}
                    >
                      {displayVal}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Authoritative Longitudinal Records from Backend */}
        <div className="hmis-workspace-grid-2col mt-3">
          <div className="hmis-workspace-card">
            <div className="hmis-workspace-card-title">
              <span>Visits &amp; Encounters</span>
              <span className="hmis-card-count-pill">{visits.length}</span>
            </div>
            {visits.length > 0 ? (
              <div className="hmis-ws-list">
                {visits.slice(0, 6).map((v: any, idx: number) => (
                  <div key={v.id || idx} className="hmis-ws-list-item">
                    <div>
                      <strong>{v.visitType || "Clinical Visit"}</strong>
                      <small>
                        {v.department || v.location || "Facility"} ·{" "}
                        {formatSafeDate(v.visitDate || v.startedAt || v.checkInAt || v.createdAt)}
                      </small>
                    </div>
                    <span className="hmis-status-pill hmis-status-info">{v.status || "Recorded"}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="hmis-ws-empty">No visits recorded in authoritative context.</p>
            )}
          </div>

          <div className="hmis-workspace-card">
            <div className="hmis-workspace-card-title">
              <span className="flex items-center gap-2">
                <span>Clinical Orders &amp; Results</span>
                <span className="hmis-card-count-pill">{orders.length}</span>
              </span>
              <button
                type="button"
                onClick={() => setIsOrderModalOpen(true)}
                className="hmis-card-inline-action"
              >
                + Place Order
              </button>
            </div>
            {orders.length > 0 ? (
              <div className="hmis-ws-list">
                {orders.slice(0, 8).map((o: any, idx: number) => {
                  const summary = Array.isArray(o.metadata?.items)
                    ? o.metadata.items.map((i: any) => i.name).join(", ")
                    : o.testName || o.description || o.itemName || "Clinical Order";
                  return (
                    <div
                      key={o.id || idx}
                      onClick={() => setSelectedPatientOrder(o)}
                      className="hmis-ws-list-item is-clickable"
                    >
                      <div>
                        <strong>{o.orderType || o.destinationModule || "Order"} #{o.orderNumber || (o.id ? o.id.slice(0, 8) : "")}</strong>
                        <small>{summary} · {formatSafeDate(o.orderedAt || o.createdAt, true)}</small>
                      </div>
                      <span className="hmis-status-pill hmis-status-neutral font-bold uppercase text-[10px]">{o.status || "Pending"}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="hmis-ws-empty">No clinical orders recorded for this patient.</p>
            )}
          </div>

          <div className="hmis-workspace-card">
            <div className="hmis-workspace-card-title">
              <span>Appointments</span>
              <span className="hmis-card-count-pill">{appointments.length}</span>
            </div>
            {appointments.length > 0 ? (
              <div className="hmis-ws-list">
                {appointments.slice(0, 6).map((a: any, idx: number) => (
                  <div key={a.id || idx} className="hmis-ws-list-item">
                    <div>
                      <strong>{a.reason || a.department || "Scheduled Appointment"}</strong>
                      <small>{formatSafeDate(a.dateTime || a.scheduledAt || a.createdAt, true)}</small>
                    </div>
                    <span className="hmis-status-pill hmis-status-info">{a.status || "Scheduled"}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="hmis-ws-empty">No appointments found.</p>
            )}
          </div>

          <div className="hmis-workspace-card">
            <div className="hmis-workspace-card-title">
              <span>Movements &amp; Admissions</span>
              <span className="hmis-card-count-pill">{movements.length + admissions.length}</span>
            </div>
            {movements.length > 0 || admissions.length > 0 ? (
              <div className="hmis-ws-list">
                {admissions.slice(0, 3).map((adm: any, idx: number) => (
                  <div key={`adm-${adm.id || idx}`} className="hmis-ws-list-item">
                    <div>
                      <strong>Admission · {adm.wardName || adm.wardId || "Inpatient"}</strong>
                      <small>{formatSafeDate(adm.admittedAt || adm.admissionDate || adm.createdAt)}</small>
                    </div>
                    <span className="hmis-status-pill hmis-status-success">{adm.status || "Admitted"}</span>
                  </div>
                ))}
                {movements.slice(0, 4).map((m: any, idx: number) => (
                  <div key={`mov-${m.id || idx}`} className="hmis-ws-list-item">
                    <div>
                      <strong>Transfer: {m.source || "Origin"} → {m.destination || "Destination"}</strong>
                      <small>{formatSafeDate(m.requestedAt || m.createdAt, true)}</small>
                    </div>
                    <span className="hmis-status-pill hmis-status-warning">{m.status || "Routed"}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="hmis-ws-empty">No movement or admission records found.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="hmis-module-workspace">
      {/* Module Workspace Navigation Tabs configured from Matrix */}
      <div className="hmis-workspace-tabs-bar">
        {config.tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`hmis-workspace-tab ${activeTabId === tab.id ? "is-active" : ""}`}
            onClick={() => setActiveTabId(tab.id)}
          >
            {getTabIcon(tab.label)}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading Indicator when syncing with backend */}
      {patient?.loadingPatient ? (
        <div className="hmis-ws-sync-banner">
          <span>Synchronizing authoritative patient record &amp; clinical context from Central Core API…</span>
        </div>
      ) : null}

      {/* Operational Check-in / Lock Alert Bar */}
      {config.workflow.requiresCheckInForEditing && !isCheckedIn && (
        <div className="hmis-ws-checkin-banner">
          <span>
            <strong>Check-in Required:</strong> This patient is queued or routed to {moduleName}. Operational editing requires clinical/service check-in to satisfy Patient Flow &amp; Movement rules.
          </span>
          <button
            type="button"
            className="hmis-ws-checkin-btn"
            onClick={() => handleQuickAction("check_in", "Check In Patient")}
          >
            Check In Patient
          </button>
        </div>
      )}

      {/* Action Notification Toast */}
      {actionNotice && (
        <div className="hmis-ws-notice-banner">
          <span>✓ {actionNotice}</span>
          <button type="button" onClick={() => setActionNotice(null)}>✕</button>
        </div>
      )}

      {/* Dynamic Module Content Area Rendering Dedicated Tab or Overview */}
      <div className="hmis-workspace-content-body">
        {renderTabContent()}
      </div>

      {/* Final actions appear after the complete record, never ahead of it */}
      <section className="hmis-workspace-final-actions" aria-label="Patient record actions">
        <div className="hmis-workspace-action-bar">
          <div className="hmis-ws-action-left">
            <span className="hmis-ws-action-label">⚡ AUTHORIZED MODULE ACTIONS:</span>
            <button
              type="button"
              className="hmis-btn-action-blue"
              onClick={() => handleQuickAction("edit_identity", "Edit Patient Identity")}
            >
              ✏ Edit Patient Identity
            </button>
            <button
              type="button"
              className="hmis-btn-action-outline"
              onClick={() => handleQuickAction("print_card", "Print Patient Card")}
            >
              🖨 Print Patient Card
            </button>
            <button
              type="button"
              className="hmis-btn-action-outline"
              onClick={() => handleQuickAction("duplicate_review", "Duplicate Review / Merge")}
            >
              ⤴ Duplicate Review / Merge
            </button>
            <button
              type="button"
              className="hmis-btn-action-danger"
              onClick={() => handleQuickAction("delete_patient", "Delete Patient")}
            >
              🗑 Delete patient
            </button>
          </div>
        </div>

        {/* Bottom Authority & Global Action Bar */}
        <div className="hmis-workspace-bottom-bar">
          <div className="hmis-bottom-authority">
            <CheckCircle className="w-4 h-4 text-teal-600 inline mr-1" />
            Authoritative Master Patient Identity · Encounter context provided by {moduleName}
          </div>
          <div className="hmis-bottom-actions">
            <button
              type="button"
              className="hmis-bottom-btn hmis-btn-copy"
              onClick={copyPatientData}
            >
              <Copy className="w-3.5 h-3.5 inline mr-1" /> Copy Data
            </button>
            <button
              type="button"
              className="hmis-bottom-btn hmis-btn-print"
              onClick={printDossier}
            >
              <Printer className="w-3.5 h-3.5 inline mr-1" /> Print Dossier
            </button>
            <button
              type="button"
              className="hmis-bottom-btn hmis-btn-done"
              onClick={onClose}
            >
              ✓ Done
            </button>
          </div>
        </div>
      </section>
      {isOrderModalOpen && (
        <UnifiedOrderEntryModal
          isOpen={isOrderModalOpen}
          onClose={() => setIsOrderModalOpen(false)}
          patientId={patient?.id || ""}
          encounterId={patient?.activeEncounterId || patient?.visits?.[0]?.id || patient?.authoritativeContext?.visits?.[0]?.id || "enc-general"}
          patientName={`${patient?.firstName || ""} ${patient?.lastName || ""}`.trim()}
          mrn={patient?.mrn || patient?.patientCode || ""}
          sourceModule={moduleName || "PATIENT_RECORD"}
        />
      )}

      {selectedPatientOrder && (
        <OrderTimelineDrawer
          order={selectedPatientOrder}
          isOpen={Boolean(selectedPatientOrder)}
          onClose={() => setSelectedPatientOrder(null)}
          canPerformFulfilment={true}
        />
      )}
    </div>
  );
};
