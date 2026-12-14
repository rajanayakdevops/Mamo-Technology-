// ─────────────────────────────────────────────
// backend/controllers/googleDriveController.js
// Google Drive OAuth and backup endpoints
// ─────────────────────────────────────────────
import { google } from "googleapis";
import {
  getAuthUrl, getTokensFromCode, signState, verifyState, resolveRedirectUri, isGoogleConfigured,
} from "../config/googleOAuth.js";
import {
  storeGoogleTokens, revokeGoogleAccess, getGoogleAccountInfo, isGoogleDriveConnected,
  getDriveClient, uploadFileToDrive, getCompanyFolderLink,
} from "../services/googleDriveService.js";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME = new Set(["application/pdf", "application/xml", "text/xml", "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/json"]);

// ── Where the browser is sent back to after Google ───────────────
function allowedOrigins() {
  const set = new Set([
    "https://www.smartbillingdesk.com",
    "https://smartbillingdesk.com",
    ...(process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean),
  ]);
  if (process.env.APP_URL) set.add(process.env.APP_URL.replace(/\/$/, ""));
  const dev = !process.env.NODE_ENV || ["development", "dev"].includes(process.env.NODE_ENV);
  if (dev) ["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://localhost:4000"].forEach((o) => set.add(o));
  return set;
}

/** Origin of the page that started the flow (validated against the allowlist). */
function requestOrigin(req) {
  const candidates = [req.headers["x-app-origin"], req.headers.origin];
  try { if (req.headers.referer) candidates.push(new URL(req.headers.referer).origin); } catch { /* ignore */ }
  const allowed = allowedOrigins();
  return candidates.find((o) => o && allowed.has(String(o).replace(/\/$/, ""))) || null;
}

function fallbackAppUrl() {
  return (process.env.APP_URL || "http://localhost:5173").replace(/\/$/, "");
}

function backToSettings(res, origin, params) {
  const base = origin && allowedOrigins().has(origin) ? origin : fallbackAppUrl();
  res.redirect(`${base}/settings?${new URLSearchParams(params).toString()}`);
}

const companyOf = (req) => String(req.headers["x-company-id"] || "default").slice(0, 200);

/**
 * GET /api/auth/google — returns the Google consent URL.
 */
export async function initiateGoogleAuth(req, res, next) {
  try {
    if (!isGoogleConfigured()) {
      return res.status(503).json({ success: false, code: "GOOGLE_NOT_CONFIGURED",
        message: "Google Drive is not configured on the server (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)." });
    }
    const origin = requestOrigin(req);
    const redirectUri = resolveRedirectUri(origin);
    const state = signState({ userId: req.user.id, companyId: companyOf(req), origin, redirectUri });
    res.json({ success: true, authUrl: getAuthUrl(state, redirectUri), redirectUri });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/google/callback — Google redirects here after consent.
 * Public route: identity comes only from the signed state.
 */
export async function handleGoogleCallback(req, res) {
  const { code, state, error: oauthError } = req.query;
  const payload = verifyState(state);
  const origin = payload?.origin || null;

  if (oauthError) return backToSettings(res, origin, { google_error: String(oauthError) });
  if (!payload) return backToSettings(res, null, { google_error: "invalid_state" });
  if (!code) return backToSettings(res, origin, { google_error: "missing_code" });

  try {
    const tokens = await getTokensFromCode(String(code), payload.redirectUri);
    if (!tokens.refresh_token) return backToSettings(res, origin, { google_error: "no_refresh_token" });

    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials(tokens);
    const { data: userInfo } = await google.oauth2({ version: "v2", auth: oauth2Client }).userinfo.get();

    await storeGoogleTokens(payload.userId, tokens, userInfo.email, payload.companyId || "default");
    return backToSettings(res, origin, { google_connected: "true" });
  } catch (err) {
    console.error("Google OAuth callback error:", err?.response?.data || err.message);
    const reason = /redirect_uri_mismatch/i.test(JSON.stringify(err?.response?.data || err.message)) ? "redirect_uri_mismatch" : "auth_failed";
    return backToSettings(res, origin, { google_error: reason });
  }
}

/** GET /api/google-drive/status */
export async function getConnectionStatus(req, res, next) {
  try {
    const info = await getGoogleAccountInfo(req.user.id, companyOf(req));
    res.json({ success: true, data: { ...info, configured: isGoogleConfigured() } });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/google-drive/disconnect */
export async function disconnectGoogleDrive(req, res, next) {
  try {
    const companyId = companyOf(req);
    if (!(await isGoogleDriveConnected(req.user.id, companyId))) {
      return res.status(404).json({ success: false, message: "Google Drive is not connected." });
    }
    await revokeGoogleAccess(req.user.id, companyId);
    res.json({ success: true, message: "Google Drive disconnected successfully." });
  } catch (err) {
    next(err);
  }
}

function driveErrorResponse(res, err) {
  const msg = err?.response?.data?.error_description || err?.response?.data?.error?.message || err.message || "";
  if (err.code === "GOOGLE_NOT_CONNECTED") return res.status(403).json({ success: false, code: err.code, message: err.message });
  if (/invalid_grant|expired or revoked|Token has been expired/i.test(msg)) {
    return res.status(401).json({ success: false, code: "GOOGLE_TOKEN_EXPIRED",
      message: "Google Drive access has expired or was revoked. Please reconnect Google Drive in Settings." });
  }
  if (/insufficient|scope/i.test(msg)) {
    return res.status(403).json({ success: false, code: "GOOGLE_SCOPE", message: "Google Drive permission is missing. Please reconnect." });
  }
  console.error("[Google Drive] error:", msg);
  return res.status(502).json({ success: false, code: "GOOGLE_DRIVE_ERROR", message: `Google Drive error: ${msg}` });
}

/**
 * POST /api/google-drive/upload
 * body: { fileName, base64 (data URL or raw), mimeType, docId, folder: string[], description }
 */
export async function uploadToDrive(req, res) {
  const { fileName, base64, mimeType = "application/pdf", docId, folder = [], description = "" } = req.body || {};
  if (!fileName || !base64) return res.status(422).json({ success: false, message: "fileName and base64 are required." });
  if (!ALLOWED_MIME.has(mimeType)) return res.status(422).json({ success: false, message: `Unsupported file type ${mimeType}` });
  const raw = String(base64).replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(raw, "base64");
  if (!buffer.length) return res.status(422).json({ success: false, message: "File is empty." });
  if (buffer.length > MAX_UPLOAD_BYTES) return res.status(413).json({ success: false, message: "File is larger than 15 MB." });
  if (mimeType === "application/pdf" && buffer.subarray(0, 4).toString() !== "%PDF") {
    return res.status(422).json({ success: false, message: "File is not a valid PDF." });
  }
  const segments = (Array.isArray(folder) ? folder : [folder]).map(String).filter(Boolean).slice(0, 5);
  try {
    const { drive } = await getDriveClient(req.user.id, companyOf(req));
    const file = await uploadFileToDrive(drive, {
      folderSegments: segments, fileName, mimeType, buffer, docId: docId ? String(docId) : null, description: String(description).slice(0, 500),
    });
    res.json({ success: true, data: file });
  } catch (err) {
    driveErrorResponse(res, err);
  }
}

/** GET /api/google-drive/folder?company=<name> — link to the company's backup folder */
export async function getBackupFolder(req, res) {
  try {
    const { drive } = await getDriveClient(req.user.id, companyOf(req));
    const url = await getCompanyFolderLink(drive, String(req.query.company || "My Company"));
    res.json({ success: true, data: { url } });
  } catch (err) {
    driveErrorResponse(res, err);
  }
}
