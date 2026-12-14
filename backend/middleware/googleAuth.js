// ─────────────────────────────────────────────
// backend/middleware/googleAuth.js
// Middleware to verify Google Drive connection
// and attach Drive client to request
// ─────────────────────────────────────────────
import { getDriveClient, isGoogleDriveConnected } from "../services/googleDriveService.js";

/**
 * Middleware to ensure user has connected Google Drive
 * Attaches drive client to req.driveClient
 * Use this on routes that require Drive access
 */
export async function requireGoogleDrive(req, res, next) {
  try {
    const userId = req.user.id;
    const companyId = req.headers["x-company-id"] || 'default';

    // Check if user has connected Google Drive
    const connected = await isGoogleDriveConnected(userId, companyId);
    if (!connected) {
      return res.status(403).json({
        success: false,
        message: "Google Drive not connected. Please connect your Google account first.",
        code: "GOOGLE_NOT_CONNECTED",
      });
    }

    // Get authenticated Drive client
    const { drive, oauth2Client } = await getDriveClient(userId, companyId);

    // Attach to request for use in route handlers
    req.driveClient = drive;
    req.oauth2Client = oauth2Client;

    next();
  } catch (err) {
    // Handle specific error codes
    if (err.code === "GOOGLE_NOT_CONNECTED") {
      return res.status(403).json({
        success: false,
        message: err.message,
        code: err.code,
      });
    }

    // Handle token refresh errors
    if (err.message?.includes("invalid_grant") || err.message?.includes("Token has been expired")) {
      return res.status(401).json({
        success: false,
        message: "Google Drive authorization expired. Please reconnect your account.",
        code: "GOOGLE_TOKEN_EXPIRED",
      });
    }

    next(err);
  }
}

/**
 * Optional middleware - attaches Drive client if connected, but doesn't require it
 * Use this for routes where Drive is optional
 */
export async function optionalGoogleDrive(req, res, next) {
  try {
    const userId = req.user.id;
    const companyId = req.headers["x-company-id"] || 'default';
    const connected = await isGoogleDriveConnected(userId, companyId);

    if (connected) {
      const { drive, oauth2Client } = await getDriveClient(userId, companyId);
      req.driveClient = drive;
      req.oauth2Client = oauth2Client;
      req.googleDriveConnected = true;
    } else {
      req.googleDriveConnected = false;
    }

    next();
  } catch (err) {
    // Don't fail the request if Drive client creation fails
    req.googleDriveConnected = false;
    next();
  }
}
