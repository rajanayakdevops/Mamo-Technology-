import { useRef, useState } from "react";
import { X, Download, FileText, ReceiptText, CheckCircle } from "lucide-react";
import { buildInvoicePdf, buildCombinedPdf, calculateInvoiceTotals, formatMoney, amountInWords, convertCurrencyToInr } from "../utils/invoice";
import { calcCreditNoteTotals } from "../utils/creditNotes";
import { getInvoicePaymentDetails } from "../utils/paymentDetails";
import PaymentDetailsRow from "./PaymentDetailsRow";

// ── Receipt hidden print view ─────────────────────────────────────────────────
function ReceiptPrintView({ invoice, companyProfile, printRef }) {
  const totals = calculateInvoiceTotals(invoice);
  const currency = invoice.currency || "INR";
  const amountPaid = formatMoney(totals.totalInr, currency);
  const receiptDate = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  return (
    <div ref={printRef} style={{ background: "#fff", padding: "36px 32px", textAlign: "center", fontFamily: "'Segoe UI', sans-serif", width: 480 }}>
      {companyProfile?.logo
        ? <img src={companyProfile.logo} alt="logo" style={{ maxHeight: 64, maxWidth: 180, objectFit: "contain", marginBottom: 20 }} />
        : <div style={{ fontSize: 20, fontWeight: 700, color: "#111827", marginBottom: 20 }}>{companyProfile?.name || "Your Company"}</div>}
      <div style={{ marginBottom: 12 }}><CheckCircle size={48} color="#16a34a" strokeWidth={1.5} /></div>
      <div style={{ fontSize: 22, fontWeight: 700, color: "#111827", marginBottom: 4 }}>Payment Received</div>
      <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 28 }}>Transaction completed successfully</div>
      <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: "18px 24px", marginBottom: 24 }}>
        <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Amount Paid</div>
        <div style={{ fontSize: 30, fontWeight: 800, color: "#15803d" }}>{amountPaid}</div>
      </div>
      <div style={{ textAlign: "left", fontSize: 13, color: "#374151" }}>
        {[["Invoice No.", invoice.invoiceNumber || "—"], ["Client", invoice.buyer?.companyName || invoice.buyer?.customerName || "—"],
          ["Payment Mode", invoice.paymentMode || "—"], ["Date", receiptDate]].map(([label, value]) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f3f4f6" }}>
            <span style={{ color: "#9ca3af" }}>{label}</span>
            <span style={{ fontWeight: 500 }}>{value}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 24, fontSize: 11, color: "#9ca3af" }}>
        {companyProfile?.name || ""}{companyProfile?.gst ? ` · GSTIN: ${companyProfile.gst}` : ""}
      </div>
    </div>
  );
}

// ── Credit Note hidden print view ─────────────────────────────────────────────
function CreditNotePrintView({ cn, companyProfile, printRef }) {
  const cp = companyProfile || {};
  const totals = calcCreditNoteTotals(cn);
  const fmtAmt = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: cn.currency || "INR", maximumFractionDigits: 2 }).format(n);
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
  const B = "1px solid #bbb";
  const tbl = { width: "100%", borderCollapse: "collapse", border: B };
  const td  = { border: B, padding: "7px 10px", fontSize: 10, verticalAlign: "top" };
  const th  = { border: B, padding: "7px 10px", fontWeight: 700, fontSize: 10, background: "#1e293b", color: "#fff" };
  return (
    <div ref={printRef} style={{ fontFamily: "Arial, sans-serif", fontSize: 10, color: "#111", background: "#fff", padding: "12px 16px", width: 794 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#dc2626" }}>CREDIT NOTE</div>
        <div style={{ textAlign: "right", fontSize: 10 }}>
          <div><b>Credit Note #:</b> {cn.creditNoteNumber}</div>
          <div><b>Date:</b> {fmtDate(cn.issueDate)}</div>
          {cn.linkedInvoiceNumber && <div><b>Against Invoice:</b> {cn.linkedInvoiceNumber}</div>}
          <div><b>Reason:</b> {cn.reason}</div>
        </div>
      </div>
      {/* Company block */}
      <table style={tbl}><tbody><tr>
        <td style={{ ...td, width: "58%" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
            {cp.logo && <img src={cp.logo} alt="logo" style={{ height: 48, objectFit: "contain" }} />}
            <div>
              <div style={{ fontWeight: 800, fontSize: 13 }}>{cp.name}</div>
              {cp.addressLine1 && <div style={{ fontSize: 10 }}>{cp.addressLine1}</div>}
              {cp.state && <div style={{ fontSize: 10 }}>State: {cp.state}{cp.stateCode ? ` (${cp.stateCode})` : ""}</div>}
              {cp.phone && <div style={{ fontSize: 10 }}>Ph: {cp.phone}</div>}
              {cp.email && <div style={{ fontSize: 10 }}>Email: {cp.email}</div>}
            </div>
          </div>
        </td>
        <td style={td}>
          {cp.gst && <div><b>GSTIN:</b> {cp.gst}</div>}
          {cp.pan && <div><b>PAN:</b> {cp.pan}</div>}
        </td>
      </tr></tbody></table>
      {/* Customer */}
      <table style={{ ...tbl, borderTop: "none" }}><tbody>
        <tr><td style={{ ...td, fontWeight: 700, background: "#f5f5f5" }}>Credit To (Customer)</td></tr>
        <tr><td style={td}>
          {cn.customerName && <div style={{ fontWeight: 700 }}>{cn.customerName}</div>}
          {cn.customerAddress && <div>{cn.customerAddress}</div>}
          {cn.customerGST && <div><b>GSTIN:</b> {cn.customerGST}</div>}
        </td></tr>
      </tbody></table>
      {/* Items */}
      <table style={{ ...tbl, borderTop: "none" }}>
        <thead><tr>{["#", "Description", "Qty", "Rate", "Tax %", "Amount"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>
          {cn.items.map((it, i) => {
            const lineAmt = Number(it.quantity || 0) * Number(it.rate || 0);
            const taxAmt = lineAmt * (Number(it.taxPct || 0) / 100);
            return (
              <tr key={it.id} style={{ background: i % 2 === 0 ? "#fff" : "#f9fafb" }}>
                <td style={td}>{i + 1}</td>
                <td style={td}>{it.description || "—"}</td>
                <td style={td}>{it.quantity}</td>
                <td style={td}>{fmtAmt(it.rate)}</td>
                <td style={td}>{it.taxPct}%</td>
                <td style={{ ...td, fontWeight: 700 }}>{fmtAmt(lineAmt + taxAmt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {/* Totals */}
      <div style={{ display: "flex", justifyContent: "flex-end", margin: "10px 0" }}>
        <div style={{ minWidth: 220, fontSize: 10, border: B, borderRadius: 6, overflow: "hidden" }}>
          {[["Subtotal", totals.subtotal], ["Tax", totals.taxAmount]].map(([l, v]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "5px 12px", borderBottom: "1px solid #f1f5f9" }}>
              <span style={{ color: "#64748b" }}>{l}</span><span>{fmtAmt(v)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "#fff1f2", fontWeight: 800, fontSize: 12, color: "#dc2626" }}>
            <span>Credit Total</span><span>{fmtAmt(totals.totalAmount)}</span>
          </div>
        </div>
      </div>
      {/* Signature */}
      <table style={{ ...tbl, marginTop: 8 }}><tbody><tr>
        <td style={{ ...td, width: "60%" }}>{cn.notes && <><b>Notes:</b> {cn.notes}</>}</td>
        <td style={{ ...td, textAlign: "center" }}>
          <div style={{ fontWeight: 700, marginBottom: 20 }}>For {cp.name}</div>
          {cp.signatureImage && <img src={cp.signatureImage} alt="sig" style={{ height: 36, objectFit: "contain" }} />}
          <div style={{ borderTop: B, paddingTop: 4, marginTop: 4, fontSize: 9 }}>Authorised Signatory</div>
        </td>
      </tr></tbody></table>
    </div>
  );
}

// ── Final Invoice (full invoice layout + credit deduction highlighted) ────────
function FinalInvoicePrintView({ invoice, creditNote, companyProfile, printRef }) {
  const totals = calculateInvoiceTotals(invoice);
  const payment = getInvoicePaymentDetails(invoice);
  const cnTotals = calcCreditNoteTotals(creditNote);
  // Convert applied amounts to INR (totalInr is always INR-equivalent)
  const cnCurrency = creditNote.currency || "INR";
  const appliedInr = (creditNote.applications || []).reduce(
    (s, a) => s + convertCurrencyToInr(Number(a.appliedAmount || 0), cnCurrency), 0
  ) || convertCurrencyToInr(cnTotals.totalAmount, cnCurrency);
  const netPayableInr = Math.max(0, totals.totalInr - appliedInr);
  const cur = invoice.currency || "INR";
  const gstRate = Number(invoice.gstRate || 0);
  const showDiscount = totals.totalDiscount > 0;
  const isPO = invoice.invoiceType === "po";
  const B = "1px solid #bbb";
  const tbl  = { width: "100%", borderCollapse: "collapse", border: B };
  const td   = { border: B, padding: "6px 8px", verticalAlign: "top", fontSize: 10 };
  const th   = { border: B, padding: "6px 7px", fontWeight: 700, fontSize: 10, verticalAlign: "middle", color: "#fff" };
  const mCell= { border: B, padding: "6px 10px", fontSize: 10, verticalAlign: "middle" };
  const cp   = companyProfile || {};

  const hsnMap = {};
  totals.items.forEach(item => {
    const key = item.sac || item.hsn || "—";
    if (!hsnMap[key]) hsnMap[key] = { hsnSac: key, qty: 0, taxable: 0 };
    hsnMap[key].qty += Number(item.quantity || 0);
    hsnMap[key].taxable += item.taxable || 0;
  });
  const hsnRows = Object.values(hsnMap).map(row => {
    const totalTax = Math.round((row.taxable * gstRate / 100) * 100) / 100;
    const half = Math.round((totalTax / 2) * 100) / 100;
    return { ...row, cgst: totals.taxType === "INTRA_STATE" ? half : 0, sgst: totals.taxType === "INTRA_STATE" ? (totalTax - half) : 0, igst: totals.taxType !== "INTRA_STATE" ? totalTax : 0, totalTax };
  });

  // Determine which column to show: SAC, HSN, or HSN/SAC
  const hasSac = totals.items.some(item => item.sac);
  const hasHsn = totals.items.some(item => item.hsn);
  const codeColumnHeader = hasSac && !hasHsn ? "SAC" : !hasSac && hasHsn ? "HSN" : "HSN/SAC";

  function fmtDate(iso) { return iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : ""; }

  function IdRow({ label, value }) {
    if (!value) return null;
    return <div style={{ marginBottom: 3 }}><span style={{ fontWeight: 700, fontSize: 10 }}>{label}: </span><span style={{ fontSize: 10 }}>{value}</span></div>;
  }
  function MRow({ l1, v1, l2, v2 }) {
    return <tr>
      <td style={{ ...mCell, width: "20%", fontWeight: 700, background: "#f5f5f5" }}>{l1}</td>
      <td style={{ ...mCell, width: "30%" }}>{v1 || ""}</td>
      <td style={{ ...mCell, width: "20%", fontWeight: 700, background: "#f5f5f5" }}>{l2 || ""}</td>
      <td style={{ ...mCell, width: "30%" }}>{v2 || ""}</td>
    </tr>;
  }
  function TRow({ label, value, bold, accent, highlight, strikethrough }) {
    return <tr style={{ background: accent ? "#1e293b" : highlight ? "#fff7ed" : "transparent" }}>
      <td style={{ padding: "5px 10px", fontSize: 10, fontWeight: bold ? 700 : 400, color: accent ? "#fff" : highlight ? "#dc2626" : "inherit", borderBottom: "1px solid #e5e7eb" }}>{label}</td>
      <td style={{ padding: "5px 10px", fontSize: 10, fontWeight: bold ? 700 : 400, textAlign: "right", color: accent ? "#fff" : highlight ? "#dc2626" : "inherit", borderBottom: "1px solid #e5e7eb", textDecoration: strikethrough ? "line-through" : "none" }}>{value}</td>
    </tr>;
  }

  return (
    <div ref={printRef} style={{ width: 794, background: "#fff", fontFamily: "Arial, Helvetica, sans-serif", fontSize: 10, color: "#111", padding: "12px 16px", boxSizing: "border-box" }}>

      {/* TITLE */}
      <div style={{ textAlign: "right", marginBottom: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: "#c0392b", letterSpacing: "0.02em" }}>TAX INVOICE</div>
        <div style={{ fontSize: 11, color: "#c0392b", fontWeight: 600, marginTop: 2 }}>Revised — After Credit Note Adjustment</div>
        <div style={{ display: "inline-flex", gap: 6, marginTop: 4 }}>
          <span style={{ padding: "2px 10px", borderRadius: 20, fontSize: 9, fontWeight: 700, background: "#fff7ed", color: "#dc2626", border: "1px solid #fca5a5" }}>
            CREDIT APPLIED: {formatMoney(appliedInr, cur)}
          </span>
          <span style={{ padding: "2px 10px", borderRadius: 20, fontSize: 9, fontWeight: 700, background: "#dcfce7", color: "#16a34a", border: "1px solid #86efac" }}>
            NET PAYABLE: {formatMoney(netPayableInr, cur)}
          </span>
        </div>
      </div>

      {/* COMPANY */}
      <table style={tbl}><tbody><tr>
        <td style={{ ...td, width: "58%", padding: 0, verticalAlign: "top" }}>
          <div style={{ display: "flex", alignItems: "flex-start", padding: "10px 12px", gap: 12 }}>
            {cp.logo && <img src={cp.logo} alt="logo" style={{ maxWidth: 100, maxHeight: 80, objectFit: "contain", display: "block", flexShrink: 0 }} />}
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{cp.name}</div>
              {cp.tagline && <div style={{ fontSize: 10, color: "#555" }}>{cp.tagline}</div>}
              <div style={{ height: 4 }} />
              {cp.addressLine1 && <div style={{ fontSize: 10, lineHeight: 1.6 }}>{cp.addressLine1}</div>}
              {cp.addressLine2 && <div style={{ fontSize: 10, lineHeight: 1.6 }}>{cp.addressLine2}</div>}
              {cp.state && <div style={{ fontSize: 10, lineHeight: 1.6 }}>State: {cp.state}{cp.stateCode ? ` (${cp.stateCode})` : ""}</div>}
              {cp.country && <div style={{ fontSize: 10, lineHeight: 1.6 }}>Country: {cp.country}</div>}
              {cp.phone && <div style={{ fontSize: 10, lineHeight: 1.6 }}>Ph: {cp.phone}</div>}
              {cp.email && <div style={{ fontSize: 10, lineHeight: 1.6 }}>Email: {cp.email}</div>}
              {cp.website && <div style={{ fontSize: 10, lineHeight: 1.6 }}>Web: {cp.website}</div>}
            </div>
          </div>
        </td>
        <td style={{ ...td, verticalAlign: "top", padding: "10px 12px" }}>
          <IdRow label="GSTIN" value={cp.gst} />
          <IdRow label="PAN" value={cp.pan} />
          <IdRow label="CIN" value={cp.cin} />
          <IdRow label="UDYAM" value={cp.udyam} />
          <IdRow label="IEC" value={cp.iec} />
          <IdRow label="LUT" value={cp.lut} />
          <IdRow label="LLP ID" value={cp.llpId} />
        </td>
      </tr></tbody></table>

      {/* META */}
      <table style={{ ...tbl, borderTop: "none" }}><tbody>
        <MRow l1="Invoice No" v1={invoice.invoiceNumber} l2="Invoice Date" v2={fmtDate(invoice.invoiceDate)} />
        <MRow l1="Due Date" v1={fmtDate(invoice.dueDate)} l2="Payment Terms" v2={invoice.paymentTerms} />
        <MRow l1="Credit Note #" v1={creditNote.creditNoteNumber} l2="Credit Reason" v2={creditNote.reason} />
        {invoice.placeOfSupply && <MRow l1="Place of Supply" v1={`${invoice.placeOfSupply}${invoice.placeOfSupplyCode ? ` (${invoice.placeOfSupplyCode})` : ""}`} l2="" v2="" />}
        {isPO && invoice.poNumber && <MRow l1="PO Number" v1={invoice.poNumber} l2="PO Date" v2={fmtDate(invoice.poDate)} />}
      </tbody></table>

      {/* BILL TO / SHIP TO */}
      <table style={{ ...tbl, borderTop: "none" }}><tbody>
        <tr>
          <td style={{ ...td, width: "50%", padding: "5px 10px", fontWeight: 700, fontSize: 11, background: "#f5f5f5" }}>Bill To</td>
          <td style={{ ...td, padding: "5px 10px", fontWeight: 700, fontSize: 11, background: "#f5f5f5" }}>Ship To</td>
        </tr>
        <tr>
          <td style={{ ...td, padding: "8px 10px", fontSize: 10, verticalAlign: "top" }}>
            {invoice.buyer.companyName && <div style={{ fontWeight: 700, fontSize: 11 }}>{invoice.buyer.companyName}</div>}
            {invoice.buyer.customerName && <div><b>Name: </b>{invoice.buyer.customerName}</div>}
            {invoice.buyer.addressLine1 && <div><b>Address: </b>{invoice.buyer.addressLine1}</div>}
            {invoice.buyer.state && <div><b>State: </b>{invoice.buyer.state}{invoice.buyer.stateCode ? ` (${invoice.buyer.stateCode})` : ""}</div>}
            {invoice.buyer.country && <div><b>Country: </b>{invoice.buyer.country}</div>}
            {invoice.buyer.taxId && <div><b>GSTIN/TAX ID: </b>{invoice.buyer.taxId}</div>}
            {invoice.buyer.phone && <div><b>Phone: </b>{invoice.buyer.phone}</div>}
            {invoice.buyer.email && <div><b>Email: </b>{invoice.buyer.email}</div>}
          </td>
          <td style={{ ...td, padding: "8px 10px", fontSize: 10, verticalAlign: "top" }}>
            {(() => {
              const c = invoice.consignee?.sameAsBuyer ? invoice.buyer : (invoice.consignee || {});
              return <>
                {c.companyName && <div style={{ fontWeight: 700, fontSize: 11 }}>{c.companyName}</div>}
                {c.customerName && <div><b>Name: </b>{c.customerName}</div>}
                {c.addressLine1 && <div><b>Address: </b>{c.addressLine1}</div>}
                {c.state && <div><b>State: </b>{c.state}{c.stateCode ? ` (${c.stateCode})` : ""}</div>}
                {c.country && <div><b>Country: </b>{c.country}</div>}
                {c.taxId && <div><b>GSTIN/TAX ID: </b>{c.taxId}</div>}
              </>;
            })()}
          </td>
        </tr>
      </tbody></table>

      {/* LINE ITEMS */}
      <table style={{ ...tbl, borderTop: "none" }}>
        <thead>
          <tr style={{ background: "#1e293b" }}>
            <th style={{ ...th, width: "5%", textAlign: "center" }}>SI.No</th>
            <th style={{ ...th, width: "35%", textAlign: "left", paddingLeft: 8 }}>Description</th>
            <th style={{ ...th, width: "9%", textAlign: "center" }}>{codeColumnHeader}</th>
            <th style={{ ...th, width: "6%", textAlign: "center" }}>Qty</th>
            <th style={{ ...th, width: "6%", textAlign: "center" }}>Unit</th>
            <th style={{ ...th, width: "12%", textAlign: "right", paddingRight: 6 }}>Rate ({cur})</th>
            {showDiscount && <th style={{ ...th, width: "9%", textAlign: "right", paddingRight: 6 }}>Disc.</th>}
            <th style={{ ...th, width: "12%", textAlign: "right", paddingRight: 6 }}>Taxable</th>
            <th style={{ ...th, width: "12%", textAlign: "right", paddingRight: 6 }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {totals.items.map((item, i) => {
            const taxAmt = Math.round((item.taxable * gstRate / 100) * 100) / 100;
            const lineTotal = item.taxable + taxAmt;
            return (
              <tr key={item.id} style={{ background: i % 2 === 0 ? "#fff" : "#f9fafb" }}>
                <td style={{ ...td, textAlign: "center", verticalAlign: "middle" }}>{i + 1}</td>
                <td style={{ ...td, verticalAlign: "top", paddingLeft: 8 }}>
                  {item.description && <div style={{ fontWeight: 600 }}>{item.description}</div>}
                  {item.details && <div style={{ fontSize: 9, color: "#555", marginTop: 2 }}>{item.details}</div>}
                </td>
                <td style={{ ...td, textAlign: "center", verticalAlign: "middle" }}>{item.sac || item.hsn || "—"}</td>
                <td style={{ ...td, textAlign: "center", verticalAlign: "middle" }}>{item.quantity}</td>
                <td style={{ ...td, textAlign: "center", verticalAlign: "middle" }}>{item.unit || "Svc"}</td>
                <td style={{ ...td, textAlign: "right", verticalAlign: "middle", paddingRight: 6 }}>{formatMoney(item.rateInr, cur)}</td>
                {showDiscount && <td style={{ ...td, textAlign: "right", verticalAlign: "middle", paddingRight: 6 }}>{item.discount > 0 ? formatMoney(item.discount, cur) : "—"}</td>}
                <td style={{ ...td, textAlign: "right", verticalAlign: "middle", paddingRight: 6 }}>{formatMoney(item.taxable, cur)}</td>
                <td style={{ ...td, textAlign: "right", verticalAlign: "middle", paddingRight: 6, fontWeight: 600 }}>{formatMoney(lineTotal, cur)}</td>
              </tr>
            );
          })}
          {totals.items.length < 2 && Array.from({ length: 2 - totals.items.length }).map((_, i) => (
            <tr key={`e${i}`}>{Array.from({ length: showDiscount ? 9 : 8 }).map((_, j) => <td key={j} style={{ ...td, height: 24 }} />)}</tr>
          ))}
        </tbody>
      </table>

      {/* HSN SUMMARY */}
      {gstRate > 0 && hsnRows.length > 0 && (
        <table style={{ ...tbl, borderTop: "none" }}>
          <thead>
            <tr style={{ background: "#1e293b" }}>
              <th style={{ ...th, textAlign: "center" }}>{codeColumnHeader}</th>
              <th style={{ ...th, textAlign: "center" }}>Qty</th>
              <th style={{ ...th, textAlign: "right", paddingRight: 6 }}>Taxable Value</th>
              {totals.taxType === "INTRA_STATE" ? <>
                <th style={{ ...th, textAlign: "right", paddingRight: 6 }}>CGST ({gstRate / 2}%)</th>
                <th style={{ ...th, textAlign: "right", paddingRight: 6 }}>SGST ({gstRate / 2}%)</th>
              </> : <th style={{ ...th, textAlign: "right", paddingRight: 6 }}>IGST ({gstRate}%)</th>}
              <th style={{ ...th, textAlign: "right", paddingRight: 6 }}>Total Tax</th>
            </tr>
          </thead>
          <tbody>
            {hsnRows.map((row, i) => (
              <tr key={i}>
                <td style={{ ...td, textAlign: "center" }}>{row.hsnSac}</td>
                <td style={{ ...td, textAlign: "center" }}>{row.qty}</td>
                <td style={{ ...td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.taxable, cur)}</td>
                {totals.taxType === "INTRA_STATE" ? <>
                  <td style={{ ...td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.cgst, cur)}</td>
                  <td style={{ ...td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.sgst, cur)}</td>
                </> : <td style={{ ...td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.igst, cur)}</td>}
                <td style={{ ...td, textAlign: "right", paddingRight: 6, fontWeight: 700 }}>{formatMoney(row.totalTax, cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* TOTALS with credit deduction */}
      <table style={{ ...tbl, borderTop: "none" }}><tbody>
        <tr>
          <td style={{ ...td, width: "55%", verticalAlign: "top", padding: "10px 12px" }}>
            <div style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>Amount in Words (Net Payable):</div>
            <div style={{ fontSize: 10, fontStyle: "italic", lineHeight: 1.5 }}>{amountInWords(netPayableInr, cur)}</div>
            <div style={{ marginTop: 10, fontSize: 10 }}>
              {invoice.paymentMode && <div><b>Payment Mode: </b>{invoice.paymentMode}</div>}
              {invoice.paymentTerms && <div><b>Payment Terms: </b>{invoice.paymentTerms}</div>}
              {invoice.paymentStatus && <div><b>Status: </b>{invoice.paymentStatus}</div>}
            </div>
            <div style={{ marginTop: 12, background: "#fff1f2", border: "1px solid #fca5a5", borderRadius: 6, padding: "8px 10px", fontSize: 9.5 }}>
              <div style={{ fontWeight: 700, color: "#dc2626", marginBottom: 4 }}>⚠ Credit Note Applied</div>
              <div style={{ color: "#7f1d1d" }}>Credit Note #: <b>{creditNote.creditNoteNumber}</b></div>
              <div style={{ color: "#7f1d1d" }}>Reason: {creditNote.reason}</div>
              <div style={{ color: "#7f1d1d" }}>Amount Deducted: <b>{formatMoney(appliedInr, cur)}</b></div>
            </div>
          </td>
          <td style={{ ...td, verticalAlign: "top", padding: 0 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
              <TRow label="Subtotal" value={formatMoney(totals.subtotalInr, cur)} />
              {showDiscount && <TRow label="Total Discount" value={`- ${formatMoney(totals.totalDiscount, cur)}`} />}
              <TRow label="Taxable Amount" value={formatMoney(totals.taxableTotal, cur)} />
              {totals.taxType === "INTRA_STATE" ? <>
                <TRow label={`CGST (${gstRate / 2}%)`} value={formatMoney(totals.cgstInr, cur)} />
                <TRow label={`SGST (${gstRate / 2}%)`} value={formatMoney(totals.sgstInr, cur)} />
              </> : <TRow label={`IGST (${gstRate}%)`} value={formatMoney(totals.igstInr, cur)} />}
              {totals.additionalCharges > 0 && <TRow label={invoice.additionalChargesLabel || "Additional Charges"} value={formatMoney(totals.additionalCharges, cur)} />}
              {totals.roundOff !== 0 && <TRow label="Round Off" value={formatMoney(totals.roundOff, cur)} />}
              <TRow label="Original Grand Total" value={formatMoney(totals.totalInr, cur)} bold strikethrough />
              <TRow label={`Less: Credit Note (${creditNote.creditNoteNumber})`} value={`− ${formatMoney(appliedInr, cur)}`} highlight />
              <tr style={{ background: "#15803d" }}>
                <td style={{ padding: "7px 10px", fontSize: 11, fontWeight: 800, color: "#fff", borderBottom: "1px solid #166534" }}>Net Amount Payable</td>
                <td style={{ padding: "7px 10px", fontSize: 11, fontWeight: 800, textAlign: "right", color: "#bbf7d0", borderBottom: "1px solid #166534" }}>{formatMoney(netPayableInr, cur)}</td>
              </tr>
            </tbody></table>
          </td>
        </tr>
      </tbody></table>

      {/* BANK DETAILS */}
      <table style={{ ...tbl, borderTop: "none" }}><tbody>
        <tr>
          <td style={{ ...td, padding: "8px 12px", fontSize: 10, lineHeight: 1.7 }}>
            <b>Bank Details: </b><b>Beneficiary:</b> {cp.name}
            {cp.bankName && <> | <b>Bank:</b> {cp.bankName}</>}
            {cp.accountNumber && <> | <b>A/C No:</b> {cp.accountNumber}</>}
            {cp.ifsc && <> | <b>IFSC:</b> {cp.ifsc}</>}
            {cp.branch && <> | <b>Branch:</b> {cp.branch}</>}
            {cp.swiftCode && <> | <b>SWIFT:</b> {cp.swiftCode}</>}
          </td>
          {invoice.showQr && cp.qrCode && (
            <td style={{ ...td, width: 90, textAlign: "center", verticalAlign: "middle" }}>
              <img src={cp.qrCode} alt="QR" style={{ width: 72, height: 72, objectFit: "contain" }} />
            </td>
          )}
        </tr>
      </tbody></table>

      {/* DECLARATION, PAYMENT DETAILS & NOTES */}
      {(invoice.declaration || payment.details || payment.notes) && (
        <table style={{ ...tbl, borderTop: "none" }}><tbody>
          {invoice.declaration && <tr><td style={{ ...td, padding: "7px 12px", fontSize: 10, lineHeight: 1.6 }}><b>Declaration: </b><span style={{ fontStyle: "italic" }}>{invoice.declaration}</span></td></tr>}
          <PaymentDetailsRow details={payment.details} tdStyle={td} />
          {payment.notes && <tr><td style={{ ...td, padding: "7px 12px", fontSize: 10, whiteSpace: "pre-line" }}><b>Notes: </b>{payment.notes}</td></tr>}
        </tbody></table>
      )}

      {/* SIGNATURE */}
      <table style={{ ...tbl, borderTop: "none" }}><tbody>
        <tr>
          <td style={{ ...td, width: "50%", padding: "10px 12px", fontSize: 10, verticalAlign: "top" }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Customer Acknowledgement</div>
            <div style={{ color: "#888", fontSize: 9 }}>Received goods/services in good condition</div>
            <div style={{ marginTop: 44, borderTop: "1px solid #aaa", paddingTop: 4, fontSize: 9, color: "#666" }}>Signature &amp; Stamp</div>
          </td>
          <td style={{ ...td, padding: "10px 12px", fontSize: 10, verticalAlign: "top", textAlign: "right" }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>For {cp.name}</div>
            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-end", gap: 8, margin: "6px 0" }}>
              {cp.stampImage && <img src={cp.stampImage} alt="Stamp" style={{ height: 70, maxWidth: 100, objectFit: "contain", opacity: 0.85 }} />}
              {cp.signatureImage ? <img src={cp.signatureImage} alt="Signature" style={{ height: 60, maxWidth: 180, objectFit: "contain" }} /> : <div style={{ height: 60 }} />}
            </div>
            <div style={{ borderTop: "1px solid #aaa", paddingTop: 4, fontSize: 9, color: "#444", fontWeight: 600 }}>{cp.signatory || "Authorised Signatory"}</div>
          </td>
        </tr>
      </tbody></table>

      {/* FOOTER */}
      <div style={{ textAlign: "center", marginTop: 10, paddingTop: 8, borderTop: "1px solid #ddd" }}>
        <div style={{ fontSize: 9, color: "#666", marginBottom: 2 }}>This is a computer-generated revised invoice reflecting credit note adjustment.</div>
        <div style={{ fontSize: 9, color: "#666" }}>Thank you for your business.</div>
      </div>
    </div>
  );
}

// ── Main Modal ────────────────────────────────────────────────────────────────
// invoiceRef: the live InvoicePreview DOM ref from App.jsx (already rendered)
export default function CombinedPdfModal({ invoice, creditNote, companyProfile, invoiceRef, onClose }) {
  const cnRef      = useRef(null);
  const finalRef   = useRef(null);
  const receiptRef = useRef(null);

  const hasReceipt = true; // always include receipt in combined PDF

  async function downloadSingle(ref, filename) {
    if (!ref?.current) return;
    await buildInvoicePdf(ref.current, filename);
  }

  async function downloadAll() {
    const elements = [
      { el: invoiceRef?.current },
      { el: cnRef.current },
      { el: finalRef.current },
      ...(hasReceipt ? [{ el: receiptRef.current }] : []),
    ].filter(e => e.el);
    await buildCombinedPdf(elements, `${invoice.invoiceNumber}-complete-package.pdf`);
  }

  const sections = [
    { key: "invoice", label: "Original Invoice",           icon: <FileText size={15} />,    color: "#6366f1", filename: `${invoice.invoiceNumber}-original.pdf`,  ref: invoiceRef },
    { key: "cn",      label: "Credit Note",                icon: <ReceiptText size={15} />, color: "#dc2626", filename: `${creditNote.creditNoteNumber}.pdf`,       ref: cnRef },
    { key: "final",   label: "Final Invoice (After Credit)",icon: <FileText size={15} />,   color: "#0ea5e9", filename: `${invoice.invoiceNumber}-final.pdf`,       ref: finalRef },
    ...(hasReceipt ? [{ key: "receipt", label: "Payment Receipt", icon: <CheckCircle size={15} />, color: "#16a34a", filename: `Receipt-${invoice.invoiceNumber}.pdf`, ref: receiptRef }] : []),
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 500, padding: 0, overflow: "hidden" }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: "1rem" }}>Download Documents</div>
            <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>
              {invoice.invoiceNumber} + {creditNote.creditNoteNumber}
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)" }}><X size={18} /></button>
        </div>

        <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>
            Individual Downloads
          </div>
          {sections.map(s => (
            <div key={s.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "var(--surface2)", borderRadius: 10, border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: `${s.color}18`, display: "flex", alignItems: "center", justifyContent: "center", color: s.color, flexShrink: 0 }}>
                  {s.icon}
                </div>
                <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{s.label}</span>
              </div>
              <button className="secondary-button" style={{ fontSize: "0.78rem", padding: "5px 12px", whiteSpace: "nowrap" }}
                onClick={() => downloadSingle(s.ref, s.filename)}>
                <Download size={13} /> PDF
              </button>
            </div>
          ))}

          <button className="primary-button" style={{ marginTop: 6, justifyContent: "center" }} onClick={downloadAll}>
            <Download size={15} /> Download All as Single PDF
          </button>
        </div>

        {/* Hidden print views (off-screen) */}
        <div style={{ position: "fixed", left: -9999, top: 0, pointerEvents: "none", zIndex: -1 }}>
          <CreditNotePrintView cn={creditNote} companyProfile={companyProfile} printRef={cnRef} />
          <FinalInvoicePrintView invoice={invoice} creditNote={creditNote} companyProfile={companyProfile} printRef={finalRef} />
          {hasReceipt && <ReceiptPrintView invoice={invoice} companyProfile={companyProfile} printRef={receiptRef} />}
        </div>
      </div>
    </div>
  );
}

