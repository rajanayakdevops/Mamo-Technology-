import { useEffect, useRef, useState } from "react";
import { amountInWords, calculateInvoiceTotals, formatMoney } from "../utils/invoice";
import { INVOICE_TYPES } from "../data/defaults";
import { getInvoicePaymentDetails } from "../utils/paymentDetails";
import PaymentDetailsRow from "./PaymentDetailsRow";

const PAGE_W = 794;
const B = "1px solid #bbb";

function fmtDate(iso) {
  if (!iso) return "";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function IdRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ marginBottom: 3 }}>
      <span style={{ fontWeight: 700, fontSize: 10 }}>{label}: </span>
      <span style={{ fontSize: 10 }}>{value}</span>
    </div>
  );
}
function MetaRow({ l1, v1, l2, v2 }) {
  return (
    <tr>
      <td style={{ ...S.mCell, width: "20%", fontWeight: 700, background: "#f5f5f5" }}>{l1}</td>
      <td style={{ ...S.mCell, width: "30%" }}>{v1 || ""}</td>
      <td style={{ ...S.mCell, width: "20%", fontWeight: 700, background: "#f5f5f5" }}>{l2 || ""}</td>
      <td style={{ ...S.mCell, width: "30%" }}>{v2 || ""}</td>
    </tr>
  );
}
/**
 * Returns a safe plain-text invoice title.
 * SECURITY: Never use dangerouslySetInnerHTML with user-supplied invoiceTitle —
 * it is an XSS vector. Always render as plain text.
 */
function getInvoiceTitle(invoice) {
  if (invoice.invoiceTitle) return String(invoice.invoiceTitle);
  const found = INVOICE_TYPES.find(t => t.value === invoice.invoiceSubtype);
  return found ? found.label : "Tax Invoice";
}
function buildHsnSummary(items, gstRate, taxType) {
  const map = {};
  items.forEach(item => {
    // Show SAC or HSN, whichever is provided
    const key = item.sac || item.hsn || "—";
    if (!map[key]) map[key] = { hsnSac: key, qty: 0, taxable: 0 };
    map[key].qty += Number(item.quantity || 0);
    map[key].taxable += item.taxable || 0;
  });
  return Object.values(map).map(row => {
    const rate = Number(gstRate || 0);
    const totalTax = Math.round((row.taxable * rate / 100) * 100) / 100;
    const half = Math.round((totalTax / 2) * 100) / 100;
    return {
      ...row,
      cgst: taxType === "INTRA_STATE" ? half : 0,
      sgst: taxType === "INTRA_STATE" ? (totalTax - half) : 0,
      igst: taxType !== "INTRA_STATE" ? totalTax : 0,
      totalTax,
    };
  });
}

export default function InvoicePreview({ invoice, companyProfile, invoiceRef, bankAccounts = [], staticMode = false }) {
  const totals = calculateInvoiceTotals(invoice);
  const payment = getInvoicePaymentDetails(invoice);
  const wrapRef = useRef(null);

  // Resolve which bank account to show: selected one from bankAccounts, else fall back to companyProfile fields
  const selectedBank = bankAccounts.find(a => a.id === invoice.selectedBankAccountId)
    || bankAccounts.find(a => a.isDefault)
    || null;
  const bank = selectedBank ? {
    beneficiary: selectedBank.beneficiary || companyProfile.name,
    bankName: selectedBank.bankName,
    accountNumber: selectedBank.accountNumber,
    ifsc: selectedBank.ifsc,
    branch: selectedBank.branch,
    bankAddress: selectedBank.bankAddress,
    pincode: selectedBank.pincode,
    swiftCode: selectedBank.swiftCode,
    city: selectedBank.city,
    state: selectedBank.state,
    country: selectedBank.country,
    iban: "",
  } : {
    beneficiary: companyProfile.name,
    bankName: companyProfile.bankName,
    accountNumber: companyProfile.accountNumber,
    ifsc: companyProfile.ifsc,
    branch: companyProfile.branch,
    bankAddress: companyProfile.bankAddress,
    pincode: companyProfile.pincode,
    swiftCode: companyProfile.swiftCode,
    city: companyProfile.city,
    state: companyProfile.state,
    country: companyProfile.country,
    iban: companyProfile.iban,
  };
  const pageRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (staticMode) return; // skip scaling in static/PDF mode
    function measure() {
      if (wrapRef.current && pageRef.current)
        setScale(wrapRef.current.offsetWidth / PAGE_W);
    }
    measure();
    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [invoice, companyProfile, staticMode]);

  const isPO = invoice.invoiceType === "po";
  const cur = invoice.currency || "INR";
  const title = getInvoiceTitle(invoice);
  const gstRate = Number(invoice.gstRate || 0);
  const hsnRows = buildHsnSummary(totals.items, gstRate, totals.taxType);
  const showDiscount = totals.totalDiscount > 0;

  // Determine which column to show: SAC, HSN, or HSN/SAC
  const hasSac = totals.items.some(item => item.sac);
  const hasHsn = totals.items.some(item => item.hsn);
  const codeColumnHeader = hasSac && !hasHsn ? "SAC" : !hasSac && hasHsn ? "HSN" : "HSN/SAC";

  return (
    <div className="preview-shell">
      <div ref={wrapRef} style={{ width: "100%", background: "#fff" }}>
        <div style={{ height: staticMode ? "auto" : (pageRef.current ? pageRef.current.scrollHeight * scale : "auto"), overflow: staticMode ? "visible" : "hidden" }}>
          <div style={{ width: PAGE_W, transformOrigin: "top left", transform: staticMode ? "none" : `scale(${scale})`, transformBox: "content-box" }}>
            <div ref={el => { pageRef.current = el; if (invoiceRef) invoiceRef.current = el; }} style={{ ...S.page, overflow: "visible" }}>

              {/* ── TITLE ── */}
              <div style={S.titleBlock}>
                {/* SECURITY: Render as plain text — never use dangerouslySetInnerHTML
                    with user-supplied content (XSS risk). title is already a safe string. */}
                <div style={S.titleMain}>{title}</div>
                {invoice.invoiceSubtitle && <div style={S.titleSub}>{invoice.invoiceSubtitle}</div>}
                {invoice.paymentStatus && invoice.showPaymentStatus !== false && (
                  <span style={{
                    display: "inline-block", marginTop: 4, padding: "2px 14px", borderRadius: 20,
                    fontSize: 9, fontWeight: 700,
                    background: invoice.paymentStatus === "Paid" ? "#dcfce7" : invoice.paymentStatus === "Unpaid" ? "#fee2e2" : "#fef9c3",
                    color: invoice.paymentStatus === "Paid" ? "#16a34a" : invoice.paymentStatus === "Unpaid" ? "#dc2626" : "#92400e",
                    border: `1px solid ${invoice.paymentStatus === "Paid" ? "#86efac" : invoice.paymentStatus === "Unpaid" ? "#fca5a5" : "#fde68a"}`
                  }}>{invoice.paymentStatus.toUpperCase()}</span>
                )}
                {/* Milestone badge — shown when invoice is linked to a project milestone */}
                {invoice.invoiceType === "milestone" && invoice.milestoneName && (
                  <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 4,
                      padding: "2px 10px", borderRadius: 20, fontSize: 9, fontWeight: 700,
                      background: "#ede9fe", color: "#7c3aed", border: "1px solid #c4b5fd",
                    }}>
                      ◆ MILESTONE INVOICE
                    </span>
                    {invoice.projectName && (
                      <span style={{ fontSize: 9, color: "#6b7280" }}>
                        {invoice.projectName} — {invoice.milestoneName}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* ── COMPANY | IDENTIFIERS ── */}
              <table style={S.tbl}><tbody><tr>
                <td style={{ ...S.td, width: "58%", padding: 0, verticalAlign: "top" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", padding: "10px 12px", gap: 12 }}>
                    {companyProfile.logo && <img src={companyProfile.logo} alt="logo" style={S.logo} />}
                    <div style={{ flex: 1 }}>
                      <div style={S.coName}>{companyProfile.name}</div>
                      {companyProfile.tagline && <div style={S.coTag}>{companyProfile.tagline}</div>}
                      <div style={{ height: 4 }} />
                      {companyProfile.addressLine1 && <div style={S.coAddr}>{companyProfile.addressLine1}</div>}
                      {companyProfile.addressLine2 && <div style={S.coAddr}>{companyProfile.addressLine2}</div>}
                      {companyProfile.state && <div style={S.coAddr}>State: {companyProfile.state}{companyProfile.stateCode ? ` (${companyProfile.stateCode})` : ""}</div>}
                      {companyProfile.country && <div style={S.coAddr}>Country: {companyProfile.country}</div>}
                      {companyProfile.phone && <div style={S.coAddr}>Ph: {companyProfile.phone}</div>}
                      {companyProfile.email && <div style={S.coAddr}>Email: {companyProfile.email}</div>}
                      {companyProfile.website && <div style={S.coAddr}>Web: {companyProfile.website}</div>}
                    </div>
                  </div>
                </td>
                <td style={{ ...S.td, verticalAlign: "top", padding: "10px 12px" }}>
                  <IdRow label="GSTIN" value={companyProfile.gst} />
                  <IdRow label="PAN" value={companyProfile.pan} />
                  <IdRow label="CIN" value={companyProfile.cin} />
                  <IdRow label="UDYAM" value={companyProfile.udyam} />
                  <IdRow label="IEC" value={companyProfile.iec} />
                  <IdRow label="LUT" value={companyProfile.lut} />
                  <IdRow label="LLP ID" value={companyProfile.llpId} />
                  {companyProfile.purposeCodes && (
                    <div style={{ marginTop: 4 }}>
                      <div style={{ fontWeight: 700, fontSize: 10 }}>Purpose Codes:</div>
                      <div style={{ fontSize: 10 }}>{companyProfile.purposeCodes}</div>
                    </div>
                  )}
                </td>
              </tr></tbody></table>

              {/* ── INVOICE META ── */}
              <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
                <MetaRow l1="Invoice No" v1={invoice.invoiceNumber} l2="Invoice Date" v2={fmtDate(invoice.invoiceDate)} />
                <MetaRow l1="Due Date" v1={fmtDate(invoice.dueDate)} l2="Payment Terms" v2={invoice.paymentTerms} />
                {invoice.placeOfSupply && (
                  <MetaRow
                    l1="Place of Supply"
                    v1={`${invoice.placeOfSupply}${invoice.placeOfSupplyCode ? ` (${invoice.placeOfSupplyCode})` : ""}`}
                    l2={invoice.countryOfSupply ? "Country of Supply" : (invoice.referenceNumber ? "Ref No" : "")}
                    v2={invoice.countryOfSupply || invoice.referenceNumber || ""}
                  />
                )}
                {isPO && invoice.poNumber && (
                  <MetaRow l1="PO Number" v1={invoice.poNumber} l2="PO Date" v2={fmtDate(invoice.poDate)} />
                )}
                {(invoice.ewayBillNumber || invoice.deliveryNote) && (
                  <MetaRow l1="E-Way Bill No" v1={invoice.ewayBillNumber || ""} l2="Delivery Note" v2={invoice.deliveryNote || ""} />
                )}
                {invoice.lutNumber && (
                  <MetaRow l1="LUT Number" v1={invoice.lutNumber} l2="" v2="" />
                )}
              </tbody></table>

              {/* ── BILL TO / SHIP TO ── */}
              <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
                <tr>
                  <td style={{ ...S.td, width: "50%", padding: "5px 10px", fontWeight: 700, fontSize: 11, background: "#f5f5f5" }}>Bill To</td>
                  <td style={{ ...S.td, padding: "5px 10px", fontWeight: 700, fontSize: 11, background: "#f5f5f5" }}>Ship To</td>
                </tr>
                <tr>
                  <td style={{ ...S.td, padding: "8px 10px", fontSize: 10, verticalAlign: "top" }}>
                    {invoice.buyer.companyName && <div style={{ fontWeight: 700, fontSize: 11 }}>{invoice.buyer.companyName}</div>}
                    {invoice.buyer.registrationId && <div><b>Company Reg.ID: </b>{invoice.buyer.registrationId}</div>}
                    {invoice.buyer.customerName && <div><b>Name: </b>{invoice.buyer.customerName}</div>}
                    {invoice.buyer.addressLine1 && <div><b>Address: </b>{invoice.buyer.addressLine1}</div>}
                    {invoice.buyer.state && <div><b>State: </b>{invoice.buyer.state}{invoice.buyer.stateCode ? ` (${invoice.buyer.stateCode})` : ""}</div>}
                    {invoice.buyer.country && <div><b>Country: </b>{invoice.buyer.country}</div>}
                    {invoice.buyer.taxId && <div><b>GSTIN/TAX ID: </b>{invoice.buyer.taxId}</div>}
                    {invoice.buyer.contactPerson && <div><b>Contact: </b>{invoice.buyer.contactPerson}</div>}
                    {invoice.buyer.phone && <div><b>Phone: </b>{invoice.buyer.phone}</div>}
                    {invoice.buyer.mobile && <div><b>Mobile: </b>{invoice.buyer.mobile}</div>}
                    {invoice.buyer.email && <div><b>Email: </b>{invoice.buyer.email}</div>}
                  </td>
                  <td style={{ ...S.td, padding: "8px 10px", fontSize: 10, verticalAlign: "top" }}>
                    {(() => {
                      const c = invoice.consignee.sameAsBuyer ? invoice.buyer : invoice.consignee;
                      return (
                        <>
                          {c.companyName && <div style={{ fontWeight: 700, fontSize: 11 }}>{c.companyName}</div>}
                          {c.registrationId && <div><b>Company Reg.ID: </b>{c.registrationId}</div>}
                          {c.customerName && <div><b>Name: </b>{c.customerName}</div>}
                          {c.addressLine1 && <div><b>Address: </b>{c.addressLine1}</div>}
                          {c.state && <div><b>State: </b>{c.state}{c.stateCode ? ` (${c.stateCode})` : ""}</div>}
                          {c.country && <div><b>Country: </b>{c.country}</div>}
                          {c.taxId && <div><b>GSTIN/TAX ID: </b>{c.taxId}</div>}
                          {c.contactPerson && <div><b>Contact: </b>{c.contactPerson}</div>}
                          {c.phone && <div><b>Phone: </b>{c.phone}</div>}
                          {c.mobile && <div><b>Mobile: </b>{c.mobile}</div>}
                          {c.email && <div><b>Email: </b>{c.email}</div>}
                        </>
                      );
                    })()}
                  </td>
                </tr>
              </tbody></table>

              {/* ── LINE ITEMS TABLE ── */}
              <table style={{ ...S.tbl, borderTop: "none" }}>
                <thead>
                  <tr style={{ background: "#1e293b" }}>
                    <th style={{ ...S.th, width: "5%", textAlign: "center" }}>SI.No</th>
                    <th style={{ ...S.th, width: "35%", textAlign: "left", paddingLeft: 8 }}>Description</th>
                    <th style={{ ...S.th, width: "9%", textAlign: "center" }}>{codeColumnHeader}</th>
                    <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Qty</th>
                    <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Unit</th>
                    <th style={{ ...S.th, width: "12%", textAlign: "right", paddingRight: 6 }}>Rate ({cur})</th>
                    {showDiscount && <th style={{ ...S.th, width: "9%", textAlign: "right", paddingRight: 6 }}>Disc.</th>}
                    <th style={{ ...S.th, width: "12%", textAlign: "right", paddingRight: 6 }}>Taxable</th>
                    <th style={{ ...S.th, width: "12%", textAlign: "right", paddingRight: 6 }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {totals.items.map((item, i) => {
                    const taxAmt = Math.round((item.taxable * gstRate / 100) * 100) / 100;
                    const lineTotal = item.taxable + taxAmt;
                    return (
                      <tr key={item.id} style={{ background: i % 2 === 0 ? "#fff" : "#f9fafb" }}>
                        <td style={{ ...S.td, textAlign: "center", verticalAlign: "middle" }}>{i + 1}</td>
                        <td style={{ ...S.td, verticalAlign: "top", paddingLeft: 8 }}>
                          {item.description && <div style={{ fontWeight: 600 }}>{item.description}</div>}
                          {item.details && <div style={{ fontSize: 9, color: "#555", marginTop: 2 }}>{item.details}</div>}
                        </td>
                        <td style={{ ...S.td, textAlign: "center", verticalAlign: "middle" }}>{item.sac || item.hsn || "—"}</td>
                        <td style={{ ...S.td, textAlign: "center", verticalAlign: "middle" }}>{item.quantity}</td>
                        <td style={{ ...S.td, textAlign: "center", verticalAlign: "middle" }}>{item.unit || "Svc"}</td>
                        <td style={{ ...S.td, textAlign: "right", verticalAlign: "middle", paddingRight: 6 }}>{formatMoney(item.rateInr, cur)}</td>
                        {showDiscount && (
                          <td style={{ ...S.td, textAlign: "right", verticalAlign: "middle", paddingRight: 6 }}>
                            {item.discount > 0 ? formatMoney(item.discount, cur) : "—"}
                          </td>
                        )}
                        <td style={{ ...S.td, textAlign: "right", verticalAlign: "middle", paddingRight: 6 }}>{formatMoney(item.taxable, cur)}</td>
                        <td style={{ ...S.td, textAlign: "right", verticalAlign: "middle", paddingRight: 6, fontWeight: 600 }}>{formatMoney(lineTotal, cur)}</td>
                      </tr>
                    );
                  })}
                  {totals.items.length < 2 && Array.from({ length: 2 - totals.items.length }).map((_, i) => (
                    <tr key={`e${i}`}>
                      {Array.from({ length: showDiscount ? 9 : 8 }).map((_, j) => (
                        <td key={j} style={{ ...S.td, height: 24 }} />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* ── HSN TAX SUMMARY ── */}
              {gstRate > 0 && hsnRows.length > 0 && (
                <table style={{ ...S.tbl, borderTop: "none" }}>
                  <thead>
                    <tr style={{ background: "#1e293b" }}>
                      <th style={{ ...S.th, textAlign: "center" }}>{codeColumnHeader}</th>
                      <th style={{ ...S.th, textAlign: "center" }}>Qty</th>
                      <th style={{ ...S.th, textAlign: "right", paddingRight: 6 }}>Taxable Value</th>
                      {totals.taxType === "INTRA_STATE" ? (
                        <>
                          <th style={{ ...S.th, textAlign: "right", paddingRight: 6 }}>CGST ({gstRate / 2}%)</th>
                          <th style={{ ...S.th, textAlign: "right", paddingRight: 6 }}>SGST ({gstRate / 2}%)</th>
                        </>
                      ) : (
                        <th style={{ ...S.th, textAlign: "right", paddingRight: 6 }}>IGST ({gstRate}%)</th>
                      )}
                      <th style={{ ...S.th, textAlign: "right", paddingRight: 6 }}>Total Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hsnRows.map((row, i) => (
                      <tr key={i}>
                        <td style={{ ...S.td, textAlign: "center" }}>{row.hsnSac}</td>
                        <td style={{ ...S.td, textAlign: "center" }}>{row.qty}</td>
                        <td style={{ ...S.td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.taxable, cur)}</td>
                        {totals.taxType === "INTRA_STATE" ? (
                          <>
                            <td style={{ ...S.td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.cgst, cur)}</td>
                            <td style={{ ...S.td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.sgst, cur)}</td>
                          </>
                        ) : (
                          <td style={{ ...S.td, textAlign: "right", paddingRight: 6 }}>{formatMoney(row.igst, cur)}</td>
                        )}
                        <td style={{ ...S.td, textAlign: "right", paddingRight: 6, fontWeight: 700 }}>{formatMoney(row.totalTax, cur)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* ── TOTALS ── */}
              <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
                <tr>
                  {/* Left: amount in words + payment info */}
                  <td style={{ ...S.td, width: "55%", verticalAlign: "top", padding: "10px 12px" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>Amount in Words:</div>
                    <div style={{ fontSize: 10, fontStyle: "italic", lineHeight: 1.5 }}>{amountInWords(totals.totalInr, cur)}</div>
                    <div style={{ marginTop: 10, fontSize: 10 }}>
                      {invoice.paymentMode && <div><b>Payment Mode: </b>{invoice.paymentMode}</div>}
                      {invoice.paymentTerms && <div><b>Payment Terms: </b>{invoice.paymentTerms}</div>}
                      {invoice.paymentStatus && invoice.showPaymentStatus !== false && <div><b>Status: </b>{invoice.paymentStatus}</div>}
                    </div>
                  </td>
                  {/* Right: totals breakdown */}
                  <td style={{ ...S.td, verticalAlign: "top", padding: 0 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
                      <TRow label="Subtotal" value={formatMoney(totals.subtotalInr, cur)} />
                      {showDiscount && <TRow label="Total Discount" value={`- ${formatMoney(totals.totalDiscount, cur)}`} />}
                      <TRow label="Taxable Amount" value={formatMoney(totals.taxableTotal, cur)} />
                      {totals.taxType === "INTRA_STATE" ? (
                        <>
                          <TRow label={`CGST (${gstRate / 2}%)`} value={formatMoney(totals.cgstInr, cur)} />
                          <TRow label={`SGST (${gstRate / 2}%)`} value={formatMoney(totals.sgstInr, cur)} />
                        </>
                      ) : (
                        <TRow label={`IGST (${gstRate}%)`} value={formatMoney(totals.igstInr, cur)} />
                      )}
                      {totals.additionalCharges > 0 && (
                        <TRow label={invoice.additionalChargesLabel || "Additional Charges"} value={formatMoney(totals.additionalCharges, cur)} />
                      )}
                      {totals.roundOff !== 0 && <TRow label="Round Off" value={formatMoney(totals.roundOff, cur)} />}
                      <TRow label="Grand Total" value={formatMoney(totals.totalInr, cur)} bold accent />
                    </tbody></table>
                  </td>
                </tr>
              </tbody></table>

              {/* ── BANK DETAILS ── */}
              <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
                <tr>
                  <td style={{ ...S.td, padding: "8px 12px", fontSize: 10, lineHeight: 1.7 }}>
                    <b>Bank Details: </b>
                    <b>Beneficiary:</b> {bank.beneficiary}
                    {bank.bankName && <> | <b>Bank:</b> {bank.bankName}</>}
                    {bank.accountNumber && <> | <b>A/C No:</b> {bank.accountNumber}</>}
                    {bank.ifsc && <> | <b>IFSC:</b> {bank.ifsc}</>}
                    {bank.branch && <> | <b>Branch:</b> {bank.branch}</>}
                    {bank.bankAddress && <> | <b>Bank Address:</b> {bank.bankAddress}</>}
                    {bank.pincode && <> | <b>Pincode:</b> {bank.pincode}</>}
                    {bank.swiftCode && <> | <b>SWIFT:</b> {bank.swiftCode}</>}
                    {bank.iban && <> | <b>IBAN:</b> {bank.iban}</>}
                    {bank.city && <> | <b>City:</b> {bank.city}</>}
                    {bank.state && <>, <b>State:</b> {bank.state}</>}
                    {bank.country && <> <b>Country:</b> {bank.country}</>}
                  </td>
                  {invoice.showQr && companyProfile.qrCode && (
                    <td style={{ ...S.td, width: 90, textAlign: "center", verticalAlign: "middle" }}>
                      <img src={companyProfile.qrCode} alt="QR" style={{ width: 72, height: 72, objectFit: "contain" }} />
                    </td>
                  )}
                </tr>
              </tbody></table>

              {/* ── INDIA GST E-INVOICE IRN BLOCK ── */}
              {invoice.eInvoice?.irn && invoice.eInvoice?.status !== "Cancelled" && (
                <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
                  <tr>
                    <td style={{ ...S.td, padding: "8px 12px", fontSize: 10, verticalAlign: "middle" }}>
                      <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 4, color: "#1e293b" }}>GST E-Invoice Details</div>
                      <div><b>IRN: </b><span style={{ fontFamily: "monospace", fontSize: 9, wordBreak: "break-all" }}>{invoice.eInvoice.irn}</span></div>
                      {invoice.eInvoice.ackNo && <div style={{ marginTop: 2 }}><b>Ack No: </b>{invoice.eInvoice.ackNo}</div>}
                      {invoice.eInvoice.ackDt && <div style={{ marginTop: 2 }}><b>Ack Date: </b>{invoice.eInvoice.ackDt}</div>}
                    </td>
                    {invoice.eInvoice.signedQrCode && (
                      <td style={{ ...S.td, width: 90, textAlign: "center", verticalAlign: "middle" }}>
                        <img
                          src={`data:image/png;base64,${invoice.eInvoice.signedQrCode}`}
                          alt="GST e-Invoice QR"
                          style={{ width: 80, height: 80, objectFit: "contain" }}
                        />
                        <div style={{ fontSize: 8, color: "#666", marginTop: 2 }}>Govt. Signed QR</div>
                      </td>
                    )}
                  </tr>
                </tbody></table>
              )}

              {/* ── DECLARATION, PAYMENT DETAILS & NOTES ── */}
              {(invoice.declaration || payment.details || payment.notes) && (
                <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
                  {invoice.declaration && (
                    <tr><td style={{ ...S.td, padding: "7px 12px", fontSize: 10, lineHeight: 1.6 }}>
                      <b>Declaration: </b><span style={{ fontStyle: "italic" }}>{invoice.declaration}</span>
                    </td></tr>
                  )}
                  <PaymentDetailsRow details={payment.details} tdStyle={S.td} />
                  {payment.notes && (
                    <tr><td style={{ ...S.td, padding: "7px 12px", fontSize: 10, whiteSpace: "pre-line" }}>
                      <b>Notes: </b>{payment.notes}
                    </td></tr>
                  )}
                </tbody></table>
              )}

              {/* ── SIGNATURE ── */}
              <table style={{ ...S.tbl, borderTop: "none" }}><tbody>
                <tr>
                  <td style={{ ...S.td, width: "50%", padding: "10px 12px 10px", fontSize: 10, verticalAlign: "top" }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>Customer Acknowledgement</div>
                    <div style={{ color: "#888", fontSize: 9 }}>Received goods/services in good condition</div>
                    <div style={{ marginTop: 44, borderTop: "1px solid #aaa", paddingTop: 4, fontSize: 9, color: "#666" }}>Signature &amp; Stamp</div>
                  </td>
                  <td style={{ ...S.td, padding: "10px 12px 10px", fontSize: 10, verticalAlign: "top", textAlign: "right" }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>For {companyProfile.name}</div>
                    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-end", gap: 8, margin: "6px 0" }}>
                      {companyProfile.stampImage && (
                        <img src={companyProfile.stampImage} alt="Stamp"
                          style={{ height: 70, maxWidth: 100, objectFit: "contain", opacity: 0.85 }} />
                      )}
                      {companyProfile.signatureImage ? (
                        <img src={companyProfile.signatureImage} alt="Signature"
                          style={{ height: 60, maxWidth: 180, objectFit: "contain" }} />
                      ) : (
                        <div style={{ height: 60 }} />
                      )}
                    </div>
                    <div style={{ borderTop: "1px solid #aaa", paddingTop: 4, fontSize: 9, color: "#444", fontWeight: 600 }}>
                      {companyProfile.signatory || "Authorised Signatory"}
                    </div>
                  </td>
                </tr>
              </tbody></table>

              {/* ── FOOTER ── */}
              <div style={S.footerBlock}>
                <div style={S.footerLine}>This is a computer-generated invoice. No signature required.</div>
                <div style={S.footerLine}>Thank you for your business.</div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TRow({ label, value, bold, accent }) {
  return (
    <tr style={{ background: accent ? "#1e293b" : "transparent" }}>
      <td style={{ padding: "5px 10px", fontSize: 10, fontWeight: bold ? 700 : 400, color: accent ? "#fff" : "inherit", borderBottom: "1px solid #e5e7eb" }}>{label}</td>
      <td style={{ padding: "5px 10px", fontSize: 10, fontWeight: bold ? 700 : 400, textAlign: "right", color: accent ? "#fff" : "inherit", borderBottom: "1px solid #e5e7eb" }}>{value}</td>
    </tr>
  );
}

const S = {
  page: {
    width: 794, background: "#fff",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 10, color: "#111",
    padding: "12px 16px", boxSizing: "border-box",
  },
  titleBlock: { textAlign: "right", marginBottom: 10 },
  titleMain: { fontWeight: 700, fontSize: 14, color: "#c0392b", letterSpacing: "0.02em" },
  titleSub: { fontSize: 11, color: "#c0392b", fontWeight: 600, marginTop: 2 },
  tbl: { width: "100%", borderCollapse: "collapse", border: B },
  td: { border: B, padding: "6px 8px", verticalAlign: "top", fontSize: 10 },
  th: { border: B, padding: "6px 7px", fontWeight: 700, fontSize: 10, verticalAlign: "middle", color: "#fff" },
  mCell: { border: B, padding: "6px 10px", fontSize: 10, verticalAlign: "middle" },
  logo: { maxWidth: 100, maxHeight: 80, objectFit: "contain", display: "block", flexShrink: 0 },
  coName: { fontWeight: 700, fontSize: 13 },
  coTag: { fontSize: 10, color: "#555" },
  coAddr: { fontSize: 10, lineHeight: 1.6 },
  footerBlock: { textAlign: "center", marginTop: 10, paddingTop: 8, borderTop: "1px solid #ddd" },
  footerLine: { fontSize: 9, color: "#666", marginBottom: 2 },
};
