import { useState } from "react";
import { Building2 } from "lucide-react";

export default function ForgotPasswordPage({ onSend, onBackToLogin, loading, feedback }) {
  const [email, setEmail] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    await onSend(email);
  }

  const isSuccess = feedback && feedback.toLowerCase().includes("sent");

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
          <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Forgot password</h1>
          <p>Enter your email and we'll send you a reset link</p>
        </div>

        {!isSuccess ? (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <button className="primary-button auth-submit" type="submit" disabled={loading}>
              {loading ? "Sending…" : "Send Reset Link"}
            </button>
          </form>
        ) : (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>📧</div>
            <p style={{ fontWeight: 600, color: "var(--text)", marginBottom: 6 }}>Check your inbox</p>
            <p style={{ fontSize: "0.875rem", color: "var(--muted)" }}>
              We sent a password reset link to <strong>{email}</strong>
            </p>
          </div>
        )}

        {feedback && !isSuccess && (
          <p className="auth-feedback">{feedback}</p>
        )}

        <div className="auth-switch">
          <p>
            <button className="auth-link" type="button" onClick={onBackToLogin}>
              ← Back to sign in
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
