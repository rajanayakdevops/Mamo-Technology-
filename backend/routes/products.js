// ─────────────────────────────────────────────
// backend/routes/products.js  (services/products)
// GET    /api/rest/v1/products
// POST   /api/rest/v1/products
// PUT    /api/rest/v1/products/:id
// DELETE /api/rest/v1/products/:id
//
// Products are stored in user_settings table
// under key = "services" as a JSON array.
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

const ProductSchema = z.object({
  id:          z.string().optional(),
  name:        z.string().min(1, "Product name is required.").max(200),
  description: z.string().max(1000).optional().default(""),
  prefix:      z.string().max(20).optional().default(""),
  hsnSac:      z.string().max(20).optional().default(""),
  unit:        z.string().max(50).optional().default("Service"),
  rateInr:     z.number().min(0).optional().default(0),
  gstRate:     z.number().min(0).max(100).optional().default(0),
});

async function getProducts(userId) {
  const { data, error } = await supabase
    .from("user_settings")
    .select("value")
    .eq("user_id", userId)
    .eq("key", "services")
    .maybeSingle();

  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  return data?.value ?? [];
}

async function saveProducts(userId, products) {
  const { error } = await supabase
    .from("user_settings")
    .upsert(
      { user_id: userId, key: "services", value: products },
      { onConflict: "user_id,key" }
    );
  if (error) throw Object.assign(new Error(error.message), { status: 400 });
}

// GET /api/rest/v1/products
router.get("/", async (req, res, next) => {
  try {
    const { search } = req.query;
    let products = await getProducts(req.user.id);

    if (search) {
      const q = search.toLowerCase();
      products = products.filter(
        (p) => p.name?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, data: products, total: products.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/rest/v1/products
router.post("/", async (req, res, next) => {
  try {
    const parsed = ProductSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }
    const products = await getProducts(req.user.id);
    const newProduct = {
      ...parsed.data,
      id: parsed.data.id || `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    products.push(newProduct);
    await saveProducts(req.user.id, products);
    res.status(201).json({ success: true, data: newProduct });
  } catch (err) {
    next(err);
  }
});

// PUT /api/rest/v1/products/:id
router.put("/:id", async (req, res, next) => {
  try {
    const parsed = ProductSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
    }
    const products = await getProducts(req.user.id);
    const idx = products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: "Product not found." });

    products[idx] = { ...products[idx], ...parsed.data, updatedAt: new Date().toISOString() };
    await saveProducts(req.user.id, products);
    res.json({ success: true, data: products[idx] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rest/v1/products/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const products = await getProducts(req.user.id);
    const filtered = products.filter((p) => p.id !== req.params.id);
    if (filtered.length === products.length) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }
    await saveProducts(req.user.id, filtered);
    res.json({ success: true, message: "Product deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
