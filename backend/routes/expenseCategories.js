// ─────────────────────────────────────────────
// backend/routes/expenseCategories.js
//
// GET    /api/rest/v1/expense-categories
// GET    /api/rest/v1/expense-categories/:id
// POST   /api/rest/v1/expense-categories
// PUT    /api/rest/v1/expense-categories/:id
// DELETE /api/rest/v1/expense-categories/:id
// POST   /api/rest/v1/expense-categories/seed   ← seed defaults for new user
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
const CategorySchema = z.object({
  name:        z.string().min(1, "Category name is required.").max(100),
  description: z.string().max(500).optional().default(""),
  color:       z.string().max(20).optional().default("#6366f1"),
  icon:        z.string().max(50).optional().default("receipt"),
  is_active:   z.boolean().optional().default(true),
  sort_order:  z.number().int().optional().default(0),
});

// ── GET /api/rest/v1/expense-categories ──────────────────────
router.get("/", async (req, res, next) => {
  try {
    const { search, is_active } = req.query;
    const companyId = req.headers["x-company-id"] || null;

    const extraFilters = [];
    if (is_active !== undefined) {
      extraFilters.push({ column: "is_active", value: is_active === "true" });
    }

    const result = await fetchUserRows("expense_categories", req.user.id, {
      orderBy:      "sort_order",
      ascending:    true,
      page:         1,
      limit:        500,
      searchColumn: search ? "name" : undefined,
      searchValue:  search || undefined,
      extraFilters,
      companyId,
    });

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/rest/v1/expense-categories/:id ──────────────────
router.get("/:id", async (req, res, next) => {
  try {
    const data = await fetchUserRow("expense_categories", req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expense-categories/seed ────────────────
// Seeds the 10 default categories for a new user+company.
// Safe to call multiple times — skips categories that already exist.
router.post("/seed", async (req, res, next) => {
  try {
    const companyId = req.headers["x-company-id"] || null;

    // Check if user already has categories
    let existingQuery = supabase
      .from("expense_categories")
      .select("id", { count: "exact", head: true })
      .eq("user_id", req.user.id);
    if (companyId) existingQuery = existingQuery.eq("company_id", companyId);
    const { count } = await existingQuery;

    if (count && count > 0) {
      return res.json({
        success: true,
        message: "Categories already exist. No seed needed.",
        seeded: 0,
      });
    }

    // Fetch global defaults
    const { data: defaults, error } = await supabase
      .from("expense_category_defaults")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) throw Object.assign(new Error(error.message), { status: 500 });

    // Insert all defaults for this user+company
    const rows = (defaults || []).map(d => ({
      user_id:     req.user.id,
      company_id:  companyId || null,
      name:        d.name,
      description: d.description,
      color:       d.color,
      icon:        d.icon,
      is_active:   true,
      sort_order:  d.sort_order,
    }));

    const { error: insertErr } = await supabase
      .from("expense_categories")
      .insert(rows);

    if (insertErr) throw Object.assign(new Error(insertErr.message), { status: 400 });

    res.status(201).json({
      success: true,
      message: `${rows.length} default categories created.`,
      seeded: rows.length,
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/expense-categories ─────────────────────
router.post("/", async (req, res, next) => {
  try {
    const parsed = CategorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const companyId = req.headers["x-company-id"] || null;
    const data = await insertUserRow(
      "expense_categories",
      req.user.id,
      parsed.data,
      companyId
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/rest/v1/expense-categories/:id ──────────────────
router.put("/:id", async (req, res, next) => {
  try {
    const parsed = CategorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const data = await updateUserRow(
      "expense_categories",
      req.user.id,
      req.params.id,
      parsed.data
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/rest/v1/expense-categories/:id ───────────────
// Blocks deletion if expenses are using this category
router.delete("/:id", async (req, res, next) => {
  try {
    const { count, error: countErr } = await supabase
      .from("expenses")
      .select("*", { count: "exact", head: true })
      .eq("user_id", req.user.id)
      .eq("category_id", req.params.id);

    if (countErr) throw Object.assign(new Error(countErr.message), { status: 400 });

    if (count && count > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete: ${count} expense(s) are using this category. Change their category first.`,
      });
    }

    await deleteUserRow("expense_categories", req.user.id, req.params.id);
    res.json({ success: true, message: "Category deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
