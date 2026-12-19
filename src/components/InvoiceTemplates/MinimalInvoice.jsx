// export default function MinimalInvoice({ invoice, companyProfile, invoiceRef, bankAccounts }) {
//   return <div ref={invoiceRef}>Hello — MinimalInvoice</div>;
// }

import { useEffect, useRef, useState } from "react";
import { amountInWords, calculateInvoiceTotals, formatMoney } from "../../utils/invoice";
import { INVOICE_TYPES } from "../../data/defaults";
import { getInvoicePaymentDetails } from "../../utils/paymentDetails";
import PaymentDetailsRow from "../PaymentDetailsRow";

/* ════════════════════════════════════════════════════════════════════
   MODERN MINIMAL INVOICE TEMPLATE
   - Same props / imports / behaviour as the previous template
   - Hairline dividers instead of boxed tables, generous white space
   - Single accent colour (ink) + soft greys, small-caps style labels
   ════════════════════════════════════════════════════════════════════ */

const PAGE_W = 794;

const C = {
  ink: "#111827",
  text: "#1f2937",
  muted: "#6b7280",
  faint: "#9ca3af",
  line: "#cbd5e1",
  lineSoft: "#e2e8f0",
  tint: "#f8fafc",
  accent: "#111827",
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

/** Tiny uppercase section label */
function Label({ children, style }) {
  return <div style={{ ...S.label, ...style }}>{children}</div>;
}

/** Label + value stacked (used in the meta grid) */
function Meta({ label, value }) {
  if (!value) return null;
  return (
    <div style={S.metaItem}>
      <Label>{label}</Label>
      <div style={S.metaValue}>{value}</div>
    </div>
  );
}

/** Inline "LABEL  value" row (used for company identifiers) */
function IdRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={S.idRow}>
      <span style={S.idLabel}>{label}</span>
      <span style={S.idValue}>{value}</span>
    </div>
  );
}

/** Bill-To / Ship-To block */
function Party({ title, p }) {
  if (!p) return null;
  return (
    <div style={S.card}>
      <Label style={{ marginBottom: 8 }}>{title}</Label>
      {p.companyName && <div style={S.partyName}>{p.companyName}</div>}
      {p.customerName && <div style={S.partyLine}>{p.customerName}</div>}
      {p.registrationId && <div style={S.partyLine}><span style={S.partyKey}>Reg. ID </span>{p.registrationId}</div>}
      {p.addressLine1 && <div style={S.partyLine}>{p.addressLine1}</div>}
      {p.state && (
        <div style={S.partyLine}>
          {p.state}
          {p.stateCode ? ` (${p.stateCode})` : ""}
        </div>
      )}
      {p.country && <div style={S.partyLine}>{p.country}</div>}
      {p.taxId && <div style={S.partyLine}><span style={S.partyKey}>GSTIN / Tax ID </span>{p.taxId}</div>}
      {p.contactPerson && <div style={S.partyLine}><span style={S.partyKey}>Contact </span>{p.contactPerson}</div>}
      {p.phone && <div style={S.partyLine}><span style={S.partyKey}>Phone </span>{p.phone}</div>}
      {p.mobile && <div style={S.partyLine}><span style={S.partyKey}>Mobile </span>{p.mobile}</div>}
      {p.email && <div style={S.partyLine}><span style={S.partyKey}>Email </span>{p.email}</div>}
    </div>
  );
}

/** Row inside the totals box */
function TRow({ label, value, muted }) {
  return (
    <div style={S.tRow}>
      <span style={{ color: muted ? C.muted : C.text }}>{label}</span>
      <span style={{ fontVariantNumeric: "tabular-nums", color: C.text }}>{value}</span>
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
    ["Location", bankLocation],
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

  // Which code column to show: SAC, HSN, or HSN/SAC
  const hasSac = totals.items.some((item) => item.sac);
  const hasHsn = totals.items.some((item) => item.hsn);
  const codeColumnHeader = hasSac && !hasHsn ? "SAC" : !hasSac && hasHsn ? "HSN" : "HSN/SAC";

  const consignee = invoice.consignee?.sameAsBuyer ? invoice.buyer : invoice.consignee;

  // Payment-status pill colours
  const statusTheme =
    invoice.paymentStatus === "Paid"
      ? { bg: "#ecfdf5", fg: "#047857", bd: "#a7f3d0" }
      : invoice.paymentStatus === "Unpaid"
      ? { bg: "#fef2f2", fg: "#b91c1c", bd: "#fecaca" }
      : { bg: "#fffbeb", fg: "#92400e", bd: "#fde68a" };

  const showStatus = invoice.paymentStatus && invoice.showPaymentStatus !== false;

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
              {/* ═════════ HEADER: company brand  |  invoice title ═════════ */}
              <div style={S.header}>
                <div style={S.brand}>
                  {companyProfile.logo && <img src={companyProfile.logo} alt="logo" style={S.logo} />}
                  <div>
                    <div style={S.coName}>{companyProfile.name}</div>
                    {companyProfile.tagline && <div style={S.coTag}>{companyProfile.tagline}</div>}
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  {/* SECURITY: plain text only — never dangerouslySetInnerHTML for user content */}
                  <div style={S.titleMain}>{title}</div>
                  {invoice.invoiceSubtitle && <div style={S.titleSub}>{invoice.invoiceSubtitle}</div>}
                  {invoice.invoiceNumber && <div style={S.titleNo}>#{invoice.invoiceNumber}</div>}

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
                    <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span
                        style={{
                          ...S.pill,
                          marginTop: 0,
                          background: "#f5f3ff",
                          color: "#6d28d9",
                          border: "1px solid #ddd6fe",
                        }}
                      >
                        ◆ MILESTONE INVOICE
                      </span>
                      {invoice.projectName && (
                        <span style={{ fontSize: 9, color: C.muted }}>
                          {invoice.projectName} — {invoice.milestoneName}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ═════════ META GRID ═════════ */}
              <div style={S.metaGrid}>
                <Meta label="Invoice No" value={invoice.invoiceNumber} />
                <Meta label="Invoice Date" value={fmtDate(invoice.invoiceDate)} />
                <Meta label="Due Date" value={fmtDate(invoice.dueDate)} />
                <Meta label="Payment Terms" value={invoice.paymentTerms} />
                {invoice.placeOfSupply && (
                  <Meta
                    label="Place of Supply"
                    value={`${invoice.placeOfSupply}${invoice.placeOfSupplyCode ? ` (${invoice.placeOfSupplyCode})` : ""}`}
                  />
                )}
                {invoice.countryOfSupply && <Meta label="Country of Supply" value={invoice.countryOfSupply} />}
                {invoice.referenceNumber && !invoice.countryOfSupply && (
                  <Meta label="Ref No" value={invoice.referenceNumber} />
                )}
                {isPO && invoice.poNumber && <Meta label="PO Number" value={invoice.poNumber} />}
                {isPO && invoice.poNumber && <Meta label="PO Date" value={fmtDate(invoice.poDate)} />}
                {invoice.ewayBillNumber && <Meta label="E-Way Bill No" value={invoice.ewayBillNumber} />}
                {invoice.deliveryNote && <Meta label="Delivery Note" value={invoice.deliveryNote} />}
                {invoice.lutNumber && <Meta label="LUT Number" value={invoice.lutNumber} />}
              </div>

              {/* ═════════ PARTIES: From | Bill To | Ship To ═════════ */}
              <div style={S.parties}>
                {/* From (company) */}
                <div style={S.card}>
                  <Label style={{ marginBottom: 8 }}>From</Label>
                  <div style={S.partyName}>{companyProfile.name}</div>
                  {companyProfile.addressLine1 && <div style={S.partyLine}>{companyProfile.addressLine1}</div>}
                  {companyProfile.addressLine2 && <div style={S.partyLine}>{companyProfile.addressLine2}</div>}
                  {companyProfile.state && (
                    <div style={S.partyLine}>
                      {companyProfile.state}
                      {companyProfile.stateCode ? ` (${companyProfile.stateCode})` : ""}
                    </div>
                  )}
                  {companyProfile.country && <div style={S.partyLine}>{companyProfile.country}</div>}
                  {companyProfile.phone && <div style={S.partyLine}><span style={S.partyKey}>Ph </span>{companyProfile.phone}</div>}
                  {companyProfile.email && <div style={S.partyLine}><span style={S.partyKey}>Email </span>{companyProfile.email}</div>}
                  {companyProfile.website && <div style={S.partyLine}><span style={S.partyKey}>Web </span>{companyProfile.website}</div>}

                  <div style={{ marginTop: 8 }}>
                    <IdRow label="GSTIN" value={companyProfile.gst} />
                    <IdRow label="PAN" value={companyProfile.pan} />
                    <IdRow label="CIN" value={companyProfile.cin} />
                    <IdRow label="UDYAM" value={companyProfile.udyam} />
                    <IdRow label="IEC" value={companyProfile.iec} />
                    <IdRow label="LUT" value={companyProfile.lut} />
                    <IdRow label="LLP ID" value={companyProfile.llpId} />
                    {companyProfile.purposeCodes && (
                      <div style={{ marginTop: 4 }}>
                        <div style={S.idLabel}>Purpose Codes</div>
                        <div style={{ fontSize: 9.5, color: C.text, marginTop: 1 }}>{companyProfile.purposeCodes}</div>
                      </div>
                    )}
                  </div>
                </div>

                <Party title="Bill To" p={invoice.buyer} />
                <Party title="Ship To" p={consignee} />
              </div>

              {/* ═════════ LINE ITEMS ═════════ */}
              <div style={S.tableBox}>
              <table style={S.tbl}>
                <thead>
                  <tr>
                    <th style={{ ...S.th, width: "5%", textAlign: "left" }}>#</th>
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
                        <td style={{ ...S.td, color: C.faint }}>{String(i + 1).padStart(2, "0")}</td>
                        <td style={S.td}>
                          {item.description && <div style={{ fontWeight: 600, color: C.ink }}>{item.description}</div>}
                          {item.details && <div style={{ fontSize: 9, color: C.muted, marginTop: 2, lineHeight: 1.5 }}>{item.details}</div>}
                        </td>
                        <td style={{ ...S.td, textAlign: "center", color: C.muted }}>{item.sac || item.hsn || "—"}</td>
                        <td style={{ ...S.td, textAlign: "center" }}>{item.quantity}</td>
                        <td style={{ ...S.td, textAlign: "center", color: C.muted }}>{item.unit || "Svc"}</td>
                        <td style={{ ...S.td, ...S.num }}>{formatMoney(item.rateInr, cur)}</td>
                        {showDiscount && (
                          <td style={{ ...S.td, ...S.num }}>{item.discount > 0 ? formatMoney(item.discount, cur) : "—"}</td>
                        )}
                        <td style={{ ...S.td, ...S.num }}>{formatMoney(item.taxable, cur)}</td>
                        <td style={{ ...S.td, ...S.num, fontWeight: 700, color: C.ink }}>{formatMoney(lineTotal, cur)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>

              {/* ═════════ HSN / SAC TAX SUMMARY ═════════ */}
              {gstRate > 0 && hsnRows.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <Label style={{ marginBottom: 6 }}>Tax Summary</Label>
                  <div style={{ ...S.tableBox, marginTop: 0 }}>
                  <table style={S.tbl}>
                    <thead>
                      <tr>
                        <th style={{ ...S.thSoft, textAlign: "left" }}>{codeColumnHeader}</th>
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
                        <th style={{ ...S.thSoft, textAlign: "right" }}>Total Tax</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hsnRows.map((row, i) => (
                        <tr key={i}>
                          <td style={{ ...S.tdSoft, textAlign: "left" }}>{row.hsnSac}</td>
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
                          <td style={{ ...S.tdSoft, ...S.num, fontWeight: 700, color: C.ink }}>{formatMoney(row.totalTax, cur)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              )}

              {/* ═════════ TOTALS ═════════ */}
              <div style={S.totalsWrap}>
                {/* Left: amount in words + payment info */}
                <div style={S.card}>
                  <Label style={{ marginBottom: 4 }}>Amount in Words</Label>
                  <div style={{ fontSize: 10, fontStyle: "italic", lineHeight: 1.6, color: C.text }}>
                    {amountInWords(totals.totalInr, cur)}
                  </div>

                  {(invoice.paymentMode || invoice.paymentTerms || showStatus) && (
                    <div style={{ marginTop: 14, display: "grid", rowGap: 3 }}>
                      {invoice.paymentMode && (
                        <div style={S.kv}><span style={S.kvKey}>Payment Mode</span>{invoice.paymentMode}</div>
                      )}
                      {invoice.paymentTerms && (
                        <div style={S.kv}><span style={S.kvKey}>Payment Terms</span>{invoice.paymentTerms}</div>
                      )}
                      {showStatus && (
                        <div style={S.kv}><span style={S.kvKey}>Status</span>{invoice.paymentStatus}</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right: totals breakdown */}
                <div style={{ ...S.card, flex: "none", width: 300 }}>
                  <TRow label="Subtotal" value={formatMoney(totals.subtotalInr, cur)} muted />
                  {showDiscount && <TRow label="Total Discount" value={`- ${formatMoney(totals.totalDiscount, cur)}`} muted />}
                  <TRow label="Taxable Amount" value={formatMoney(totals.taxableTotal, cur)} muted />
                  {intra ? (
                    <>
                      <TRow label={`CGST (${gstRate / 2}%)`} value={formatMoney(totals.cgstInr, cur)} muted />
                      <TRow label={`SGST (${gstRate / 2}%)`} value={formatMoney(totals.sgstInr, cur)} muted />
                    </>
                  ) : (
                    <TRow label={`IGST (${gstRate}%)`} value={formatMoney(totals.igstInr, cur)} muted />
                  )}
                  {totals.additionalCharges > 0 && (
                    <TRow label={invoice.additionalChargesLabel || "Additional Charges"} value={formatMoney(totals.additionalCharges, cur)} muted />
                  )}
                  {totals.roundOff !== 0 && <TRow label="Round Off" value={formatMoney(totals.roundOff, cur)} muted />}

                  <div style={S.grand}>
                    <span style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.8 }}>
                      Grand Total
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                      {formatMoney(totals.totalInr, cur)}
                    </span>
                  </div>
                </div>
              </div>

              {/* ═════════ BANK DETAILS (+ QR) ═════════ */}
              <div style={S.bankWrap}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Label style={{ marginBottom: 8 }}>Bank Details</Label>
                  <div style={S.bankGrid}>
                    {bankFields.map(([k, v]) => (
                      <div key={k} style={{ minWidth: 0 }}>
                        <div style={S.bankKey}>{k}</div>
                        <div style={S.bankVal}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {invoice.showQr && companyProfile.qrCode && (
                  <div style={{ marginLeft: 20, textAlign: "center" }}>
                    <img src={companyProfile.qrCode} alt="QR" style={{ width: 76, height: 76, objectFit: "contain", display: "block" }} />
                    <div style={{ fontSize: 8, color: C.faint, marginTop: 3, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                      Scan to pay
                    </div>
                  </div>
                )}
              </div>

              {/* ═════════ DECLARATION · PAYMENT DETAILS · NOTES ═════════ */}
              {(invoice.declaration || payment.details || payment.notes) && (
                <div style={{ ...S.card, flex: "none", marginTop: 16 }}>
                  {invoice.declaration && (
                    <div style={{ marginBottom: 12 }}>
                      <Label style={{ marginBottom: 3 }}>Declaration</Label>
                      <div style={{ fontSize: 9.5, lineHeight: 1.6, fontStyle: "italic", color: C.text }}>
                        {invoice.declaration}
                      </div>
                    </div>
                  )}

                  {/* PaymentDetailsRow renders its own <tr>/<td>, so it needs a table parent */}
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <tbody>
                      <PaymentDetailsRow details={payment.details} tdStyle={S.plainCell} />
                    </tbody>
                  </table>

                  {payment.notes && (
                    <div style={{ marginTop: 12 }}>
                      <Label style={{ marginBottom: 3 }}>Notes</Label>
                      <div style={{ fontSize: 9.5, lineHeight: 1.6, whiteSpace: "pre-line", color: C.text }}>
                        {payment.notes}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ═════════ SIGNATURES ═════════ */}
              <div style={S.sigWrap}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 10, color: C.ink, marginBottom: 3 }}>Customer Acknowledgement</div>
                  <div style={{ fontSize: 9, color: C.muted }}>Received goods/services in good condition</div>
                  <div style={{ marginTop: 46, width: 190, borderTop: `1px solid ${C.line}`, paddingTop: 5, fontSize: 9, color: C.muted }}>
                    Signature &amp; Stamp
                  </div>
                </div>

                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontSize: 10, color: C.ink, marginBottom: 4 }}>For {companyProfile.name}</div>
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
                  <div style={{ width: 190, borderTop: `1px solid ${C.line}`, paddingTop: 5, fontSize: 9, color: C.text, fontWeight: 600 }}>
                    {companyProfile.signatory || "Authorised Signatory"}
                  </div>
                </div>
              </div>

              {/* ═════════ FOOTER ═════════ */}
              <div style={S.footer}>
                <div>This is a computer-generated invoice. No signature required.</div>
                <div style={{ marginTop: 2 }}>Thank you for your business.</div>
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
    fontFamily: "'Inter', 'Helvetica Neue', Arial, Helvetica, sans-serif",
    fontSize: 10,
    color: C.text,
    padding: "40px 44px 32px",
    boxSizing: "border-box",
    lineHeight: 1.45,
  },

  /* header */
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 20,
    borderBottom: `2px solid ${C.ink}`,
  },
  card: {
    flex: 1,
    minWidth: 0,
    boxSizing: "border-box",
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    padding: "12px 14px",
    background: "#fff",
  },
  tableBox: {
    marginTop: 16,
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    overflow: "hidden",
  },
  brand: { display: "flex", alignItems: "center", gap: 14, minWidth: 0, maxWidth: "55%" },
  logo: { maxWidth: 84, maxHeight: 64, objectFit: "contain", display: "block", flexShrink: 0 },
  coName: { fontWeight: 700, fontSize: 15, color: C.ink, letterSpacing: "-0.01em" },
  coTag: { fontSize: 10, color: C.muted, marginTop: 2 },
  titleMain: {
    fontWeight: 300,
    fontSize: 26,
    color: C.ink,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    textTransform: "none",
  },
  titleSub: { fontSize: 10.5, color: C.muted, marginTop: 4 },
  titleNo: { fontSize: 11, color: C.muted, marginTop: 4, fontVariantNumeric: "tabular-nums" },
  pill: {
    display: "inline-block",
    marginTop: 8,
    padding: "2px 11px",
    borderRadius: 999,
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.08em",
  },

  /* meta grid */
  metaGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    columnGap: 20,
    rowGap: 14,
    marginTop: 16,
    padding: "14px 16px",
    background: C.tint,
    border: `1px solid ${C.line}`,
    borderRadius: 8,
  },
  metaItem: { minWidth: 0 },
  metaValue: { fontSize: 10.5, fontWeight: 600, color: C.ink, marginTop: 2, wordBreak: "break-word" },

  /* generic label */
  label: {
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: C.faint,
  },

  /* parties */
  parties: {
    display: "flex",
    gap: 12,
    marginTop: 16,
    alignItems: "stretch",
  },
  partyName: { fontWeight: 700, fontSize: 11, color: C.ink, marginBottom: 2 },
  partyLine: { fontSize: 9.5, color: C.text, lineHeight: 1.65, wordBreak: "break-word" },
  partyKey: { color: C.faint },
  idRow: { display: "flex", gap: 6, fontSize: 9.5, lineHeight: 1.65 },
  idLabel: { fontSize: 8, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, minWidth: 40 },
  idValue: { color: C.ink, fontWeight: 600, wordBreak: "break-word" },

  /* tables */
  tbl: { width: "100%", borderCollapse: "collapse" },
  th: {
    padding: "9px 6px",
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: C.muted,
    background: C.tint,
    borderBottom: `1.5px solid ${C.ink}`,
    verticalAlign: "middle",
  },
  td: {
    padding: "11px 6px",
    fontSize: 10,
    borderBottom: `1px solid ${C.lineSoft}`,
    verticalAlign: "top",
  },
  thSoft: {
    padding: "7px 6px",
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: C.muted,
    background: C.tint,
    borderBottom: `1px solid ${C.line}`,
  },
  tdSoft: {
    padding: "7px 6px",
    fontSize: 9.5,
    color: C.text,
    borderBottom: `1px solid ${C.lineSoft}`,
  },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },

  /* totals */
  totalsWrap: { display: "flex", justifyContent: "space-between", alignItems: "stretch", gap: 12, marginTop: 16 },
  tRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "6px 0",
    fontSize: 10,
    borderBottom: `1px solid ${C.lineSoft}`,
  },
  grand: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    padding: "10px 14px",
    background: C.accent,
    color: "#fff",
    borderRadius: 6,
  },
  kv: { fontSize: 10, color: C.ink },
  kvKey: { display: "inline-block", width: 92, color: C.muted },

  /* bank */
  bankWrap: {
    display: "flex",
    alignItems: "center",
    marginTop: 16,
    padding: "14px 16px",
    background: C.tint,
    border: `1px solid ${C.line}`,
    borderRadius: 8,
  },
  bankGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", columnGap: 18, rowGap: 9 },
  bankKey: { fontSize: 8, color: C.faint, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700 },
  bankVal: { fontSize: 10, color: C.ink, fontWeight: 600, marginTop: 1, wordBreak: "break-word" },

  /* payment details row cell */
  plainCell: { padding: "6px 0", fontSize: 9.5, lineHeight: 1.6, color: C.text, border: "none" },

  /* signature */
  sigWrap: {
    display: "flex",
    gap: 40,
    marginTop: 16,
    padding: "14px 18px 16px",
    border: `1px solid ${C.line}`,
    borderRadius: 8,
  },

  /* footer */
  footer: {
    textAlign: "center",
    marginTop: 26,
    fontSize: 8.5,
    color: C.faint,
    letterSpacing: "0.02em",
  },
};