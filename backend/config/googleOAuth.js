// ─────────────────────────────────────────────
// backend/config/googleOAuth.js
// Google OAuth 2.0 configuration
//
// Environment (read lazily, so import order vs dotenv.config() never matters):
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET      (required)
//   GOOGLE_REDIRECT_URI   optional — fixed callback URL registered in Google Cloud.
//                         If unset, the callback is derived from the app's origin:
//                         <origin>/api/auth/google/callback
//   OAUTH_STATE_SECRET    optional — HMAC key for the OAuth state (falls back to
//                         GOOGLE_CLIENT_SECRET)
// ─────────────────────────────────────────────
import crypto from "node:crypto";
import { google } from "googleapis";

// Scopes required for Google Drive access
const SCOPES = [
  "https://www.googleapis.com/auth/drive.file", // Only files created by this app
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

const STATE_TTL_MS = 15 * 60 * 1000;

function env(name) {
  return (process.env[name] || "").trim();
}

export function isGoogleConfigured() {
  return Boolean(env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET"));
}

/** Callback URL: explicit env value, else derived from the app origin. */
export function resolveRedirectUri(origin) {
  const fixed = env("GOOGLE_REDIRECT_URI");
  if (fixed) return fixed;
  if (!origin) throw new Error("Cannot determine the Google OAuth redirect URI (set GOOGLE_REDIRECT_URI).");
  return `${origin.replace(/\/$/, "")}/api/auth/google/callback`;
}

/**
 * Create a new OAuth2 client with credentials
 * @param {string} [redirectUri]
 */
export function createOAuth2Client(redirectUri) {
  if (!isGoogleConfigured()) {
    throw Object.assign(new Error("Google Drive is not configured on the server (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)."),
      { status: 503, code: "GOOGLE_NOT_CONFIGURED" });
  }
  return new google.auth.OAuth2(env("GOOGLE_CLIENT_ID"), env("GOOGLE_CLIENT_SECRET"), redirectUri || env("GOOGLE_REDIRECT_URI") || undefined);
}

// ── Signed OAuth state ──────────────────────────────────────────
// The state carries the Supabase user id. It MUST be signed: otherwise anyone
// could forge a state for another user and attach their own Google Drive to
// that user's account.
function stateKey() {
  return env("OAUTH_STATE_SECRET") || env("GOOGLE_CLIENT_SECRET");
}

export function signState(payload) {
  const body = Buffer.from(JSON.stringify({
    ...payload,
    exp: Date.now() + STATE_TTL_MS,
    nonce: crypto.randomBytes(8).toString("hex"),
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", stateKey()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/** @returns {object|null} payload when the signature is valid and not expired */
export function verifyState(state) {
  if (typeof state !== "string" || !state.includes(".")) return null;
  const [body, sig] = state.split(".");
  const expected = crypto.createHmac("sha256", stateKey()).update(body).digest("base64url");
  const a = Buffer.from(sig || "");
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Generate authorization URL for OAuth flow
 * @param {string} state       signed state (see signState)
 * @param {string} redirectUri callback URL registered in Google Cloud
 */
export function getAuthUrl(state, redirectUri) {
  return createOAuth2Client(redirectUri).generateAuthUrl({
    access_type: "offline", // Required to get refresh token
    scope: SCOPES,
    state,
    prompt: "consent",      // Force consent so a refresh token is always returned
    include_granted_scopes: true,
  });
}

/** Exchange authorization code for tokens (redirectUri must match the one used for the URL). */
export async function getTokensFromCode(code, redirectUri) {
  const { tokens } = await createOAuth2Client(redirectUri).getToken(code);
  return tokens;
}

/** Create an authenticated OAuth2 client with stored tokens. */
export function createAuthenticatedClient(accessToken, refreshToken) {
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken, refresh_token: refreshToken });
  return oauth2Client;
}

export { SCOPES };
