// ─────────────────────────────────────────────
// backend/routes/expenses.js
//
// GET    /api/rest/v1/expenses
// GET    /api/rest/v1/expenses/:id
// POST   /api/rest/v1/expenses
// PUT    /api/rest/v1/expenses/:id
// DELETE /api/rest/v1/expenses/:id
//
// GET    /api/rest/v1/expenses/:id/files        ← attachments
// POST   /api/rest/v1/expenses/:id/files        ← add attachment record
// DELETE /api/rest/v1/expenses/:id/files/:fileId
//
// GET    /api/rest/v1/expenses/:id/comments
// POST   /api/rest/v1/expenses/:id/comments
//
// GET    /api/rest/v1/expenses/:id/history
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
import {
  uploadExpenseFile,
  deleteExpenseFile,
  getBase64FileSize,
  isValidFileType,
} from "../services/fileUploadService.js";

const router = Router();
router.use(requireAuth);

// ── Validation schemas ────────────────────────────────────────

const ExpenseSchema = z.object({
  title:              z.string().min(1, "Title is required.").max(300),
  category_id:        z.string().uuid().nullable().optional(),
  employee_id:        z.string().uuid().nullable().optional(),
  vendor:             z.string().max(200).optional().default(""),
  expense_date:       z.string().min(1, "Expense date is required."),
  amount:             z.number().min(0, "Amount must be 0 or more."),
  currency:           z.string().max(3).optional().default("INR"),
  gst_included:       z.boolean().optional().default(false),
  tax_pct:            z.number().min(0).max(100).optional().default(0),
  project_id:         z.string().uuid().nullable().optional(),
  payment_method:     z.enum([
    "Cash", "Credit Card", "Debit Card", "UPI",
    "Bank Transfer", "Petty Cash", "Reimbursement", "Other",
  ]).optional().default("Cash"),
  description:        z.string().max(2000).optional().default(""),
  status:             z.enum([
    "Draft", "Submitted", "Under Review",
    "Approved", "Rejected", "Paid", "Cancelled",
  ]).optional().default("Draft"),
  financial_year_id:  z.string().uuid().nullable().optional(),
  expense_number:     z.string().max(100).optional().default(""),
  attachments:        z.array(z.any()).optional(), // File attachments
  // ── UAE VAT (optional; columns from docs/multi-country/migrations/mc_004) ──
  // Only sent by UAE companies, so India expense rows are unchanged.
  supplier_trn:       z.string().regex(/^(\d{15})?$/, "Supplier TRN must be 15 digits").optional(),
  tax_treatment:      z.enum(["S", "Z", "E", "O", "AE"]).optional(),
  recoverable_pct:    z.number().min(0).max(100).nullable().optional(),
  invoice_reference:  z.string().max(100).optional(),
});

/** Recoverable / non-recoverable split of input VAT. Never assumed: null pct = pending. */
function computeRecoverable(taxAmount, recoverablePct) {
  if (recoverablePct === null || recoverablePct === undefined) return { recoverable_vat: null, non_recoverable_vat: null };
  const rec = Math.round(Number(taxAmount || 0) * Number(recoverablePct) + Number.EPSILON) / 100;
  return { recoverable_vat: rec, non_recoverable_vat: Math.round((Number(taxAmount || 0) - rec) * 100) / 100 };
}

const FileSchema = z.object({
  file_name:    z.string().min(1).max(500),
  file_url:     z.string().min(1).max(2000),
  storage_path: z.string().max(1000).optional().default(""),
  file_type:    z.string().max(100).optional().default(""),
  file_size:    z.number().int().min(0).optional().default(0),
});

const CommentSchema = z.object({
  comment:     z.string().min(1, "Comment cannot be empty.").max(2000),
  employee_id: z.string().uuid().nullable().optional(),
  is_internal: z.boolean().optional().default(false),
});

// ── Helpers ───────────────────────────────────────────────────

/** Compute base_amount and tax_amount from amount, tax_pct, gst_included. */
function computeTaxAmounts(amount, taxPct, gstIncluded) {
  const amt = Number(amount || 0);
  const pct = Number(taxPct || 0);

  if (pct === 0) {
    return { base_amount: amt, tax_amount: 0 };
  }

  if (gstIncluded) {
    // Amount already includes GST — extract base
    const base = amt / (1 + pct / 100);
    return {
      base_amount: parseFloat(base.toFixed(2)),
      tax_amount:  parseFloat((amt - base).toFixed(2)),
    };
  } else {
    // Amount is base — add tax on top
    const tax = amt * (pct / 100);
    return {
      base_amount: amt,
      tax_amount:  parseFloat(tax.toFixed(2)),
    };
  }
}

/** Generate sequential expense number. */
async function generateExpenseNumber(userId, companyId, fyId) {
  let query = supabase
    .from("expenses")
    .select("expense_number")
    .eq("user_id", userId)
    .not("expense_number", "eq", "")
    .order("created_at", { ascending: false })
    .limit(1);

  if (companyId) query = query.eq("company_id", companyId);
  if (fyId)      query = query.eq("financial_year_id", fyId);

  const { data } = await query;
  const last = data?.[0]?.expense_number || "EXP-000";
  const num  = parseInt(last.replace(/\D/g, "") || "0", 10) + 1;
  return `EXP-${String(num).padStart(3, "0")}`;
}

/** Append a row to expense_history. */
async function logHistory(expenseId, userId, actorEmail, fromStatus, toStatus, note = "") {
  await supabase.from("expense_history").insert({
    expense_id:  expenseId,
    user_id:     userId,
    actor_email: actorEmail,
    from_status: fromStatus,
    to_status:   toStatus,
    note,
  });
}

// ── GET /api/rest/v1/expenses ─────────────────────────────────
router.get("/", async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 100,
      search,
      status,
      category_id,
      employee_id,
      financial_year_id,
      date_from,
      date_to,
    } = req.query;
    const companyId = req.headers["x-company-id"] || null;

    // Build base query using supabase directly (need date range + join)
    let query = supabase
      .from("v_expense_summary")
      .select("*", { count: "exact" })
      .eq("user_id", req.user.id)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (companyId)         query = query.eq("company_id", companyId);
    if (status)            query = query.eq("status", status);
    if (category_id)       query = query.eq("category_id", category_id);
    if (employee_id)       query = query.eq("employee_id", employee_id);
    if (financial_year_id) query = query.eq("financial_year_id", financial_year_id);
    if (date_from)         query = query.gte("expense_date", date_from);
    if (date_to)           query = query.lte("expense_date", date_to);

    if (search) {
      query = query.or(
        `title.ilike.%${search}%,vendor.ilike.%${search}%,employee_name.ilike.%${search}%`
      );
    }

    // Pagination
    const p = Math.max(1, Number(page));
    const l = Math.min(Number(limit), 500);
    query = query.range((p - 1) * l, p * l - 1);

    const { data, error, count } = await query;
    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    res.json({
      success: true,
      data:    data || [],
      total:   count || 0,
      page:    p,
      limit:   l,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/rest/v1/expenses/:id ─────────────────────────────
router.get("/:id", async (req, res, next) => {
  try {
    // Use the summary view for full detail
    const { data, error } = await supabase
      .from("v_expense_summary")
      .select("*")
      .eq("user_id", req.user.id)
      .eq("id", req.params.id)
      .maybeSingle();

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    if (!data) return res.status(404).json({ success: false, message: "Expense not found." });

    // Also fetch files, comments, approvals, history in parallel
    const [filesRes, commentsRes, approvalsRes, historyRes] = await Promise.all([
      supabase
        .from("expense_files")
        .select("*")
        .eq("expense_id", req.params.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("expense_comments")
        .select("*")
        .eq("expense_id", req.params.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("expense_approvals")
        .select("*")
        .eq("expense_id", req.params.id)
        .order("actioned_at", { ascending: true }),
      supabase
        .from("expense_history")
        .select("*")
        .eq("expense_id", req.params.id)
        .order("created_at", { ascending: true }),
    ]);

    res.json({
      success: true,
      data: {
        ...data,
        files:     filesRes.data     || [],
        comments:  commentsRes.data  || [],
        approvals: approvalsRes.data || [],
        history:   historyRes.data   || [],
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expenses ────────────────────────────────
router.post("/", async (req, res, next) => {
  try {
    const parsed = ExpenseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const companyId = req.headers["x-company-id"] || null;
    const { amount, tax_pct, gst_included, status, financial_year_id, attachments } = parsed.data;

    // Compute tax split
    const { base_amount, tax_amount } = computeTaxAmounts(amount, tax_pct, gst_included);

    // Auto-generate expense number
    const expense_number = parsed.data.expense_number?.trim() ||
      await generateExpenseNumber(req.user.id, companyId, financial_year_id);

    // Build timestamps for initial status
    const now = new Date().toISOString();
    const timestamps = {};
    if (status === "Submitted") timestamps.submitted_at = now;

    const row = {
      ...parsed.data,
      expense_number,
      base_amount,
      tax_amount,
      company_id:       companyId || null,
      ...timestamps,
      // UAE only: recoverable split (keys absent for India, so India rows are unchanged)
      ...("recoverable_pct" in parsed.data ? computeRecoverable(tax_amount, parsed.data.recoverable_pct) : {}),
    };

    // Remove attachments from the row (handle separately)
    delete row.attachments;

    const { data, error } = await supabase
      .from("expenses")
      .insert({ ...row, user_id: req.user.id })
      .select()
      .single();

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    // Handle file attachments if present
    if (attachments && Array.isArray(attachments) && attachments.length > 0) {
      try {
        for (const attachment of attachments.slice(0, 10)) { // Max 10 files
          // Validate file
          const fileSize = getBase64FileSize(attachment.file || "");
          if (fileSize > 10 * 1024 * 1024) { // 10MB limit
            console.warn(`[Expense] File ${attachment.name} exceeds size limit, skipping`);
            continue;
          }

          if (!isValidFileType(attachment.type)) {
            console.warn(`[Expense] File ${attachment.name} has invalid type, skipping`);
            continue;
          }

          // Upload to storage
          const { url, path: storagePath } = await uploadExpenseFile(
            attachment.file,
            attachment.name,
            attachment.type,
            req.user.id,
            data.id
          );

          // Save file record to database
          await supabase.from("expense_files").insert({
            expense_id:   data.id,
            user_id:      req.user.id,
            file_name:    attachment.name,
            file_url:     url,
            storage_path: storagePath,
            file_type:    attachment.type,
            file_size:    attachment.size || fileSize,
          });
        }
      } catch (uploadError) {
        console.error("[Expense] File upload error:", uploadError);
        // Don't fail the expense creation if file upload fails
      }
    }

    // Log history
    await logHistory(data.id, req.user.id, req.user.email, "", status || "Draft", "Expense created");

    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/rest/v1/expenses/:id ─────────────────────────────
router.put("/:id", async (req, res, next) => {
  try {
    const parsed = ExpenseSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    // Fetch current expense to detect status changes
    const current = await fetchUserRow("expenses", req.user.id, req.params.id);
    const updates = parsed.data;

    // Recompute tax amounts if financial fields changed
    const amount      = updates.amount      ?? current.amount;
    const tax_pct     = updates.tax_pct     ?? current.tax_pct;
    const gst_included = updates.gst_included ?? current.gst_included;
    const { base_amount, tax_amount } = computeTaxAmounts(amount, tax_pct, gst_included);

    // Handle status transition timestamps
    const now = new Date().toISOString();
    const timestamps = {};
    if (updates.status && updates.status !== current.status) {
      if (updates.status === "Submitted")    timestamps.submitted_at  = now;
      if (updates.status === "Under Review") timestamps.reviewed_at   = now;
      if (updates.status === "Approved")     timestamps.approved_at   = now;
      if (updates.status === "Rejected")     timestamps.rejected_at   = now;
      if (updates.status === "Paid")         timestamps.paid_at       = now;
    }

    const recoverablePct = "recoverable_pct" in updates ? updates.recoverable_pct : current.recoverable_pct;
    const data = await updateUserRow("expenses", req.user.id, req.params.id, {
      ...updates,
      base_amount,
      tax_amount,
      ...timestamps,
      // UAE only: keep the recoverable split in step with the tax amount
      ...(("recoverable_pct" in updates) || (current.recoverable_pct !== null && current.recoverable_pct !== undefined)
        ? computeRecoverable(tax_amount, recoverablePct) : {}),
    });

    // Log status change to history
    if (updates.status && updates.status !== current.status) {
      await logHistory(
        req.params.id,
        req.user.id,
        req.user.email,
        current.status,
        updates.status,
        updates.rejection_reason || ""
      );
    }

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/rest/v1/expenses/:id ──────────────────────────
// Only Draft or Cancelled expenses can be deleted
router.delete("/:id", async (req, res, next) => {
  try {
    const expense = await fetchUserRow("expenses", req.user.id, req.params.id);

    if (!["Draft", "Cancelled"].includes(expense.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete an expense with status "${expense.status}". Only Draft or Cancelled expenses can be deleted.`,
      });
    }

    await deleteUserRow("expenses", req.user.id, req.params.id);
    res.json({ success: true, message: "Expense deleted." });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════
// FILE ATTACHMENT SUB-ROUTES
// ══════════════════════════════════════════════

// ── GET /api/rest/v1/expenses/:id/files ───────
router.get("/:id/files", async (req, res, next) => {
  try {
    // Verify expense ownership
    await fetchUserRow("expenses", req.user.id, req.params.id);

    const { data, error } = await supabase
      .from("expense_files")
      .select("*")
      .eq("expense_id", req.params.id)
      .order("created_at", { ascending: true });

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, data: data || [] });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expenses/:id/files ──────
router.post("/:id/files", async (req, res, next) => {
  try {
    // Verify expense ownership
    await fetchUserRow("expenses", req.user.id, req.params.id);

    const parsed = FileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    // Enforce max 10 files per expense
    const { count } = await supabase
      .from("expense_files")
      .select("*", { count: "exact", head: true })
      .eq("expense_id", req.params.id);

    if (count && count >= 10) {
      return res.status(409).json({
        success: false,
        message: "Maximum 10 attachments allowed per expense.",
      });
    }

    const { data, error } = await supabase
      .from("expense_files")
      .insert({
        ...parsed.data,
        expense_id: req.params.id,
        user_id:    req.user.id,
      })
      .select()
      .single();

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/rest/v1/expenses/:id/files/:fileId ─
router.delete("/:id/files/:fileId", async (req, res, next) => {
  try {
    // Verify expense ownership
    await fetchUserRow("expenses", req.user.id, req.params.id);

    const { error } = await supabase
      .from("expense_files")
      .delete()
      .eq("id", req.params.fileId)
      .eq("expense_id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "File removed." });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════
// COMMENTS SUB-ROUTES
// ══════════════════════════════════════════════

// ── GET /api/rest/v1/expenses/:id/comments ────
router.get("/:id/comments", async (req, res, next) => {
  try {
    await fetchUserRow("expenses", req.user.id, req.params.id);

    const { data, error } = await supabase
      .from("expense_comments")
      .select("*")
      .eq("expense_id", req.params.id)
      .order("created_at", { ascending: true });

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, data: data || [] });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expenses/:id/comments ───
router.post("/:id/comments", async (req, res, next) => {
  try {
    await fetchUserRow("expenses", req.user.id, req.params.id);

    const parsed = CommentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const { data, error } = await supabase
      .from("expense_comments")
      .insert({
        ...parsed.data,
        expense_id: req.params.id,
        user_id:    req.user.id,
      })
      .select()
      .single();

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════
// HISTORY SUB-ROUTE
// ══════════════════════════════════════════════

// ── GET /api/rest/v1/expenses/:id/history ─────
router.get("/:id/history", async (req, res, next) => {
  try {
    await fetchUserRow("expenses", req.user.id, req.params.id);

    const { data, error } = await supabase
      .from("expense_history")
      .select("*")
      .eq("expense_id", req.params.id)
      .order("created_at", { ascending: true });

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, data: data || [] });
  } catch (err) {
    next(err);
  }
});

export default router;
