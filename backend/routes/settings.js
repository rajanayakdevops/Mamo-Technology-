// ─────────────────────────────────────────────
// backend/routes/settings.js
// Company profiles, services, email templates,
// user plans — all stored in user_settings or
// dedicated tables.
//
// GET  /api/rest/v1/settings/company-profile
// POST /api/rest/v1/settings/company-profile
// GET  /api/rest/v1/settings/company-profiles
// POST /api/rest/v1/settings/company-profiles
// GET  /api/rest/v1/settings/email-templates
// POST /api/rest/v1/settings/email-templates
// GET  /api/rest/v1/settings/plan
// POST /api/rest/v1/settings/plan
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// ── Helper: get/set a user_settings key ──────────────────────────
async function getSetting(userId, key) {
  const { data, error } = await supabase
    .from("user_settings")
    .select("value")
    .eq("user_id", userId)
    .eq("key", key)
    .maybeSingle();
  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  return data?.value ?? null;
}

async function setSetting(userId, key, value) {
  const { error } = await supabase
    .from("user_settings")
    .upsert({ user_id: userId, key, value }, { onConflict: "user_id,key" });
  if (error) throw Object.assign(new Error(error.message), { status: 400 });
}

// ── Company profile (single) ──────────────────────────────────────
router.get("/company-profile", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("company_profiles")
      .select("*")
      .eq("user_id", req.user.id)
      .maybeSingle();
    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, data: data?.profile_data ?? null });
  } catch (err) {
    next(err);
  }
});

router.post("/company-profile", async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("company_profiles")
      .upsert({ user_id: req.user.id, profile_data: req.body }, { onConflict: "user_id" });
    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "Company profile saved." });
  } catch (err) {
    next(err);
  }
});

// ── Company profiles list (multi-profile) ────────────────────────
router.get("/company-profiles", async (req, res, next) => {
  try {
    const data = await getSetting(req.user.id, "company_profiles_list");
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post("/company-profiles", async (req, res, next) => {
  try {
    if (!Array.isArray(req.body)) {
      return res.status(422).json({ success: false, message: "Expected an array of profiles." });
    }
    await setSetting(req.user.id, "company_profiles_list", req.body);
    res.json({ success: true, message: "Company profiles saved." });
  } catch (err) {
    next(err);
  }
});

// ── Email templates ───────────────────────────────────────────────
router.get("/email-templates", async (req, res, next) => {
  try {
    const data = await getSetting(req.user.id, "email_templates");
    res.json({ success: true, data: data ?? [] });
  } catch (err) {
    next(err);
  }
});

router.post("/email-templates", async (req, res, next) => {
  try {
    if (!Array.isArray(req.body)) {
      return res.status(422).json({ success: false, message: "Expected an array of templates." });
    }
    await setSetting(req.user.id, "email_templates", req.body);
    res.json({ success: true, message: "Email templates saved." });
  } catch (err) {
    next(err);
  }
});

// ── Bank accounts ─────────────────────────────────────────────────
router.get("/bank-accounts", async (req, res, next) => {
  try {
    const data = await getSetting(req.user.id, "bank_accounts");
    res.json({ success: true, data: data ?? [] });
  } catch (err) {
    next(err);
  }
});

router.post("/bank-accounts", async (req, res, next) => {
  try {
    if (!Array.isArray(req.body)) {
      return res.status(422).json({ success: false, message: "Expected an array of bank accounts." });
    }
    await setSetting(req.user.id, "bank_accounts", req.body);
    res.json({ success: true, message: "Bank accounts saved." });
  } catch (err) {
    next(err);
  }
});

// ── User plan ─────────────────────────────────────────────────────
router.get("/plan", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("user_plans")
      .select("*")
      .eq("user_id", req.user.id)
      .maybeSingle();
    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    if (!data) return res.json({ success: true, data: null });

    res.json({
      success: true,
      data: {
        planId:         data.plan_id,
        status:         data.status,
        purchasedAt:    data.purchased_at,
        expiresAt:      data.expires_at,
        trialStartedAt: data.trial_started_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/plan", async (req, res, next) => {
  try {
    const { planId, status, purchasedAt, expiresAt, trialStartedAt } = req.body ?? {};
    if (!planId) return res.status(422).json({ success: false, message: "planId is required." });

    const now = new Date().toISOString();
    const { error } = await supabase
      .from("user_plans")
      .upsert(
        {
          user_id:          req.user.id,
          plan_id:          planId,
          status:           status || "active",
          purchased_at:     purchasedAt || now,
          expires_at:       expiresAt ?? null,
          trial_started_at: trialStartedAt ?? null,
          updated_at:       now,
        },
        { onConflict: "user_id" }
      );
    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "Plan saved." });
  } catch (err) {
    next(err);
  }
});

export default router;
