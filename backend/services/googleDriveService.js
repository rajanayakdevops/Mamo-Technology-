// ─────────────────────────────────────────────
// backend/services/googleDriveService.js
// Google Drive API service wrapper
//
// Connections are stored per (user_id, company_id) in google_drive_tokens.
// Connections made before company scoping were stored as company_id='default';
// a company without its own connection falls back to that one, so existing
// connections keep working.
// ─────────────────────────────────────────────
import { Readable } from "node:stream";
import { google } from "googleapis";
import { supabase } from "./supabaseService.js";
import { createAuthenticatedClient } from "../config/googleOAuth.js";

export const ROOT_FOLDER_NAME = "SmartBillingDesk";
const FOLDER_MIME = "application/vnd.google-apps.folder";

async function fetchTokenRow(userId, companyId, columns = "*") {
  const { data, error } = await supabase
    .from("google_drive_tokens")
    .select(columns)
    .eq("user_id", userId)
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) return null;
  return data;
}

/**
 * Find the token row for a company, falling back to the legacy 'default' row.
 * @returns {Promise<{row: object, companyId: string}|null>}
 */
export async function resolveTokenRow(userId, companyId = "default", columns = "*") {
  const own = await fetchTokenRow(userId, companyId, columns);
  if (own) return { row: own, companyId };
  if (companyId !== "default") {
    const legacy = await fetchTokenRow(userId, "default", columns);
    if (legacy) return { row: legacy, companyId: "default" };
  }
  return null;
}

/**
 * Get Google Drive client for a user/company
 * Automatically persists refreshed tokens.
 */
export async function getDriveClient(userId, companyId = "default") {
  const resolved = await resolveTokenRow(userId, companyId);
  if (!resolved) {
    throw Object.assign(new Error("Google Drive not connected. Please connect it in Settings."),
      { status: 403, code: "GOOGLE_NOT_CONNECTED" });
  }
  const { row: tokenData, companyId: tokenCompanyId } = resolved;
  const oauth2Client = createAuthenticatedClient(tokenData.access_token, tokenData.refresh_token);

  oauth2Client.on("tokens", async (tokens) => {
    const updates = { updated_at: new Date().toISOString() };
    if (tokens.access_token) updates.access_token = tokens.access_token;
    if (tokens.refresh_token) updates.refresh_token = tokens.refresh_token;
    if (tokens.expiry_date) updates.token_expiry = new Date(tokens.expiry_date).toISOString();
    await supabase.from("google_drive_tokens").update(updates)
      .eq("user_id", userId).eq("company_id", tokenCompanyId);
  });

  const drive = google.drive({ version: "v3", auth: oauth2Client });
  return { drive, oauth2Client, tokenCompanyId };
}

export async function isGoogleDriveConnected(userId, companyId = "default") {
  return Boolean(await resolveTokenRow(userId, companyId, "id"));
}

/** Store Google OAuth tokens for a user/company. */
export async function storeGoogleTokens(userId, tokens, email, companyId = "default") {
  const tokenExpiry = tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null;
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
    throw Object.assign(new Error(`Failed to store Google tokens: ${error.message}`), { status: 500 });
  }
}

/** Revoke Google Drive access for the connection this company uses. */
export async function revokeGoogleAccess(userId, companyId = "default") {
  const resolved = await resolveTokenRow(userId, companyId, "access_token, refresh_token");
  if (!resolved) return;
  try {
    const token = resolved.row.refresh_token || resolved.row.access_token;
    if (token) {
      const oauth2Client = createAuthenticatedClient(resolved.row.access_token, resolved.row.refresh_token);
      await oauth2Client.revokeToken(token);
    }
  } catch (err) {
    // Continue even if revocation fails (token might already be expired/revoked)
    console.error("Token revocation error:", err.message);
  }
  const { error } = await supabase.from("google_drive_tokens").delete()
    .eq("user_id", userId).eq("company_id", resolved.companyId);
  if (error) {
    throw Object.assign(new Error(`Failed to delete Google tokens: ${error.message}`), { status: 500 });
  }
}

/** Connection info for the Settings card. */
export async function getGoogleAccountInfo(userId, companyId = "default") {
  const resolved = await resolveTokenRow(userId, companyId, "google_email, created_at, updated_at");
  if (!resolved) return { connected: false, email: null, connectedAt: null, sharedConnection: false };
  return {
    connected: true,
    email: resolved.row.google_email,
    connectedAt: resolved.row.created_at || resolved.row.updated_at,
    // true when this company uses the older account-wide ("default") connection
    sharedConnection: resolved.companyId !== companyId,
  };
}

// ── Folders & uploads ───────────────────────────────────────────

const q = (s) => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
export const safeName = (s, fallback = "Untitled") =>
  (String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").replace(/\s+/g, " ").trim().slice(0, 120) || fallback);

/** Find or create a folder by name under a parent (only folders this app created are visible with drive.file). */
async function ensureFolder(drive, name, parentId) {
  const parentClause = parentId ? `'${q(parentId)}' in parents` : `'root' in parents`;
  const { data } = await drive.files.list({
    q: `mimeType='${FOLDER_MIME}' and name='${q(name)}' and ${parentClause} and trashed=false`,
    fields: "files(id, name)",
    spaces: "drive",
    pageSize: 1,
  });
  if (data.files?.length) return data.files[0].id;
  const { data: created } = await drive.files.create({
    requestBody: { name, mimeType: FOLDER_MIME, ...(parentId ? { parents: [parentId] } : {}) },
    fields: "id",
  });
  return created.id;
}

/** Ensure ROOT/<segments...> exists; returns the deepest folder id and its web link. */
export async function ensureFolderPath(drive, segments) {
  let parent = await ensureFolder(drive, ROOT_FOLDER_NAME, null);
  for (const seg of segments.map((s) => safeName(s)).filter(Boolean)) {
    parent = await ensureFolder(drive, seg, parent);
  }
  return parent;
}

/**
 * Upload (or replace) a file. A file previously uploaded for the same docId in
 * the same folder is updated in place, so re-saving an invoice never creates
 * duplicates in Drive.
 */
export async function uploadFileToDrive(drive, { folderSegments, fileName, mimeType, buffer, docId, description }) {
  const folderId = await ensureFolderPath(drive, folderSegments);
  const name = safeName(fileName, "document.pdf");
  let existingId = null;
  if (docId) {
    const { data } = await drive.files.list({
      q: `'${q(folderId)}' in parents and trashed=false and appProperties has { key='sbdDocId' and value='${q(docId)}' }`,
      fields: "files(id)",
      spaces: "drive",
      pageSize: 1,
    });
    existingId = data.files?.[0]?.id || null;
  }
  const media = { mimeType, body: Readable.from(buffer) };
  const fields = "id, name, webViewLink, modifiedTime, size";
  if (existingId) {
    const { data } = await drive.files.update({ fileId: existingId, requestBody: { name, description }, media, fields });
    return { ...data, updated: true, folderId };
  }
  const { data } = await drive.files.create({
    requestBody: { name, parents: [folderId], description, ...(docId ? { appProperties: { sbdDocId: String(docId).slice(0, 100) } } : {}) },
    media,
    fields,
  });
  return { ...data, updated: false, folderId };
}

/** Web link to the company's root backup folder (creates it if needed). */
export async function getCompanyFolderLink(drive, companyName) {
  const id = await ensureFolderPath(drive, [companyName]);
  return `https://drive.google.com/drive/folders/${id}`;
}
