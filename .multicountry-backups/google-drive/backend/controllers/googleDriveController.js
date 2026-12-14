// ─────────────────────────────────────────────
// backend/controllers/googleDriveController.js
// Business logic for Google Drive OAuth and operations
// ─────────────────────────────────────────────
import { google } from "googleapis";
import { getAuthUrl, getTokensFromCode } from "../config/googleOAuth.js";
import {
  storeGoogleTokens,
  revokeGoogleAccess,
  getGoogleAccountInfo,
  isGoogleDriveConnected,
} from "../services/googleDriveService.js";

/**
 * Initiate Google OAuth flow
 * GET /api/auth/google
 */
export async function initiateGoogleAuth(req, res, next) {
  try {
    const userId = req.user.id;
    const companyId = req.headers["x-company-id"] || 'default';

    // Generate authorization URL with user ID and company ID in state
    const state = Buffer.from(JSON.stringify({ userId, companyId })).toString("base64");
    const authUrl = getAuthUrl(state);

    res.json({
      success: true,
      authUrl,
      message: "Redirect user to this URL to authorize Google Drive access.",
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handle Google OAuth callback
 * GET /api/auth/google/callback
 */
export async function handleGoogleCallback(req, res, next) {
  try {
    const { code, state, error: oauthError } = req.query;

    // Handle OAuth errors
    if (oauthError) {
      return res.redirect(
        `${process.env.APP_URL || "http://localhost:5173"}/settings?google_error=${encodeURIComponent(oauthError)}`
      );
    }

    if (!code || !state) {
      return res.status(400).json({
        success: false,
        message: "Missing authorization code or state parameter.",
      });
    }

    // Decode state to get user ID and company ID
    let userId, companyId;
    try {
      const decoded = JSON.parse(Buffer.from(state, "base64").toString());
      userId = decoded.userId;
      companyId = decoded.companyId || 'default';
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid state parameter.",
      });
    }

    // Exchange code for tokens
    const tokens = await getTokensFromCode(code);

    if (!tokens.refresh_token) {
      return res.status(400).json({
        success: false,
        message: "No refresh token received. User may have already authorized this app.",
      });
    }

    // Get user's Google email
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: userInfo } = await oauth2.userinfo.get();

    // Store tokens in database
    await storeGoogleTokens(userId, tokens, userInfo.email, companyId);

    // Redirect back to frontend with success
    res.redirect(
      `${process.env.APP_URL || "http://localhost:5173"}/settings?google_connected=true`
    );
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    res.redirect(
      `${process.env.APP_URL || "http://localhost:5173"}/settings?google_error=auth_failed`
    );
  }
}

/**
 * Get Google Drive connection status
 * GET /api/google-drive/status
 */
export async function getConnectionStatus(req, res, next) {
  try {
    const userId = req.user.id;
    const companyId = req.headers["x-company-id"] || 'default';
    const info = await getGoogleAccountInfo(userId, companyId);

    res.json({
      success: true,
      data: info,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Disconnect Google Drive
 * DELETE /api/google-drive/disconnect
 */
export async function disconnectGoogleDrive(req, res, next) {
  try {
    const userId = req.user.id;
    const companyId = req.headers["x-company-id"] || 'default';

    // Check if connected first
    const connected = await isGoogleDriveConnected(userId, companyId);
    if (!connected) {
      return res.status(404).json({
        success: false,
        message: "Google Drive is not connected.",
      });
    }

    // Revoke access and delete tokens
    await revokeGoogleAccess(userId, companyId);

    res.json({
      success: true,
      message: "Google Drive disconnected successfully.",
    });
  } catch (err) {
    next(err);
  }
}
