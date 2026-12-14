// ─────────────────────────────────────────────
// employeeApi.js — Employee CRUD + expense summaries
// Mirrors the pattern of api.js / financialYearApi.js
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

const BASE = "/api/rest/v1/employees";

// ════════════════════════════════════════════
// FETCH
// ════════════════════════════════════════════

/**
 * Fetch all employees, optionally filtered.
 * @param {string|null} companyId
 * @param {object} filters - { status, department, expense_role }
 */
export async function fetchEmployees(companyId = null, filters = {}) {
  const userId = await getUserId();

  let query = supabase
    .from("employees")
    .select("*")
    .eq("user_id", userId)
    .order("full_name", { ascending: true });

  if (companyId) {
    query = query.or(`company_id.eq.${companyId},company_id.is.null`);
  }

  if (filters.status)       query = query.eq("status", filters.status);
  if (filters.department)   query = query.eq("department", filters.department);
  if (filters.expense_role) query = query.eq("expense_role", filters.expense_role);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

/**
 * Fetch a single employee by id.
 */
export async function fetchEmployee(id) {
  const userId = await getUserId();

  const { data, error } = await supabase
    .from("employees")
    .select("*")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Employee not found.");
  return data;
}

/**
 * Fetch expense summary for a specific employee.
 * Uses the backend API (which runs the analytics query).
 */
export async function fetchEmployeeExpenseSummary(employeeId, companyId = null, fyId = null) {
  const headers = {
    ...(await getAuthHeader()),
    ...(companyId ? { "x-company-id": companyId } : {}),
  };

  const params = new URLSearchParams();
  if (fyId) params.set("financial_year_id", fyId);

  const res = await fetch(
    `${BASE}/${employeeId}/expenses${params.toString() ? `?${params}` : ""}`,
    { headers }
  );
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Failed to fetch employee expenses.");
  return json.data; // { expenses: [...], summary: {...} }
}

// ════════════════════════════════════════════
// CREATE
// ════════════════════════════════════════════

/**
 * Create a new employee.
 * employee_code is auto-generated if not provided.
 */
export async function createEmployee(employeeData, companyId = null) {
  const userId = await getUserId();

  const row = {
    user_id:              userId,
    company_id:           companyId || null,
    employee_code:        employeeData.employee_code?.trim() || "",
    full_name:            employeeData.full_name?.trim(),
    email:                employeeData.email?.trim().toLowerCase() || "",
    phone:                employeeData.phone?.trim() || "",
    department:           employeeData.department?.trim() || "",
    designation:          employeeData.designation?.trim() || "",
    reporting_manager_id: employeeData.reporting_manager_id || null,
    joining_date:         employeeData.joining_date || null,
    status:               employeeData.status || "active",
    profile_image_url:    employeeData.profile_image_url || "",
    expense_role:         employeeData.expense_role || "employee",
  };

  const { data, error } = await supabase
    .from("employees")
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
 * Update an employee's fields.
 */
export async function updateEmployee(id, updates) {
  const userId = await getUserId();

  const { data, error } = await supabase
    .from("employees")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Update only an employee's status (active / inactive / on_leave / terminated).
 */
export async function updateEmployeeStatus(id, status) {
  return updateEmployee(id, { status });
}

/**
 * Update only an employee's expense role.
 */
export async function updateEmployeeRole(id, expense_role) {
  return updateEmployee(id, { expense_role });
}

// ════════════════════════════════════════════
// DELETE
// ════════════════════════════════════════════

/**
 * Delete an employee. Backend blocks deletion if expenses are linked.
 */
export async function deleteEmployee(id) {
  const userId = await getUserId();

  const { error } = await supabase
    .from("employees")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

// ════════════════════════════════════════════
// HELPERS / DERIVED DATA
// ════════════════════════════════════════════

/**
 * Get unique list of departments from the employees array.
 * Used to populate department filter dropdowns.
 */
export function getUniqueDepartments(employees) {
  const deps = employees
    .map(e => e.department?.trim())
    .filter(Boolean);
  return [...new Set(deps)].sort();
}

/**
 * Get the reporting chain label for an employee.
 * e.g. "John Doe → Jane Smith"
 */
export function getReportingChain(employee, allEmployees) {
  if (!employee.reporting_manager_id) return null;
  const manager = allEmployees.find(e => e.id === employee.reporting_manager_id);
  return manager ? manager.full_name : null;
}

/**
 * Filter employees by search query across name, email, department, designation.
 */
export function filterEmployees(employees, search) {
  if (!search?.trim()) return employees;
  const q = search.trim().toLowerCase();
  return employees.filter(e =>
    [e.full_name, e.email, e.department, e.designation, e.employee_code]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
}

/**
 * Returns initials for an employee name (max 2 chars).
 */
export function getEmployeeInitials(fullName = "") {
  return fullName
    .split(" ")
    .map(w => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Returns a deterministic color for an employee avatar based on their name.
 */
export function getEmployeeAvatarColor(fullName = "") {
  const colors = [
    "#6366f1", "#0ea5e9", "#10b981", "#f59e0b",
    "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6",
  ];
  let hash = 0;
  for (let i = 0; i < fullName.length; i++) {
    hash = fullName.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

/**
 * EXPENSE_ROLE labels for display.
 */
export const EXPENSE_ROLE_LABELS = {
  employee: "Employee",
  manager:  "Manager",
  owner:    "Owner",
};

/**
 * EMPLOYEE_STATUS labels and colors.
 */
export const EMPLOYEE_STATUS_META = {
  active:      { label: "Active",      color: "#10b981", bg: "#d1fae5" },
  inactive:    { label: "Inactive",    color: "#6b7280", bg: "#f3f4f6" },
  on_leave:    { label: "On Leave",    color: "#f59e0b", bg: "#fef3c7" },
  terminated:  { label: "Terminated",  color: "#ef4444", bg: "#fee2e2" },
};
