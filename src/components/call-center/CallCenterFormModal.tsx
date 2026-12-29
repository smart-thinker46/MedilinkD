import { type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckSquare,
  Delete,
  FileText,
  Headphones,
  Megaphone,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  Radio,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { StagedFormModal, type StagedFormStage } from "../workspace/StagedFormModal";

export type CallCenterDialogType =
  | ""
  | "call"
  | "followup"
  | "campaign"
  | "queue"
  | "agent"
  | "settings"
  | "number"
  | "note"
  | "transfer"
  | "device"
  | "ring_group"
  | "conference"
  | "emergency";

export type Row = Record<string, any>;

export interface CallCenterFormModalProps {
  dialog: CallCenterDialogType;
  saving: string;
  onClose: () => void;
  onSelectDialog?: (next: CallCenterDialogType) => void;
  onSubmit: (event: FormEvent, type: CallCenterDialogType) => void;
  call: {
    recipient: string;
    patientId: string;
    recipientType: string;
    purpose: string;
    callingMode: string;
    callbackNumber: string;
  };
  setCall: (next: CallCenterFormModalProps["call"]) => void;
  followUp: {
    patientId: string;
    category: string;
    purpose: string;
    scheduledAt: string;
    priority: string;
  };
  setFollowUp: (next: CallCenterFormModalProps["followUp"]) => void;
  campaign: {
    name: string;
    category: string;
    startsAt: string;
    endsAt: string;
    maxAttempts: string;
  };
  setCampaign: (next: CallCenterFormModalProps["campaign"]) => void;
  queueForm: {
    name: string;
    department: string;
    strategy: string;
  };
  setQueueForm: (next: CallCenterFormModalProps["queueForm"]) => void;
  agentForm: {
    staffId: string;
    extension: string;
    department: string;
  };
  setAgentForm: (next: CallCenterFormModalProps["agentForm"]) => void;
  numberForm: {
    number: string;
    label: string;
    direction: string;
  };
  setNumberForm: (next: CallCenterFormModalProps["numberForm"]) => void;
  noteForm: {
    note: string;
    outcome: string;
    clinicalEscalation: boolean;
  };
  setNoteForm: (next: CallCenterFormModalProps["noteForm"]) => void;
  transferForm: {
    to: string;
  };
  setTransferForm: (next: CallCenterFormModalProps["transferForm"]) => void;
  deviceForm: {
    deviceName: string;
    platform: string;
    extension: string;
  };
  setDeviceForm: (next: CallCenterFormModalProps["deviceForm"]) => void;
  ringGroupForm: {
    name: string;
    extension: string;
    department: string;
    strategy: string;
  };
  setRingGroupForm: (next: CallCenterFormModalProps["ringGroupForm"]) => void;
  conferenceForm: {
    name: string;
    roomNumber: string;
    pin: string;
  };
  setConferenceForm: (next: CallCenterFormModalProps["conferenceForm"]) => void;
  emergencyForm: {
    title: string;
    message: string;
    severity: string;
  };
  setEmergencyForm: (next: CallCenterFormModalProps["emergencyForm"]) => void;
  settingsForm: Row;
  setSettingsForm: (next: Row) => void;
}

interface DialogMeta {
  kicker: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  tone: "teal" | "blue" | "danger";
  icon: typeof PhoneCall;
  invariants: string[];
}

const DIALOG_META: Record<Exclude<CallCenterDialogType, "">, DialogMeta> = {
  call: {
    kicker: "OUTBOUND TELEPHONY",
    title: "Start an outbound call",
    subtitle: "Validate recipient number, calling mode, and clinical purpose before carrier dispatch.",
    submitLabel: "Initiate Call",
    tone: "teal",
    icon: PhoneCall,
    invariants: [
      "E.164 validation & daily attempt caps enforced",
      "Patient opt-out & calling hours checked",
      "Idempotency key prevents duplicate dialing",
    ],
  },
  followup: {
    kicker: "CARE CONTINUITY",
    title: "Schedule a follow-up",
    subtitle: "Queue a scheduled patient outreach task with clinical priority and target window.",
    submitLabel: "Schedule Follow-Up",
    tone: "blue",
    icon: CalendarClock,
    invariants: [
      "Linked to authoritative patient MRN / ID",
      "Appears in Agent Workspace at scheduled time",
      "Urgent items surface at top of queue",
    ],
  },
  campaign: {
    kicker: "POPULATION OUTREACH",
    title: "Create calling campaign",
    subtitle: "Define an authorized outbound outreach campaign with retry limits and active window.",
    submitLabel: "Create Campaign",
    tone: "teal",
    icon: Megaphone,
    invariants: [
      "Respects patient opt-out preferences",
      "Bounded by configured start & end timestamps",
      "Enforces maximum retry attempt cap",
    ],
  },
  queue: {
    kicker: "INBOUND ROUTING",
    title: "Create call queue",
    subtitle: "Configure a departmental inbound queue and agent distribution strategy.",
    submitLabel: "Create Queue",
    tone: "teal",
    icon: BellRing,
    invariants: [
      "Scoped to authenticated facility",
      "Supports Longest Idle, Round Robin & Priority",
      "Real-time wait metrics reported on Overview",
    ],
  },
  agent: {
    kicker: "WORKFORCE PROVISIONING",
    title: "Register telephony agent",
    subtitle: "Bind an existing hospital staff record to an internal extension and department.",
    submitLabel: "Register Agent",
    tone: "blue",
    icon: Headphones,
    invariants: [
      "Must reference an existing active staff ID",
      "Extension mapped to facility dialplan",
      "Availability tracked in real time",
    ],
  },
  number: {
    kicker: "DID & LINE INVENTORY",
    title: "Register telephone number",
    subtitle: "Provision a facility Direct Inward Dialing (DID) or outbound caller ID line.",
    submitLabel: "Register Number",
    tone: "teal",
    icon: PhoneIncoming,
    invariants: [
      "Must match E.164 international format",
      "Direction controls inbound/outbound eligibility",
      "Audited in Telephony Settings",
    ],
  },
  settings: {
    kicker: "CARRIER & GATEWAY",
    title: "Telephony configuration",
    subtitle: "Configure the authoritative voice gateway, outbound caller ID, and compliance policies.",
    submitLabel: "Save Configuration",
    tone: "teal",
    icon: Settings2,
    invariants: [
      "API secrets managed strictly via environment vault",
      "Webhook signatures verified before status updates",
      "Recording policy governed by legal consent rules",
    ],
  },
  transfer: {
    kicker: "LIVE CALL CONTROL",
    title: "Transfer active call",
    subtitle: "Route the active call leg to another internal extension or external E.164 number.",
    submitLabel: "Request Transfer",
    tone: "blue",
    icon: PhoneForwarded,
    invariants: [
      "Requires provider transfer capability",
      "Source leg logged in Call History & Audit",
      "Preserves encounter & patient context",
    ],
  },
  note: {
    kicker: "CALL DOCUMENTATION",
    title: "Document call outcome",
    subtitle: "Record structured clinical or operational notes and flag escalations if required.",
    submitLabel: "Save Call Note",
    tone: "blue",
    icon: FileText,
    invariants: [
      "Attached permanently to call & audit trail",
      "Clinical escalation alerts qualified staff",
      "Visible in authorized call history",
    ],
  },
  device: {
    kicker: "SIP / WEBRTC ENDPOINT",
    title: "Register SIP device",
    subtitle: "Provision a desktop, mobile, browser WebRTC, or hardware IP phone on the local PBX.",
    submitLabel: "Register Device",
    tone: "teal",
    icon: Radio,
    invariants: [
      "Issues local SIP credentials & WSS endpoint",
      "SIP password shown only on initial registration",
      "Device can be revoked anytime from Devices tab",
    ],
  },
  ring_group: {
    kicker: "DEPARTMENTAL HUNTING",
    title: "Create ring group",
    subtitle: "Group multiple extensions under a single virtual number with a hunt strategy.",
    submitLabel: "Create Ring Group",
    tone: "teal",
    icon: Users,
    invariants: [
      "Virtual extension range: 800–898",
      "Supports Ring All, Sequential & Round Robin",
      "Routes unanswered calls per PBX policy",
    ],
  },
  conference: {
    kicker: "MULTI-PARTY BRIDGE",
    title: "Start voice conference",
    subtitle: "Launch a hospital Asterisk ConfBridge audio room for clinical case reviews.",
    submitLabel: "Start Conference",
    tone: "blue",
    icon: Users,
    invariants: [
      "Conference room range: 900–998",
      "Optional moderator/participant security PIN",
      "Participants dial or transfer to room extension",
    ],
  },
  emergency: {
    kicker: "CRITICAL ALERT DISPATCH",
    title: "Trigger emergency broadcast",
    subtitle: "Dispatch a hospital-wide priority audio & alert broadcast to emergency ring groups.",
    submitLabel: "Dispatch Emergency Broadcast",
    tone: "danger",
    icon: ShieldAlert,
    invariants: [
      "Targets Extension 911 & all emergency ring groups",
      "Every registered PBX endpoint receives alert",
      "Full operator audit & acknowledgement tracking",
    ],
  },
};

function DialPad({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "0", "#"];
  return (
    <div className="cc-dialpad-box" aria-label="Telephone dialer">
      <div className="cc-dialpad-screen">
        <span>DIALPAD INPUT</span>
        <strong>{value || "+254…"}</strong>
      </div>
      <div className="cc-dialpad-grid">
        {digits.map((digit) => (
          <button type="button" key={digit} onClick={() => onChange(`${value}${digit}`)}>
            {digit}
          </button>
        ))}
      </div>
      <div className="cc-dialpad-controls">
        <button type="button" onClick={() => onChange("+254")}>
          +254
        </button>
        <button type="button" onClick={() => onChange(value.slice(0, -1))}>
          <Delete size={14} /> Backspace
        </button>
        <button type="button" onClick={() => onChange("")}>
          Clear
        </button>
      </div>
    </div>
  );
}

function SectionBlock({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="cc-form-section">
      <div className="cc-form-section-head">
        <h3>{title}</h3>
        {description ? <p>{description}</p> : null}
      </div>
      <div className="cc-form-grid">{children}</div>
    </div>
  );
}

export default function CallCenterFormModal(props: CallCenterFormModalProps) {
  const {
    dialog,
    saving,
    onClose,
    onSelectDialog,
    onSubmit,
    call,
    setCall,
    followUp,
    setFollowUp,
    campaign,
    setCampaign,
    queueForm,
    setQueueForm,
    agentForm,
    setAgentForm,
    numberForm,
    setNumberForm,
    noteForm,
    setNoteForm,
    transferForm,
    setTransferForm,
    deviceForm,
    setDeviceForm,
    ringGroupForm,
    setRingGroupForm,
    conferenceForm,
    setConferenceForm,
    emergencyForm,
    setEmergencyForm,
    settingsForm,
    setSettingsForm,
  } = props;

  if (!dialog) return null;

  const meta = DIALOG_META[dialog];

  const stagesByGroup: ReadonlyArray<StagedFormStage<Exclude<CallCenterDialogType, "">>> =
    dialog === "call" || dialog === "followup" || dialog === "campaign"
      ? [
          { key: "call", title: "Outbound Call", subtitle: "Dial & dispatch" },
          { key: "followup", title: "Follow-Up", subtitle: "Care outreach" },
          { key: "campaign", title: "Campaign", subtitle: "Population queue" },
        ]
      : dialog === "transfer" || dialog === "note"
        ? [
            { key: "transfer", title: "Transfer Call", subtitle: "Route live leg" },
            { key: "note", title: "Call Outcome", subtitle: "Notes & escalation" },
          ]
        : dialog === "settings" || dialog === "emergency"
          ? [
              { key: "settings", title: "Telephony Config", subtitle: "Carrier & policy" },
              { key: "emergency", title: "Emergency Alert", subtitle: "Broadcast dispatch" },
            ]
          : [
              { key: "queue", title: "Call Queue", subtitle: "Inbound routing" },
              { key: "agent", title: "Agent", subtitle: "Staff extension" },
              { key: "number", title: "DID Line", subtitle: "Phone numbers" },
              { key: "device", title: "SIP Device", subtitle: "Endpoint setup" },
              { key: "ring_group", title: "Ring Group", subtitle: "Dept hunting" },
              { key: "conference", title: "Conference", subtitle: "Audio bridge" },
            ];

  return (
    <StagedFormModal
      open={Boolean(dialog)}
      onClose={onClose}
      moduleTitle="Call Center & Telephony"
      moduleSubtitle={meta.kicker}
      stages={stagesByGroup}
      activeStage={dialog}
      onStageChange={onSelectDialog ? (next) => onSelectDialog(next) : undefined}
      heading={meta.title}
      description={meta.subtitle}
      banner={{
        label: "SERVICE INVARIANTS",
        title: meta.title,
        line: meta.invariants[0] || "Central Core API · Facility-Scoped & Audited",
        chip: meta.tone === "danger" ? "CRITICAL" : meta.tone === "blue" ? "ACTIVE" : "READY",
        chipTone: meta.tone === "danger" ? "bad" : meta.tone === "blue" ? "mid" : "ok",
      }}
      onSubmit={(event) => onSubmit(event, dialog)}
      submitLabel={meta.submitLabel}
      saving={Boolean(saving)}
      hidePrevNext={!onSelectDialog}
    >
      <div className={`cc-staged-form-body is-${meta.tone}`}>
        <div className="cc-invariants-strip" style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", padding: "10px 12px", marginBottom: "14px", borderRadius: "8px", background: "rgba(15, 118, 110, 0.06)", border: "1px solid rgba(15, 118, 110, 0.16)", fontSize: "12px" }}>
          {meta.invariants.map((item) => (
            <span key={item} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <ShieldCheck size={13} />
              {item}
            </span>
          ))}
        </div>
              {dialog === "settings" ? (
                <>
                  <SectionBlock
                    title="Gateway &amp; Carrier Connection"
                    description="Select the active telephony provider and outbound caller identity for this facility."
                  >
                    <label className="cc-field">
                      <span className="cc-field-label">Telephony Provider</span>
                      <select
                        value={String(settingsForm.provider || "NONE")}
                        onChange={(e) => setSettingsForm({ ...settingsForm, provider: e.target.value })}
                      >
                        <option value="NONE">None (Disabled)</option>
                        <option value="AFRICASTALKING">Africa&apos;s Talking Voice</option>
                        <option value="TWILIO">Twilio Voice</option>
                        <option value="SIP_PBX">Local / Cloud SIP PBX</option>
                      </select>
                      <small className="cc-field-hint">
                        Voice carrier or PBX trunk used to originate and receive hospital calls.
                      </small>
                    </label>

                    <label className="cc-field">
                      <span className="cc-field-label">Outbound Caller Number</span>
                      <input
                        type="tel"
                        value={String(settingsForm.fromNumber || "")}
                        onChange={(e) => setSettingsForm({ ...settingsForm, fromNumber: e.target.value })}
                        placeholder="+254 7XX XXX XXX"
                      />
                      <small className="cc-field-hint">
                        Authorised E.164 trunk number displayed as Caller ID on outbound calls.
                      </small>
                    </label>

                    <label className="cc-field is-wide">
                      <span className="cc-field-label">Default Calling Mode</span>
                      <select
                        value={String(settingsForm.callingMode || "DIRECT_PSTN")}
                        onChange={(e) => setSettingsForm({ ...settingsForm, callingMode: e.target.value })}
                      >
                        <option value="DIRECT_PSTN">Direct PSTN (Provider default gateway)</option>
                        <option value="CLICK_TO_CALL">Click-to-call / Two-leg bridge</option>
                        <option value="PBX_EXTENSION">PBX Extension / Internal SIP trunk</option>
                      </select>
                      <small className="cc-field-hint">
                        Connection protocol used to bridge staff agents with patients or external numbers.
                      </small>
                    </label>
                  </SectionBlock>

                  <div className="cc-callout info">
                    <ShieldCheck size={17} />
                    <div>
                      <strong>Credential Security Policy</strong>
                      <p>
                        Provider API keys, auth tokens, and SIP trunk secrets are supplied securely through
                        server environment variables selected by the facility credential reference — never
                        stored or transmitted through this form.
                      </p>
                    </div>
                  </div>

                  <SectionBlock
                    title="Governance &amp; Operational Policies"
                    description="Control call recording compliance and cross-facility extension routing."
                  >
                    <label className="cc-toggle-card is-wide">
                      <input
                        type="checkbox"
                        checked={Boolean(settingsForm.recordingEnabled)}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, recordingEnabled: e.target.checked })
                        }
                      />
                      <div>
                        <strong>Enable call recording (where legally permitted)</strong>
                        <span>
                          Records audio for clinical quality assurance and dispute resolution in compliance
                          with hospital privacy consent policy.
                        </span>
                      </div>
                    </label>

                    <label className="cc-toggle-card is-wide">
                      <input
                        type="checkbox"
                        checked={Boolean(settingsForm.crossFacilityCalls)}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, crossFacilityCalls: e.target.checked })
                        }
                      />
                      <div>
                        <strong>Allow authorized cross-facility staff calls</strong>
                        <span>
                          Permits verified clinicians and coordinators to dial extensions across linked
                          hospital branches.
                        </span>
                      </div>
                    </label>
                  </SectionBlock>
                </>
              ) : null}

              {dialog === "call" ? (
                <div className="cc-call-split">
                  <div className="cc-call-fields">
                    <SectionBlock title="Recipient &amp; Encounter Context">
                      <label className="cc-field is-wide">
                        <span className="cc-field-label">Recipient Telephone Number *</span>
                        <input
                          type="tel"
                          value={call.recipient}
                          onChange={(e) => setCall({ ...call, recipient: e.target.value })}
                          placeholder="+254 7XX XXX XXX"
                          required
                        />
                        <small className="cc-field-hint">
                          Enter E.164 phone number or use the dialpad on the right.
                        </small>
                      </label>

                      <label className="cc-field">
                        <span className="cc-field-label">Recipient Type</span>
                        <select
                          value={call.recipientType}
                          onChange={(e) => setCall({ ...call, recipientType: e.target.value })}
                        >
                          <option value="PATIENT">Patient</option>
                          <option value="STAFF">Hospital Staff</option>
                          <option value="EXTERNAL">External Contact</option>
                        </select>
                        <small className="cc-field-hint">Determines opt-out and audit classification.</small>
                      </label>

                      <label className="cc-field">
                        <span className="cc-field-label">Patient ID / MRN (Optional)</span>
                        <input
                          value={call.patientId}
                          onChange={(e) => setCall({ ...call, patientId: e.target.value })}
                          placeholder="e.g. PAT-000123"
                        />
                        <small className="cc-field-hint">Links this call record to the patient chart.</small>
                      </label>

                      <label className="cc-field is-wide">
                        <span className="cc-field-label">Connection Method</span>
                        <select
                          value={call.callingMode}
                          onChange={(e) => setCall({ ...call, callingMode: e.target.value })}
                        >
                          <option value="DIRECT_PSTN">Direct PSTN (provider default)</option>
                          <option value="CLICK_TO_CALL">Click-to-call / bridge</option>
                          <option value="PBX_EXTENSION">PBX extension</option>
                        </select>
                        <small className="cc-field-hint">
                          The backend rejects modes not supported by the active telephony provider.
                        </small>
                      </label>

                      {call.callingMode === "CLICK_TO_CALL" ? (
                        <label className="cc-field is-wide">
                          <span className="cc-field-label">Agent Callback Number *</span>
                          <input
                            type="tel"
                            value={call.callbackNumber}
                            onChange={(e) => setCall({ ...call, callbackNumber: e.target.value })}
                            placeholder="+254 7XX XXX XXX"
                            required
                          />
                          <small className="cc-field-hint">
                            Your phone will ring first before bridging to the recipient.
                          </small>
                        </label>
                      ) : null}

                      <label className="cc-field is-wide">
                        <span className="cc-field-label">Call Purpose *</span>
                        <input
                          value={call.purpose}
                          onChange={(e) => setCall({ ...call, purpose: e.target.value })}
                          placeholder="e.g. Appointment confirmation, lab result notification..."
                          required
                        />
                        <small className="cc-field-hint">
                          Logged in the facility call center audit log.
                        </small>
                      </label>
                    </SectionBlock>
                  </div>

                  <div className="cc-call-dialer">
                    <DialPad
                      value={call.recipient}
                      onChange={(recipient) => setCall({ ...call, recipient })}
                    />
                  </div>
                </div>
              ) : null}

              {dialog === "followup" ? (
                <SectionBlock
                  title="Follow-Up Scheduling Details"
                  description="Assign a patient follow-up task to the outbound queue."
                >
                  <label className="cc-field">
                    <span className="cc-field-label">Patient ID *</span>
                    <input
                      value={followUp.patientId}
                      onChange={(e) => setFollowUp({ ...followUp, patientId: e.target.value })}
                      placeholder="Patient ID or MRN"
                      required
                    />
                    <small className="cc-field-hint">Master patient identifier from Registration.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Follow-Up Category</span>
                    <select
                      value={followUp.category}
                      onChange={(e) => setFollowUp({ ...followUp, category: e.target.value })}
                    >
                      <option value="APPOINTMENT_REMINDER">Appointment reminder</option>
                      <option value="POST_DISCHARGE">Post-discharge follow-up</option>
                      <option value="TREATMENT_ADHERENCE">Treatment adherence</option>
                      <option value="PATIENT_SATISFACTION">Patient satisfaction</option>
                      <option value="CALLBACK">Callback request</option>
                    </select>
                    <small className="cc-field-hint">Classifies the outreach workflow.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Scheduled Date &amp; Time *</span>
                    <input
                      type="datetime-local"
                      value={followUp.scheduledAt}
                      onChange={(e) => setFollowUp({ ...followUp, scheduledAt: e.target.value })}
                      required
                    />
                    <small className="cc-field-hint">Target date and time for agent outreach.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Priority Level</span>
                    <select
                      value={followUp.priority}
                      onChange={(e) => setFollowUp({ ...followUp, priority: e.target.value })}
                    >
                      <option value="LOW">Low</option>
                      <option value="NORMAL">Normal</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                    <small className="cc-field-hint">Determines queue placement for agents.</small>
                  </label>

                  <label className="cc-field is-wide">
                    <span className="cc-field-label">Clinical / Operational Purpose *</span>
                    <textarea
                      value={followUp.purpose}
                      onChange={(e) => setFollowUp({ ...followUp, purpose: e.target.value })}
                      placeholder="Specify questions to ask, symptoms to verify, or appointment details..."
                      required
                    />
                    <small className="cc-field-hint">
                      Guidance shown to the call center agent during the call.
                    </small>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "campaign" ? (
                <SectionBlock
                  title="Campaign Configuration"
                  description="Define outbound campaign parameters and retry policies."
                >
                  <label className="cc-field">
                    <span className="cc-field-label">Campaign Name *</span>
                    <input
                      value={campaign.name}
                      onChange={(e) => setCampaign({ ...campaign, name: e.target.value })}
                      placeholder="e.g. Maternal Antenatal Reminder Q4"
                      required
                    />
                    <small className="cc-field-hint">Unique descriptive title for reporting.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Campaign Category</span>
                    <select
                      value={campaign.category}
                      onChange={(e) => setCampaign({ ...campaign, category: e.target.value })}
                    >
                      <option value="APPOINTMENT_REMINDER">Appointment reminders</option>
                      <option value="POST_DISCHARGE">Post-discharge check-in</option>
                      <option value="PREVENTIVE_CARE">Preventive care outreach</option>
                    </select>
                    <small className="cc-field-hint">Outreach category for compliance filtering.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Start Date &amp; Time *</span>
                    <input
                      type="datetime-local"
                      value={campaign.startsAt}
                      onChange={(e) => setCampaign({ ...campaign, startsAt: e.target.value })}
                      required
                    />
                    <small className="cc-field-hint">Earliest time calls may begin.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">End Date &amp; Time *</span>
                    <input
                      type="datetime-local"
                      value={campaign.endsAt}
                      onChange={(e) => setCampaign({ ...campaign, endsAt: e.target.value })}
                      required
                    />
                    <small className="cc-field-hint">Campaign automatically pauses after this time.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Maximum Call Attempts</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={campaign.maxAttempts}
                      onChange={(e) => setCampaign({ ...campaign, maxAttempts: e.target.value })}
                    />
                    <small className="cc-field-hint">Max retries per patient before marking unreachable.</small>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "queue" ? (
                <SectionBlock
                  title="Call Queue Settings"
                  description="Configure inbound call queueing and distribution logic."
                >
                  <label className="cc-field is-wide">
                    <span className="cc-field-label">Queue Name *</span>
                    <input
                      value={queueForm.name}
                      onChange={(e) => setQueueForm({ ...queueForm, name: e.target.value })}
                      placeholder="e.g. Outpatient Triage &amp; Appointments"
                      required
                    />
                    <small className="cc-field-hint">Displayed on live agent dashboards.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Department</span>
                    <input
                      value={queueForm.department}
                      onChange={(e) => setQueueForm({ ...queueForm, department: e.target.value })}
                      placeholder="e.g. Outpatient, Pharmacy, Billing"
                    />
                    <small className="cc-field-hint">Owning hospital department.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Routing Strategy</span>
                    <select
                      value={queueForm.strategy}
                      onChange={(e) => setQueueForm({ ...queueForm, strategy: e.target.value })}
                    >
                      <option value="LONGEST_IDLE">Longest idle agent</option>
                      <option value="ROUND_ROBIN">Round robin</option>
                      <option value="PRIORITY">Priority skill-based</option>
                      <option value="LEAST_CALLS">Least calls handled</option>
                    </select>
                    <small className="cc-field-hint">Algorithm used to assign waiting calls to agents.</small>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "agent" ? (
                <SectionBlock
                  title="Agent Registration"
                  description="Link an existing hospital staff member to the telephony console."
                >
                  <label className="cc-field is-wide">
                    <span className="cc-field-label">Staff ID (Existing Record) *</span>
                    <input
                      value={agentForm.staffId}
                      onChange={(e) => setAgentForm({ ...agentForm, staffId: e.target.value })}
                      placeholder="Enter staff UUID or employee ID"
                      required
                    />
                    <small className="cc-field-hint">Must correspond to an active HR staff record.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Internal Extension</span>
                    <input
                      value={agentForm.extension}
                      onChange={(e) => setAgentForm({ ...agentForm, extension: e.target.value })}
                      placeholder="e.g. 104"
                    />
                    <small className="cc-field-hint">Assigned local PBX extension number.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Assigned Department</span>
                    <input
                      value={agentForm.department}
                      onChange={(e) => setAgentForm({ ...agentForm, department: e.target.value })}
                      placeholder="e.g. Patient Relations"
                    />
                    <small className="cc-field-hint">Primary operational unit.</small>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "number" ? (
                <SectionBlock
                  title="Telephone Number Provisioning"
                  description="Register an inbound DID or outbound caller line with the facility."
                >
                  <label className="cc-field is-wide">
                    <span className="cc-field-label">Telephone Number (E.164) *</span>
                    <input
                      type="tel"
                      value={numberForm.number}
                      onChange={(e) => setNumberForm({ ...numberForm, number: e.target.value })}
                      placeholder="+254 7XX XXX XXX"
                      required
                    />
                    <small className="cc-field-hint">Include country code (e.g. +254).</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Line Label</span>
                    <input
                      value={numberForm.label}
                      onChange={(e) => setNumberForm({ ...numberForm, label: e.target.value })}
                      placeholder="e.g. Main Reception Line"
                    />
                    <small className="cc-field-hint">Human-readable label shown to operators.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Call Direction</span>
                    <select
                      value={numberForm.direction}
                      onChange={(e) => setNumberForm({ ...numberForm, direction: e.target.value })}
                    >
                      <option value="BOTH">Inbound &amp; Outbound</option>
                      <option value="INBOUND">Inbound Only</option>
                      <option value="OUTBOUND">Outbound Only</option>
                    </select>
                    <small className="cc-field-hint">Permitted traffic direction for this line.</small>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "transfer" ? (
                <SectionBlock
                  title="Call Transfer Destination"
                  description="Specify the target extension or external telephone number."
                >
                  <label className="cc-field is-wide">
                    <span className="cc-field-label">Transfer To Number / Extension *</span>
                    <input
                      type="tel"
                      value={transferForm.to}
                      onChange={(e) => setTransferForm({ to: e.target.value })}
                      placeholder="+254… or extension (e.g. 205)"
                      required
                    />
                    <small className="cc-field-hint">
                      Transfer is executed only when the active telephony provider supports live transfer.
                    </small>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "note" ? (
                <SectionBlock
                  title="Call Outcome &amp; Clinical Notes"
                  description="Document the conversation summary and escalate clinical concerns if needed."
                >
                  <label className="cc-field is-wide">
                    <span className="cc-field-label">Call Note *</span>
                    <textarea
                      value={noteForm.note}
                      onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
                      placeholder="Summarize patient inquiry, guidance given, or follow-up actions..."
                      required
                    />
                    <small className="cc-field-hint">Permanently appended to the call audit record.</small>
                  </label>

                  <label className="cc-field is-wide">
                    <span className="cc-field-label">Call Outcome</span>
                    <input
                      value={noteForm.outcome}
                      onChange={(e) => setNoteForm({ ...noteForm, outcome: e.target.value })}
                      placeholder="e.g. Confirmed appointment, Left voicemail, Referred to doctor"
                    />
                    <small className="cc-field-hint">Short outcome summary for reporting.</small>
                  </label>

                  <label className="cc-toggle-card is-wide">
                    <input
                      type="checkbox"
                      checked={noteForm.clinicalEscalation}
                      onChange={(e) =>
                        setNoteForm({ ...noteForm, clinicalEscalation: e.target.checked })
                      }
                    />
                    <div>
                      <strong>Escalate clinical concern to qualified staff</strong>
                      <span>
                        Flags this call for urgent review by a clinician or duty nurse.
                      </span>
                    </div>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "device" ? (
                <>
                  <SectionBlock
                    title="SIP Endpoint Registration"
                    description="Register a workstation softphone, mobile app, or IP desk phone."
                  >
                    <label className="cc-field is-wide">
                      <span className="cc-field-label">Device Name / Station *</span>
                      <input
                        value={deviceForm.deviceName}
                        onChange={(e) =>
                          setDeviceForm({ ...deviceForm, deviceName: e.target.value })
                        }
                        placeholder="e.g. Triage Desk Workstation 1"
                        required
                      />
                      <small className="cc-field-hint">Identifies the endpoint in the device inventory.</small>
                    </label>

                    <label className="cc-field">
                      <span className="cc-field-label">Device Platform</span>
                      <select
                        value={deviceForm.platform}
                        onChange={(e) => setDeviceForm({ ...deviceForm, platform: e.target.value })}
                      >
                        <option value="DESKTOP">Desktop (Windows / Linux / macOS)</option>
                        <option value="ANDROID">Android smartphone</option>
                        <option value="IOS">iPhone (iOS)</option>
                        <option value="WEB">Web browser (WebRTC)</option>
                        <option value="SIP_PHONE">SIP IP telephone</option>
                      </select>
                      <small className="cc-field-hint">Client environment for SIP/WSS provisioning.</small>
                    </label>

                    <label className="cc-field">
                      <span className="cc-field-label">Requested Extension</span>
                      <input
                        value={deviceForm.extension}
                        onChange={(e) =>
                          setDeviceForm({ ...deviceForm, extension: e.target.value })
                        }
                        placeholder="100"
                      />
                      <small className="cc-field-hint">Preferred internal PBX extension.</small>
                    </label>
                  </SectionBlock>

                  <div className="cc-callout info">
                    <Radio size={17} />
                    <div>
                      <strong>One-Time SIP Credential Issuance</strong>
                      <p>
                        The backend issues local SIP credentials and a WSS URL upon registration. For
                        security, SIP passwords cannot be retrieved again after the initial registration
                        response.
                      </p>
                    </div>
                  </div>
                </>
              ) : null}

              {dialog === "ring_group" ? (
                <SectionBlock
                  title="Ring Group Configuration"
                  description="Define a shared extension that rings multiple department phones."
                >
                  <label className="cc-field">
                    <span className="cc-field-label">Group Name *</span>
                    <input
                      value={ringGroupForm.name}
                      onChange={(e) =>
                        setRingGroupForm({ ...ringGroupForm, name: e.target.value })
                      }
                      placeholder="e.g. Maternity On-Call Nurses"
                      required
                    />
                    <small className="cc-field-hint">Descriptive name for the ring group.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Virtual Extension (800–898)</span>
                    <input
                      value={ringGroupForm.extension}
                      onChange={(e) =>
                        setRingGroupForm({ ...ringGroupForm, extension: e.target.value })
                      }
                      placeholder="800"
                    />
                    <small className="cc-field-hint">Dialable internal extension for this group.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Department</span>
                    <input
                      value={ringGroupForm.department}
                      onChange={(e) =>
                        setRingGroupForm({ ...ringGroupForm, department: e.target.value })
                      }
                      placeholder="e.g. Maternity"
                    />
                    <small className="cc-field-hint">Owning clinical or operational unit.</small>
                  </label>

                  <label className="cc-field">
                    <span className="cc-field-label">Ring Strategy</span>
                    <select
                      value={ringGroupForm.strategy}
                      onChange={(e) =>
                        setRingGroupForm({ ...ringGroupForm, strategy: e.target.value })
                      }
                    >
                      <option value="RING_ALL">Ring all simultaneously</option>
                      <option value="SEQUENTIAL">Sequential (one at a time)</option>
                      <option value="ROUND_ROBIN">Round robin</option>
                    </select>
                    <small className="cc-field-hint">How member extensions are alerted.</small>
                  </label>
                </SectionBlock>
              ) : null}

              {dialog === "conference" ? (
                <>
                  <SectionBlock
                    title="Voice Conference Room"
                    description="Create a multi-party audio bridge on the local PBX."
                  >
                    <label className="cc-field is-wide">
                      <span className="cc-field-label">Conference Name *</span>
                      <input
                        value={conferenceForm.name}
                        onChange={(e) =>
                          setConferenceForm({ ...conferenceForm, name: e.target.value })
                        }
                        placeholder="e.g. Morning Clinical Case Review"
                        required
                      />
                      <small className="cc-field-hint">Title displayed in active conference rooms.</small>
                    </label>

                    <label className="cc-field">
                      <span className="cc-field-label">Room Number (900–998)</span>
                      <input
                        value={conferenceForm.roomNumber}
                        onChange={(e) =>
                          setConferenceForm({ ...conferenceForm, roomNumber: e.target.value })
                        }
                        placeholder="900"
                      />
                      <small className="cc-field-hint">Extension dialed by participants to join.</small>
                    </label>

                    <label className="cc-field">
                      <span className="cc-field-label">Security PIN (Optional)</span>
                      <input
                        type="password"
                        value={conferenceForm.pin}
                        onChange={(e) =>
                          setConferenceForm({ ...conferenceForm, pin: e.target.value })
                        }
                        placeholder="Leave blank for open room"
                      />
                      <small className="cc-field-hint">Optional numeric PIN to restrict entry.</small>
                    </label>
                  </SectionBlock>

                  <div className="cc-callout info">
                    <Users size={17} />
                    <div>
                      <strong>Asterisk ConfBridge</strong>
                      <p>
                        Room is bridged on the local hospital PBX. Staff can dial the room number directly
                        or have callers transferred in.
                      </p>
                    </div>
                  </div>
                </>
              ) : null}

              {dialog === "emergency" ? (
                <>
                  <div className="cc-callout danger">
                    <AlertTriangle size={18} />
                    <div>
                      <strong>Hospital-Wide Priority Broadcast Warning</strong>
                      <p>
                        Submitting this form immediately triggers an emergency priority call broadcast to
                        Extension 911 and all configured emergency ring groups. Every registered device on
                        the hospital PBX will receive this alert.
                      </p>
                    </div>
                  </div>

                  <SectionBlock
                    title="Emergency Broadcast Details"
                    description="Specify the emergency code, severity, and broadcast announcement."
                  >
                    <label className="cc-field">
                      <span className="cc-field-label">Emergency Title *</span>
                      <input
                        value={emergencyForm.title}
                        onChange={(e) =>
                          setEmergencyForm({ ...emergencyForm, title: e.target.value })
                        }
                        required
                      />
                      <small className="cc-field-hint">E.g. Code Blue, Mass Casualty, Code Red.</small>
                    </label>

                    <label className="cc-field">
                      <span className="cc-field-label">Severity Level</span>
                      <select
                        value={emergencyForm.severity}
                        onChange={(e) =>
                          setEmergencyForm({ ...emergencyForm, severity: e.target.value })
                        }
                      >
                        <option value="CRITICAL">Critical — immediate response required</option>
                        <option value="HIGH">High — urgent but not immediately life-threatening</option>
                      </select>
                      <small className="cc-field-hint">Controls alert priority and escalation routing.</small>
                    </label>

                    <label className="cc-field is-wide">
                      <span className="cc-field-label">Broadcast Message *</span>
                      <textarea
                        value={emergencyForm.message}
                        onChange={(e) =>
                          setEmergencyForm({ ...emergencyForm, message: e.target.value })
                        }
                        required
                      />
                      <small className="cc-field-hint">
                        Include exact ward, bay, or room location for responding teams.
                      </small>
                    </label>
                  </SectionBlock>
                </>
              ) : null}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "14px", fontSize: "12px", opacity: 0.72 }}>
          <CheckSquare size={13} />
          <span>Central Core API · Facility-Scoped &amp; Audited</span>
        </div>
      </div>
    </StagedFormModal>
  );
}
