// ─────────────────────────────────────────────
// src/components/GoogleDriveCard.jsx
// Google Drive connection + backup controls (per company workspace)
// ─────────────────────────────────────────────
import { useState, useEffect } from "react";
import { Cloud, CloudOff, Loader2, CheckCircle, AlertCircle, ExternalLink, UploadCloud, FolderOpen } from "lucide-react";
import { getDriveStatus, getDriveAuthUrl, disconnectDrive, getDriveFolderUrl, driveErrorMessage } from "../utils/googleDrive";

// Read OAuth result params once at load — the app's router rewrites the URL afterwards.
const INITIAL_PARAMS = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
let initialParamsConsumed = false;

const OAUTH_ERRORS = {
  access_denied: "You declined access to Google Drive.",
  auth_failed: "Google Drive could not be connected. Please try again.",
  invalid_state: "The connection request expired or was invalid. Please click Connect again.",
  missing_code: "Google did not return an authorization code. Please try again.",
  no_refresh_token: "Google did not grant offline access. Remove SmartBillingDesk from your Google Account’s third-party access, then connect again.",
  redirect_uri_mismatch: "The callback URL is not registered in Google Cloud Console (Authorized redirect URIs). See the setup notes.",
};

const btn = (bg, color, extra = {}) => ({
  width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 16px",
  background: bg, border: "1px solid transparent", borderRadius: 8, fontSize: "0.875rem", fontWeight: 600, color, cursor: "pointer", ...extra,
});

export default function GoogleDriveCard({
  companyId = "default", companyName = "", autoBackup = false, onAutoBackupChange, onBackupAll, documentCount = 0,
}) {
  const [status, setStatus] = useState({ connected: false, email: null, connectedAt: null, configured: true });
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [backup, setBackup] = useState(null); // { done, total, failed }

  useEffect(() => {
    if (!initialParamsConsumed) {
      initialParamsConsumed = true;
      if (INITIAL_PARAMS.get("google_connected") === "true") setNotice("Google Drive connected.");
      const e = INITIAL_PARAMS.get("google_error");
      if (e) setError(OAUTH_ERRORS[e] || `Google Drive could not be connected (${e}).`);
      if (INITIAL_PARAMS.has("google_connected") || e) window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => { loadStatus(true); }, [companyId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadStatus(force = false) {
    try {
      setLoading(true);
      setStatus(await getDriveStatus(companyId, { force }));
    } catch (err) {
      setError(driveErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleConnect() {
    try {
      setConnecting(true); setError(null);
      window.location.href = await getDriveAuthUrl(companyId);
    } catch (err) {
      setError(driveErrorMessage(err));
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    const shared = status.sharedConnection ? " This connection is shared by your other companies that have no Drive connection of their own." : "";
    if (!window.confirm(`Disconnect Google Drive? Invoices will no longer be backed up.${shared}`)) return;
    try {
      setDisconnecting(true); setError(null);
      await disconnectDrive(companyId);
      setStatus({ connected: false, email: null, connectedAt: null, configured: status.configured });
      onAutoBackupChange?.(false);
    } catch (err) {
      setError(driveErrorMessage(err));
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleOpenFolder() {
    try { window.open(await getDriveFolderUrl(companyId, companyName), "_blank", "noopener"); }
    catch (err) { setError(driveErrorMessage(err)); }
  }

  async function handleBackupAll() {
    if (!onBackupAll) return;
    setError(null); setNotice(null);
    setBackup({ done: 0, total: documentCount, failed: 0 });
    try {
      const result = await onBackupAll((done, total, failed) => setBackup({ done, total, failed }));
      setNotice(`Backed up ${result.ok} document${result.ok === 1 ? "" : "s"} to Google Drive${result.failed ? ` · ${result.failed} failed` : ""}.`);
      if (result.firstError) setError(result.firstError);
    } catch (err) {
      setError(driveErrorMessage(err));
    } finally {
      setBackup(null);
    }
  }

  if (loading) {
    return (
      <div className="settings-card">
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 16 }}>
          <Loader2 size={20} style={{ animation: "spin 1s linear infinite", color: "var(--muted)" }} />
          <span style={{ fontSize: "0.875rem", color: "var(--muted)" }}>Loading Google Drive status...</span>
        </div>
        <style>{"@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }"}</style>
      </div>
    );
  }

  return (
    <div className="settings-card">
      <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 20 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: "linear-gradient(135deg, #4285f4 0%, #34a853 100%)",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Cloud size={24} color="white" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 600, color: "var(--text)" }}>Google Drive Integration</h3>
          <p style={{ margin: "4px 0 0", fontSize: "0.875rem", color: "var(--muted)", lineHeight: 1.5 }}>
            Back up invoice PDFs to your Google Drive{companyName ? ` for ${companyName}` : ""}. Files are saved in
            <b> SmartBillingDesk / {companyName || "Company"} / Invoices / Year</b>.
          </p>
        </div>
      </div>

      {error && (
        <div style={{ display: "flex", gap: 10, padding: 12, background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, marginBottom: 16 }}>
          <AlertCircle size={18} style={{ color: "#dc2626", flexShrink: 0, marginTop: 1 }} />
          <p style={{ margin: 0, fontSize: "0.8125rem", color: "#b91c1c", lineHeight: 1.5 }}>{error}</p>
        </div>
      )}
      {notice && (
        <div style={{ display: "flex", gap: 10, padding: 12, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, marginBottom: 16 }}>
          <CheckCircle size={18} style={{ color: "#16a34a", flexShrink: 0, marginTop: 1 }} />
          <p style={{ margin: 0, fontSize: "0.8125rem", color: "#166534" }}>{notice}</p>
        </div>
      )}

      <div style={{ padding: 16, background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 10 }}>
        {!status.configured ? (
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)", lineHeight: 1.6 }}>
            Google Drive is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server environment.
          </p>
        ) : status.connected ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CheckCircle size={18} style={{ color: "#16a34a" }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: "0.875rem", fontWeight: 600, color: "#16a34a" }}>Connected</p>
                <p style={{ margin: "2px 0 0", fontSize: "0.8125rem", color: "var(--muted)" }}>
                  {autoBackup ? "Invoices are backed up automatically when you save or issue them." : "Automatic backup is off — use the buttons below or “Save to Drive” on an invoice."}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 12, borderTop: "1px solid var(--border)", fontSize: "0.8125rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--muted)" }}>Google Account:</span><b>{status.email}</b>
              </div>
              {status.connectedAt && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--muted)" }}>Connected:</span>
                  <span>{new Date(status.connectedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                </div>
              )}
              {status.sharedConnection && (
                <div style={{ color: "var(--muted)" }}>Using your account-wide connection. Connect again here to use a different Google account for this company.</div>
              )}
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={autoBackup} onChange={(e) => onAutoBackupChange?.(e.target.checked)} style={{ width: 16, height: 16 }} />
              <span style={{ fontSize: "0.85rem" }}><b>Automatic backup</b> — upload the PDF every time an invoice is saved or issued</span>
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button type="button" onClick={handleBackupAll} disabled={Boolean(backup) || !onBackupAll || documentCount === 0}
                style={btn("linear-gradient(135deg, #4285f4 0%, #34a853 100%)", "#fff", { opacity: backup || documentCount === 0 ? 0.7 : 1 })}>
                {backup ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Backing up {backup.done}/{backup.total}…</>
                  : <><UploadCloud size={16} /> Back up all invoices now ({documentCount})</>}
              </button>
              <button type="button" onClick={handleOpenFolder} style={btn("var(--surface)", "var(--text)", { border: "1px solid var(--border)" })}>
                <FolderOpen size={16} /> Open folder in Drive
              </button>
            </div>

            <button type="button" onClick={handleDisconnect} disabled={disconnecting}
              style={btn("#fef2f2", "#dc2626", { border: "1px solid #fecaca", opacity: disconnecting ? 0.6 : 1 })}>
              {disconnecting ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Disconnecting...</> : <><CloudOff size={16} /> Disconnect Google Drive</>}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--surface3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CloudOff size={18} style={{ color: "var(--muted)" }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: "0.875rem", fontWeight: 600, color: "var(--muted)" }}>Not Connected</p>
                <p style={{ margin: "2px 0 0", fontSize: "0.8125rem", color: "var(--muted)" }}>Connect to back up invoice PDFs</p>
              </div>
            </div>
            <button type="button" onClick={handleConnect} disabled={connecting}
              style={btn("linear-gradient(135deg, #4285f4 0%, #34a853 100%)", "#fff", { padding: "12px 16px", boxShadow: "0 2px 8px rgba(66,133,244,0.3)", opacity: connecting ? 0.7 : 1 })}>
              {connecting ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Connecting...</>
                : <><Cloud size={16} /> Connect Google Drive <ExternalLink size={14} style={{ opacity: 0.8 }} /></>}
            </button>
            <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--muted)", lineHeight: 1.5, textAlign: "center" }}>
              You'll be redirected to Google to authorize access. We only request permission to create and manage files created by this app.
            </p>
          </div>
        )}
      </div>

      <style>{"@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }"}</style>
    </div>
  );
}
