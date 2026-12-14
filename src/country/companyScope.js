// ─────────────────────────────────────────────
// companyScope.js — Company-level data isolation rules.
//
// AUDIT FINDING: utils/api.js and utils/creditNotes.js fetch rows with
//   company_id = <active>  OR  company_id IS NULL
// so pre-migration data is never hidden. That is correct for the user's
// original (Indian) company, but a new UAE company would also receive those
// legacy Indian invoices/customers/credit notes — mixing currencies, tax
// systems and numbering sequences.
//
// This module centralises the rule. It is NOT wired in yet; wiring it in
// is a separate, reviewable change (see Phase 2 in the plan).
// ─────────────────────────────────────────────
import { getCompanyCountryConfig } from "./countries.js";

/** Whether rows with company_id IS NULL may be shown for this company. */
export function includesLegacyUnscopedRows(profileData) {
  return Boolean(getCompanyCountryConfig(profileData).features.legacyUnscopedRows);
}

/**
 * Builds the PostgREST filter used by Supabase `.or(...)` / `.eq(...)`.
 * Returns { mode: "or", filter } or { mode: "eq", value }.
 * For India the result is byte-for-byte the existing filter.
 */
export function companyRowFilter(companyId, profileData) {
  if (!companyId) return null;
  if (includesLegacyUnscopedRows(profileData)) {
    return { mode: "or", filter: `company_id.eq.${companyId},company_id.is.null` };
  }
  return { mode: "eq", column: "company_id", value: companyId };
}

/** Client-side guard: drop any row that does not belong to the company. */
export function filterRowsForCompany(rows, companyId, profileData) {
  if (!companyId) return rows || [];
  const allowNull = includesLegacyUnscopedRows(profileData);
  return (rows || []).filter((r) => {
    const cid = r?.company_id ?? r?.companyId ?? null;
    return cid === companyId || (allowNull && (cid === null || cid === undefined));
  });
}
