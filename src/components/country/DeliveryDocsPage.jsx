// ─────────────────────────────────────────────
// DeliveryDocsPage — UAE logistics & delivery documentation.
// Delivery notes / dispatch notes / shipment & transport documents, linked to
// invoices and customers. Clearly NOT government e-way bills, tax invoices or eInvoices.
// ─────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import { Plus, ArrowLeft, Download, Trash2 } from "lucide-react";
import { PageTopbar, Card, Table, Badge, Kpi, KpiGrid, Notice, Modal, ErrorList, fmtDate } from "./ui";
import {
  DELIVERY_DOC_TYPES, DELIVERY_STATUSES, DOCUMENT_DISCLAIMER, createDeliveryDoc, validateDeliveryDoc, assignDeliveryNumber, setDeliveryStatus,
} from "../../country/logistics/deliveryDocs";
import { STORE_KINDS, loadCompanyList, upsertCompanyItem } from "../../country/companyStore";
import { buildInvoicePdf } from "../../utils/invoice";

const TONE = { Draft: "draft", Dispatched: "issued", "In Transit": "partial", Delivered: "paid", Returned: "unpaid", Cancelled: "cancelled" };

export default function DeliveryDocsPage({ invoices, companyProfile, companyId, onMenuToggle, notify }) {
  const [list, setList] = useState([]);
  const [current, setCurrent] = useState(null);
  const [newOpen, setNewOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  useEffect(() => { loadCompanyList(STORE_KINDS.DELIVERY_DOCS, companyId).then(setList).catch(() => {}); }, [companyId]);

  async function save(doc) {
    const numbered = assignDeliveryNumber(doc, list.filter((d) => d.docType === doc.docType && d.id !== doc.id));
    setList(await upsertCompanyItem(STORE_KINDS.DELIVERY_DOCS, companyId, numbered));
    return numbered;
  }

  if (current) return <DeliveryEditor doc={current} setDoc={setCurrent} companyProfile={companyProfile} onSave={save} onBack={() => setCurrent(null)} onMenuToggle={onMenuToggle} notify={notify} />;

  const rows = list.filter((d) => filter === "all" || d.docType === filter);
  const issued = invoices.filter((i) => i.countryCode === "AE" && i.status === "issued");
  return (
    <>
      <PageTopbar title="Delivery Notes" subtitle="Logistics & delivery documents" onMenuToggle={onMenuToggle}
        actions={<button type="button" className="primary-button" onClick={() => setNewOpen(true)}><Plus size={15} /> New document</button>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Notice>{DOCUMENT_DISCLAIMER} No UAE government e-way bill system equivalent to India's was identified; these are optional business documents.</Notice>
        <KpiGrid>{["Draft", "Dispatched", "In Transit", "Delivered", "Returned"].map((s) => <Kpi key={s} label={s} value={list.filter((d) => d.status === s).length} />)}</KpiGrid>
        <Card>
          <div style={{ marginBottom: 10 }}>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All document types</option>
              {Object.values(DELIVERY_DOC_TYPES).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <Table rows={rows} onRowClick={setCurrent} empty="No delivery documents yet."
            columns={[
              { key: "number", label: "Number", render: (d) => d.number || <i>Unsaved</i> },
              { key: "t", label: "Type", render: (d) => DELIVERY_DOC_TYPES[d.docType]?.label },
              { key: "inv", label: "Invoice", render: (d) => d.invoiceNumber || "—" },
              { key: "c", label: "Customer", render: (d) => d.customer?.name },
              { key: "dd", label: "Dispatch", render: (d) => fmtDate(d.dispatchDate) },
              { key: "dl", label: "Delivered", render: (d) => fmtDate(d.deliveryDate) },
              { key: "tr", label: "Tracking", render: (d) => d.trackingNumber || "—" },
              { key: "s", label: "Status", render: (d) => <Badge tone={TONE[d.status]}>{d.status}</Badge> },
            ]} />
        </Card>
      </div>
      {newOpen && <NewDocModal issued={issued} onClose={() => setNewOpen(false)} onCreate={(type, inv) => { setNewOpen(false); setCurrent(createDeliveryDoc(type, inv)); }} />}
    </>
  );
}

function NewDocModal({ issued, onClose, onCreate }) {
  const [type, setType] = useState("delivery_note");
  const [invId, setInvId] = useState("");
  return (
    <Modal title="New delivery document" onClose={onClose} width={520}
      footer={<><button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
        <button type="button" className="primary-button" onClick={() => onCreate(type, issued.find((i) => i.id === invId) || null)}>Create</button></>}>
      <div className="settings-field-grid">
        <label className="field"><span>Document type</span><select value={type} onChange={(e) => setType(e.target.value)}>{Object.values(DELIVERY_DOC_TYPES).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
        <label className="field"><span>Linked invoice (optional)</span>
          <select value={invId} onChange={(e) => setInvId(e.target.value)}>
            <option value="">None</option>{issued.map((i) => <option key={i.id} value={i.id}>{i.invoiceNumber} · {i.buyer?.companyName || i.buyer?.name}</option>)}
          </select>
        </label>
      </div>
    </Modal>
  );
}

function DeliveryEditor({ doc, setDoc, companyProfile, onSave, onBack, onMenuToggle, notify }) {
  const ref = useRef(null);
  const [errors, setErrors] = useState([]);
  const meta = DELIVERY_DOC_TYPES[doc.docType];
  const set = (f, v) => setDoc({ ...doc, [f]: v });
  const setCust = (f, v) => setDoc({ ...doc, customer: { ...doc.customer, [f]: v } });
  const setItem = (i, f, v) => setDoc({ ...doc, items: doc.items.map((it, n) => (n === i ? { ...it, [f]: v } : it)) });
  const field = (label, value, onChange, type = "text") => <label className="field"><span>{label}</span><input type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} /></label>;

  async function save(next = doc) {
    const errs = validateDeliveryDoc(next);
    setErrors(errs);
    if (errs.length) return;
    const saved = await onSave(next); setDoc(saved); notify?.("success", `${meta.label} ${saved.number} saved`);
  }

  return (
    <>
      <PageTopbar title={doc.number ? `${meta.label} ${doc.number}` : `New ${meta.label}`} subtitle={doc.invoiceNumber ? `Linked to invoice ${doc.invoiceNumber}` : "Not linked to an invoice"} onMenuToggle={onMenuToggle}
        actions={<>
          <button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={15} /> Back</button>
          <button type="button" className="secondary-button" onClick={() => buildInvoicePdf(ref.current, `${doc.number || meta.prefix}.pdf`)}><Download size={15} /> PDF</button>
          <select value={doc.status} onChange={(e) => setDoc(setDeliveryStatus(doc, e.target.value))}>{DELIVERY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          <button type="button" className="primary-button" onClick={() => save()}>Save</button>
        </>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <ErrorList errors={errors} />
        <Card title="Customer & delivery"><div className="settings-field-grid">
          {field("Customer", doc.customer.name, (v) => setCust("name", v))}
          {field("Customer phone", doc.customer.phone, (v) => setCust("phone", v))}
          <label className="field field-span-2"><span>Delivery address</span><input value={doc.deliveryAddress} onChange={(e) => set("deliveryAddress", e.target.value)} /></label>
          {field("Dispatch date", doc.dispatchDate, (v) => set("dispatchDate", v), "date")}
          {field("Delivery date", doc.deliveryDate, (v) => set("deliveryDate", v), "date")}
          {field("Delivery reference", doc.deliveryReference, (v) => set("deliveryReference", v))}
          {field("Shipment reference", doc.shipmentReference, (v) => set("shipmentReference", v))}
        </div></Card>
        <Card title="Goods" actions={<button type="button" className="secondary-button" onClick={() => set("items", [...doc.items, { description: "", quantity: 1, unit: "Nos", weightKg: "" }])}><Plus size={14} /> Add</button>}>
          {doc.items.map((it, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "3fr 1fr 1fr 1fr auto", gap: 6, alignItems: "end", marginBottom: 6 }}>
              {field("Description", it.description, (v) => setItem(i, "description", v))}
              {field("Qty", it.quantity, (v) => setItem(i, "quantity", v), "number")}
              {field("Unit", it.unit, (v) => setItem(i, "unit", v))}
              {field("Weight (kg)", it.weightKg, (v) => setItem(i, "weightKg", v), "number")}
              <button type="button" className="ghost-button" onClick={() => set("items", doc.items.filter((_, n) => n !== i))}><Trash2 size={14} /></button>
            </div>
          ))}
        </Card>
        <Card title="Transport"><div className="settings-field-grid">
          {field("Transport company", doc.transportCompany, (v) => set("transportCompany", v))}
          {field("Vehicle number", doc.vehicleNumber, (v) => set("vehicleNumber", v))}
          {field("Vehicle type", doc.vehicleType, (v) => set("vehicleType", v))}
          {field("Driver name", doc.driverName, (v) => set("driverName", v))}
          {field("Driver phone", doc.driverPhone, (v) => set("driverPhone", v))}
          {field("Tracking number", doc.trackingNumber, (v) => set("trackingNumber", v))}
        </div></Card>
        <Card title="Proof of delivery"><div className="settings-field-grid">
          {field("Received by", doc.receivedBy, (v) => set("receivedBy", v))}
          <label className="field"><span>Customer signature (image)</span>
            <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onloadend = () => setDoc({ ...doc, customerSignature: r.result, signedAt: new Date().toISOString() }); r.readAsDataURL(f); }} />
          </label>
          <label className="field field-span-2"><span>Notes</span><textarea rows={2} value={doc.notes} onChange={(e) => set("notes", e.target.value)} /></label>
        </div></Card>
      </div>

      <div style={{ position: "fixed", left: -10000, top: 0 }}>
        <div ref={ref} style={{ width: 794, padding: 24, background: "#fff", fontFamily: "Arial", fontSize: 11, color: "#0f172a" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div><div style={{ fontWeight: 800, fontSize: 14 }}>{companyProfile.legalName || companyProfile.name}</div>
              <div>{[companyProfile.building, companyProfile.street, companyProfile.area, companyProfile.emirate].filter(Boolean).join(", ")}</div>
              {companyProfile.trn && <div>TRN: {companyProfile.trn}</div>}</div>
            <div style={{ textAlign: "right" }}><div style={{ fontSize: 18, fontWeight: 800 }}>{meta.label.toUpperCase()}</div>
              <div>No: {doc.number || "—"}</div><div>Dispatch: {fmtDate(doc.dispatchDate)}</div>{doc.invoiceNumber && <div>Invoice: {doc.invoiceNumber}</div>}</div>
          </div>
          <div style={{ marginTop: 12, border: "1px solid #cbd5e1", padding: 8 }}><b>Deliver to:</b> {doc.customer.name} — {doc.deliveryAddress} {doc.customer.phone && `· ${doc.customer.phone}`}</div>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10 }}>
            <thead><tr>{["#", "Description", "Qty", "Unit", "Weight (kg)"].map((h) => <th key={h} style={{ border: "1px solid #cbd5e1", padding: 5, background: "#f1f5f9" }}>{h}</th>)}</tr></thead>
            <tbody>{doc.items.map((it, i) => <tr key={i}>{[i + 1, it.description, it.quantity, it.unit, it.weightKg].map((c, j) => <td key={j} style={{ border: "1px solid #cbd5e1", padding: 5 }}>{c}</td>)}</tr>)}</tbody>
          </table>
          <div style={{ marginTop: 10 }}>Transport: {[doc.transportCompany, doc.vehicleNumber, doc.driverName, doc.driverPhone, doc.trackingNumber && `Tracking ${doc.trackingNumber}`].filter(Boolean).join(" · ") || "—"}</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 30 }}>
            <div>Received by: {doc.receivedBy || "________________"}<br />Date: {fmtDate(doc.deliveryDate)}</div>
            <div style={{ textAlign: "center" }}>{doc.customerSignature ? <img src={doc.customerSignature} alt="" style={{ height: 50 }} /> : <div style={{ height: 50 }} />}<div style={{ borderTop: "1px solid #94a3b8" }}>Customer signature</div></div>
          </div>
          <div style={{ marginTop: 14, fontSize: 9, color: "#64748b" }}>{DOCUMENT_DISCLAIMER}</div>
        </div>
      </div>
    </>
  );
}
