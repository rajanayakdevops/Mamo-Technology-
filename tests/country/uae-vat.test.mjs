import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateInvoice, calculatePurchaseVat, simplifiedInvoiceEligibility,
  validateCreditNote, validateInvoiceInput, TaxValidationError, UAEVATProvider,
} from "../../src/country/tax/UAEVATProvider.js";
import { getTaxProvider } from "../../src/country/tax/taxEngine.js";

const line = (o) => ({ id: o.id || "l", quantity: 1, unitPrice: 0, taxCategory: "S", ...o });

test("5% standard rated, tax exclusive: AED 1,000 → VAT 50 → 1,050", () => {
  const r = calculateInvoice({ items: [line({ unitPrice: 1000 })] });
  assert.equal(r.totalExclVat, 1000);
  assert.equal(r.totalVat, 50);
  assert.equal(r.totalInclVat, 1050);
  assert.equal(r.currency, "AED");
});

test("tax inclusive: AED 105 → taxable 100, VAT 5", () => {
  const r = calculateInvoice({ pricesIncludeVat: true, items: [line({ unitPrice: 105 })] });
  assert.equal(r.totalExclVat, 100);
  assert.equal(r.totalVat, 5);
  assert.equal(r.totalInclVat, 105);
});

test("tax inclusive keeps the customer-facing total exact on awkward amounts", () => {
  const r = calculateInvoice({ pricesIncludeVat: true, items: [line({ unitPrice: 99.99, quantity: 3 })] });
  assert.equal(r.totalInclVat, 299.97);
  assert.equal(r.totalExclVat, 285.69); // 299.97 / 1.05 = 285.6857… → 285.69
  assert.equal(r.totalVat, 14.28);
});

test("zero-rated, exempt, out-of-scope, reverse charge carry no VAT and are bucketed", () => {
  const r = calculateInvoice({ items: [
    line({ id: "s", unitPrice: 200, taxCategory: "S" }),
    line({ id: "z", unitPrice: 300, taxCategory: "Z" }),
    line({ id: "e", unitPrice: 400, taxCategory: "E" }),
    line({ id: "o", unitPrice: 500, taxCategory: "O" }),
    line({ id: "rc", unitPrice: 600, taxCategory: "AE" }),
  ] });
  assert.equal(r.totalVat, 10);
  assert.equal(r.totalExclVat, 2000);
  assert.deepEqual(r.salesByTreatment,
    { standardRated: 200, zeroRated: 300, exempt: 400, outOfScope: 500, reverseCharge: 600 });
  assert.equal(r.hasReverseCharge, true);
  assert.equal(r.reverseChargeVatForRecipient, 30);
  assert.equal(r.vatBreakdown.length, 5);
});

test("line discounts (percent and amount)", () => {
  const r = calculateInvoice({ items: [
    line({ id: "a", quantity: 2, unitPrice: 500, discountPct: 10 }),   // 1000 - 100
    line({ id: "b", quantity: 1, unitPrice: 200, discountAmount: 50 }), // 200 - 50
  ] });
  assert.equal(r.subtotal, 1200);
  assert.equal(r.lineDiscounts, 150);
  assert.equal(r.totalExclVat, 1050);
  assert.equal(r.totalVat, 52.5);
  assert.equal(r.totalInclVat, 1102.5);
});

test("invoice-level discount is allocated across categories proportionally", () => {
  const r = calculateInvoice({
    invoiceDiscount: { type: "amount", value: 100 },
    items: [line({ id: "s", unitPrice: 600, taxCategory: "S" }), line({ id: "z", unitPrice: 400, taxCategory: "Z" })],
  });
  assert.equal(r.invoiceDiscount, 100);
  const s = r.vatBreakdown.find((b) => b.category === "S");
  const z = r.vatBreakdown.find((b) => b.category === "Z");
  assert.equal(s.taxable, 540);
  assert.equal(z.taxable, 360);
  assert.equal(r.totalVat, 27);
  assert.equal(r.totalInclVat, 927);
});

test("invoice-level percentage discount and allocation remainder sum exactly", () => {
  const r = calculateInvoice({
    invoiceDiscount: { type: "percent", value: 10 },
    items: [line({ id: "1", unitPrice: 33.33 }), line({ id: "2", unitPrice: 33.33 }), line({ id: "3", unitPrice: 33.34 })],
  });
  assert.equal(r.invoiceDiscount, 10);
  const allocated = r.items.reduce((s, i) => Math.round((s + i.invoiceDiscountShare) * 100) / 100, 0);
  assert.equal(allocated, 10);
  assert.equal(r.totalExclVat, 90);
  assert.equal(r.totalVat, 4.5);
});

test("rounding: category mode rounds once per category; line mode per line", () => {
  const items = [line({ id: "1", unitPrice: 0.1 }), line({ id: "2", unitPrice: 0.1 }), line({ id: "3", unitPrice: 0.1 })];
  // VAT per line 0.005 → 0.01 each (half-up); category: 0.30 × 5% = 0.015 → 0.02
  assert.equal(calculateInvoice({ items, roundingMode: "category" }).totalVat, 0.02);
  assert.equal(calculateInvoice({ items, roundingMode: "line" }).totalVat, 0.03);
});

test("no floating-point drift on many small lines", () => {
  const items = Array.from({ length: 1000 }, (_, i) => line({ id: String(i), unitPrice: 0.1 }));
  const r = calculateInvoice({ items });
  assert.equal(r.totalExclVat, 100);
  assert.equal(r.totalVat, 5);
});

test("multiple standard rates are kept as separate breakdown rows", () => {
  const r = calculateInvoice({ items: [line({ id: "a", unitPrice: 100 }), line({ id: "b", unitPrice: 100, vatRate: 0 })] });
  assert.equal(r.vatBreakdown.length, 2);
  assert.equal(r.totalVat, 5);
});

test("foreign-currency invoice requires an AED rate and states VAT in AED", () => {
  assert.throws(() => calculateInvoice({ currency: "USD", items: [line({ unitPrice: 100 })] }), TaxValidationError);
  const r = calculateInvoice({ currency: "USD", exchangeRateToAED: 3.6725, items: [line({ unitPrice: 100 })] });
  assert.equal(r.totalVat, 5);
  assert.deepEqual(r.aed, { totalExclVat: 367.25, totalVat: 18.36, totalInclVat: 385.61, amountDue: 385.61 });
});

test("validation returns meaningful errors", () => {
  const errs = validateInvoiceInput({ items: [
    { quantity: -1, unitPrice: "x", taxCategory: "Q" },
    { quantity: 1, unitPrice: 10, taxCategory: "Z", vatRate: 5 },
    { quantity: 1, unitPrice: 10, taxCategory: "S", discountAmount: 20 },
  ] });
  const codes = errs.map((e) => e.code).sort();
  assert.deepEqual(codes, ["BAD_CATEGORY", "BAD_PRICE", "BAD_QTY", "DISCOUNT_EXCEEDS_LINE", "RATE_CATEGORY_MISMATCH"]);
  assert.deepEqual(validateInvoiceInput({ items: [] }).map((e) => e.code), ["NO_ITEMS"]);
});

test("input VAT: recoverability is never assumed", () => {
  const pending = calculatePurchaseVat({ amount: 1000 });
  assert.equal(pending.inputVat, 50);
  assert.equal(pending.recoverabilityPending, true);
  assert.equal(pending.recoverableVat, 0);
  assert.equal(pending.nonRecoverableVat, 0);

  const full = calculatePurchaseVat({ amount: 1050, amountIncludesVat: true, recoverablePct: 100 });
  assert.equal(full.amountExclVat, 1000);
  assert.equal(full.recoverableVat, 50);

  const partial = calculatePurchaseVat({ amount: 1000, recoverablePct: 40 });
  assert.equal(partial.recoverableVat, 20);
  assert.equal(partial.nonRecoverableVat, 30);

  const blocked = calculatePurchaseVat({ amount: 1000, recoverablePct: 0 });
  assert.equal(blocked.nonRecoverableVat, 50);
});

test("input VAT: reverse charge self-assessment, exempt purchases", () => {
  const rc = calculatePurchaseVat({ amount: 2000, taxCategory: "AE", recoverablePct: 100 });
  assert.equal(rc.reverseChargeOutputVat, 100);
  assert.equal(rc.recoverableVat, 100);
  assert.equal(rc.totalPaid, 2000);
  const ex = calculatePurchaseVat({ amount: 500, taxCategory: "E", recoverablePct: 100 });
  assert.equal(ex.inputVat, 0);
});

test("simplified tax invoice eligibility", () => {
  assert.equal(simplifiedInvoiceEligibility({ recipientVatRegistered: false, totalInclVatAED: 50000 }).eligible, true);
  assert.equal(simplifiedInvoiceEligibility({ recipientVatRegistered: true, totalInclVatAED: 10000 }).eligible, true);
  assert.equal(simplifiedInvoiceEligibility({ recipientVatRegistered: true, totalInclVatAED: 10500 }).eligible, false);
});

test("credit note: VAT reversal and over-credit protection", () => {
  const original = calculateInvoice({ items: [line({ unitPrice: 1000 })] });
  const credit = calculateInvoice({ items: [line({ unitPrice: 400 })] });
  const ok = validateCreditNote({ originalCalc: original, creditCalc: credit });
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.vatAdjustment, -20);
  assert.equal(ok.taxableAdjustment, -400);

  const over = validateCreditNote({ originalCalc: original, creditCalc: credit, previouslyCreditedInclVat: 700 });
  assert.deepEqual(over.errors.map((e) => e.code), ["OVER_CREDIT"]);

  const wrongCat = calculateInvoice({ items: [line({ unitPrice: 10, taxCategory: "Z" })] });
  assert.deepEqual(validateCreditNote({ originalCalc: original, creditCalc: wrongCat }).errors.map((e) => e.code),
    ["CATEGORY_NOT_ON_ORIGINAL"]);
  assert.deepEqual(validateCreditNote({ originalCalc: null, creditCalc: credit }).errors.map((e) => e.code), ["NO_ORIGINAL"]);
});

test("taxEngine resolves UAE companies only via explicit countryCode", () => {
  assert.equal(getTaxProvider({ countryCode: "AE" }), UAEVATProvider);
  assert.equal(getTaxProvider("UAE"), UAEVATProvider);
});
