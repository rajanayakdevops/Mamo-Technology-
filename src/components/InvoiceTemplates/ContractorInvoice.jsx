// // export default function ContractorInvoice({ invoice, companyProfile, invoiceRef, bankAccounts }) {
// //   return <div ref={invoiceRef}>Hello — ContractorInvoice</div>;
// // }


import { useEffect, useRef, useState } from "react";
import { amountInWords, calculateInvoiceTotals, formatMoney } from "../../utils/invoice";
import { INVOICE_TYPES } from "../../data/defaults";
import { getInvoicePaymentDetails } from "../../utils/paymentDetails";
import PaymentDetailsRow from "../PaymentDetailsRow";

/* ════════════════════════════════════════════════════════════════════
   CONTRACTOR / PROJECT INVOICE TEMPLATE
   Inspired by modern printable contractor invoices:
   - Slate bands at the top and bottom of the page
   - Letter-spaced company name + tagline on the left, contact block on the right
   - "Billed to" / "Ship to" on the left, invoice details (No / Date / Due…) on the right
   - Project strip (project + milestone) shown prominently
   - Grid table with slate header, sub-total / tax summary, boxed TOTAL
   - Payment Info + Remarks, signature block
   Every field from the original template is preserved.
   ════════════════════════════════════════════════════════════════════ */

const PAGE_W = 794;

const C = {
  band: "#2f3e52", // slate navy (top / bottom bands)
  accent: "#2f3e52", // slate navy (headings, table header)
  ink: "#1f2933",
  text: "#374151",
  muted: "#6b7280",
  faint: "#a8b0ba",
  line: "#d3d9e0",
  lineSoft: "#e5e9ee",
  tint: "#f3f5f7",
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

/** Soft italic section heading, e.g. "Billed to:", "Payment Info" */
function Soft({ children, style }) {
  return <div style={{ ...S.soft, ...style }}>{children}</div>;
}

/** "Key : value" row of the invoice-details block */
function MetaRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={S.metaRow}>
      <span style={S.metaKey}>{label}</span>
      <span style={S.metaColon}>:</span>
      <span style={S.metaVal}>{value}</span>
    </div>
  );
}

/** Small inline identifier, e.g. GSTIN 27ABCDE… */
function IdItem({ label, value }) {
  if (!value) return null;
  return (
    <span style={S.idItem}>
      <span style={S.idLabel}>{label}</span> {value}
    </span>
  );
}

/** Billed-To / Ship-To column */
function Party({ title, p }) {
  if (!p) return <div style={{ flex: 1 }} />;
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <Soft>{title}</Soft>
      {p.companyName && <div style={S.partyName}>{p.companyName}</div>}
      {p.customerName && <div style={S.partyLine}><span style={S.partyKey}>Name: </span>{p.customerName}</div>}
      {p.registrationId && <div style={S.partyLine}><span style={S.partyKey}>Company Reg.ID: </span>{p.registrationId}</div>}
      {p.addressLine1 && <div style={S.partyLine}><span style={S.partyKey}>Address: </span>{p.addressLine1}</div>}
      {p.state && (
        <div style={S.partyLine}>
          <span style={S.partyKey}>State: </span>
          {p.state}
          {p.stateCode ? ` (${p.stateCode})` : ""}
        </div>
      )}
      {p.country && <div style={S.partyLine}><span style={S.partyKey}>Country: </span>{p.country}</div>}
      {p.taxId && <div style={S.partyLine}><span style={S.partyKey}>GSTIN/TAX ID: </span>{p.taxId}</div>}
      {p.contactPerson && <div style={S.partyLine}><span style={S.partyKey}>Contact: </span>{p.contactPerson}</div>}
      {p.phone && <div style={S.partyLine}><span style={S.partyKey}>Phone: </span>{p.phone}</div>}
      {p.mobile && <div style={S.partyLine}><span style={S.partyKey}>Mobile: </span>{p.mobile}</div>}
      {p.email && <div style={S.partyLine}><span style={S.partyKey}>Email: </span>{p.email}</div>}
    </div>
  );
}

/** Row inside the summary block (sub-total, tax …) */
function SRow({ label, value }) {
  return (
    <div style={S.sRow}>
      <span style={{ color: C.text }}>{label}</span>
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

  const showProjectStrip = isMilestone || invoice.projectName;
  const hasRemarks = invoice.declaration || payment.details || payment.notes;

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
              {/* ═════════ TOP BAND ═════════ */}
              <div style={S.band} />

              <div style={S.body}>
                {/* ═════════ HEADER: company (left) | contact (right) ═════════ */}
                <div style={S.header}>
                  <div style={S.brand}>
                    {companyProfile.logo && <img src={companyProfile.logo} alt="logo" style={S.logo} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={S.coName}>{companyProfile.name}</div>
                      {companyProfile.tagline && <div style={S.coTag}>{companyProfile.tagline}</div>}
                    </div>
                  </div>

                  <div style={S.contact}>
                    {companyProfile.phone && <div>Ph: {companyProfile.phone}</div>}
                    {companyProfile.email && <div>Email: {companyProfile.email}</div>}
                    {companyProfile.website && <div>Web: {companyProfile.website}</div>}
                    {companyProfile.addressLine1 && <div>{companyProfile.addressLine1}</div>}
                    {companyProfile.addressLine2 && <div>{companyProfile.addressLine2}</div>}
                    {companyProfile.state && (
                      <div>
                        State: {companyProfile.state}
                        {companyProfile.stateCode ? ` (${companyProfile.stateCode})` : ""}
                      </div>
                    )}
                    {companyProfile.country && <div>Country: {companyProfile.country}</div>}
                  </div>
                </div>

                {/* ═════════ REGISTRATION IDS ═════════ */}
                {hasIdentifiers && (
                  <div style={S.idRow}>
                    <IdItem label="GSTIN" value={companyProfile.gst} />
                    <IdItem label="PAN" value={companyProfile.pan} />
                    <IdItem label="CIN" value={companyProfile.cin} />
                    <IdItem label="UDYAM" value={companyProfile.udyam} />
                    <IdItem label="IEC" value={companyProfile.iec} />
                    <IdItem label="LUT" value={companyProfile.lut} />
                    <IdItem label="LLP ID" value={companyProfile.llpId} />
                    <IdItem label="Purpose Codes" value={companyProfile.purposeCodes} />
                  </div>
                )}

                {/* ═════════ TITLE ROW ═════════ */}
                <div style={S.titleRow}>
                  <div>
                    {/* SECURITY: plain text only — never dangerouslySetInnerHTML for user content */}
                    <div style={S.titleMain}>{title}</div>
                    {invoice.invoiceSubtitle && <div style={S.titleSub}>{invoice.invoiceSubtitle}</div>}
                  </div>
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

                {/* ═════════ BILLED TO | SHIP TO | INVOICE DETAILS ═════════ */}
                <div style={S.partiesRow}>
                  <Party title="Billed to:" p={invoice.buyer} />
                  <Party title="Ship to:" p={consignee} />

                  <div style={{ width: 230, flexShrink: 0 }}>
                    <Soft>Invoice details:</Soft>
                    <MetaRow label="Invoice No" value={invoice.invoiceNumber} />
                    <MetaRow label="Date" value={fmtDate(invoice.invoiceDate)} />
                    <MetaRow label="Due" value={fmtDate(invoice.dueDate)} />
                    <MetaRow label="Payment Terms" value={invoice.paymentTerms} />
                    {invoice.placeOfSupply && (
                      <MetaRow
                        label="Place of Supply"
                        value={`${invoice.placeOfSupply}${invoice.placeOfSupplyCode ? ` (${invoice.placeOfSupplyCode})` : ""}`}
                      />
                    )}
                    <MetaRow label="Country of Supply" value={invoice.countryOfSupply} />
                    <MetaRow label="Ref No" value={invoice.referenceNumber} />
                    {isPO && invoice.poNumber && <MetaRow label="PO Number" value={invoice.poNumber} />}
                    {isPO && invoice.poNumber && <MetaRow label="PO Date" value={fmtDate(invoice.poDate)} />}
                    <MetaRow label="E-Way Bill No" value={invoice.ewayBillNumber} />
                    <MetaRow label="Delivery Note" value={invoice.deliveryNote} />
                    <MetaRow label="LUT Number" value={invoice.lutNumber} />
                  </div>
                </div>

                {/* ═════════ PROJECT STRIP ═════════ */}
                {showProjectStrip && (
                  <div style={S.projectStrip}>
                    {isMilestone && <span style={S.milestoneTag}>◆ MILESTONE INVOICE</span>}
                    {invoice.projectName && (
                      <span>
                        <span style={S.projKey}>Project</span>
                        <b style={{ color: C.ink }}>{invoice.projectName}</b>
                      </span>
                    )}
                    {isMilestone && (
                      <span>
                        <span style={S.projKey}>Milestone</span>
                        <b style={{ color: C.ink }}>{invoice.milestoneName}</b>
                      </span>
                    )}
                  </div>
                )}

                {/* ═════════ LINE ITEMS ═════════ */}
                <table style={S.tbl}>
                  <thead>
                    <tr>
                      <th style={{ ...S.th, width: "5%", textAlign: "center" }}>SI.No</th>
                      <th style={{ ...S.th, width: showDiscount ? "32%" : "37%", textAlign: "left", paddingLeft: 10 }}>Description</th>
                      <th style={{ ...S.th, width: "10%", textAlign: "center" }}>{codeColumnHeader}</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Qty</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Unit</th>
                      <th style={{ ...S.th, width: "12%", textAlign: "right" }}>Rate ({cur})</th>
                      {showDiscount && <th style={{ ...S.th, width: "9%", textAlign: "right" }}>Disc.</th>}
                      <th style={{ ...S.th, width: "12%", textAlign: "right" }}>Taxable</th>
                      <th style={{ ...S.th, width: "12%", textAlign: "right", paddingRight: 10 }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.items.map((item, i) => {
                      const taxAmt = Math.round(((item.taxable * gstRate) / 100) * 100) / 100;
                      const lineTotal = item.taxable + taxAmt;
                      return (
                        <tr key={item.id}>
                          <td style={{ ...S.td, textAlign: "center", color: C.muted }}>{i + 1}</td>
                          <td style={{ ...S.td, paddingLeft: 10 }}>
                            {item.description && <div style={{ fontWeight: 600, color: C.ink }}>{item.description}</div>}
                            {item.details && <div style={{ fontSize: 9, color: C.muted, marginTop: 2, lineHeight: 1.5 }}>{item.details}</div>}
                          </td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.sac || item.hsn || "—"}</td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.quantity}</td>
                          <td style={{ ...S.td, textAlign: "center" }}>{item.unit || "Svc"}</td>
                          <td style={{ ...S.td, ...S.num }}>{formatMoney(item.rateInr, cur)}</td>
                          {showDiscount && (
                            <td style={{ ...S.td, ...S.num }}>{item.discount > 0 ? formatMoney(item.discount, cur) : "—"}</td>
                          )}
                          <td style={{ ...S.td, ...S.num }}>{formatMoney(item.taxable, cur)}</td>
                          <td style={{ ...S.td, ...S.num, paddingRight: 10, fontWeight: 700, color: C.ink }}>{formatMoney(lineTotal, cur)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* ═════════ WORDS + TAX SUMMARY  |  SUMMARY ═════════ */}
                <div style={S.summaryRow}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Soft>Amount in words:</Soft>
                    <div style={{ fontSize: 10, fontStyle: "italic", lineHeight: 1.6, color: C.ink }}>
                      {amountInWords(totals.totalInr, cur)}
                    </div>

                    {(invoice.paymentMode || invoice.paymentTerms || showStatus) && (
                      <div style={{ marginTop: 10, fontSize: 9.5, lineHeight: 1.65 }}>
                        {invoice.paymentMode && <div><span style={S.partyKey}>Payment Mode: </span>{invoice.paymentMode}</div>}
                        {invoice.paymentTerms && <div><span style={S.partyKey}>Payment Terms: </span>{invoice.paymentTerms}</div>}
                        {showStatus && <div><span style={S.partyKey}>Status: </span>{invoice.paymentStatus}</div>}
                      </div>
                    )}

                    {/* HSN / SAC tax summary */}
                    {gstRate > 0 && hsnRows.length > 0 && (
                      <div style={{ marginTop: 14 }}>
                        <Soft>Tax summary:</Soft>
                        <table style={S.taxTbl}>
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
                      </div>
                    )}
                  </div>

                  {/* Summary (sub-total · tax · TOTAL) */}
                  <div style={{ width: 270, flexShrink: 0 }}>
                    <SRow label="Sub-total" value={formatMoney(totals.subtotalInr, cur)} />
                    {showDiscount && <SRow label="Total Discount" value={`- ${formatMoney(totals.totalDiscount, cur)}`} />}
                    <SRow label="Taxable Amount" value={formatMoney(totals.taxableTotal, cur)} />
                    {intra ? (
                      <>
                        <SRow label={`CGST (${gstRate / 2}%)`} value={formatMoney(totals.cgstInr, cur)} />
                        <SRow label={`SGST (${gstRate / 2}%)`} value={formatMoney(totals.sgstInr, cur)} />
                      </>
                    ) : (
                      <SRow label={`IGST (${gstRate}%)`} value={formatMoney(totals.igstInr, cur)} />
                    )}
                    {totals.additionalCharges > 0 && (
                      <SRow label={invoice.additionalChargesLabel || "Additional Charges"} value={formatMoney(totals.additionalCharges, cur)} />
                    )}
                    {totals.roundOff !== 0 && <SRow label="Round Off" value={formatMoney(totals.roundOff, cur)} />}

                    <div style={S.totalBox}>
                      <span style={{ fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: C.accent, fontWeight: 700 }}>
                        Total
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: C.ink, fontVariantNumeric: "tabular-nums" }}>
                        {formatMoney(totals.totalInr, cur)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ═════════ PAYMENT INFO  |  REMARKS ═════════ */}
                <div style={S.infoRow}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Soft>Payment Info</Soft>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {bankFields.map(([k, v]) => (
                          <div key={k} style={S.bankRow}>
                            <span style={S.bankKey}>{k}</span>
                            <span style={{ width: 8, flexShrink: 0, color: C.muted }}>:</span>
                            <span style={S.bankVal}>{v}</span>
                          </div>
                        ))}
                      </div>
                      {invoice.showQr && companyProfile.qrCode && (
                        <div style={{ textAlign: "center", flexShrink: 0 }}>
                          <img src={companyProfile.qrCode} alt="QR" style={{ width: 76, height: 76, objectFit: "contain", display: "block" }} />
                          <div style={{ fontSize: 8, color: C.muted, marginTop: 3, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                            Scan to pay
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {hasRemarks && (
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Soft>Remarks</Soft>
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
                </div>

                {/* ═════════ SIGNATURES ═════════ */}
                <div style={S.sigRow}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 10, color: C.accent, marginBottom: 3 }}>Customer Acknowledgement</div>
                    <div style={{ fontSize: 9, color: C.muted }}>Received goods/services in good condition</div>
                    <div style={{ marginTop: 46, width: 190, borderTop: `1px solid ${C.faint}`, paddingTop: 5, fontSize: 9, color: C.muted }}>
                      Signature &amp; Stamp
                    </div>
                  </div>

                  <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
                    <div style={{ fontWeight: 700, fontSize: 10, color: C.accent, marginBottom: 4 }}>For {companyProfile.name}</div>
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
                          style={{ height: 60, maxWidth: 180, objectFit: "contain" }}
                        />
                      ) : (
                        <div style={{ height: 60 }} />
                      )}
                    </div>
                    <div style={{ width: 190, borderTop: `1px solid ${C.faint}`, paddingTop: 5, fontSize: 9, color: C.text, fontWeight: 600 }}>
                      {companyProfile.signatory || "Authorised Signatory"}
                    </div>
                  </div>
                </div>

                {/* ═════════ FOOTER NOTE ═════════ */}
                <div style={S.footNote}>
                  <div>This is a computer-generated invoice. No signature required.</div>
                  <div style={{ marginTop: 2, fontStyle: "italic", color: C.accent, fontWeight: 600 }}>Thank you for your business.</div>
                </div>
              </div>

              {/* ═════════ BOTTOM BAND ═════════ */}
              <div style={S.band} />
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
    fontFamily: "'Poppins', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    fontSize: 10,
    color: C.text,
    padding: 0,
    boxSizing: "border-box",
    lineHeight: 1.45,
  },
  band: { height: 16, background: C.band },
  body: { padding: "26px 40px 22px" },

  /* header */
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start" },
  brand: { display: "flex", alignItems: "center", gap: 14, minWidth: 0, maxWidth: "58%" },
  logo: { maxWidth: 70, maxHeight: 60, objectFit: "contain", display: "block", flexShrink: 0 },
  coName: {
    fontWeight: 700,
    fontSize: 22,
    color: C.accent,
    letterSpacing: "0.14em",
    lineHeight: 1.15,
    wordBreak: "break-word",
  },
  coTag: { fontSize: 8, color: C.ink, letterSpacing: "0.12em", textTransform: "uppercase", marginTop: 6 },
  contact: { textAlign: "right", fontSize: 8.5, lineHeight: 1.7, color: C.ink },

  /* ids */
  idRow: {
    display: "flex",
    flexWrap: "wrap",
    columnGap: 18,
    rowGap: 2,
    marginTop: 12,
    paddingTop: 8,
    borderTop: `1px solid ${C.line}`,
    fontSize: 9,
    color: C.ink,
  },
  idItem: { fontWeight: 600 },
  idLabel: { color: C.muted, fontWeight: 600, letterSpacing: "0.06em" },

  /* title */
  titleRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20 },
  titleMain: {
    fontWeight: 700,
    fontSize: 20,
    color: C.ink,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    lineHeight: 1.1,
    wordBreak: "break-word",
  },
  titleSub: { fontSize: 10, color: C.muted, marginTop: 3 },
  pill: {
    display: "inline-block",
    padding: "3px 14px",
    borderRadius: 999,
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.1em",
  },

  /* soft heading */
  soft: { fontSize: 10.5, fontStyle: "italic", color: C.accent, marginBottom: 4, letterSpacing: "0.02em" },

  /* parties + meta */
  partiesRow: { display: "flex", gap: 22, marginTop: 14, alignItems: "flex-start" },
  partyName: { fontWeight: 700, fontSize: 11, color: C.ink, marginBottom: 2 },
  partyLine: { fontSize: 9.5, lineHeight: 1.65, color: C.text, wordBreak: "break-word" },
  partyKey: { color: C.muted },
  metaRow: { display: "flex", fontSize: 9.5, lineHeight: 1.75 },
  metaKey: { width: 100, flexShrink: 0, color: C.muted },
  metaColon: { width: 10, flexShrink: 0, color: C.muted },
  metaVal: { color: C.ink, fontWeight: 600, wordBreak: "break-word", minWidth: 0 },

  /* project strip */
  projectStrip: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: 22,
    rowGap: 4,
    marginTop: 16,
    padding: "8px 14px",
    background: C.tint,
    borderLeft: `4px solid ${C.band}`,
    fontSize: 10,
    color: C.text,
  },
  milestoneTag: {
    display: "inline-block",
    padding: "2px 10px",
    borderRadius: 999,
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.08em",
    background: "#ede9fe",
    color: "#6d28d9",
    border: "1px solid #c4b5fd",
  },
  projKey: { fontSize: 8, letterSpacing: "0.12em", textTransform: "uppercase", color: C.muted, marginRight: 6 },

  /* items table */
  tbl: { width: "100%", borderCollapse: "collapse", marginTop: 16, border: `1px solid ${C.line}` },
  th: {
    padding: "9px 6px",
    fontSize: 8.5,
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#fff",
    background: C.accent,
    borderRight: "1px solid rgba(255,255,255,0.22)",
    verticalAlign: "middle",
  },
  td: {
    padding: "10px 6px",
    fontSize: 10,
    borderRight: `1px solid ${C.lineSoft}`,
    borderBottom: `1px solid ${C.lineSoft}`,
    verticalAlign: "top",
  },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },

  /* summary */
  summaryRow: { display: "flex", gap: 26, marginTop: 16, alignItems: "flex-start" },
  sRow: { display: "flex", justifyContent: "space-between", padding: "4px 6px", fontSize: 10 },
  totalBox: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    padding: "9px 14px",
    border: `1.5px solid ${C.accent}`,
    background: C.tint,
  },

  /* tax summary */
  taxTbl: { width: "100%", borderCollapse: "collapse", border: `1px solid ${C.line}` },
  thTax: {
    padding: "5px 5px",
    fontSize: 8,
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: C.accent,
    background: C.tint,
    border: `1px solid ${C.lineSoft}`,
  },
  tdTax: { padding: "5px 5px", fontSize: 9, border: `1px solid ${C.lineSoft}` },

  /* payment info + remarks */
  infoRow: { display: "flex", gap: 30, marginTop: 24, alignItems: "flex-start" },
  bankRow: { display: "flex", fontSize: 9.5, lineHeight: 1.65 },
  bankKey: { width: 92, flexShrink: 0, color: C.muted },
  bankVal: { color: C.ink, fontWeight: 600, wordBreak: "break-word", minWidth: 0 },
  plainCell: { padding: "2px 0", fontSize: 9.5, lineHeight: 1.6, color: C.text, border: "none" },

  /* signature */
  sigRow: { display: "flex", gap: 40, marginTop: 24, paddingTop: 14, borderTop: `1px solid ${C.line}` },

  /* footer */
  footNote: { textAlign: "center", marginTop: 20, fontSize: 8.5, color: C.muted },
};