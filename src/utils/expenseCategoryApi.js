// ─────────────────────────────────────────────
// expenseCategoryApi.js — Expense Category CRUD
// Mirrors the pattern of api.js / financialYearApi.js
// All operations are user-scoped + company-scoped.
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";

// ── Session helper (same pattern as financialYearApi.js) ──────
async function getUserId() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return session.user.id;
}

// ── Auth token helper (for fetch() calls to the backend) ─────
async function getAuthHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return { Authorization: `Bearer ${session.access_token}` };
}

// ── API base URL ─────────────────────────────────────────────
const BASE = "/api/rest/v1/expense-categories";

// ════════════════════════════════════════════
// FETCH
// ════════════════════════════════════════════

/**
 * Fetch all expense categories for the current user.
 * Optionally filtered by active status.
 * Returns sorted by sort_order ASC.
 */
export async function fetchExpenseCategories(companyId = null, onlyActive = false) {
  const userId = await getUserId();

  let query = supabase
    .from("expense_categories")
    .select("*")
    .eq("user_id", userId)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (companyId) {
    query = query.or(`company_id.eq.${companyId},company_id.is.null`);
  }

  if (onlyActive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

/**
 * Fetch a single category by id.
 */
export async function fetchExpenseCategory(id) {
  const userId = await getUserId();

  const { data, error } = await supabase
    .from("expense_categories")
    .select("*")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Category not found.");
  return data;
}

// ════════════════════════════════════════════
// SEED DEFAULT CATEGORIES
// ════════════════════════════════════════════

/**
 * Seed the 10 default categories for a new user+company.
 * Safe to call multiple times — backend skips if categories already exist.
 */
export async function seedDefaultCategories(companyId = null) {
  const headers = {
    ...(await getAuthHeader()),
    "Content-Type": "application/json",
    ...(companyId ? { "x-company-id": companyId } : {}),
  };

  const res = await fetch(`${BASE}/seed`, { method: "POST", headers });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Failed to seed categories.");
  return json;
}

// ════════════════════════════════════════════
// CREATE
// ════════════════════════════════════════════

/**
 * Create a new expense category.
 */
export async function createExpenseCategory(categoryData, companyId = null) {
  const userId = await getUserId();

  const row = {
    user_id:     userId,
    company_id:  companyId || null,
    name:        categoryData.name?.trim(),
    description: categoryData.description?.trim() || "",
    color:       categoryData.color || "#6366f1",
    icon:        categoryData.icon || "receipt",
    is_active:   categoryData.is_active ?? true,
    sort_order:  categoryData.sort_order ?? 0,
  };

  const { data, error } = await supabase
    .from("expense_categories")
    .insert(row)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ════════════════════════════════════════════
// UPDATE
// ════════════════════════════════════════════

/**
 * Update an existing category.
 */
export async function updateExpenseCategory(id, updates) {
  const userId = await getUserId();

  const { data, error } = await supabase
    .from("expense_categories")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Toggle a category's active status.
 */
export async function toggleExpenseCategoryActive(id, isActive) {
  return updateExpenseCategory(id, { is_active: isActive });
}

// ════════════════════════════════════════════
// DELETE
// ════════════════════════════════════════════

/**
 * Delete a category. Backend blocks deletion if expenses are linked.
 */
export async function deleteExpenseCategory(id) {
  const userId = await getUserId();

  const { error } = await supabase
    .from("expense_categories")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

// ════════════════════════════════════════════
// REORDER
// ════════════════════════════════════════════

/**
 * Update sort_order for multiple categories at once.
 * Pass an array of { id, sort_order }.
 */
export async function reorderExpenseCategories(orderUpdates) {
  const userId = await getUserId();

  const updates = orderUpdates.map(({ id, sort_order }) =>
    supabase
      .from("expense_categories")
      .update({ sort_order, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", userId)
  );

  const results = await Promise.all(updates);
  const failed = results.filter(r => r.error);
  if (failed.length > 0) throw new Error(failed[0].error.message);
}
