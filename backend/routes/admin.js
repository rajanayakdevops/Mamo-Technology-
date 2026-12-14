// ─────────────────────────────────────────────
// backend/routes/admin.js
// Admin-only endpoints — verified via JWT + email check
// GET  /api/rest/v1/admin/users
// POST /api/rest/v1/admin/users/:userId/plan
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@gmail.com";

function requireAdmin(req, res, next) {
  if (req.user.email !== ADMIN_EMAIL) {
    return res.status(403).json({ success: false, message: "Forbidden." });
  }
  next();
}

// GET /api/rest/v1/admin/users
router.get("/users", requireAdmin, async (req, res, next) => {
  try {
    const { data: { users }, error: usersErr } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (usersErr) throw Object.assign(new Error(usersErr.message), { status: 500 });

    const { data: plans, error: plansErr } = await supabase.from("user_plans").select("*");
    if (plansErr) throw Object.assign(new Error(plansErr.message), { status: 500 });

    const planMap = {};
    (plans || []).forEach((p) => { planMap[p.user_id] = p; });

    const result = users.map((u) => ({
      id:           u.id,
      email:        u.email,
      display_name: u.user_metadata?.full_name || u.user_metadata?.name || "",
      provider:     u.app_metadata?.provider || "email",
      created_at:   u.created_at,
      last_sign_in: u.last_sign_in_at,
      plan:         planMap[u.id] ?? null,
    }));

    res.json({ success: true, data: result, total: result.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/rest/v1/admin/users/:userId/plan
router.post("/users/:userId/plan", requireAdmin, async (req, res, next) => {
  try {
    const { planId } = req.body ?? {};
    if (!planId) return res.status(422).json({ success: false, message: "planId is required." });

    const now = new Date().toISOString();
    const isStarter = planId === "starter";

    const { error } = await supabase
      .from("user_plans")
      .upsert(
        {
          user_id:          req.params.userId,
          plan_id:          planId,
          status:           isStarter ? "trial" : "active",
          purchased_at:     now,
          expires_at:       isStarter ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null,
          trial_started_at: isStarter ? now : null,
          updated_at:       now,
        },
        { onConflict: "user_id" }
      );

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: `Plan ${planId} assigned.` });
  } catch (err) {
    next(err);
  }
});

export default router;
