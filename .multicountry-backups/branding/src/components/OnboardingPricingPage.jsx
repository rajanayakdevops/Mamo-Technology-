// ─────────────────────────────────────────────
// OnboardingPricingPage.jsx
// Shown after registration (and Google sign-up) before the dashboard.
// Supports a coupon code that gives 100% discount and activates the Pro plan.
// ─────────────────────────────────────────────
import { useState } from "react";
import { Building2, ArrowRight, Tag, X, CheckCircle, Shield } from "lucide-react";
import PlanCard from "./PlanCard";
import { activatePlan, PLANS } from "../utils/plan";

// ── Coupon configuration ─────────────────────
// To change the coupon code, update this constant only.
const VALID_COUPON   = "LAUNCH100";
const COUPON_PLAN_ID = "pro";          // plan granted on redemption
// ─────────────────────────────────────────────

/**
 * @param {object}   authUser   - { id, name, email } from Supabase session
 * @param {function} onComplete - called with the chosen planRecord once done
 */
export default function OnboardingPricingPage({ authUser, onComplete }) {
  const [userPlan,      setUserPlan]      = useState(null);
  const [couponInput,   setCouponInput]   = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError,   setCouponError]   = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  // Called by PlanCard whenever a plan is selected (normal flow, no coupon)
  function handlePlanChange(planRecord) {
    setUserPlan(planRecord);
  }

  // Validate and apply the coupon code
  function handleApplyCoupon() {
    setCouponError("");
    const code = couponInput.trim().toUpperCase();
    if (!code) { setCouponError("Please enter a coupon code."); return; }
    if (code !== VALID_COUPON) { setCouponError("Invalid coupon code. Please try again."); return; }
    setCouponApplied(true);
    // Clear any plan the user may have already selected via PlanCard
    setUserPlan(null);
  }

  function handleClearCoupon() {
    setCouponApplied(false);
    setCouponInput("");
    setCouponError("");
    setUserPlan(null);
  }

  // Redeem the coupon — activates Pro plan for free, no Razorpay involved
  async function handleRedeemCoupon() {
    setCouponLoading(true);
    try {
      const record = await activatePlan(COUPON_PLAN_ID);
      setUserPlan(record);
    } catch (e) {
      setCouponError(e.message || "Failed to activate plan. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  }

  function handleContinue() {
    onComplete(userPlan);
  }

  const proMeta = {
    color:    "#8b5cf6",
    gradient: "linear-gradient(135deg, #8b5cf6, #a78bfa)",
    bg:       "rgba(139,92,246,0.06)",
    features: PLANS.pro
      ? ["Unlimited invoices", "5 company profiles", "All Growth features",
         "WhatsApp sharing", "Import invoices", "Priority support"]
      : [],
  };

  return (
    <main
      className="auth-shell"
      style={{ minHeight: "100vh", background: "var(--bg, #f8fafc)", overflowY: "auto" }}
    >
      <div style={{ width: "100%", maxWidth: 900, margin: "0 auto", padding: "40px 16px 60px" }}>

        {/* ── Header ─────────────────────────────────────────── */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <div style={{
              width: 44, height: 44, background: "#6366f1", borderRadius: 12,
              display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
            }}>
              <Building2 size={22} />
            </div>
            <span style={{ fontWeight: 800, fontSize: "1.15rem", color: "#111827" }}>
              Smart Billing Desk
            </span>
          </div>
          <h1 style={{ fontSize: "1.9rem", fontWeight: 800, color: "#111827", margin: "0 0 10px" }}>
            Welcome, {authUser?.name?.split(" ")[0] || "there"} 👋
          </h1>
          <p style={{ color: "#6b7280", fontSize: "0.97rem", margin: 0 }}>
            Choose a plan to get started. You can upgrade or change your plan at any time from Settings.
          </p>
        </div>

        {/* ── Coupon code section ─────────────────────────────── */}
        <div style={{
          background: couponApplied ? "rgba(139,92,246,0.05)" : "var(--surface, #fff)",
          border: `1.5px solid ${couponApplied ? "#8b5cf6" : "var(--border, #e5e7eb)"}`,
          borderRadius: 12, padding: "16px 20px", marginBottom: 24,
          transition: "border-color 0.2s, background 0.2s",
        }}>
          {!couponApplied ? (
            /* ── Input state ─────────────── */
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <Tag size={15} style={{ color: "#6b7280", flexShrink: 0 }} />
                <span style={{ fontWeight: 600, fontSize: "0.88rem", color: "#374151" }}>
                  Have a coupon code?
                </span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={couponInput}
                  onChange={e => { setCouponInput(e.target.value.toUpperCase()); setCouponError(""); }}
                  onKeyDown={e => { if (e.key === "Enter") handleApplyCoupon(); }}
                  placeholder="Enter coupon code"
                  maxLength={32}
                  style={{
                    flex: 1, padding: "9px 13px", borderRadius: 8, fontSize: "0.9rem",
                    border: `1.5px solid ${couponError ? "#fca5a5" : "var(--border, #e5e7eb)"}`,
                    background: couponError ? "#fff1f2" : "var(--bg, #f8fafc)",
                    color: "var(--text, #111827)", outline: "none",
                    fontFamily: "monospace", letterSpacing: "0.05em",
                  }}
                />
                <button
                  onClick={handleApplyCoupon}
                  style={{
                    padding: "9px 20px", borderRadius: 8, border: "none",
                    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                    color: "#fff", fontWeight: 700, fontSize: "0.88rem",
                    cursor: "pointer", whiteSpace: "nowrap",
                    boxShadow: "0 2px 8px rgba(99,102,241,0.3)",
                  }}
                >
                  Apply
                </button>
              </div>
              {couponError && (
                <p style={{ margin: "7px 0 0", fontSize: "0.78rem", color: "#dc2626" }}>
                  {couponError}
                </p>
              )}
            </div>
          ) : (
            /* ── Applied state ───────────── */
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: "linear-gradient(135deg, #8b5cf6, #a78bfa)",
                  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                }}>
                  <Tag size={15} style={{ color: "#fff" }} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#374151" }}>
                    Coupon applied:{" "}
                    <span style={{
                      fontFamily: "monospace", background: "rgba(139,92,246,0.12)",
                      color: "#8b5cf6", padding: "1px 8px", borderRadius: 5, letterSpacing: "0.06em",
                    }}>
                      {VALID_COUPON}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.77rem", color: "#16a34a", fontWeight: 600, marginTop: 2 }}>
                    🎉 100% discount — Pro plan free!
                  </div>
                </div>
              </div>
              <button
                onClick={handleClearCoupon}
                title="Remove coupon"
                style={{
                  background: "none", border: "1px solid #e5e7eb", borderRadius: 7,
                  padding: "5px 10px", cursor: "pointer", display: "flex",
                  alignItems: "center", gap: 5, fontSize: "0.78rem", color: "#6b7280",
                }}
              >
                <X size={13} /> Remove
              </button>
            </div>
          )}
        </div>

        {/* ── Coupon redemption card (shown when coupon is applied) ── */}
        {couponApplied && !userPlan && (
          <div style={{
            background: proMeta.bg,
            border: `2px solid rgba(139,92,246,0.35)`,
            borderRadius: 16, padding: "28px 28px 24px", marginBottom: 24,
            boxShadow: "0 4px 24px rgba(139,92,246,0.1)",
          }}>
            {/* Pro badge */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: proMeta.gradient,
                display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
                flexShrink: 0,
              }}>
                <Shield size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "1.1rem", color: "#111827" }}>
                  Pro Plan
                  <span style={{
                    marginLeft: 10, fontSize: "0.72rem", fontWeight: 700,
                    background: "linear-gradient(135deg, #8b5cf6, #a78bfa)",
                    color: "#fff", padding: "2px 10px", borderRadius: 20,
                  }}>
                    100% OFF
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 3 }}>
                  <span style={{
                    fontSize: "0.85rem", color: "#9ca3af",
                    textDecoration: "line-through",
                  }}>
                    ₹499/mo
                  </span>
                  <span style={{ fontSize: "1.3rem", fontWeight: 800, color: "#16a34a" }}>
                    ₹0
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>/mo</span>
                </div>
              </div>
            </div>

            {/* Features grid */}
            <ul style={{
              listStyle: "none", margin: "0 0 22px", padding: 0,
              display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "8px 16px",
            }}>
              {proMeta.features.map(f => (
                <li key={f} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: "0.83rem", color: "#374151" }}>
                  <CheckCircle size={13} style={{ color: proMeta.color, flexShrink: 0 }} />
                  {f}
                </li>
              ))}
            </ul>

            {/* Redeem button */}
            <button
              onClick={handleRedeemCoupon}
              disabled={couponLoading}
              style={{
                width: "100%", padding: "13px", borderRadius: 10, border: "none",
                background: proMeta.gradient, color: "#fff",
                fontWeight: 700, fontSize: "0.97rem", cursor: couponLoading ? "not-allowed" : "pointer",
                opacity: couponLoading ? 0.75 : 1,
                boxShadow: "0 4px 16px rgba(139,92,246,0.35)",
                transition: "opacity 0.15s",
              }}
            >
              {couponLoading ? "Activating Pro Plan…" : "🎉 Activate Pro Plan — Free"}
            </button>

            {couponError && (
              <p style={{ margin: "10px 0 0", fontSize: "0.8rem", color: "#dc2626", textAlign: "center" }}>
                {couponError}
              </p>
            )}
          </div>
        )}

        {/* ── Pro plan activated confirmation ─────────────────── */}
        {couponApplied && userPlan && (
          <div style={{
            background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 12,
            padding: "18px 22px", marginBottom: 24,
            display: "flex", alignItems: "center", gap: 14,
          }}>
            <CheckCircle size={28} style={{ color: "#16a34a", flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#15803d" }}>
                Pro Plan activated successfully!
              </div>
              <div style={{ fontSize: "0.8rem", color: "#166534", marginTop: 2 }}>
                All Pro features are now unlocked. Click Continue to go to your dashboard.
              </div>
            </div>
          </div>
        )}

        {/* ── Normal PlanCard (hidden when coupon is applied) ─── */}
        {!couponApplied && (
          <PlanCard
            userPlan={userPlan}
            onPlanChange={handlePlanChange}
            authUser={authUser}
          />
        )}

        {/* ── Continue button (shown after any plan is selected) ── */}
        {userPlan && (
          <div style={{ textAlign: "center", marginTop: 28 }}>
            <button
              onClick={handleContinue}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                color: "#fff", border: "none", borderRadius: 10,
                padding: "13px 32px", fontSize: "0.97rem", fontWeight: 700,
                cursor: "pointer", boxShadow: "0 4px 16px rgba(99,102,241,0.35)",
                transition: "opacity 0.15s",
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = "0.9"}
              onMouseLeave={e => e.currentTarget.style.opacity = "1"}
            >
              Continue to Dashboard <ArrowRight size={17} />
            </button>
          </div>
        )}

        {/* ── Skip link ────────────────────────────────────────── */}
        {!userPlan && (
          <div style={{ textAlign: "center", marginTop: 18 }}>
            <button
              type="button"
              onClick={() => onComplete(null)}
              style={{
                background: "none", border: "none", color: "#9ca3af",
                fontSize: "0.82rem", cursor: "pointer",
                transition: "color 0.15s",
              }}
              onMouseEnter={e => e.currentTarget.style.color = "#6b7280"}
              onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}
            >
              Skip for now — go to Dashboard
            </button>
          </div>
        )}

      </div>
    </main>
  );
}
