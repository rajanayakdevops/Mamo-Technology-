// ─────────────────────────────────────────────
// countryChange.js — rules for setting / changing a company's country.
// Pure functions (no Supabase) so they are unit-testable.
// ─────────────────────────────────────────────
import { getCountryConfig, normalizeCountryCode } from "./countries.js";

/**
 * Decide whether a company may change country.
 * @param {{ counts: {own:number, legacyUnscoped:number}, isOnlyIndiaCompany: boolean, fromCode: string, toCode: string }} p
 * @returns {{ allowed: boolean, reason?: string }}
 */
export function evaluateCountryChange({ counts, isOnlyIndiaCompany, fromCode, toCode }) {
  if (normalizeCountryCode(fromCode) === normalizeCountryCode(toCode)) return { allowed: true };
  if ((counts?.own || 0) > 0) {
    return {
      allowed: false,
      reason: `This company already has ${counts.own} invoice/credit note/customer record(s). `
        + "Its country cannot be changed because existing tax records must keep their original tax system. "
        + "Add a new company for the other country instead.",
    };
  }
  if (normalizeCountryCode(fromCode) === "IN" && isOnlyIndiaCompany && (counts?.legacyUnscoped || 0) > 0) {
    return {
      allowed: false,
      reason: `You have ${counts.legacyUnscoped} older record(s) shown in your Indian company. `
        + "Switching your only Indian company to UAE would hide them. Add a new company for UAE instead.",
    };
  }
  return { allowed: true };
}

/**
 * Profile fields to apply when a company's country is set.
 * Only touches country-level defaults; never clears tax IDs, bank details or
 * address fields. The one exception: an Indian IGST/LUT default declaration
 * is blanked for UAE (changes are only allowed on companies with no documents).
 */
export function countryDefaultsPatch(toCode, profileData = {}) {
  const cfg = getCountryConfig(toCode);
  const patch = {
    countryCode: cfg.code,
    defaultCurrency: cfg.currency.code,
    country: cfg.name,
  };
  if (cfg.code === "AE") {
    patch.vatRegistered = profileData.vatRegistered ?? false;
    patch.vatFilingPeriod = profileData.vatFilingPeriod ?? "quarterly";
    patch.financialYearStartMonth = profileData.financialYearStartMonth ?? cfg.financialYear.startMonth;
    // The Indian default declaration ("…IGST Act, 2017") must not appear on UAE invoices.
    if (/IGST|LUT/i.test(profileData.defaultDeclaration || "")) patch.defaultDeclaration = "";
  }
  return patch;
}
