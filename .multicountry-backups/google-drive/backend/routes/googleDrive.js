// ─────────────────────────────────────────────
// backend/routes/googleDrive.js
// Google Drive OAuth and file operations routes
// GET    /api/auth/google              - Initiate OAuth (requires auth)
// GET    /api/auth/google/callback     - OAuth callback (public)
// GET    /api/google-drive/status      - Get connection status (requires auth)
// DELETE /api/google-drive/disconnect  - Disconnect Drive (requires auth)
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  initiateGoogleAuth,
  handleGoogleCallback,
  getConnectionStatus,
  disconnectGoogleDrive,
} from "../controllers/googleDriveController.js";

const router = Router();

// ── OAuth Routes ──────────────────────────────────────────────────
// Initiate OAuth flow (requires Supabase auth)
router.get("/auth/google", requireAuth, initiateGoogleAuth);

// OAuth callback (public - no auth required)
// Google redirects here after user authorizes
router.get("/auth/google/callback", handleGoogleCallback);

// ── Drive Management Routes ───────────────────────────────────────
// All routes below require authentication
router.use(requireAuth);

// Get connection status
router.get("/google-drive/status", getConnectionStatus);

// Disconnect Google Drive
router.delete("/google-drive/disconnect", disconnectGoogleDrive);

export default router;
