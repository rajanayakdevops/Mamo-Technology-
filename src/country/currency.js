// ─────────────────────────────────────────────
// currency.js — Currency formatting for multi-country companies.
//
// IMPORTANT: the existing utils/invoice.js `formatMoney(amountInr, code)`
// treats every stored amount as INR and converts it with a static rate.
// That behaviour is kept untouched for Indian invoices.
//
// UAE documents store amounts natively in their transaction currency (AED),
// so they must use `formatCurrency` below, which never converts.
// ─────────────────────────────────────────────
import { Dec } from "./decimal.js";

const CURRENCIES = {
  INR: { code: "INR", symbol: "₹", locale: "en-IN", minorUnits: 2, name: "Indian Rupee", minorName: "Paise" },
  AED: { code: "AED", symbol: "د.إ", locale: "en-AE", minorUnits: 2, name: "UAE Dirham", minorName: "Fils" },
  USD: { code: "USD", symbol: "$", locale: "en-US", minorUnits: 2, name: "US Dollar", minorName: "Cents" },
  EUR: { code: "EUR", symbol: "€", locale: "de-DE", minorUnits: 2, name: "Euro", minorName: "Cents" },
};

export function getCurrency(code) {
  return CURRENCIES[String(code || "").toUpperCase()] || null;
}

export function listCurrencies() {
  return Object.values(CURRENCIES);
}

/**
 * Format an amount that is ALREADY in `currencyCode`. No conversion.
 * Uses the ISO code (e.g. "AED 1,050.00") for unambiguous documents.
 */
export function formatCurrency(amount, currencyCode, { display = "code" } = {}) {
  const cur = getCurrency(currencyCode) || { code: currencyCode, locale: "en-US", minorUnits: 2 };
  const fixed = Dec.of(amount ?? 0).toFixed(cur.minorUnits);
  const n = Number(fixed);
  try {
    return new Intl.NumberFormat(cur.locale, {
      style: "currency",
      currency: cur.code,
      currencyDisplay: display,
      minimumFractionDigits: cur.minorUnits,
      maximumFractionDigits: cur.minorUnits,
    }).format(n).replace(/ /g, " ");
  } catch {
    return `${cur.code} ${fixed}`;
  }
}

/**
 * Convert with an explicit, caller-supplied exchange rate and record it.
 * Rates are never looked up implicitly — historical documents keep the
 * rate that was stored on them.
 */
export function convert(amount, rate, dp = 2) {
  if (rate === null || rate === undefined || Dec.of(rate).lte(0)) {
    throw new RangeError("A positive exchange rate is required for conversion");
  }
  return Dec.of(amount).times(rate).round(dp);
}
