import { useState } from "react";
import { Building2 } from "lucide-react";

export default function ResetPasswordPage({ onReset, loading, feedback }) {
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [localError, setLocalError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError("");
    if (form.password !== form.confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }
    if (form.password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }
    await onReset(form.password);
  }

  const isSuccess = feedback && feedback.toLowerCase().includes("updated");

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, background: "#6366f1", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
              <Building2 size={20} />
            </div>
            <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "#111827" }}>Smart Billing Desk</span>
          </div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Set new password</h1>
          <p>Choose a strong password for your account</p>
        </div>

        {!isSuccess ? (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="field">
              <span>New password</span>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))}
                placeholder="Enter new password"
                required
              />
            </label>
            <label className="field">
              <span>Confirm password</span>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm((c) => ({ ...c, confirmPassword: e.target.value }))}
                placeholder="Repeat new password"
                required
              />
            </label>
            <button className="primary-button auth-submit" type="submit" disabled={loading}>
              {loading ? "Updating…" : "Update Password"}
            </button>
          </form>
        ) : (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>✅</div>
            <p style={{ fontWeight: 600, color: "var(--text)", marginBottom: 6 }}>Password updated</p>
            <p style={{ fontSize: "0.875rem", color: "var(--muted)" }}>You can now sign in with your new password.</p>
          </div>
        )}

        {(localError || (feedback && !isSuccess)) && (
          <p className="auth-feedback">{localError || feedback}</p>
        )}
      </section>
    </main>
  );
}
