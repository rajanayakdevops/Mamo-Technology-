// ─────────────────────────────────────────────
// companyStore.js — per-company document lists stored in `user_settings`
// (key = "mc:<kind>:<companyId>").
//
// Used for e-way bills, delivery documents and eInvoice logs so these
// modules need NO database migration and are protected by the existing
// user_settings RLS. Dedicated tables (migrations mc_005–mc_007) can replace
// this later for very high volumes; the API below would stay the same.
// Note: last-write-wins if the same list is edited in two tabs at once.
// ─────────────────────────────────────────────
import { supabase } from "../utils/supabaseClient";

export const STORE_KINDS = Object.freeze({ EWAY_BILLS: "eway_bills", DELIVERY_DOCS: "delivery_docs", EINVOICE_LOG: "einvoice_log" });

async function uid() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return session.user.id;
}
const keyFor = (kind, companyId) => `mc:${kind}:${companyId}`;

export async function loadCompanyList(kind, companyId) {
  if (!companyId) return [];
  const userId = await uid();
  const { data, error } = await supabase.from("user_settings").select("value")
    .eq("user_id", userId).eq("key", keyFor(kind, companyId)).maybeSingle();
  if (error) throw new Error(error.message);
  return Array.isArray(data?.value) ? data.value : [];
}

export async function saveCompanyList(kind, companyId, list) {
  if (!companyId) throw new Error("companyId required");
  const userId = await uid();
  const { error } = await supabase.from("user_settings")
    .upsert({ user_id: userId, key: keyFor(kind, companyId), value: list }, { onConflict: "user_id,key" });
  if (error) throw new Error(error.message);
}

/** Insert or replace one item (matched by id); returns the new list. */
export async function upsertCompanyItem(kind, companyId, item) {
  const list = await loadCompanyList(kind, companyId);
  const idx = list.findIndex((x) => x.id === item.id);
  const next = idx >= 0 ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];
  await saveCompanyList(kind, companyId, next);
  return next;
}

export async function appendCompanyLog(companyId, entry, max = 500) {
  const list = await loadCompanyList(STORE_KINDS.EINVOICE_LOG, companyId);
  const next = [{ id: `log-${Date.now()}`, at: new Date().toISOString(), ...entry }, ...list].slice(0, max);
  await saveCompanyList(STORE_KINDS.EINVOICE_LOG, companyId, next);
  return next;
}
