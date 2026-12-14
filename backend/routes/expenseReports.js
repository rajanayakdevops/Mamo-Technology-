// ─────────────────────────────────────────────
// backend/routes/expenseReports.js
//
// GET /api/rest/v1/expense-reports
//   ?type=monthly|employee|department|category|vendor|project|gst|pending|outstanding
//   &financial_year_id=...
//   &date_from=YYYY-MM-DD
//   &date_to=YYYY-MM-DD
//   &employee_id=...
//   &category_id=...
//   &status=...
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// ── Shared: fetch filtered expenses ──────────────────────────
async function fetchFilteredExpenses(userId, companyId, filters = {}) {
  const { fyId, date_from, date_to, employee_id, category_id, status } = filters;

  let query = supabase
    .from("v_expense_summary")
    .select("*")
    .eq("user_id", userId)
    .order("expense_date", { ascending: true });

  if (companyId)   query = query.eq("company_id", companyId);
  if (fyId)        query = query.eq("financial_year_id", fyId);
  if (date_from)   query = query.gte("expense_date", date_from);
  if (date_to)     query = query.lte("expense_date", date_to);
  if (employee_id) query = query.eq("employee_id", employee_id);
  if (category_id) query = query.eq("category_id", category_id);
  if (status)      query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  return data || [];
}

// ── Report generators ─────────────────────────────────────────

function reportMonthly(expenses) {
  const map = {};
  expenses.forEach(e => {
    const month = (e.expense_date || "").slice(0, 7);
    if (!month) return;
    if (!map[month]) map[month] = {
      month,
      label: new Date(month + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      total_amount: 0,
      total_tax: 0,
      total_base: 0,
      count: 0,
      paid: 0,
      pending: 0,
      rejected: 0,
    };
    map[month].total_amount += Number(e.amount || 0);
    map[month].total_tax    += Number(e.tax_amount || 0);
    map[month].total_base   += Number(e.base_amount || 0);
    map[month].count        += 1;
    if (e.status === "Paid")     map[month].paid++;
    if (["Submitted", "Under Review", "Approved"].includes(e.status)) map[month].pending++;
    if (e.status === "Rejected") map[month].rejected++;
  });
  return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
}

function reportEmployee(expenses) {
  const map = {};
  expenses.forEach(e => {
    const key = e.employee_id || "direct";
    if (!map[key]) map[key] = {
      employee_id:   key,
      employee_name: e.employee_name || "Direct Submission",
      department:    e.employee_department || "—",
      designation:   e.employee_designation || "—",
      total_amount:  0,
      total_tax:     0,
      count:         0,
      paid:          0,
      pending:       0,
      approved:      0,
      rejected:      0,
    };
    map[key].total_amount += Number(e.amount || 0);
    map[key].total_tax    += Number(e.tax_amount || 0);
    map[key].count        += 1;
    if (e.status === "Paid")     map[key].paid++;
    if (e.status === "Approved") map[key].approved++;
    if (["Submitted", "Under Review"].includes(e.status)) map[key].pending++;
    if (e.status === "Rejected") map[key].rejected++;
  });
  return Object.values(map).sort((a, b) => b.total_amount - a.total_amount);
}

function reportDepartment(expenses) {
  const map = {};
  expenses.forEach(e => {
    const key = e.employee_department || "No Department";
    if (!map[key]) map[key] = {
      department:   key,
      total_amount: 0,
      total_tax:    0,
      count:        0,
      employees:    new Set(),
    };
    map[key].total_amount += Number(e.amount || 0);
    map[key].total_tax    += Number(e.tax_amount || 0);
    map[key].count        += 1;
    if (e.employee_id) map[key].employees.add(e.employee_id);
  });
  return Object.values(map)
    .map(d => ({ ...d, employee_count: d.employees.size, employees: undefined }))
    .sort((a, b) => b.total_amount - a.total_amount);
}

function reportCategory(expenses) {
  const map = {};
  expenses.forEach(e => {
    const key   = e.category_id || "uncategorized";
    const label = e.category_name || "Uncategorized";
    const color = e.category_color || "#6b7280";
    if (!map[key]) map[key] = {
      category_id:   key,
      category_name: label,
      color,
      total_amount:  0,
      total_tax:     0,
      count:         0,
    };
    map[key].total_amount += Number(e.amount || 0);
    map[key].total_tax    += Number(e.tax_amount || 0);
    map[key].count        += 1;
  });
  return Object.values(map).sort((a, b) => b.total_amount - a.total_amount);
}

function reportVendor(expenses) {
  const map = {};
  expenses.forEach(e => {
    const key = (e.vendor || "").trim() || "No Vendor";
    if (!map[key]) map[key] = {
      vendor:       key,
      total_amount: 0,
      total_tax:    0,
      count:        0,
    };
    map[key].total_amount += Number(e.amount || 0);
    map[key].total_tax    += Number(e.tax_amount || 0);
    map[key].count        += 1;
  });
  return Object.values(map).sort((a, b) => b.total_amount - a.total_amount);
}

function reportProject(expenses) {
  const map = {};
  expenses.forEach(e => {
    if (!e.project_id) return;
    const key = e.project_id;
    if (!map[key]) map[key] = {
      project_id:   key,
      total_amount: 0,
      total_tax:    0,
      count:        0,
    };
    map[key].total_amount += Number(e.amount || 0);
    map[key].total_tax    += Number(e.tax_amount || 0);
    map[key].count        += 1;
  });
  return Object.values(map).sort((a, b) => b.total_amount - a.total_amount);
}

function reportGst(expenses) {
  // Only include expenses where tax > 0
  const taxable = expenses.filter(e => Number(e.tax_amount || 0) > 0);
  const summary = {
    total_invoices:  taxable.length,
    total_amount:    taxable.reduce((s, e) => s + Number(e.amount || 0), 0),
    total_base:      taxable.reduce((s, e) => s + Number(e.base_amount || 0), 0),
    total_tax:       taxable.reduce((s, e) => s + Number(e.tax_amount || 0), 0),
  };
  // Group by tax_pct for breakdown
  const byRate = {};
  taxable.forEach(e => {
    const rate = String(e.tax_pct || 0);
    if (!byRate[rate]) byRate[rate] = { tax_pct: Number(rate), base: 0, tax: 0, count: 0 };
    byRate[rate].base  += Number(e.base_amount || 0);
    byRate[rate].tax   += Number(e.tax_amount  || 0);
    byRate[rate].count += 1;
  });
  return { summary, byRate: Object.values(byRate).sort((a, b) => a.tax_pct - b.tax_pct), rows: taxable };
}

function reportPending(expenses) {
  return expenses.filter(e => ["Submitted", "Under Review"].includes(e.status));
}

function reportOutstanding(expenses) {
  // Approved but not yet paid
  return expenses.filter(e => e.status === "Approved");
}

// ── GET /api/rest/v1/expense-reports ─────────────────────────
router.get("/", async (req, res, next) => {
  try {
    const companyId = req.headers["x-company-id"] || null;
    const {
      type = "monthly",
      financial_year_id,
      date_from,
      date_to,
      employee_id,
      category_id,
      status,
    } = req.query;

    const validTypes = [
      "monthly", "employee", "department", "category",
      "vendor", "project", "gst", "pending", "outstanding",
    ];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Invalid report type. Must be one of: ${validTypes.join(", ")}.`,
      });
    }

    const expenses = await fetchFilteredExpenses(req.user.id, companyId, {
      fyId: financial_year_id,
      date_from,
      date_to,
      employee_id,
      category_id,
      status,
    });

    // Summary totals (always returned regardless of type)
    const summary = {
      total_records: expenses.length,
      total_amount:  expenses.reduce((s, e) => s + Number(e.amount  || 0), 0),
      total_tax:     expenses.reduce((s, e) => s + Number(e.tax_amount || 0), 0),
      total_base:    expenses.reduce((s, e) => s + Number(e.base_amount || 0), 0),
      paid_amount:   expenses.filter(e => e.status === "Paid").reduce((s, e) => s + Number(e.amount || 0), 0),
      pending_amount: expenses.filter(e => ["Submitted","Under Review"].includes(e.status)).reduce((s, e) => s + Number(e.amount || 0), 0),
    };

    // Generate typed report data
    let reportData;
    switch (type) {
      case "monthly":     reportData = reportMonthly(expenses);    break;
      case "employee":    reportData = reportEmployee(expenses);   break;
      case "department":  reportData = reportDepartment(expenses); break;
      case "category":    reportData = reportCategory(expenses);   break;
      case "vendor":      reportData = reportVendor(expenses);     break;
      case "project":     reportData = reportProject(expenses);    break;
      case "gst":         reportData = reportGst(expenses);        break;
      case "pending":     reportData = reportPending(expenses);    break;
      case "outstanding": reportData = reportOutstanding(expenses); break;
      default:            reportData = [];
    }

    res.json({
      success: true,
      data: {
        type,
        summary,
        report: reportData,
        // Raw rows for client-side export (limited to 1000)
        rows: expenses.slice(0, 1000),
        generatedAt: new Date().toISOString(),
        filters: { financial_year_id, date_from, date_to, employee_id, category_id, status },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
