import { useEffect, useState } from "react";
import { supabase } from "../utils/supabaseClient";
import { supabaseAdmin } from "../utils/supabaseAdmin";
import { Users, RefreshCw, Clock, CheckCircle, XCircle } from "lucide-react";

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || "";

const PLAN_META = {
  starter: { label: "Starter", color: "#6366f1", bg: "rgba(99,102,241,0.1)" },
  growth:  { label: "Growth",  color: "#0ea5e9", bg: "rgba(14,165,233,0.1)" },
  pro:     { label: "Pro",     color: "#8b5cf6", bg: "rgba(139,92,246,0.1)" },
};
const STATUS_META = {
  trial:   { label: "Trial",   color: "#f59e0b", bg: "#fef3c7" },
  active:  { label: "Active",  color: "#16a34a", bg: "#dcfce7" },
  expired: { label: "Expired", color: "#dc2626", bg: "#fee2e2" },
  noplan:  { label: "No Plan", color: "#94a3b8", bg: "#f1f5f9" },
};

function fmt(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function AdminPage({ onMenuToggle }) {
  const [rows, setRows]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [search, setSearch]     = useState("");
  const [assigning, setAssigning] = useState(null); // userId being assigned

  async function load() {
    setLoading(true); setError("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || session.user.email !== ADMIN_EMAIL) throw new Error("Access denied.");

      const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
      if (authErr) throw new Error(authErr.message);

      const { data: plans, error: plansErr } = await supabaseAdmin.from("user_plans").select("*");
      if (plansErr) throw new Error(plansErr.message);

      const planMap = {};
      (plans || []).forEach(p => { planMap[p.user_id] = p; });

      setRows((authData?.users || []).map(u => ({
        id:           u.id,
        email:        u.email,
        display_name: u.user_metadata?.full_name || u.user_metadata?.name || "",
        provider:     u.app_metadata?.provider || "email",
        created_at:   u.created_at,
        last_sign_in: u.last_sign_in_at,
        plan:         planMap[u.id] ?? null,
      })));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function assignPlan(userId, planId) {
    if (!window.confirm(`Assign ${planId.toUpperCase()} plan to this user?`)) return;
    setAssigning(userId);
    const now = new Date().toISOString();
    const isStarter = planId === "starter";
    const { error: err } = await supabaseAdmin
      .from("user_plans")
      .upsert({
        user_id:          userId,
        plan_id:          planId,
        status:           isStarter ? "trial" : "active",
        purchased_at:     now,
        expires_at:       isStarter ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null,
        trial_started_at: isStarter ? now : null,
        updated_at:       now,
      }, { onConflict: "user_id" });
    setAssigning(null);
    if (err) { alert("Failed: " + err.message); return; }
    await load();
  }

  useEffect(() => { load(); }, []);

  const filtered = rows.filter(u =>
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.display_name?.toLowerCase().includes(search.toLowerCase()) ||
    (u.plan?.plan_id || "").toLowerCase().includes(search.toLowerCase())
  );

  const counts = {
    total:   rows.length,
    trial:   rows.filter(u => u.plan?.status === "trial" && (!u.plan.expires_at || new Date(u.plan.expires_at) > new Date())).length,
    active:  rows.filter(u => u.plan?.status === "active").length,
    expired: rows.filter(u => u.plan && (u.plan.status === "expired" || (u.plan.expires_at && new Date(u.plan.expires_at) < new Date()))).length,
    noplan:  rows.filter(u => !u.plan).length,
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <button className="menu-toggle" onClick={onMenuToggle} type="button">☰</button>
          <div>
            <div className="topbar-title">Admin — Users &amp; Plans</div>
            <div className="topbar-subtitle">All registered users and their subscription status</div>
          </div>
        </div>
        <button className="ghost-button" type="button" onClick={load} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="page-body">
        {/* Summary cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 14, marginBottom: 20 }}>
          {[
            { label: "Total Users",   value: counts.total,   color: "#6366f1", icon: <Users size={18} /> },
            { label: "Trial",         value: counts.trial,   color: "#f59e0b", icon: <Clock size={18} /> },
            { label: "Active (Paid)", value: counts.active,  color: "#16a34a", icon: <CheckCircle size={18} /> },
            { label: "Expired",       value: counts.expired, color: "#dc2626", icon: <XCircle size={18} /> },
            { label: "No Plan",       value: counts.noplan,  color: "#94a3b8", icon: <Users size={18} /> },
          ].map(c => (
            <div key={c.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "16px 18px", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: `${c.color}18`, display: "flex", alignItems: "center", justifyContent: "center", color: c.color, flexShrink: 0 }}>
                {c.icon}
              </div>
              <div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, lineHeight: 1, color: c.color }}>{c.value}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>{c.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: 14 }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by email, name or plan…"
            style={{ maxWidth: 340, padding: "8px 12px", borderRadius: 8, border: "1px solid var(--border)", fontSize: "0.85rem", width: "100%" }}
          />
        </div>

        {error && (
          <div style={{ background: "#fff1f2", border: "1px solid #fecaca", borderRadius: 10, padding: "14px 16px", marginBottom: 14, fontSize: "0.83rem", color: "#dc2626" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: 40, color: "var(--muted)" }}>Loading users…</div>
        ) : (
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, overflow: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ background: "#1e293b", color: "#fff" }}>
                  {["#", "Email", "Name", "Provider", "Plan", "Status", "Expires", "Joined", "Last Sign In", "Assign Plan"].map(h => (
                    <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontWeight: 600, fontSize: "0.78rem", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={10} style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}>No users found.</td></tr>
                )}
                {filtered.map((u, i) => {
                  const plan      = u.plan;
                  const planId    = plan?.plan_id || "starter";
                  const pm        = PLAN_META[planId] || PLAN_META.starter;
                  const isExpired = plan && (plan.status === "expired" || (plan.expires_at && new Date(plan.expires_at) < new Date()));
                  const statusKey = !plan ? "noplan" : isExpired ? "expired" : plan.status;
                  const sm        = STATUS_META[statusKey] || STATUS_META.noplan;
                  const dl        = plan?.expires_at ? Math.ceil((new Date(plan.expires_at) - new Date()) / (1000 * 60 * 60 * 24)) : null;
                  const isBusy    = assigning === u.id;

                  return (
                    <tr key={u.id} style={{ borderTop: "1px solid var(--border)", background: i % 2 === 0 ? "transparent" : "var(--surface2,#fafafa)" }}>
                      <td style={{ padding: "10px 14px", color: "var(--muted)" }}>{i + 1}</td>
                      <td style={{ padding: "10px 14px", fontWeight: 600 }}>{u.email}</td>
                      <td style={{ padding: "10px 14px", color: "var(--text2)" }}>{u.display_name || "—"}</td>
                      <td style={{ padding: "10px 14px", color: "var(--muted)", textTransform: "capitalize" }}>{u.provider}</td>
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{ background: pm.bg, color: pm.color, borderRadius: 6, padding: "2px 10px", fontWeight: 700, fontSize: "0.75rem" }}>{pm.label}</span>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{ background: sm.bg, color: sm.color, borderRadius: 6, padding: "2px 10px", fontWeight: 600, fontSize: "0.75rem" }}>{sm.label}</span>
                      </td>
                      <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                        {plan?.expires_at ? (
                          <span style={{ color: isExpired ? "#dc2626" : dl !== null && dl <= 5 ? "#f59e0b" : "var(--text2)" }}>
                            {fmt(plan.expires_at)}
                            {!isExpired && dl !== null && <span style={{ marginLeft: 5, fontSize: "0.7rem" }}>({dl}d left)</span>}
                          </span>
                        ) : "—"}
                      </td>
                      <td style={{ padding: "10px 14px", color: "var(--muted)", whiteSpace: "nowrap" }}>{fmt(u.created_at)}</td>
                      <td style={{ padding: "10px 14px", color: "var(--muted)", whiteSpace: "nowrap" }}>{fmt(u.last_sign_in)}</td>
                      <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                        <select
                          disabled={isBusy}
                          defaultValue=""
                          onChange={e => { if (e.target.value) assignPlan(u.id, e.target.value); e.target.value = ""; }}
                          style={{ fontSize: "0.75rem", padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", cursor: "pointer", opacity: isBusy ? 0.5 : 1 }}
                        >
                          <option value="" disabled>{isBusy ? "Saving…" : "Change…"}</option>
                          <option value="starter">Starter (Trial)</option>
                          <option value="growth">Growth — ₹299</option>
                          <option value="pro">Pro — ₹499</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
