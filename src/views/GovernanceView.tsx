// Ported from Medilink-Frontend/src/app/governance/page.tsx for desktop parity.
import { FormEvent, MouseEvent as ReactMouseEvent, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import { api } from "../lib/api";
import { useLiveRefresh } from "../lib/liveRefresh";
import { FormDialog } from "../components/workspace/FormDialog";
import { BarChartCard, ChartRow, DonutChartCard } from "../components/workspace/ModuleCharts";
import { useWorkspaceSectionSync, useWorkspaceShell } from "../lib/workspaceNavigation";

type Modal = "event" | "rca" | "capa" | "audit" | "standard" | "risk" | "dr" | "";
const unwrap = (value: any) => { const data = value?.data ?? value; return Array.isArray(data) ? data : data?.items || []; };
const date = (value: any) => { const parsed = new Date(String(value || "")); return Number.isFinite(parsed.getTime()) ? parsed.toLocaleString() : "-"; };
const text = (value: any) => String(value ?? "").replace(/_/g, " ");

export default function GovernanceView() {
  const { inWorkspace } = useWorkspaceShell();
  const [dashboard, setDashboard] = useState<any>({});
  const [events, setEvents] = useState<any[]>([]), [rcas, setRcas] = useState<any[]>([]), [capas, setCapas] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]), [standards, setStandards] = useState<any[]>([]), [controls, setControls] = useState<any[]>([]), [drIncidents, setDrIncidents] = useState<any[]>([]), [mpiCandidates, setMpiCandidates] = useState<any[]>([]), [risks, setRisks] = useState<any[]>([]);
  const [tab, setTab] = useState("SAFETY"), [modal, setModal] = useState<Modal>(""), [search, setSearch] = useState(""), [saving, setSaving] = useState(false), [notice, setNotice] = useState(""), [selectedRow, setSelectedRow] = useState<{ title: string; values: string[] } | null>(null);
  const [event, setEvent] = useState({ incidentType: "NEAR_MISS", severity: "GRADE_1", departmentId: "GENERAL", patientId: "", reporterVisibility: "IDENTIFIED", incidentDate: "", description: "", immediateActions: "" });
  const [rca, setRca] = useState({ incidentId: "", methodology: "5_WHYS", rootCauses: "", contributingFactors: "", recommendations: "", lessonsLearned: "" });
  const [capa, setCapa] = useState({ sourceType: "SAFETY_EVENT", sourceId: "", actionDescription: "", responsiblePersonId: "", priority: "MEDIUM", dueDate: "" });
  const [audit, setAudit] = useState({ auditTitle: "", auditTopic: "", standardOrCriteria: "", sampleSize: "", auditPeriodStart: "", auditPeriodEnd: "", recommendations: "" });
  const [dr, setDr] = useState({ title: "", description: "", severity: "HIGH" });
  const [risk, setRisk] = useState({ category: "CLINICAL", description: "", likelihood: "3", impact: "3", owner: "", mitigation: "", targetDate: "" });
  const [standard, setStandard] = useState({ accreditationBody: "KQMH", standardCode: "", standardDescription: "", domain: "", complianceStatus: "NOT_ASSESSED", gapDescription: "" });

  const load = async () => {
    try {
      const params = search.trim() ? { q: search.trim() } : undefined;
      const [dash, eventRes, rcaRes, capaRes, auditRes, standardRes, controlRes, drRes, mpiRes, riskRes] = await Promise.all([
        api.get("/governance/dashboard"), api.get("/governance/safety-events", { params }), api.get("/governance/rcas"), api.get("/governance/capas"), api.get("/governance/audits"), api.get("/governance/accreditation/standards"), api.get("/governance/platform-controls"), api.get("/governance/dr/incidents"), api.get("/governance/mpi/candidates"), api.get("/governance/risks"),
      ]);
      setDashboard(dash.data?.data ?? dash.data ?? {}); setEvents(unwrap(eventRes.data)); setRcas(unwrap(rcaRes.data)); setCapas(unwrap(capaRes.data)); setAudits(unwrap(auditRes.data)); setStandards(unwrap(standardRes.data)); setControls(unwrap(controlRes.data)); setDrIncidents(unwrap(drRes.data)); setMpiCandidates(unwrap(mpiRes.data)); setRisks(unwrap(riskRes.data));
    } catch (error: any) { setNotice(error?.response?.data?.message || "Governance data could not be loaded."); }
  };
  useEffect(() => { void load(); }, []);
  useLiveRefresh(() => void load(), { intervalMs: 30000 });
  useWorkspaceSectionSync({
    moduleId: 62,
    validTabs: ["SAFETY", "RCA", "QUALITY", "ACCREDITATION", "RISK", "CONTROLS", "CONTINUITY"] as const,
    onTab: (nextTab) => {
      setModal("");
      setSelectedRow(null);
      setTab(nextTab);
    },
    onAction: (action) => {
      setSelectedRow(null);
      if (["event", "rca", "capa", "audit", "standard", "risk", "dr"].includes(action)) {
        setModal(action as Modal);
      }
    },
    onOverview: () => {
      setModal("");
      setSelectedRow(null);
      setTab("SAFETY");
    },
  });
  const notify = (value: string) => { setNotice(value); window.setTimeout(() => setNotice((current) => current === value ? "" : current), 4500); };
  const submit = async (e: FormEvent, kind: Modal) => {
    e.preventDefault(); setSaving(true);
    try {
      if (kind === "event") await api.post("/governance/safety-events", { ...event, incidentDate: event.incidentDate || undefined });
      if (kind === "rca") await api.post("/governance/rcas", { ...rca, contributingFactors: rca.contributingFactors.split(",").map((item) => item.trim()).filter(Boolean), recommendations: rca.recommendations.split("\n").map((item) => item.trim()).filter(Boolean) });
      if (kind === "capa") await api.post("/governance/capas", capa);
      if (kind === "audit") await api.post("/governance/audits", { ...audit, sampleSize: Number(audit.sampleSize || 0) });
      if (kind === "standard") await api.post("/governance/accreditation/standards", standard);
      if (kind === "dr") await api.post("/governance/dr/incidents", { incidentCode: dr.title, severity: dr.severity, notes: dr.description });
      if (kind === "risk") await api.post("/governance/risks", { ...risk, likelihood: Number(risk.likelihood), impact: Number(risk.impact) });
      setModal(""); notify("Governance record saved successfully."); await load();
    } catch (error: any) { notify(error?.response?.data?.message || "Governance action failed."); } finally { setSaving(false); }
  };
  const approveRca = async (id: string) => { try { await api.post(`/governance/rcas/${id}/approve`); notify("RCA approved."); await load(); } catch (error: any) { notify(error?.response?.data?.message || "RCA approval failed."); } };
  const verifyCapa = async (id: string, effective: boolean) => { try { await api.post(`/governance/capas/${id}/verify`, { effective, review: effective ? "Effectiveness confirmed." : "Action was not effective; action requires reopening." }); notify(effective ? "CAPA verified effective." : "CAPA marked ineffective."); await load(); } catch (error: any) { notify(error?.response?.data?.message || "CAPA verification failed."); } };
  const inspectRow = (event: ReactMouseEvent<HTMLElement>) => { const target = event.target as HTMLElement; if (target.closest("button,a,input,select,textarea")) return; const row = target.closest("tr"); if (!row || row.querySelector("th")) return; const headers = Array.from(row.closest("table")?.querySelectorAll("thead th") || []).map((cell) => cell.textContent?.trim() || "Field"); const values = Array.from(row.querySelectorAll("td")).map((cell, index) => `${headers[index] || `Field ${index + 1}`}: ${cell.innerText.trim()}`).filter(Boolean); if (values.length) setSelectedRow({ title: "Selected Governance Record", values }); };
  useEffect(() => {
    const wraps = Array.from(document.querySelectorAll<HTMLElement>(".governance-table-wrap"));
    const controls = wraps.map((wrap) => {
      const button = document.createElement("button");
      button.type = "button"; button.className = "governance-expand-control"; button.setAttribute("aria-label", "Expand table"); button.textContent = "⛶";
      button.onclick = (event) => { event.stopPropagation(); const expanded = wrap.classList.toggle("is-expanded"); button.textContent = expanded ? "↙" : "⛶"; button.setAttribute("aria-label", expanded ? "Collapse table" : "Expand table"); };
      wrap.appendChild(button); return { wrap, button };
    });
    return () => controls.forEach(({ wrap, button }) => { button.remove(); wrap.classList.remove("is-expanded"); });
  }, [tab, events, rcas, capas, audits, standards, controls, drIncidents, mpiCandidates, risks]);
  const stats = [["Open safety events", dashboard.safetyEvents ?? 0, "#dc2626"], ["Serious / sentinel", dashboard.seriousEvents ?? 0, "#b91c1c"], ["Active RCAs", dashboard.activeRcas ?? 0, "#7c3aed"], ["Open CAPAs", dashboard.openCapas ?? 0, "#d97706"], ["Overdue CAPAs", dashboard.overdueCapas ?? 0, "#ef4444"], ["Accreditation gaps", dashboard.accreditationGaps ?? 0, "#0891b2"]];
  const filteredEvents = useMemo(() => events.filter((item) => !search.trim() || `${item.incidentNumber} ${item.incidentType} ${item.description} ${item.status}`.toLowerCase().includes(search.toLowerCase())), [events, search]);
  return <main className="governance-page" onClick={inspectRow}>
    <header className="governance-header"><div className="governance-title"><h1><ShieldCheck size={21}/> Governance & Safety Controls</h1><p>Patient safety, quality assurance, risk, compliance, corrective actions, and clinical governance.</p></div><div className="governance-actions"><button type="button" className="ml-btn ml-btn-secondary ml-btn-sm" onClick={() => void load()}><RefreshCw size={15}/> Refresh</button>{!inWorkspace ? <><button type="button" className="ml-btn ml-btn-danger ml-btn-sm" onClick={() => { setSelectedRow(null); setModal("event"); }}><AlertTriangle size={15}/> Report Safety Event</button><button type="button" className="ml-btn ml-btn-primary ml-btn-sm" onClick={() => { setSelectedRow(null); setModal("capa"); }}><CheckCircle2 size={15}/> New CAPA</button></> : null}</div></header>
    {notice ? <div className="governance-notice"><ShieldCheck size={16}/><span>{notice}</span><button type="button" onClick={() => setNotice("")}><X size={15}/></button></div> : null}
    <div style={selectedRow ? { display: "none" } : undefined}>
    <section className="governance-stats">{stats.map(([label, value, color]) => <article key={String(label)} style={{ borderLeftColor: String(color) }}><span>{label}</span><strong>{String(value)}</strong></article>)}</section>
    <ChartRow>
      <DonutChartCard
        title="Safety Events by Severity"
        subtitle="Incident grade distribution across the register"
        centerLabel="Events"
        data={Object.entries(
          events.reduce((acc: Record<string, number>, row: any) => {
            const sev = text(row.severity || "UNGRADED");
            acc[sev] = (acc[sev] || 0) + 1;
            return acc;
          }, {} as Record<string, number>),
        ).map(([label, value], idx) => ({
          label,
          value: Number(value),
          color: /3|4|5/.test(label) ? "#dc2626" : /2/.test(label) ? "#f59e0b" : ["#16a34a", "#2563eb", "#7c3aed"][idx % 3],
        }))}
        emptyText="No safety events logged yet."
      />
      <BarChartCard
        title="Governance Portfolio"
        subtitle="Active records across controls, risks, audits & CAPA"
        data={[
          { label: "Safety Events", value: events.length, color: "#dc2626" },
          { label: "RCAs", value: rcas.length, color: "#7c3aed" },
          { label: "CAPAs", value: capas.length, color: "#f59e0b" },
          { label: "Audits", value: audits.length, color: "#2563eb" },
          { label: "Standards", value: standards.length, color: "#0d9488" },
          { label: "Risks", value: risks.length, color: "#b91c1c" },
        ]}
      />
    </ChartRow>
    <section className="governance-toolbar"><label><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search events, RCA, CAPA, standards..."/></label><button type="button" onClick={() => void load()}><Search size={15}/> Search</button></section>
    {!inWorkspace ? <nav className="governance-tabs">{[["SAFETY", "Safety Events"], ["RCA", "RCA & CAPA"], ["QUALITY", "Clinical Audits"], ["ACCREDITATION", "Accreditation"], ["RISK", "Risk Register"], ["CONTROLS", "Controls"], ["CONTINUITY", "DR & MPI"]].map(([key, label]) => <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>)}</nav> : null}
    {tab === "SAFETY" ? <section className="governance-panel"><div className="governance-panel-title"><div><h2>Safety Event Register</h2><p>Confidential incident and near-miss reporting with automatic serious-event escalation.</p></div><button className="primary" onClick={() => setModal("event")}>Report Event</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Event</th><th>Type</th><th>Severity</th><th>Department</th><th>Status</th><th>Reported</th></tr></thead><tbody>{filteredEvents.length ? filteredEvents.map((row) => <tr key={row.id}><td><strong>{row.incidentNumber}</strong><small>{row.description}</small></td><td>{text(row.incidentType)}</td><td><em className={String(row.severity).includes("3") || String(row.severity).includes("4") || String(row.severity).includes("5") ? "critical" : "normal"}>{text(row.severity)}</em></td><td>{row.departmentId}</td><td>{text(row.status)}</td><td>{date(row.reportedAt)}</td></tr>) : <tr><td colSpan={6}>No safety events found.</td></tr>}</tbody></table></div></section> : null}
    {tab === "RCA" ? <div className="governance-grid"><section className="governance-panel"><div className="governance-panel-title"><div><h2>Root Cause Analysis</h2><p>Use 5 Whys, Fishbone, timelines, evidence, and medical director approval.</p></div><button className="primary" onClick={() => setModal("rca")}>Create RCA</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>RCA</th><th>Incident</th><th>Method</th><th>Status</th><th>Action</th></tr></thead><tbody>{rcas.length ? rcas.map((row) => <tr key={row.id}><td>{row.rcaNumber}</td><td>{row.incidentId}</td><td>{text(row.methodology)}</td><td>{text(row.status)}</td><td>{row.status !== "APPROVED" ? <button className="table-action" onClick={() => void approveRca(row.id)}>Approve</button> : "Approved"}</td></tr>) : <tr><td colSpan={5}>No RCA records found.</td></tr>}</tbody></table></div></section><section className="governance-panel"><div className="governance-panel-title"><div><h2>Corrective & Preventive Actions</h2><p>Completion requires independent effectiveness verification.</p></div><button className="primary" onClick={() => setModal("capa")}>New CAPA</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Action</th><th>Owner</th><th>Priority</th><th>Due</th><th>Verify</th></tr></thead><tbody>{capas.length ? capas.map((row) => <tr key={row.id}><td>{row.actionDescription}</td><td>{row.responsiblePersonId}</td><td>{row.priority}</td><td>{date(row.dueDate)}</td><td><button className="table-action" onClick={() => void verifyCapa(row.id, true)}>Effective</button><button className="table-action danger" onClick={() => void verifyCapa(row.id, false)}>Ineffective</button></td></tr>) : <tr><td colSpan={5}>No CAPA records found.</td></tr>}</tbody></table></div></section></div> : null}
    {tab === "QUALITY" ? <section className="governance-panel"><div className="governance-panel-title"><div><h2>Clinical Audit Programme</h2><p>Plan, measure, study gaps, and trigger re-audits from HMIS data.</p></div><button className="primary" onClick={() => setModal("audit")}>Plan Audit</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Audit</th><th>Topic / Standard</th><th>Sample</th><th>Compliance</th><th>Status</th><th>Re-audit</th></tr></thead><tbody>{audits.length ? audits.map((row) => <tr key={row.id}><td>{row.auditTitle}</td><td>{row.auditTopic}<small>{row.standardOrCriteria}</small></td><td>{row.sampleSize}</td><td>{row.overallCompliancePercent ?? "-"}{row.overallCompliancePercent != null ? "%" : ""}</td><td>{text(row.status)}</td><td>{date(row.reAuditDate)}</td></tr>) : <tr><td colSpan={6}>No audits found.</td></tr>}</tbody></table></div></section> : null}
    {tab === "ACCREDITATION" ? <section className="governance-panel"><div className="governance-panel-title"><div><h2>Accreditation & Standards</h2><p>Track KQMH and configurable standards from requirement to evidence and reassessment.</p></div><button className="primary" onClick={() => setModal("standard")}>Add Standard</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Code</th><th>Domain</th><th>Description</th><th>Status</th><th>Target</th><th>Gap</th></tr></thead><tbody>{standards.length ? standards.map((row) => <tr key={row.id}><td>{row.standardCode}</td><td>{row.domain}</td><td>{row.standardDescription}</td><td>{text(row.complianceStatus)}</td><td>{date(row.targetComplianceDate)}</td><td>{row.gapDescription || "-"}</td></tr>) : <tr><td colSpan={6}>No accreditation standards found.</td></tr>}</tbody></table></div></section> : null}
    {tab === "RISK" ? <section className="governance-panel"><div className="governance-panel-title"><div><h2>Governance Risk Register</h2><p>Likelihood × impact scoring preserves the calculated risk level for review.</p></div><button className="primary" onClick={() => setModal("risk")}>Register Risk</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Category</th><th>Description</th><th>Score</th><th>Level</th><th>Owner</th><th>Status</th></tr></thead><tbody>{risks.length ? risks.map((row) => <tr key={row.id}><td>{text(row.category)}</td><td>{row.description}</td><td>{row.inherentRisk ?? "-"}</td><td>{row.riskLevel || "-"}</td><td>{row.owner || "-"}</td><td>{text(row.status)}</td></tr>) : <tr><td colSpan={6}>No governance risks registered.</td></tr>}</tbody></table></div></section> : null}
    {tab === "CONTROLS" ? <section className="governance-panel"><div className="governance-panel-title"><div><h2>Platform Governance Controls</h2><p>{controls.length} control records loaded from the governance registry.</p></div></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Control</th><th>Domain</th><th>Owner</th><th>Review cadence</th><th>Status</th></tr></thead><tbody>{controls.length ? controls.map((row) => <tr key={row.id}><td><strong>{row.controlCode}</strong><small>{row.title}</small></td><td>{row.domain}</td><td>{row.ownerRole || "-"}</td><td>{text(row.reviewCadence)}</td><td>{text(row.status)}</td></tr>) : <tr><td colSpan={5}>No controls found.</td></tr>}</tbody></table></div></section> : null}
    {tab === "CONTINUITY" ? <div className="governance-grid"><section className="governance-panel"><div className="governance-panel-title"><div><h2>Disaster Recovery Incidents</h2><p>Downtime declarations, recovery status, and reconciliation evidence.</p></div><button className="primary" onClick={() => setModal("dr")}>Report DR Incident</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Incident</th><th>Severity</th><th>Status</th><th>Declared</th></tr></thead><tbody>{drIncidents.length ? drIncidents.map((row) => <tr key={row.id}><td>{row.incidentCode}<small>{row.notes || row.fallbackMode || "-"}</small></td><td>{row.severity}</td><td>{text(row.status)}</td><td>{date(row.declaredAt)}</td></tr>) : <tr><td colSpan={4}>No DR incidents found.</td></tr>}</tbody></table></div></section><section className="governance-panel"><div className="governance-panel-title"><div><h2>MPI Duplicate Review</h2><p>Potential duplicate patients awaiting controlled human review.</p></div><button className="primary" onClick={async () => { try { await api.post("/governance/mpi/scan"); notify("MPI scan queued."); await load(); } catch (error: any) { notify(error?.response?.data?.message || "MPI scan failed."); } }}>Run MPI Scan</button></div><div className="governance-table-wrap"><table className="governance-table"><thead><tr><th>Incoming patient</th><th>Existing patient</th><th>Match score</th><th>Status</th></tr></thead><tbody>{mpiCandidates.length ? mpiCandidates.map((row) => <tr key={row.id}><td>{row.incomingPatientId || "-"}</td><td>{row.existingPatientId}</td><td>{row.score}%</td><td>{text(row.status)}</td></tr>) : <tr><td colSpan={4}>No duplicate candidates found.</td></tr>}</tbody></table></div></section></div> : null}
    </div>
    <FormDialog
      open={Boolean(modal)}
      onClose={() => setModal("")}
      title={modal === "event" ? "Report Safety Event" : modal === "rca" ? "Create Root Cause Analysis" : modal === "capa" ? "Create CAPA" : modal === "audit" ? "Plan Clinical Audit" : modal === "standard" ? "Add Accreditation Standard" : modal === "dr" ? "Report DR Incident" : "Register Governance Risk"}
      kicker="Governance & Safety"
      railTitle="Safety & Governance"
      railSubtitle="Structured compliance intake"
      stages={[
        { key: "event", title: "Safety Event", subtitle: "Incident / near-miss" },
        { key: "rca", title: "RCA", subtitle: "Root cause analysis" },
        { key: "capa", title: "CAPA", subtitle: "Corrective action" },
        { key: "audit", title: "Clinical Audit", subtitle: "Compliance sample" },
        { key: "standard", title: "Accreditation", subtitle: "KQMH standards" },
        { key: "risk", title: "Risk Register", subtitle: "Likelihood × impact" },
        { key: "dr", title: "DR Incident", subtitle: "Continuity event" },
      ]}
      activeStage={modal || "event"}
      onStageChange={(stage) => setModal(stage as Modal)}
      size="lg"
      saving={saving}
      onSubmit={(e) => modal && void submit(e, modal)}
      submitLabel={modal === "event" ? "Submit Event" : modal === "rca" ? "Create RCA" : modal === "capa" ? "Create CAPA" : modal === "audit" ? "Plan Audit" : modal === "standard" ? "Save Standard" : modal === "dr" ? "Report DR Incident" : "Register Risk"}
    >
      <div className="ml-form-grid">
        {modal === "event" ? <><Field label="Event type"><select value={event.incidentType} onChange={(e) => setEvent({ ...event, incidentType: e.target.value })}><option>NEAR_MISS</option><option>MEDICATION_ERROR</option><option>PATIENT_FALL</option><option>WRONG_SITE_SURGERY</option><option>UNEXPECTED_DEATH</option><option>EQUIPMENT_FAILURE</option><option>PRIVACY_INCIDENT</option><option>OTHER</option></select></Field><Field label="Severity"><select value={event.severity} onChange={(e) => setEvent({ ...event, severity: e.target.value })}><option>GRADE_0</option><option>GRADE_1</option><option>GRADE_2</option><option>GRADE_3</option><option>GRADE_4</option><option>GRADE_5</option></select></Field><Field label="Department"><input value={event.departmentId} onChange={(e) => setEvent({ ...event, departmentId: e.target.value })}/></Field><Field label="Patient ID (optional)"><input value={event.patientId} onChange={(e) => setEvent({ ...event, patientId: e.target.value })}/></Field><Field wide label="Reporter visibility"><select value={event.reporterVisibility} onChange={(e) => setEvent({ ...event, reporterVisibility: e.target.value })}><option>IDENTIFIED</option><option>CONFIDENTIAL</option><option>ANONYMOUS</option></select></Field><Field wide label="What happened"><textarea required value={event.description} onChange={(e) => setEvent({ ...event, description: e.target.value })}/></Field><Field wide label="Immediate containment"><textarea value={event.immediateActions} onChange={(e) => setEvent({ ...event, immediateActions: e.target.value })}/></Field></> : null}
        {modal === "rca" ? <><Field label="Incident ID"><input required value={rca.incidentId} onChange={(e) => setRca({ ...rca, incidentId: e.target.value })}/></Field><Field label="Methodology"><select value={rca.methodology} onChange={(e) => setRca({ ...rca, methodology: e.target.value })}><option>5_WHYS</option><option>FISHBONE</option><option>CONTRIBUTING_FACTORS</option></select></Field><Field wide label="Contributing factors (comma separated)"><input value={rca.contributingFactors} onChange={(e) => setRca({ ...rca, contributingFactors: e.target.value })}/></Field><Field wide label="Root causes"><textarea value={rca.rootCauses} onChange={(e) => setRca({ ...rca, rootCauses: e.target.value })}/></Field><Field wide label="Recommendations (one per line)"><textarea value={rca.recommendations} onChange={(e) => setRca({ ...rca, recommendations: e.target.value })}/></Field></> : null}
        {modal === "capa" ? <><Field wide label="Action description"><textarea required value={capa.actionDescription} onChange={(e) => setCapa({ ...capa, actionDescription: e.target.value })}/></Field><Field label="Source ID"><input value={capa.sourceId} onChange={(e) => setCapa({ ...capa, sourceId: e.target.value })}/></Field><Field label="Owner user ID"><input value={capa.responsiblePersonId} onChange={(e) => setCapa({ ...capa, responsiblePersonId: e.target.value })}/></Field><Field label="Priority"><select value={capa.priority} onChange={(e) => setCapa({ ...capa, priority: e.target.value })}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select></Field><Field label="Due date"><input required type="date" value={capa.dueDate} onChange={(e) => setCapa({ ...capa, dueDate: e.target.value })}/></Field></> : null}
        {modal === "audit" ? <><Field label="Audit title"><input required value={audit.auditTitle} onChange={(e) => setAudit({ ...audit, auditTitle: e.target.value })}/></Field><Field label="Topic"><input value={audit.auditTopic} onChange={(e) => setAudit({ ...audit, auditTopic: e.target.value })}/></Field><Field wide label="Standard / criteria"><input required value={audit.standardOrCriteria} onChange={(e) => setAudit({ ...audit, standardOrCriteria: e.target.value })}/></Field><Field label="Sample size"><input type="number" min="0" value={audit.sampleSize} onChange={(e) => setAudit({ ...audit, sampleSize: e.target.value })}/></Field><Field label="Period start"><input type="date" value={audit.auditPeriodStart} onChange={(e) => setAudit({ ...audit, auditPeriodStart: e.target.value })}/></Field><Field label="Period end"><input type="date" value={audit.auditPeriodEnd} onChange={(e) => setAudit({ ...audit, auditPeriodEnd: e.target.value })}/></Field><Field wide label="Recommendations"><textarea value={audit.recommendations} onChange={(e) => setAudit({ ...audit, recommendations: e.target.value })}/></Field></> : null}
        {modal === "standard" ? <><Field label="Accreditation body"><input value={standard.accreditationBody} onChange={(e) => setStandard({ ...standard, accreditationBody: e.target.value })}/></Field><Field label="Standard code"><input required value={standard.standardCode} onChange={(e) => setStandard({ ...standard, standardCode: e.target.value })}/></Field><Field label="Domain"><input value={standard.domain} onChange={(e) => setStandard({ ...standard, domain: e.target.value })}/></Field><Field label="Compliance status"><select value={standard.complianceStatus} onChange={(e) => setStandard({ ...standard, complianceStatus: e.target.value })}><option>NOT_ASSESSED</option><option>COMPLIANT</option><option>PARTIALLY_COMPLIANT</option><option>NON_COMPLIANT</option><option>NOT_APPLICABLE</option></select></Field><Field wide label="Requirement description"><textarea required value={standard.standardDescription} onChange={(e) => setStandard({ ...standard, standardDescription: e.target.value })}/></Field><Field wide label="Gap description"><textarea value={standard.gapDescription} onChange={(e) => setStandard({ ...standard, gapDescription: e.target.value })}/></Field></> : null}
        {modal === "dr" ? <><Field wide label="Incident title"><input required value={dr.title} onChange={(e) => setDr({ ...dr, title: e.target.value })}/></Field><Field label="Severity"><select value={dr.severity} onChange={(e) => setDr({ ...dr, severity: e.target.value })}><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option></select></Field><Field wide label="Description"><textarea required value={dr.description} onChange={(e) => setDr({ ...dr, description: e.target.value })}/></Field></> : null}
        {modal === "risk" ? <><Field label="Category"><select value={risk.category} onChange={(e) => setRisk({ ...risk, category: e.target.value })}><option>CLINICAL</option><option>PATIENT_SAFETY</option><option>OPERATIONAL</option><option>REGULATORY</option><option>PRIVACY</option><option>INFRASTRUCTURE</option><option>WORKFORCE</option></select></Field><Field label="Owner"><input value={risk.owner} onChange={(e) => setRisk({ ...risk, owner: e.target.value })}/></Field><Field label="Likelihood (1-5)"><input type="number" min="1" max="5" value={risk.likelihood} onChange={(e) => setRisk({ ...risk, likelihood: e.target.value })}/></Field><Field label="Impact (1-5)"><input type="number" min="1" max="5" value={risk.impact} onChange={(e) => setRisk({ ...risk, impact: e.target.value })}/></Field><Field wide label="Risk description"><textarea required value={risk.description} onChange={(e) => setRisk({ ...risk, description: e.target.value })}/></Field><Field wide label="Mitigation"><textarea value={risk.mitigation} onChange={(e) => setRisk({ ...risk, mitigation: e.target.value })}/></Field></> : null}
      </div>
    </FormDialog>
    {selectedRow ? <section className="ml-inline-panel" aria-label={selectedRow.title}><div className="ml-inline-panel-head"><div><div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "var(--ml-text-muted)" }}>GOVERNANCE RECORD</div><h2>{selectedRow.title}</h2></div><button type="button" className="ml-btn ml-btn-secondary ml-btn-sm" onClick={() => setSelectedRow(null)}>← Back to Register</button></div><div className="ml-inline-panel-body"><div className="ml-inspector-fields-grid">{selectedRow.values.map((value, index) => <div key={`${index}-${value.slice(0, 12)}`} className="ml-inspector-field"><label>Field {index + 1}</label><strong>{value}</strong></div>)}</div></div></section> : null}
  </main>;
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) { return <label className={`ml-form-field${wide ? " is-wide" : ""}`}><span>{label}</span>{children}</label>; }
