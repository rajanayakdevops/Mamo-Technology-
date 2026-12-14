// ─────────────────────────────────────────────
// backend/routes/invoices.js
// GET    /api/rest/v1/invoices
// GET    /api/rest/v1/invoices/:id
// POST   /api/rest/v1/invoices
// PUT    /api/rest/v1/invoices/:id
// DELETE /api/rest/v1/invoices/:id
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  fetchUserRows,
  fetchUserRow,
  deleteUserRow,
  upsertUserRow,
  supabase,
} from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

const InvoiceUpsertSchema = z.object({
  id:          z.string().min(1),
  invoice_id:  z.string().optional(),
  invoice_data: z.record(z.unknown()),
  saved_at:    z.string().optional(),
});

// GET /api/rest/v1/invoices
router.get("/", async (req, res, next) => {
  try {
    const { page = 1, limit = 100, search, status, taxType } = req.query;
    const companyId = req.headers["x-company-id"] || null;

    const extraFilters = [];
    if (status) extraFilters.push({ column: "invoice_data->>paymentStatus", value: status });

    const result = await fetchUserRows("invoices", req.user.id, {
      orderBy: "saved_at",
      ascending: false,
      page: Number(page),
      limit: Math.min(Number(limit), 500),
      extraFilters,
      companyId,
    });

    // Map invoice_data back to flat objects (same shape as before)
    const data = (result.data || []).map((row) => ({
      ...row.invoice_data,
      _rowId: row.id,
    }));

    res.json({ success: true, data, total: result.total, page: result.page, limit: result.limit });
  } catch (err) {
    next(err);
  }
});

// GET /api/rest/v1/invoices/:id  (by invoice_id field, not row id)
router.get("/:invoiceId", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("invoices")
      .select("*")
      .eq("user_id", req.user.id)
      .eq("invoice_id", req.params.invoiceId)
      .maybeSingle();

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    if (!data) return res.status(404).json({ success: false, message: "Invoice not found." });

    res.json({ success: true, data: { ...data.invoice_data, _rowId: data.id } });
  } catch (err) {
    next(err);
  }
});

// POST /api/rest/v1/invoices  (upsert by invoice_id)
router.post("/", async (req, res, next) => {
  try {
    const parsed = InvoiceUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }
    const invoice = parsed.data;
    const companyId = req.headers["x-company-id"] || null;
    await upsertUserRow(
      "invoices",
      req.user.id,
      {
        invoice_id:   invoice.id,
        invoice_data: invoice,
        saved_at:     invoice.saved_at || invoice.savedAt || new Date().toISOString(),
      },
      "invoice_id",
      companyId
    );
    res.status(201).json({ success: true, message: "Invoice saved." });
  } catch (err) {
    next(err);
  }
});

// PUT /api/rest/v1/invoices/:invoiceId  (same as POST — upsert)
router.put("/:invoiceId", async (req, res, next) => {
  try {
    const invoice = req.body;
    if (!invoice || typeof invoice !== "object") {
      return res.status(422).json({ success: false, message: "Invoice data is required." });
    }
    const companyId = req.headers["x-company-id"] || null;
    await upsertUserRow(
      "invoices",
      req.user.id,
      {
        invoice_id:   req.params.invoiceId,
        invoice_data: invoice,
        saved_at:     invoice.savedAt || new Date().toISOString(),
      },
      "invoice_id",
      companyId
    );
    res.json({ success: true, message: "Invoice updated." });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rest/v1/invoices/:invoiceId
router.delete("/:invoiceId", async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("invoices")
      .delete()
      .eq("user_id", req.user.id)
      .eq("invoice_id", req.params.invoiceId);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "Invoice deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
