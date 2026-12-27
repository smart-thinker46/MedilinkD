// Ported from Medilink-Frontend/src/app/communication/page.tsx for desktop parity.
import { useState } from "react";
import { Mail, Megaphone, MessageSquare, Send } from "lucide-react";
import { SimpleModulePlaceholder } from "../components/layout/SimpleModulePlaceholder";
import { ModuleIcon } from "../components/layout/ModuleIcon";
import { FormDialog } from "../components/workspace/FormDialog";
import { WorkspaceCard } from "../components/workspace/WorkspaceUi";
import { useWorkspaceSectionSync } from "../lib/workspaceNavigation";
import { api } from "../lib/api";
import { hmisAlert } from "../components/workspace/ConfirmDialogProvider";

type CommDialog = "sms" | "email" | "sms_campaign" | "email_campaign" | "";

export default function CommunicationView() {
  const [dialog, setDialog] = useState<CommDialog>("");
  const [formError, setFormError] = useState("");
  const [smsForm, setSmsForm] = useState({ to: "", message: "" });
  const [emailForm, setEmailForm] = useState({ to: "", subject: "", html: "" });
  const [smsCampaignForm, setSmsCampaignForm] = useState({ role: "PATIENT", message: "" });
  const [emailCampaignForm, setEmailCampaignForm] = useState({ role: "PATIENT", subject: "", html: "" });
  const [sending, setSending] = useState(false);

  useWorkspaceSectionSync({
    moduleId: 21,
    onOverview: () => { setDialog(""); setFormError(""); },
    onAction: (action) => {
      setFormError("");
      if (action === "sms") setDialog("sms");
      else if (action === "email") setDialog("email");
      else if (action === "campaign") setDialog("sms_campaign");
    },
  });

  const openDialog = (next: CommDialog) => {
    setFormError("");
    setDialog(next);
  };

  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFormError("");
    try {
      await api.post("/sms/send", {
        to: smsForm.to.split(",").map((s) => s.trim()).filter(Boolean),
        message: smsForm.message,
      });
      setDialog("");
      setSmsForm({ to: "", message: "" });
      await hmisAlert("SMS Sent successfully!", "SMS Sent");
    } catch (err: any) {
      setFormError(`SMS Failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setSending(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFormError("");
    try {
      await api.post("/email/send", {
        to: emailForm.to.split(",").map((s) => s.trim()).filter(Boolean),
        subject: emailForm.subject,
        html: emailForm.html,
      });
      setDialog("");
      setEmailForm({ to: "", subject: "", html: "" });
      await hmisAlert("Email Sent successfully!", "Email Sent");
    } catch (err: any) {
      setFormError(`Email Failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setSending(false);
    }
  };

  const handleSmsCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFormError("");
    try {
      await api.post("/sms/campaign", smsCampaignForm);
      const role = smsCampaignForm.role;
      setDialog("");
      setSmsCampaignForm({ role: "PATIENT", message: "" });
      await hmisAlert(`Campaign queued for ${role}s!`, "Campaign Queued");
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || "Campaign failed.");
    } finally {
      setSending(false);
    }
  };

  const handleEmailCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFormError("");
    try {
      await api.post("/email/campaign", emailCampaignForm);
      const role = emailCampaignForm.role;
      setDialog("");
      setEmailCampaignForm({ role: "PATIENT", subject: "", html: "" });
      await hmisAlert(`Campaign queued for ${role}s!`, "Campaign Queued");
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || "Campaign failed.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <SimpleModulePlaceholder
        title="Telemedicine & Communication"
        subtitle="Manage outbound SMS alerts, Email notifications, and targeted patient or staff outreach campaigns"
        icon={<ModuleIcon name="campaign" />}
        stats={[]}
        columns={[]}
        rows={[]}
        captureActions={false}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="ml-btn ml-btn-primary" onClick={() => openDialog("sms")}>
              <MessageSquare size={15} /> Compose SMS
            </button>
            <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openDialog("email")}>
              <Mail size={15} /> Compose Email
            </button>
            <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openDialog("sms_campaign")}>
              <Megaphone size={15} /> SMS Campaign
            </button>
            <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openDialog("email_campaign")}>
              <Send size={15} /> Email Campaign
            </button>
          </div>
        }
        afterSearchContent={
          <div className="ml-stat-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", marginTop: 12 }}>
            <WorkspaceCard
              title="Direct SMS Alerts"
              subtitle="Dispatch immediate SMS alerts to patient or clinician phone numbers."
              actions={<button type="button" className="ml-btn ml-btn-primary" onClick={() => openDialog("sms")}>Compose SMS</button>}
            >
              <p className="text-sm text-slate-600">Supports comma-separated phone recipients with up to 1,000 characters per alert.</p>
            </WorkspaceCard>
            <WorkspaceCard
              title="Direct Email Notifications"
              subtitle="Send formatted HTML notifications for test readiness, reminders, or follow-ups."
              actions={<button type="button" className="ml-btn ml-btn-secondary" onClick={() => openDialog("email")}>Compose Email</button>}
            >
              <p className="text-sm text-slate-600">Delivers transactional email notifications to one or more recipient addresses.</p>
            </WorkspaceCard>
            <WorkspaceCard
              title="Role-Based Campaigns"
              subtitle="Broadcast verified announcements across Patients, Doctors, Nurses, or Staff."
              actions={
                <div className="flex gap-2">
                  <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openDialog("sms_campaign")}>SMS Broadcast</button>
                  <button type="button" className="ml-btn ml-btn-secondary" onClick={() => openDialog("email_campaign")}>Email Broadcast</button>
                </div>
              }
            >
              <p className="text-sm text-slate-600">Queues role-targeted outreach dispatches via the central notification service.</p>
            </WorkspaceCard>
          </div>
        }
      />

      <FormDialog
        open={dialog === "sms"}
        onClose={() => setDialog("")}
        title="Send SMS Alert"
        subtitle="Send a direct text message to one or more phone numbers."
        kicker="Communications"
        railTitle="Communication Desk"
        railSubtitle="Direct alerts & campaigns"
        stages={[
          { key: "sms", title: "Direct SMS", subtitle: "Instant text alert" },
          { key: "email", title: "Direct Email", subtitle: "HTML email alert" },
          { key: "sms_campaign", title: "SMS Campaign", subtitle: "Role broadcast" },
          { key: "email_campaign", title: "Email Campaign", subtitle: "Role bulletin" },
        ]}
        activeStage="sms"
        onStageChange={(next) => setDialog(next as typeof dialog)}
        icon={<MessageSquare size={18} />}
        size="lg"
        submitLabel="Send SMS"
        submitting={sending}
        error={formError}
        isDirty={Boolean(smsForm.to || smsForm.message)}
        onSubmit={handleSendSms}
      >
        <div className="ml-form-grid cols-1">
          <div className="ml-form-field">
            <label className="form-label">To (Phone Numbers)</label>
            <input
              required
              type="text"
              className="module-form-input"
              value={smsForm.to}
              onChange={(e) => setSmsForm({ ...smsForm, to: e.target.value })}
              placeholder="e.g. +254700000000, +254711111111 (comma separated)"
            />
          </div>
          <div className="ml-form-field">
            <label className="form-label">Message Body</label>
            <textarea
              required
              maxLength={1000}
              className="module-form-input"
              value={smsForm.message}
              onChange={(e) => setSmsForm({ ...smsForm, message: e.target.value })}
              placeholder="Your appointment is scheduled for tomorrow at 10 AM..."
              rows={4}
            />
            <span className="ml-form-hint">{smsForm.message.length}/1000 characters</span>
          </div>
        </div>
      </FormDialog>

      <FormDialog
        open={dialog === "email"}
        onClose={() => setDialog("")}
        title="Send Email Notification"
        subtitle="Send a formatted HTML email to one or more recipient addresses."
        kicker="Communications"
        railTitle="Communication Desk"
        railSubtitle="Direct alerts & campaigns"
        stages={[
          { key: "sms", title: "Direct SMS", subtitle: "Instant text alert" },
          { key: "email", title: "Direct Email", subtitle: "HTML email alert" },
          { key: "sms_campaign", title: "SMS Campaign", subtitle: "Role broadcast" },
          { key: "email_campaign", title: "Email Campaign", subtitle: "Role bulletin" },
        ]}
        activeStage="email"
        onStageChange={(next) => setDialog(next as typeof dialog)}
        icon={<Mail size={18} />}
        size="lg"
        submitLabel="Send Email"
        submitting={sending}
        error={formError}
        isDirty={Boolean(emailForm.to || emailForm.subject || emailForm.html)}
        onSubmit={handleSendEmail}
      >
        <div className="ml-form-grid cols-1">
          <div className="ml-form-field">
            <label className="form-label">To (Email Addresses)</label>
            <input
              required
              type="text"
              className="module-form-input"
              value={emailForm.to}
              onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
              placeholder="e.g. patient@example.com, doctor@hospital.com"
            />
          </div>
          <div className="ml-form-field">
            <label className="form-label">Subject</label>
            <input
              required
              type="text"
              className="module-form-input"
              value={emailForm.subject}
              onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
              placeholder="Your Lab Results are Ready"
            />
          </div>
          <div className="ml-form-field">
            <label className="form-label">Email Body (HTML Supported)</label>
            <textarea
              required
              className="module-form-input font-mono"
              value={emailForm.html}
              onChange={(e) => setEmailForm({ ...emailForm, html: e.target.value })}
              placeholder="<h1>Hello!</h1><p>Your test results are available on the portal.</p>"
              rows={6}
            />
          </div>
        </div>
      </FormDialog>

      <FormDialog
        open={dialog === "sms_campaign"}
        onClose={() => setDialog("")}
        title="Queue SMS Campaign"
        subtitle="Broadcast an SMS outreach message to all users in a selected role."
        kicker="Communications"
        railTitle="Communication Desk"
        railSubtitle="Direct alerts & campaigns"
        stages={[
          { key: "sms", title: "Direct SMS", subtitle: "Instant text alert" },
          { key: "email", title: "Direct Email", subtitle: "HTML email alert" },
          { key: "sms_campaign", title: "SMS Campaign", subtitle: "Role broadcast" },
          { key: "email_campaign", title: "Email Campaign", subtitle: "Role bulletin" },
        ]}
        activeStage="sms_campaign"
        onStageChange={(next) => setDialog(next as typeof dialog)}
        icon={<Megaphone size={18} />}
        size="lg"
        submitLabel="Queue Campaign"
        submitting={sending}
        error={formError}
        isDirty={Boolean(smsCampaignForm.message)}
        onSubmit={handleSmsCampaign}
      >
        <div className="ml-form-grid cols-1">
          <div className="ml-form-field">
            <label className="form-label">Target Audience</label>
            <select
              className="module-form-input"
              value={smsCampaignForm.role}
              onChange={(e) => setSmsCampaignForm({ ...smsCampaignForm, role: e.target.value })}
            >
              <option value="PATIENT">All Patients</option>
              <option value="DOCTOR">All Doctors</option>
              <option value="NURSE">All Nurses</option>
            </select>
          </div>
          <div className="ml-form-field">
            <label className="form-label">Campaign Message</label>
            <textarea
              required
              maxLength={1000}
              rows={4}
              className="module-form-input"
              value={smsCampaignForm.message}
              onChange={(e) => setSmsCampaignForm({ ...smsCampaignForm, message: e.target.value })}
              placeholder="Enter broadcast SMS copy..."
            />
          </div>
        </div>
      </FormDialog>

      <FormDialog
        open={dialog === "email_campaign"}
        onClose={() => setDialog("")}
        title="Queue Email Campaign"
        subtitle="Broadcast a structured email bulletin to all users in a selected role."
        kicker="Communications"
        railTitle="Communication Desk"
        railSubtitle="Direct alerts & campaigns"
        stages={[
          { key: "sms", title: "Direct SMS", subtitle: "Instant text alert" },
          { key: "email", title: "Direct Email", subtitle: "HTML email alert" },
          { key: "sms_campaign", title: "SMS Campaign", subtitle: "Role broadcast" },
          { key: "email_campaign", title: "Email Campaign", subtitle: "Role bulletin" },
        ]}
        activeStage="email_campaign"
        onStageChange={(next) => setDialog(next as typeof dialog)}
        icon={<Send size={18} />}
        size="lg"
        submitLabel="Queue Campaign"
        submitting={sending}
        error={formError}
        isDirty={Boolean(emailCampaignForm.subject || emailCampaignForm.html)}
        onSubmit={handleEmailCampaign}
      >
        <div className="ml-form-grid cols-1">
          <div className="ml-form-field">
            <label className="form-label">Target Audience</label>
            <select
              className="module-form-input"
              value={emailCampaignForm.role}
              onChange={(e) => setEmailCampaignForm({ ...emailCampaignForm, role: e.target.value })}
            >
              <option value="PATIENT">All Patients</option>
              <option value="DOCTOR">All Doctors</option>
              <option value="STAFF">All Staff</option>
            </select>
          </div>
          <div className="ml-form-field">
            <label className="form-label">Subject</label>
            <input
              required
              type="text"
              className="module-form-input"
              value={emailCampaignForm.subject}
              onChange={(e) => setEmailCampaignForm({ ...emailCampaignForm, subject: e.target.value })}
              placeholder="Hospital Update"
            />
          </div>
          <div className="ml-form-field">
            <label className="form-label">HTML Body</label>
            <textarea
              required
              rows={6}
              className="module-form-input font-mono"
              value={emailCampaignForm.html}
              onChange={(e) => setEmailCampaignForm({ ...emailCampaignForm, html: e.target.value })}
              placeholder="<p>Clinic notice...</p>"
            />
          </div>
        </div>
      </FormDialog>
    </>
  );
}
