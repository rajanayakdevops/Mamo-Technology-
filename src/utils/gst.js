/**
 * GST Calculation Engine — India GST compliant
 * Determines INTRA_STATE (CGST+SGST) vs INTER_STATE (IGST)
 * based on seller state vs place of supply.
 */

/**
 * Determine tax type from seller state code and place of supply code.
 * @param {string} sellerStateCode  - 2-digit GST state code of the seller
 * @param {string} placeOfSupplyCode - 2-digit GST state code of place of supply
 * @returns {"INTRA_STATE"|"INTER_STATE"|"UNKNOWN"}
 */
export function determineTaxType(sellerStateCode, placeOfSupplyCode) {
  if (!sellerStateCode || !placeOfSupplyCode) return "UNKNOWN";
  return sellerStateCode === placeOfSupplyCode ? "INTRA_STATE" : "INTER_STATE";
}

/**
 * Calculate GST amounts from taxable amount and tax type.
 * @param {number} taxableAmount
 * @param {number} gstRate - total GST rate (e.g. 18 for 18%)
 * @param {"INTRA_STATE"|"INTER_STATE"|"UNKNOWN"} taxType
 * @returns {{ cgstAmount, sgstAmount, igstAmount, totalTax, totalAmount }}
 */
export function calculateGSTAmounts(taxableAmount, gstRate, taxType) {
  const rate = Number(gstRate) || 0;
  const base = Number(taxableAmount) || 0;
  const totalTax = round2(base * rate / 100);

  if (taxType === "INTRA_STATE") {
    const half = round2(totalTax / 2);
    return {
      cgstAmount: half,
      sgstAmount: round2(totalTax - half), // handles odd paise
      igstAmount: 0,
      totalTax,
      totalAmount: round2(base + totalTax),
    };
  }

  // INTER_STATE or UNKNOWN — use IGST
  return {
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: totalTax,
    totalTax,
    totalAmount: round2(base + totalTax),
  };
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Validate PO number — alphanumeric, hyphens, slashes, max 50 chars.
 */
export function validatePONumber(po = "") {
  if (!po) return null; // optional
  if (po.length > 50) return "PO number must be 50 characters or less";
  if (!/^[A-Za-z0-9\-\/_.# ]+$/.test(po)) return "PO number contains invalid characters";
  return null;
}
