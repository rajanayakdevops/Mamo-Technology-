// ─────────────────────────────────────────────
// countries.js — Country configuration registry.
//
// Every company profile resolves to exactly one of these configs.
// BACKWARD COMPATIBILITY: a profile with no `countryCode` is India ("IN").
// All existing companies therefore keep behaving exactly as before.
//
// Legal values marked `verify: true` came from research on 2026-11-25 and
// must be confirmed against official sources before production use
// (see docs/multi-country/01-AUDIT-AND-PLAN.md, "Compliance limitations").
// ─────────────────────────────────────────────

export const COUNTRY_CODES = Object.freeze({ INDIA: "IN", UAE: "AE" });
export const DEFAULT_COUNTRY_CODE = COUNTRY_CODES.INDIA;

export const UAE_EMIRATES = Object.freeze([
  { code: "AZ", name: "Abu Dhabi" },
  { code: "DU", name: "Dubai" },
  { code: "SH", name: "Sharjah" },
  { code: "AJ", name: "Ajman" },
  { code: "UQ", name: "Umm Al Quwain" },
  { code: "RK", name: "Ras Al Khaimah" },
  { code: "FU", name: "Fujairah" },
]);

const COUNTRIES = {
  IN: {
    code: "IN",
    name: "India",
    flag: "🇮🇳",
    taxSystem: "GST",
    taxSystemLabel: "GST",
    currency: { code: "INR", symbol: "₹", locale: "en-IN", minorUnits: 2, minorName: "Paise" },
    registration: {
      label: "GSTIN",
      field: "gst", // existing company profile field — unchanged
      // Same pattern already used in CustomersPage.jsx
      pattern: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[0-9A-Z]{1}[Z0-9A-Z]{1}[0-9A-Z]{1}$/i,
      hint: "15-character GSTIN",
    },
    financialYear: { startMonth: 4, startDay: 1, configurable: false }, // April–March
    dateLocale: "en-IN",
    features: {
      gst: true,
      ewayBill: true,
      vat: false,
      uaeEInvoicing: false,
      deliveryNotes: true,
      legacyUnscopedRows: true, // pre-migration rows (company_id IS NULL) belong to India data
    },
  },

  AE: {
    code: "AE",
    name: "United Arab Emirates",
    flag: "🇦🇪",
    taxSystem: "VAT",
    taxSystemLabel: "VAT",
    currency: { code: "AED", symbol: "د.إ", locale: "en-AE", minorUnits: 2, minorName: "Fils" },
    registration: {
      label: "TRN",
      field: "trn",
      pattern: /^\d{15}$/, // Tax Registration Number: 15 digits
      hint: "15-digit Tax Registration Number",
    },
    // UAE companies choose their own financial year; default calendar year.
    financialYear: { startMonth: 1, startDay: 1, configurable: true },
    dateLocale: "en-AE",
    emirates: UAE_EMIRATES,
    vat: {
      standardRate: 5,
      // Simplified tax invoice permitted when the recipient is not VAT registered,
      // or the consideration (incl. VAT) does not exceed this amount. verify: true
      simplifiedInvoiceThresholdAED: 10000,
      filingPeriods: ["monthly", "quarterly"], // assigned by the FTA
    },
    eInvoicing: {
      // Peppol-based PINT AE via Accredited Service Providers (5-corner model). verify: true
      standard: "PINT AE",
      network: "Peppol",
    },
    features: {
      gst: false,
      ewayBill: false, // No Indian-style e-way bill identified for UAE — see audit doc.
      vat: true,
      uaeEInvoicing: true,
      deliveryNotes: true,
      legacyUnscopedRows: false, // never show legacy (Indian) unscoped rows in a UAE company
    },
  },
};

export function getCountryConfig(code) {
  return COUNTRIES[normalizeCountryCode(code)];
}

export function listCountries() {
  return Object.values(COUNTRIES);
}

/** Accepts "IN"/"AE", "India", "UAE", "United Arab Emirates", etc. Unknown → India. */
export function normalizeCountryCode(value) {
  if (!value) return DEFAULT_COUNTRY_CODE;
  const v = String(value).trim().toUpperCase();
  if (v === "AE" || v === "UAE" || v === "ARE" || v === "UNITED ARAB EMIRATES") return "AE";
  if (v === "IN" || v === "IND" || v === "INDIA") return "IN";
  return DEFAULT_COUNTRY_CODE;
}

/**
 * Resolve the country of a company profile_data object.
 *
 * Only the explicit `countryCode` field selects a non-India jurisdiction.
 * The legacy free-text `country` field (default "India") is deliberately NOT
 * used to switch tax systems, so an existing Indian company whose address
 * country text was edited can never silently flip to VAT.
 */
export function resolveCompanyCountry(profileData) {
  return normalizeCountryCode(profileData?.countryCode);
}

export function getCompanyCountryConfig(profileData) {
  return getCountryConfig(resolveCompanyCountry(profileData));
}

/**
 * Plain-text label, e.g. "UAE · VAT · AED".
 * No flag emoji: Windows renders 🇮🇳/🇦🇪 as the letters "IN"/"AE".
 * Use components/country/CountryChip.jsx for a visual indicator.
 */
export function getCountryBadge(profileData) {
  const c = getCompanyCountryConfig(profileData);
  const short = c.code === "AE" ? "UAE" : c.name;
  return `${short} · ${c.taxSystemLabel} · ${c.currency.code}`;
}

export function hasFeature(profileData, feature) {
  return Boolean(getCompanyCountryConfig(profileData).features[feature]);
}

export function validateTaxRegistration(countryCode, value) {
  const cfg = getCountryConfig(countryCode);
  if (!value) return null; // optional at this layer; callers decide if required
  return cfg.registration.pattern.test(String(value).trim())
    ? null
    : `Invalid ${cfg.registration.label}: expected ${cfg.registration.hint}`;
}
