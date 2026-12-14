// ─────────────────────────────────────────────
// backend/services/supabaseService.js
// Single Supabase admin client (SERVICE ROLE KEY)
// Never expose this to the frontend
// ─────────────────────────────────────────────
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// Load environment variables (needed for ES modules)
dotenv.config();

const url = process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  throw new Error("Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
}

// Service role client — bypasses RLS, used for all backend operations
export const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ── Generic query helpers ─────────────────────────────────────────

/**
 * Fetch rows from a table scoped to a user, with optional pagination + search.
 * Pass companyId to additionally filter by company_id.
 * @param {string} table
 * @param {string} userId
 * @param {object} opts - { orderBy, ascending, page, limit, searchColumn, searchValue, extraFilters, companyId }
 */
export async function fetchUserRows(table, userId, opts = {}) {
  const {
    orderBy = "created_at",
    ascending = false,
    page = 1,
    limit = 100,
    searchColumn,
    searchValue,
    extraFilters = [],
    selectColumns = "*",
    companyId,
  } = opts;

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from(table)
    .select(selectColumns, { count: "exact" })
    .eq("user_id", userId)
    .order(orderBy, { ascending })
    .range(from, to);

  if (companyId) query = query.eq("company_id", companyId);

  if (searchColumn && searchValue) {
    query = query.ilike(searchColumn, `%${searchValue}%`);
  }

  for (const { column, value } of extraFilters) {
    query = query.eq(column, value);
  }

  const { data, error, count } = await query;
  if (error) throw Object.assign(new Error(error.message), { status: 400 });

  return { data: data || [], total: count || 0, page, limit };
}

/**
 * Fetch a single row by id, scoped to user.
 */
export async function fetchUserRow(table, userId, id) {
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  if (!data) throw Object.assign(new Error("Not found."), { status: 404 });
  return data;
}

/**
 * Insert a row, always injecting user_id. Optionally injects company_id.
 */
export async function insertUserRow(table, userId, payload, companyId) {
  const row = { ...payload, user_id: userId };
  if (companyId) row.company_id = companyId;

  const { data, error } = await supabase
    .from(table)
    .insert(row)
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  return data;
}

/**
 * Update a row by id, scoped to user.
 */
export async function updateUserRow(table, userId, id, payload) {
  const { data, error } = await supabase
    .from(table)
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("id", id)
    .select()
    .single();

  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  if (!data) throw Object.assign(new Error("Not found."), { status: 404 });
  return data;
}

/**
 * Delete a row by id, scoped to user.
 */
export async function deleteUserRow(table, userId, id) {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("user_id", userId)
    .eq("id", id);

  if (error) throw Object.assign(new Error(error.message), { status: 400 });
}

/**
 * Upsert a row scoped to user, with a conflict column. Optionally injects company_id.
 */
export async function upsertUserRow(table, userId, payload, conflictColumn, companyId) {
  const row = { ...payload, user_id: userId };
  if (companyId) row.company_id = companyId;

  const { error } = await supabase
    .from(table)
    .upsert(row, { onConflict: conflictColumn });

  if (error) throw Object.assign(new Error(error.message), { status: 400 });
}
