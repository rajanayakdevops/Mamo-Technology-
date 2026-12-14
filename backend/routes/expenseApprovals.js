// ─────────────────────────────────────────────
// backend/routes/expenseApprovals.js
//
// GET  /api/rest/v1/expense-approvals            ← pending approvals queue
// POST /api/rest/v1/expense-approvals/:id/approve
// POST /api/rest/v1/expense-approvals/:id/reject
// POST /api/rest/v1/expense-approvals/:id/request-changes
// POST /api/rest/v1/expense-approvals/:id/mark-paid
// POST /api/rest/v1/expense-approvals/:id/cancel
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { fetchUserRow, supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// ── Validation ────────────────────────────────────────────────
const ActionSchema = z.object({
  comment:     z.string().max(2000).optional().default(""),
  employee_id: z.string().uuid().nullable().optional(),  // approver's employee record
});

const RejectSchema = ActionSchema.extend({
  rejection_reason: z.string().min(1, "Rejection reason is required.").max(1000),
});

// ── Helper: log approval action + history ────────────────────
async function logApprovalAction(expenseId, userId, actorEmail, employeeId, action, comment, amount) {
  await supabase.from("expense_approvals").insert({
    expense_id:       expenseId,
    user_id:          userId,
    approver_id:      employeeId || null,
    action,
    comment,
    amount_at_action: amount,
  });
}

async function logHistory(expenseId, userId, actorEmail, fromStatus, toStatus, note) {
  await supabase.from("expense_history").insert({
    expense_id:  expenseId,
    user_id:     userId,
    actor_email: actorEmail,
    from_status: fromStatus,
    to_status:   toStatus,
    note:        note || "",
  });
}

// ── GET /api/rest/v1/expense-approvals ───────────────────────
// Returns all expenses pending action (Submitted + Under Review)
router.get("/", async (req, res, next) => {
  try {
    const companyId          = req.headers["x-company-id"] || null;
    const { financial_year_id, employee_id, status } = req.query;

    // Default: show actionable statuses
    const filterStatuses = status
      ? [status]
      : ["Submitted", "Under Review", "Approved"];

    let query = supabase
      .from("v_expense_summary")
      .select("*", { count: "exact" })
      .eq("user_id", req.user.id)
      .in("status", filterStatuses)
      .order("submitted_at", { ascending: true }); // oldest first for FIFO queue

    if (companyId)          query = query.eq("company_id", companyId);
    if (financial_year_id)  query = query.eq("financial_year_id", financial_year_id);
    if (employee_id)        query = query.eq("employee_id", employee_id);

    const { data, error, count } = await query;
    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    // Summary counts for the queue header
    const all = data || [];
    const summary = {
      total:        all.length,
      submitted:    all.filter(e => e.status === "Submitted").length,
      underReview:  all.filter(e => e.status === "Under Review").length,
      approved:     all.filter(e => e.status === "Approved").length,
      pendingAmount: all
        .filter(e => ["Submitted", "Under Review"].includes(e.status))
        .reduce((s, e) => s + Number(e.amount || 0), 0),
    };

    res.json({ success: true, data: all, total: count || 0, summary });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expense-approvals/:id/approve ──────────
router.post("/:id/approve", async (req, res, next) => {
  try {
    const expense = await fetchUserRow("expenses", req.user.id, req.params.id);

    if (!["Submitted", "Under Review"].includes(expense.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot approve an expense with status "${expense.status}".`,
      });
    }

    const parsed = ActionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from("expenses")
      .update({
        status:       "Approved",
        approved_at:  now,
        approved_by:  parsed.data.employee_id || null,
        updated_at:   now,
      })
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    await Promise.all([
      logApprovalAction(
        req.params.id, req.user.id, req.user.email,
        parsed.data.employee_id, "approved",
        parsed.data.comment, expense.amount
      ),
      logHistory(
        req.params.id, req.user.id, req.user.email,
        expense.status, "Approved",
        parsed.data.comment || "Approved by manager"
      ),
    ]);

    res.json({ success: true, message: "Expense approved." });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expense-approvals/:id/reject ───────────
router.post("/:id/reject", async (req, res, next) => {
  try {
    const expense = await fetchUserRow("expenses", req.user.id, req.params.id);

    if (!["Submitted", "Under Review"].includes(expense.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot reject an expense with status "${expense.status}".`,
      });
    }

    const parsed = RejectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from("expenses")
      .update({
        status:           "Rejected",
        rejected_at:      now,
        rejected_by:      parsed.data.employee_id || null,
        rejection_reason: parsed.data.rejection_reason,
        updated_at:       now,
      })
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    await Promise.all([
      logApprovalAction(
        req.params.id, req.user.id, req.user.email,
        parsed.data.employee_id, "rejected",
        parsed.data.rejection_reason, expense.amount
      ),
      logHistory(
        req.params.id, req.user.id, req.user.email,
        expense.status, "Rejected",
        parsed.data.rejection_reason
      ),
    ]);

    res.json({ success: true, message: "Expense rejected." });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expense-approvals/:id/request-changes ──
router.post("/:id/request-changes", async (req, res, next) => {
  try {
    const expense = await fetchUserRow("expenses", req.user.id, req.params.id);

    if (!["Submitted", "Under Review"].includes(expense.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot request changes on an expense with status "${expense.status}".`,
      });
    }

    const parsed = ActionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const now = new Date().toISOString();
    // Return to Draft so employee can edit and resubmit
    const { error } = await supabase
      .from("expenses")
      .update({
        status:     "Draft",
        updated_at: now,
      })
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    await Promise.all([
      logApprovalAction(
        req.params.id, req.user.id, req.user.email,
        parsed.data.employee_id, "changes_requested",
        parsed.data.comment, expense.amount
      ),
      logHistory(
        req.params.id, req.user.id, req.user.email,
        expense.status, "Draft",
        `Changes requested: ${parsed.data.comment || ""}`
      ),
    ]);

    res.json({ success: true, message: "Changes requested. Expense returned to Draft." });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expense-approvals/:id/mark-paid ────────
// Finance marks an approved expense as reimbursed/paid
router.post("/:id/mark-paid", async (req, res, next) => {
  try {
    const expense = await fetchUserRow("expenses", req.user.id, req.params.id);

    if (expense.status !== "Approved") {
      return res.status(409).json({
        success: false,
        message: `Cannot mark as paid — expense is "${expense.status}", not "Approved".`,
      });
    }

    const parsed = ActionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from("expenses")
      .update({
        status:     "Paid",
        paid_at:    now,
        paid_by:    parsed.data.employee_id || null,
        updated_at: now,
      })
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    await Promise.all([
      logApprovalAction(
        req.params.id, req.user.id, req.user.email,
        parsed.data.employee_id, "paid",
        parsed.data.comment, expense.amount
      ),
      logHistory(
        req.params.id, req.user.id, req.user.email,
        "Approved", "Paid",
        parsed.data.comment || "Marked as paid/reimbursed"
      ),
    ]);

    res.json({ success: true, message: "Expense marked as paid." });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expense-approvals/:id/cancel ───────────
// Employee cancels their own submitted claim
router.post("/:id/cancel", async (req, res, next) => {
  try {
    const expense = await fetchUserRow("expenses", req.user.id, req.params.id);

    if (["Paid", "Cancelled"].includes(expense.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot cancel an expense with status "${expense.status}".`,
      });
    }

    const parsed = ActionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from("expenses")
      .update({ status: "Cancelled", updated_at: now })
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    await Promise.all([
      logApprovalAction(
        req.params.id, req.user.id, req.user.email,
        parsed.data.employee_id, "cancelled",
        parsed.data.comment, expense.amount
      ),
      logHistory(
        req.params.id, req.user.id, req.user.email,
        expense.status, "Cancelled",
        parsed.data.comment || "Cancelled by user"
      ),
    ]);

    res.json({ success: true, message: "Expense cancelled." });
  } catch (err) {
    next(err);
  }
});

export default router;
