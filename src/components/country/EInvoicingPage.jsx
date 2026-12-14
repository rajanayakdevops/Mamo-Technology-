// ─────────────────────────────────────────────
// EInvoicingPage — UAE electronic invoicing (PINT AE via an Accredited
// Service Provider). Generation & validation happen here; transmission goes
// through the backend adapter. Live status is shown truthfully:
// "Accepted" is only ever displayed if a real provider returns it.
// ─────────────────────────────────────────────
import { useEffect, useMemo, useState } from "react";
import { FileCode2, ShieldCheck, Send, RefreshCw } from "lucide-react";
import { PageTopbar, Card, Table, Badge, Kpi, KpiGrid, Notice, Modal, ErrorList, downloadText, fmtDate, money } from "./ui";
import { buildPintAEXml, validatePintAE, tinFromTRN, PINT_AE } from "../../country/einvoice/pintAE";
import { docTotals } from "../../country/uae/uaeDocuments";
import { STORE_KINDS, loadCompanyList, appendCompanyLog } from "../../country/companyStore";
import { supabase } from "../../utils/supabaseClient";

async function api(path, options = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch(`/api/rest/v1/einvoice${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}`, ...(options.headers || {}) },
  });
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON */ }
  return { ok: res.ok, status: res.status, json };
}

const STATUS_TONE = { Validated: "ready", "Ready for Submission": "ready", Submitted: "issued", Processing: "issued",
  Accepted: "paid", Delivered: "paid", Rejected: "error", Failed: "error", Draft: "draft", "Pending Validation": "draft" };

export default function EInvoicingPage({ invoices, creditNotes, companyProfile, companyId, bankAccounts, onSaveInvoice, onSaveCreditNote, onSaveSettings, onMenuToggle, notify }) {
  const [server, setServer] = useState(null);
  const [serverError, setServerError] = useState("");
  const [logs, setLogs] = useState([]);
  const [viewer, setViewer] = useState(null);
  const settings = companyProfile.einvoice || {};

  async function refreshStatus() {
    setServerError("");
    const r = await api("/status");
    if (r.ok) setServer(r.json.data);
    else setServerError(r.json?.message || `Backend not reachable (HTTP ${r.status}). Is the server running?`);
  }
  useEffect(() => { refreshStatus(); loadCompanyList(STORE_KINDS.EINVOICE_LOG, companyId).then(setLogs).catch(() => {}); }, [companyId]);

  const docs = useMemo(() => [
    ...invoices.filter((i) => i.countryCode === "AE" && i.status === "issued" && ["tax", "simplified"].includes(i.invoiceKind)).map((d) => ({ ...d, _type: "invoice" })),
    ...creditNotes.filter((c) => c.countryCode === "AE" && c.status === "issued").map((d) => ({ ...d, _type: "credit_note" })),
  ].sort((a, b) => (b.issuedAt || "").localeCompare(a.issuedAt || "")), [invoices, creditNotes]);

  const statusOf = (d) => d.einvoice?.status || "Draft";
  const counts = docs.reduce((acc, d) => { acc[statusOf(d)] = (acc[statusOf(d)] || 0) + 1; return acc; }, {});

  async function persist(doc, einvoice) {
    const clean = { ...doc }; delete clean._type;
    const updated = { ...clean, einvoice: { ...(doc.einvoice || {}), ...einvoice } };
    if (doc._type === "credit_note") await onSaveCreditNote(updated); else await onSaveInvoice(updated);
    return updated;
  }
  async function log(entry) { setLogs(await appendCompanyLog(companyId, entry).catch(() => logs)); }

  async function validateDoc(d) {
    const v = validatePintAE(d);
    let serverCheck = null;
    if (v.valid) {
      const r = await api("/validate", { method: "POST", body: JSON.stringify({ xml: buildPintAEXml(d, { bankAccount: bankFor(d) }) }) });
      serverCheck = r.ok ? r.json.data : { valid: false, errors: [r.json?.message || "Server validation unavailable"] };
    }
    const valid = v.valid && serverCheck?.valid !== false;
    await persist(d, { status: valid ? "Ready for Submission" : "Pending Validation", validatedAt: new Date().toISOString(),
      validation: { errors: [...v.errors.map((e) => e.message), ...(serverCheck?.errors || [])], warnings: v.warnings.map((w) => w.message) } });
    await log({ level: valid ? "info" : "error", document: d.invoiceNumber || d.creditNoteNumber, action: "validate",
      message: valid ? "Validated (pre-checks passed)" : [...v.errors.map((e) => e.message), ...(serverCheck?.errors || [])].join("; ") });
    setViewer({ doc: d, v: { ...v, errors: [...v.errors, ...(serverCheck?.errors || []).map((m) => ({ message: m }))] } });
  }

  const bankFor = (d) => bankAccounts.find((b) => b.id === d.selectedBankAccountId) || bankAccounts.find((b) => b.isDefault)
    || { iban: companyProfile.iban, swiftCode: companyProfile.swiftCode, beneficiary: companyProfile.name };

  async function submit(d) {
    const v = validatePintAE(d);
    if (!v.valid) { setViewer({ doc: d, v }); return; }
    const xml = buildPintAEXml(d, { bankAccount: bankFor(d) });
    const number = d.invoiceNumber || d.creditNoteNumber;
    const r = await api("/submit", { method: "POST", body: JSON.stringify({ xml, documentId: d.id, documentNumber: number, documentType: d._type }) });
    const data = r.json?.data || {};
    const status = r.ok ? data.status : "Failed";
    const submission = { at: new Date().toISOString(), provider: data.provider || server?.provider, environment: data.environment || server?.environment,
      submissionId: data.submissionId || null, status, message: r.ok ? data.message : (r.json?.message || `HTTP ${r.status}`), testMode: Boolean(data.testMode) };
    await persist(d, { status, lastSubmission: submission, submissions: [...(d.einvoice?.submissions || []), submission] });
    await log({ level: r.ok ? "info" : "error", document: number, action: "submit", message: `${status}: ${submission.message}` });
    notify?.(r.ok ? "info" : "error", `${number}: ${status}`, submission.message);
  }

  async function refreshDoc(d) {
    const id = d.einvoice?.lastSubmission?.submissionId;
    if (!id) return;
    const r = await api(`/submissions/${encodeURIComponent(id)}`);
    const status = r.ok ? r.json.data.status : statusOf(d);
    await persist(d, { status, lastCheckedAt: new Date().toISOString() });
    await log({ level: r.ok ? "info" : "error", document: d.invoiceNumber || d.creditNoteNumber, action: "status", message: r.ok ? `${status}: ${r.json.data.message || ""}` : r.json?.message });
  }

  const sellerTin = tinFromTRN(companyProfile.trn);

  return (
    <>
      <PageTopbar title="eInvoicing" subtitle="UAE electronic invoicing · PINT AE (Peppol) via Accredited Service Provider" onMenuToggle={onMenuToggle}
        actions={<button type="button" className="secondary-button" onClick={refreshStatus}><RefreshCw size={15} /> Refresh</button>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Notice tone={server?.connected ? "ok" : "warn"}>
          <b>Integration status: {server ? (server.connected ? "CONNECTED" : server.testMode ? "TEST MODE" : "NOT CONNECTED") : "unknown"}.</b>{" "}
          {serverError || server?.message}{" "}
          A PDF is not an electronic invoice. Under the UAE mandate, eInvoices are exchanged in PINT AE format through a Ministry of Finance–accredited service provider.
        </Notice>

        <KpiGrid>
          <Kpi label="Eligible documents" value={docs.length} />
          <Kpi label="Ready for submission" value={counts["Ready for Submission"] || 0} tone="accent" />
          <Kpi label="Submitted / processing" value={(counts.Submitted || 0) + (counts.Processing || 0)} />
          <Kpi label="Accepted" value={counts.Accepted || 0} tone="good" hint="Only when a real provider confirms" />
          <Kpi label="Rejected / failed" value={(counts.Rejected || 0) + (counts.Failed || 0)} tone="bad" />
        </KpiGrid>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
          <Card title="eInvoice settings" subtitle="Stored with this company (no secrets)">
            <div className="settings-field-grid">
              <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <input type="checkbox" style={{ width: "auto" }} checked={Boolean(settings.enabled)} onChange={(e) => onSaveSettings({ ...settings, enabled: e.target.checked })} />
                <span style={{ margin: 0 }}>Electronic invoicing enabled for this company</span>
              </label>
              <label className="field"><span>Company TRN</span><input readOnly value={companyProfile.trn || "Not set (Settings)"} /></label>
              <label className="field"><span>Electronic address (TIN, scheme {PINT_AE.endpointScheme})</span><input readOnly value={sellerTin || "Derived from a 15-digit TRN"} /></label>
              <label className="field"><span>Accredited Service Provider</span>
                <input value={settings.aspName || ""} placeholder="e.g. name of your ASP" onChange={(e) => onSaveSettings({ ...settings, aspName: e.target.value })} />
              </label>
              <label className="field"><span>Environment</span>
                <select value={settings.environment || "test"} onChange={(e) => onSaveSettings({ ...settings, environment: e.target.value })}>
                  <option value="test">Test / sandbox</option><option value="production">Production</option>
                </select>
              </label>
              <label className="field"><span>Business size (mandate phase)</span>
                <select value={settings.phase || ""} onChange={(e) => onSaveSettings({ ...settings, phase: e.target.value })}>
                  <option value="">—</option>
                  <option value="large">Revenue ≥ AED 50m — go-live 1 Jan 2027</option>
                  <option value="other">Other businesses — go-live 1 Jul 2027</option>
                  <option value="government">Government entity — go-live 1 Oct 2027</option>
                </select>
              </label>
            </div>
          </Card>
          <Card title="Server integration" subtitle="Credentials live only in server environment variables">
            {server ? (
              <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 14px", fontSize: "0.84rem" }}>
                <span>Provider</span><b>{server.providerLabel}</b>
                <span>Environment</span><b>{server.environment}</b>
                <span>API endpoint</span><b>{server.endpointConfigured ? "Configured" : "Not configured"}</b>
                <span>Credentials</span><b>{server.credentialsConfigured ? "Configured (hidden)" : "Not configured"}</b>
                <span>Live transmission</span><b style={{ color: server.connected ? "var(--success)" : "#b45309" }}>{server.connected ? "Yes" : "No"}</b>
              </div>
            ) : <div style={{ color: "var(--muted)" }}>{serverError || "Loading…"}</div>}
            <div style={{ fontSize: "0.76rem", color: "var(--muted)", marginTop: 10, lineHeight: 1.5 }}>
              Server variables: EINVOICE_PROVIDER, EINVOICE_ENVIRONMENT, EINVOICE_ASP_ENDPOINT, EINVOICE_ASP_API_KEY. A provider adapter for your chosen ASP must be added in backend/services/einvoice/providers.js.
            </div>
          </Card>
        </div>

        <Card title="Documents" subtitle="Issued tax invoices and tax credit notes">
          <Table rows={docs} empty="No issued tax invoices yet."
            columns={[
              { key: "n", label: "Document", render: (d) => d.invoiceNumber || d.creditNoteNumber },
              { key: "t", label: "Type", render: (d) => d._type === "credit_note" ? "Credit note (381)" : "Invoice (380)" },
              { key: "d", label: "Date", render: (d) => fmtDate(d.invoiceDate || d.issueDate) },
              { key: "c", label: "Buyer", render: (d) => d.buyer?.companyName || d.buyer?.name },
              { key: "a", label: "Total", align: "right", render: (d) => money(docTotals(d)?.amountDue ?? docTotals(d)?.totalInclVat, d.currency) },
              { key: "s", label: "eInvoice status", render: (d) => <>
                <Badge tone={STATUS_TONE[statusOf(d)]}>{statusOf(d)}</Badge>
                {d.einvoice?.lastSubmission?.testMode && <> <Badge tone="test">TEST</Badge></>}
              </> },
              { key: "x", label: "", render: (d) => (
                <div style={{ display: "flex", gap: 4 }}>
                  <button type="button" className="ghost-button" title="Validate" onClick={() => validateDoc(d)}><ShieldCheck size={14} /></button>
                  <button type="button" className="ghost-button" title="View / download XML" onClick={() => setViewer({ doc: d, v: validatePintAE(d) })}><FileCode2 size={14} /></button>
                  <button type="button" className="ghost-button" title="Submit to provider" onClick={() => submit(d)}><Send size={14} /></button>
                  {d.einvoice?.lastSubmission?.submissionId && <button type="button" className="ghost-button" title="Check status" onClick={() => refreshDoc(d)}><RefreshCw size={14} /></button>}
                </div>
              ) },
            ]} />
        </Card>

        <Card title="Integration & error log" subtitle="Latest 500 events for this company">
          <Table rows={logs.slice(0, 100)} empty="No events yet."
            columns={[
              { key: "at", label: "Time", render: (l) => new Date(l.at).toLocaleString("en-GB") },
              { key: "level", label: "Level", render: (l) => <Badge tone={l.level === "error" ? "error" : "issued"}>{l.level}</Badge> },
              { key: "document", label: "Document" }, { key: "action", label: "Action" }, { key: "message", label: "Message", wrap: true },
            ]} />
        </Card>
      </div>

      {viewer && (
        <Modal title={`PINT AE — ${viewer.doc.invoiceNumber || viewer.doc.creditNoteNumber}`} onClose={() => setViewer(null)} width={900}
          footer={<>
            <button type="button" className="secondary-button" onClick={() => setViewer(null)}>Close</button>
            <button type="button" className="primary-button" disabled={!viewer.v.valid} onClick={() => downloadText(`${viewer.doc.invoiceNumber || viewer.doc.creditNoteNumber}.xml`,
              buildPintAEXml(viewer.doc, { bankAccount: bankFor(viewer.doc) }), "application/xml")}>Download XML</button>
          </>}>
          {viewer.v.valid ? <Notice tone="ok">Pre-submission checks passed. The ASP performs the authoritative PINT AE validation.</Notice> : null}
          <ErrorList errors={viewer.v.errors} warnings={viewer.v.warnings} />
          {viewer.v.valid && (
            <pre style={{ background: "#0f172a", color: "#e2e8f0", padding: 12, borderRadius: 8, fontSize: 11, maxHeight: 420, overflow: "auto" }}>
              {buildPintAEXml(viewer.doc, { bankAccount: bankFor(viewer.doc) })}
            </pre>
          )}
          {(viewer.doc.einvoice?.submissions || []).length > 0 && (
            <>
              <div style={{ fontWeight: 700, margin: "10px 0 4px" }}>Submission history</div>
              <Table rows={viewer.doc.einvoice.submissions} columns={[
                { key: "at", label: "Time", render: (s) => new Date(s.at).toLocaleString("en-GB") }, { key: "provider", label: "Provider" },
                { key: "environment", label: "Env." }, { key: "status", label: "Status" }, { key: "submissionId", label: "Submission ID" }, { key: "message", label: "Message", wrap: true },
              ]} />
            </>
          )}
        </Modal>
      )}
    </>
  );
}
