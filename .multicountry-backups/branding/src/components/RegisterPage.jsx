import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function RegisterPage({ onRegister, onShowLogin, onGoogleLogin, loading, feedback }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    await onRegister(form);
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand">
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
            <img src="/assets/sbdlogo.png" alt="Smart Billing Desk" style={{ height: 52, width: "auto" }} />
          </div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Create account</h1>
          <p>Set up your invoice workspace</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Full name</span>
            <input value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} placeholder="Your name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))} placeholder="you@example.com" required />
          </label>
          <label className="field">
            <span>Password</span>
            <div style={{ position: "relative" }}>
              <input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))} placeholder="Create a password" required />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6b7280"
                }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          <label className="field">
            <span>Confirm password</span>
            <div style={{ position: "relative" }}>
              <input type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={(e) => setForm((c) => ({ ...c, confirmPassword: e.target.value }))} placeholder="Repeat your password" required />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6b7280"
                }}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          <button className="primary-button auth-submit" type="submit" disabled={loading}>
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        {feedback && <p className="auth-feedback">{feedback}</p>}

        <div className="auth-divider"><span>or</span></div>

        <button className="google-button" type="button" onClick={onGoogleLogin} disabled={loading}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.14 0 5.95 1.08 8.17 2.85l6.08-6.08C34.5 3.05 29.56 1 24 1 14.82 1 7.07 6.48 3.64 14.22l7.08 5.5C12.4 13.67 17.73 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.52 24.5c0-1.64-.15-3.22-.42-4.74H24v8.98h12.67c-.55 2.9-2.2 5.36-4.67 7.02l7.18 5.58C43.36 37.26 46.52 31.36 46.52 24.5z"/>
            <path fill="#FBBC05" d="M10.72 28.28A14.6 14.6 0 0 1 9.5 24c0-1.49.26-2.93.72-4.28l-7.08-5.5A23.94 23.94 0 0 0 0 24c0 3.87.93 7.53 2.56 10.76l8.16-6.48z"/>
            <path fill="#34A853" d="M24 47c5.56 0 10.22-1.84 13.63-5l-7.18-5.58c-1.84 1.23-4.2 1.96-6.45 1.96-6.27 0-11.6-4.17-13.28-9.82l-8.16 6.48C7.07 41.52 14.82 47 24 47z"/>
          </svg>
          Continue with Google
        </button>

        <div className="auth-switch">
          <p>Already have an account?{" "}
            <button className="auth-link" type="button" onClick={onShowLogin}>Sign in</button>
          </p>
        </div>
      </section>
    </main>
  );
}
