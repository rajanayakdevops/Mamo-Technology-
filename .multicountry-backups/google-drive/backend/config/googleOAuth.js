// ─────────────────────────────────────────────
// backend/config/googleOAuth.js
// Google OAuth 2.0 configuration
// ─────────────────────────────────────────────
import { google } from "googleapis";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || "http://localhost:4000/api/auth/google/callback";

// Scopes required for Google Drive access
const SCOPES = [
  "https://www.googleapis.com/auth/drive.file", // Create and manage files created by this app
  "https://www.googleapis.com/auth/userinfo.email", // Get user email
  "https://www.googleapis.com/auth/userinfo.profile", // Get user profile
];

/**
 * Create a new OAuth2 client with credentials
 * @returns {OAuth2Client}
 */
export function createOAuth2Client() {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment.");
  }

  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );
}

/**
 * Generate authorization URL for OAuth flow
 * @param {string} state - Base64-encoded state containing userId and companyId
 * @returns {string} Authorization URL
 */
export function getAuthUrl(state) {
  const oauth2Client = createOAuth2Client();

  return oauth2Client.generateAuthUrl({
    access_type: "offline", // Required to get refresh token
    scope: SCOPES,
    state,
    prompt: "consent", // Force consent screen to ensure refresh token is returned
  });
}

/**
 * Exchange authorization code for tokens
 * @param {string} code - Authorization code from callback
 * @returns {Promise<{access_token: string, refresh_token: string, expiry_date: number}>}
 */
export async function getTokensFromCode(code) {
  const oauth2Client = createOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

/**
 * Create an authenticated OAuth2 client with tokens
 * @param {string} accessToken
 * @param {string} refreshToken
 * @returns {OAuth2Client}
 */
export function createAuthenticatedClient(accessToken, refreshToken) {
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  return oauth2Client;
}

export { SCOPES };
