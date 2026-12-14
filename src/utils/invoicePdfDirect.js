/**
 * invoicePdfDirect.js
 * Fast invoice PDF generator using jsPDF drawing primitives directly.
 * No html2canvas, no DOM rendering — ~100ms per invoice vs 3-5s with html2canvas.
 */
import jsPDF from "jspdf";
import {
  calculateInvoiceTotals,
  formatMoney,
  amountInWords,
} from "./invoice";
import { INVOICE_TYPES } from "../data/defaults";

// ── Constants ─────────────────────────────────────────────────────────────────
const PW   = 210;          // page width mm (A4)
const PH   = 297;          // page height mm
const ML   = 10;           // left margin
const MR   = 10;           // right margin
const CW   = PW - ML - MR; // content width
const BOTTOM_MARGIN = 15;

// Colours
const C_DARK   = "#1e293b";
const C_HEADER = "#f5f5f5";
const C_BORDER = "#bbbbbb";
const C_TEXT   = "#111111";
const C_MUTED  = "#555555";
const C_ACCENT = "#16a34a";
const C_RED    = "#dc2626";
const C_AMBER  = "#92400e";

// ── Helpers ───────────────────────────────────────────────────────────────────
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ];
}

function fmtDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit", month: "short", year: "numeric",
    });
  } catch { return iso; }
}

function getTitle(invoice) {
  if (invoice.invoiceTitle) return String(invoice.invoiceTitle);
  const found = INVOICE_TYPES.find(t => t.value === invoice.invoiceSubtype);
  return found ? found.label : "Tax Invoice";
}

function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

// ── PDF Writer class ──────────────────────────────────────────────────────────
class Writer {
  constructor() {
    this.doc  = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
    this.y    = 10;       // current Y cursor
    this.page = 1;
  }

  // Ensure there's at least `needed` mm before bottom margin; add page if not.
  ensureSpace(needed) {
    if (this.y + needed > PH - BOTTOM_MARGIN) {
      this.doc.addPage();
      this.page++;
      this.y = 10;
    }
  }

  // Set fill colour from hex
  fill(hex) {
    const [r, g, b] = hexToRgb(hex);
    this.doc.setFillColor(r, g, b);
  }

  // Set draw colour from hex
  stroke(hex) {
    const [r, g, b] = hexToRgb(hex);
    this.doc.setDrawColor(r, g, b);
  }

  // Set text colour from hex
  textColor(hex) {
    const [r, g, b] = hexToRgb(hex);
    this.doc.setTextColor(r, g, b);
  }

  // Draw a horizontal rule
  hRule(y, color = C_BORDER) {
    this.stroke(color);
    this.doc.setLineWidth(0.2);
    this.doc.line(ML, y, ML + CW, y);
  }

  // Draw a filled rect
  rect(x, y, w, h, fillHex, strokeHex) {
    if (fillHex)   this.fill(fillHex);
    if (strokeHex) this.stroke(strokeHex); else this.stroke(fillHex || C_BORDER);
    this.doc.setLineWidth(0.2);
    this.doc.rect(x, y, w, h, fillHex ? (strokeHex ? "FD" : "F") : "S");
  }

  // Write text with optional bold; returns text width
  text(str, x, y, { size = 9, bold = false, color = C_TEXT, align = "left", maxWidth } = {}) {
    this.doc.setFontSize(size);
    this.doc.setFont("helvetica", bold ? "bold" : "normal");
    this.textColor(color);
    const opts = { align };
    if (maxWidth) opts.maxWidth = maxWidth;
    this.doc.text(String(str ?? ""), x, y, opts);
    return this.doc.getTextWidth(String(str ?? ""));
  }

  // Wrapped text block — returns height used
  textBlock(str, x, y, maxWidth, { size = 9, bold = false, color = C_TEXT, lineHeight = 4.5 } = {}) {
    if (!str) return 0;
    this.doc.setFontSize(size);
    this.doc.setFont("helvetica", bold ? "bold" : "normal");
    this.textColor(color);
    const lines = this.doc.splitTextToSize(String(str), maxWidth);
    lines.forEach((line, i) => {
      this.doc.text(line, x, y + i * lineHeight);
    });
    return lines.length * lineHeight;
  }

  // Draw a cell: filled rect + text inside
  cell(text, x, y, w, h, {
    fillHex, strokeHex = C_BORDER, textColor: tc = C_TEXT,
    size = 9, bold = false, align = "left", pad = 2,
  } = {}) {
    this.rect(x, y, w, h, fillHex, strokeHex);
    this.doc.setFontSize(size);
    this.doc.setFont("helvetica", bold ? "bold" : "normal");
    this.textColor(tc);
    let tx = align === "right" ? x + w - pad : align === "center" ? x + w / 2 : x + pad;
    const ty = y + h / 2 + size * 0.35 * 0.352778; // vertical center approx
    this.doc.text(String(text ?? ""), tx, ty, { align });
  }

  // Multi-line cell: returns actual height used
  multiCell(lines, x, y, w, minH, {
    fillHex, strokeHex = C_BORDER, textColor: tc = C_TEXT,
    size = 8.5, bold = false, pad = 2, lineH = 4,
  } = {}) {
    const totalH = Math.max(minH, lines.length * lineH + pad * 2);
    this.rect(x, y, w, totalH, fillHex, strokeHex);
    this.doc.setFontSize(size);
    this.doc.setFont("helvetica", bold ? "bold" : "normal");
    this.textColor(tc);
    lines.forEach((ln, i) => {
      this.doc.text(String(ln ?? ""), x + pad, y + pad + size * 0.352778 + i * lineH);
    });
    return totalH;
  }
}

// ── Main export ───────────────────────────────────────────────────────────────
/**
 * Generate a PDF blob for one invoice directly via jsPDF drawing calls.
 * No DOM, no html2canvas — fast and synchronous (no await needed for rendering).
 *
 * @param {object} invoice     - Invoice data object
 * @param {object} companyProfile - Company profile data
 * @param {Array}  bankAccounts   - Array of bank account objects
 * @param {string|null} fileName  - If provided, triggers browser download too
 * @returns {{ blob: Blob }}
 */
export function buildInvoicePdfDirect(invoice, companyProfile, bankAccounts = [], fileName = null) {
  const totals = calculateInvoiceTotals(invoice);
  const cur    = invoice.currency || "INR";
  const gstRate = Number(invoice.gstRate || 0);
  const isPO    = invoice.invoiceType === "po";
  const title   = getTitle(invoice);

  // Bank resolution
  const selectedBank = (bankAccounts || []).find(a => a.id === invoice.selectedBankAccountId)
    || (bankAccounts || []).find(a => a.isDefault)
    || null;
  const bank = selectedBank ? {
    beneficiary:  selectedBank.beneficiary || companyProfile.name,
    bankName:     selectedBank.bankName,
    accountNumber:selectedBank.accountNumber,
    ifsc:         selectedBank.ifsc,
    branch:       selectedBank.branch,
    swiftCode:    selectedBank.swiftCode,
    iban:         selectedBank.iban || "",
  } : {
    beneficiary:  companyProfile.name,
    bankName:     companyProfile.bankName,
    accountNumber:companyProfile.accountNumber,
    ifsc:         companyProfile.ifsc,
    branch:       companyProfile.branch,
    swiftCode:    companyProfile.swiftCode,
    iban:         companyProfile.iban || "",
  };

  const showDiscount = totals.totalDiscount > 0;
  const hasSac = totals.items.some(i => i.sac);
  const hasHsn = totals.items.some(i => i.hsn);
  const codeCol = hasSac && !hasHsn ? "SAC" : !hasSac && hasHsn ? "HSN" : "HSN/SAC";

  const w = new Writer();
  const doc = w.doc;
  let y = w.y;

  // ── 1. TITLE BLOCK ─────────────────────────────────────────────────────────
  w.text(title.toUpperCase(), ML + CW / 2, y + 5, { size: 14, bold: true, align: "center" });
  y += 6;
  if (invoice.invoiceSubtitle) {
    w.text(invoice.invoiceSubtitle, ML + CW / 2, y + 4, { size: 9, align: "center", color: C_MUTED });
    y += 5;
  }
  // Payment status badge
  if (invoice.paymentStatus && invoice.showPaymentStatus !== false) {
    const badgeColor = invoice.paymentStatus === "Paid" ? C_ACCENT
      : invoice.paymentStatus === "Unpaid" ? C_RED : C_AMBER;
    const bw = 24; const bh = 5.5;
    const bx = ML + CW / 2 - bw / 2;
    w.rect(bx, y + 1, bw, bh, "#ffffff", badgeColor);
    w.text(invoice.paymentStatus.toUpperCase(), ML + CW / 2, y + 5, { size: 7, bold: true, align: "center", color: badgeColor });
    y += 8;
  } else {
    y += 2;
  }
  w.hRule(y);
  y += 1;

  // ── 2. COMPANY INFO ────────────────────────────────────────────────────────
  const coLeft = ML;
  const coRight = ML + CW / 2 + 2;
  const coW = CW / 2 - 2;

  // Left: company name + address
  w.text(companyProfile.name || "", coLeft, y + 5, { size: 11, bold: true });
  let coY = y + 9;
  if (companyProfile.tagline) {
    w.text(companyProfile.tagline, coLeft, coY, { size: 8, color: C_MUTED });
    coY += 4;
  }
  const addrLines = [
    companyProfile.addressLine1,
    companyProfile.addressLine2,
    companyProfile.state ? `State: ${companyProfile.state}${companyProfile.stateCode ? ` (${companyProfile.stateCode})` : ""}` : null,
    companyProfile.country ? `Country: ${companyProfile.country}` : null,
    companyProfile.phone   ? `Ph: ${companyProfile.phone}` : null,
    companyProfile.email   ? `Email: ${companyProfile.email}` : null,
    companyProfile.website ? `Web: ${companyProfile.website}` : null,
  ].filter(Boolean);
  addrLines.forEach(line => {
    w.text(line, coLeft, coY, { size: 8, color: C_MUTED });
    coY += 3.8;
  });

  // Right: identifiers
  let idY = y + 5;
  const ids = [
    ["GSTIN", companyProfile.gst],
    ["PAN",   companyProfile.pan],
    ["CIN",   companyProfile.cin],
    ["UDYAM", companyProfile.udyam],
    ["IEC",   companyProfile.iec],
    ["LUT",   companyProfile.lut],
    ["LLP ID",companyProfile.llpId],
  ].filter(([, v]) => v);
  ids.forEach(([label, val]) => {
    w.text(`${label}: `, coRight, idY, { size: 8.5, bold: true });
    const lw = doc.getTextWidth(`${label}: `);
    w.text(val, coRight + lw, idY, { size: 8.5 });
    idY += 4;
  });

  const coBlockH = Math.max(coY - y, idY - y) + 3;
  w.hRule(y + coBlockH);
  y += coBlockH + 1;

  // ── 3. INVOICE META ────────────────────────────────────────────────────────
  const metaRows = [
    ["Invoice No", invoice.invoiceNumber, "Invoice Date", fmtDate(invoice.invoiceDate)],
    ["Due Date", fmtDate(invoice.dueDate), "Payment Terms", invoice.paymentTerms],
  ];
  if (invoice.placeOfSupply) {
    metaRows.push([
      "Place of Supply",
      `${invoice.placeOfSupply}${invoice.placeOfSupplyCode ? ` (${invoice.placeOfSupplyCode})` : ""}`,
      invoice.countryOfSupply ? "Country of Supply" : (invoice.referenceNumber ? "Ref No" : ""),
      invoice.countryOfSupply || invoice.referenceNumber || "",
    ]);
  }
  if (isPO && invoice.poNumber) {
    metaRows.push(["PO Number", invoice.poNumber, "PO Date", fmtDate(invoice.poDate)]);
  }
  if (invoice.ewayBillNumber || invoice.deliveryNote) {
    metaRows.push(["E-Way Bill No", invoice.ewayBillNumber || "", "Delivery Note", invoice.deliveryNote || ""]);
  }
  if (invoice.lutNumber) {
    metaRows.push(["LUT Number", invoice.lutNumber, "", ""]);
  }

  const mCols = [CW * 0.20, CW * 0.30, CW * 0.20, CW * 0.30];
  const mH = 6;
  metaRows.forEach(([l1, v1, l2, v2]) => {
    w.ensureSpace(mH);
    let cx = ML;
    [[l1, true], [v1, false], [l2, true], [v2, false]].forEach(([txt, isLabel], ci) => {
      w.cell(txt || "", cx, y, mCols[ci], mH, {
        fillHex: isLabel ? C_HEADER : "#ffffff",
        textColor: C_TEXT, size: 8.5, bold: isLabel,
      });
      cx += mCols[ci];
    });
    y += mH;
  });
  y += 1;

  // ── 4. BILL TO / SHIP TO ───────────────────────────────────────────────────
  w.ensureSpace(8);
  const halfW = CW / 2;
  w.cell("Bill To", ML, y, halfW, 6, { fillHex: C_HEADER, bold: true, size: 9.5 });
  w.cell("Ship To", ML + halfW, y, halfW, 6, { fillHex: C_HEADER, bold: true, size: 9.5 });
  y += 6;

  const buyer = invoice.buyer || {};
  const consignee = invoice.consignee?.sameAsBuyer ? buyer : (invoice.consignee || {});

  function partyLines(p) {
    const lines = [];
    if (p.companyName) lines.push(p.companyName);
    if (p.customerName)  lines.push(`Name: ${p.customerName}`);
    if (p.addressLine1)  lines.push(`Address: ${p.addressLine1}`);
    if (p.state)         lines.push(`State: ${p.state}${p.stateCode ? ` (${p.stateCode})` : ""}`);
    if (p.country)       lines.push(`Country: ${p.country}`);
    if (p.taxId)         lines.push(`GSTIN/TAX ID: ${p.taxId}`);
    if (p.contactPerson) lines.push(`Contact: ${p.contactPerson}`);
    if (p.phone)         lines.push(`Phone: ${p.phone}`);
    if (p.mobile)        lines.push(`Mobile: ${p.mobile}`);
    if (p.email)         lines.push(`Email: ${p.email}`);
    return lines.length ? lines : ["—"];
  }

  const buyerLines = partyLines(buyer);
  const shipLines  = partyLines(consignee);
  const partyH = Math.max(buyerLines.length, shipLines.length) * 4 + 6;

  w.ensureSpace(partyH);
  w.rect(ML,          y, halfW, partyH, "#ffffff", C_BORDER);
  w.rect(ML + halfW,  y, halfW, partyH, "#ffffff", C_BORDER);

  buyerLines.forEach((ln, i) => {
    w.text(ln, ML + 2, y + 4 + i * 4, { size: 8, color: C_TEXT });
  });
  shipLines.forEach((ln, i) => {
    w.text(ln, ML + halfW + 2, y + 4 + i * 4, { size: 8, color: C_TEXT });
  });
  y += partyH + 1;

  // ── 5. LINE ITEMS TABLE ────────────────────────────────────────────────────
  const colsBase = showDiscount
    ? [10, 62, 16, 12, 12, 22, 18, 22, 26]  // SI, Desc, Code, Qty, Unit, Rate, Disc, Taxable, Total
    : [10, 72, 18, 12, 12, 24,     24, 28];  // SI, Desc, Code, Qty, Unit, Rate, Taxable, Total
  // Normalize cols to fill CW exactly
  const colSum = colsBase.reduce((a, b) => a + b, 0);
  const cols = colsBase.map(c => (c / colSum) * CW);
  const hdrH = 6.5;

  w.ensureSpace(hdrH + 8);
  // Header row
  const hdrLabels = showDiscount
    ? ["SI.No", "Description", codeCol, "Qty", "Unit", `Rate (${cur})`, "Disc.", "Taxable", "Total"]
    : ["SI.No", "Description", codeCol, "Qty", "Unit", `Rate (${cur})`, "Taxable", "Total"];

  let cx = ML;
  hdrLabels.forEach((lbl, ci) => {
    w.cell(lbl, cx, y, cols[ci], hdrH, {
      fillHex: C_DARK, textColor: "#ffffff", bold: true, size: 8,
      align: ci === 1 ? "left" : (ci === 0 ? "center" : "right"),
    });
    cx += cols[ci];
  });
  y += hdrH;

  // Item rows
  totals.items.forEach((item, i) => {
    const taxAmt    = round2(item.taxable * gstRate / 100);
    const lineTotal = round2(item.taxable + taxAmt);
    const descLines = [item.description || ""].concat(item.details ? [item.details] : []);
    const rowH = Math.max(6, descLines.length * 4 + 3);

    w.ensureSpace(rowH);
    const rowFill = i % 2 === 0 ? "#ffffff" : "#f9fafb";
    cx = ML;
    const rowData = showDiscount
      ? [
          { v: String(i + 1), align: "center" },
          { v: descLines.join("\n"), align: "left", multiline: true },
          { v: item.sac || item.hsn || "—", align: "center" },
          { v: String(item.quantity ?? ""), align: "center" },
          { v: item.unit || "Svc", align: "center" },
          { v: formatMoney(item.rateInr, cur), align: "right" },
          { v: item.discount > 0 ? formatMoney(item.discount, cur) : "—", align: "right" },
          { v: formatMoney(item.taxable, cur), align: "right" },
          { v: formatMoney(lineTotal, cur), align: "right", bold: true },
        ]
      : [
          { v: String(i + 1), align: "center" },
          { v: descLines.join("\n"), align: "left", multiline: true },
          { v: item.sac || item.hsn || "—", align: "center" },
          { v: String(item.quantity ?? ""), align: "center" },
          { v: item.unit || "Svc", align: "center" },
          { v: formatMoney(item.rateInr, cur), align: "right" },
          { v: formatMoney(item.taxable, cur), align: "right" },
          { v: formatMoney(lineTotal, cur), align: "right", bold: true },
        ];

    rowData.forEach(({ v, align, bold: rb, multiline }, ci) => {
      w.rect(cx, y, cols[ci], rowH, rowFill, C_BORDER);
      const pad = 2;
      const tx = align === "right" ? cx + cols[ci] - pad : align === "center" ? cx + cols[ci] / 2 : cx + pad;
      const lines2 = multiline ? v.split("\n") : [v];
      lines2.forEach((ln, li) => {
        doc.setFontSize(8.5);
        doc.setFont("helvetica", rb ? "bold" : "normal");
        w.textColor(C_TEXT);
        doc.text(ln, tx, y + 3.5 + li * 3.8, { align });
      });
      cx += cols[ci];
    });
    y += rowH;
  });
  y += 2;

  // ── 6. HSN / TAX SUMMARY ──────────────────────────────────────────────────
  if (gstRate > 0) {
    // Build HSN summary
    const hsnMap = {};
    totals.items.forEach(item => {
      const key = item.sac || item.hsn || "—";
      if (!hsnMap[key]) hsnMap[key] = { key, qty: 0, taxable: 0 };
      hsnMap[key].qty     += Number(item.quantity || 0);
      hsnMap[key].taxable += item.taxable || 0;
    });
    const hsnRows = Object.values(hsnMap).map(row => {
      const rate = gstRate;
      const totalTax = round2(row.taxable * rate / 100);
      const half = round2(totalTax / 2);
      return {
        ...row,
        cgst: totals.taxType === "INTRA_STATE" ? half : 0,
        sgst: totals.taxType === "INTRA_STATE" ? (totalTax - half) : 0,
        igst: totals.taxType !== "INTRA_STATE" ? totalTax : 0,
        totalTax,
      };
    });

    if (hsnRows.length > 0) {
      const isIntra = totals.taxType === "INTRA_STATE";
      const taxCols = isIntra
        ? [codeCol, "Qty", "Taxable Value", `CGST (${gstRate / 2}%)`, `SGST (${gstRate / 2}%)`, "Total Tax"]
        : [codeCol, "Qty", "Taxable Value", `IGST (${gstRate}%)`, "Total Tax"];
      const taxColW = CW / taxCols.length;

      w.ensureSpace(hdrH + hsnRows.length * 6 + 4);
      cx = ML;
      taxCols.forEach(lbl => {
        w.cell(lbl, cx, y, taxColW, hdrH, {
          fillHex: C_DARK, textColor: "#ffffff", bold: true, size: 8,
          align: lbl === taxCols[0] ? "center" : "right",
        });
        cx += taxColW;
      });
      y += hdrH;

      hsnRows.forEach(row => {
        cx = ML;
        const rowVals = isIntra
          ? [row.key, String(row.qty), formatMoney(row.taxable, cur), formatMoney(row.cgst, cur), formatMoney(row.sgst, cur), formatMoney(row.totalTax, cur)]
          : [row.key, String(row.qty), formatMoney(row.taxable, cur), formatMoney(row.igst, cur), formatMoney(row.totalTax, cur)];

        rowVals.forEach((v, ci) => {
          w.cell(v, cx, y, taxColW, 6, {
            fillHex: "#ffffff",
            align: ci === 0 ? "center" : "right",
            size: 8.5, bold: ci === rowVals.length - 1,
          });
          cx += taxColW;
        });
        y += 6;
      });
      y += 2;
    }
  }

  // ── 7. TOTALS ROW ─────────────────────────────────────────────────────────
  w.ensureSpace(50);
  const leftW  = CW * 0.55;
  const rightW = CW - leftW;

  // Amount in words (left side)
  const wordsText = amountInWords(totals.totalInr, cur);
  const wordLines = doc.splitTextToSize(wordsText, leftW - 4);
  const payLines  = [
    invoice.paymentMode   ? `Payment Mode: ${invoice.paymentMode}` : null,
    invoice.paymentTerms  ? `Payment Terms: ${invoice.paymentTerms}` : null,
    (invoice.paymentStatus && invoice.showPaymentStatus !== false)
      ? `Status: ${invoice.paymentStatus}` : null,
  ].filter(Boolean);
  const totLeftH = (wordLines.length + payLines.length) * 4.2 + 16;

  // Right side totals rows
  const totalsRows = [
    ["Subtotal", formatMoney(totals.subtotalInr, cur), false],
    ...(showDiscount ? [["Total Discount", `- ${formatMoney(totals.totalDiscount, cur)}`, false]] : []),
    ["Taxable Amount", formatMoney(totals.taxableTotal, cur), false],
    ...(totals.taxType === "INTRA_STATE"
      ? [
          [`CGST (${gstRate / 2}%)`, formatMoney(totals.cgstInr, cur), false],
          [`SGST (${gstRate / 2}%)`, formatMoney(totals.sgstInr, cur), false],
        ]
      : [[`IGST (${gstRate}%)`, formatMoney(totals.igstInr, cur), false]]),
    ...(totals.additionalCharges > 0
      ? [[invoice.additionalChargesLabel || "Additional Charges", formatMoney(totals.additionalCharges, cur), false]]
      : []),
    ...(totals.roundOff !== 0 ? [["Round Off", formatMoney(totals.roundOff, cur), false]] : []),
    ["Grand Total", formatMoney(totals.totalInr, cur), true],
  ];
  const totRightH = totalsRows.length * 6.5 + 4;
  const totH = Math.max(totLeftH, totRightH);

  // Draw left panel
  w.rect(ML, y, leftW, totH, "#ffffff", C_BORDER);
  w.text("Amount in Words:", ML + 2, y + 5, { size: 8.5, bold: true });
  wordLines.forEach((ln, i) => {
    w.text(ln, ML + 2, y + 9.5 + i * 4.2, { size: 8, color: C_MUTED });
  });
  const payStartY = y + 9.5 + wordLines.length * 4.2 + 3;
  payLines.forEach((ln, i) => {
    w.text(ln, ML + 2, payStartY + i * 4.2, { size: 8 });
  });

  // Draw right totals
  let totY = y + 2;
  totalsRows.forEach(([label, value, bold]) => {
    const rh = 6.5;
    w.rect(ML + leftW, totY - 1, rightW / 2, rh, bold ? C_DARK : "#f9fafb", C_BORDER);
    w.rect(ML + leftW + rightW / 2, totY - 1, rightW / 2, rh, bold ? C_DARK : "#ffffff", C_BORDER);
    w.text(label, ML + leftW + 2, totY + 3.2, { size: bold ? 9 : 8.5, bold, color: bold ? "#ffffff" : C_TEXT });
    w.text(value, ML + leftW + rightW - 2, totY + 3.2, { size: bold ? 9 : 8.5, bold, color: bold ? "#ffffff" : C_TEXT, align: "right" });
    totY += rh;
  });
  y += totH + 2;

  // ── 8. BANK DETAILS ───────────────────────────────────────────────────────
  const bankParts = [
    bank.beneficiary ? `Beneficiary: ${bank.beneficiary}` : null,
    bank.bankName     ? `Bank: ${bank.bankName}` : null,
    bank.accountNumber? `A/C No: ${bank.accountNumber}` : null,
    bank.ifsc         ? `IFSC: ${bank.ifsc}` : null,
    bank.branch       ? `Branch: ${bank.branch}` : null,
    bank.swiftCode    ? `SWIFT: ${bank.swiftCode}` : null,
    bank.iban         ? `IBAN: ${bank.iban}` : null,
  ].filter(Boolean).join("  |  ");

  const bankWrapped = doc.splitTextToSize(`Bank Details: ${bankParts}`, CW - 4);
  const bankH = bankWrapped.length * 4 + 6;
  w.ensureSpace(bankH);
  w.rect(ML, y, CW, bankH, "#ffffff", C_BORDER);
  bankWrapped.forEach((ln, i) => {
    w.text(ln, ML + 2, y + 4.5 + i * 4, { size: 8 });
  });
  y += bankH + 2;

  // ── 9. DECLARATION & NOTES ────────────────────────────────────────────────
  if (invoice.declaration || invoice.notes) {
    if (invoice.declaration) {
      const dLines = doc.splitTextToSize(`Declaration: ${invoice.declaration}`, CW - 4);
      const dH = dLines.length * 4 + 6;
      w.ensureSpace(dH);
      w.rect(ML, y, CW, dH, "#ffffff", C_BORDER);
      dLines.forEach((ln, i) => {
        w.text(ln, ML + 2, y + 4.5 + i * 4, { size: 8, color: C_MUTED });
      });
      y += dH + 1;
    }
    if (invoice.notes) {
      const nLines = doc.splitTextToSize(`Notes: ${invoice.notes}`, CW - 4);
      const nH = nLines.length * 4 + 6;
      w.ensureSpace(nH);
      w.rect(ML, y, CW, nH, "#ffffff", C_BORDER);
      nLines.forEach((ln, i) => {
        w.text(ln, ML + 2, y + 4.5 + i * 4, { size: 8 });
      });
      y += nH + 1;
    }
  }

  // ── 10. SIGNATURE BLOCK ───────────────────────────────────────────────────
  const sigH = 28;
  w.ensureSpace(sigH);
  w.rect(ML, y, CW / 2, sigH, "#ffffff", C_BORDER);
  w.rect(ML + CW / 2, y, CW / 2, sigH, "#ffffff", C_BORDER);

  // Left: customer acknowledgement
  w.text("Customer Acknowledgement", ML + 2, y + 5, { size: 8.5, bold: true });
  w.text("Received goods/services in good condition", ML + 2, y + 9.5, { size: 7.5, color: C_MUTED });
  w.hRule(y + sigH - 6, C_BORDER);
  w.text("Signature & Stamp", ML + 2, y + sigH - 2, { size: 7.5, color: C_MUTED });

  // Right: authorised signatory
  w.text(`For ${companyProfile.name || ""}`, ML + CW / 2 + 2, y + 5, { size: 8.5, bold: true });
  w.hRule(y + sigH - 6, C_BORDER);
  w.text(companyProfile.signatory || "Authorised Signatory", ML + CW - 2, y + sigH - 2, { size: 7.5, color: "#444444", align: "right" });
  y += sigH + 2;

  // ── 11. FOOTER ────────────────────────────────────────────────────────────
  w.ensureSpace(10);
  w.hRule(y);
  y += 4;
  w.text("This is a computer-generated invoice. No signature required.", ML + CW / 2, y, { size: 7.5, color: C_MUTED, align: "center" });
  y += 3.5;
  w.text("Thank you for your business.", ML + CW / 2, y, { size: 7.5, color: C_MUTED, align: "center" });

  // ── Output ────────────────────────────────────────────────────────────────
  const blob = doc.output("blob");
  if (fileName) doc.save(fileName);
  return { blob };
}
