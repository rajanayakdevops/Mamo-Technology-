// ─────────────────────────────────────────────
// EWayBillPage — India E-Way Bill management (Indian companies only).
// Official NIC API generation is NOT connected: users prepare the e-way bill
// here, generate it on ewaybillgst.gov.in, then record the 12-digit number.
// ─────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Download, Ban, Clock, ArrowLeft, FileCheck2, Eye } from "lucide-react";
import EWayBillDocument from "./EWayBillDocument";
import { PageTopbar, Card, Table, Badge, Kpi, KpiGrid, Notice, Modal, ErrorList, fmtDate } from "./ui";
import {
  createEwayBillFromInvoice, validateEwayBill, deriveStatus, recordGeneratedEwayBill, cancelEwayBill, extendEwayBill,
  canCancel, canExtend, ewayBillHint, TRANSPORT_MODES, SUB_SUPPLY_TYPES, CANCEL_REASONS, EXTEND_REASONS, EWB_RULES,
} from "../../country/india/ewayBill";
import { STORE_KINDS, loadCompanyList, upsertCompanyItem } from "../../country/companyStore";
import { buildInvoicePdf } from "../../utils/invoice";
import { formatCurrency } from "../../country/currency";

const inr = (v) => formatCurrency(v || 0, "INR");
const TONES = { Draft: "draft", Ready: "ready", Generated: "issued", Active: "active", Expired: "expired", Cancelled: "cancelled", Error: "error" };

export default function EWayBillPage({ invoices, companyProfile, companyId, onMenuToggle, notify }) {
  const [list, setList] = useState([]);
  const [current, setCurrent] = useState(null);
  const [picker, setPicker] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    loadCompanyList(STORE_KINDS.EWAY_BILLS, companyId).then(setList).catch((e) => setLoadError(e.message));
  }, [companyId]);

  async function save(ewb) {
    const next = await upsertCompanyItem(STORE_KINDS.EWAY_BILLS, companyId, ewb);
    setList(next);
    return ewb;
  }

  const withStatus = list.map((e) => ({ ...e, _status: deriveStatus(e) }));
  const counts = withStatus.reduce((a, e) => ({ ...a, [e._status]: (a[e._status] || 0) + 1 }), {});
  const indianInvoices = invoices.filter((i) => i.countryCode !== "AE" && i.invoiceNumber);

  if (current) {
    return <EwbEditor ewb={current} setEwb={setCurrent} companyProfile={companyProfile} onSave={save} onBack={() => setCurrent(null)} onMenuToggle={onMenuToggle} notify={notify} />;
  }

  return (
    <>
      <PageTopbar title="E-Way Bills" subtitle="GST e-way bills for movement of goods (CGST Rule 138)" onMenuToggle={onMenuToggle}
        actions={<button type="button" className="primary-button" onClick={() => setPicker(true)}><Plus size={15} /> New E-Way Bill</button>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Notice tone="warn">
          <b>Official API generation: NOT CONNECTED.</b> Prepare and validate the e-way bill here, generate it on the official portal
          (ewaybillgst.gov.in), then record the 12-digit EWB number to track validity. Connecting the NIC API requires GSP/API credentials.
        </Notice>
        {loadError && <Notice tone="warn">{loadError}</Notice>}
        <KpiGrid>
          {["Draft", "Ready", "Active", "Expired", "Cancelled"].map((s) => <Kpi key={s} label={s} value={counts[s] || 0} tone={s === "Active" ? "good" : s === "Expired" ? "bad" : "default"} />)}
        </KpiGrid>
        <Card>
          <Table rows={withStatus} onRowClick={setCurrent} empty="No e-way bills yet."
            columns={[
              { key: "ewbNumber", label: "EWB No.", render: (e) => e.ewbNumber || <i style={{ color: "var(--muted)" }}>Not generated</i> },
              { key: "documentNumber", label: "Invoice" },
              { key: "documentDate", label: "Doc date", render: (e) => fmtDate(e.documentDate) },
              { key: "r", label: "Recipient", render: (e) => e.recipient?.name },
              { key: "g", label: "Recipient GSTIN", render: (e) => e.recipient?.gstin },
              { key: "v", label: "Value", align: "right", render: (e) => inr(e.totals?.total) },
              { key: "veh", label: "Vehicle", render: (e) => e.transport?.vehicleNumber || "—" },
              { key: "valid", label: "Valid until", render: (e) => e.validUntil ? new Date(e.validUntil).toLocaleString("en-IN") : "—" },
              { key: "s", label: "Status", render: (e) => <Badge tone={TONES[e._status]}>{e._status}</Badge> },
            ]} />
        </Card>
      </div>
      {picker && (
        <Modal title="Prepare e-way bill from invoice" onClose={() => setPicker(false)} width={720}>
          <Table rows={indianInvoices} empty="No saved GST invoices."
            onRowClick={(inv) => { setPicker(false); setCurrent(createEwayBillFromInvoice(inv, companyProfile)); }}
            columns={[
              { key: "invoiceNumber", label: "Invoice" },
              { key: "d", label: "Date", render: (i) => fmtDate(i.invoiceDate) },
              { key: "b", label: "Buyer", render: (i) => i.buyer?.companyName || i.buyer?.customerName },
              { key: "h", label: "E-way bill", render: (i) => { const h = ewayBillHint(i, companyProfile); return <span title={h.note}>{h.likelyRequired ? <Badge tone="ready">Likely required</Badge> : <Badge tone="draft">{h.hasGoods ? "Below threshold" : "Services only"}</Badge>}</span>; } },
              { key: "v", label: "Consignment value", align: "right", render: (i) => inr(ewayBillHint(i).value) },
            ]} />
        </Modal>
      )}
    </>
  );
}

function Section({ title, children }) {
  return <Card title={title}><div className="settings-field-grid">{children}</div></Card>;
}

function EwbEditor({ ewb, setEwb, companyProfile = {}, onSave, onBack, onMenuToggle, notify }) {
  const printRef = useRef(null);
  const [errors, setErrors] = useState([]);
  const [dialog, setDialog] = useState(null);
  const status = deriveStatus(ewb);
  const locked = Boolean(ewb.ewbNumber);
  const set = (path, value) => {
    const [a, b] = path.split(".");
    setEwb(b ? { ...ewb, [a]: { ...ewb[a], [b]: value } } : { ...ewb, [a]: value });
  };
  const F = (label, path, type = "text", rest = {}) => {
    const [a, b] = path.split(".");
    const v = b ? ewb[a]?.[b] : ewb[a];
    return <label className="field"><span>{label}</span><input type={type} value={v ?? ""} onChange={(e) => set(path, e.target.value)} {...rest} /></label>;
  };
  const validation = useMemo(() => validateEwayBill(ewb), [ewb]);

  async function saveDraft() {
    const next = { ...ewb, status: validation.length ? "Draft" : "Ready" };
    await onSave(next); setEwb(next); setErrors(validation);
    notify?.("success", validation.length ? "Saved as draft" : "Saved — ready to generate on the portal");
  }

  return (
    <>
      <PageTopbar title={ewb.ewbNumber ? `EWB ${ewb.ewbNumber}` : "New E-Way Bill"} subtitle={`Invoice ${ewb.documentNumber} · ${status}`} onMenuToggle={onMenuToggle}
        actions={<>
          <button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={15} /> Back</button>
          <button type="button" className="secondary-button" onClick={() => setDialog("preview")}><Eye size={15} /> Preview</button>
          <button type="button" className="secondary-button" onClick={() => buildInvoicePdf(printRef.current, `EWB_${ewb.ewbNumber || ewb.documentNumber}.pdf`)}><Download size={15} /> PDF</button>
          {!locked && <button type="button" className="secondary-button" onClick={saveDraft}>Save</button>}
          {!locked && <button type="button" className="primary-button" disabled={validation.length > 0} onClick={() => setDialog("record")}><FileCheck2 size={15} /> Record portal EWB</button>}
          {locked && canExtend(ewb).allowed && <button type="button" className="secondary-button" onClick={() => setDialog("extend")}><Clock size={15} /> Extend</button>}
          {locked && canCancel(ewb).allowed && <button type="button" className="secondary-button" style={{ color: "#dc2626", borderColor: "#dc2626" }} onClick={() => setDialog("cancel")}><Ban size={15} /> Cancel</button>}
        </>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <ErrorList errors={errors} />
        {!locked && validation.length > 0 && <ErrorList warnings={validation} />}
        <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
          <Section title="Part A — Document">
            <label className="field"><span>Supply type</span><select value={ewb.supplyType} onChange={(e) => set("supplyType", e.target.value)}><option value="O">Outward</option><option value="I">Inward</option></select></label>
            <label className="field"><span>Sub-supply type</span><select value={ewb.subSupplyType} onChange={(e) => set("subSupplyType", e.target.value)}>{SUB_SUPPLY_TYPES.map((s) => <option key={s}>{s}</option>)}</select></label>
            {F("Document number", "documentNumber", "text", {})}
            {F("Document date", "documentDate", "date", {})}
          </Section>
          <Section title="Supplier / Dispatch from">
            {F("Supplier GSTIN", "supplier.gstin", "text", {})}
            {F("Supplier name", "supplier.name", "text", {})}
            {F("Dispatch address", "dispatchFrom.address", "text", {})}
            {F("Dispatch place", "dispatchFrom.place", "text", {})}
            {F("Dispatch PIN code", "dispatchFrom.pincode", "text", { maxLength: 6 })}
            {F("Dispatch state code", "dispatchFrom.stateCode", "text", { maxLength: 2 })}
          </Section>
          <Section title="Recipient / Ship to">
            {F("Recipient GSTIN (or URP)", "recipient.gstin", "text", {})}
            {F("Recipient name", "recipient.name", "text", {})}
            {F("Delivery address", "shipTo.address", "text", {})}
            {F("Delivery place", "shipTo.place", "text", {})}
            {F("Delivery PIN code", "shipTo.pincode", "text", { maxLength: 6 })}
            {F("Delivery state code", "shipTo.stateCode", "text", { maxLength: 2 })}
          </Section>
          <Card title="Goods">
            <Table rows={ewb.items} columns={[
              { key: "description", label: "Description" }, { key: "hsn", label: "HSN" }, { key: "quantity", label: "Qty", align: "right" },
              { key: "unit", label: "Unit" }, { key: "taxableValue", label: "Taxable value", align: "right", render: (i) => inr(i.taxableValue) },
              { key: "taxRate", label: "GST %", align: "right" },
            ]} empty="No goods (HSN) lines on this invoice." />
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: "0.84rem", marginTop: 10 }}>
              <span>Taxable: <b>{inr(ewb.totals.taxableValue)}</b></span><span>CGST: <b>{inr(ewb.totals.cgst)}</b></span>
              <span>SGST: <b>{inr(ewb.totals.sgst)}</b></span><span>IGST: <b>{inr(ewb.totals.igst)}</b></span><span>Total: <b>{inr(ewb.totals.total)}</b></span>
            </div>
          </Card>
          <Section title="Part B — Transport">
            <label className="field"><span>Mode</span><select value={ewb.transport.mode} onChange={(e) => set("transport.mode", e.target.value)}>{TRANSPORT_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></label>
            {F("Approx. distance (km)", "transport.distanceKm", "number", {})}
            {F("Vehicle number", "transport.vehicleNumber", "text", {})}
            {F("Transporter ID (GSTIN/TRANSIN)", "transport.transporterId", "text", { maxLength: 15 })}
            {F("Transporter name", "transport.transporterName", "text", {})}
            {F("Transport doc no.", "transport.transportDocNumber", "text", {})}
            {F("Transport doc date", "transport.transportDocDate", "date", {})}
            <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <input type="checkbox" style={{ width: "auto" }} checked={Boolean(ewb.transport.isODC)} onChange={(e) => set("transport.isODC", e.target.checked)} />
              <span style={{ margin: 0 }}>Over-dimensional cargo</span>
            </label>
          </Section>
        </fieldset>
        {(ewb.cancellation || (ewb.extensions || []).length > 0 || ewb.history?.length) && (
          <Card title="History">
            <Table rows={(ewb.history || []).map((h, i) => ({ ...h, id: i }))} columns={[
              { key: "at", label: "Time", render: (h) => new Date(h.at).toLocaleString("en-IN") }, { key: "action", label: "Action" }, { key: "note", label: "Note", wrap: true },
            ]} />
          </Card>
        )}
      </div>

      {/* Printable e-way bill (off-screen; used for PDF export) */}
      <div style={{ position: "fixed", left: -10000, top: 0 }}>
        <EWayBillDocument ewb={ewb} companyProfile={companyProfile} docRef={printRef} />
      </div>
      {dialog === "preview" && (
        <Modal title="E-way bill preview" onClose={() => setDialog(null)} width={880}
          footer={<>
            <button type="button" className="secondary-button" onClick={() => setDialog(null)}>Close</button>
            <button type="button" className="primary-button" onClick={() => buildInvoicePdf(printRef.current, `EWB_${ewb.ewbNumber || ewb.documentNumber}.pdf`)}><Download size={15} /> Download PDF</button>
          </>}>
          <div style={{ background: "#e5e7eb", padding: 12, borderRadius: 6, overflow: "auto" }}>
            <div style={{ zoom: 0.95, boxShadow: "0 1px 4px rgba(0,0,0,0.12)", width: "fit-content", margin: "0 auto" }}>
              <EWayBillDocument ewb={ewb} companyProfile={companyProfile} />
            </div>
          </div>
        </Modal>
      )}
      {dialog === "record" && <RecordDialog onClose={() => setDialog(null)} onSubmit={async (v) => { const next = recordGeneratedEwayBill(ewb, v); await onSave(next); setEwb(next); setDialog(null); notify?.("success", `EWB ${next.ewbNumber} recorded`); }} />}
      {dialog === "cancel" && <ReasonDialog title="Cancel e-way bill" reasons={CANCEL_REASONS} onClose={() => setDialog(null)}
        note={`Cancel on the portal as well. Allowed within ${EWB_RULES.cancellationWindowHours} hours of generation.`}
        onSubmit={async ({ reason, remarks }) => { const next = cancelEwayBill(ewb, { reason, remarks }); await onSave(next); setEwb(next); setDialog(null); }} />}
      {dialog === "extend" && <ReasonDialog title="Extend validity" reasons={EXTEND_REASONS} withKm onClose={() => setDialog(null)}
        note={`Extend on the portal as well. Allowed within ${EWB_RULES.extensionWindowHours} hours before or after expiry.`}
        onSubmit={async ({ reason, remainingKm }) => { const next = extendEwayBill(ewb, { reason, remainingKm }); await onSave(next); setEwb(next); setDialog(null); }} />}
    </>
  );
}

function RecordDialog({ onClose, onSubmit }) {
  const [v, setV] = useState({ ewbNumber: "", generatedAt: new Date().toISOString().slice(0, 16), validUntil: "" });
  const [err, setErr] = useState("");
  return (
    <Modal title="Record e-way bill generated on the portal" onClose={onClose} width={520}
      footer={<><button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
        <button type="button" className="primary-button" onClick={async () => { try { await onSubmit(v); } catch (e) { setErr(e.message); } }}>Save</button></>}>
      <div className="settings-field-grid">
        <label className="field"><span>EWB number (12 digits)</span><input value={v.ewbNumber} maxLength={12} onChange={(e) => setV({ ...v, ewbNumber: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="field"><span>Generated at</span><input type="datetime-local" value={v.generatedAt} onChange={(e) => setV({ ...v, generatedAt: e.target.value })} /></label>
        <label className="field field-span-2"><span>Valid until (as printed; leave blank to calculate)</span><input type="datetime-local" value={v.validUntil} onChange={(e) => setV({ ...v, validUntil: e.target.value })} /></label>
      </div>
      {err && <ErrorList errors={[{ message: err }]} />}
    </Modal>
  );
}

function ReasonDialog({ title, reasons, withKm, note, onClose, onSubmit }) {
  const [v, setV] = useState({ reason: reasons[0], remarks: "", remainingKm: "" });
  const [err, setErr] = useState("");
  return (
    <Modal title={title} onClose={onClose} width={480}
      footer={<><button type="button" className="secondary-button" onClick={onClose}>Close</button>
        <button type="button" className="primary-button" onClick={async () => { try { await onSubmit(v); } catch (e) { setErr(e.message); } }}>Confirm</button></>}>
      <Notice tone="warn">{note}</Notice>
      <div className="settings-field-grid" style={{ marginTop: 10 }}>
        <label className="field"><span>Reason</span><select value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })}>{reasons.map((r) => <option key={r}>{r}</option>)}</select></label>
        {withKm ? <label className="field"><span>Remaining distance (km)</span><input type="number" value={v.remainingKm} onChange={(e) => setV({ ...v, remainingKm: e.target.value })} /></label>
          : <label className="field"><span>Remarks</span><input value={v.remarks} onChange={(e) => setV({ ...v, remarks: e.target.value })} /></label>}
      </div>
      {err && <ErrorList errors={[{ message: err }]} />}
    </Modal>
  );
}