// ─────────────────────────────────────────────
// UAEVATProvider — UAE VAT calculation engine.
//
// Pure functions, exact decimal arithmetic (../decimal.js), no UI code.
//
// Tax categories use the UNCL5305 codes used by Peppol / PINT AE so the
// same values can flow into structured eInvoices later:
//   S  = Standard rated (5% by default, configurable)
//   Z  = Zero rated
//   E  = Exempt
//   O  = Outside the scope of VAT
//   AE = Reverse charge (supplier charges no VAT; recipient self-accounts)
//
// Rounding (configurable via `roundingMode`):
//   "category" (default) — VAT computed once per category/rate on the summed
//                          taxable amount, rounded half-up to 2dp. Matches the
//                          Peppol/EN16931 rule (VAT breakdown = taxable × rate).
//                          Per-line VAT is then indicative only.
//   "line"               — VAT rounded per line and summed.
// ─────────────────────────────────────────────
import { Dec, allocateProportionally } from "../decimal.js";

export const UAE_STANDARD_RATE = 5;

export const VAT_CATEGORIES = Object.freeze({
  S:  { code: "S",  label: "Standard Rated", chargesVat: true,  bucket: "standardRated" },
  Z:  { code: "Z",  label: "Zero Rated",     chargesVat: false, bucket: "zeroRated" },
  E:  { code: "E",  label: "Exempt",         chargesVat: false, bucket: "exempt" },
  O:  { code: "O",  label: "Out of Scope",   chargesVat: false, bucket: "outOfScope" },
  AE: { code: "AE", label: "Reverse Charge", chargesVat: false, bucket: "reverseCharge" },
});

export class TaxValidationError extends Error {
  constructor(errors) {
    super(errors.map((e) => e.message).join("; "));
    this.name = "TaxValidationError";
    this.errors = errors;
  }
}

const isNum = (v) => v !== "" && v !== null && v !== undefined && Number.isFinite(Number(v));

function rateFor(item, config) {
  const cat = VAT_CATEGORIES[item.taxCategory];
  if (!cat || !cat.chargesVat) return Dec.zero();
  return Dec.of(isNum(item.vatRate) ? item.vatRate : config.standardRate);
}

/** Returns an array of { path, code, message }. Empty = valid. */
export function validateInvoiceInput(invoice, options = {}) {
  const errors = [];
  const add = (path, code, message) => errors.push({ path, code, message });
  const items = invoice?.items || [];

  if (items.length === 0) add("items", "NO_ITEMS", "At least one line item is required");

  items.forEach((it, i) => {
    const p = `items[${i}]`;
    if (!VAT_CATEGORIES[it.taxCategory]) {
      add(`${p}.taxCategory`, "BAD_CATEGORY", `Line ${i + 1}: unknown VAT category "${it.taxCategory}"`);
    }
    if (!isNum(it.quantity) || Number(it.quantity) < 0) {
      add(`${p}.quantity`, "BAD_QTY", `Line ${i + 1}: quantity must be a non-negative number`);
    }
    if (!isNum(it.unitPrice) || Number(it.unitPrice) < 0) {
      add(`${p}.unitPrice`, "BAD_PRICE", `Line ${i + 1}: unit price must be a non-negative number`);
    }
    if (isNum(it.discountPct) && (Number(it.discountPct) < 0 || Number(it.discountPct) > 100)) {
      add(`${p}.discountPct`, "BAD_DISCOUNT", `Line ${i + 1}: discount % must be between 0 and 100`);
    }
    if (isNum(it.discountAmount) && Number(it.discountAmount) < 0) {
      add(`${p}.discountAmount`, "BAD_DISCOUNT", `Line ${i + 1}: discount amount cannot be negative`);
    }
    if (isNum(it.quantity) && isNum(it.unitPrice) && isNum(it.discountAmount)
        && Dec.of(it.discountAmount).gt(Dec.of(it.quantity).times(it.unitPrice).round(2))) {
      add(`${p}.discountAmount`, "DISCOUNT_EXCEEDS_LINE", `Line ${i + 1}: discount exceeds line amount`);
    }
    if (it.taxCategory && it.taxCategory !== "S" && isNum(it.vatRate) && Number(it.vatRate) !== 0) {
      add(`${p}.vatRate`, "RATE_CATEGORY_MISMATCH",
        `Line ${i + 1}: category ${it.taxCategory} must have a 0% VAT rate on the invoice`);
    }
    if (isNum(it.vatRate) && (Number(it.vatRate) < 0 || Number(it.vatRate) > 100)) {
      add(`${p}.vatRate`, "BAD_RATE", `Line ${i + 1}: VAT rate must be between 0 and 100`);
    }
  });

  const d = invoice?.invoiceDiscount;
  if (d && isNum(d.value)) {
    if (Number(d.value) < 0) add("invoiceDiscount", "BAD_DISCOUNT", "Invoice discount cannot be negative");
    if (d.type === "percent" && Number(d.value) > 100) {
      add("invoiceDiscount", "BAD_DISCOUNT", "Invoice discount % cannot exceed 100");
    }
  }
  if (options.requireCurrency !== false && invoice?.currency && invoice.currency !== "AED") {
    // Not an error: foreign-currency invoices are allowed, but VAT must also be shown in AED.
    if (!isNum(invoice.exchangeRateToAED) || Number(invoice.exchangeRateToAED) <= 0) {
      add("exchangeRateToAED", "FX_RATE_REQUIRED",
        `Invoice currency is ${invoice.currency}: an exchange rate to AED is required to state VAT in AED`);
    }
  }
  return errors;
}

/**
 * Calculate a UAE VAT invoice.
 *
 * @param {object} invoice
 *   { currency="AED", pricesIncludeVat=false, roundingMode="category",
 *     exchangeRateToAED?, invoiceDiscount?: {type:"percent"|"amount", value},
 *     items: [{ id, quantity, unitPrice, discountPct?, discountAmount?, taxCategory, vatRate? }] }
 * @param {object} [taxConfig] { standardRate=5 }
 */
export function calculateInvoice(invoice, taxConfig = {}) {
  const errors = validateInvoiceInput(invoice);
  if (errors.length) throw new TaxValidationError(errors);

  const config = { standardRate: UAE_STANDARD_RATE, ...taxConfig };
  const inclusive = Boolean(invoice.pricesIncludeVat);
  const roundingMode = invoice.roundingMode === "line" ? "line" : "category";
  const HUNDRED = Dec.of(100);

  // 1. Line gross and line-level discount
  const lines = invoice.items.map((it) => {
    const gross = Dec.of(it.quantity).times(it.unitPrice).round(2);
    let lineDiscount = isNum(it.discountPct) && Number(it.discountPct) > 0
      ? gross.times(it.discountPct).div(HUNDRED).round(2)
      : Dec.of(isNum(it.discountAmount) ? it.discountAmount : 0).round(2);
    lineDiscount = lineDiscount.min(gross);
    return { src: it, gross, lineDiscount, net: gross.minus(lineDiscount), rate: rateFor(it, config) };
  });

  // 2. Invoice-level discount, allocated proportionally so per-category bases stay correct
  const sumNet = Dec.sum(lines.map((l) => l.net));
  let invoiceDiscount = Dec.zero();
  const d = invoice.invoiceDiscount;
  if (d && isNum(d.value) && Number(d.value) > 0) {
    invoiceDiscount = d.type === "percent"
      ? sumNet.times(d.value).div(HUNDRED).round(2)
      : Dec.of(d.value).round(2);
    invoiceDiscount = invoiceDiscount.min(sumNet);
  }
  const allocations = allocateProportionally(invoiceDiscount, lines.map((l) => l.net));

  // 3. Per-line amounts after all discounts, split into taxable + VAT
  const computed = lines.map((l, i) => {
    const amount = l.net.minus(allocations[i]); // excl. VAT, or incl. VAT if inclusive
    let taxable, vat;
    if (inclusive) {
      taxable = amount.times(HUNDRED).div(HUNDRED.plus(l.rate)).round(2);
      vat = amount.minus(taxable);
    } else {
      taxable = amount;
      vat = taxable.times(l.rate).div(HUNDRED).round(2);
    }
    return { ...l, invoiceDiscountShare: allocations[i], amount, taxable, vat };
  });

  // 4. VAT breakdown per category + rate
  const groups = new Map();
  for (const c of computed) {
    const key = `${c.src.taxCategory}|${c.rate.toString()}`;
    if (!groups.has(key)) groups.set(key, { category: c.src.taxCategory, rate: c.rate, lines: [] });
    groups.get(key).lines.push(c);
  }
  const breakdown = [...groups.values()].map((g) => {
    let taxable, vat;
    // Category taxable amount is always the sum of the line net amounts
    // (Peppol/EN16931 rule BR-CO / BR-S-08), in every mode.
    taxable = Dec.sum(g.lines.map((l) => l.taxable));
    vat = roundingMode === "line"
      ? Dec.sum(g.lines.map((l) => l.vat))
      : taxable.times(g.rate).div(HUNDRED).round(2);
    return { category: g.category, label: VAT_CATEGORIES[g.category].label, rate: g.rate, taxable, vat };
  });

  // 5. Totals
  const subtotal = Dec.sum(computed.map((l) => l.gross));
  const lineDiscounts = Dec.sum(computed.map((l) => l.lineDiscount));
  const totalExclVat = Dec.sum(breakdown.map((b) => b.taxable));
  const totalVat = Dec.sum(breakdown.map((b) => b.vat));
  const totalInclVat = totalExclVat.plus(totalVat);
  // With VAT-inclusive prices the customer pays the sum of the inclusive line amounts.
  // Any difference (at most a few fils) from per-category VAT rounding is shown as a
  // rounding adjustment (Peppol PayableRoundingAmount), never hidden inside VAT.
  const amountDue = inclusive ? Dec.sum(computed.map((l) => l.amount)) : totalInclVat;
  const roundingAdjustment = amountDue.minus(totalInclVat);

  const buckets = { standardRated: 0, zeroRated: 0, exempt: 0, outOfScope: 0, reverseCharge: 0 };
  for (const b of breakdown) {
    const key = VAT_CATEGORIES[b.category].bucket;
    buckets[key] = Dec.of(buckets[key]).plus(b.taxable).toNumber();
  }
  const reverseChargeBase = Dec.of(buckets.reverseCharge);

  const result = {
    countryCode: "AE",
    taxSystem: "VAT",
    currency: invoice.currency || "AED",
    pricesIncludeVat: inclusive,
    roundingMode,
    lineVatIsIndicative: roundingMode === "category",
    items: computed.map((c) => ({
      id: c.src.id,
      taxCategory: c.src.taxCategory,
      vatRate: c.rate.toNumber(4),
      gross: c.gross.toNumber(),
      lineDiscount: c.lineDiscount.toNumber(),
      invoiceDiscountShare: c.invoiceDiscountShare.toNumber(),
      taxable: c.taxable.toNumber(),
      vat: c.vat.toNumber(),
      total: c.taxable.plus(c.vat).toNumber(),
    })),
    vatBreakdown: breakdown.map((b) => ({
      category: b.category, label: b.label, rate: b.rate.toNumber(4),
      taxable: b.taxable.toNumber(), vat: b.vat.toNumber(),
    })),
    salesByTreatment: buckets,
    subtotal: subtotal.toNumber(),
    lineDiscounts: lineDiscounts.toNumber(),
    invoiceDiscount: invoiceDiscount.toNumber(),
    totalDiscount: lineDiscounts.plus(invoiceDiscount).toNumber(),
    totalExclVat: totalExclVat.toNumber(),
    totalVat: totalVat.toNumber(),
    totalInclVat: totalInclVat.toNumber(),
    roundingAdjustment: roundingAdjustment.toNumber(),
    amountDue: amountDue.toNumber(),
    hasReverseCharge: !reverseChargeBase.isZero(),
    // Informational: VAT the recipient must self-account for under reverse charge.
    reverseChargeVatForRecipient: reverseChargeBase.times(config.standardRate).div(HUNDRED).round(2).toNumber(),
  };

  // Tax amounts must also be expressed in AED on foreign-currency invoices.
  if (result.currency !== "AED") {
    const fx = Dec.of(invoice.exchangeRateToAED);
    result.exchangeRateToAED = fx.toNumber(6);
    result.aed = {
      totalExclVat: totalExclVat.times(fx).round(2).toNumber(),
      totalVat: totalVat.times(fx).round(2).toNumber(),
      totalInclVat: totalInclVat.times(fx).round(2).toNumber(),
      amountDue: amountDue.times(fx).round(2).toNumber(),
    };
  }
  return result;
}

/**
 * Whether a Simplified Tax Invoice may be issued instead of a full Tax Invoice.
 * Threshold comes from config (countries.js) and must be legally verified.
 */
export function simplifiedInvoiceEligibility({ recipientVatRegistered, totalInclVatAED, thresholdAED = 10000 }) {
  if (!recipientVatRegistered) return { eligible: true, reason: "Recipient is not VAT registered" };
  if (Dec.of(totalInclVatAED ?? 0).lte(thresholdAED)) {
    return { eligible: true, reason: `Consideration does not exceed AED ${thresholdAED} (incl. VAT)` };
  }
  return { eligible: false, reason: `Registered recipient and consideration exceeds AED ${thresholdAED}: full Tax Invoice required` };
}

/**
 * Purchase / expense input VAT.
 * Recoverability is NEVER assumed: without an explicit `recoverablePct`
 * the VAT is reported as pending classification, with nothing recoverable.
 *
 * @param {object} p { amount, amountIncludesVat=false, taxCategory="S", vatRate?, recoverablePct? }
 */
export function calculatePurchaseVat(p, taxConfig = {}) {
  const config = { standardRate: UAE_STANDARD_RATE, ...taxConfig };
  const category = p.taxCategory || "S";
  if (!VAT_CATEGORIES[category]) throw new TaxValidationError([{ path: "taxCategory", code: "BAD_CATEGORY", message: `Unknown VAT category "${category}"` }]);
  if (!isNum(p.amount) || Number(p.amount) < 0) throw new TaxValidationError([{ path: "amount", code: "BAD_AMOUNT", message: "Amount must be a non-negative number" }]);

  const HUNDRED = Dec.of(100);
  const amount = Dec.of(p.amount).round(2);
  const isReverseCharge = category === "AE";
  // Reverse charge: supplier charged no VAT; recipient self-assesses at the standard rate.
  const rate = isReverseCharge
    ? Dec.of(isNum(p.vatRate) ? p.vatRate : config.standardRate)
    : rateFor({ taxCategory: category, vatRate: p.vatRate }, config);

  let exclVat, inputVat;
  if (p.amountIncludesVat && !isReverseCharge) {
    exclVat = amount.times(HUNDRED).div(HUNDRED.plus(rate)).round(2);
    inputVat = amount.minus(exclVat);
  } else {
    exclVat = amount;
    inputVat = exclVat.times(rate).div(HUNDRED).round(2);
  }

  const pending = !isNum(p.recoverablePct);
  if (!pending && (Number(p.recoverablePct) < 0 || Number(p.recoverablePct) > 100)) {
    throw new TaxValidationError([{ path: "recoverablePct", code: "BAD_PCT", message: "Recoverable % must be between 0 and 100" }]);
  }
  const recoverable = pending ? Dec.zero() : inputVat.times(p.recoverablePct).div(HUNDRED).round(2);
  const nonRecoverable = pending ? Dec.zero() : inputVat.minus(recoverable);

  return {
    taxCategory: category,
    vatRate: rate.toNumber(4),
    amountExclVat: exclVat.toNumber(),
    inputVat: inputVat.toNumber(),
    // Under reverse charge the supplier did not charge VAT, so cash paid excludes it.
    totalPaid: (isReverseCharge ? exclVat : exclVat.plus(inputVat)).toNumber(),
    reverseChargeOutputVat: isReverseCharge ? inputVat.toNumber() : 0,
    recoverableVat: recoverable.toNumber(),
    nonRecoverableVat: nonRecoverable.toNumber(),
    recoverabilityPending: pending,
  };
}

/**
 * Validate a tax credit note against its original invoice.
 * `previouslyCreditedInclVat` = sum of earlier credit notes on the same invoice.
 * Returns { errors, vatAdjustment } where vatAdjustment is negative (reduces output VAT).
 */
export function validateCreditNote({ originalCalc, creditCalc, previouslyCreditedInclVat = 0 }) {
  const errors = [];
  if (!originalCalc) errors.push({ code: "NO_ORIGINAL", message: "A credit note must reference an original tax invoice" });
  if (originalCalc && creditCalc) {
    const available = Dec.of(originalCalc.totalInclVat).minus(previouslyCreditedInclVat);
    if (Dec.of(creditCalc.totalInclVat).gt(available)) {
      errors.push({ code: "OVER_CREDIT", message: `Credited amount ${creditCalc.totalInclVat} exceeds remaining creditable amount ${available.toFixed(2)}` });
    }
    const origByCat = new Map(originalCalc.vatBreakdown.map((b) => [`${b.category}|${b.rate}`, b]));
    for (const b of creditCalc.vatBreakdown) {
      if (!origByCat.has(`${b.category}|${b.rate}`)) {
        errors.push({ code: "CATEGORY_NOT_ON_ORIGINAL", message: `VAT category ${b.category} at ${b.rate}% does not appear on the original invoice` });
      }
    }
  }
  return {
    errors,
    vatAdjustment: creditCalc ? Dec.of(creditCalc.totalVat).neg().toNumber() : 0,
    taxableAdjustment: creditCalc ? Dec.of(creditCalc.totalExclVat).neg().toNumber() : 0,
  };
}

export const UAEVATProvider = Object.freeze({
  countryCode: "AE",
  taxSystem: "VAT",
  registrationLabel: "TRN",
  categories: VAT_CATEGORIES,
  validateInvoiceInput,
  calculateInvoice,
  calculatePurchaseVat,
  simplifiedInvoiceEligibility,
  validateCreditNote,
});
