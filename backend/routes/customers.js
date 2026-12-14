// ─────────────────────────────────────────────
// backend/routes/customers.js
// GET    /api/rest/v1/customers
// GET    /api/rest/v1/customers/:id
// POST   /api/rest/v1/customers
// PUT    /api/rest/v1/customers/:id
// DELETE /api/rest/v1/customers/:id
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
} from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

const CustomerSchema = z.object({
  customer_name:   z.string().min(1, "Customer name is required.").max(200),
  company_name:    z.string().max(200).optional().default(""),
  registration_id: z.string().max(50).optional().default(""),
  address:         z.string().max(500).optional().default(""),
  state:           z.string().max(100).optional().default(""),
  state_code:      z.string().max(10).optional().default(""),
  country:         z.string().max(100).optional().default("India"),
  gstin:           z.string().max(15).optional().default(""),
  contact_person:  z.string().max(200).optional().default(""),
  phone:           z.string().max(20).optional().default(""),
  mobile:          z.string().max(20).optional().default(""),
  email:           z.string().email().optional().or(z.literal("")).default(""),
});

// GET /api/rest/v1/customers
router.get("/", async (req, res, next) => {
  try {
    const { page = 1, limit = 100, search } = req.query;
    const companyId = req.headers["x-company-id"] || null;
    const result = await fetchUserRows("customers", req.user.id, {
      orderBy: "created_at",
      ascending: false,
      page: Number(page),
      limit: Math.min(Number(limit), 500),
      searchColumn: search ? "customer_name" : undefined,
      searchValue: search || undefined,
      companyId,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// GET /api/rest/v1/customers/:id
router.get("/:id", async (req, res, next) => {
  try {
    const data = await fetchUserRow("customers", req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/rest/v1/customers
router.post("/", async (req, res, next) => {
  try {
    const parsed = CustomerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }
    const companyId = req.headers["x-company-id"] || null;
    const data = await insertUserRow("customers", req.user.id, parsed.data, companyId);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// PUT /api/rest/v1/customers/:id
router.put("/:id", async (req, res, next) => {
  try {
    const parsed = CustomerSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }
    const data = await updateUserRow("customers", req.user.id, req.params.id, parsed.data);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rest/v1/customers/:id
router.delete("/:id", async (req, res, next) => {
  try {
    await deleteUserRow("customers", req.user.id, req.params.id);
    res.json({ success: true, message: "Customer deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
