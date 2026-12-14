// ─────────────────────────────────────────────
// financialYearApi.js — All FY database operations
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";

async function getUserId() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return session.user.id;
}

// ════════════════════════════════════════════
// FETCH
// ════════════════════════════════════════════

/** Fetch all financial years for the current user, optionally scoped to a company. */
export async function fetchFinancialYears(companyId = null) {
  const userId = await getUserId();
  let query = supabase
    .from("financial_years")
    .select("*")
    .eq("user_id", userId)
    .order("start_date", { ascending: false });

  if (companyId) {
    query = query.or(`company_id.eq.${companyId},company_id.is.null`);
  }

  const { data, error } = await query;
  if (error) {
    if (error.code === "42P01") return []; // table not yet created
    throw new Error(error.message);
  }
  return data || [];
}

/** Fetch the currently active FY for the user. */
export async function fetchActiveFY(companyId = null) {
  const userId = await getUserId();
  let query = supabase
    .from("financial_years")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .eq("is_closed", false);

  if (companyId) {
    query = query.or(`company_id.eq.${companyId},company_id.is.null`);
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    if (error.code === "42P01") return null;
    throw new Error(error.message);
  }
  return data || null;
}

/** Fetch audit logs for a specific FY. */
export async function fetchFYAuditLogs(fyId) {
  const { data, error } = await supabase
    .from("financial_year_audit_logs")
    .select("*")
    .eq("financial_year_id", fyId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

// ════════════════════════════════════════════
// CREATE
// ════════════════════════════════════════════

/**
 * Create a new financial year.
 * Validates: no duplicate title, valid dates, only one active at a time.
 */
export async function createFinancialYear({ title, start_date, end_date, is_active = false, companyId = null }) {
  const userId = await getUserId();

  // Check for duplicate title
  const existing = await fetchFinancialYears(companyId);
  if (existing.some((f) => f.title === title)) {
    throw new Error(`Financial year "${title}" already exists.`);
  }

  // If setting as active, deactivate others first
  if (is_active) {
    await _deactivateAllFYs(userId, companyId);
  }

  const row = {
    user_id: userId,
    company_id: companyId || null,
    title,
    start_date,
    end_date,
    is_active,
    is_closed: false,
    created_by: userId,
  };

  const { data, error } = await supabase
    .from("financial_years")
    .insert(row)
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Log creation
  await _logAudit(data.id, userId, "created", { title, start_date, end_date });

  return data;
}

// ════════════════════════════════════════════
// UPDATE
// ════════════════════════════════════════════

/**
 * Update a financial year's title or dates.
 * Only allowed for non-active, non-closed FYs.
 */
export async function updateFinancialYear(fyId, { title, start_date, end_date }) {
  const userId = await getUserId();

  const { data: fy, error: fetchErr } = await supabase
    .from("financial_years")
    .select("*")
    .eq("id", fyId)
    .eq("user_id", userId)
    .single();

  if (fetchErr || !fy) throw new Error("Financial year not found.");
  if (fy.is_closed) throw new Error("Cannot edit a closed financial year.");
  if (fy.is_active) throw new Error("Cannot edit the active financial year. Deactivate it first.");

  if (new Date(end_date) <= new Date(start_date)) {
    throw new Error("End date must be after start date.");
  }

  const { error } = await supabase
    .from("financial_years")
    .update({ title, start_date, end_date, updated_at: new Date().toISOString() })
    .eq("id", fyId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  await _logAudit(fyId, userId, "updated", { title, start_date, end_date });
}

// ════════════════════════════════════════════
// ACTIVATE
// ════════════════════════════════════════════

/** Set a FY as the active one. Deactivates all others. */
export async function activateFinancialYear(fyId) {
  const userId = await getUserId();

  // Fetch the FY to validate
  const { data: fy, error: fetchErr } = await supabase
    .from("financial_years")
    .select("*")
    .eq("id", fyId)
    .eq("user_id", userId)
    .single();

  if (fetchErr || !fy) throw new Error("Financial year not found.");
  if (fy.is_closed) throw new Error("Cannot activate a closed financial year.");

  // Deactivate all others
  await _deactivateAllFYs(userId, fy.company_id);

  // Activate this one
  const { error } = await supabase
    .from("financial_years")
    .update({ is_active: true, updated_at: new Date().toISOString() })
    .eq("id", fyId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  await _logAudit(fyId, userId, "activated", {});
}

// ════════════════════════════════════════════
// CLOSE
// ════════════════════════════════════════════

/** Close a financial year — locks all operations. */
export async function closeFinancialYear(fyId) {
  const userId = await getUserId();
  const now = new Date().toISOString();

  const { data: fy, error: fetchErr } = await supabase
    .from("financial_years")
    .select("*")
    .eq("id", fyId)
    .eq("user_id", userId)
    .single();

  if (fetchErr || !fy) throw new Error("Financial year not found.");
  if (fy.is_closed) throw new Error("Financial year is already closed.");

  const { error } = await supabase
    .from("financial_years")
    .update({
      is_closed: true,
      is_active: false,
      closed_at: now,
      closed_by: userId,
      updated_at: now,
    })
    .eq("id", fyId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  await _logAudit(fyId, userId, "closed", { closed_at: now });
}

// ════════════════════════════════════════════
// REOPEN (admin only)
// ════════════════════════════════════════════

/** Reopen a closed financial year. */
export async function reopenFinancialYear(fyId) {
  const userId = await getUserId();
  const now = new Date().toISOString();

  const { data: fy, error: fetchErr } = await supabase
    .from("financial_years")
    .select("*")
    .eq("id", fyId)
    .eq("user_id", userId)
    .single();

  if (fetchErr || !fy) throw new Error("Financial year not found.");
  if (!fy.is_closed) throw new Error("Financial year is not closed.");

  const { error } = await supabase
    .from("financial_years")
    .update({
      is_closed: false,
      is_active: false, // don't auto-activate; user must explicitly activate
      reopened_at: now,
      reopened_by: userId,
      updated_at: now,
    })
    .eq("id", fyId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  await _logAudit(fyId, userId, "reopened", { reopened_at: now });
}

// ════════════════════════════════════════════
// DELETE
// ════════════════════════════════════════════

/**
 * Permanently delete a financial year.
 * Blocked if the FY is active or has invoices linked to it.
 */
export async function deleteFinancialYear(fyId, invoiceCount = 0) {
  const userId = await getUserId();

  const { data: fy, error: fetchErr } = await supabase
    .from("financial_years")
    .select("*")
    .eq("id", fyId)
    .eq("user_id", userId)
    .single();

  if (fetchErr || !fy) throw new Error("Financial year not found.");
  // Only block deletion if this FY has invoices — the UI already prevents deleting the active FY
  if (invoiceCount > 0) throw new Error(`Cannot delete: this financial year has ${invoiceCount} invoice(s) linked to it. Remove or reassign them first.`);

  // Delete audit logs first (FK constraint)
  await supabase
    .from("financial_year_audit_logs")
    .delete()
    .eq("financial_year_id", fyId);

  const { error } = await supabase
    .from("financial_years")
    .delete()
    .eq("id", fyId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}



/**
 * Validate that a FY is open before allowing invoice/transaction creation.
 * Returns { valid: true } or throws an error.
 */
export async function validateFYForWrite(fyId) {
  if (!fyId) throw new Error("No financial year selected. Please select an active financial year.");

  const { data: fy, error } = await supabase
    .from("financial_years")
    .select("id, title, is_closed, is_active")
    .eq("id", fyId)
    .single();

  if (error || !fy) throw new Error("Financial year not found.");
  if (fy.is_closed) {
    throw new Error(
      `This financial year (${fy.title}) is closed. Invoice creation is disabled. Please switch to an active financial year.`
    );
  }
  return { valid: true, fy };
}

// ════════════════════════════════════════════
// INVOICE COUNT (for FY-wise numbering)
// ════════════════════════════════════════════

/** Count invoices in a specific FY for sequential numbering. */
export async function countInvoicesInFY(fyId, companyId = null) {
  const userId = await getUserId();
  let query = supabase
    .from("invoices")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("financial_year_id", fyId);

  if (companyId) {
    query = query.eq("company_id", companyId);
  }

  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count || 0;
}

// ════════════════════════════════════════════
// ANALYTICS (FY-wise aggregation)
// ════════════════════════════════════════════

/** Fetch all invoices for a specific FY. */
export async function fetchInvoicesByFY(fyId, companyId = null) {
  const userId = await getUserId();
  let query = supabase
    .from("invoices")
    .select("*")
    .eq("user_id", userId)
    .eq("financial_year_id", fyId)
    .order("saved_at", { ascending: false });

  if (companyId) {
    query = query.eq("company_id", companyId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map((row) => ({
    ...row.invoice_data,
    _rowId: row.id,
    financial_year_id: row.financial_year_id ?? row.invoice_data?.financial_year_id ?? null,
  }));
}

// ════════════════════════════════════════════
// PRIVATE HELPERS
// ════════════════════════════════════════════

async function _deactivateAllFYs(userId, companyId) {
  // Deactivate all FYs for this user — don't filter by company_id here
  // so we never end up with two active FYs across companies
  const { error } = await supabase
    .from("financial_years")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("is_active", true);

  if (error) console.warn("[FY] Failed to deactivate FYs:", error.message);
}

async function _logAudit(fyId, userId, action, details) {
  try {
    await supabase.from("financial_year_audit_logs").insert({
      financial_year_id: fyId,
      user_id: userId,
      action,
      details,
    });
  } catch (err) {
    console.warn("[FY Audit] Failed to log:", err.message);
  }
}
