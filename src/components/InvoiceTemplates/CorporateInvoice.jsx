// export default function CorporateInvoice({ invoice, companyProfile, invoiceRef, bankAccounts }) {
//   return <div ref={invoiceRef}>Hello — CorporateInvoice</div>;
// }

import { useEffect, useRef, useState } from "react";
import { amountInWords, calculateInvoiceTotals, formatMoney } from "../../utils/invoice";
import { INVOICE_TYPES } from "../../data/defaults";
import { getInvoicePaymentDetails } from "../../utils/paymentDetails";
import PaymentDetailsRow from "../PaymentDetailsRow";

/* ════════════════════════════════════════════════════════════════════
   CORPORATE PROFESSIONAL INVOICE TEMPLATE  (v2 — new layout)
   Inspired by modern Canva-style corporate invoices:
   - Top accent bar, logo + company block on the left, BIG title on the right
   - Registration-ID strip, bordered key-facts strip (No / Date / Due / Terms…)
   - Billed To | Shipped To with underlined section labels (no heavy boxes)
   - Navy table header, clean hairline rows
   - Words + payment info on the left, totals with navy "Grand Total" bar on right
   - "Payment Information" section (bank + QR), Terms, signatures
   - Footer: Thank-you line + contact details, bottom accent bar
   Every field from the original template is preserved.
   ════════════════════════════════════════════════════════════════════ */

const PAGE_W = 794;

const C = {
  navy: "#10264a",
  blue: "#1d4ed8",
  gold: "#b8934a",
  ink: "#0f172a",
  text: "#1e293b",
  muted: "#64748b",
  faint: "#94a3b8",
  line: "#cbd5e1",
  lineSoft: "#e2e8f0",
  tint: "#f1f5f9",
  tintBlue: "#eef3fb",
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

/** Section label with a navy underline (used above every section) */
function SecLabel({ children, style }) {
  return <div style={{ ...S.secLabel, ...style }}>{children}</div>;
}

/** "GSTIN: value" chip used in the registration strip */
function IdChip({ label, value }) {
  if (!value) return null;
  return (
    <div style={S.idChip}>
      <span style={S.idLabel}>{label}</span>
      <span style={S.idValue}>{value}</span>
    </div>
  );
}

/** Billed-To / Shipped-To column */
function Party({ title, p }) {
  if (!p) return <div style={{ flex: 1 }} />;
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <SecLabel>{title}</SecLabel>
      {p.companyName && <div style={S.partyName}>{p.companyName}</div>}
      {p.customerName && <div style={S.partyLine}><span style={S.partyKey}>Name: </span>{p.customerName}</div>}
      {p.registrationId && <div style={S.partyLine}><span style={S.partyKey}>Company Reg. ID: </span>{p.registrationId}</div>}
      {p.addressLine1 && <div style={S.partyLine}><span style={S.partyKey}>Address: </span>{p.addressLine1}</div>}
      {p.state && (
        <div style={S.partyLine}>
          <span style={S.partyKey}>State: </span>
          {p.state}
          {p.stateCode ? ` (${p.stateCode})` : ""}
        </div>
      )}
      {p.country && <div style={S.partyLine}><span style={S.partyKey}>Country: </span>{p.country}</div>}
      {p.taxId && <div style={S.partyLine}><span style={S.partyKey}>GSTIN / Tax ID: </span><b>{p.taxId}</b></div>}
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
  const bankFields = [
    ["Beneficiary", bank.beneficiary],
    ["Bank Name", bank.bankName],
    ["Account No", bank.accountNumber],
    ["IFSC Code", bank.ifsc],
    ["Branch", bank.branch],
    ["Bank Address", bank.bankAddress],
    ["Pincode", bank.pincode],
    ["SWIFT Code", bank.swiftCode],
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
    companyProfile.llpId;

  /* Key-facts strip: every invoice meta field, laid out in a 4-column grid */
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
  // pad to a multiple of 4 so the grid has no ragged edge
  while (metaCells.length % 4 !== 0) metaCells.push(["", ""]);

  const hasFooterContact = companyProfile.phone || companyProfile.email || companyProfile.website;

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
              {/* ═════════ TOP ACCENT BAR ═════════ */}
              <div style={S.topBar}>
                <div style={{ flex: 1, background: C.navy }} />
                <div style={{ width: 110, background: C.gold }} />
              </div>

              <div style={S.body}>
                {/* ═════════ HEADER: company (left) | big title (right) ═════════ */}
                <div style={S.header}>
                  <div style={S.brand}>
                    {companyProfile.logo && <img src={companyProfile.logo} alt="logo" style={S.logo} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={S.coName}>{companyProfile.name}</div>
                      {companyProfile.tagline && <div style={S.coTag}>{companyProfile.tagline}</div>}
                      <div style={{ height: 5 }} />
                      {companyProfile.addressLine1 && <div style={S.coAddr}>{companyProfile.addressLine1}</div>}
                      {companyProfile.addressLine2 && <div style={S.coAddr}>{companyProfile.addressLine2}</div>}
                      {companyProfile.state && (
                        <div style={S.coAddr}>
                          State: {companyProfile.state}
                          {companyProfile.stateCode ? ` (${companyProfile.stateCode})` : ""}
                        </div>
                      )}
                      {companyProfile.country && <div style={S.coAddr}>Country: {companyProfile.country}</div>}
                    </div>
                  </div>

                  <div style={{ textAlign: "right", maxWidth: "52%" }}>
                    {/* SECURITY: plain text only — never dangerouslySetInnerHTML for user content */}
                    <div style={S.titleMain}>{title}</div>
                    {invoice.invoiceSubtitle && <div style={S.titleSub}>{invoice.invoiceSubtitle}</div>}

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
                            background: "#ede9fe",
                            color: "#6d28d9",
                            border: "1px solid #c4b5fd",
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

                {/* ═════════ REGISTRATION IDS STRIP ═════════ */}
                {(hasIdentifiers || companyProfile.purposeCodes) && (
                  <div style={S.idStrip}>
                    <IdChip label="GSTIN" value={companyProfile.gst} />
                    <IdChip label="PAN" value={companyProfile.pan} />
                    <IdChip label="CIN" value={companyProfile.cin} />
                    <IdChip label="UDYAM" value={companyProfile.udyam} />
                    <IdChip label="IEC" value={companyProfile.iec} />
                    <IdChip label="LUT" value={companyProfile.lut} />
                    <IdChip label="LLP ID" value={companyProfile.llpId} />
                    <IdChip label="Purpose Codes" value={companyProfile.purposeCodes} />
                  </div>
                )}

                {/* ═════════ KEY-FACTS STRIP ═════════ */}
                <div style={S.metaGrid}>
                  {metaCells.map(([label, value], i) => (
                    <div key={i} style={S.metaCell}>
                      {label && <div style={S.metaLabel}>{label}</div>}
                      {value && <div style={S.metaValue}>{value}</div>}
                    </div>
                  ))}
                </div>

                {/* ═════════ BILLED TO | SHIPPED TO ═════════ */}
                <div style={S.parties}>
                  <Party title="Billed To" p={invoice.buyer} />
                  <div style={{ width: 1, background: C.line }} />
                  <Party title="Shipped To" p={consignee} />
                </div>

                {/* ═════════ LINE ITEMS ═════════ */}
                <table style={{ ...S.tbl, marginTop: 20 }}>
                  <thead>
                    <tr>
                      <th style={{ ...S.th, width: "5%", textAlign: "center" }}>SI.No</th>
                      <th style={{ ...S.th, width: showDiscount ? "32%" : "37%", textAlign: "left", paddingLeft: 8 }}>Description</th>
                      <th style={{ ...S.th, width: "10%", textAlign: "center" }}>{codeColumnHeader}</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Qty</th>
                      <th style={{ ...S.th, width: "6%", textAlign: "center" }}>Unit</th>
                      <th style={{ ...S.th, width: "12%", textAlign: "right" }}>Rate ({cur})</th>
                      {showDiscount && <th style={{ ...S.th, width: "9%", textAlign: "right" }}>Disc.</th>}
                      <th style={{ ...S.th, width: "12%", textAlign: "right" }}>Taxable</th>
                      <th style={{ ...S.th, width: "12%", textAlign: "right", paddingRight: 8 }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.items.map((item, i) => {
                      const taxAmt = Math.round(((item.taxable * gstRate) / 100) * 100) / 100;
                      const lineTotal = item.taxable + taxAmt;
                      return (
                        <tr key={item.id}>
                          <td style={{ ...S.td, textAlign: "center", color: C.muted }}>{i + 1}</td>
                          <td style={{ ...S.td, paddingLeft: 8 }}>
                            {item.description && <div style={{ fontWeight: 700, color: C.ink }}>{item.description}</div>}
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
                          <td style={{ ...S.td, ...S.num, paddingRight: 8, fontWeight: 700, color: C.ink }}>{formatMoney(lineTotal, cur)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div style={{ height: 2, background: C.navy }} />

                {/* ═════════ HSN / SAC TAX SUMMARY ═════════ */}
                {gstRate > 0 && hsnRows.length > 0 && (
                  <div style={{ marginTop: 18 }}>
                    <SecLabel>Tax Summary</SecLabel>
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
                          <th style={{ ...S.thSoft, textAlign: "right", paddingRight: 8 }}>Total Tax</th>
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
                            <td style={{ ...S.tdSoft, ...S.num, paddingRight: 8, fontWeight: 700, color: C.ink }}>{formatMoney(row.totalTax, cur)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* ═════════ WORDS + PAYMENT INFO  |  TOTALS ═════════ */}
                <div style={S.lower}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={S.words}>
                      <div style={S.wordsLabel}>Amount in Words</div>
                      <div style={{ fontSize: 10.5, fontStyle: "italic", fontWeight: 600, lineHeight: 1.55, color: C.ink }}>
                        {amountInWords(totals.totalInr, cur)}
                      </div>
                    </div>

                    {(invoice.paymentMode || invoice.paymentTerms || showStatus) && (
                      <div style={{ marginTop: 12, fontSize: 10, display: "grid", rowGap: 3 }}>
                        {invoice.paymentMode && (
                          <div><span style={S.kvKey}>Payment Mode</span><b>{invoice.paymentMode}</b></div>
                        )}
                        {invoice.paymentTerms && (
                          <div><span style={S.kvKey}>Payment Terms</span><b>{invoice.paymentTerms}</b></div>
                        )}
                        {showStatus && (
                          <div><span style={S.kvKey}>Status</span><b>{invoice.paymentStatus}</b></div>
                        )}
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
                      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                        Grand Total
                      </span>
                      <span style={{ fontSize: 15, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                        {formatMoney(totals.totalInr, cur)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ═════════ PAYMENT INFORMATION (bank + QR) ═════════ */}
                <div style={{ marginTop: 24 }}>
                  <SecLabel>Payment Information</SecLabel>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 20 }}>
                    <div style={S.bankGrid}>
                      {bankFields.map(([k, v]) => (
                        <div key={k} style={S.bankRow}>
                          <span style={S.bankKey}>{k}</span>
                          <span style={S.bankColon}>:</span>
                          <span style={S.bankVal}>{v}</span>
                        </div>
                      ))}
                    </div>
                    {invoice.showQr && companyProfile.qrCode && (
                      <div style={{ textAlign: "center", flexShrink: 0 }}>
                        <img src={companyProfile.qrCode} alt="QR" style={{ width: 80, height: 80, objectFit: "contain", display: "block" }} />
                        <div style={{ fontSize: 8, color: C.muted, marginTop: 3, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700 }}>
                          Scan to pay
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ═════════ TERMS · DECLARATION · PAYMENT DETAILS · NOTES ═════════ */}
                {(invoice.declaration || payment.details || payment.notes) && (
                  <div style={{ marginTop: 22 }}>
                    <SecLabel>Terms &amp; Conditions</SecLabel>
                    {invoice.declaration && (
                      <div style={{ fontSize: 9.5, lineHeight: 1.65, marginBottom: 8 }}>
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
                      <div style={{ fontSize: 9.5, lineHeight: 1.65, whiteSpace: "pre-line", marginTop: 8 }}>
                        <b>Notes: </b>
                        {payment.notes}
                      </div>
                    )}
                  </div>
                )}

                {/* ═════════ SIGNATURES ═════════ */}
                <div style={S.sigRow}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 10, color: C.navy, marginBottom: 3 }}>Customer Acknowledgement</div>
                    <div style={{ fontSize: 9, color: C.muted }}>Received goods/services in good condition</div>
                    <div style={{ marginTop: 46, width: 190, borderTop: `1px solid ${C.faint}`, paddingTop: 5, fontSize: 9, color: C.muted }}>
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
                          style={{ height: 60, maxWidth: 180, objectFit: "contain" }}
                        />
                      ) : (
                        <div style={{ height: 60 }} />
                      )}
                    </div>
                    <div style={{ width: 190, borderTop: `1px solid ${C.faint}`, paddingTop: 5, fontSize: 9, color: C.text, fontWeight: 700 }}>
                      {companyProfile.signatory || "Authorised Signatory"}
                    </div>
                  </div>
                </div>

                {/* ═════════ FOOTER: thank-you + contact ═════════ */}
                <div style={S.footer}>
                  <div>
                    <div style={S.thanks}>Thank you for your business</div>
                    <div style={{ fontSize: 8.5, color: C.faint, marginTop: 3 }}>
                      This is a computer-generated invoice. No signature required.
                    </div>
                  </div>
                  {hasFooterContact && (
                    <div style={{ textAlign: "right" }}>
                      {companyProfile.phone && <div style={S.footLine}>Ph: {companyProfile.phone}</div>}
                      {companyProfile.email && <div style={S.footLine}>Email: {companyProfile.email}</div>}
                      {companyProfile.website && <div style={S.footLine}>Web: {companyProfile.website}</div>}
                    </div>
                  )}
                </div>
              </div>

              {/* ═════════ BOTTOM ACCENT BAR ═════════ */}
              <div style={S.topBar}>
                <div style={{ width: 110, background: C.gold }} />
                <div style={{ flex: 1, background: C.navy }} />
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
    fontFamily: "'Segoe UI', 'Helvetica Neue', Arial, Helvetica, sans-serif",
    fontSize: 10,
    color: C.text,
    padding: 0,
    boxSizing: "border-box",
    lineHeight: 1.45,
  },
  body: { padding: "24px 38px 22px" },
  topBar: { display: "flex", height: 10 },

  /* header */
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 16,
    borderBottom: `2px solid ${C.navy}`,
  },
  brand: { display: "flex", alignItems: "flex-start", gap: 14, minWidth: 0, maxWidth: "50%" },
  logo: { maxWidth: 84, maxHeight: 70, objectFit: "contain", display: "block", flexShrink: 0 },
  coName: { fontWeight: 700, fontSize: 15, color: C.navy, letterSpacing: "0.01em" },
  coTag: { fontSize: 9.5, color: C.muted, marginTop: 1 },
  coAddr: { fontSize: 9.5, lineHeight: 1.6, color: C.text },
  titleMain: {
    fontWeight: 800,
    fontSize: 34,
    color: C.navy,
    letterSpacing: "0.03em",
    textTransform: "uppercase",
    lineHeight: 1.05,
    wordBreak: "break-word",
  },
  titleSub: { fontSize: 10.5, color: C.muted, marginTop: 4 },
  pill: {
    display: "inline-block",
    marginTop: 8,
    padding: "2px 12px",
    borderRadius: 3,
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.1em",
  },

  /* registration strip */
  idStrip: {
    display: "flex",
    flexWrap: "wrap",
    columnGap: 22,
    rowGap: 3,
    padding: "8px 0",
    borderBottom: `1px solid ${C.line}`,
  },
  idChip: { display: "flex", gap: 6, fontSize: 9.5 },
  idLabel: { fontSize: 8, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted, paddingTop: 1 },
  idValue: { color: C.ink, fontWeight: 700 },

  /* key facts grid */
  metaGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 1,
    background: C.line,
    border: `1px solid ${C.line}`,
    marginTop: 16,
  },
  metaCell: { background: "#fff", padding: "8px 12px", minHeight: 36, boxSizing: "border-box" },
  metaLabel: { fontSize: 8, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: C.muted },
  metaValue: { fontSize: 10.5, fontWeight: 700, color: C.navy, marginTop: 2, wordBreak: "break-word" },

  /* section label */
  secLabel: {
    fontSize: 9,
    fontWeight: 800,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: C.navy,
    paddingBottom: 4,
    marginBottom: 8,
    borderBottom: `2px solid ${C.navy}`,
  },

  /* parties */
  parties: { display: "flex", gap: 20, marginTop: 20, alignItems: "stretch" },
  partyName: { fontWeight: 700, fontSize: 11.5, color: C.ink, marginBottom: 3 },
  partyLine: { fontSize: 9.5, lineHeight: 1.65, color: C.text, wordBreak: "break-word" },
  partyKey: { color: C.muted },

  /* tables */
  tbl: { width: "100%", borderCollapse: "collapse" },
  th: {
    padding: "9px 6px",
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#fff",
    background: C.navy,
    verticalAlign: "middle",
  },
  td: {
    padding: "10px 6px",
    fontSize: 10,
    borderBottom: `1px solid ${C.lineSoft}`,
    verticalAlign: "top",
  },
  thSoft: {
    padding: "7px 6px",
    fontSize: 8.5,
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: C.navy,
    background: C.tintBlue,
  },
  tdSoft: {
    padding: "7px 6px",
    fontSize: 9.5,
    color: C.text,
    borderBottom: `1px solid ${C.lineSoft}`,
  },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },

  /* words + totals */
  lower: { display: "flex", gap: 24, marginTop: 20, alignItems: "flex-start" },
  words: {
    padding: "10px 14px",
    background: C.tintBlue,
    borderLeft: `4px solid ${C.gold}`,
  },
  wordsLabel: {
    fontSize: 8,
    fontWeight: 800,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: C.navy,
    marginBottom: 4,
  },
  kvKey: { display: "inline-block", width: 96, color: C.muted },
  totals: { width: 290, flexShrink: 0 },
  tRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "6px 4px",
    fontSize: 10,
    borderBottom: `1px solid ${C.lineSoft}`,
  },
  grand: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
    padding: "11px 12px",
    background: C.navy,
    color: "#fff",
  },

  /* bank */
  bankGrid: { flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 24, rowGap: 4 },
  bankRow: { display: "flex", fontSize: 9.5, lineHeight: 1.55, minWidth: 0 },
  bankKey: { width: 92, flexShrink: 0, color: C.muted, fontWeight: 600 },
  bankColon: { width: 10, flexShrink: 0, color: C.muted },
  bankVal: { color: C.ink, fontWeight: 700, wordBreak: "break-word", minWidth: 0 },

  /* payment details cell */
  plainCell: { padding: "4px 0", fontSize: 9.5, lineHeight: 1.6, color: C.text, border: "none" },

  /* signature */
  sigRow: {
    display: "flex",
    gap: 40,
    marginTop: 26,
    paddingTop: 14,
    borderTop: `1px solid ${C.line}`,
  },

  /* footer */
  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 22,
    paddingTop: 12,
    borderTop: `2px solid ${C.navy}`,
  },
  thanks: { fontSize: 10.5, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: C.navy },
  footLine: { fontSize: 9, color: C.text, lineHeight: 1.55 },
};