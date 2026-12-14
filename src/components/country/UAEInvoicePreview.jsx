// ─────────────────────────────────────────────
// UAEInvoicePreview — bilingual (English / Arabic) A4 template for UAE
// Tax Invoice, Simplified Tax Invoice, Invoice (non-VAT-registered supplier),
// Proforma, Commercial Invoice and Tax Credit Note.
//
// Rendered at 794px wide so the existing html2canvas → jsPDF pipeline
// (utils/invoice.js buildInvoicePdf) produces the PDF. Only font weights
// 400/700 are used (html2canvas mis-measures synthetic weights), and Arabic
// runs are isolated in dir="rtl" spans so they shape correctly in the PDF.
// ─────────────────────────────────────────────
import { UAE_INVOICE_KINDS, UAE_CREDIT_NOTE, tryCalcUAEDocument, sellerSnapshot, amountInWordsAED, categoryLabel } from "../../country/uae/uaeDocuments";
import { formatCurrency } from "../../country/currency";

const C = { ink: "#111827", sub: "#4b5563", faint: "#6b7280", line: "#cbd5e1", soft: "#f3f4f6", head: "#1f2937", brand: "#1e3a8a" };
const B = `1px solid ${C.line}`;
const money = (v, c) => formatCurrency(v ?? 0, c);
const amt = (v) => Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const d = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");

/** English label with its Arabic equivalent underneath (or beside). */
function Bi({ en, ar, inline = false, arSize = 8.5, color }) {
  return (
    <span style={{ display: inline ? "inline" : "block", color }}>
      <span>{en}</span>
      {ar && (
        <span dir="rtl" lang="ar" style={{ display: inline ? "inline" : "block", fontSize: arSize, color: color || C.faint, unicodeBidi: "isolate", marginLeft: inline ? 6 : 0 }}>
          {ar}
        </span>
      )}
    </span>
  );
}

const TH = ({ children, align = "left", w }) => (
  <th style={{ border: B, background: C.head, color: "#fff", padding: "5px 6px", textAlign: align, fontSize: 9, fontWeight: 700, width: w, verticalAlign: "top" }}>{children}</th>
);
const TD = ({ children, align = "left", bold, bg }) => (
  <td style={{ border: B, padding: "6px", textAlign: align, verticalAlign: "top", fontWeight: bold ? 700 : 400, background: bg }}>{children}</td>
);

/** English on the left, Arabic on the right — for label cells. */
function Split({ en, ar, arSize = 8.5, color }) {
  return (
    <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, color }}>
      <span>{en}</span>
      <span dir="rtl" lang="ar" style={{ fontSize: arSize, color: color || C.faint, unicodeBidi: "isolate", fontWeight: 400 }}>{ar}</span>
    </span>
  );
}

const signedMoney = (v, cur) => (Number(v) < 0 ? `− ${money(Math.abs(v), cur)}` : money(v, cur));

function MetaRow({ en, ar, value }) {
  return (
    <tr>
      <td style={{ border: B, background: C.soft, padding: "5px 8px", width: "50%", textAlign: "left" }}><Split en={en} ar={ar} arSize={8.5} /></td>
      <td style={{ border: B, padding: "4px 8px", fontWeight: 700, verticalAlign: "middle" }}>{value || "—"}</td>
    </tr>
  );
}

function PartyBox({ title, titleAr, lines, trn, trnLabel = "TRN", showTrn }) {
  return (
    <td style={{ border: B, padding: 0, verticalAlign: "top", width: "50%" }}>
      <div style={{ background: C.soft, borderBottom: B, padding: "5px 9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
        <span>{title}</span><span dir="rtl" lang="ar" style={{ fontWeight: 400, color: C.faint, unicodeBidi: "isolate" }}>{titleAr}</span>
      </div>
      <div style={{ padding: "7px 9px", lineHeight: 1.55, minHeight: 64 }}>
        {lines.filter(Boolean).map((l, i) => (
          <div key={i} style={i === 0 ? { fontWeight: 700, fontSize: 11 } : undefined}>{l}</div>
        ))}
        {showTrn && (
          <div style={{ marginTop: 4 }}>
            <span style={{ color: C.sub }}>{trnLabel}: </span><b>{trn || "—"}</b>
          </div>
        )}
      </div>
    </td>
  );
}

export default function UAEInvoicePreview({ doc, companyProfile = {}, bankAccounts = [], previewRef }) {
  const isCN = doc.docType === "credit_note";
  const kind = isCN ? UAE_CREDIT_NOTE : (UAE_INVOICE_KINDS[doc.invoiceKind] || UAE_INVOICE_KINDS.tax);
  const calc = doc.taxSnapshot || tryCalcUAEDocument(doc).calc;
  const seller = doc.sellerSnapshot || sellerSnapshot(companyProfile);
  const cur = doc.currency || "AED";
  const isDraft = !doc.status || doc.status === "draft";
  const number = isCN ? doc.creditNoteNumber : doc.invoiceNumber;
  const showVat = isCN || kind.isTaxDocument || (calc?.totalVat || 0) > 0;
  const buyer = doc.buyer || {};
  const lineCalc = new Map((calc?.items || []).map((l) => [l.id, l]));
  const bank = bankAccounts.find((a) => a.id === doc.selectedBankAccountId) || bankAccounts.find((a) => a.isDefault) || {
    beneficiary: companyProfile.name, bankName: companyProfile.bankName, accountNumber: companyProfile.accountNumber,
    iban: companyProfile.iban, swiftCode: companyProfile.swiftCode, branch: companyProfile.branch,
  };
  const hasBank = Boolean(bank?.bankName || bank?.iban || bank?.accountNumber);
  const sellerAddress = [seller.address, [seller.emirate, "United Arab Emirates"].filter(Boolean).join(", "), seller.poBox ? `P.O. Box ${seller.poBox}` : ""].filter(Boolean);
  const items = doc.items || [];
  const fillerRows = Math.max(0, 4 - items.length);
  const colCount = showVat ? 9 : 7;

  const meta = isCN
    ? [
        ["Credit Note No.", "رقم الإشعار الدائن", number || "DRAFT"],
        ["Credit Note Date", "تاريخ الإشعار", d(doc.issueDate)],
        ["Original Invoice", "الفاتورة الأصلية", doc.originalInvoiceNumber],
        ["Original Invoice Date", "تاريخ الفاتورة الأصلية", d(doc.originalInvoiceDate)],
        ["Currency", "العملة", cur],
      ]
    : [
        ["Invoice No.", "رقم الفاتورة", number || "DRAFT"],
        ["Invoice Date", "تاريخ الفاتورة", d(doc.invoiceDate)],
        ["Date of Supply", "تاريخ التوريد", d(doc.supplyDate)],
        ["Due Date", "تاريخ الاستحقاق", d(doc.dueDate)],
        ["Place of Supply", "مكان التوريد", doc.placeOfSupply],
        ["Currency", "العملة", cur],
        ...(doc.poNumber ? [["PO Number", "رقم أمر الشراء", doc.poNumber]] : []),
        ...(doc.reference ? [["Reference", "المرجع", doc.reference]] : []),
      ];

  const totals = [
    ["Subtotal", "المجموع الفرعي", calc?.subtotal],
    ...((calc?.totalDiscount || 0) > 0 ? [["Discount", "الخصم", -calc.totalDiscount]] : []),
    [showVat ? "Total Excluding VAT" : "Total", showVat ? "الإجمالي غير شامل الضريبة" : "الإجمالي", calc?.totalExclVat],
    ...(showVat ? [["Total VAT", "إجمالي ضريبة القيمة المضافة", calc?.totalVat]] : []),
    ...((calc?.roundingAdjustment || 0) !== 0 ? [["Rounding", "التقريب", calc.roundingAdjustment]] : []),
  ];

  return (
    <div style={{ width: 794 }}>
      <div ref={previewRef} style={{
        width: 794, minHeight: 1100, background: "#fff", color: C.ink, fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: 10, lineHeight: 1.4, padding: "26px 30px 60px", boxSizing: "border-box", position: "relative",
        letterSpacing: "normal", wordSpacing: "normal",
      }}>
        {isDraft && (
          <div style={{ position: "absolute", top: 430, left: 0, right: 0, textAlign: "center", fontSize: 110, fontWeight: 700,
            color: "rgba(148,163,184,0.13)", transform: "rotate(-28deg)", pointerEvents: "none", letterSpacing: "0.08em" }}>DRAFT</div>
        )}

        {/* ── Header: seller | document title ── */}
        <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody><tr>
          <td style={{ verticalAlign: "top", width: "58%", paddingRight: 12 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              {companyProfile.logo && <img src={companyProfile.logo} alt="" style={{ maxWidth: 110, maxHeight: 70, objectFit: "contain" }} />}
              <div style={{ lineHeight: 1.5 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: C.brand }}>{seller.name || "Company name"}</div>
                {seller.tradeName && seller.tradeName !== seller.name && <div style={{ color: C.sub }}>Trading as {seller.tradeName}</div>}
                {sellerAddress.map((l, i) => <div key={i} style={{ color: C.sub }}>{l}</div>)}
                {(seller.phone || seller.email) && <div style={{ color: C.sub }}>{[seller.phone && `Tel: ${seller.phone}`, seller.email].filter(Boolean).join("  ·  ")}</div>}
                {seller.website && <div style={{ color: C.sub }}>{seller.website}</div>}
                {seller.trn && (
                  <div style={{ marginTop: 5, display: "inline-block", border: `1px solid ${C.brand}`, padding: "2px 8px", borderRadius: 3 }}>
                    <b>TRN:</b> {seller.trn} <span dir="rtl" lang="ar" style={{ color: C.faint, unicodeBidi: "isolate", marginLeft: 6 }}>الرقم الضريبي</span>
                  </div>
                )}
              </div>
            </div>
          </td>
          <td style={{ verticalAlign: "top", textAlign: "right" }}>
            <div style={{ borderTop: `4px solid ${C.brand}`, background: C.soft, padding: "8px 12px", textAlign: "center" }}>
              <div style={{ fontSize: 19, fontWeight: 700, color: C.head, letterSpacing: "0.06em" }}>{kind.title}</div>
              <div dir="rtl" lang="ar" style={{ fontSize: 15, color: C.head, unicodeBidi: "isolate", marginTop: 2 }}>{kind.titleAr}</div>
            </div>
            {!isCN && doc.invoiceKind === "invoice" && (
              <div style={{ fontSize: 8.5, color: C.faint, marginTop: 4, textAlign: "center" }}>Supplier is not registered for VAT — no VAT charged.</div>
            )}
            {!isCN && ["proforma", "commercial"].includes(doc.invoiceKind) && (
              <div style={{ fontSize: 8.5, color: "#92400e", marginTop: 4, textAlign: "center" }}>This document is not a tax invoice.</div>
            )}
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8, fontSize: 9.5 }}><tbody>
              {meta.map(([en, ar, v]) => <MetaRow key={en} en={en} ar={ar} value={v} />)}
            </tbody></table>
          </td>
        </tr></tbody></table>

        {/* ── Parties ── */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}><tbody><tr>
          <PartyBox
            title={isCN ? "Credit To" : "Bill To"} titleAr={isCN ? "دائن إلى" : "فاتورة إلى"}
            lines={[buyer.companyName || buyer.name || "—", buyer.companyName && buyer.name && buyer.name !== buyer.companyName ? `Attn: ${buyer.name}` : "",
              buyer.address, [buyer.emirate, buyer.country].filter(Boolean).join(", "),
              [buyer.phone, buyer.email].filter(Boolean).join("  ·  ")]}
            trn={buyer.trn} showTrn={showVat}
            trnLabel={buyer.trn ? "Customer TRN" : "Customer TRN (not registered)"}
          />
          {isCN ? (
            <PartyBox title="Reason for Credit" titleAr="سبب الإشعار"
              lines={[doc.reason, doc.reasonDetail, `Against invoice ${doc.originalInvoiceNumber} dated ${d(doc.originalInvoiceDate)}`]} />
          ) : (
            <PartyBox title="Ship To" titleAr="الشحن إلى"
              lines={doc.shipTo && doc.shipTo.sameAsBuyer === false
                ? [doc.shipTo.name || "—", doc.shipTo.address, [doc.shipTo.emirate, doc.shipTo.country].filter(Boolean).join(", ")]
                : ["Same as billing address"]} />
          )}
        </tr></tbody></table>

        {/* ── Line items ── */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}>
          <thead>
            <tr>
              <TH align="center" w={26}><Bi en="#" ar="م" color="#fff" /></TH>
              <TH><Bi en="Description" ar="الوصف" color="#fff" /></TH>
              <TH align="right" w={60}><Bi en="Qty" ar="الكمية" color="#fff" /></TH>
              <TH align="right" w={74}><Bi en="Unit Price" ar="سعر الوحدة" color="#fff" /></TH>
              <TH align="right" w={62}><Bi en="Discount" ar="الخصم" color="#fff" /></TH>
              <TH align="right" w={82}><Bi en="Taxable Amt" ar="المبلغ الخاضع للضريبة" color="#fff" /></TH>
              {showVat && <TH align="center" w={44}><Bi en="VAT %" ar="النسبة" color="#fff" /></TH>}
              {showVat && <TH align="right" w={66}><Bi en="VAT Amt" ar="مبلغ الضريبة" color="#fff" /></TH>}
              <TH align="right" w={84}><Bi en={`Total (${cur})`} ar="الإجمالي" color="#fff" /></TH>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => {
              const lc = lineCalc.get(it.id) || {};
              const disc = (lc.lineDiscount || 0) + (lc.invoiceDiscountShare || 0);
              return (
                <tr key={it.id || i} style={{ background: i % 2 ? "#fafafa" : "#fff" }}>
                  <TD align="center">{i + 1}</TD>
                  <TD>
                    <div style={{ fontWeight: 700 }}>{it.description || "—"}</div>
                    {it.details && <div style={{ fontSize: 8.5, color: C.sub }}>{it.details}</div>}
                    {showVat && it.taxCategory && it.taxCategory !== "S" && <div style={{ fontSize: 8.5, color: C.sub }}>{categoryLabel(it.taxCategory)}</div>}
                  </TD>
                  <TD align="right">{Number(it.quantity || 0).toLocaleString("en-US")} {it.unit}</TD>
                  <TD align="right">{amt(it.unitPrice)}</TD>
                  <TD align="right">{disc ? amt(disc) : "—"}</TD>
                  <TD align="right">{amt(lc.taxable)}</TD>
                  {showVat && <TD align="center">{lc.vatRate ?? 0}%</TD>}
                  {showVat && <TD align="right">{amt(lc.vat)}</TD>}
                  <TD align="right" bold>{amt(lc.total)}</TD>
                </tr>
              );
            })}
            {Array.from({ length: fillerRows }).map((_, i) => (
              <tr key={`f${i}`}>{Array.from({ length: colCount }).map((__, j) => <td key={j} style={{ border: B, height: 22 }} />)}</tr>
            ))}
          </tbody>
        </table>
        {doc.pricesIncludeVat && <div style={{ fontSize: 8.5, color: C.faint, marginTop: 3 }}>Unit prices are inclusive of VAT.</div>}

        {/* ── VAT summary & words | totals ── */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}><tbody><tr>
          <td style={{ verticalAlign: "top", width: "54%", paddingRight: 14 }}>
            {showVat && calc && (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 9.5 }}>
                <thead><tr>
                  {[["VAT Summary", "ملخص الضريبة", "left"], ["Rate", "النسبة", "right"], ["Taxable", "الخاضع للضريبة", "right"], ["VAT", "الضريبة", "right"]].map(([en, ar, al]) => (
                    <th key={en} style={{ border: B, background: C.soft, padding: "4px 6px", textAlign: al, fontWeight: 700 }}><Bi en={en} ar={ar} arSize={7.5} /></th>
                  ))}
                </tr></thead>
                <tbody>
                  {calc.vatBreakdown.map((b) => (
                    <tr key={`${b.category}-${b.rate}`}>
                      <td style={{ border: B, padding: "4px 6px" }}>{b.label}</td>
                      <td style={{ border: B, padding: "4px 6px", textAlign: "right" }}>{b.rate}%</td>
                      <td style={{ border: B, padding: "4px 6px", textAlign: "right" }}>{amt(b.taxable)}</td>
                      <td style={{ border: B, padding: "4px 6px", textAlign: "right" }}>{amt(b.vat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {calc?.hasReverseCharge && (
              <div style={{ marginTop: 6, padding: "5px 8px", border: "1px solid #f59e0b", background: "#fffbeb", fontSize: 9 }}>
                <b>Reverse charge:</b> the recipient is required to account for VAT on supplies marked “Reverse Charge”.
              </div>
            )}
            <div style={{ marginTop: 8, border: B, padding: "6px 8px" }}>
              <Bi en={<b>Amount in words</b>} ar="المبلغ كتابةً" inline arSize={8} />
              <div style={{ fontStyle: "italic", marginTop: 2 }}>{amountInWordsAED(calc?.amountDue ?? calc?.totalInclVat ?? 0, cur)}</div>
            </div>
          </td>
          <td style={{ verticalAlign: "top" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
              {totals.map(([en, ar, v]) => (
                <tr key={en}>
                  <td style={{ border: B, padding: "5px 8px", background: C.soft }}><Split en={en} ar={ar} arSize={8} /></td>
                  <td style={{ border: B, padding: "5px 8px", textAlign: "right", verticalAlign: "middle", width: "42%" }}>{signedMoney(v, cur)}</td>
                </tr>
              ))}
              <tr>
                <td style={{ border: `1px solid ${C.head}`, padding: "7px 8px", background: C.head, color: "#fff", fontWeight: 700 }}>
                  <Split en={isCN ? "Total Credit" : showVat ? "Total Including VAT" : "Total Due"} ar={isCN ? "إجمالي الإشعار" : showVat ? "الإجمالي شامل الضريبة" : "المبلغ المستحق"} arSize={9} color="#fff" />
                </td>
                <td style={{ border: `1px solid ${C.head}`, padding: "7px 8px", background: C.head, color: "#fff", fontWeight: 700, fontSize: 12, textAlign: "right", verticalAlign: "middle" }}>
                  {money(calc?.amountDue ?? calc?.totalInclVat, cur)}
                </td>
              </tr>
              {isCN && showVat && (
                <tr>
                  <td style={{ border: B, padding: "5px 8px" }}><Split en="VAT adjustment" ar="تعديل الضريبة" arSize={8} /></td>
                  <td style={{ border: B, padding: "5px 8px", textAlign: "right" }}>{signedMoney(-(calc?.totalVat || 0), cur)}</td>
                </tr>
              )}
              {calc?.aed && (
                <>
                  <tr><td colSpan={2} style={{ padding: "6px 2px 2px", fontSize: 8.5, color: C.faint }}>Equivalent in AED at 1 {cur} = {calc.exchangeRateToAED} AED</td></tr>
                  <tr><td style={{ border: B, padding: "4px 8px" }}>Total VAT (AED)</td><td style={{ border: B, padding: "4px 8px", textAlign: "right", fontWeight: 700 }}>{money(calc.aed.totalVat, "AED")}</td></tr>
                  <tr><td style={{ border: B, padding: "4px 8px" }}>Total incl. VAT (AED)</td><td style={{ border: B, padding: "4px 8px", textAlign: "right" }}>{money(calc.aed.totalInclVat, "AED")}</td></tr>
                </>
              )}
            </tbody></table>
          </td>
        </tr></tbody></table>

        {/* ── Payment & bank details ── */}
        {!isCN && (doc.paymentTerms || hasBank) && (
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}><tbody><tr>
            <td style={{ border: B, padding: 0, verticalAlign: "top" }}>
              <div style={{ background: C.soft, borderBottom: B, padding: "5px 9px", fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
                <span>Payment Details</span><span dir="rtl" lang="ar" style={{ fontWeight: 400, color: C.faint, unicodeBidi: "isolate" }}>تفاصيل الدفع</span>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
                {[
                  ["Payment Terms", doc.paymentTerms],
                  ["Account Name", bank?.beneficiary || seller.name],
                  ["Bank", [bank?.bankName, bank?.branch].filter(Boolean).join(", ")],
                  ["IBAN", bank?.iban],
                  ["Account No.", bank?.accountNumber],
                  ["SWIFT / BIC", bank?.swiftCode],
                ].filter(([, v]) => v).map(([k, v], i, arr) => (
                  <tr key={k}>
                    <td style={{ padding: "4px 9px", color: C.sub, width: 120, borderBottom: i < arr.length - 1 ? `1px solid ${C.soft}` : "none" }}>{k}</td>
                    <td style={{ padding: "4px 9px", fontWeight: 700, borderBottom: i < arr.length - 1 ? `1px solid ${C.soft}` : "none" }}>{v}</td>
                  </tr>
                ))}
              </tbody></table>
            </td>
          </tr></tbody></table>
        )}

        {(doc.notes || doc.terms) && (
          <div style={{ marginTop: 12, lineHeight: 1.55 }}>
            {doc.notes && <div style={{ whiteSpace: "pre-line" }}><b>Notes:</b> {doc.notes}</div>}
            {doc.terms && <div style={{ whiteSpace: "pre-line", marginTop: 4 }}><b>Terms &amp; Conditions:</b> {doc.terms}</div>}
          </div>
        )}

        {/* ── Signatures ── */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 26 }}><tbody><tr>
          <td style={{ width: "50%", verticalAlign: "bottom", paddingRight: 30 }}>
            <div style={{ height: 50 }} />
            <div style={{ borderTop: `1px solid ${C.ink}`, paddingTop: 4 }}>
              <Bi en="Received by (Name, Signature & Date)" ar="استلمه (الاسم والتوقيع والتاريخ)" arSize={8} />
            </div>
          </td>
          <td style={{ width: "50%", verticalAlign: "bottom", textAlign: "center", paddingLeft: 30 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>For {seller.name}</div>
            <div style={{ height: 50, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 8 }}>
              {companyProfile.stampImage && <img src={companyProfile.stampImage} alt="" style={{ height: 52, opacity: 0.85 }} />}
              {companyProfile.signatureImage && <img src={companyProfile.signatureImage} alt="" style={{ height: 44 }} />}
            </div>
            <div style={{ borderTop: `1px solid ${C.ink}`, paddingTop: 4 }}>
              <Bi en={companyProfile.signatory || "Authorised Signatory"} ar="المفوض بالتوقيع" arSize={8} />
            </div>
          </td>
        </tr></tbody></table>

        {/* ── Footer ── */}
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 18, borderTop: B, paddingTop: 6, display: "flex", justifyContent: "space-between", gap: 12, fontSize: 8, color: C.faint }}>
          <span>{[seller.name, seller.trn && `TRN ${seller.trn}`, seller.emirate, seller.phone, seller.email].filter(Boolean).join("  ·  ")}</span>
          <span style={{ whiteSpace: "nowrap" }}>{isDraft ? "DRAFT — not a valid tax document until issued" : "Computer-generated document"}</span>
        </div>
      </div>
    </div>
  );
}
