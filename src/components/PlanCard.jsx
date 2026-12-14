import { useState } from "react";
import { CheckCircle, Zap, BarChart3, Shield, Clock, Star, AlertTriangle } from "lucide-react";
import { PLANS, activatePlan, isPlanActive, trialDaysRemaining, initiateRazorpayPayment } from "../utils/plan";

const TRIAL_DAYS = 30;

const PLAN_META = {
  starter: {
    icon: <Zap size={18} />,
    color: "#6366f1",
    gradient: "linear-gradient(135deg, #6366f1, #818cf8)",
    bg: "rgba(99,102,241,0.06)",
    features: ["5 invoices/month", "1 company profile", "PDF export", "GST calculations", "30-day free trial"],
  },
  growth: {
    icon: <BarChart3 size={18} />,
    color: "#0ea5e9",
    gradient: "linear-gradient(135deg, #0ea5e9, #38bdf8)",
    bg: "rgba(14,165,233,0.06)",
    features: ["50 invoices/month", "3 company profiles", "PDF + email delivery", "Google Drive backup", "Multi-currency", "Email templates", "CSV export"],
  },
  pro: {
    icon: <Shield size={18} />,
    color: "#8b5cf6",
    gradient: "linear-gradient(135deg, #8b5cf6, #a78bfa)",
    bg: "rgba(139,92,246,0.06)",
    features: ["Unlimited invoices", "5 company profiles", "All Growth features", "WhatsApp sharing", "Import invoices", "Priority support"],
  },
};

function TrialProgressBanner({ userPlan, planColor }) {
  const trialStart = userPlan.trialStartedAt || userPlan.purchasedAt;
  const trialEnd   = userPlan.expiresAt;
  if (!trialStart || !trialEnd) return null;

  const startDate = new Date(trialStart);
  const endDate   = new Date(trialEnd);
  const now       = new Date();
  const totalMs   = endDate - startDate;
  const usedMs    = Math.min(now - startDate, totalMs);
  const daysUsed  = Math.ceil(usedMs / (1000 * 60 * 60 * 24));
  const daysLeft  = Math.max(0, Math.ceil((endDate - now) / (1000 * 60 * 60 * 24)));
  const pct       = Math.min(100, Math.round((usedMs / totalMs) * 100));
  const isExpired = now > endDate;
  const isWarning = daysLeft <= 5 && !isExpired;
  const barColor  = isExpired ? "#dc2626" : isWarning ? "#f59e0b" : planColor;

  return (
    <div style={{
      background: isExpired ? "#fff1f2" : isWarning ? "#fffbeb" : `${planColor}08`,
      border: `1px solid ${isExpired ? "#fecaca" : isWarning ? "#fde68a" : `${planColor}20`}`,
      borderRadius: 10, padding: "14px 16px", marginBottom: 16,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          {isExpired || isWarning
            ? <AlertTriangle size={14} style={{ color: isExpired ? "#dc2626" : "#f59e0b" }} />
            : <Clock size={14} style={{ color: planColor }} />}
          <span style={{ fontWeight: 600, fontSize: "0.82rem", color: isExpired ? "#dc2626" : "var(--text)" }}>
            {isExpired ? "Trial Expired" : "Free Trial Progress"}
          </span>
        </div>
        <span style={{
          fontSize: "0.68rem", fontWeight: 700, padding: "2px 10px", borderRadius: 20,
          background: isExpired ? "#fee2e2" : isWarning ? "#fef3c7" : `${planColor}15`,
          color: isExpired ? "#dc2626" : isWarning ? "#92400e" : planColor,
        }}>
          {isExpired ? "Expired" : `${daysLeft}d left`}
        </span>
      </div>
      <div style={{ background: "var(--border)", borderRadius: 99, height: 6, overflow: "hidden", marginBottom: 10 }}>
        <div style={{ height: "100%", borderRadius: 99, width: `${pct}%`, background: barColor, transition: "width 0.5s ease" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "var(--muted)" }}>
        <span>Day {daysUsed} of {TRIAL_DAYS}</span>
        <span>Ends {endDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
      </div>
      {(isExpired || isWarning) && (
        <p style={{ margin: "8px 0 0", fontSize: "0.75rem", color: isExpired ? "#dc2626" : "#92400e" }}>
          {isExpired ? "Trial ended — upgrade to continue." : "Trial ending soon — upgrade to avoid interruption."}
        </p>
      )}
    </div>
  );
}

export default function PlanCard({ userPlan, onPlanChange, authUser }) {
  const [loading, setLoading] = useState(null);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");

  const activePlanId = userPlan?.planId;
  const active       = isPlanActive(userPlan);
  const daysLeft     = trialDaysRemaining(userPlan);
  const activeMeta   = PLAN_META[activePlanId];

  async function handleSelect(planId) {
    if (activePlanId === planId && active) return;
    setLoading(planId); setError(""); setSuccess("");
    try {
      if (planId === "starter") {
        const record = await activatePlan(planId);
        onPlanChange(record);
      } else {
        const record = await initiateRazorpayPayment(planId, authUser?.id || "", { name: authUser?.name || "", email: authUser?.email || "" });
        onPlanChange(record);
        setSuccess(`🎉 ${PLANS[planId]?.name} plan activated!`);
        setTimeout(() => setSuccess(""), 5000);
      }
    } catch (e) {
      if (e.message !== "Payment cancelled.") setError(e.message || "Failed to update plan.");
    } finally {
      setLoading(null);
    }
  }

  const RANK = { starter: 0, growth: 1, pro: 2 };
  const currentRank = RANK[activePlanId] ?? 0;
  const isPaidActive = active && activePlanId !== "starter";
  const visiblePlans = Object.values(PLANS).filter(plan => {
    if (isPaidActive && plan.id === "starter") return false;
    if (RANK[plan.id] < currentRank) return false;
    return true;
  });

  return (
    <div className="plan-card-root">
      {/* Header */}
      <div className="plan-card-header">
        <div>
          <div className="plan-card-eyebrow">Subscription</div>
          <div className="plan-card-title">Your Plan</div>
        </div>
      </div>

      {/* Active plan banner */}
      {userPlan && activeMeta && (
        <div className="plan-active-banner" style={{ borderColor: `${activeMeta.color}25`, background: activeMeta.bg }}>
          <div className="plan-active-icon" style={{ background: activeMeta.gradient }}>
            {activeMeta.icon}
          </div>
          <div className="plan-active-info">
            <div className="plan-active-name">
              {PLANS[activePlanId]?.name} Plan
              {userPlan.status === "active" && (
                <span className="plan-status-chip active">Active</span>
              )}
              {userPlan.status === "trial" && daysLeft !== null && (
                <span className="plan-status-chip trial" style={{ background: `${activeMeta.color}15`, color: activeMeta.color }}>
                  {daysLeft}d left
                </span>
              )}
            </div>
            <div className="plan-active-since">
              Since {new Date(userPlan.purchasedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
            </div>
          </div>
          <Star size={16} style={{ color: activeMeta.color, opacity: 0.6, flexShrink: 0 }} />
        </div>
      )}

      {/* Trial progress */}
      {userPlan?.status === "trial" && (
        <TrialProgressBanner userPlan={userPlan} planColor={activeMeta?.color || "#6366f1"} />
      )}

      {!userPlan && (
        <p style={{ fontSize: "0.83rem", color: "var(--muted)", marginBottom: 16 }}>No active plan. Select one below to get started.</p>
      )}

      {error && (
        <div className="plan-alert error">{error}</div>
      )}
      {success && (
        <div className="plan-alert success">{success}</div>
      )}

      {/* Plan grid */}
      <div className="plan-grid" style={{ gridTemplateColumns: `repeat(${visiblePlans.length}, 1fr)` }}>
        {visiblePlans.map((plan) => {
          const meta     = PLAN_META[plan.id];
          const isCurrent = activePlanId === plan.id && active;

          return (
            <div
              key={plan.id}
              className={`plan-option ${isCurrent ? "current" : ""}`}
              style={isCurrent ? { borderColor: meta.color, background: meta.bg } : {}}
            >
              {/* Current badge */}
              {isCurrent && (
                <div className="plan-current-badge" style={{ background: meta.gradient }}>
                  ✓ Current Plan
                </div>
              )}

              {/* Plan icon + name */}
              <div className="plan-option-header">
                <div className="plan-option-icon" style={{
                  background: isCurrent ? meta.gradient : `${meta.color}12`,
                  color: isCurrent ? "#fff" : meta.color,
                }}>
                  {meta.icon}
                </div>
                <div>
                  <div className="plan-option-name" style={{ color: isCurrent ? meta.color : "var(--text)" }}>
                    {plan.name}
                  </div>
                  <div className="plan-option-price">
                    {plan.price === 0
                      ? <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Free</span>
                      : <><span style={{ fontSize: "1.1rem", fontWeight: 700, color: isCurrent ? meta.color : "var(--text)" }}>₹{plan.price}</span><span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>/mo</span></>
                    }
                  </div>
                </div>
              </div>

              {/* Features */}
              <ul className="plan-features">
                {meta.features.map((f) => (
                  <li key={f}>
                    <CheckCircle size={12} style={{ color: meta.color, flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <button
                className={`plan-cta ${isCurrent ? "plan-cta-current" : "plan-cta-upgrade"}`}
                onClick={() => handleSelect(plan.id)}
                disabled={isCurrent || loading === plan.id}
                style={isCurrent
                  ? { color: meta.color, borderColor: `${meta.color}40` }
                  : { background: meta.gradient, boxShadow: `0 2px 10px ${meta.color}35` }
                }
              >
                {loading === plan.id
                  ? (plan.price > 0 ? "Opening payment…" : "Activating…")
                  : isCurrent ? "Current Plan"
                  : plan.price === 0 ? "Start Free Trial"
                  : `Upgrade to ${plan.name} — ₹${plan.price}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
