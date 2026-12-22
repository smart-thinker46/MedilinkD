import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, IdCard, Printer, QrCode, RefreshCw, Search } from "lucide-react";
import { apiFetch } from "../../lib/apiClient";
import { resolveAssetUrl } from "../../lib/utils";
import { FormDialog } from "../workspace/FormDialog";
import { StatusBadge } from "../workspace/WorkspaceUi";

export interface PatientIdCardPatient {
  id: string;
  name: string;
  regNo?: string;
  mrn?: string;
  phone?: string;
  gender?: string;
  nationalId?: string;
  dateOfBirth?: string;
  photoUrl?: string;
}

interface PatientIdCardDialogProps {
  open: boolean;
  onClose: () => void;
  patients: PatientIdCardPatient[];
  initialPatientId?: string;
  facility?: {
    name?: string;
    logoUrl?: string | null;
    phone?: string | null;
    address?: string | null;
    code?: string | null;
  } | null;
  onStatus?: (message: string) => void;
}

interface IdentityCardData {
  patientId?: string;
  mrn?: string;
  name?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
  barcodeValue?: string | null;
  qrPayload?: string | null;
  qrImageUrl?: string | null;
  hospital?: {
    name?: string;
    logoUrl?: string | null;
    phone?: string | null;
    address?: string | null;
    code?: string | null;
  };
  source?: "backend" | "local";
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[ch] || ch;
  });
}

export function PatientIdCardDialog({
  open,
  onClose,
  patients,
  initialPatientId = "",
  facility,
  onStatus,
}: PatientIdCardDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(initialPatientId);
  const [card, setCard] = useState<IdentityCardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedId(initialPatientId || "");
    setError("");
    setQrFailed(false);
    if (!initialPatientId) {
      setCard(null);
    }
  }, [open, initialPatientId]);

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients
      .filter((p) => {
        if (!q) return true;
        return `${p.name} ${p.regNo || ""} ${p.mrn || ""} ${p.phone || ""} ${p.nationalId || ""}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 40);
  }, [patients, search]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedId) || null,
    [patients, selectedId],
  );

  const loadIdentityCard = async (patientId: string) => {
    if (!patientId) {
      setError("Select a patient before generating an ID card.");
      return;
    }
    setLoading(true);
    setError("");
    setQrFailed(false);
    try {
      const res = await apiFetch(`/patients/${encodeURIComponent(patientId)}/identity-card`);
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = String(body?.message || body?.error || `HTTP ${res.status} while loading identity card.`);
        setCard(null);
        setError(msg);
        return;
      }
      const data = body?.data || body || {};
      setCard({ ...data, source: "backend" });
      onStatus?.(`Identity card prepared for ${data?.name || "patient"}.`);
    } catch (err: any) {
      setCard(null);
      setError(String(err?.message || "Could not load authoritative patient identity card from the server."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && selectedId) {
      void loadIdentityCard(selectedId);
    }
  }, [open, selectedId]);

  const handlePrint = () => {
    if (!card || typeof window === "undefined") return;
    const popup = window.open("", "patient-identity-card", "width=700,height=520");
    if (!popup) {
      setError("Allow pop-ups in your browser/desktop settings to print the ID card.");
      return;
    }
    const hospital = card.hospital || facility || {};
    const dobText = card.dateOfBirth ? new Date(card.dateOfBirth).toLocaleDateString() : "Not captured";
    const qrHtml =
      card.qrImageUrl && !qrFailed
        ? `<img class="qr" src="${escapeHtml(card.qrImageUrl)}" alt="Patient identity QR code">`
        : `<div class="qr-text">ID:${escapeHtml((card.mrn || card.patientId || "").slice(0, 8))}</div>`;
    const photoHtml = card.photoUrl
      ? `<img src="${escapeHtml(resolveAssetUrl(card.photoUrl))}" alt="Patient photo">`
      : `<span>${escapeHtml(String(card.name || "P").slice(0, 1).toUpperCase())}</span>`;

    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(hospital.name || "Patient ID Card")} — ${escapeHtml(card.mrn || card.name || "")}</title>
<style>
  @page { size: 85.6mm 54mm; margin: 2mm; }
  @media screen { body { padding: 24px; background: #e2e8f0; display: flex; justify-content: center; } }
  * { box-sizing: border-box; }
  html, body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; }
  .card { width: 460px; max-width: 100%; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background: linear-gradient(145deg, #fff 0%, #f1f5f9 100%); page-break-inside: avoid; }
  .brand { display: grid; grid-template-columns: 42px minmax(0, 1fr) 50px; align-items: center; gap: 10px; padding: 11px 14px; background: linear-gradient(110deg, #0f172a, #0b7a73); color: #fff; }
  .logo { width: 42px; height: 42px; border-radius: 7px; background: #fff; object-fit: contain; padding: 3px; display: grid; place-items: center; color: #0b7a73; font-weight: 900; font-size: 20px; }
  .eyebrow { display: block; font-size: 9px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: #99f6e4; }
  .title { display: block; font-size: 14px; font-weight: 700; margin-top: 1px; }
  .meta { display: block; font-size: 9px; color: #e2e8f0; margin-top: 1px; }
  .qr { width: 50px; height: 50px; border: 2px solid #fff; border-radius: 5px; background: #fff; object-fit: contain; }
  .qr-text { width: 50px; height: 50px; border: 1px solid #99f6e4; border-radius: 5px; display: grid; place-items: center; font-size: 8px; text-align: center; background: rgba(255,255,255,.12); }
  .body { display: grid; grid-template-columns: 78px minmax(0, 1fr); gap: 12px; padding: 12px 14px; }
  .photo { width: 78px; height: 92px; border: 1px solid #cbd5e1; border-radius: 7px; overflow: hidden; display: grid; place-items: center; background: #e2e8f0; color: #0b7a73; font-size: 28px; font-weight: 900; }
  .photo img { width: 100%; height: 100%; object-fit: cover; }
  .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 12px; align-content: start; }
  .lbl { display: block; font-size: 8.5px; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: .04em; }
  .val { display: block; font-size: 12px; font-weight: 700; color: #0f172a; margin-top: 1px; overflow-wrap: anywhere; }
  .foot { display: flex; justify-content: space-between; padding: 7px 14px 10px; border-top: 1px dashed #cbd5e1; font-family: ui-monospace, monospace; font-size: 9.5px; color: #334155; }
</style></head><body>
  <main class="card">
    <header class="brand">
      ${hospital.logoUrl ? `<img class="logo" src="${escapeHtml(resolveAssetUrl(hospital.logoUrl))}" alt="Logo">` : `<div class="logo">+</div>`}
      <div>
        <span class="eyebrow">${escapeHtml(hospital.name || "Hospital")}</span>
        <strong class="title">Patient Identity Card</strong>
        <span class="meta">${escapeHtml(hospital.address || "Facility address not configured")} · Tel: ${escapeHtml(hospital.phone || "—")}</span>
      </div>
      ${qrHtml}
    </header>
    <section class="body">
      <div class="photo">${photoHtml}</div>
      <div class="fields">
        <div style="grid-column: 1 / -1;"><span class="lbl">Full Name</span><strong class="val">${escapeHtml(card.name || "—")}</strong></div>
        <div><span class="lbl">MRN</span><strong class="val">${escapeHtml(card.mrn || "—")}</strong></div>
        <div><span class="lbl">Date of Birth</span><strong class="val">${escapeHtml(dobText)}</strong></div>
        <div><span class="lbl">Sex</span><strong class="val">${escapeHtml(card.gender || "Not captured")}</strong></div>
        <div><span class="lbl">Phone</span><strong class="val">${escapeHtml(card.phone || "Not captured")}</strong></div>
      </div>
    </section>
    <footer class="foot">
      <span>CODE: ${escapeHtml(card.barcodeValue || card.mrn || "—")}</span>
      <span>${escapeHtml(hospital.code || "MEDILINK HMIS")}</span>
    </footer>
  </main>
  <script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};</script>
</body></html>`;
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  };

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Patient ID Card & QR Code"
      subtitle="Generate, verify, and print CR80-proportioned patient identification cards from the authoritative MPI record."
      kicker="Patient Registration"
      icon={<IdCard size={18} />}
      size="lg"
      error={error || null}
      hideFooter={false}
      cancelLabel="Close"
      footerExtra={
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="ml-btn ml-btn-secondary"
            disabled={!selectedId || loading}
            onClick={() => void loadIdentityCard(selectedId)}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            {loading ? "Loading..." : "Refresh Preview"}
          </button>
          <button
            type="button"
            className="ml-btn ml-btn-primary"
            disabled={!card || loading}
            onClick={handlePrint}
          >
            <Printer size={14} />
            Print / Save ID Card
          </button>
        </div>
      }
    >
      <div className="ml-idcard-layout">
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <label className="ml-form-field">
            <span>Search Patient</span>
            <div style={{ position: "relative" }}>
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--ml-text-muted)",
                }}
              />
              <input
                type="text"
                placeholder="Name, MRN, phone, or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: "30px" }}
              />
            </div>
          </label>

          <label className="ml-form-field">
            <span>
              Patient Record <strong className="ml-form-required">*</strong>
            </span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              disabled={loading}
            >
              <option value="">Select a registered patient</option>
              {filteredPatients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.regNo || p.mrn || p.id.slice(0, 8)}
                </option>
              ))}
            </select>
            <span className="ml-form-hint">
              Showing {filteredPatients.length} matching registered patient{filteredPatients.length === 1 ? "" : "s"}.
            </span>
          </label>

          {selectedPatient ? (
            <div className="ml-card" style={{ padding: "12px 14px", background: "var(--ml-surface-2)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                <strong style={{ fontSize: "0.84rem" }}>Selected Patient Identity</strong>
                <StatusBadge label={card ? "MPI Verified" : "Pending"} tone={card ? "success" : "neutral"} />
              </div>
              <div style={{ display: "grid", gap: "4px", fontSize: "0.78rem", color: "var(--ml-text-secondary)" }}>
                <div><strong>Name:</strong> {selectedPatient.name}</div>
                <div><strong>MRN:</strong> {selectedPatient.regNo || selectedPatient.mrn || "—"}</div>
                <div><strong>Phone:</strong> {selectedPatient.phone || "Not captured"}</div>
                <div><strong>Facility:</strong> {card?.hospital?.name || facility?.name || "Current facility"}</div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="ml-idcard-preview-stage">
          {loading ? (
            <div style={{ padding: "48px 16px", textAlign: "center", color: "var(--ml-text-muted)", fontSize: "0.84rem" }}>
              Loading authoritative identity card from server...
            </div>
          ) : card ? (
            <>
              <div className="ml-idcard-cr80" aria-label="Patient ID card preview">
                <div className="ml-idcard-brand">
                  {card.hospital?.logoUrl ? (
                    <img
                      src={resolveAssetUrl(card.hospital.logoUrl)}
                      alt="Hospital logo"
                      className="ml-idcard-logo"
                    />
                  ) : (
                    <div className="ml-idcard-logo">+</div>
                  )}
                  <div className="ml-idcard-brand-copy">
                    <span>{card.hospital?.name || facility?.name || "Hospital"}</span>
                    <strong>Patient Identity Card</strong>
                    <small>
                      {card.hospital?.address || facility?.address || "Address not configured"} · Tel:{" "}
                      {card.hospital?.phone || facility?.phone || "—"}
                    </small>
                  </div>
                  {card.qrImageUrl && !qrFailed ? (
                    <img
                      src={card.qrImageUrl}
                      alt="Patient identity QR code"
                      className="ml-idcard-qr"
                      onError={() => setQrFailed(true)}
                    />
                  ) : (
                    <div className="ml-idcard-qr" style={{ display: "grid", placeItems: "center", color: "#0b7a73" }} title="QR image offline or unavailable">
                      <QrCode size={22} />
                    </div>
                  )}
                </div>

                <div className="ml-idcard-body">
                  {card.photoUrl ? (
                    <img src={resolveAssetUrl(card.photoUrl)} alt="Patient" className="ml-idcard-photo" />
                  ) : (
                    <div className="ml-idcard-photo">
                      {String(card.name || "P").slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="ml-idcard-fields">
                    <div style={{ gridColumn: "1 / -1" }}>
                      <span>Patient Name</span>
                      <strong>{card.name || "—"}</strong>
                    </div>
                    <div>
                      <span>MRN</span>
                      <strong>{card.mrn || "—"}</strong>
                    </div>
                    <div>
                      <span>Date of Birth</span>
                      <strong>
                        {card.dateOfBirth ? new Date(card.dateOfBirth).toLocaleDateString() : "Not captured"}
                      </strong>
                    </div>
                    <div>
                      <span>Sex</span>
                      <strong>{card.gender || "Not captured"}</strong>
                    </div>
                    <div>
                      <span>Phone</span>
                      <strong>{card.phone || "Not captured"}</strong>
                    </div>
                  </div>
                </div>

                <div className="ml-idcard-barcode-strip">
                  <span>CODE: {card.barcodeValue || card.mrn || "—"}</span>
                  <span>{card.hospital?.code || facility?.code || "MEDILINK HMIS"}</span>
                </div>
              </div>

              {qrFailed ? (
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.74rem", color: "var(--ml-warning)" }}>
                  <AlertCircle size={13} />
                  <span>External QR image service unreachable; opaque QR payload preserved: {card.qrPayload}</span>
                </div>
              ) : (
                <span className="ml-form-hint">
                  Print format: CR80 standard (85.6mm × 54mm). QR payload contains opaque patient ID reference only.
                </span>
              )}
            </>
          ) : (
            <div style={{ padding: "48px 20px", textAlign: "center", color: "var(--ml-text-muted)", fontSize: "0.84rem" }}>
              Select a registered patient on the left to load and preview their identity card.
            </div>
          )}
        </div>
      </div>
    </FormDialog>
  );
}
