// ─────────────────────────────────────────────
// taxEngine.js — single entry point for country-specific tax logic.
//
//   const provider = getTaxProvider(companyProfile);   // profile_data object
//   provider.calculateInvoice(invoice)
//
// Components should call this instead of branching on country themselves.
// ─────────────────────────────────────────────
import { resolveCompanyCountry, normalizeCountryCode } from "../countries.js";
import { IndiaGSTProvider } from "./IndiaGSTProvider.js";
import { UAEVATProvider } from "./UAEVATProvider.js";

const PROVIDERS = { IN: IndiaGSTProvider, AE: UAEVATProvider };

/** Accepts a profile_data object or a country code/name. Unknown → India. */
export function getTaxProvider(companyOrCountry) {
  const code = typeof companyOrCountry === "object" && companyOrCountry !== null
    ? resolveCompanyCountry(companyOrCountry)
    : normalizeCountryCode(companyOrCountry);
  return PROVIDERS[code];
}
