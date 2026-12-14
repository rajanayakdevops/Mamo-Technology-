// ─────────────────────────────────────────────
// backend/middleware/auth.js
// Validates Supabase JWT from Authorization header
// and attaches the user to req.user
// ─────────────────────────────────────────────
import { supabase } from "../services/supabaseService.js";

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return res.status(401).json({ success: false, message: "Missing authorization token." });
  }

  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    return res.status(401).json({ success: false, message: "Invalid or expired token." });
  }

  req.user = user;
  next();
}
