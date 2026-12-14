// ─────────────────────────────────────────────
// backend/routes/expenseDashboard.js
//
// GET /api/rest/v1/expense-dashboard
//
// Returns all analytics needed for the Expense Dashboard page:
//  • KPI cards
//  • Monthly trend data
//  • Category breakdown
//  • Employee spending
//  • Project spending
//  • Recent expenses
//  • Pending approval queue count
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// ── GET /api/rest/v1/expense-dashboard ───────────────────────
router.get("/", async (req, res, next) => {
  try {
    const companyId       = req.headers["x-company-id"] || null;
    const fyId            = req.query.financial_year_id || null;
    const { date_from, date_to } = req.query;

    // ── Build base filter ──────────────────────────────────────
    function applyBase(query) {
      query = query.eq("user_id", req.user.id);
      if (companyId) query = query.eq("company_id", companyId);
      if (fyId)      query = query.eq("financial_year_id", fyId);
      if (date_from) query = query.gte("expense_date", date_from);
      if (date_to)   query = query.lte("expense_date", date_to);
      return query;
    }

    // ── Fetch all expenses for this scope ─────────────────────
    const { data: expenses, error } = await applyBase(
      supabase
        .from("v_expense_summary")
        .select("*")
        .order("expense_date", { ascending: false })
    );

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    const all = expenses || [];

    // ── KPI Cards ─────────────────────────────────────────────
    const totalAmount     = all.reduce((s, e) => s + Number(e.amount || 0), 0);
    const pendingCount    = all.filter(e => ["Submitted", "Under Review"].includes(e.status)).length;
    const pendingAmount   = all
      .filter(e => ["Submitted", "Under Review"].includes(e.status))
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const approvedAmount  = all
      .filter(e => e.status === "Approved")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const rejectedAmount  = all
      .filter(e => e.status === "Rejected")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const paidAmount      = all
      .filter(e => e.status === "Paid")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const draftCount      = all.filter(e => e.status === "Draft").length;
    const approvedCount   = all.filter(e => e.status === "Approved").length;
    const rejectedCount   = all.filter(e => e.status === "Rejected").length;
    const paidCount       = all.filter(e => e.status === "Paid").length;

    // ── Monthly Trend ─────────────────────────────────────────
    // Group by month → total amount + count
    const monthlyMap = {};
    all.forEach(e => {
      const month = (e.expense_date || "").slice(0, 7); // "2025-04"
      if (!month) return;
      if (!monthlyMap[month]) monthlyMap[month] = { month, amount: 0, count: 0 };
      monthlyMap[month].amount += Number(e.amount || 0);
      monthlyMap[month].count  += 1;
    });
    const monthlyTrend = Object.values(monthlyMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(m => ({
        ...m,
        label: new Date(m.month + "-01")
          .toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      }));

    // ── Category Breakdown ────────────────────────────────────
    const categoryMap = {};
    all.forEach(e => {
      const key   = e.category_id || "uncategorized";
      const label = e.category_name || "Uncategorized";
      const color = e.category_color || "#6b7280";
      if (!categoryMap[key]) {
        categoryMap[key] = { id: key, name: label, color, amount: 0, count: 0 };
      }
      categoryMap[key].amount += Number(e.amount || 0);
      categoryMap[key].count  += 1;
    });
    const categoryBreakdown = Object.values(categoryMap)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // ── Employee Spending (top 10) ────────────────────────────
    const employeeMap = {};
    all.forEach(e => {
      if (!e.employee_id) return;
      const key = e.employee_id;
      if (!employeeMap[key]) {
        employeeMap[key] = {
          id:         key,
          name:       e.employee_name || "Unknown",
          department: e.employee_department || "",
          amount:     0,
          count:      0,
        };
      }
      employeeMap[key].amount += Number(e.amount || 0);
      employeeMap[key].count  += 1;
    });
    const employeeSpending = Object.values(employeeMap)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // ── Project Spending (top 10) ─────────────────────────────
    const projectMap = {};
    all.forEach(e => {
      if (!e.project_id) return;
      const key = e.project_id;
      if (!projectMap[key]) {
        projectMap[key] = { id: key, amount: 0, count: 0 };
      }
      projectMap[key].amount += Number(e.amount || 0);
      projectMap[key].count  += 1;
    });
    const projectSpending = Object.values(projectMap)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // ── Status Distribution ───────────────────────────────────
    const statusDistribution = [
      { status: "Draft",        count: draftCount,    color: "#6366f1" },
      { status: "Submitted",    count: pendingCount,  color: "#0ea5e9" },
      { status: "Under Review", count: all.filter(e => e.status === "Under Review").length, color: "#f59e0b" },
      { status: "Approved",     count: approvedCount, color: "#10b981" },
      { status: "Rejected",     count: rejectedCount, color: "#ef4444" },
      { status: "Paid",         count: paidCount,     color: "#8b5cf6" },
      { status: "Cancelled",    count: all.filter(e => e.status === "Cancelled").length, color: "#6b7280" },
    ].filter(s => s.count > 0);

    // ── Payment Method Breakdown ──────────────────────────────
    const paymentMap = {};
    all.forEach(e => {
      const key = e.payment_method || "Other";
      if (!paymentMap[key]) paymentMap[key] = { method: key, amount: 0, count: 0 };
      paymentMap[key].amount += Number(e.amount || 0);
      paymentMap[key].count  += 1;
    });
    const paymentBreakdown = Object.values(paymentMap)
      .sort((a, b) => b.amount - a.amount);

    // ── Recent Expenses (last 10) ─────────────────────────────
    const recentExpenses = all.slice(0, 10).map(e => ({
      id:            e.id,
      expense_number: e.expense_number,
      title:          e.title,
      amount:         e.amount,
      currency:       e.currency,
      expense_date:   e.expense_date,
      status:         e.status,
      employee_name:  e.employee_name,
      category_name:  e.category_name,
      category_color: e.category_color,
    }));

    // ── Pending Approvals (actionable items) ──────────────────
    const pendingApprovals = all
      .filter(e => ["Submitted", "Under Review"].includes(e.status))
      .slice(0, 20);

    // ── Assemble response ─────────────────────────────────────
    res.json({
      success: true,
      data: {
        // KPI
        kpi: {
          totalExpenses:   all.length,
          totalAmount,
          pendingCount,
          pendingAmount,
          approvedAmount,
          rejectedAmount,
          paidAmount,
          draftCount,
          approvedCount,
          rejectedCount,
          paidCount,
        },

        // Charts
        monthlyTrend,
        categoryBreakdown,
        employeeSpending,
        projectSpending,
        statusDistribution,
        paymentBreakdown,

        // Lists
        recentExpenses,
        pendingApprovals,

        // Metadata
        generatedAt: new Date().toISOString(),
        filters: { companyId, fyId, date_from, date_to },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
