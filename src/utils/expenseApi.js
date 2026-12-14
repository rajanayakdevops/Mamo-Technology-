// ─────────────────────────────────────────────
// expenseApi.js — Expense CRUD, Approvals,
//                 Dashboard, Reports, Files
//
// Mirrors the pattern of api.js / financialYearApi.js.
// All operations are user-scoped + company-scoped.
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";

// ── Session helpers ───────────────────────────────────────────
async function getUserId() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return session.user.id;
}

async function getAuthHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return { Authorization: `Bearer ${session.access_token}` };
}

// ── Backend fetch wrapper ─────────────────────────────────────
async function apiFetch(path, options = {}, companyId = null) {
  const authHeader = await getAuthHeader();
  const headers = {
    "Content-Type": "application/json",
    ...authHeader,
    ...(companyId ? { "x-company-id": companyId } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(path, { ...options, headers });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || `Request failed: ${res.status}`);
  return json;
}

const EXPENSE_BASE   = "/api/rest/v1/expenses";
const APPROVAL_BASE  = "/api/rest/v1/expense-approvals";
const DASHBOARD_BASE = "/api/rest/v1/expense-dashboard";
const REPORTS_BASE   = "/api/rest/v1/expense-reports";

// ════════════════════════════════════════════
// EXPENSES — FETCH
// ════════════════════════════════════════════

/**
 * Fetch all expenses with optional filters.
 * Uses the backend API (hits v_expense_summary view with joins).
 */
export async function fetchExpenses(companyId = null, filters = {}) {
  const {
    status,
    category_id,
    employee_id,
    financial_year_id,
    date_from,
    date_to,
    search,
    page = 1,
    limit = 100,
  } = filters;

  const params = new URLSearchParams();
  if (status)             params.set("status", status);
  if (category_id)        params.set("category_id", category_id);
  if (employee_id)        params.set("employee_id", employee_id);
  if (financial_year_id)  params.set("financial_year_id", financial_year_id);
  if (date_from)          params.set("date_from", date_from);
  if (date_to)            params.set("date_to", date_to);
  if (search)             params.set("search", search);
  params.set("page",  String(page));
  params.set("limit", String(limit));

  const json = await apiFetch(
    `${EXPENSE_BASE}?${params}`,
    { method: "GET" },
    companyId
  );
  return json; // { success, data, total, page, limit }
}

/**
 * Fetch a single expense with full detail (files, comments, history, approvals).
 */
export async function fetchExpense(id, companyId = null) {
  const json = await apiFetch(`${EXPENSE_BASE}/${id}`, { method: "GET" }, companyId);
  return json.data;
}

/**
 * Direct Supabase fetch — lightweight, used for draft lists, etc.
 * Returns flat expense rows without joins.
 */
export async function fetchExpensesDirect(companyId = null, fyId = null) {
  const userId = await getUserId();

  let query = supabase
    .from("expenses")
    .select("*")
    .eq("user_id", userId)
    .order("expense_date", { ascending: false });

  if (companyId) query = query.or(`company_id.eq.${companyId},company_id.is.null`);
  if (fyId)      query = query.eq("financial_year_id", fyId);

  const { data, error } = await query;
  if (error) {
    if (error.code === "42P01") {
      console.warn("expenses table not found — run migration_expenses.sql");
      return [];
    }
    throw new Error(error.message);
  }
  return data || [];
}

// ════════════════════════════════════════════
// EXPENSES — CREATE / UPDATE / DELETE
// ════════════════════════════════════════════

/**
 * Create a new expense.
 */
export async function createExpense(expenseData, companyId = null) {
  const json = await apiFetch(
    EXPENSE_BASE,
    { method: "POST", body: JSON.stringify(expenseData) },
    companyId
  );
  return json.data;
}

/**
 * Update an existing expense.
 */
export async function updateExpense(id, updates, companyId = null) {
  const json = await apiFetch(
    `${EXPENSE_BASE}/${id}`,
    { method: "PUT", body: JSON.stringify(updates) },
    companyId
  );
  return json.data;
}

/**
 * Delete an expense (only Draft or Cancelled allowed).
 */
export async function deleteExpense(id, companyId = null) {
  await apiFetch(
    `${EXPENSE_BASE}/${id}`,
    { method: "DELETE" },
    companyId
  );
}

// ════════════════════════════════════════════
// EXPENSES — STATUS SHORTCUTS
// ════════════════════════════════════════════

/**
 * Submit a Draft expense for approval.
 */
export async function submitExpense(id, companyId = null) {
  return updateExpense(id, { status: "Submitted" }, companyId);
}

/**
 * Withdraw a submitted expense back to Draft.
 */
export async function withdrawExpense(id, companyId = null) {
  return updateExpense(id, { status: "Draft" }, companyId);
}

// ════════════════════════════════════════════
// EXPENSES — FILE ATTACHMENTS
// ════════════════════════════════════════════

/**
 * Fetch all attachment records for an expense.
 */
export async function fetchExpenseFiles(expenseId, companyId = null) {
  const json = await apiFetch(
    `${EXPENSE_BASE}/${expenseId}/files`,
    { method: "GET" },
    companyId
  );
  return json.data || [];
}

/**
 * Upload a file to Supabase Storage and register the record in expense_files.
 * Returns the saved file record.
 *
 * @param {string} expenseId
 * @param {File} file  - browser File object
 * @param {string|null} companyId
 */
export async function uploadExpenseFile(expenseId, file, companyId = null) {
  const userId = await getUserId();

  // Validate: max 10MB per file
  if (file.size > 10 * 1024 * 1024) {
    throw new Error(`File "${file.name}" exceeds the 10 MB limit.`);
  }

  // Validate: only images and PDFs
  const allowedTypes = [
    "image/jpeg", "image/png", "image/webp", "image/gif",
    "application/pdf",
  ];
  if (!allowedTypes.includes(file.type)) {
    throw new Error(`File type "${file.type}" is not allowed. Only images and PDFs are accepted.`);
  }

  // Build a unique storage path
  const ext         = file.name.split(".").pop();
  const storagePath = `${userId}/${expenseId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  // Upload to Supabase Storage bucket "expense-files"
  const { error: uploadErr } = await supabase.storage
    .from("expense-files")
    .upload(storagePath, file, { contentType: file.type, upsert: false });

  if (uploadErr) throw new Error(uploadErr.message);

  // Create a signed URL valid for 1 year
  const { data: urlData, error: urlErr } = await supabase.storage
    .from("expense-files")
    .createSignedUrl(storagePath, 365 * 24 * 3600);

  if (urlErr) throw new Error(urlErr.message);

  // Register in expense_files table via backend
  const json = await apiFetch(
    `${EXPENSE_BASE}/${expenseId}/files`,
    {
      method: "POST",
      body: JSON.stringify({
        file_name:    file.name,
        file_url:     urlData.signedUrl,
        storage_path: storagePath,
        file_type:    file.type,
        file_size:    file.size,
      }),
    },
    companyId
  );

  return json.data;
}

/**
 * Delete an attachment record (and optionally the storage object).
 */
export async function deleteExpenseFile(expenseId, fileId, storagePath = null, companyId = null) {
  // Remove from storage if path provided
  if (storagePath) {
    await supabase.storage.from("expense-files").remove([storagePath]);
  }

  // Remove DB record via backend
  await apiFetch(
    `${EXPENSE_BASE}/${expenseId}/files/${fileId}`,
    { method: "DELETE" },
    companyId
  );
}

// ════════════════════════════════════════════
// EXPENSES — COMMENTS
// ════════════════════════════════════════════

/**
 * Fetch all comments on an expense.
 */
export async function fetchExpenseComments(expenseId, companyId = null) {
  const json = await apiFetch(
    `${EXPENSE_BASE}/${expenseId}/comments`,
    { method: "GET" },
    companyId
  );
  return json.data || [];
}

/**
 * Post a comment on an expense.
 */
export async function postExpenseComment(expenseId, commentData, companyId = null) {
  const json = await apiFetch(
    `${EXPENSE_BASE}/${expenseId}/comments`,
    { method: "POST", body: JSON.stringify(commentData) },
    companyId
  );
  return json.data;
}

// ════════════════════════════════════════════
// EXPENSES — HISTORY
// ════════════════════════════════════════════

/**
 * Fetch the full status history timeline for an expense.
 */
export async function fetchExpenseHistory(expenseId, companyId = null) {
  const json = await apiFetch(
    `${EXPENSE_BASE}/${expenseId}/history`,
    { method: "GET" },
    companyId
  );
  return json.data || [];
}

// ════════════════════════════════════════════
// APPROVALS
// ════════════════════════════════════════════

/**
 * Fetch pending approvals queue.
 */
export async function fetchPendingApprovals(companyId = null, filters = {}) {
  const params = new URLSearchParams();
  if (filters.financial_year_id) params.set("financial_year_id", filters.financial_year_id);
  if (filters.employee_id)       params.set("employee_id", filters.employee_id);
  if (filters.status)            params.set("status", filters.status);

  const json = await apiFetch(
    `${APPROVAL_BASE}?${params}`,
    { method: "GET" },
    companyId
  );
  return json; // { success, data, total, summary }
}

/**
 * Approve an expense.
 */
export async function approveExpense(expenseId, payload = {}, companyId = null) {
  return apiFetch(
    `${APPROVAL_BASE}/${expenseId}/approve`,
    { method: "POST", body: JSON.stringify(payload) },
    companyId
  );
}

/**
 * Reject an expense (requires rejection_reason).
 */
export async function rejectExpense(expenseId, payload = {}, companyId = null) {
  return apiFetch(
    `${APPROVAL_BASE}/${expenseId}/reject`,
    { method: "POST", body: JSON.stringify(payload) },
    companyId
  );
}

/**
 * Request changes on an expense (returns it to Draft).
 */
export async function requestExpenseChanges(expenseId, payload = {}, companyId = null) {
  return apiFetch(
    `${APPROVAL_BASE}/${expenseId}/request-changes`,
    { method: "POST", body: JSON.stringify(payload) },
    companyId
  );
}

/**
 * Mark an approved expense as paid/reimbursed.
 */
export async function markExpensePaid(expenseId, payload = {}, companyId = null) {
  return apiFetch(
    `${APPROVAL_BASE}/${expenseId}/mark-paid`,
    { method: "POST", body: JSON.stringify(payload) },
    companyId
  );
}

/**
 * Cancel an expense.
 */
export async function cancelExpense(expenseId, payload = {}, companyId = null) {
  return apiFetch(
    `${APPROVAL_BASE}/${expenseId}/cancel`,
    { method: "POST", body: JSON.stringify(payload) },
    companyId
  );
}

// ════════════════════════════════════════════
// EXPENSE DASHBOARD
// ════════════════════════════════════════════

/**
 * Fetch all data for the Expense Dashboard page.
 */
export async function getExpenseDashboardData(companyId = null, filters = {}) {
  const params = new URLSearchParams();
  if (filters.financial_year_id) params.set("financial_year_id", filters.financial_year_id);
  if (filters.date_from)         params.set("date_from", filters.date_from);
  if (filters.date_to)           params.set("date_to", filters.date_to);

  try {
    const json = await apiFetch(
      `${DASHBOARD_BASE}?${params}`,
      { method: "GET" },
      companyId
    );
    return json.data;
  } catch (err) {
    // Graceful degradation — return null when backend is unavailable
    console.error("[ExpenseDashboard]", err.message);
    return null;
  }
}

// ════════════════════════════════════════════
// EXPENSE REPORTS
// ════════════════════════════════════════════

/**
 * Fetch report data by type.
 *
 * @param {'monthly'|'employee'|'department'|'category'|'vendor'|'project'|'gst'|'pending'|'outstanding'} type
 * @param {string|null} companyId
 * @param {object} filters - { financial_year_id, date_from, date_to, employee_id, category_id, status }
 */
export async function getExpenseReport(type = "monthly", companyId = null, filters = {}) {
  const params = new URLSearchParams({ type });
  if (filters.financial_year_id) params.set("financial_year_id", filters.financial_year_id);
  if (filters.date_from)         params.set("date_from", filters.date_from);
  if (filters.date_to)           params.set("date_to", filters.date_to);
  if (filters.employee_id)       params.set("employee_id", filters.employee_id);
  if (filters.category_id)       params.set("category_id", filters.category_id);
  if (filters.status)            params.set("status", filters.status);

  const json = await apiFetch(
    `${REPORTS_BASE}?${params}`,
    { method: "GET" },
    companyId
  );
  return json.data; // { type, summary, report, rows, generatedAt, filters }
}

// ════════════════════════════════════════════
// SHARED CONSTANTS & HELPERS
// ════════════════════════════════════════════

/** All possible expense statuses with display metadata. */
export const EXPENSE_STATUS_META = {
  Draft:          { label: "Draft",         color: "#6366f1", bg: "#ede9fe", textColor: "#4f46e5" },
  Submitted:      { label: "Submitted",     color: "#0ea5e9", bg: "#e0f2fe", textColor: "#0369a1" },
  "Under Review": { label: "Under Review",  color: "#f59e0b", bg: "#fef3c7", textColor: "#92400e" },
  Approved:       { label: "Approved",      color: "#10b981", bg: "#d1fae5", textColor: "#065f46" },
  Rejected:       { label: "Rejected",      color: "#ef4444", bg: "#fee2e2", textColor: "#991b1b" },
  Paid:           { label: "Paid",          color: "#8b5cf6", bg: "#ede9fe", textColor: "#5b21b6" },
  Cancelled:      { label: "Cancelled",     color: "#6b7280", bg: "#f3f4f6", textColor: "#374151" },
};

/** Payment method options. */
export const EXPENSE_PAYMENT_METHODS = [
  "Cash",
  "Credit Card",
  "Debit Card",
  "UPI",
  "Bank Transfer",
  "Petty Cash",
  "Reimbursement",
  "Other",
];

/** Statuses that are actionable (can be approved/rejected). */
export const ACTIONABLE_STATUSES = ["Submitted", "Under Review"];

/** Statuses where the expense can be edited. */
export const EDITABLE_STATUSES = ["Draft"];

/** Statuses where the expense can be deleted. */
export const DELETABLE_STATUSES = ["Draft", "Cancelled"];

/**
 * Format an expense amount with currency.
 */
export function formatExpenseAmount(amount, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style:                "currency",
    currency:             currency,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

/**
 * Compute base and tax amounts from total amount.
 * Mirrors the backend computeTaxAmounts() logic.
 */
export function computeExpenseTax(amount, taxPct, gstIncluded) {
  const amt = Number(amount || 0);
  const pct = Number(taxPct || 0);

  if (pct === 0) return { base_amount: amt, tax_amount: 0 };

  if (gstIncluded) {
    const base = amt / (1 + pct / 100);
    return {
      base_amount: parseFloat(base.toFixed(2)),
      tax_amount:  parseFloat((amt - base).toFixed(2)),
    };
  } else {
    const tax = amt * (pct / 100);
    return {
      base_amount: amt,
      tax_amount:  parseFloat(tax.toFixed(2)),
    };
  }
}

/**
 * Check if an expense can be submitted (must be Draft with a title and amount).
 */
export function canSubmitExpense(expense) {
  return (
    expense?.status === "Draft" &&
    expense?.title?.trim() &&
    Number(expense?.amount) > 0 &&
    expense?.expense_date
  );
}

/**
 * Get allowed next statuses from the current status.
 * Used to determine which action buttons to show.
 */
export function getAllowedTransitions(currentStatus, role = "employee") {
  const transitions = {
    employee: {
      Draft:      ["Submitted", "Cancelled"],
      Submitted:  ["Cancelled"],    // can withdraw
      Rejected:   ["Submitted"],    // can resubmit after edits
      Cancelled:  [],
    },
    manager: {
      Submitted:      ["Under Review", "Approved", "Rejected"],
      "Under Review": ["Approved", "Rejected"],
      Approved:       ["Paid"],
    },
    owner: {
      Draft:          ["Submitted", "Cancelled"],
      Submitted:      ["Under Review", "Approved", "Rejected", "Cancelled"],
      "Under Review": ["Approved", "Rejected", "Cancelled"],
      Approved:       ["Paid", "Cancelled"],
      Rejected:       ["Submitted"],
      Cancelled:      [],
    },
  };
  return transitions[role]?.[currentStatus] || [];
}
