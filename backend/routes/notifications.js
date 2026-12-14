// ─────────────────────────────────────────────
// backend/routes/notifications.js
//
// GET    /api/rest/v1/notifications              ← list (paginated)
// POST   /api/rest/v1/notifications/send         ← insert notifications for users
// POST   /api/rest/v1/notifications/mark-read    ← mark specific IDs as read
// POST   /api/rest/v1/notifications/mark-all-read
// DELETE /api/rest/v1/notifications/:id
// POST   /api/rest/v1/notifications/email        ← trigger email workflow
// GET    /api/rest/v1/notifications/preferences
// POST   /api/rest/v1/notifications/preferences
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";
import emailNotificationService from "../services/emailNotificationService.js";

const router = Router();
router.use(requireAuth);   // sets req.user = { id, email, … }

// ── Validation schemas ────────────────────────────────────────────

const SendSchema = z.object({
  userIds: z.array(z.string().uuid()).min(1),
  type:    z.enum(["success", "error", "warning", "info"]),
  title:   z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  data:    z.record(z.unknown()).optional(),
});

const MarkReadSchema = z.object({
  notificationIds: z.array(z.string().uuid()).min(1),
});

const EmailSchema = z.object({
  type: z.enum([
    "expense_submitted", "expense_approved",
    "expense_rejected", "approval_required", "budget_alert",
  ]),
  expenseId:       z.string().uuid().optional(),
  recipientEmails: z.array(z.string().email()).min(1),
  data:            z.record(z.unknown()).optional(),
});

const PrefsSchema = z.object({
  email_enabled:       z.boolean().optional(),
  browser_enabled:     z.boolean().optional(),
  expense_submissions: z.boolean().optional(),
  expense_approvals:   z.boolean().optional(),
  budget_alerts:       z.boolean().optional(),
  payment_updates:     z.boolean().optional(),
  weekly_summaries:    z.boolean().optional(),
}).passthrough();

// ── GET /api/rest/v1/notifications ───────────────────────────────
router.get("/", async (req, res, next) => {
  try {
    const companyId  = req.headers["x-company-id"] || null;
    const page       = Math.max(1, parseInt(req.query.page || "1", 10));
    const limit      = Math.min(parseInt(req.query.limit || "50", 10), 200);
    const unreadOnly = req.query.unreadOnly === "true";

    let query = supabase
      .from("notifications")
      .select("*", { count: "exact" })
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    // company_id is TEXT — only filter when we have an actual value
    if (companyId)  query = query.eq("company_id", companyId);
    if (unreadOnly) query = query.eq("is_read", false);

    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1);

    const { data: notifications, error, count } = await query;
    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    // Unread count (separate efficient query)
    let unreadCount = 0;
    if (!unreadOnly) {
      let ucQuery = supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", req.user.id)
        .eq("is_read", false);
      if (companyId) ucQuery = ucQuery.eq("company_id", companyId);
      const { count: uc } = await ucQuery;
      unreadCount = uc || 0;
    } else {
      unreadCount = count || 0;
    }

    res.json({
      success: true,
      notifications: notifications || [],
      unreadCount,
      pagination: {
        page,
        limit,
        total:   count || 0,
        hasMore: notifications?.length === limit,
      },
    });
  } catch (err) { next(err); }
});

// ── POST /api/rest/v1/notifications/send ─────────────────────────
router.post("/send", async (req, res, next) => {
  try {
    const companyId = req.headers["x-company-id"] || null;
    const parsed    = SendSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const { userIds, type, title, message, data } = parsed.data;
    const rows = userIds.map(userId => ({
      user_id:    userId,
      company_id: companyId,
      type,
      title,
      message,
      data:       data ? JSON.stringify(data) : null,
      is_read:    false,
      created_at: new Date().toISOString(),
    }));

    const { error } = await supabase.from("notifications").insert(rows);
    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    res.json({ success: true, message: "Notifications sent." });
  } catch (err) { next(err); }
});

// ── POST /api/rest/v1/notifications/mark-read ────────────────────
router.post("/mark-read", async (req, res, next) => {
  try {
    const parsed = MarkReadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .in("id", parsed.data.notificationIds)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "Marked as read." });
  } catch (err) { next(err); }
});

// ── POST /api/rest/v1/notifications/mark-all-read ────────────────
router.post("/mark-all-read", async (req, res, next) => {
  try {
    const companyId = req.headers["x-company-id"] || null;

    let query = supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("user_id", req.user.id)
      .eq("is_read", false);

    if (companyId) query = query.eq("company_id", companyId);

    const { error } = await query;
    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "All notifications marked as read." });
  } catch (err) { next(err); }
});

// ── DELETE /api/rest/v1/notifications/:id ────────────────────────
router.delete("/:id", async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "Notification deleted." });
  } catch (err) { next(err); }
});

// ── POST /api/rest/v1/notifications/email ────────────────────────
// Triggers email workflows for expense events.
router.post("/email", async (req, res, next) => {
  try {
    const companyId = req.headers["x-company-id"] || null;
    const parsed    = EmailSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const { type, expenseId, recipientEmails, data: extraData } = parsed.data;

    // Fetch company profile for the email template
    let companyProfile = { name: "Company" };
    if (companyId) {
      const { data: cp } = await supabase
        .from("company_profiles")
        .select("profile_data")
        .eq("id", companyId)
        .maybeSingle();
      if (cp?.profile_data) companyProfile = cp.profile_data;
    }

    // Fetch expense details (if an ID was provided)
    let expense = {};
    if (expenseId) {
      const { data: exp } = await supabase
        .from("v_expense_summary")
        .select("*")
        .eq("id", expenseId)
        .maybeSingle();
      if (exp) expense = exp;
    }

    // Fetch the acting user's employee record (approver info)
    const { data: actorEmployee } = await supabase
      .from("employees")
      .select("name, email")
      .eq("user_id", req.user.id)
      .maybeSingle();
    const approver = actorEmployee || { name: "Manager", email: req.user.email };

    switch (type) {
      case "expense_submitted": {
        const approvers = recipientEmails.map(email => ({ name: "Approver", email }));
        const employee  = { name: expense.employee_name || "Team Member", email: "" };
        await emailNotificationService.sendExpenseSubmissionNotification({
          expense, employee, approvers, companyProfile,
        });
        break;
      }
      case "expense_approved": {
        const employee = { name: expense.employee_name || "Employee", email: recipientEmails[0] };
        await emailNotificationService.sendExpenseApprovalNotification({
          expense, employee, approver, companyProfile,
        });
        break;
      }
      case "expense_rejected": {
        const employee = { name: expense.employee_name || "Employee", email: recipientEmails[0] };
        await emailNotificationService.sendExpenseRejectionNotification({
          expense,
          employee,
          approver,
          rejectionReason: extraData?.rejectionReason || expense.rejection_reason || "No reason provided",
          companyProfile,
        });
        break;
      }
      case "budget_alert": {
        const recipients = recipientEmails.map(email => ({ name: "Manager", email }));
        await emailNotificationService.sendBudgetAlertNotification({
          category:      extraData?.category || "Unknown",
          currentAmount: extraData?.currentAmount || 0,
          budgetLimit:   extraData?.budgetLimit || 0,
          percentage:    extraData?.percentage || 0,
          recipients,
          companyProfile,
        });
        break;
      }
      default:
        return res.status(422).json({ success: false, message: `Unsupported email type: ${type}` });
    }

    res.json({ success: true, message: "Email notification sent." });
  } catch (err) { next(err); }
});

// ── GET /api/rest/v1/notifications/preferences ───────────────────
router.get("/preferences", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("user_notification_preferences")
      .select("*")
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (error && error.code !== "PGRST116") throw Object.assign(new Error(error.message), { status: 400 });

    const defaults = {
      email_enabled:       true,
      browser_enabled:     true,
      expense_submissions: true,
      expense_approvals:   true,
      budget_alerts:       true,
      payment_updates:     true,
      weekly_summaries:    true,
    };

    res.json({ success: true, data: data || defaults });
  } catch (err) { next(err); }
});

// ── POST /api/rest/v1/notifications/preferences ──────────────────
router.post("/preferences", async (req, res, next) => {
  try {
    const parsed = PrefsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }

    const { error } = await supabase
      .from("user_notification_preferences")
      .upsert({
        user_id:    req.user.id,
        ...parsed.data,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "Preferences updated." });
  } catch (err) { next(err); }
});

export default router;
