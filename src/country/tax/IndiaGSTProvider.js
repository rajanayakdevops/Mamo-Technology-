// ─────────────────────────────────────────────
// IndiaGSTProvider — adapter over the EXISTING GST implementation.
//
// It does not re-implement any GST maths. `calculateInvoice` returns the
// untouched result of utils/invoice.js `calculateInvoiceTotals` under
// `legacy`, plus a country-neutral `summary` derived from it. Existing
// screens keep calling calculateInvoiceTotals directly; nothing changes
// for Indian companies. Characterization tests lock this in
// (tests/country/india-gst.regression.test.mjs).
// ─────────────────────────────────────────────
import { calculateInvoiceTotals } from "../../utils/invoice.js";
import { determineTaxType, calculateGSTAmounts } from "../../utils/gst.js";

export const IndiaGSTProvider = Object.freeze({
  countryCode: "IN",
  taxSystem: "GST",
  registrationLabel: "GSTIN",

  determineTaxType,
  calculateGSTAmounts,

  calculateInvoice(invoice) {
    const legacy = calculateInvoiceTotals(invoice);
    const rate = Number(invoice?.gstRate || 0);
    const taxLines = legacy.taxType === "INTRA_STATE"
      ? [
          { code: "CGST", label: `CGST (${rate / 2}%)`, rate: rate / 2, amount: legacy.cgstInr },
          { code: "SGST", label: `SGST (${rate / 2}%)`, rate: rate / 2, amount: legacy.sgstInr },
        ]
      : [{ code: "IGST", label: `IGST (${rate}%)`, rate, amount: legacy.igstInr }];

    return {
      countryCode: "IN",
      legacy,
      summary: {
        currency: legacy.currency,
        subtotal: legacy.subtotalInr,
        discount: legacy.totalDiscount,
        taxable: legacy.taxableTotal,
        tax: legacy.gstValueInr,
        additionalCharges: legacy.additionalCharges,
        roundOff: legacy.roundOff,
        total: legacy.totalInr,
        taxLines,
      },
    };
  },
});
