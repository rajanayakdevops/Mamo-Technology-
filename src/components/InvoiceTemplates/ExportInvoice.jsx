// export default function ExportInvoice({ invoice, companyProfile, invoiceRef, bankAccounts }) {
//   return <div ref={invoiceRef}>Hello — ExportInvoice</div>;
// }


import { useEffect, useRef, useState } from "react";
import { amountInWords, calculateInvoiceTotals, formatMoney } from "../../utils/invoice";
import { INVOICE_TYPES } from "../../data/defaults";
import { getInvoicePaymentDetails } from "../../utils/paymentDetails";
import PaymentDetailsRow from "../PaymentDetailsRow";

/* ════════════════════════════════════════════════════════════════════
   EXPORT / INTERNATIONAL INVOICE TEMPLATE
   Built for cross-border billing, where the compliance data matters:
   - Dark side panel: exporter details, registration IDs (GSTIN, PAN, CIN,
     UDYAM, IEC, LUT, LLP ID, Purpose Codes) and international bank details
     (SWIFT, IBAN, bank address, pincode, QR)
   - Main area: title, currency note, key-facts grid (country / place of supply,
     LUT number, ref no …), Bill To / Ship To, items, tax summary, totals,
     declaration, signatures
   - Amounts always shown with the invoice currency
   Every field from the original template is preserved.
   ════════════════════════════════════════════════════════════════════ */

const PAGE_W = 794;
const SIDE_W = 196;

const C = {
  navy: "#0b2545",
  navyDeep: "#081a33",
  teal: "#0e8fa3",
  tealSoft: "#e6f4f7",
  sideText: "#e2e8f0",
  sideMuted: "#8fa3bf",
  sideLine: "rgba(255,255,255,0.14)",
  ink: "#0f172a",
  text: "#1e293b",
  muted: "#64748b",
  faint: "#94a3b8",
  line: "#cbd5e1",
  lineSoft: "#e2e8f0",
  tint: "#f4f7fb",
};

/* ───────────────────────── helpers ───────────────────────── */

function fmtDate(iso) {
  if (!iso) return "";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Returns a safe plain-text invoice title.
 * SECURITY: Never use dangerouslySetInnerHTML with user-supplied invoiceTitle —
 * it is an XSS vector. Always render as plain text.
 */
function getInvoiceTitle(invoice) {
  if (invoice.invoiceTitle) return String(invoice.invoiceTitle);
  const found = INVOICE_TYPES.find((t) => t.value === invoice.invoiceSubtype);
  return found ? found.label : "Tax Invoice";
}

function buildHsnSummary(items, gstRate, taxType) {
  const map = {};
  items.forEach((item) => {
    // Show SAC or HSN, whichever is provided
    const key = item.sac || item.hsn || "—";
    if (!map[key]) map[key] = { hsnSac: key, qty: 0, taxable: 0 };
    map[key].qty += Number(item.quantity || 0);
    map[key].taxable += item.taxable || 0;
  });
  return Object.values(map).map((row) => {
    const rate = Number(gstRate || 0);
    const totalTax = Math.round(((row.taxable * rate) / 100) * 100) / 100;
    const half = Math.round((totalTax / 2) * 100) / 100;
    return {
      ...row,
      cgst: taxType === "INTRA_STATE" ? half : 0,
      sgst: taxType === "INTRA_STATE" ? totalTax - half : 0,
      igst: taxType !== "INTRA_STATE" ? totalTax : 0,
      totalTax,
    };
  });
}

/* ───────────────────────── small components ───────────────────────── */

/** Section heading inside the dark side panel */
function SideHead({ children }) {
  return <div style={S.sideHead}>{children}</div>;
}

/** Stacked label / value inside the side panel */
function SideItem({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={S.sideKey}>{label}</div>
      <div style={S.sideVal}>{value}</div>
    </div>
  );
}

/** Section heading in the main area */
function Head({ children, style }) {
  return <div style={{ ...S.head, ...style }}>{children}</div>;
}

/** Cell of the key-facts grid */
function MetaCell({ label, value, strong }) {
  return (
    <div style={{ ...S.metaCell, ...(strong ? { background: C.tealSoft } : null) }}>
      {label && <div style={S.metaLabel}>{label}</div>}
      {value && <div style={{ ...S.metaValue, ...(strong ? { color: C.teal } : null) }}>{value}</div>}
    </div>
  );
}

/** Bill-To / Ship-To column */
function Party({ title, p }) {
  if (!p) return <div style={{ flex: 1 }} />;
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <Head>{title}</Head>
      {p.companyName && <div style={S.partyName}>{p.companyName}</div>}
      {p.registrationId && <div style={S.partyLine}><span style={S.partyKey}>Company Reg.ID: </span>{p.registrationId}</div>}
      {p.customerName && <div style={S.partyLine}><span style={S.partyKey}>Name: </span>{p.customerName}</div>}
      {p.addressLine1 && <div style={S.partyLine}><span style={S.partyKey}>Address: </span>{p.addressLine1}</div>}
      {p.state && (
        <div style={S.partyLine}>
          <span style={S.partyKey}>State: </span>
          {p.state}
          {p.stateCode ? ` (${p.stateCode})` : ""}
        </div>
      )}
      {p.country && <div style={S.partyLine}><span style={S.partyKey}>Country: </span><b>{p.country}</b></div>}
      {p.taxId && <div style={S.partyLine}><span style={S.partyKey}>GSTIN/TAX ID: </span>{p.taxId}</div>}
      {p.contactPerson && <div style={S.partyLine}><span style={S.partyKey}>Contact: </span>{p.contactPerson}</div>}
      {p.phone && <div style={S.partyLine}><span style={S.partyKey}>Phone: </span>{p.phone}</div>}
      {p.mobile && <div style={S.partyLine}><span style={S.partyKey}>Mobile: </span>{p.mobile}</div>}
      {p.email && <div style={S.partyLine}><span style={S.partyKey}>Email: </span>{p.email}</div>}
    </div>
  );
}

/** Row inside the totals block */
function TRow({ label, value }) {
  return (
    <div style={S.tRow}>
      <span style={{ color: C.muted }}>{label}</span>
      <span style={{ fontVariantNumeric: "tabular-nums", color: C.ink, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

/* ───────────────────────── main component ───────────────────────── */

export default function InvoicePreview({
  invoice,
  companyProfile,
  invoiceRef,
  bankAccounts = [],
  staticMode = false,
}) {
  const totals = calculateInvoiceTotals(invoice);
  const payment = getInvoicePaymentDetails(invoice);
  const wrapRef = useRef(null);
  const pageRef = useRef(null);
  const [scale, setScale] = useState(1);

  // Resolve which bank account to show: selected one, else default, else companyProfile fields
  const selectedBank =
    bankAccounts.find((a) => a.id === invoice.selectedBankAccountId) ||
    bankAccounts.find((a) => a.isDefault) ||
    null;

  const bank = selectedBank
    ? {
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
      }
    : {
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

  const bankLocation = [bank.city, bank.state, bank.country].filter(Boolean).join(", ");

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
  const isMilestone = invoice.invoiceType === "milestone" && invoice.milestoneName;
  const cur = invoice.currency || "INR";
  const title = getInvoiceTitle(invoice);
  const gstRate = Number(invoice.gstRate || 0);
  const hsnRows = buildHsnSummary(totals.items, gstRate, totals.taxType);
  const showDiscount = totals.totalDiscount > 0;
  const intra = totals.taxType === "INTRA_STATE";

  // Which code column to show: SAC, HSN, or HSN/SAC
  const hasSac = totals.items.some((item) => item.sac);
  const hasHsn = totals.items.some((item) => item.hsn);
  const codeColumnHeader = hasSac && !hasHsn ? "SAC" : !hasSac && hasHsn ? "HSN" : "HSN/SAC";

  const consignee = invoice.consignee?.sameAsBuyer ? invoice.buyer : invoice.consignee;

  // Payment-status pill colours
  const statusTheme =
    invoice.paymentStatus === "Paid"
      ? { bg: "#dcfce7", fg: "#15803d", bd: "#86efac" }
      : invoice.paymentStatus === "Unpaid"
      ? { bg: "#fee2e2", fg: "#b91c1c", bd: "#fca5a5" }
      : { bg: "#fef9c3", fg: "#92400e", bd: "#fde68a" };

  const showStatus = invoice.paymentStatus && invoice.showPaymentStatus !== false;

  const hasIdentifiers =
    companyProfile.gst ||
    companyProfile.pan ||
    companyProfile.cin ||
    companyProfile.udyam ||
    companyProfile.iec ||
    companyProfile.lut ||
    companyProfile.llpId ||
    companyProfile.purposeCodes;

  const hasBank =
    bank.beneficiary ||
    bank.bankName ||
    bank.accountNumber ||
    bank.ifsc ||
    bank.branch ||
    bank.bankAddress ||
    bank.pincode ||
    bank.swiftCode ||
    bank.iban ||
    bankLocation;

  /* Key-facts grid (2 columns) — every invoice meta field */
  const metaCells = [
    ["Invoice No", invoice.invoiceNumber, false],
    ["Invoice Date", fmtDate(invoice.invoiceDate), false],
    ["Due Date", fmtDate(invoice.dueDate), false],
    ["Payment Terms", invoice.paymentTerms, false],
    ["Country of Supply", invoice.countryOfSupply, true],
    [
      "Place of Supply",
      invoice.placeOfSupply
        ? `${invoice.placeOfSupply}${invoice.placeOfSupplyCode ? ` (${invoice.placeOfSupplyCode})` : ""}`
        : "",
      false,
    ],
    ["LUT Number", invoice.lutNumber, true],
    ["Ref No", invoice.referenceNumber, false],
    ["PO Number", isPO ? invoice.poNumber : "", false],
    ["PO Date", isPO && invoice.poNumber ? fmtDate(invoice.poDate) : "", false],
    ["E-Way Bill No", invoice.ewayBillNumber, false],
    ["Delivery Note", invoice.deliveryNote, false],
  ].filter(([, v]) => v);
  while (metaCells.length % 2 !== 0) metaCells.push(["", "", false]);

  const hasTerms = invoice.declaration || payment.details || payment.notes;

  return (
    <div className="preview-shell">
      <div ref={wrapRef} style={{ width: "100%", background: "#fff" }}>
        <div
          style={{
            height: staticMode ? "auto" : pageRef.current ? pageRef.current.scrollHeight * scale : "auto",
            overflow: staticMode ? "visible" : "hidden",
          }}
        >
          <div
            style={{
              width: PAGE_W,
              transformOrigin: "top left",
              transform: staticMode ? "none" : `scale(${scale})`,
              transformBox: "content-box",
            }}
          >
            <div
              ref={(el) => {
                pageRef.current = el;
                if (invoiceRef) invoiceRef.current = el;
              }}
              style={{ ...S.page, overflow: "visible" }}
            >
              {/* ═════════════════ SIDE PANEL ═════════════════ */}
              <div style={S.side}>
                {companyProfile.logo && (
                  <div style={S.logoBox}>
                    <img src={companyProfile.logo} alt="logo" style={S.logo} />
                  </div>
                )}
                <div style={S.coName}>{companyProfile.name}</div>
                {companyProfile.tagline && <div style={S.coTag}>{companyProfile.tagline}</div>}

                {/* exporter / seller */}
                <SideHead>Exporter</SideHead>
                <div style={S.sideText}>
                  {companyProfile.addressLine1 && <div>{companyProfile.addressLine1}</div>}
                  {companyProfile.addressLine2 && <div>{companyProfile.addressLine2}</div>}
                  {companyProfile.state && (
                    <div>
                      State: {companyProfile.state}
                      {companyProfile.stateCode ? ` (${companyProfile.stateCode})` : ""}
                    </div>
                  )}
                  {companyProfile.country && <div>Country: {companyProfile.country}</div>}
                  {companyProfile.phone && <div style={{ marginTop: 4 }}>Ph: {companyProfile.phone}</div>}
                  {companyProfile.email && <div>Email: {companyProfile.email}</div>}
                  {companyProfile.website && <div>Web: {companyProfile.website}</div>}
                </div>

                {/* registrations */}
                {hasIdentifiers && (
                  <>
                    <SideHead>Registrations</SideHead>
                    <SideItem label="GSTIN" value={companyProfile.gst} />
                    <SideItem label="IEC" value={companyProfile.iec} />
                    <SideItem label="LUT" value={companyProfile.lut} />
                    <SideItem label="PAN" value={companyProfile.pan} />
                    <SideItem label="CIN" value={companyProfile.cin} />
                    <SideItem label="UDYAM" value={companyProfile.udyam} />
                    <SideItem label="LLP ID" value={companyProfile.llpId} />
                    <SideItem label="Purpose Codes" value={companyProfile.purposeCodes} />
                  </>
                )}

                {/* bank */}
                {hasBank && (
                  <>
                    <SideHead>Bank Details</SideHead>
                    <SideItem label="Beneficiary" value={bank.beneficiary} />
                    <SideItem label="Bank" value={bank.bankName} />
                    <SideItem label="A/C No" value={bank.accountNumber} />
                    <SideItem label="SWIFT" value={bank.swiftCode} />
                    <SideItem label="IBAN" value={bank.iban} />
                    <SideItem label="IFSC" value={bank.ifsc} />
                    <SideItem label="Branch" value={bank.branch} />
                    <SideItem label="Bank Address" value={bank.bankAddress} />
                    <SideItem label="Pincode" value={bank.pincode} />
                    <SideItem label="City / State / Country" value={bankLocation} />
                  </>
                )}

                {invoice.showQr && companyProfile.qrCode && (
                  <div style={{ marginTop: 6 }}>
                    <div style={S.qrBox}>
                      <img src={companyProfile.qrCode} alt="QR" style={{ width: 84, height: 84, objectFit: "contain", display: "block" }} />
                    </div>
                    <div style={{ fontSize: 8, color: C.sideMuted, marginTop: 4, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                      Scan to pay
                    </div>
                  </div>
                )}

                <div style={{ flex: 1 }} />
                <div style={S.sideFoot}>This is a computer-generated invoice. No signature required.</div>
              </div>

              {/* ═════════════════ MAIN AREA ═════════════════ */}
              <div style={S.main}>
                {/* title row */}
                <div style={S.titleRow}>
                  <div style={{ minWidth: 0 }}>
                    {/* SECURITY: plain text only — never dangerouslySetInnerHTML for user content */}
                    <div style={S.titleMain}>{title}</div>
                    {invoice.invoiceSubtitle && <div style={S.titleSub}>{invoice.invoiceSubtitle}</div>}
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    {showStatus && (
                      <span
                        style={{
                          ...S.pill,
                          background: statusTheme.bg,
                          color: statusTheme.fg,
                          border: `1px solid ${statusTheme.bd}`,
                        }}
                      >
                        {String(invoice.paymentStatus).toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>

                {/* milestone badge — only when linked to a project milestone */}
                {isMilestone && (
                  <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={S.milestoneTag}>◆ MILESTONE INVOICE</span>
                    {invoice.projectName && (
                      <span style={{ fontSize: 9.5, color: C.muted }}>
                        {invoice.projectName} — {invoice.milestoneName}
                      </span>
                    )}
                  </div>
                )}

                {/* currency note */}
                <div style={S.currencyNote}>
                  <span style={{ color: C.muted }}>All amounts are in</span>
                  <span style={S.currencyChip}>{cur}</span>
                </div>

                {/* key facts */}
                <div style={S.metaGrid}>
                  {metaCells.map(([label, value, strong], i) => (
                    <MetaCell key={i} label={label} value={value} strong={strong} />
                  ))}
                </div>

                {/* parties */}
                <div style={S.parties}>
                  <Party title="Bill To" p={invoice.buyer} />
                  <Party title="Ship To" p={consignee} />
                </div>

                {/* line items */}
                <table style={S.tbl}>
                  <thead>
                    <tr>
                      <th style={{ ...S.th, width: "5%", textAlign: "center" }}>SI.No</th>
                      <th style={{ ...S.th, width: showDiscount ? "24%" : "30%", textAlign: "left", paddingLeft: 6 }}>Description</th>
                      <th style={{ ...S.th, width: "9%", textAlign: "center" }}>{codeColumnHeader}</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Qty</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Unit</th>
                      <th style={{ ...S.th, width: showDiscount ? "13%" : "14%", textAlign: "right" }}>Rate ({cur})</th>
                      {showDiscount && <th style={{ ...S.th, width: "10%", textAlign: "right" }}>Disc.</th>}
                      <th style={{ ...S.th, width: showDiscount ? "13%" : "15%", textAlign: "right" }}>Taxable</th>
                      <th style={{ ...S.th, width: showDiscount ? "14%" : "15%", textAlign: "right", paddingRight: 6 }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.items.map((item, i) => {
                      const taxAmt = Math.round(((item.taxable * gstRate) / 100) * 100) / 100;
                      const lineTotal = item.taxable + taxAmt;
                      return (
                        <tr key={item.id} style={{ background: i % 2 === 0 ? "#fff" : C.tint }}>
                          <td style={{ ...S.td, textAlign: "center", color: C.muted }}>{i + 1}</td>
                          <td style={{ ...S.td, paddingLeft: 6 }}>
                            {item.description && <div style={{ fontWeight: 700, color: C.ink }}>{item.description}</div>}
                            {item.details && <div style={{ fontSize: 8.5, color: C.muted, marginTop: 2, lineHeight: 1.45 }}>{item.details}</div>}
                          </td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.sac || item.hsn || "—"}</td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.quantity}</td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.unit || "Svc"}</td>
                          <td style={{ ...S.td, ...S.num }}>{formatMoney(item.rateInr, cur)}</td>
                          {showDiscount && (
                            <td style={{ ...S.td, ...S.num }}>{item.discount > 0 ? formatMoney(item.discount, cur) : "—"}</td>
                          )}
                          <td style={{ ...S.td, ...S.num }}>{formatMoney(item.taxable, cur)}</td>
                          <td style={{ ...S.td, ...S.num, paddingRight: 6, fontWeight: 700, color: C.ink }}>{formatMoney(lineTotal, cur)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div style={{ height: 2, background: C.navy }} />

                {/* HSN / SAC tax summary */}
                {gstRate > 0 && hsnRows.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <Head>Tax Summary</Head>
                    <table style={S.tbl}>
                      <thead>
                        <tr>
                          <th style={{ ...S.thSoft, textAlign: "center" }}>{codeColumnHeader}</th>
                          <th style={{ ...S.thSoft, textAlign: "center" }}>Qty</th>
                          <th style={{ ...S.thSoft, textAlign: "right" }}>Taxable Value</th>
                          {intra ? (
                            <>
                              <th style={{ ...S.thSoft, textAlign: "right" }}>CGST ({gstRate / 2}%)</th>
                              <th style={{ ...S.thSoft, textAlign: "right" }}>SGST ({gstRate / 2}%)</th>
                            </>
                          ) : (
                            <th style={{ ...S.thSoft, textAlign: "right" }}>IGST ({gstRate}%)</th>
                          )}
                          <th style={{ ...S.thSoft, textAlign: "right", paddingRight: 6 }}>Total Tax</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hsnRows.map((row, i) => (
                          <tr key={i}>
                            <td style={{ ...S.tdSoft, textAlign: "center" }}>{row.hsnSac}</td>
                            <td style={{ ...S.tdSoft, textAlign: "center" }}>{row.qty}</td>
                            <td style={{ ...S.tdSoft, ...S.num }}>{formatMoney(row.taxable, cur)}</td>
                            {intra ? (
                              <>
                                <td style={{ ...S.tdSoft, ...S.num }}>{formatMoney(row.cgst, cur)}</td>
                                <td style={{ ...S.tdSoft, ...S.num }}>{formatMoney(row.sgst, cur)}</td>
                              </>
                            ) : (
                              <td style={{ ...S.tdSoft, ...S.num }}>{formatMoney(row.igst, cur)}</td>
                            )}
                            <td style={{ ...S.tdSoft, ...S.num, paddingRight: 6, fontWeight: 700, color: C.ink }}>{formatMoney(row.totalTax, cur)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* words + totals */}
                <div style={S.lower}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={S.words}>
                      <div style={S.wordsLabel}>Amount in Words</div>
                      <div style={{ fontSize: 10, fontStyle: "italic", fontWeight: 600, lineHeight: 1.55, color: C.ink }}>
                        {amountInWords(totals.totalInr, cur)}
                      </div>
                    </div>

                    {(invoice.paymentMode || invoice.paymentTerms || showStatus) && (
                      <div style={{ marginTop: 10, fontSize: 9.5, lineHeight: 1.7 }}>
                        {invoice.paymentMode && <div><span style={S.partyKey}>Payment Mode: </span><b>{invoice.paymentMode}</b></div>}
                        {invoice.paymentTerms && <div><span style={S.partyKey}>Payment Terms: </span><b>{invoice.paymentTerms}</b></div>}
                        {showStatus && <div><span style={S.partyKey}>Status: </span><b>{invoice.paymentStatus}</b></div>}
                      </div>
                    )}
                  </div>

                  <div style={{ width: 240, flexShrink: 0 }}>
                    <TRow label="Subtotal" value={formatMoney(totals.subtotalInr, cur)} />
                    {showDiscount && <TRow label="Total Discount" value={`- ${formatMoney(totals.totalDiscount, cur)}`} />}
                    <TRow label="Taxable Amount" value={formatMoney(totals.taxableTotal, cur)} />
                    {intra ? (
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
                    <div style={S.grand}>
                      <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                        Grand Total ({cur})
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                        {formatMoney(totals.totalInr, cur)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* declaration · payment details · notes */}
                {hasTerms && (
                  <div style={S.terms}>
                    <Head>Declaration &amp; Notes</Head>
                    {invoice.declaration && (
                      <div style={{ fontSize: 9.5, lineHeight: 1.65, marginBottom: 6 }}>
                        <b>Declaration: </b>
                        <span style={{ fontStyle: "italic" }}>{invoice.declaration}</span>
                      </div>
                    )}

                    {/* PaymentDetailsRow renders its own <tr>/<td>, so it needs a table parent */}
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <tbody>
                        <PaymentDetailsRow details={payment.details} tdStyle={S.plainCell} />
                      </tbody>
                    </table>

                    {payment.notes && (
                      <div style={{ fontSize: 9.5, lineHeight: 1.65, whiteSpace: "pre-line", marginTop: 6 }}>
                        <b>Notes: </b>
                        {payment.notes}
                      </div>
                    )}
                  </div>
                )}

                {/* signatures */}
                <div style={S.sigRow}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 10, color: C.navy, marginBottom: 3 }}>Customer Acknowledgement</div>
                    <div style={{ fontSize: 9, color: C.muted }}>Received goods/services in good condition</div>
                    <div style={{ marginTop: 46, width: 170, borderTop: `1px solid ${C.faint}`, paddingTop: 5, fontSize: 9, color: C.muted }}>
                      Signature &amp; Stamp
                    </div>
                  </div>

                  <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
                    <div style={{ fontWeight: 700, fontSize: 10, color: C.navy, marginBottom: 4 }}>For {companyProfile.name}</div>
                    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-end", gap: 10, margin: "4px 0" }}>
                      {companyProfile.stampImage && (
                        <img
                          src={companyProfile.stampImage}
                          alt="Stamp"
                          style={{ height: 70, maxWidth: 100, objectFit: "contain", opacity: 0.85 }}
                        />
                      )}
                      {companyProfile.signatureImage ? (
                        <img
                          src={companyProfile.signatureImage}
                          alt="Signature"
                          style={{ height: 60, maxWidth: 160, objectFit: "contain" }}
                        />
                      ) : (
                        <div style={{ height: 60 }} />
                      )}
                    </div>
                    <div style={{ width: 170, borderTop: `1px solid ${C.faint}`, paddingTop: 5, fontSize: 9, color: C.text, fontWeight: 700 }}>
                      {companyProfile.signatory || "Authorised Signatory"}
                    </div>
                  </div>
                </div>

                <div style={S.thanks}>Thank you for your business.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── styles ───────────────────────── */

const S = {
  page: {
    width: PAGE_W,
    display: "flex",
    alignItems: "stretch",
    background: "#fff",
    fontFamily: "'Segoe UI', 'Helvetica Neue', Arial, Helvetica, sans-serif",
    fontSize: 10,
    color: C.text,
    boxSizing: "border-box",
    lineHeight: 1.45,
  },

  /* side panel */
  side: {
    width: SIDE_W,
    flexShrink: 0,
    boxSizing: "border-box",
    background: C.navy,
    color: C.sideText,
    padding: "28px 16px 20px",
    display: "flex",
    flexDirection: "column",
    borderRight: `4px solid ${C.teal}`,
  },
  logoBox: { background: "#fff", padding: 6, borderRadius: 4, alignSelf: "flex-start", marginBottom: 12 },
  logo: { maxWidth: 110, maxHeight: 60, objectFit: "contain", display: "block" },
  coName: { fontWeight: 700, fontSize: 14, color: "#fff", lineHeight: 1.25, wordBreak: "break-word" },
  coTag: { fontSize: 8.5, color: C.sideMuted, marginTop: 3, letterSpacing: "0.04em" },
  sideHead: {
    marginTop: 18,
    marginBottom: 7,
    paddingBottom: 4,
    borderBottom: `1px solid ${C.sideLine}`,
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "#5fd0e0",
  },
  sideText: { fontSize: 9, lineHeight: 1.6, color: C.sideText, wordBreak: "break-word" },
  sideKey: { fontSize: 7.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: C.sideMuted },
  sideVal: { fontSize: 9.5, fontWeight: 600, color: "#fff", wordBreak: "break-word", lineHeight: 1.4 },
  qrBox: { background: "#fff", padding: 5, display: "inline-block", borderRadius: 3 },
  sideFoot: { fontSize: 7.5, color: C.sideMuted, lineHeight: 1.5, marginTop: 14 },

  /* main */
  main: { flex: 1, minWidth: 0, boxSizing: "border-box", padding: "28px 24px 20px 22px" },
  titleRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  titleMain: {
    fontWeight: 800,
    fontSize: 26,
    color: C.navy,
    letterSpacing: "0.02em",
    textTransform: "uppercase",
    lineHeight: 1.08,
    wordBreak: "break-word",
  },
  titleSub: { fontSize: 10.5, color: C.muted, marginTop: 3 },
  pill: {
    display: "inline-block",
    padding: "3px 12px",
    borderRadius: 3,
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.1em",
  },
  milestoneTag: {
    display: "inline-block",
    padding: "2px 10px",
    borderRadius: 3,
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.08em",
    background: "#ede9fe",
    color: "#6d28d9",
    border: "1px solid #c4b5fd",
  },
  currencyNote: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingBottom: 12,
    borderBottom: `2px solid ${C.navy}`,
    fontSize: 9.5,
  },
  currencyChip: {
    background: C.teal,
    color: "#fff",
    fontWeight: 800,
    fontSize: 10,
    letterSpacing: "0.1em",
    padding: "2px 10px",
    borderRadius: 3,
  },

  /* key facts */
  metaGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 1,
    background: C.line,
    border: `1px solid ${C.line}`,
    marginTop: 14,
  },
  metaCell: { background: "#fff", padding: "6px 10px", minHeight: 32, boxSizing: "border-box" },
  metaLabel: { fontSize: 7.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: C.muted },
  metaValue: { fontSize: 10, fontWeight: 700, color: C.navy, marginTop: 1, wordBreak: "break-word" },

  /* headings + parties */
  head: {
    fontSize: 8.5,
    fontWeight: 800,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: C.navy,
    paddingBottom: 4,
    marginBottom: 7,
    borderBottom: `2px solid ${C.teal}`,
  },
  parties: { display: "flex", gap: 18, marginTop: 16 },
  partyName: { fontWeight: 700, fontSize: 11, color: C.ink, marginBottom: 2 },
  partyLine: { fontSize: 9.5, lineHeight: 1.65, color: C.text, wordBreak: "break-word" },
  partyKey: { color: C.muted },

  /* tables */
  tbl: { width: "100%", borderCollapse: "collapse", marginTop: 16, tableLayout: "fixed" },
  th: {
    padding: "8px 4px",
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: "#fff",
    background: C.navy,
    verticalAlign: "middle",
  },
  td: {
    padding: "8px 4px",
    fontSize: 9.5,
    borderBottom: `1px solid ${C.lineSoft}`,
    verticalAlign: "top",
    wordBreak: "break-word",
  },
  thSoft: {
    padding: "6px 4px",
    fontSize: 7.5,
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: C.navy,
    background: C.tealSoft,
  },
  tdSoft: { padding: "6px 4px", fontSize: 9, borderBottom: `1px solid ${C.lineSoft}` },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums" },

  /* words + totals */
  lower: { display: "flex", gap: 20, marginTop: 18, alignItems: "flex-start" },
  words: { padding: "9px 12px", background: C.tealSoft, borderLeft: `4px solid ${C.teal}` },
  wordsLabel: {
    fontSize: 7.5,
    fontWeight: 800,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: C.navy,
    marginBottom: 3,
  },
  tRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "5px 4px",
    fontSize: 9.5,
    borderBottom: `1px solid ${C.lineSoft}`,
  },
  grand: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
    padding: "10px 12px",
    background: C.navy,
    color: "#fff",
  },

  /* terms */
  terms: { marginTop: 20 },
  plainCell: { padding: "2px 0", fontSize: 9.5, lineHeight: 1.6, color: C.text, border: "none" },

  /* signature + footer */
  sigRow: { display: "flex", gap: 30, marginTop: 24, paddingTop: 14, borderTop: `1px solid ${C.line}` },
  thanks: {
    textAlign: "center",
    marginTop: 18,
    fontSize: 9.5,
    fontWeight: 700,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: C.navy,
  },
};