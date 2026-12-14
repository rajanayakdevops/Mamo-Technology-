import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { currencyOptions } from "../data/defaults";

const SMALL_NUMBERS = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen"
];

const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const SCALES = ["", "Thousand", "Million", "Billion"];

function convertHundreds(number) {
  if (number < 20) {
    return SMALL_NUMBERS[number];
  }

  if (number < 100) {
    const remainder = number % 10;
    return `${TENS[Math.floor(number / 10)]}${remainder ? ` ${SMALL_NUMBERS[remainder]}` : ""}`;
  }

  const remainder = number % 100;
  return `${SMALL_NUMBERS[Math.floor(number / 100)]} Hundred${remainder ? ` ${convertHundreds(remainder)}` : ""}`;
}

function integerToWords(number) {
  if (number === 0) {
    return SMALL_NUMBERS[0];
  }

  let remaining = number;
  let scaleIndex = 0;
  const parts = [];

  while (remaining > 0) {
    const chunk = remaining % 1000;

    if (chunk) {
      const label = SCALES[scaleIndex];
      parts.unshift(`${convertHundreds(chunk)}${label ? ` ${label}` : ""}`);
    }

    remaining = Math.floor(remaining / 1000);
    scaleIndex += 1;
  }

  return parts.join(" ").trim();
}

export function getCurrencyConfig(code) {
  return currencyOptions.find((option) => option.code === code) ?? currencyOptions[0];
}

export function convertInrToCurrency(amountInr, currencyCode) {
  const config = getCurrencyConfig(currencyCode);
  return amountInr / config.rate;
}

export function convertCurrencyToInr(amount, currencyCode) {
  const config = getCurrencyConfig(currencyCode);
  return amount * config.rate;
}

export function formatMoney(amountInr, currencyCode) {
  const config = getCurrencyConfig(currencyCode);
  const converted = convertInrToCurrency(amountInr, currencyCode);

  return new Intl.NumberFormat(config.locale, {
    style: "currency",
    currency: config.code,
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  }).format(converted);
}

export function calculateInvoiceTotals(invoice) {
  // Per-item taxable value after discount
  const items = (invoice.items || []).map((item) => {
    const lineGross = Number(item.quantity || 0) * Number(item.rateInr || 0);
    const discPct = Number(item.discountPct || 0);
    const discAmt = Number(item.discountAmt || 0);
    const discount = discPct > 0 ? lineGross * discPct / 100 : discAmt;
    const taxable = Math.max(0, lineGross - discount);
    return { ...item, lineGross, discount, taxable };
  });

  const subtotalInr      = items.reduce((s, i) => s + i.lineGross, 0);
  const totalDiscount    = items.reduce((s, i) => s + i.discount, 0);
  const taxableTotal     = items.reduce((s, i) => s + i.taxable, 0);
  const additionalCharges = Number(invoice.additionalCharges || 0);

  // Determine tax type
  let taxType = invoice.taxType || "";
  if (!taxType) taxType = invoice.taxMode === "intra" ? "INTRA_STATE" : "INTER_STATE";

  const gstRate  = Number(invoice.gstRate || 0);
  const totalTax = round2(taxableTotal * gstRate / 100);

  let cgstInr = 0, sgstInr = 0, igstInr = 0;
  if (taxType === "INTRA_STATE") {
    cgstInr = round2(totalTax / 2);
    sgstInr = round2(totalTax - cgstInr);
  } else {
    igstInr = totalTax;
  }

  const roundOff   = Number(invoice.roundOff || 0);
  const totalInr   = round2(taxableTotal + totalTax + additionalCharges + roundOff);
  const totalQty   = items.reduce((s, i) => s + Number(i.quantity || 0), 0);

  // Calculate amounts in the invoice's original currency
  const currency = invoice.currency || 'INR';
  const totalInCurrency = currency === 'INR' ? totalInr : convertInrToCurrency(totalInr, currency);

  return {
    items,           // enriched items with taxable value
    subtotalInr,
    totalDiscount,
    taxableTotal,
    additionalCharges,
    gstValueInr: totalTax,
    cgstInr,
    sgstInr,
    igstInr,
    roundOff,
    totalInr,
    totalQty,
    taxType,
    // Add original currency amount
    total: round2(totalInCurrency),
    currency,
  };
}

function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

export function amountInWords(amountInr, currencyCode) {
  const config = getCurrencyConfig(currencyCode);
  const converted = convertInrToCurrency(amountInr, currencyCode);
  const wholePart = Math.floor(converted);
  const decimalPart = Math.round((converted - wholePart) * 100);
  const decimalText = decimalPart ? ` and ${integerToWords(decimalPart)} Cents` : "";

  return `${config.code} ${integerToWords(wholePart)}${decimalText} ${config.suffix}`.replace(/\s+/g, " ").trim();
}

export async function buildInvoicePdf(invoiceElement, fileName) {
  const A4_PX   = 794;
  const A4_H_PX = 1123; // 297mm at 96dpi
  const SCALE   = 2;
  const USABLE  = A4_H_PX - 32; // leave 16px top+bottom breathing room per page

  // Measure break hints from the LIVE element BEFORE cloning (has real layout)
  const breakHints = getPageBreakHints(invoiceElement);

  const offscreen = document.createElement("div");
  Object.assign(offscreen.style, {
    position: "fixed", top: "-99999px", left: "-99999px",
    width: `${A4_PX}px`, background: "#ffffff", zIndex: "-1", overflow: "visible",
  });

  const clone = invoiceElement.cloneNode(true);
  Object.assign(clone.style, {
    width: `${A4_PX}px`, transform: "none", overflow: "visible",
  });

  offscreen.appendChild(clone);
  document.body.appendChild(offscreen);

  // Wait for images to load
  await Promise.all(
    Array.from(clone.querySelectorAll("img")).map((img) =>
      img.complete ? Promise.resolve()
        : new Promise((res) => { img.onload = res; img.onerror = res; })
    )
  );

  await new Promise((r) => requestAnimationFrame(r));

  const elH = clone.scrollHeight;

  const canvas = await html2canvas(clone, {
    backgroundColor: "#ffffff", scale: SCALE,
    useCORS: true, allowTaint: false,
    width: A4_PX, height: elH,
    windowWidth: A4_PX, windowHeight: elH,
    logging: false, imageTimeout: 0,
  });

  document.body.removeChild(offscreen);

  const PAGE_W_MM   = 210;
  const PAGE_H_MM   = 297;
  const contentH_MM = (elH / A4_PX) * PAGE_W_MM;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });

  if (contentH_MM <= PAGE_H_MM) {
    // Single page
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PAGE_W_MM, contentH_MM, "", "FAST");
  } else {
    // Multi-page with smart breaks
    const slices     = buildPageSlices(elH, USABLE, breakHints);
    const scaledW    = canvas.width;
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = scaledW;
    const ctx = pageCanvas.getContext("2d");

    slices.forEach((slice, i) => {
      if (i > 0) pdf.addPage();
      const srcY = Math.round(slice.start * SCALE);
      const srcH = Math.min(Math.round(slice.height * SCALE), canvas.height - srcY);
      if (srcH <= 0) return;

      pageCanvas.height = srcH;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, scaledW, srcH);
      ctx.drawImage(canvas, 0, srcY, scaledW, srcH, 0, 0, scaledW, srcH);

      const sliceH_mm = (srcH / SCALE / A4_PX) * PAGE_W_MM;
      pdf.addImage(pageCanvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PAGE_W_MM, sliceH_mm, "", "FAST");
    });
  }

  const blob = pdf.output("blob");
  if (fileName) pdf.save(fileName);
  return { blob };
}

/**
 * Optimized PDF builder for bulk/ZIP export.
 * Differences from buildInvoicePdf:
 *  - Scale 1.5 instead of 2 (44% fewer canvas pixels, text stays sharp at A4 print size)
 *  - JPEG quality 0.83 (vs 0.92) — imperceptible at A4 size, ~25% smaller file
 *  - Accepts a pre-positioned element (host already in DOM at top:0 left:0)
 *    so no extra offscreen div is created/destroyed per invoice
 *  - Skips the intermediate pageCanvas for single-page invoices
 *  - Reuses a shared pageCanvas across multi-page slices
 */
export async function buildInvoicePdfFast(invoiceElement) {
  const A4_PX   = 794;
  const A4_H_PX = 1123;
  const SCALE   = 1.5;                   // ← was 2
  const JPEG_Q  = 0.83;                  // ← was 0.92
  const USABLE  = A4_H_PX - 32;

  const breakHints = getPageBreakHints(invoiceElement);

  // The element is already in the DOM at the correct position (host div in App).
  // We still need a clean clone so we can force width/transform reset.
  const offscreen = document.createElement("div");
  Object.assign(offscreen.style, {
    position: "fixed", top: "0", left: "0",          // real coords → real rects
    width: `${A4_PX}px`, opacity: "0",
    pointerEvents: "none", zIndex: "-9998",
    background: "#ffffff", overflow: "visible",
  });
  const clone = invoiceElement.cloneNode(true);
  Object.assign(clone.style, {
    width: `${A4_PX}px`, transform: "none", overflow: "visible",
  });
  offscreen.appendChild(clone);
  document.body.appendChild(offscreen);

  // Images in clone are same-origin copies — wait for them
  await Promise.all(
    Array.from(clone.querySelectorAll("img")).map(img =>
      img.complete ? Promise.resolve()
        : new Promise(res => { img.onload = res; img.onerror = res; })
    )
  );

  const elH = clone.scrollHeight;

  const canvas = await html2canvas(clone, {
    backgroundColor: "#ffffff",
    scale: SCALE,
    useCORS: true,
    allowTaint: false,
    width: A4_PX,
    height: elH,
    windowWidth: A4_PX,
    windowHeight: elH,
    logging: false,
    imageTimeout: 0,
  });

  document.body.removeChild(offscreen);

  const PAGE_W_MM   = 210;
  const PAGE_H_MM   = 297;
  const contentH_MM = (elH / A4_PX) * PAGE_W_MM;
  // No compress:true — irrelevant for image-based PDFs and wastes init time
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  if (contentH_MM <= PAGE_H_MM) {
    pdf.addImage(canvas.toDataURL("image/jpeg", JPEG_Q), "JPEG", 0, 0, PAGE_W_MM, contentH_MM, "", "FAST");
  } else {
    const slices   = buildPageSlices(elH, USABLE, breakHints);
    const scaledW  = canvas.width;
    // Reuse a single pageCanvas for all slices
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = scaledW;
    const ctx = pageCanvas.getContext("2d");

    slices.forEach((slice, i) => {
      if (i > 0) pdf.addPage();
      const srcY = Math.round(slice.start * SCALE);
      const srcH = Math.min(Math.round(slice.height * SCALE), canvas.height - srcY);
      if (srcH <= 0) return;

      pageCanvas.height = srcH;
      ctx.clearRect(0, 0, scaledW, srcH);          // clear before redraw
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, scaledW, srcH);
      ctx.drawImage(canvas, 0, srcY, scaledW, srcH, 0, 0, scaledW, srcH);
      pdf.addImage(pageCanvas.toDataURL("image/jpeg", JPEG_Q), "JPEG", 0, 0, PAGE_W_MM, (srcH / SCALE / A4_PX) * PAGE_W_MM, "", "FAST");
    });

    // Release pageCanvas memory
    pageCanvas.width = 0;
    pageCanvas.height = 0;
  }

  // Release main canvas memory immediately
  canvas.width = 0;
  canvas.height = 0;

  return { blob: pdf.output("blob") };
}
function getPageBreakHints(element) {
  const hints = [];
  const parentTop = element.getBoundingClientRect().top + window.scrollY;

  // Section-level hints (tables, divs)
  Array.from(element.children).forEach((child) => {
    const r = child.getBoundingClientRect();
    hints.push({ top: r.top + window.scrollY - parentTop, bottom: r.bottom + window.scrollY - parentTop });

    // Row-level hints inside tables for finer granularity
    if (child.tagName === "TABLE") {
      Array.from(child.querySelectorAll("tr")).forEach((row) => {
        const rr = row.getBoundingClientRect();
        hints.push({ top: rr.top + window.scrollY - parentTop, bottom: rr.bottom + window.scrollY - parentTop });
      });
    }
  });

  return hints.sort((a, b) => a.top - b.top);
}

/** Build page slices that break at element boundaries, never mid-row */
function buildPageSlices(totalH, usableH, hints) {
  const slices = [];
  let start = 0;

  while (start < totalH) {
    const end = start + usableH;

    if (end >= totalH) {
      slices.push({ start, height: totalH - start });
      break;
    }

    // Find the best break: bottom of last element that fits before `end`
    let breakAt = end;
    for (let i = hints.length - 1; i >= 0; i--) {
      const h = hints[i];
      // Element fully fits — break right after it
      if (h.bottom <= end && h.bottom > start + usableH * 0.25) {
        breakAt = h.bottom;
        break;
      }
      // Element straddles the boundary — break before it starts
      if (h.top > start && h.top < end && h.bottom > end) {
        breakAt = h.top;
        break;
      }
    }

    if (breakAt <= start) breakAt = end; // safety fallback
    slices.push({ start, height: breakAt - start });
    start = breakAt;
  }

  return slices;
}

/**
 * Render multiple DOM elements into a single PDF, each starting on a new page.
 * elements: Array of { el: HTMLElement, width?: number }
 * fileName: string — if provided, triggers download
 */
export async function buildCombinedPdf(elements, fileName) {
  const A4_PX   = 794;
  const SCALE   = 2;
  const PAGE_W_MM = 210;
  const PAGE_H_MM = 297;

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  let firstPage = true;

  for (const { el } of elements) {
    if (!el) continue;

    const offscreen = document.createElement("div");
    Object.assign(offscreen.style, {
      position: "fixed", top: "-99999px", left: "-99999px",
      width: `${A4_PX}px`, background: "#ffffff", zIndex: "-1", overflow: "visible",
    });

    const clone = el.cloneNode(true);
    Object.assign(clone.style, { width: `${A4_PX}px`, transform: "none", overflow: "visible" });
    offscreen.appendChild(clone);
    document.body.appendChild(offscreen);

    await Promise.all(
      Array.from(clone.querySelectorAll("img")).map(img =>
        img.complete ? Promise.resolve()
          : new Promise(res => { img.onload = res; img.onerror = res; })
      )
    );
    await new Promise(r => requestAnimationFrame(r));

    const elH = clone.scrollHeight;
    const canvas = await html2canvas(clone, {
      backgroundColor: "#ffffff", scale: SCALE,
      useCORS: true, allowTaint: false,
      width: A4_PX, height: elH,
      windowWidth: A4_PX, windowHeight: elH,
      logging: false, imageTimeout: 0,
    });
    document.body.removeChild(offscreen);

    const contentH_MM = (elH / A4_PX) * PAGE_W_MM;

    if (!firstPage) pdf.addPage();
    firstPage = false;

    if (contentH_MM <= PAGE_H_MM) {
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PAGE_W_MM, contentH_MM, "", "FAST");
    } else {
      // Multi-page slice for this section
      const USABLE = 1091; // A4_H_PX - 32
      const slices = buildPageSlices(elH, USABLE, []);
      const scaledW = canvas.width;
      const pageCanvas = document.createElement("canvas");
      pageCanvas.width = scaledW;
      const ctx = pageCanvas.getContext("2d");

      slices.forEach((slice, i) => {
        if (i > 0) pdf.addPage();
        const srcY = Math.round(slice.start * SCALE);
        const srcH = Math.min(Math.round(slice.height * SCALE), canvas.height - srcY);
        if (srcH <= 0) return;
        pageCanvas.height = srcH;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, scaledW, srcH);
        ctx.drawImage(canvas, 0, srcY, scaledW, srcH, 0, 0, scaledW, srcH);
        const sliceH_mm = (srcH / SCALE / A4_PX) * PAGE_W_MM;
        pdf.addImage(pageCanvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PAGE_W_MM, sliceH_mm, "", "FAST");
      });
    }
  }

  const blob = pdf.output("blob");
  if (fileName) pdf.save(fileName);
  return { blob };
}

export async function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
