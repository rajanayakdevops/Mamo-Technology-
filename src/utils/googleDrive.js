// ─────────────────────────────────────────────
// googleDrive.js — browser client for the Google Drive backup endpoints.
// Files go to:  SmartBillingDesk / <Company> / <Invoices|Credit Notes|…> / <Year>
// Re-uploading the same document replaces the earlier copy (matched by docId).
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";
import { blobToBase64, buildInvoicePdf } from "./invoice";

const statusCache = new Map(); // companyId -> { at, data }
const STATUS_TTL = 60_000;

async function authHeaders(companyId) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not signed in");
  return {
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
    "X-App-Origin": window.location.origin,
    ...(companyId ? { "X-Company-ID": companyId } : {}),
  };
}

async function driveFetch(path, { method = "GET", body, companyId } = {}) {
  const res = await fetch(path, { method, headers: await authHeaders(companyId), body: body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    const err = new Error(json?.message || (res.status === 502 || res.status === 504
      ? "Backend server is not reachable. Start it with “npm run dev”."
      : `Request failed (HTTP ${res.status})`));
    err.code = json?.code; err.status = res.status;
    throw err;
  }
  return json;
}

export async function getDriveStatus(companyId, { force = false } = {}) {
  const hit = statusCache.get(companyId);
  if (!force && hit && Date.now() - hit.at < STATUS_TTL) return hit.data;
  const json = await driveFetch("/api/google-drive/status", { companyId });
  statusCache.set(companyId, { at: Date.now(), data: json.data });
  return json.data;
}

export function clearDriveStatusCache() { statusCache.clear(); }

export async function getDriveAuthUrl(companyId) {
  const json = await driveFetch("/api/auth/google", { companyId });
  if (!json.authUrl) throw new Error("No authorization URL received");
  return json.authUrl;
}

export async function disconnectDrive(companyId) {
  await driveFetch("/api/google-drive/disconnect", { method: "DELETE", companyId });
  clearDriveStatusCache();
}

export async function getDriveFolderUrl(companyId, companyName) {
  const json = await driveFetch(`/api/google-drive/folder?company=${encodeURIComponent(companyName || "My Company")}`, { companyId });
  return json.data.url;
}

const clean = (s, fb) => (String(s || "").replace(/[\\/:*?"<>|]+/g, "-").trim() || fb);

/** Upload a Blob. Returns { id, name, webViewLink, updated }. */
export async function uploadBlobToDrive({ blob, fileName, docId, folder = [], companyId, mimeType = "application/pdf", description = "" }) {
  const base64 = await blobToBase64(blob);
  const json = await driveFetch("/api/google-drive/upload", {
    method: "POST", companyId,
    body: { fileName, base64, mimeType, docId, folder, description },
  });
  return json.data;
}

/**
 * Render a document element (the invoice preview) to PDF and back it up.
 * @param {HTMLElement} el
 * @param {{ doc, companyName, companyId, kind?: "Invoices"|"Credit Notes"|"Delivery Notes"|"E-Way Bills" }} meta
 */
export async function backupDocumentElement(el, { doc, companyName, companyId, kind = "Invoices", number }) {
  if (!el) throw new Error("Document preview is not ready");
  const { blob } = await buildInvoicePdf(el, null);
  return uploadBlobToDrive({ blob, companyId, ...backupMetaFor(doc, companyName, kind, number) });
}

/** File name, folder path and dedupe id used for a document backup. */
export function backupMetaFor(doc, companyName, kind = "Invoices", number) {
  const docNumber = number || doc?.invoiceNumber || doc?.creditNoteNumber || doc?.id || "document";
  const date = doc?.invoiceDate || doc?.issueDate || new Date().toISOString().slice(0, 10);
  return {
    fileName: `${clean(docNumber, "document")}_${clean(companyName, "Company").replace(/\s+/g, "_")}.pdf`,
    docId: doc?.id || docNumber,
    folder: [clean(companyName, "My Company"), kind, String(date).slice(0, 4)],
    description: `Backed up by SmartBillingDesk on ${new Date().toISOString()}`,
  };
}

/** Human-friendly message for Drive errors. */
export function driveErrorMessage(err) {
  if (err?.code === "GOOGLE_NOT_CONNECTED") return "Google Drive is not connected. Connect it in Settings.";
  if (err?.code === "GOOGLE_TOKEN_EXPIRED") return "Google Drive access expired. Reconnect it in Settings.";
  if (err?.code === "GOOGLE_NOT_CONFIGURED") return "Google Drive is not configured on the server.";
  return err?.message || "Google Drive backup failed";
}
