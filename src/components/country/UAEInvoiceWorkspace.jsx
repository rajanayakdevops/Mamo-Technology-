// ─────────────────────────────────────────────
// UAEInvoiceWorkspace — create / edit / issue a UAE invoice.
// Left: editor. Right: live A4 preview (same element is used for the PDF).
// Issued invoices are read-only: corrections go through tax credit notes.
// ─────────────────────────────────────────────
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Download, Plus, Trash2, Send, ReceiptText, Wallet, Lock, FolderUp } from "lucide-react";
import UAEInvoicePreview from "./UAEInvoicePreview";
import { PageTopbar, Card, ErrorList, Notice, Badge, Modal, money } from "./ui";
import {
  availableInvoiceKinds, newUAELine, tryCalcUAEDocument, issueUAEInvoice, validateUAEInvoiceForIssue,
  isEditable, recordPayment, outstandingAmount, UAE_INVOICE_KINDS,
} from "../../country/uae/uaeDocuments";
import { VAT_CATEGORIES } from "../../country/tax/UAEVATProvider";
import { UAE_EMIRATES } from "../../country/countries";
import { buildInvoicePdf } from "../../utils/invoice";
import { UNIT_OPTIONS } from "../../data/defaults";

const CURRENCIES = ["AED", "USD", "EUR", "GBP", "SAR", "INR"];
const PAYMENT_MODES = ["Bank Transfer", "Cheque", "Cash", "Card", "Other"];

export default function UAEInvoiceWorkspace({
  invoice, companyProfile, customers = [], bankAccounts = [], allInvoices = [], creditNotes = [],
  onChange, onSave, onBack, onCreateCreditNote, onMenuToggle, notify, onBackupToDrive, onAutoBackup,
}) {
  const previewRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [issueCheck, setIssueCheck] = useState(null);
  const [payOpen, setPayOpen] = useState(false);
  const editable = isEditable(invoice);
  const kinds = availableInvoiceKinds(companyProfile);
  const { calc, error: calcError } = useMemo(() => tryCalcUAEDocument(invoice), [invoice]);
  const cur = invoice.currency || "AED";

  const set = (field, value) => onChange({ ...invoice, [field]: value });
  const setBuyer = (field, value) => onChange({ ...invoice, buyer: { ...invoice.buyer, [field]: value } });
  const setShip = (field, value) => onChange({ ...invoice, shipTo: { ...invoice.shipTo, [field]: value } });
  const setItem = (id, field, value) => onChange({ ...invoice, items: invoice.items.map((it) => (it.id === id ? { ...it, [field]: value } : it)) });

  function pickCustomer(id) {
    const c = customers.find((x) => String(x.id) === String(id));
    if (!c) return;
    onChange({ ...invoice, buyer: {
      ...invoice.buyer, customerId: c.id, name: c.customer_name || "", companyName: c.company_name || "",
      address: c.address || "", emirate: c.emirate || "", country: c.country || "United Arab Emirates",
      trn: c.trn || "", vatRegistered: Boolean(c.vat_registered), email: c.email || "", phone: c.mobile || c.phone || "",
      contactPerson: c.contact_person || "",
    },
    items: c.tax_treatment ? invoice.items.map((it) => ({ ...it, taxCategory: c.tax_treatment })) : invoice.items });
  }

  async function handleSave() {
    setBusy(true);
    try { await onSave(invoice); notify?.("success", "Draft saved"); }
    catch (e) { notify?.("error", "Save failed", e.message); }
    finally { setBusy(false); }
  }

  function openIssue() {
    setIssueCheck(validateUAEInvoiceForIssue(invoice, companyProfile));
  }

  async function confirmIssue() {
    const res = issueUAEInvoice(invoice, companyProfile, allInvoices);
    if (res.errors.length) { setIssueCheck({ errors: res.errors, warnings: res.warnings }); return; }
    setBusy(true);
    try {
      await onSave(res.doc, { issued: true });
      onChange(res.doc);
      setIssueCheck(null);
      notify?.("success", `Issued ${res.doc.invoiceNumber}`, "The invoice is now locked. Use a tax credit note for corrections.");
      // Backed up after the preview re-renders as the issued document (no DRAFT watermark)
      onAutoBackup?.(() => previewRef.current, res.doc);
    } catch (e) { notify?.("error", "Could not issue", e.message); }
    finally { setBusy(false); }
  }

  async function handlePdf() {
    if (!previewRef.current) return;
    const name = `${invoice.invoiceNumber || "DRAFT"}_${(companyProfile.name || "").replace(/[^a-zA-Z0-9]+/g, "_")}.pdf`;
    await buildInvoicePdf(previewRef.current, name);
  }

  const outstanding = invoice.status === "issued" ? outstandingAmount(invoice, creditNotes) : null;

  return (
    <>
      <PageTopbar
        title={invoice.invoiceNumber || `New ${UAE_INVOICE_KINDS[invoice.invoiceKind]?.title.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) || "Invoice"}`}
        subtitle={editable ? "Draft — not yet issued" : `Issued ${new Date(invoice.issuedAt).toLocaleString("en-GB")} · locked`}
        onMenuToggle={onMenuToggle}
        actions={<>
          <button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={15} /> Back</button>
          <button type="button" className="secondary-button" onClick={handlePdf}><Download size={15} /> PDF</button>
          {!editable && onBackupToDrive && (
            <button type="button" className="secondary-button" title="Upload this invoice PDF to Google Drive"
              onClick={() => onBackupToDrive(previewRef.current, invoice)}><FolderUp size={15} /> Drive</button>
          )}
          {editable && <button type="button" className="secondary-button" disabled={busy} onClick={handleSave}>Save draft</button>}
          {editable && <button type="button" className="primary-button" disabled={busy} onClick={openIssue}><Send size={15} /> Issue</button>}
          {!editable && UAE_INVOICE_KINDS[invoice.invoiceKind]?.isTaxDocument && (
            <button type="button" className="secondary-button" style={{ color: "#dc2626", borderColor: "#dc2626" }} onClick={() => onCreateCreditNote(invoice)}>
              <ReceiptText size={15} /> Credit note
            </button>
          )}
          {!editable && outstanding > 0 && (
            <button type="button" className="primary-button" onClick={() => setPayOpen(true)}><Wallet size={15} /> Record payment</button>
          )}
        </>}
      />
      <div className="page-body" style={{ display: "grid", gridTemplateColumns: "minmax(380px, 1fr) minmax(420px, 1fr)", gap: 16, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          {!editable && (
            <Notice tone="info">
              <Lock size={13} style={{ verticalAlign: -2 }} /> This invoice has been issued and cannot be edited or deleted.
              {" "}Status: <Badge>{invoice.paymentStatus || "Unpaid"}</Badge> · Outstanding {money(outstanding, cur)}
            </Notice>
          )}
          {!companyProfile.vatRegistered && (
            <Notice tone="warn">This company is not VAT registered, so it cannot issue tax invoices or charge VAT. Change this in Settings → Tax &amp; Compliance.</Notice>
          )}

          <fieldset disabled={!editable} style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
            <Card title="Document">
              <div className="settings-field-grid">
                <label className="field">
                  <span>Invoice type</span>
                  <select value={invoice.invoiceKind} onChange={(e) => set("invoiceKind", e.target.value)}>
                    {kinds.map((k) => <option key={k.value} value={k.value}>{k.title.charAt(0) + k.title.slice(1).toLowerCase()}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>Currency</span>
                  <select value={cur} onChange={(e) => set("currency", e.target.value)}>
                    {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                {cur !== "AED" && (
                  <label className="field">
                    <span>Exchange rate (1 {cur} = ? AED)</span>
                    <input type="number" step="0.000001" value={invoice.exchangeRateToAED ?? ""} onChange={(e) => set("exchangeRateToAED", e.target.value)} />
                  </label>
                )}
                <label className="field"><span>Invoice date</span><input type="date" value={invoice.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} /></label>
                <label className="field"><span>Date of supply</span><input type="date" value={invoice.supplyDate || ""} onChange={(e) => set("supplyDate", e.target.value)} /></label>
                <label className="field"><span>Due date</span><input type="date" value={invoice.dueDate || ""} onChange={(e) => set("dueDate", e.target.value)} /></label>
                <label className="field"><span>PO number</span><input value={invoice.poNumber || ""} onChange={(e) => set("poNumber", e.target.value)} /></label>
                <label className="field"><span>Reference</span><input value={invoice.reference || ""} onChange={(e) => set("reference", e.target.value)} /></label>
                <label className="field">
                  <span>Pricing</span>
                  <select value={invoice.pricesIncludeVat ? "inc" : "exc"} onChange={(e) => set("pricesIncludeVat", e.target.value === "inc")}>
                    <option value="exc">Prices exclude VAT</option>
                    <option value="inc">Prices include VAT</option>
                  </select>
                </label>
              </div>
            </Card>

            <Card title="Customer">
              <div className="settings-field-grid">
                <label className="field field-span-2">
                  <span>Select saved customer</span>
                  <select value={invoice.buyer?.customerId || ""} onChange={(e) => pickCustomer(e.target.value)}>
                    <option value="">— Enter manually —</option>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.company_name || c.customer_name}{c.trn ? ` · TRN ${c.trn}` : ""}</option>)}
                  </select>
                </label>
                <label className="field"><span>Company name</span><input value={invoice.buyer.companyName} onChange={(e) => setBuyer("companyName", e.target.value)} /></label>
                <label className="field"><span>Contact name</span><input value={invoice.buyer.name} onChange={(e) => setBuyer("name", e.target.value)} /></label>
                <label className="field field-span-2"><span>Address</span><input value={invoice.buyer.address} onChange={(e) => setBuyer("address", e.target.value)} /></label>
                <label className="field">
                  <span>Emirate</span>
                  <select value={invoice.buyer.emirate || ""} onChange={(e) => setBuyer("emirate", e.target.value)}>
                    <option value="">—</option>
                    {UAE_EMIRATES.map((em) => <option key={em.code}>{em.name}</option>)}
                  </select>
                </label>
                <label className="field"><span>Country</span><input value={invoice.buyer.country} onChange={(e) => setBuyer("country", e.target.value)} /></label>
                <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <input type="checkbox" style={{ width: "auto" }} checked={Boolean(invoice.buyer.vatRegistered)} onChange={(e) => setBuyer("vatRegistered", e.target.checked)} />
                  <span style={{ margin: 0 }}>Customer is VAT registered</span>
                </label>
                <label className="field">
                  <span>Customer TRN</span>
                  <input value={invoice.buyer.trn} maxLength={15} inputMode="numeric" onChange={(e) => setBuyer("trn", e.target.value.replace(/\D/g, ""))} />
                </label>
                <label className="field"><span>Email</span><input value={invoice.buyer.email} onChange={(e) => setBuyer("email", e.target.value)} /></label>
                <label className="field"><span>Phone</span><input value={invoice.buyer.phone} onChange={(e) => setBuyer("phone", e.target.value)} /></label>
                <label className="field">
                  <span>Place of supply</span>
                  <select value={invoice.placeOfSupply || ""} onChange={(e) => set("placeOfSupply", e.target.value)}>
                    <option value="">—</option>
                    {UAE_EMIRATES.map((em) => <option key={em.code}>{em.name}</option>)}
                    <option>Outside UAE</option>
                  </select>
                </label>
                <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <input type="checkbox" style={{ width: "auto" }} checked={invoice.shipTo?.sameAsBuyer !== false} onChange={(e) => setShip("sameAsBuyer", e.target.checked)} />
                  <span style={{ margin: 0 }}>Ship to billing address</span>
                </label>
                {invoice.shipTo?.sameAsBuyer === false && (
                  <>
                    <label className="field"><span>Ship-to name</span><input value={invoice.shipTo.name} onChange={(e) => setShip("name", e.target.value)} /></label>
                    <label className="field"><span>Ship-to address</span><input value={invoice.shipTo.address} onChange={(e) => setShip("address", e.target.value)} /></label>
                  </>
                )}
              </div>
            </Card>

            <Card title="Items" actions={editable && (
              <button type="button" className="secondary-button" onClick={() => set("items", [...invoice.items, newUAELine(companyProfile.vatRegistered ? "S" : "O")])}>
                <Plus size={14} /> Add line
              </button>
            )}>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {invoice.items.map((it, idx) => {
                  const lc = calc?.items?.find((l) => l.id === it.id);
                  return (
                    <div key={it.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 10, background: "var(--surface2)" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                        <b style={{ fontSize: "0.78rem", color: "var(--muted)" }}>#{idx + 1}</b>
                        <input style={{ flex: 1 }} placeholder="Description" value={it.description} onChange={(e) => setItem(it.id, "description", e.target.value)} />
                        {editable && invoice.items.length > 1 && (
                          <button type="button" className="ghost-button" onClick={() => set("items", invoice.items.filter((x) => x.id !== it.id))}><Trash2 size={14} /></button>
                        )}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(92px, 1fr))", gap: 6 }}>
                        <label className="field"><span>Qty</span><input type="number" step="any" value={it.quantity} onChange={(e) => setItem(it.id, "quantity", e.target.value)} /></label>
                        <label className="field"><span>Unit</span>
                          <select value={it.unit} onChange={(e) => setItem(it.id, "unit", e.target.value)}>{[...new Set(["Nos", ...UNIT_OPTIONS])].map((u) => <option key={u}>{u}</option>)}</select>
                        </label>
                        <label className="field"><span>Unit price</span><input type="number" step="0.01" value={it.unitPrice} onChange={(e) => setItem(it.id, "unitPrice", e.target.value)} /></label>
                        <label className="field"><span>Disc %</span><input type="number" step="0.01" value={it.discountPct} onChange={(e) => setItem(it.id, "discountPct", e.target.value)} /></label>
                        <label className="field"><span>VAT</span>
                          <select value={it.taxCategory} onChange={(e) => setItem(it.id, "taxCategory", e.target.value)}>
                            {Object.values(VAT_CATEGORIES).filter((c) => companyProfile.vatRegistered || c.code !== "S").map((c) => (
                              <option key={c.code} value={c.code}>{c.code === "S" ? "Standard 5%" : c.label}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      {lc && (
                        <div style={{ fontSize: "0.74rem", color: "var(--muted)", marginTop: 6 }}>
                          Taxable {money(lc.taxable, cur)} · VAT {money(lc.vat, cur)} · Total <b>{money(lc.total, cur)}</b>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="settings-field-grid" style={{ marginTop: 10 }}>
                <label className="field">
                  <span>Invoice discount</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <select style={{ width: 90 }} value={invoice.invoiceDiscount?.type || "amount"} onChange={(e) => set("invoiceDiscount", { ...invoice.invoiceDiscount, type: e.target.value })}>
                      <option value="amount">{cur}</option><option value="percent">%</option>
                    </select>
                    <input type="number" step="0.01" value={invoice.invoiceDiscount?.value ?? 0} onChange={(e) => set("invoiceDiscount", { ...invoice.invoiceDiscount, value: e.target.value })} />
                  </div>
                </label>
              </div>
              {calcError && <ErrorList errors={calcError.errors || [{ message: calcError.message }]} />}
            </Card>

            <Card title="Payment & notes">
              <div className="settings-field-grid">
                <label className="field"><span>Payment terms</span><input value={invoice.paymentTerms || ""} onChange={(e) => set("paymentTerms", e.target.value)} /></label>
                <label className="field">
                  <span>Bank account</span>
                  <select value={invoice.selectedBankAccountId || ""} onChange={(e) => set("selectedBankAccountId", e.target.value)}>
                    <option value="">Company default</option>
                    {bankAccounts.map((b) => <option key={b.id} value={b.id}>{b.label || b.bankName}</option>)}
                  </select>
                </label>
                <label className="field field-span-2"><span>Notes</span><textarea rows={2} value={invoice.notes || ""} onChange={(e) => set("notes", e.target.value)} /></label>
                <label className="field field-span-2"><span>Terms &amp; conditions</span><textarea rows={2} value={invoice.terms || ""} onChange={(e) => set("terms", e.target.value)} /></label>
              </div>
            </Card>
          </fieldset>

          {calc && (
            <Card title="Totals">
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto", rowGap: 4, fontSize: "0.85rem" }}>
                <span>Total excluding VAT</span><b style={{ textAlign: "right" }}>{money(calc.totalExclVat, cur)}</b>
                <span>Total VAT</span><b style={{ textAlign: "right" }}>{money(calc.totalVat, cur)}</b>
                {calc.roundingAdjustment !== 0 && <><span>Rounding</span><b style={{ textAlign: "right" }}>{money(calc.roundingAdjustment, cur)}</b></>}
                <span style={{ fontWeight: 800 }}>Total due</span><b style={{ textAlign: "right", fontSize: "1rem" }}>{money(calc.amountDue, cur)}</b>
              </div>
              {(invoice.payments || []).length > 0 && (
                <div style={{ marginTop: 10, fontSize: "0.8rem" }}>
                  <b>Payments</b>
                  {invoice.payments.map((p) => <div key={p.id}>{p.date} · {p.mode} · {money(p.amount, cur)} {p.reference && `· ${p.reference}`}</div>)}
                </div>
              )}
            </Card>
          )}
        </div>

        <div style={{ position: "sticky", top: 12, overflow: "auto", maxHeight: "calc(100vh - 100px)", border: "1px solid var(--border)", borderRadius: 12, background: "#e2e8f0", padding: 10 }}>
          <div style={{ zoom: 0.62 }}>
            <UAEInvoicePreview doc={invoice} companyProfile={companyProfile} bankAccounts={bankAccounts} previewRef={previewRef} />
          </div>
        </div>
      </div>

      {issueCheck && (
        <Modal title="Issue invoice" onClose={() => setIssueCheck(null)} width={560}
          footer={<>
            <button type="button" className="secondary-button" onClick={() => setIssueCheck(null)}>Cancel</button>
            <button type="button" className="primary-button" disabled={busy || issueCheck.errors.length > 0} onClick={confirmIssue}>Issue &amp; lock</button>
          </>}>
          <ErrorList errors={issueCheck.errors} warnings={issueCheck.warnings} />
          {issueCheck.errors.length === 0 && (
            <p style={{ fontSize: "0.86rem", lineHeight: 1.6 }}>
              Issuing assigns the next number, freezes the VAT calculation and seller details, and locks the invoice.
              It cannot be edited or deleted afterwards. Corrections must be made with a tax credit note.
            </p>
          )}
        </Modal>
      )}
      {payOpen && (
        <PaymentModal invoice={invoice} outstanding={outstanding} onClose={() => setPayOpen(false)}
          onSubmit={async (p) => {
            const updated = recordPayment(invoice, p);
            await onSave(updated);
            onChange(updated);
            setPayOpen(false);
            notify?.("success", "Payment recorded");
          }} />
      )}
    </>
  );
}

export function PaymentModal({ invoice, outstanding, onClose, onSubmit }) {
  const [form, setForm] = useState({ amount: outstanding, date: new Date().toISOString().slice(0, 10), mode: "Bank Transfer", reference: "" });
  const [error, setError] = useState("");
  return (
    <Modal title={`Record payment — ${invoice.invoiceNumber}`} onClose={onClose} width={480}
      footer={<>
        <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
        <button type="button" className="primary-button" onClick={async () => {
          try { setError(""); await onSubmit(form); } catch (e) { setError(e.message); }
        }}>Save payment</button>
      </>}>
      <div className="settings-field-grid">
        <label className="field"><span>Amount ({invoice.currency})</span><input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
        <label className="field"><span>Date</span><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        <label className="field"><span>Mode</span><select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>{PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="field"><span>Reference</span><input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></label>
      </div>
      {error && <ErrorList errors={[{ message: error }]} />}
    </Modal>
  );
}
