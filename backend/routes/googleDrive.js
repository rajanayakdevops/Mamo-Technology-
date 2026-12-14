// ─────────────────────────────────────────────
// backend/routes/googleDrive.js
// Google Drive OAuth and backup routes (mounted at /api)
// GET    /api/auth/google              - Get consent URL (requires auth)
// GET    /api/auth/google/callback     - OAuth callback (public; identity from signed state)
// GET    /api/google-drive/status      - Connection status (requires auth)
// DELETE /api/google-drive/disconnect  - Disconnect Drive (requires auth)
// POST   /api/google-drive/upload      - Upload / replace a backup file (requires auth)
// GET    /api/google-drive/folder      - Link to the company backup folder (requires auth)
// All requests may send X-Company-ID to use that company's connection.
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  initiateGoogleAuth,
  handleGoogleCallback,
  getConnectionStatus,
  disconnectGoogleDrive,
  uploadToDrive,
  getBackupFolder,
} from "../controllers/googleDriveController.js";

const router = Router();

// ── OAuth Routes ──────────────────────────────────────────────────
router.get("/auth/google", requireAuth, initiateGoogleAuth);
router.get("/auth/google/callback", handleGoogleCallback);

// ── Drive routes ──────────────────────────────────────────────────
router.get("/google-drive/status", requireAuth, getConnectionStatus);
router.delete("/google-drive/disconnect", requireAuth, disconnectGoogleDrive);
router.post("/google-drive/upload", requireAuth, uploadToDrive);
router.get("/google-drive/folder", requireAuth, getBackupFolder);

// EXISTING BEHAVIOUR, kept deliberately: because this router is mounted at "/api",
// this catch-all makes every /api route registered after it in server.js require a
// Supabase login (including /api/contact and /api/rest/v1/employee-auth).
// Changing it would alter those routes' security, so it is left as it was —
// with ONE deliberate exception: the public website contact form (/api/contact)
// is skipped (next("router")), because visitors are never logged in. That route
// validates its own input and is rate-limited by emailLimiter in server.js.
const PUBLIC_PATHS = new Set(["/contact"]);
router.use((req, res, next) => (PUBLIC_PATHS.has(req.path) ? next("router") : requireAuth(req, res, next)));

export default router;
