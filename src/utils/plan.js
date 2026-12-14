// ─────────────────────────────────────────────
// plan.js — User plan / subscription helpers
// Stored in dedicated `user_plans` table:
//   user_id      TEXT  PRIMARY KEY
//   plan_id      TEXT  (starter | growth | pro)
//   status       TEXT  (trial | active | expired)
//   purchased_at TIMESTAMPTZ
//   expires_at   TIMESTAMPTZ (null for paid plans)
//   trial_started_at TIMESTAMPTZ
//   updated_at   TIMESTAMPTZ
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";
import { supabaseAdmin } from "./supabaseAdmin";

async function getUserId() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return session.user.id;
}

export const PLANS = {
  starter: {
    id: "starter",
    name: "Starter",
    price: 0,
    invoiceLimit: 5,
    companyProfileLimit: 1,
    trialDays: 30,
  },
  growth: {
    id: "growth",
    name: "Growth",
    price: 299,
    invoiceLimit: 50,
    companyProfileLimit: 3,
    trialDays: null,
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 499,
    invoiceLimit: null, // unlimited
    companyProfileLimit: 5,
    trialDays: null,
  },
};

/**
 * Fetch the current user's plan from `user_plans` table.
 * Uses admin client to bypass RLS — reads are scoped by userId from session.
 * Returns a normalised planRecord or null.
 */
export async function fetchUserPlan() {
  const userId = await getUserId();

  // Use admin client to bypass RLS (read is still scoped to current user's ID)
  const { data, error } = await supabaseAdmin
    .from("user_plans")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    planId:         data.plan_id,
    status:         data.status,
    purchasedAt:    data.purchased_at,
    expiresAt:      data.expires_at,
    trialStartedAt: data.trial_started_at,
  };
}

/** Internal: write a planRecord to the `user_plans` table via admin client (bypasses RLS). */
async function _saveToUserPlansTable(userId, planRecord) {
  const { error } = await supabaseAdmin
    .from("user_plans")
    .upsert(
      {
        user_id:          userId,
        plan_id:          planRecord.planId,
        status:           planRecord.status,
        purchased_at:     planRecord.purchasedAt,
        expires_at:       planRecord.expiresAt ?? null,
        trial_started_at: planRecord.trialStartedAt ?? null,
        updated_at:       new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  if (error) throw new Error(error.message);
}

/** Save / update the user's plan in `user_plans` table. */
export async function saveUserPlan(planRecord) {
  const userId = await getUserId();
  await _saveToUserPlansTable(userId, planRecord);
}

/** Activate a plan for the current user. Writes to `user_plans` table. */
export async function activatePlan(planId) {
  const plan = PLANS[planId];
  if (!plan) throw new Error("Invalid plan");

  const now = new Date();
  let expiresAt = null;
  let status = "active";
  let trialStartedAt = null;

  if (planId === "starter") {
    trialStartedAt = now.toISOString();
    expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    status = "trial";
  }

  const record = {
    planId,
    purchasedAt:    now.toISOString(),
    expiresAt,
    status,
    trialStartedAt,
  };

  await saveUserPlan(record);
  return record;
}

/** Returns true if the plan is currently active/valid. */
export function isPlanActive(planRecord) {
  if (!planRecord) return false;
  if (planRecord.status === "expired") return false;
  if (planRecord.expiresAt && new Date(planRecord.expiresAt) < new Date()) return false;
  return true;
}

/** Returns days remaining for trial plans, or null for paid plans. */
export function trialDaysRemaining(planRecord) {
  if (!planRecord?.expiresAt) return null;
  const diff = new Date(planRecord.expiresAt) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

/**
 * Initiate a Razorpay payment for a paid plan.
 * Loads the Razorpay checkout script, creates an order via the backend,
 * opens the payment modal, and on success verifies + activates the plan.
 *
 * @param {string} planId - "growth" | "pro"
 * @param {string} userId - Supabase user id (still needed for the Razorpay prefill and verify body)
 * @param {{ name: string, email: string }} userInfo
 * @returns {Promise<{ planId, status }>} resolved plan record on success
 */
export async function initiateRazorpayPayment(planId, userId, userInfo = {}) {
  // 0. Get the current session token — required by the now-protected endpoints
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated. Please sign in and try again.");
  const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${session.access_token}`,
  };

  // 1. Load Razorpay checkout script if not already loaded
  await new Promise((resolve, reject) => {
    if (window.Razorpay) { resolve(); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Failed to load Razorpay checkout."));
    document.body.appendChild(script);
  });

  // 2. Create order on backend — userId is no longer in the body (backend uses req.user.id)
  const orderRes = await fetch("/api/razorpay/create-order", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ planId }),
  });
  const orderData = await orderRes.json();
  if (!orderRes.ok) {
    // Log the full backend response so the exact Razorpay error is visible in browser console
    console.error("[Razorpay] create-order failed. HTTP status:", orderRes.status);
    console.error("[Razorpay] Response body:", JSON.stringify(orderData, null, 2));
    throw new Error(orderData.message || "Failed to create order.");
  }
  // Confirm a valid order was received
  console.log("[Razorpay] Order received from backend:", { orderId: orderData.orderId, amount: orderData.amount, currency: orderData.currency });

  const { orderId, amount, currency, keyId } = orderData;

  // 3. Open Razorpay checkout modal
  return new Promise((resolve, reject) => {
    const options = {
      key:         keyId,
      amount,
      currency,
      name:        "Smart Billing Desk",
      description: `${planId.charAt(0).toUpperCase() + planId.slice(1)} Plan — Monthly`,
      image:       "/assets/brs-logo.jpg",
      order_id:    orderId,
      prefill: {
        name:  userInfo.name  || "",
        email: userInfo.email || "",
      },
      theme: { color: planId === "growth" ? "#0ea5e9" : "#8b5cf6" },
      modal: {
        ondismiss: () => reject(new Error("Payment cancelled.")),
      },
      handler: async (response) => {
        try {
          // 4. Verify payment on backend + activate plan.
          // userId is still sent in the body so the backend can cross-check it
          // against req.user.id from the JWT (mismatch → 403).
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              planId,
              userId,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) throw new Error(verifyData.message || "Verification failed.");
          resolve({ planId, status: "active", purchasedAt: new Date().toISOString(), expiresAt: null, trialStartedAt: null });
        } catch (err) {
          reject(err);
        }
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", (resp) => {
      reject(new Error(resp.error?.description || "Payment failed."));
    });
    rzp.open();
  });
}
