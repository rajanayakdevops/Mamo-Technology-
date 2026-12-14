// ─────────────────────────────────────────────
// UAECreditNotesPage — UAE tax credit notes (VAT reversal against an issued invoice).
// Issued credit notes are locked; drafts can be deleted.
// ─────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Download, ArrowLeft, Send, Trash2 } from "lucide-react";
import { PageTopbar, Card, Table, Badge, Modal, ErrorList, Notice, Kpi, KpiGrid, money, fmtDate } from "./ui";
import UAEInvoicePreview from "./UAEInvoicePreview";
import {
  createUAECreditNote, issueUAECreditNote, tryCalcUAEDocument, CREDIT_NOTE_REASONS, UAE_INVOICE_KINDS, docTotals, isEditable,
} from "../../country/uae/uaeDocuments";
import { buildInvoicePdf } from "../../utils/invoice";

export default function UAECreditNotesPage({
  creditNotes, invoices, companyProfile, bankAccounts, pendingInvoice, onPendingConsumed, onSave, onDelete, onMenuToggle, notify,
  onBackupToDrive, onAutoBackup,
}) {
  const [current, setCurrent] = useState(null);
  const [picker, setPicker] = useState(false);

  useEffect(() => {
    if (pendingInvoice) { setCurrent(createUAECreditNote(pendingInvoice)); onPendingConsumed?.(); }
  }, [pendingInvoice]); // eslint-disable-line react-hooks/exhaustive-deps

  const aeNotes = creditNotes.filter((c) => c.countryCode === "AE");
  const issuedTaxInvoices = invoices.filter((i) => i.countryCode === "AE" && i.status === "issued" && UAE_INVOICE_KINDS[i.invoiceKind]?.isTaxDocument);

  if (current) {
    return <CreditNoteEditor note={current} setNote={setCurrent} invoice={invoices.find((i) => i.id === current.originalInvoiceId)}
      allNotes={aeNotes} companyProfile={companyProfile} bankAccounts={bankAccounts} onSave={onSave}
      onBackupToDrive={onBackupToDrive} onAutoBackup={onAutoBackup}
      onBack={() => setCurrent(null)} onMenuToggle={onMenuToggle} notify={notify} />;
  }

  const issued = aeNotes.filter((n) => n.status === "issued");
  return (
    <>
      <PageTopbar title="Credit Notes" subtitle="UAE tax credit notes" onMenuToggle={onMenuToggle}
        actions={<button type="button" className="primary-button" onClick={() => setPicker(true)}><Plus size={15} /> New Credit Note</button>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <KpiGrid>
          <Kpi label="Issued credit notes" value={issued.length} />
          <Kpi label="VAT reversed (AED)" value={money(issued.filter((n) => n.currency === "AED").reduce((s, n) => s + (n.taxSnapshot?.totalVat || 0), 0))} tone="accent" />
          <Kpi label="Total credited (AED)" value={money(issued.filter((n) => n.currency === "AED").reduce((s, n) => s + (n.taxSnapshot?.totalInclVat || 0), 0))} />
        </KpiGrid>
        <Card>
          <Table rows={aeNotes} onRowClick={setCurrent} empty="No credit notes yet."
            columns={[
              { key: "creditNoteNumber", label: "Number", render: (n) => n.creditNoteNumber || <i style={{ color: "var(--muted)" }}>Draft</i> },
              { key: "issueDate", label: "Date", render: (n) => fmtDate(n.issueDate) },
              { key: "orig", label: "Original invoice", render: (n) => n.originalInvoiceNumber },
              { key: "cust", label: "Customer", render: (n) => n.buyer?.companyName || n.buyer?.name },
              { key: "reason", label: "Reason", wrap: true },
              { key: "vat", label: "VAT adj.", align: "right", render: (n) => money(-(docTotals(n)?.totalVat || 0), n.currency) },
              { key: "total", label: "Credited", align: "right", render: (n) => <b>{money(docTotals(n)?.totalInclVat, n.currency)}</b> },
              { key: "status", label: "Status", render: (n) => <Badge tone={n.status === "issued" ? "issued" : "draft"}>{n.status === "issued" ? "Issued" : "Draft"}</Badge> },
              { key: "x", label: "", render: (n) => isEditable(n) ? (
                <button type="button" className="ghost-button" onClick={(e) => { e.stopPropagation(); if (window.confirm("Delete this draft credit note?")) onDelete(n.id); }}><Trash2 size={14} /></button>
              ) : null },
            ]} />
        </Card>
      </div>
      {picker && (
        <Modal title="Credit note for which invoice?" onClose={() => setPicker(false)} width={640}>
          {issuedTaxInvoices.length === 0 ? <Notice tone="warn">Issue a tax invoice first — credit notes must reference an issued tax invoice.</Notice> : (
            <Table rows={issuedTaxInvoices} onRowClick={(inv) => { setPicker(false); setCurrent(createUAECreditNote(inv)); }}
              columns={[
                { key: "invoiceNumber", label: "Invoice" },
                { key: "d", label: "Date", render: (i) => fmtDate(i.invoiceDate) },
                { key: "c", label: "Customer", render: (i) => i.buyer?.companyName || i.buyer?.name },
                { key: "t", label: "Total", align: "right", render: (i) => money(docTotals(i)?.amountDue, i.currency) },
              ]} />
          )}
        </Modal>
      )}
    </>
  );
}

function CreditNoteEditor({ note, setNote, invoice, allNotes, companyProfile, bankAccounts, onSave, onBack, onMenuToggle, notify, onBackupToDrive, onAutoBackup }) {
  const ref = useRef(null);
  const [check, setCheck] = useState(null);
  const editable = isEditable(note);
  const { calc, error } = useMemo(() => tryCalcUAEDocument(note), [note]);
  const set = (f, v) => setNote({ ...note, [f]: v });
  const setItem = (id, f, v) => setNote({ ...note, items: note.items.map((it) => (it.id === id ? { ...it, [f]: v } : it)) });

  async function issue() {
    const res = issueUAECreditNote(note, invoice, companyProfile, allNotes);
    if (res.errors.length) { setCheck(res.errors); return; }
    await onSave(res.doc, { issued: true });
    setNote(res.doc);
    setCheck(null);
    notify?.("success", `Issued ${res.doc.creditNoteNumber}`);
    onAutoBackup?.(() => ref.current, res.doc);
  }

  return (
    <>
      <PageTopbar title={note.creditNoteNumber || "New Tax Credit Note"} subtitle={`Against ${note.originalInvoiceNumber}`} onMenuToggle={onMenuToggle}
        actions={<>
          <button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={15} /> Back</button>
          <button type="button" className="secondary-button" onClick={() => buildInvoicePdf(ref.current, `${note.creditNoteNumber || "CREDIT-NOTE-DRAFT"}.pdf`)}><Download size={15} /> PDF</button>
          {!editable && onBackupToDrive && <button type="button" className="secondary-button" onClick={() => onBackupToDrive(ref.current, note)}>Save to Drive</button>}
          {editable && <button type="button" className="secondary-button" onClick={async () => { await onSave(note); notify?.("success", "Draft saved"); }}>Save draft</button>}
          {editable && <button type="button" className="primary-button" onClick={issue}><Send size={15} /> Issue</button>}
        </>} />
      <div className="page-body" style={{ display: "grid", gridTemplateColumns: "minmax(360px,1fr) minmax(420px,1fr)", gap: 16, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {check && <ErrorList errors={check} />}
          {!editable && <Notice>Issued credit notes are locked. VAT adjustment: <b>{money(note.vatAdjustment, note.currency)}</b></Notice>}
          <fieldset disabled={!editable} style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
            <Card title="Credit note">
              <div className="settings-field-grid">
                <label className="field"><span>Date</span><input type="date" value={note.issueDate} onChange={(e) => set("issueDate", e.target.value)} /></label>
                <label className="field"><span>Reason</span>
                  <select value={note.reason} onChange={(e) => set("reason", e.target.value)}>{CREDIT_NOTE_REASONS.map((r) => <option key={r}>{r}</option>)}</select>
                </label>
                <label className="field field-span-2"><span>Details</span><input value={note.reasonDetail || ""} onChange={(e) => set("reasonDetail", e.target.value)} /></label>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: 8 }}>
                Original invoice total: <b>{money(note.originalInvoiceTotal, note.currency)}</b>. Reduce quantities/prices to the amount being credited; remove lines that are not credited.
              </div>
            </Card>
            <Card title="Credited lines">
              {note.items.map((it) => (
                <div key={it.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 6, alignItems: "end", marginBottom: 8 }}>
                  <label className="field"><span>Description</span><input value={it.description} onChange={(e) => setItem(it.id, "description", e.target.value)} /></label>
                  <label className="field"><span>Qty</span><input type="number" step="any" value={it.quantity} onChange={(e) => setItem(it.id, "quantity", e.target.value)} /></label>
                  <label className="field"><span>Unit price</span><input type="number" step="0.01" value={it.unitPrice} onChange={(e) => setItem(it.id, "unitPrice", e.target.value)} /></label>
                  {editable && note.items.length > 1 && <button type="button" className="ghost-button" onClick={() => set("items", note.items.filter((x) => x.id !== it.id))}><Trash2 size={14} /></button>}
                </div>
              ))}
              {error && <ErrorList errors={error.errors || [{ message: error.message }]} />}
              {calc && <div style={{ fontSize: "0.85rem", marginTop: 6 }}>Credit: {money(calc.totalExclVat, note.currency)} + VAT {money(calc.totalVat, note.currency)} = <b>{money(calc.totalInclVat, note.currency)}</b></div>}
            </Card>
          </fieldset>
        </div>
        <div style={{ position: "sticky", top: 12, overflow: "auto", maxHeight: "calc(100vh - 100px)", border: "1px solid var(--border)", borderRadius: 12, background: "#e2e8f0", padding: 10 }}>
          <div style={{ zoom: 0.62 }}><UAEInvoicePreview doc={note} companyProfile={companyProfile} bankAccounts={bankAccounts} previewRef={ref} /></div>
        </div>
      </div>
    </>
  );
}
