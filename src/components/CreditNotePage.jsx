import { useState, useRef, useEffect } from "react";
import { Plus, Trash2, X, FileText, ChevronLeft, Download, CheckCircle, Clock, Ban } from "lucide-react";
import { buildDefaultCreditNote, calcCreditNoteTotals } from "../utils/creditNotes";
import { buildInvoicePdf } from "../utils/invoice";

const REASONS = ["Return", "Pricing Error", "Discount Adjustment", "Damaged Goods", "Duplicate Invoice", "Other"];
const STATUS_META = {
  Draft:     { color: "#6366f1", bg: "#ede9fe", icon: <Clock size={12} /> },
  Issued:    { color: "#0ea5e9", bg: "#e0f2fe", icon: <FileText size={12} /> },
  Applied:   { color: "#16a34a", bg: "#dcfce7", icon: <CheckCircle size={12} /> },
  Cancelled: { color: "#dc2626", bg: "#fee2e2", icon: <Ban size={12} /> },
};

function fmt(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtAmt(n, cur = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(n);
}

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.Draft;
  return (
    <span className="cn-badge" style={{ background: m.bg, color: m.color }}>
      {m.icon}{status}
    </span>
  );
}

// ── Apply Credit Modal ────────────────────────────────────────────────────────
function ApplyCreditModal({ cn, invoices, onApply, onClose }) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(cn.linkedInvoiceId || "");
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState("");
  const totals = calcCreditNoteTotals(cn);

  function handleApply() {
    const amt = Number(amount);
    if (!selectedInvoiceId) { setErr("Select an invoice."); return; }
    if (!amt || amt <= 0) { setErr("Enter a valid amount."); return; }
    if (amt > totals.remainingAmount) { setErr(`Cannot exceed remaining balance ${fmtAmt(totals.remainingAmount, cn.currency)}.`); return; }
    onApply(selectedInvoiceId, amt);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <span style={{ fontWeight: 700, fontSize: "1.05rem" }}>Apply Credit Note</span>
          <button onClick={onClose} className="icon-button" style={{ border: "none" }}><X size={18} /></button>
        </div>
        <div style={{ background: "var(--surface2)", borderRadius: 8, padding: "10px 14px", marginBottom: 18, fontSize: "0.83rem" }}>
          Remaining balance: <strong style={{ color: "#dc2626" }}>{fmtAmt(totals.remainingAmount, cn.currency)}</strong>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Apply to Invoice</label>
            <select className="field-input" value={selectedInvoiceId} onChange={e => setSelectedInvoiceId(e.target.value)}>
              <option value="">Select invoice…</option>
              {invoices.map(inv => (
                <option key={inv.id} value={inv.id}>{inv.invoiceNumber || inv.id} — {inv.buyer?.customerName || inv.buyer?.companyName || "Unknown"}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Amount to Apply</label>
            <input className="field-input" type="number" min="0.01" step="0.01" value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder={`Max ${fmtAmt(totals.remainingAmount, cn.currency)}`} />
          </div>
          {err && <div style={{ color: "var(--danger)", fontSize: "0.8rem", fontWeight: 500 }}>{err}</div>}
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 4 }}>
            <button className="secondary-button" onClick={onClose}>Cancel</button>
            <button className="primary-button" onClick={handleApply}><CheckCircle size={14} /> Apply Credit</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Credit Note Editor ────────────────────────────────────────────────────────
function CreditNoteEditor({ cn, invoices, onChange, onItemChange, onAddItem, onRemoveItem }) {
  const totals = calcCreditNoteTotals(cn);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* ── Meta fields ── */}
      <div className="cn-section">
        <div className="cn-section-title">Credit Note Details</div>
        <div className="field-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Credit Note #</label>
            <input className="field-input" value={cn.creditNoteNumber} onChange={e => onChange("creditNoteNumber", e.target.value)} />
          </div>
          <div className="field-group">
            <label className="field-label">Issue Date</label>
            <input className="field-input" type="date" value={cn.issueDate} onChange={e => onChange("issueDate", e.target.value)} />
          </div>
          <div className="field-group">
            <label className="field-label">Linked Invoice</label>
            <select className="field-input" value={cn.linkedInvoiceId} onChange={e => {
              const inv = invoices.find(i => i.id === e.target.value);
              onChange("linkedInvoiceId", e.target.value);
              onChange("linkedInvoiceNumber", inv?.invoiceNumber || "");
            }}>
              <option value="">None (standalone)</option>
              {invoices.map(inv => (
                <option key={inv.id} value={inv.id}>{inv.invoiceNumber || inv.id}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Reason</label>
            <input
              className="field-input"
              list="cn-reasons"
              value={cn.reason}
              onChange={e => onChange("reason", e.target.value)}
              placeholder="Select or type a reason…"
            />
            <datalist id="cn-reasons">
              {REASONS.map(r => <option key={r} value={r} />)}
            </datalist>
          </div>
          <div className="field-group">
            <label className="field-label">Status</label>
            <select className="field-input" value={cn.status} onChange={e => onChange("status", e.target.value)}>
              {Object.keys(STATUS_META).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Currency</label>
            <select className="field-input" value={cn.currency} onChange={e => onChange("currency", e.target.value)}>
              {["INR", "USD", "EUR"].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Tax Type</label>
            <select className="field-input" value={cn.taxType || "INTER_STATE"} onChange={e => onChange("taxType", e.target.value)}>
              <option value="INTER_STATE">IGST (Inter-State)</option>
              <option value="INTRA_STATE">CGST+SGST (Intra-State)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Customer ── */}
      <div className="cn-section">
        <div className="cn-section-title">Customer Details</div>
        <div className="field-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Customer Name</label>
            <input className="field-input" value={cn.customerName} onChange={e => onChange("customerName", e.target.value)} placeholder="Customer / Company" />
          </div>
          <div className="field-group">
            <label className="field-label">Address</label>
            <input className="field-input" value={cn.customerAddress} onChange={e => onChange("customerAddress", e.target.value)} placeholder="Address" />
          </div>
          <div className="field-group">
            <label className="field-label">GST / Tax ID</label>
            <input className="field-input" value={cn.customerGST} onChange={e => onChange("customerGST", e.target.value)} placeholder="GSTIN" />
          </div>
        </div>
      </div>

      {/* ── Line Items ── */}
      <div className="cn-section">
        <div className="cn-section-title">Line Items</div>
        <div style={{ overflowX: "auto" }}>
          <table className="cn-items-table">
            <thead>
              <tr>
                <th style={{ minWidth: 200 }}>Description</th>
                <th style={{ width: 80 }}>Qty</th>
                <th style={{ width: 120 }}>Rate</th>
                <th style={{ width: 90 }}>Tax %</th>
                <th style={{ width: 130 }}>Amount</th>
                <th style={{ width: 44 }}></th>
              </tr>
            </thead>
            <tbody>
              {cn.items.map((it) => {
                const lineAmt = Number(it.quantity || 0) * Number(it.rate || 0);
                const taxAmt = lineAmt * (Number(it.taxPct || 0) / 100);
                return (
                  <tr key={it.id}>
                    <td>
                      <input className="field-input" value={it.description}
                        onChange={e => onItemChange(it.id, "description", e.target.value)}
                        placeholder="Item description" style={{ minWidth: 180 }} />
                    </td>
                    <td>
                      <input className="field-input" type="number" min="0" value={it.quantity}
                        onChange={e => onItemChange(it.id, "quantity", e.target.value)} />
                    </td>
                    <td>
                      <input className="field-input" type="number" min="0" value={it.rate}
                        onChange={e => onItemChange(it.id, "rate", e.target.value)} />
                    </td>
                    <td>
                      <input className="field-input" type="number" min="0" max="100" value={it.taxPct}
                        onChange={e => onItemChange(it.id, "taxPct", e.target.value)} />
                    </td>
                    <td style={{ fontWeight: 700, color: "var(--text)" }}>
                      {fmtAmt(lineAmt + taxAmt, cn.currency)}
                    </td>
                    <td>
                      <button type="button" className="icon-button" style={{ color: "var(--danger)", border: "none", padding: 6 }}
                        onClick={() => onRemoveItem(it.id)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <button type="button" className="secondary-button" style={{ marginTop: 12, fontSize: "0.82rem" }} onClick={onAddItem}>
          <Plus size={13} /> Add Item
        </button>

        {/* Totals */}
        <div className="cn-totals">
          <div className="cn-totals-inner">
            <div className="cn-totals-row">
              <span>Subtotal</span>
              <span>{fmtAmt(totals.subtotal, cn.currency)}</span>
            </div>
            {cn.taxType === "INTRA_STATE" ? (
              <>
                <div className="cn-totals-row">
                  <span>CGST ({totals.subtotal > 0 ? (totals.taxAmount / totals.subtotal * 50).toFixed(2) : '0.00'}%)</span>
                  <span>{fmtAmt(totals.taxAmount / 2, cn.currency)}</span>
                </div>
                <div className="cn-totals-row">
                  <span>SGST ({totals.subtotal > 0 ? (totals.taxAmount / totals.subtotal * 50).toFixed(2) : '0.00'}%)</span>
                  <span>{fmtAmt(totals.taxAmount / 2, cn.currency)}</span>
                </div>
              </>
            ) : (
              <div className="cn-totals-row">
                <span>IGST ({totals.subtotal > 0 ? (totals.taxAmount / totals.subtotal * 100).toFixed(2) : '0.00'}%)</span>
                <span>{fmtAmt(totals.taxAmount, cn.currency)}</span>
              </div>
            )}
            <div className="cn-totals-total">
              <span>Credit Total</span>
              <span className="cn-credit-amount">{fmtAmt(totals.totalAmount, cn.currency)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Notes ── */}
      <div className="cn-section">
        <div className="cn-section-title">Notes / Remarks</div>
        <textarea className="field-input" rows={3} value={cn.notes}
          onChange={e => onChange("notes", e.target.value)}
          placeholder="Internal notes or remarks…" />
      </div>
    </div>
  );
}

// ── Credit Note PDF Print View ────────────────────────────────────────────────
function CreditNotePrintView({ cn, companyProfile, printRef }) {
  const cp = companyProfile || {};
  const totals = calcCreditNoteTotals(cn);

  const S = {
    page:   { fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: 11, color: "#1e293b", background: "#fff", padding: "28px 32px" },
    border: "1px solid #bbb",
    tbl:    { width: "100%", borderCollapse: "collapse", border: "1px solid #bbb", marginBottom: 0 },
    td:     { border: "1px solid #bbb", verticalAlign: "top", fontSize: 10 },
    coName: { fontWeight: 800, fontSize: 14, color: "#111827", marginBottom: 2 },
    coTag:  { fontSize: 10, color: "#6b7280", marginBottom: 4 },
    coAddr: { fontSize: 10, color: "#374151", lineHeight: 1.5 },
    idLbl:  { fontWeight: 700, fontSize: 10 },
    metaHd: { padding: "5px 8px", fontWeight: 700, fontSize: 10, background: "#f5f5f5", border: "1px solid #bbb" },
    metaVl: { padding: "5px 8px", fontSize: 10, border: "1px solid #bbb" },
    th:     { padding: "8px 10px", background: "#1e293b", color: "#fff", fontWeight: 600, fontSize: 10, textAlign: "left", border: "1px solid #1e293b" },
    td2:    { padding: "7px 10px", borderBottom: "1px solid #e2e8f0", fontSize: 10.5 },
    lbl:    { fontSize: 9, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em" },
    val:    { fontSize: 11, fontWeight: 600, color: "#1e293b", marginTop: 2 },
  };

  function IdRow({ label, value }) {
    if (!value) return null;
    return (
      <div style={{ marginBottom: 3 }}>
        <span style={S.idLbl}>{label}: </span>
        <span style={{ fontSize: 10 }}>{value}</span>
      </div>
    );
  }

  return (
    <div ref={printRef} style={S.page}>

      {/* ── Title bar ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#dc2626", letterSpacing: "-0.5px" }}>CREDIT NOTE</div>
        <div style={{ textAlign: "right" }}>
          <div><span style={S.idLbl}>Credit Note #: </span><span style={{ fontWeight: 700 }}>{cn.creditNoteNumber}</span></div>
          <div style={{ marginTop: 3 }}><span style={S.idLbl}>Date: </span><span>{fmt(cn.issueDate)}</span></div>
          {cn.linkedInvoiceNumber && <div style={{ marginTop: 3 }}><span style={S.idLbl}>Against Invoice: </span><span style={{ fontWeight: 700 }}>{cn.linkedInvoiceNumber}</span></div>}
          <div style={{ marginTop: 3 }}><span style={S.idLbl}>Reason: </span><span>{cn.reason}</span></div>
        </div>
      </div>

      {/* ── Company block (matches InvoicePreview layout) ── */}
      <table style={S.tbl}><tbody><tr>
        {/* Left: logo + address */}
        <td style={{ ...S.td, width: "58%", padding: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", padding: "10px 12px", gap: 12 }}>
            {cp.logo && <img src={cp.logo} alt="logo" style={{ height: 52, objectFit: "contain", flexShrink: 0 }} />}
            <div style={{ flex: 1 }}>
              <div style={S.coName}>{cp.name}</div>
              {cp.tagline && <div style={S.coTag}>{cp.tagline}</div>}
              <div style={{ height: 3 }} />
              {cp.addressLine1 && <div style={S.coAddr}>{cp.addressLine1}</div>}
              {cp.addressLine2 && <div style={S.coAddr}>{cp.addressLine2}</div>}
              {cp.state && <div style={S.coAddr}>State: {cp.state}{cp.stateCode ? ` (${cp.stateCode})` : ""}</div>}
              {cp.country && <div style={S.coAddr}>Country: {cp.country}</div>}
              {cp.phone && <div style={S.coAddr}>Ph: {cp.phone}</div>}
              {cp.email && <div style={S.coAddr}>Email: {cp.email}</div>}
              {cp.website && <div style={S.coAddr}>Web: {cp.website}</div>}
            </div>
          </div>
        </td>
        {/* Right: IDs */}
        <td style={{ ...S.td, padding: "10px 12px" }}>
          <IdRow label="GSTIN"  value={cp.gst} />
          <IdRow label="PAN"    value={cp.pan} />
          <IdRow label="CIN"    value={cp.cin} />
          <IdRow label="UDYAM"  value={cp.udyam} />
          <IdRow label="IEC"    value={cp.iec} />
          <IdRow label="LUT"    value={cp.lut} />
          <IdRow label="LLP ID" value={cp.llpId} />
          {cp.purposeCodes && (
            <div style={{ marginTop: 4 }}>
              <div style={S.idLbl}>Purpose Codes:</div>
              <div style={{ fontSize: 10 }}>{cp.purposeCodes}</div>
            </div>
          )}
        </td>
      </tr></tbody></table>

      {/* ── Credit Note meta row ── */}
      <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
        <tr>
          <td style={S.metaHd}>Credit Note #</td>
          <td style={S.metaVl}>{cn.creditNoteNumber}</td>
          <td style={S.metaHd}>Issue Date</td>
          <td style={S.metaVl}>{fmt(cn.issueDate)}</td>
        </tr>
        {cn.linkedInvoiceNumber && (
          <tr>
            <td style={S.metaHd}>Against Invoice</td>
            <td style={S.metaVl}>{cn.linkedInvoiceNumber}</td>
            <td style={S.metaHd}>Reason</td>
            <td style={S.metaVl}>{cn.reason}</td>
          </tr>
        )}
        <tr>
          <td style={S.metaHd}>Status</td>
          <td style={{ ...S.metaVl, color: STATUS_META[cn.status]?.color || "#6366f1", fontWeight: 700 }}>{cn.status}</td>
          <td style={S.metaHd}>Currency</td>
          <td style={S.metaVl}>{cn.currency}</td>
        </tr>
      </tbody></table>

      {/* ── Bill To ── */}
      <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
        <tr>
          <td style={{ ...S.td, padding: "5px 10px", fontWeight: 700, fontSize: 11, background: "#f5f5f5" }}>Credit To (Customer)</td>
        </tr>
        <tr>
          <td style={{ ...S.td, padding: "8px 10px", fontSize: 10 }}>
            {cn.customerName && <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 2 }}>{cn.customerName}</div>}
            {cn.customerAddress && <div>{cn.customerAddress}</div>}
            {cn.customerGST && <div><b>GSTIN: </b>{cn.customerGST}</div>}
          </td>
        </tr>
      </tbody></table>

      {/* ── Items table ── */}
      <table style={{ ...S.tbl, borderTop: "none", marginBottom: 0 }}>
        <thead>
          <tr>{["#", "Description", "Qty", "Rate", "Tax %", "Amount"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {cn.items.map((it, i) => {
            const lineAmt = Number(it.quantity || 0) * Number(it.rate || 0);
            const taxAmt = lineAmt * (Number(it.taxPct || 0) / 100);
            return (
              <tr key={it.id} style={{ background: i % 2 === 0 ? "#fff" : "#f9fafb" }}>
                <td style={S.td2}>{i + 1}</td>
                <td style={S.td2}>{it.description || "—"}</td>
                <td style={S.td2}>{it.quantity}</td>
                <td style={S.td2}>{fmtAmt(it.rate, cn.currency)}</td>
                <td style={S.td2}>{it.taxPct}%</td>
                <td style={{ ...S.td2, fontWeight: 700 }}>{fmtAmt(lineAmt + taxAmt, cn.currency)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* ── Totals ── */}
      <div style={{ display: "flex", justifyContent: "flex-end", margin: "12px 0" }}>
        <div style={{ minWidth: 220, fontSize: 10.5, border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 12px", borderBottom: "1px solid #f1f5f9" }}>
            <span style={{ color: "#64748b" }}>Subtotal</span><span>{fmtAmt(totals.subtotal, cn.currency)}</span>
          </div>
          {cn.taxType === "INTRA_STATE" ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 12px", borderBottom: "1px solid #f1f5f9" }}>
                <span style={{ color: "#64748b" }}>CGST ({totals.subtotal > 0 ? (totals.taxAmount / totals.subtotal * 50).toFixed(2) : '0.00'}%)</span>
                <span>{fmtAmt(totals.taxAmount / 2, cn.currency)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 12px", borderBottom: "1px solid #f1f5f9" }}>
                <span style={{ color: "#64748b" }}>SGST ({totals.subtotal > 0 ? (totals.taxAmount / totals.subtotal * 50).toFixed(2) : '0.00'}%)</span>
                <span>{fmtAmt(totals.taxAmount / 2, cn.currency)}</span>
              </div>
            </>
          ) : (
            <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 12px", borderBottom: "1px solid #f1f5f9" }}>
              <span style={{ color: "#64748b" }}>IGST ({totals.subtotal > 0 ? (totals.taxAmount / totals.subtotal * 100).toFixed(2) : '0.00'}%)</span>
              <span>{fmtAmt(totals.taxAmount, cn.currency)}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "#fff1f2", fontWeight: 800, fontSize: 13, color: "#dc2626" }}>
            <span>Credit Total</span><span>{fmtAmt(totals.totalAmount, cn.currency)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 12px", fontSize: 10, background: "#f9fafb" }}>
            <span style={{ color: "#64748b" }}>Remaining Balance</span>
            <span style={{ fontWeight: 700 }}>{fmtAmt(totals.remainingAmount, cn.currency)}</span>
          </div>
        </div>
      </div>

      {/* ── Bank details (if available) ── */}
      {(cp.bankName || cp.accountNumber) && (
        <table style={{ ...S.tbl, marginTop: 8 }}><tbody>
          <tr><td colSpan={2} style={{ ...S.td, padding: "5px 10px", fontWeight: 700, fontSize: 10, background: "#f5f5f5" }}>Bank Details</td></tr>
          <tr>
            <td style={{ ...S.td, padding: "6px 10px", fontSize: 10, width: "50%" }}>
              {cp.bankName && <div><b>Bank: </b>{cp.bankName}</div>}
              {cp.accountNumber && <div><b>A/C No: </b>{cp.accountNumber}</div>}
              {cp.accountType && <div><b>Type: </b>{cp.accountType}</div>}
            </td>
            <td style={{ ...S.td, padding: "6px 10px", fontSize: 10 }}>
              {cp.ifsc && <div><b>IFSC: </b>{cp.ifsc}</div>}
              {cp.branch && <div><b>Branch: </b>{cp.branch}</div>}
              {cp.swiftCode && <div><b>SWIFT: </b>{cp.swiftCode}</div>}
            </td>
          </tr>
        </tbody></table>
      )}

      {/* ── Notes + Signature ── */}
      <table style={{ ...S.tbl, borderTop: "none", marginTop: cp.bankName ? 0 : 8 }}><tbody><tr>
        <td style={{ ...S.td, padding: "10px 12px", width: "60%", fontSize: 10 }}>
          {cn.notes && <><div style={{ fontWeight: 700, marginBottom: 4 }}>Notes / Remarks</div><div style={{ color: "#64748b" }}>{cn.notes}</div></>}
        </td>
        <td style={{ ...S.td, padding: "10px 12px", textAlign: "center", fontSize: 10 }}>
          <div style={{ fontWeight: 700, marginBottom: 24 }}>For {cp.name}</div>
          {cp.signatureImage && <img src={cp.signatureImage} alt="signature" style={{ height: 36, objectFit: "contain", marginBottom: 4 }} />}
          {cp.stampImage && <img src={cp.stampImage} alt="stamp" style={{ height: 40, objectFit: "contain", marginBottom: 4 }} />}
          <div style={{ borderTop: "1px solid #bbb", paddingTop: 4, marginTop: 4 }}>Authorised Signatory</div>
          {cp.signatory && <div style={{ fontSize: 9, color: "#64748b", marginTop: 2 }}>{cp.signatory}</div>}
        </td>
      </tr></tbody></table>

    </div>
  );
}

// ── Main CreditNotePage ───────────────────────────────────────────────────────
export default function CreditNotePage({ creditNotes, invoices, companyProfile, pendingInvoice, onPendingConsumed, onSave, onDelete, onMenuToggle }) {
  const [view, setView] = useState("list");
  const [current, setCurrent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [applyModal, setApplyModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSearch, setFilterSearch] = useState("");
  const printRef = useRef(null);

  useEffect(() => {
    if (pendingInvoice) {
      setCurrent(buildDefaultCreditNote(creditNotes, pendingInvoice));
      setView("editor");
      onPendingConsumed?.();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingInvoice]);

  function flash(msg) { setFeedback(msg); setTimeout(() => setFeedback(""), 3000); }
  function handleNew() { setCurrent(buildDefaultCreditNote(creditNotes)); setView("editor"); }
  function handleEdit(cn) { setCurrent({ ...cn }); setView("editor"); }
  function handleDetail(cn) { setCurrent({ ...cn }); setView("detail"); }

  function handleChange(field, value) {
    setCurrent(prev => {
      const updated = { ...prev, [field]: value };
      if (field === "linkedInvoiceId") {
        const inv = invoices.find(i => i.id === value);
        if (inv) {
          updated.customerName = inv.buyer?.customerName || inv.buyer?.companyName || prev.customerName;
          updated.customerAddress = inv.buyer?.addressLine1 || prev.customerAddress;
          updated.customerGST = inv.buyer?.taxId || prev.customerGST;
          updated.currency = inv.currency || prev.currency;
          updated.linkedInvoiceNumber = inv.invoiceNumber || "";
          updated.items = inv.items
            ? inv.items.map(it => ({ id: `cni-${crypto.randomUUID()}`, description: it.description || "", quantity: it.quantity || 1, rate: it.rateInr || 0, taxPct: 0 }))
            : prev.items;
        }
      }
      return updated;
    });
  }

  function handleItemChange(id, field, value) {
    setCurrent(prev => ({ ...prev, items: prev.items.map(it => it.id === id ? { ...it, [field]: value } : it) }));
  }
  function handleAddItem() {
    setCurrent(prev => ({ ...prev, items: [...prev.items, { id: `cni-${crypto.randomUUID()}`, description: "", quantity: 1, rate: 0, taxPct: 0 }] }));
  }
  function handleRemoveItem(id) {
    setCurrent(prev => ({ ...prev, items: prev.items.filter(it => it.id !== id) }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const totals = calcCreditNoteTotals(current);
      const note = { ...current, ...totals, updatedAt: new Date().toISOString().slice(0, 10) };
      await onSave(note);
      setCurrent(note);
      flash("Credit note saved.");
      if (view === "editor") setView("detail");
    } catch (e) { flash("Save failed: " + e.message); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this credit note?")) return;
    await onDelete(id);
    setView("list");
  }

  async function handleApplyCredit(invoiceId, amount) {
    const application = { id: `APP-${Date.now()}`, invoiceId, appliedAmount: amount, appliedDate: new Date().toISOString().slice(0, 10) };
    const updated = { ...current, applications: [...(current.applications || []), application] };
    const totals = calcCreditNoteTotals(updated);
    const final = { ...updated, ...totals, status: totals.remainingAmount <= 0 ? "Applied" : "Issued", updatedAt: new Date().toISOString().slice(0, 10) };
    await onSave(final);
    setCurrent(final);
    setApplyModal(false);
    flash("Credit applied successfully.");
  }

  async function handleDownloadPdf() {
    if (!printRef.current) return;
    await buildInvoicePdf(printRef.current, `${current.creditNoteNumber || "credit-note"}.pdf`);
  }

  const filtered = creditNotes.filter(cn => {
    const matchStatus = filterStatus === "all" || cn.status === filterStatus;
    const q = filterSearch.toLowerCase();
    const matchSearch = !q || [cn.creditNoteNumber, cn.customerName, cn.linkedInvoiceNumber, cn.reason].join(" ").toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  // Sticky horizontal scrollbar refs
  const tableWrapperRef = useRef(null);
  const stickyScrollRef = useRef(null);
  const stickyScrollContentRef = useRef(null);

  useEffect(() => {
    const tableWrapper = tableWrapperRef.current;
    const stickyScroll = stickyScrollRef.current;
    const stickyContent = stickyScrollContentRef.current;
    if (!tableWrapper || !stickyScroll || !stickyContent) return;

    let ticking = false;
    const reposition = () => {
      const rect = tableWrapper.getBoundingClientRect();
      stickyScroll.style.left   = `${rect.left}px`;
      stickyScroll.style.width  = `${rect.width}px`;
      stickyContent.style.width = `${tableWrapper.scrollWidth}px`;
      stickyScroll.style.display = tableWrapper.scrollWidth > tableWrapper.clientWidth ? "block" : "none";
    };
    reposition();

    let syncingFromTable = false, syncingFromSticky = false;
    const onTableScroll  = () => { if (syncingFromSticky) return; syncingFromTable = true;  stickyScroll.scrollLeft  = tableWrapper.scrollLeft; syncingFromTable  = false; };
    const onStickyScroll = () => { if (syncingFromTable)  return; syncingFromSticky = true; tableWrapper.scrollLeft  = stickyScroll.scrollLeft;  syncingFromSticky = false; };
    const onViewport     = () => { if (!ticking) { requestAnimationFrame(() => { reposition(); ticking = false; }); ticking = true; } };

    tableWrapper.addEventListener("scroll", onTableScroll);
    stickyScroll.addEventListener("scroll", onStickyScroll);
    window.addEventListener("scroll", onViewport, true);
    window.addEventListener("resize", onViewport);
    return () => {
      tableWrapper.removeEventListener("scroll", onTableScroll);
      stickyScroll.removeEventListener("scroll", onStickyScroll);
      window.removeEventListener("scroll", onViewport, true);
      window.removeEventListener("resize", onViewport);
    };
  }, [filtered]);

  // ── DETAIL VIEW ──────────────────────────────────────────────────────────────
  if (view === "detail" && current) {
    const totals = calcCreditNoteTotals(current);
    return (
      <>
        <div className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
            <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div className="topbar-left-block">
              <div className="topbar-title">{current.creditNoteNumber}</div>
              <div className="topbar-subtitle">Credit Note Detail</div>
            </div>
          </div>
          <div className="topbar-actions">
            {feedback && <span style={{ fontSize: "0.8rem", color: "var(--success)", fontWeight: 600 }}>{feedback}</span>}
            <button className="secondary-button" onClick={() => setView("list")}><ChevronLeft size={14} /> Back</button>
            <button className="secondary-button" onClick={() => handleEdit(current)}>Edit</button>
            {current.status === "Issued" && (
              <button className="primary-button" onClick={() => setApplyModal(true)}><CheckCircle size={14} /> Apply Credit</button>
            )}
            <button className="secondary-button" onClick={handleDownloadPdf}><Download size={14} /> PDF</button>
            <button className="secondary-button" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => handleDelete(current.id)}><Trash2 size={14} /></button>
          </div>
        </div>
        <div className="page-body">
          <div className="cn-detail-grid">
            <div className="cn-print-wrapper">
              <CreditNotePrintView cn={current} companyProfile={companyProfile} printRef={printRef} />
            </div>
            <div className="cn-detail-sidebar">
              <div className="cn-summary-card">
                <div className="cn-section-title">Summary</div>
                {[
                  ["Status", <StatusBadge status={current.status} />],
                  ["Reason", current.reason],
                  ["Total", <strong style={{ color: "#dc2626" }}>{fmtAmt(totals.totalAmount, current.currency)}</strong>],
                  ["Remaining", <strong>{fmtAmt(totals.remainingAmount, current.currency)}</strong>],
                  ["Linked Invoice", current.linkedInvoiceNumber || "—"],
                  ["Issue Date", fmt(current.issueDate)],
                ].map(([l, v]) => (
                  <div key={l} className="cn-summary-row">
                    <span>{l}</span><span>{v}</span>
                  </div>
                ))}
              </div>

              {current.applications?.length > 0 && (
                <div className="cn-summary-card">
                  <div className="cn-section-title">Applied History</div>
                  {current.applications.map(a => {
                    const inv = invoices.find(i => i.id === a.invoiceId);
                    return (
                      <div key={a.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: "0.82rem" }}>
                        <div style={{ fontWeight: 700 }}>{inv?.invoiceNumber || a.invoiceId}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", color: "var(--muted)", marginTop: 3 }}>
                          <span>{fmt(a.appliedDate)}</span>
                          <span style={{ color: "var(--success)", fontWeight: 700 }}>−{fmtAmt(a.appliedAmount, current.currency)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        {applyModal && <ApplyCreditModal cn={current} invoices={invoices} onApply={handleApplyCredit} onClose={() => setApplyModal(false)} />}
      </>
    );
  }

  // ── EDITOR VIEW ──────────────────────────────────────────────────────────────
  if (view === "editor" && current) {
    return (
      <>
        <div className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
            <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div className="topbar-left-block">
              <div className="topbar-title">{current.creditNoteNumber || "New Credit Note"}</div>
              <div className="topbar-subtitle">Edit Credit Note</div>
            </div>
          </div>
          <div className="topbar-actions">
            {feedback && <span style={{ fontSize: "0.8rem", color: "var(--success)", fontWeight: 600 }}>{feedback}</span>}
            <button className="secondary-button" onClick={() => setView("list")}><ChevronLeft size={14} /> Back</button>
            <button className="primary-button" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </div>
        <div className="page-body">
          <CreditNoteEditor cn={current} invoices={invoices} onChange={handleChange}
            onItemChange={handleItemChange} onAddItem={handleAddItem} onRemoveItem={handleRemoveItem} />
        </div>
      </>
    );
  }

  // ── LIST VIEW ────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Credit Notes</div>
            <div className="topbar-subtitle">Manage credit notes and adjustments</div>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="primary-button" onClick={handleNew}><Plus size={14} /> New Credit Note</button>
        </div>
      </div>

      <div className="page-body">
        {/* Stats */}
        <div className="stats-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0,1fr))", marginBottom: 18 }}>
          {[
            { label: "Total",   value: creditNotes.length,                                     color: "#6366f1", bg: "#eef2ff" },
            { label: "Draft",   value: creditNotes.filter(c => c.status === "Draft").length,   color: "#f59e0b", bg: "#fef3c7" },
            { label: "Issued",  value: creditNotes.filter(c => c.status === "Issued").length,  color: "#0ea5e9", bg: "#e0f2fe" },
            { label: "Applied", value: creditNotes.filter(c => c.status === "Applied").length, color: "#16a34a", bg: "#dcfce7" },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">{s.label}</span>
                <div style={{ width: 28, height: 28, borderRadius: 7, background: s.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 800, color: s.color }}>#</span>
                </div>
              </div>
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <select
            className="search-input"
            style={{ width: "auto", minWidth: 140 }}
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {Object.keys(STATUS_META).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input
            className="search-input"
            style={{ flex: 1, maxWidth: 320 }}
            value={filterSearch}
            onChange={e => setFilterSearch(e.target.value)}
            placeholder="Search by number, customer, reason…"
          />
        </div>

        {/* Table */}
        <div className="table-card">
          <div className="table-scroll-wrapper" ref={tableWrapperRef}>
            <table className="invoice-list-table" style={{ minWidth: 800 }}>
              <thead>
                <tr>
                  {["Credit Note #", "Customer", "Linked Invoice", "Reason", "Date", "Total", "Remaining", "Status", "Actions"].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="empty-table">
                      {creditNotes.length === 0
                        ? "No credit notes yet — create one to get started."
                        : "No results match your filters."}
                    </td>
                  </tr>
                )}
                {filtered.map(cn => {
                  const totals = calcCreditNoteTotals(cn);
                  return (
                    <tr key={cn.id}>
                      <td><span className="invoice-number-cell">{cn.creditNoteNumber}</span></td>
                      <td><span className="buyer-cell">{cn.customerName || "—"}</span></td>
                      <td style={{ color: "var(--muted)", fontSize: "0.82rem" }}>{cn.linkedInvoiceNumber || "—"}</td>
                      <td style={{ color: "var(--muted)", fontSize: "0.82rem" }}>{cn.reason}</td>
                      <td style={{ color: "var(--muted)", fontSize: "0.82rem" }}>{fmt(cn.issueDate)}</td>
                      <td><span className="amount-cell" style={{ color: "#dc2626" }}>{fmtAmt(totals.totalAmount, cn.currency)}</span></td>
                      <td style={{ fontWeight: 600, fontSize: "0.85rem" }}>{fmtAmt(totals.remainingAmount, cn.currency)}</td>
                      <td><StatusBadge status={cn.status} /></td>
                      <td>
                        <div className="table-actions">
                          <button className="table-link" onClick={() => handleDetail(cn)}>View</button>
                          <button className="table-link" onClick={() => handleEdit(cn)}>Edit</button>
                          <button className="table-link table-link-danger" onClick={() => handleDelete(cn.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Sticky Horizontal Scrollbar */}
          <div className="sticky-scroll-wrapper" ref={stickyScrollRef} style={{ display: "none" }}>
            <div className="sticky-scroll-content" ref={stickyScrollContentRef}></div>
          </div>
        </div>
      </div>
    </>
  );
}
