// ─────────────────────────────────────────────
// backend/services/googleDriveService.js
// Google Drive API service wrapper
// ─────────────────────────────────────────────
import { google } from "googleapis";
import { supabase } from "./supabaseService.js";
import { createAuthenticatedClient } from "../config/googleOAuth.js";

/**
 * Get Google Drive client for a user
 * Automatically handles token refresh if needed
 * @param {string} userId - Supabase user ID
 * @returns {Promise<{drive: Drive, oauth2Client: OAuth2Client}>}
 */
export async function getDriveClient(userId, companyId = 'default') {
  // Fetch user's Google tokens from database
  const { data: tokenData, error } = await supabase
    .from("google_drive_tokens")
    .select("*")
    .eq("user_id", userId)
    .eq("company_id", companyId)
    .maybeSingle();

  if (error || !tokenData) {
    throw Object.assign(
      new Error("Google Drive not connected. Please authenticate first."),
      { status: 401, code: "GOOGLE_NOT_CONNECTED" }
    );
  }

  const oauth2Client = createAuthenticatedClient(
    tokenData.access_token,
    tokenData.refresh_token
  );

  // Set up automatic token refresh
  oauth2Client.on("tokens", async (tokens) => {
    // Update tokens in database when they're refreshed
    const updates = {
      access_token: tokens.access_token,
      updated_at: new Date().toISOString(),
    };

    // Only update refresh_token if a new one was provided
    if (tokens.refresh_token) {
      updates.refresh_token = tokens.refresh_token;
    }

    if (tokens.expiry_date) {
      updates.token_expiry = new Date(tokens.expiry_date).toISOString();
    }

    await supabase
      .from("google_drive_tokens")
      .update(updates)
      .eq("user_id", userId)
      .eq("company_id", companyId);
  });

  const drive = google.drive({ version: "v3", auth: oauth2Client });

  return { drive, oauth2Client };
}

/**
 * Check if user has connected Google Drive
 * @param {string} userId
 * @param {string} companyId
 * @returns {Promise<boolean>}
 */
export async function isGoogleDriveConnected(userId, companyId = 'default') {
  const { data, error } = await supabase
    .from("google_drive_tokens")
    .select("id")
    .eq("user_id", userId)
    .eq("company_id", companyId)
    .maybeSingle();

  return !error && !!data;
}

/**
 * Store Google OAuth tokens for a user
 * @param {string} userId
 * @param {object} tokens - {access_token, refresh_token, expiry_date}
 * @param {string} email - User's Google email
 * @param {string} companyId - Company ID (defaults to 'default')
 * @returns {Promise<void>}
 */
export async function storeGoogleTokens(userId, tokens, email, companyId = 'default') {
  const tokenExpiry = tokens.expiry_date
    ? new Date(tokens.expiry_date).toISOString()
    : null;

  const { error } = await supabase
    .from("google_drive_tokens")
    .upsert(
      {
        user_id: userId,
        company_id: companyId,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        token_expiry: tokenExpiry,
        google_email: email,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,company_id" }
    );

  if (error) {
    throw Object.assign(
      new Error(`Failed to store Google tokens: ${error.message}`),
      { status: 500 }
    );
  }
}

/**
 * Revoke Google Drive access for a user
 * @param {string} userId
 * @param {string} companyId
 * @returns {Promise<void>}
 */
export async function revokeGoogleAccess(userId, companyId = 'default') {
  try {
    // Get current tokens
    const { data: tokenData } = await supabase
      .from("google_drive_tokens")
      .select("access_token")
      .eq("user_id", userId)
      .eq("company_id", companyId)
      .maybeSingle();

    // Revoke the token with Google
    if (tokenData?.access_token) {
      const oauth2Client = createAuthenticatedClient(tokenData.access_token, null);
      await oauth2Client.revokeCredentials();
    }
  } catch (err) {
    // Continue even if revocation fails (token might be expired)
    console.error("Token revocation error:", err.message);
  }

  // Delete tokens from database
  const { error } = await supabase
    .from("google_drive_tokens")
    .delete()
    .eq("user_id", userId)
    .eq("company_id", companyId);

  if (error) {
    throw Object.assign(
      new Error(`Failed to delete Google tokens: ${error.message}`),
      { status: 500 }
    );
  }
}

/**
 * Get user's Google account info
 * @param {string} userId
 * @param {string} companyId
 * @returns {Promise<{email: string, connected: boolean, connectedAt: string}>}
 */
export async function getGoogleAccountInfo(userId, companyId = 'default') {
  const { data, error } = await supabase
    .from("google_drive_tokens")
    .select("google_email, created_at")
    .eq("user_id", userId)
    .eq("company_id", companyId)
    .maybeSingle();

  if (error || !data) {
    return { connected: false, email: null, connectedAt: null };
  }

  return {
    connected: true,
    email: data.google_email,
    connectedAt: data.created_at,
  };
}
