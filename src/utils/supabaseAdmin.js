// ─────────────────────────────────────────────
// supabaseAdmin.js — Service role client
// Bypasses RLS — only use in admin-gated components
// ─────────────────────────────────────────────
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

export const supabaseAdmin = createClient(url, key, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    // Distinct storage key prevents "Multiple GoTrueClient instances" warning
    storageKey: "sb-admin-session",
  },
});
