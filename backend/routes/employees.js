// ─────────────────────────────────────────────
// backend/routes/employees.js
//
// GET    /api/rest/v1/employees
// GET    /api/rest/v1/employees/:id
// POST   /api/rest/v1/employees
// PUT    /api/rest/v1/employees/:id
// DELETE /api/rest/v1/employees/:id
// GET    /api/rest/v1/employees/:id/expenses   ← expense summary for one employee
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  fetchUserRows,
  fetchUserRow,
  insertUserRow,
  updateUserRow,
  deleteUserRow,
  supabase,
} from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// ── Validation schema ─────────────────────────────────────────
const EmployeeSchema = z.object({
  employee_code:        z.string().max(50).optional().default(""),
  full_name:            z.string().min(1, "Full name is required.").max(200),
  email:                z.string().email("Invalid email.").optional().or(z.literal("")).default(""),
  phone:                z.string().max(20).optional().default(""),
  department:           z.string().max(100).optional().default(""),
  designation:          z.string().max(100).optional().default(""),
  reporting_manager_id: z.string().uuid().nullable().optional(),
  joining_date:         z.string().optional().nullable(),
  status:               z.enum(["active", "inactive", "on_leave", "terminated"]).default("active"),
  profile_image_url:    z.string().max(1000).optional().default(""),
  expense_role:         z.enum(["employee", "manager", "owner"]).default("employee"),
});

// ── Helper: auto-generate employee code ──────────────────────
async function generateEmployeeCode(userId, companyId) {
  let query = supabase
    .from("employees")
    .select("employee_code")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1);

  if (companyId) query = query.eq("company_id", companyId);

  const { data } = await query;
  const last = data?.[0]?.employee_code || "EMP-000";
  const num = parseInt(last.replace(/\D/g, "") || "0", 10) + 1;
  return `EMP-${String(num).padStart(3, "0")}`;
}

// ── GET /api/rest/v1/employees ────────────────────────────────
router.get("/", async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 100,
      search,
      status,
      department,
      expense_role,
    } = req.query;
    const companyId = req.headers["x-company-id"] || null;

    const extraFilters = [];
    if (status)       extraFilters.push({ column: "status",       value: status });
    if (department)   extraFilters.push({ column: "department",   value: department });
    if (expense_role) extraFilters.push({ column: "expense_role", value: expense_role });

    const result = await fetchUserRows("employees", req.user.id, {
      orderBy:       "created_at",
      ascending:     false,
      page:          Number(page),
      limit:         Math.min(Number(limit), 500),
      searchColumn:  search ? "full_name" : undefined,
      searchValue:   search || undefined,
      extraFilters,
      companyId,
    });

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/rest/v1/employees/:id ────────────────────────────
router.get("/:id", async (req, res, next) => {
  try {
    const data = await fetchUserRow("employees", req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/rest/v1/employees/:id/expenses ───────────────────
// Returns expense summary stats for a single employee
router.get("/:id/expenses", async (req, res, next) => {
  try {
    const companyId = req.headers["x-company-id"] || null;

    // Verify employee belongs to this user
    await fetchUserRow("employees", req.user.id, req.params.id);

    let query = supabase
      .from("expenses")
      .select("id, status, amount, currency, expense_date, title, financial_year_id")
      .eq("user_id", req.user.id)
      .eq("employee_id", req.params.id)
      .order("expense_date", { ascending: false });

    if (companyId) query = query.eq("company_id", companyId);
    if (req.query.financial_year_id) {
      query = query.eq("financial_year_id", req.query.financial_year_id);
    }

    const { data, error } = await query;
    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    // Build summary
    const expenses = data || [];
    const summary = {
      total:       expenses.length,
      totalAmount: expenses.reduce((s, e) => s + Number(e.amount || 0), 0),
      byStatus: {
        Draft:        expenses.filter(e => e.status === "Draft").length,
        Submitted:    expenses.filter(e => e.status === "Submitted").length,
        "Under Review": expenses.filter(e => e.status === "Under Review").length,
        Approved:     expenses.filter(e => e.status === "Approved").length,
        Rejected:     expenses.filter(e => e.status === "Rejected").length,
        Paid:         expenses.filter(e => e.status === "Paid").length,
        Cancelled:    expenses.filter(e => e.status === "Cancelled").length,
      },
      pendingAmount:  expenses
        .filter(e => ["Submitted", "Under Review", "Approved"].includes(e.status))
        .reduce((s, e) => s + Number(e.amount || 0), 0),
      approvedAmount: expenses
        .filter(e => e.status === "Approved")
        .reduce((s, e) => s + Number(e.amount || 0), 0),
      paidAmount: expenses
        .filter(e => e.status === "Paid")
        .reduce((s, e) => s + Number(e.amount || 0), 0),
      recentExpenses: expenses.slice(0, 5),
    };

    res.json({ success: true, data: { expenses, summary } });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/employees ───────────────────────────────
router.post("/", async (req, res, next) => {
  try {
    const parsed = EmployeeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const companyId = req.headers["x-company-id"] || null;

    // Auto-generate employee code if not provided
    const code = parsed.data.employee_code?.trim() ||
      await generateEmployeeCode(req.user.id, companyId);

    const payload = { ...parsed.data, employee_code: code };

    const data = await insertUserRow("employees", req.user.id, payload, companyId);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/rest/v1/employees/:id ────────────────────────────
router.put("/:id", async (req, res, next) => {
  try {
    const parsed = EmployeeSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const data = await updateUserRow(
      "employees",
      req.user.id,
      req.params.id,
      parsed.data
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/rest/v1/employees/:id ─────────────────────────
// Blocks deletion if employee has linked expenses
router.delete("/:id", async (req, res, next) => {
  try {
    // Check for linked expenses
    const { count, error: countErr } = await supabase
      .from("expenses")
      .select("*", { count: "exact", head: true })
      .eq("user_id", req.user.id)
      .eq("employee_id", req.params.id);

    if (countErr) throw Object.assign(new Error(countErr.message), { status: 400 });

    if (count && count > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete: this employee has ${count} expense claim(s) linked to them. Reassign or delete those expenses first.`,
      });
    }

    await deleteUserRow("employees", req.user.id, req.params.id);
    res.json({ success: true, message: "Employee deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
