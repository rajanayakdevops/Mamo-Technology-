// ─────────────────────────────────────────────
// countryApi.js — Supabase calls for country configuration.
//   • countCompanyDocuments — guards country changes
//   • logComplianceEvent    — append-only audit trail (migration mc_003)
// ─────────────────────────────────────────────
import { supabase } from "../utils/supabaseClient";

async function currentUserId() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return session.user.id;
}

async function countRows(table, userId, apply) {
  let q = supabase.from(table).select("id", { count: "exact", head: true }).eq("user_id", userId);
  q = apply(q);
  const { count, error } = await q;
  if (error) {
    if (error.code === "42P01" || /does not exist/i.test(error.message || "")) return 0;
    throw new Error(error.message);
  }
  return count || 0;
}

/**
 * Documents owned by this company (strict company_id match) plus the user's
 * legacy rows that have no company assigned.
 */
export async function countCompanyDocuments(companyId) {
  const userId = await currentUserId();
  const tables = ["invoices", "credit_notes", "customers"];
  const own = await Promise.all(tables.map((t) => countRows(t, userId, (q) => q.eq("company_id", companyId))));
  const legacy = await Promise.all(tables.map((t) => countRows(t, userId, (q) => q.is("company_id", null))));
  return {
    own: own.reduce((a, b) => a + b, 0),
    legacyUnscoped: legacy.reduce((a, b) => a + b, 0),
    byTable: Object.fromEntries(tables.map((t, i) => [t, own[i]])),
  };
}

export { evaluateCountryChange } from "./countryChange.js";

/** Append a compliance audit event. Never throws: auditing must not block the user. */
export async function logComplianceEvent({ companyId, action, entityType = null, entityId = null, details = {} }) {
  try {
    const userId = await currentUserId();
    const { error } = await supabase.from("compliance_audit_logs").insert({
      user_id: userId,
      company_id: companyId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
    });
    if (error) console.warn("[compliance audit] not recorded:", error.message,
      "— run docs/multi-country/migrations/mc_003_compliance_audit_log.sql");
  } catch (err) {
    console.warn("[compliance audit] not recorded:", err?.message);
  }
}
