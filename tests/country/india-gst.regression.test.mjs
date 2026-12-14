// Characterization tests for the EXISTING India GST implementation.
// These lock in today's behaviour so any future refactor that changes an
// Indian GST number fails loudly. They exercise unmodified source files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateInvoiceTotals } from "../../src/utils/invoice.js";
import { determineTaxType, calculateGSTAmounts } from "../../src/utils/gst.js";
import { IndiaGSTProvider } from "../../src/country/tax/IndiaGSTProvider.js";
import { getTaxProvider } from "../../src/country/tax/taxEngine.js";

test("determineTaxType: same state → intra, different → inter, missing → unknown", () => {
  assert.equal(determineTaxType("24", "24"), "INTRA_STATE");
  assert.equal(determineTaxType("24", "27"), "INTER_STATE");
  assert.equal(determineTaxType("", "27"), "UNKNOWN");
});

test("calculateGSTAmounts: intra-state splits CGST/SGST, odd paise go to SGST", () => {
  assert.deepEqual(calculateGSTAmounts(10000, 18, "INTRA_STATE"),
    { cgstAmount: 900, sgstAmount: 900, igstAmount: 0, totalTax: 1800, totalAmount: 11800 });
  const odd = calculateGSTAmounts(100.05, 18, "INTRA_STATE"); // 18.009 → 18.01
  assert.equal(odd.totalTax, 18.01);
  assert.equal(Math.round((odd.cgstAmount + odd.sgstAmount) * 100) / 100, 18.01);
});

test("calculateGSTAmounts: inter-state and unknown use IGST", () => {
  assert.deepEqual(calculateGSTAmounts(1000, 12, "INTER_STATE"),
    { cgstAmount: 0, sgstAmount: 0, igstAmount: 120, totalTax: 120, totalAmount: 1120 });
  assert.equal(calculateGSTAmounts(1000, 5, "UNKNOWN").igstAmount, 50);
});

test("calculateInvoiceTotals: intra-state 18% with line discount", () => {
  const t = calculateInvoiceTotals({
    currency: "INR", gstRate: 18, taxType: "INTRA_STATE",
    items: [
      { quantity: 2, rateInr: 5000, discountPct: 10 },   // 10000 - 1000 = 9000
      { quantity: 1, rateInr: 1000, discountAmt: 100 },  // 1000 - 100 = 900
    ],
  });
  assert.equal(t.subtotalInr, 11000);
  assert.equal(t.totalDiscount, 1100);
  assert.equal(t.taxableTotal, 9900);
  assert.equal(t.gstValueInr, 1782);
  assert.equal(t.cgstInr, 891);
  assert.equal(t.sgstInr, 891);
  assert.equal(t.igstInr, 0);
  assert.equal(t.totalInr, 11682);
  assert.equal(t.total, 11682);
});

test("calculateInvoiceTotals: taxMode fallback when taxType is empty", () => {
  const intra = calculateInvoiceTotals({ gstRate: 18, taxType: "", taxMode: "intra", items: [{ quantity: 1, rateInr: 100 }] });
  assert.equal(intra.taxType, "INTRA_STATE");
  const inter = calculateInvoiceTotals({ gstRate: 18, taxType: "", taxMode: "inter", items: [{ quantity: 1, rateInr: 100 }] });
  assert.equal(inter.taxType, "INTER_STATE");
  assert.equal(inter.igstInr, 18);
});

test("calculateInvoiceTotals: additional charges and round-off are untaxed adders", () => {
  const t = calculateInvoiceTotals({
    gstRate: 18, taxType: "INTER_STATE", additionalCharges: 50, roundOff: -0.4,
    items: [{ quantity: 3, rateInr: 333.33 }],
  });
  assert.equal(t.taxableTotal, 999.99);
  assert.equal(t.gstValueInr, 180);
  assert.equal(t.totalInr, 1229.59);
});

test("calculateInvoiceTotals: export (0%) and foreign currency conversion unchanged", () => {
  const t = calculateInvoiceTotals({
    currency: "USD", gstRate: 0, taxType: "INTER_STATE",
    items: [{ quantity: 1, rateInr: 8310 }],
  });
  assert.equal(t.gstValueInr, 0);
  assert.equal(t.totalInr, 8310);
  assert.equal(t.total, 100); // 8310 / 83.1 (existing static rate)
});

test("IndiaGSTProvider returns the legacy result unchanged", () => {
  const inv = { gstRate: 18, taxType: "INTRA_STATE", items: [{ quantity: 1, rateInr: 1234.56, discountPct: 5 }] };
  const out = IndiaGSTProvider.calculateInvoice(inv);
  assert.deepEqual(out.legacy, calculateInvoiceTotals(inv));
  assert.equal(out.summary.total, out.legacy.totalInr);
  assert.deepEqual(out.summary.taxLines.map((l) => l.code), ["CGST", "SGST"]);
});

test("taxEngine: existing companies (no countryCode) resolve to India GST", () => {
  assert.equal(getTaxProvider({ name: "Legacy Co", country: "India" }), IndiaGSTProvider);
  assert.equal(getTaxProvider({}), IndiaGSTProvider);
  assert.equal(getTaxProvider(null), IndiaGSTProvider);
  // Free-text address country must NOT switch the tax system
  assert.equal(getTaxProvider({ country: "United Arab Emirates" }), IndiaGSTProvider);
});
