// export default function RetailInvoice({ invoice, companyProfile, invoiceRef, bankAccounts }) {
//   return <div ref={invoiceRef}>Hello — RetailInvoice</div>;
// }

import { useEffect, useRef, useState } from "react";
import { amountInWords, calculateInvoiceTotals, formatMoney } from "../../utils/invoice";
import { INVOICE_TYPES } from "../../data/defaults";
import { getInvoicePaymentDetails } from "../../utils/paymentDetails";
import PaymentDetailsRow from "../PaymentDetailsRow";

/* ════════════════════════════════════════════════════════════════════
   RETAIL / COMPACT GST INVOICE TEMPLATE
   Inspired by compact black-and-white retail invoice layouts:
   - Dense boxed-grid layout, small type, tight spacing (fits one page)
   - Big title on the left, logo + company name on the right
   - One bordered "info block": key-facts grid + Seller | Bill To | Ship To
   - Full-grid items table with black header, padded to a minimum row count
   - Amount in words + tax summary on the left, bordered totals on the right
   - Bank details | Terms side by side, signature boxes
   - Black contact bar at the bottom
   Every field from the original template is preserved.
   ════════════════════════════════════════════════════════════════════ */

const PAGE_W = 794;
const MIN_ROWS = 5; // minimum rows in the items table (bill-book look)

const C = {
  ink: "#111111",
  text: "#1f2937",
  muted: "#6b7280",
  faint: "#9ca3af",
  line: "#9ca3af", // inner grid lines
  lineSoft: "#d1d5db",
  tint: "#f3f4f6",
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

/** Black label chip used inside the info block */
function Tag({ children }) {
  return <div style={S.tag}>{children}</div>;
}

/** Boxed section with a grey title strip */
function Box({ title, children, style, bodyStyle }) {
  return (
    <div style={{ ...S.box, ...style }}>
      {title && <div style={S.boxTitle}>{title}</div>}
      <div style={{ ...S.boxBody, ...bodyStyle }}>{children}</div>
    </div>
  );
}

/** "GSTIN: value" line inside the seller block */
function IdRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={S.line}>
      <b>{label}: </b>
      {value}
    </div>
  );
}

/** Bill-To / Ship-To body */
function PartyBody({ p }) {
  if (!p) return null;
  return (
    <>
      {p.companyName && <div style={S.name}>{p.companyName}</div>}
      {p.registrationId && <div style={S.line}><b>Company Reg.ID: </b>{p.registrationId}</div>}
      {p.customerName && <div style={S.line}><b>Name: </b>{p.customerName}</div>}
      {p.addressLine1 && <div style={S.line}><b>Address: </b>{p.addressLine1}</div>}
      {p.state && (
        <div style={S.line}>
          <b>State: </b>
          {p.state}
          {p.stateCode ? ` (${p.stateCode})` : ""}
        </div>
      )}
      {p.country && <div style={S.line}><b>Country: </b>{p.country}</div>}
      {p.taxId && <div style={S.line}><b>GSTIN/TAX ID: </b>{p.taxId}</div>}
      {p.contactPerson && <div style={S.line}><b>Contact: </b>{p.contactPerson}</div>}
      {p.phone && <div style={S.line}><b>Phone: </b>{p.phone}</div>}
      {p.mobile && <div style={S.line}><b>Mobile: </b>{p.mobile}</div>}
      {p.email && <div style={S.line}><b>Email: </b>{p.email}</div>}
    </>
  );
}

/** Row inside the totals box */
function TRow({ label, value }) {
  return (
    <div style={S.tRow}>
      <span style={{ fontWeight: 700 }}>{label}</span>
      <span style={{ fontVariantNumeric: "tabular-nums" }}>{value}</span>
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
  const bankFields = [
    ["Beneficiary", bank.beneficiary],
    ["Bank", bank.bankName],
    ["A/C No", bank.accountNumber],
    ["IFSC", bank.ifsc],
    ["Branch", bank.branch],
    ["Bank Address", bank.bankAddress],
    ["Pincode", bank.pincode],
    ["SWIFT", bank.swiftCode],
    ["IBAN", bank.iban],
    ["City / State / Country", bankLocation],
  ].filter(([, v]) => v);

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
  const intra = totals.taxType === "INTRA_STATE";
  const colCount = showDiscount ? 9 : 8;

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

  /* Key-facts grid: every invoice meta field, 6 cells per row */
  const metaCells = [
    ["Invoice No", invoice.invoiceNumber],
    ["Invoice Date", fmtDate(invoice.invoiceDate)],
    ["Due Date", fmtDate(invoice.dueDate)],
    ["Payment Terms", invoice.paymentTerms],
    [
      "Place of Supply",
      invoice.placeOfSupply
        ? `${invoice.placeOfSupply}${invoice.placeOfSupplyCode ? ` (${invoice.placeOfSupplyCode})` : ""}`
        : "",
    ],
    ["Country of Supply", invoice.countryOfSupply],
    ["Ref No", invoice.referenceNumber],
    ["PO Number", isPO ? invoice.poNumber : ""],
    ["PO Date", isPO && invoice.poNumber ? fmtDate(invoice.poDate) : ""],
    ["E-Way Bill No", invoice.ewayBillNumber],
    ["Delivery Note", invoice.deliveryNote],
    ["LUT Number", invoice.lutNumber],
  ].filter(([, v]) => v);
  while (metaCells.length % 6 !== 0) metaCells.push(["", ""]);

  const hasTerms = invoice.declaration || payment.details || payment.notes;
  const hasFooterContact = companyProfile.phone || companyProfile.email || companyProfile.website;
  const emptyRows = Math.max(0, MIN_ROWS - totals.items.length);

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
              <div style={S.body}>
                {/* ═════════ HEADER: title (left) | logo + company (right) ═════════ */}
                <div style={S.header}>
                  <div style={{ minWidth: 0, maxWidth: "52%" }}>
                    {/* SECURITY: plain text only — never dangerouslySetInnerHTML for user content */}
                    <div style={S.titleMain}>{title}</div>
                    {invoice.invoiceSubtitle && <div style={S.titleSub}>{invoice.invoiceSubtitle}</div>}

                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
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
                      {/* Milestone badge — only when linked to a project milestone */}
                      {invoice.invoiceType === "milestone" && invoice.milestoneName && (
                        <>
                          <span
                            style={{
                              ...S.pill,
                              background: "#ede9fe",
                              color: "#6d28d9",
                              border: "1px solid #c4b5fd",
                            }}
                          >
                            ◆ MILESTONE INVOICE
                          </span>
                          {invoice.projectName && (
                            <span style={{ fontSize: 8.5, color: C.muted }}>
                              {invoice.projectName} — {invoice.milestoneName}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div style={S.brand}>
                    <div style={{ textAlign: "right", minWidth: 0 }}>
                      <div style={S.coName}>{companyProfile.name}</div>
                      {companyProfile.tagline && <div style={S.coTag}>{companyProfile.tagline}</div>}
                    </div>
                    {companyProfile.logo && <img src={companyProfile.logo} alt="logo" style={S.logo} />}
                  </div>
                </div>

                {/* ═════════ INFO BLOCK: key facts + Seller | Bill To | Ship To ═════════ */}
                <div style={S.info}>
                  {/* key facts */}
                  <div style={S.metaGrid}>
                    {metaCells.map(([label, value], i) => (
                      <div key={i} style={S.metaCell}>
                        {label && <div style={S.metaLabel}>{label}</div>}
                        {value && <div style={S.metaValue}>{value}</div>}
                      </div>
                    ))}
                  </div>

                  {/* parties */}
                  <div style={S.partyGrid}>
                    <div style={S.partyCell}>
                      <Tag>Seller</Tag>
                      <div style={S.name}>{companyProfile.name}</div>
                      {companyProfile.addressLine1 && <div style={S.line}>{companyProfile.addressLine1}</div>}
                      {companyProfile.addressLine2 && <div style={S.line}>{companyProfile.addressLine2}</div>}
                      {companyProfile.state && (
                        <div style={S.line}>
                          State: {companyProfile.state}
                          {companyProfile.stateCode ? ` (${companyProfile.stateCode})` : ""}
                        </div>
                      )}
                      {companyProfile.country && <div style={S.line}>Country: {companyProfile.country}</div>}
                      {companyProfile.phone && <div style={S.line}>Ph: {companyProfile.phone}</div>}
                      {companyProfile.email && <div style={S.line}>Email: {companyProfile.email}</div>}
                      {companyProfile.website && <div style={S.line}>Web: {companyProfile.website}</div>}
                      <div style={{ marginTop: 3 }}>
                        <IdRow label="GSTIN" value={companyProfile.gst} />
                        <IdRow label="PAN" value={companyProfile.pan} />
                        <IdRow label="CIN" value={companyProfile.cin} />
                        <IdRow label="UDYAM" value={companyProfile.udyam} />
                        <IdRow label="IEC" value={companyProfile.iec} />
                        <IdRow label="LUT" value={companyProfile.lut} />
                        <IdRow label="LLP ID" value={companyProfile.llpId} />
                        <IdRow label="Purpose Codes" value={companyProfile.purposeCodes} />
                      </div>
                    </div>

                    <div style={S.partyCell}>
                      <Tag>Bill To</Tag>
                      <PartyBody p={invoice.buyer} />
                    </div>

                    <div style={S.partyCell}>
                      <Tag>Ship To</Tag>
                      <PartyBody p={consignee} />
                    </div>
                  </div>
                </div>

                {/* ═════════ LINE ITEMS ═════════ */}
                <table style={S.items}>
                  <thead>
                    <tr>
                      <th style={{ ...S.th, width: "5%", textAlign: "center" }}>SI.No</th>
                      <th style={{ ...S.th, width: showDiscount ? "32%" : "37%", textAlign: "left" }}>Description</th>
                      <th style={{ ...S.th, width: "10%", textAlign: "center" }}>{codeColumnHeader}</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Qty</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Unit</th>
                      <th style={{ ...S.th, width: "12%", textAlign: "right" }}>Rate ({cur})</th>
                      {showDiscount && <th style={{ ...S.th, width: "9%", textAlign: "right" }}>Disc.</th>}
                      <th style={{ ...S.th, width: "12%", textAlign: "right" }}>Taxable</th>
                      <th style={{ ...S.th, width: "12%", textAlign: "right" }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.items.map((item, i) => {
                      const taxAmt = Math.round(((item.taxable * gstRate) / 100) * 100) / 100;
                      const lineTotal = item.taxable + taxAmt;
                      return (
                        <tr key={item.id}>
                          <td style={{ ...S.td, textAlign: "center" }}>{i + 1}</td>
                          <td style={S.td}>
                            {item.description && <div style={{ fontWeight: 700 }}>{item.description}</div>}
                            {item.details && <div style={{ fontSize: 8, color: C.muted, marginTop: 1, lineHeight: 1.4 }}>{item.details}</div>}
                          </td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.sac || item.hsn || "—"}</td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.quantity}</td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.unit || "Svc"}</td>
                          <td style={{ ...S.td, ...S.num }}>{formatMoney(item.rateInr, cur)}</td>
                          {showDiscount && (
                            <td style={{ ...S.td, ...S.num }}>{item.discount > 0 ? formatMoney(item.discount, cur) : "—"}</td>
                          )}
                          <td style={{ ...S.td, ...S.num }}>{formatMoney(item.taxable, cur)}</td>
                          <td style={{ ...S.td, ...S.num, fontWeight: 700 }}>{formatMoney(lineTotal, cur)}</td>
                        </tr>
                      );
                    })}
                    {/* blank rows so the table keeps a bill-book look */}
                    {Array.from({ length: emptyRows }).map((_, i) => (
                      <tr key={`e${i}`}>
                        {Array.from({ length: colCount }).map((__, j) => (
                          <td key={j} style={{ ...S.td, height: 20 }} />
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* ═════════ WORDS + TAX SUMMARY  |  TOTALS ═════════ */}
                <div style={S.lower}>
                  <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                    <Box title="Amount in Words">
                      <div style={{ fontSize: 9.5, fontStyle: "italic", fontWeight: 700, lineHeight: 1.5 }}>
                        {amountInWords(totals.totalInr, cur)}
                      </div>
                    </Box>

                    {/* HSN / SAC tax summary */}
                    {gstRate > 0 && hsnRows.length > 0 && (
                      <table style={S.tax}>
                        <thead>
                          <tr>
                            <th style={{ ...S.thTax, textAlign: "center" }}>{codeColumnHeader}</th>
                            <th style={{ ...S.thTax, textAlign: "center" }}>Qty</th>
                            <th style={{ ...S.thTax, textAlign: "right" }}>Taxable Value</th>
                            {intra ? (
                              <>
                                <th style={{ ...S.thTax, textAlign: "right" }}>CGST ({gstRate / 2}%)</th>
                                <th style={{ ...S.thTax, textAlign: "right" }}>SGST ({gstRate / 2}%)</th>
                              </>
                            ) : (
                              <th style={{ ...S.thTax, textAlign: "right" }}>IGST ({gstRate}%)</th>
                            )}
                            <th style={{ ...S.thTax, textAlign: "right" }}>Total Tax</th>
                          </tr>
                        </thead>
                        <tbody>
                          {hsnRows.map((row, i) => (
                            <tr key={i}>
                              <td style={{ ...S.tdTax, textAlign: "center" }}>{row.hsnSac}</td>
                              <td style={{ ...S.tdTax, textAlign: "center" }}>{row.qty}</td>
                              <td style={{ ...S.tdTax, ...S.num }}>{formatMoney(row.taxable, cur)}</td>
                              {intra ? (
                                <>
                                  <td style={{ ...S.tdTax, ...S.num }}>{formatMoney(row.cgst, cur)}</td>
                                  <td style={{ ...S.tdTax, ...S.num }}>{formatMoney(row.sgst, cur)}</td>
                                </>
                              ) : (
                                <td style={{ ...S.tdTax, ...S.num }}>{formatMoney(row.igst, cur)}</td>
                              )}
                              <td style={{ ...S.tdTax, ...S.num, fontWeight: 700 }}>{formatMoney(row.totalTax, cur)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}

                    {(invoice.paymentMode || invoice.paymentTerms || showStatus) && (
                      <div style={{ fontSize: 9, lineHeight: 1.6 }}>
                        {invoice.paymentMode && <div><b>Payment Mode: </b>{invoice.paymentMode}</div>}
                        {invoice.paymentTerms && <div><b>Payment Terms: </b>{invoice.paymentTerms}</div>}
                        {showStatus && <div><b>Status: </b>{invoice.paymentStatus}</div>}
                      </div>
                    )}
                  </div>

                  {/* Totals */}
                  <div style={S.totals}>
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
                      <span style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                        Grand Total
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                        {formatMoney(totals.totalInr, cur)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ═════════ BANK DETAILS (+ QR)  |  TERMS ═════════ */}
                <div style={S.lower}>
                  <Box title="Bank Details" style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {bankFields.map(([k, v]) => (
                          <div key={k} style={S.bankRow}>
                            <span style={S.bankKey}>{k}</span>
                            <span style={{ width: 8, flexShrink: 0 }}>:</span>
                            <span style={S.bankVal}>{v}</span>
                          </div>
                        ))}
                      </div>
                      {invoice.showQr && companyProfile.qrCode && (
                        <div style={{ textAlign: "center", flexShrink: 0 }}>
                          <img src={companyProfile.qrCode} alt="QR" style={{ width: 72, height: 72, objectFit: "contain", display: "block" }} />
                          <div style={{ fontSize: 7.5, color: C.muted, marginTop: 2, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700 }}>
                            Scan to pay
                          </div>
                        </div>
                      )}
                    </div>
                  </Box>

                  {hasTerms && (
                    <Box title="Terms, Declaration &amp; Notes" style={{ flex: 1 }}>
                      {invoice.declaration && (
                        <div style={{ fontSize: 9, lineHeight: 1.55, marginBottom: 5 }}>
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
                        <div style={{ fontSize: 9, lineHeight: 1.55, whiteSpace: "pre-line", marginTop: 5 }}>
                          <b>Notes: </b>
                          {payment.notes}
                        </div>
                      )}
                    </Box>
                  )}
                </div>

                {/* ═════════ SIGNATURES ═════════ */}
                <div style={S.sigRow}>
                  <div style={{ flex: 1, padding: "8px 12px 10px", borderRight: `1px solid ${C.ink}` }}>
                    <div style={{ fontWeight: 800, fontSize: 9.5 }}>Customer Acknowledgement</div>
                    <div style={{ fontSize: 8.5, color: C.muted, marginTop: 1 }}>Received goods/services in good condition</div>
                    <div style={{ marginTop: 34, width: 170, borderTop: `1px solid ${C.ink}`, paddingTop: 3, fontSize: 8.5, color: C.muted }}>
                      Signature &amp; Stamp
                    </div>
                  </div>

                  <div style={{ flex: 1, padding: "8px 12px 10px", display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
                    <div style={{ fontWeight: 800, fontSize: 9.5, marginBottom: 2 }}>For {companyProfile.name}</div>
                    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-end", gap: 8, margin: "2px 0" }}>
                      {companyProfile.stampImage && (
                        <img
                          src={companyProfile.stampImage}
                          alt="Stamp"
                          style={{ height: 60, maxWidth: 90, objectFit: "contain", opacity: 0.85 }}
                        />
                      )}
                      {companyProfile.signatureImage ? (
                        <img
                          src={companyProfile.signatureImage}
                          alt="Signature"
                          style={{ height: 50, maxWidth: 160, objectFit: "contain" }}
                        />
                      ) : (
                        <div style={{ height: 50 }} />
                      )}
                    </div>
                    <div style={{ width: 170, borderTop: `1px solid ${C.ink}`, paddingTop: 3, fontSize: 8.5, fontWeight: 700 }}>
                      {companyProfile.signatory || "Authorised Signatory"}
                    </div>
                  </div>
                </div>

                {/* ═════════ FOOTER NOTE ═════════ */}
                <div style={S.footNote}>
                  <div>This is a computer-generated invoice. No signature required.</div>
                  <div style={{ fontWeight: 800, color: C.ink, marginTop: 1 }}>Thank you for your business.</div>
                </div>
              </div>

              {/* ═════════ BLACK CONTACT BAR ═════════ */}
              <div style={S.bar}>
                {hasFooterContact ? (
                  <>
                    {companyProfile.email && <span>{companyProfile.email}</span>}
                    {companyProfile.email && (companyProfile.website || companyProfile.phone) && <span style={{ opacity: 0.5 }}>|</span>}
                    {companyProfile.website && <span>{companyProfile.website}</span>}
                    {companyProfile.website && companyProfile.phone && <span style={{ opacity: 0.5 }}>|</span>}
                    {companyProfile.phone && <span>{companyProfile.phone}</span>}
                  </>
                ) : (
                  <span>{companyProfile.name}</span>
                )}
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
    background: "#fff",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 9.5,
    color: C.text,
    padding: 0,
    boxSizing: "border-box",
    lineHeight: 1.4,
  },
  body: { padding: "22px 28px 14px" },

  /* header */
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 10,
    borderBottom: `2px solid ${C.ink}`,
    marginBottom: 10,
  },
  titleMain: {
    fontWeight: 900,
    fontSize: 26,
    color: C.ink,
    letterSpacing: "0.02em",
    textTransform: "uppercase",
    lineHeight: 1.05,
    wordBreak: "break-word",
  },
  titleSub: { fontSize: 9.5, color: C.muted, marginTop: 3 },
  pill: {
    display: "inline-block",
    padding: "1px 10px",
    borderRadius: 3,
    fontSize: 8,
    fontWeight: 800,
    letterSpacing: "0.08em",
  },
  brand: { display: "flex", alignItems: "center", gap: 10, maxWidth: "46%", minWidth: 0 },
  logo: { maxWidth: 64, maxHeight: 54, objectFit: "contain", display: "block", flexShrink: 0 },
  coName: { fontWeight: 900, fontSize: 13, color: C.ink, lineHeight: 1.15 },
  coTag: { fontSize: 8.5, color: C.muted, marginTop: 2 },

  /* info block */
  info: { border: `1px solid ${C.ink}` },
  metaGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(6, 1fr)",
    gap: 1,
    background: C.line,
    borderBottom: `1px solid ${C.ink}`,
  },
  metaCell: { background: "#fff", padding: "4px 7px", minHeight: 28, boxSizing: "border-box" },
  metaLabel: { fontSize: 7, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted },
  metaValue: { fontSize: 9.5, fontWeight: 800, color: C.ink, marginTop: 1, wordBreak: "break-word" },

  partyGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 1, background: C.line },
  partyCell: { background: "#fff", padding: "7px 9px 8px", minWidth: 0 },
  tag: {
    display: "inline-block",
    background: C.ink,
    color: "#fff",
    fontSize: 7.5,
    fontWeight: 800,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    padding: "1px 7px",
    marginBottom: 4,
  },
  name: { fontWeight: 800, fontSize: 10.5, color: C.ink, marginBottom: 1 },
  line: { fontSize: 9, lineHeight: 1.45, color: C.text, wordBreak: "break-word" },

  /* items */
  items: { width: "100%", borderCollapse: "collapse", marginTop: 10, border: `1px solid ${C.ink}` },
  th: {
    padding: "6px 5px",
    fontSize: 8,
    fontWeight: 800,
    letterSpacing: "0.05em",
    textTransform: "uppercase",
    color: "#fff",
    background: C.ink,
    borderRight: "1px solid #4b5563",
    verticalAlign: "middle",
  },
  td: {
    padding: "5px 5px",
    fontSize: 9.5,
    borderRight: `1px solid ${C.lineSoft}`,
    borderBottom: `1px solid ${C.lineSoft}`,
    verticalAlign: "top",
  },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },

  /* lower sections */
  lower: { display: "flex", gap: 10, marginTop: 10, alignItems: "flex-start" },
  box: { border: `1px solid ${C.ink}`, boxSizing: "border-box", minWidth: 0 },
  boxTitle: {
    background: C.tint,
    borderBottom: `1px solid ${C.ink}`,
    fontSize: 8,
    fontWeight: 800,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    padding: "3px 8px",
    color: C.ink,
  },
  boxBody: { padding: "6px 8px" },

  /* tax summary */
  tax: { width: "100%", borderCollapse: "collapse", border: `1px solid ${C.ink}` },
  thTax: {
    padding: "4px 5px",
    fontSize: 7.5,
    fontWeight: 800,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    background: C.tint,
    color: C.ink,
    border: `1px solid ${C.lineSoft}`,
  },
  tdTax: { padding: "4px 5px", fontSize: 9, border: `1px solid ${C.lineSoft}` },

  /* totals */
  totals: { width: 260, flexShrink: 0, border: `1px solid ${C.ink}`, boxSizing: "border-box" },
  tRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "5px 9px",
    fontSize: 9.5,
    borderBottom: `1px solid ${C.lineSoft}`,
  },
  grand: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px 9px",
    background: C.ink,
    color: "#fff",
  },

  /* bank */
  bankRow: { display: "flex", fontSize: 9, lineHeight: 1.5 },
  bankKey: { width: 78, flexShrink: 0, color: C.muted, fontWeight: 700 },
  bankVal: { fontWeight: 800, color: C.ink, wordBreak: "break-word", minWidth: 0 },

  plainCell: { padding: "2px 0", fontSize: 9, lineHeight: 1.5, color: C.text, border: "none" },

  /* signatures */
  sigRow: { display: "flex", marginTop: 10, border: `1px solid ${C.ink}` },

  /* footer */
  footNote: { textAlign: "center", fontSize: 8, color: C.muted, marginTop: 8 },
  bar: {
    background: C.ink,
    color: "#fff",
    fontSize: 9,
    letterSpacing: "0.03em",
    padding: "9px 28px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
};