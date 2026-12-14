// ─────────────────────────────────────────────
// Supabase client — single shared instance
// Uses VITE_ env vars (set in .env)
//
// SECURITY NOTE:
// - VITE_SUPABASE_ANON_KEY is intentionally public (safe by design).
//   It only grants access to data permitted by Row Level Security (RLS).
// - Auth sessions are persisted by Supabase in localStorage automatically.
//   This is the standard Supabase SPA pattern. Sensitive tokens (JWT) are
//   managed by the Supabase SDK — never store them manually in localStorage.
// - autoRefreshToken: true  — keeps the session alive silently
// - detectSessionInUrl: true — handles OAuth/magic-link redirects correctly
// ─────────────────────────────────────────────
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing Supabase env vars. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file."
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    // Let Supabase SDK manage session persistence (uses its own scoped localStorage key)
    persistSession: true,
    // Automatically refresh the JWT before it expires — no manual token management needed
    autoRefreshToken: true,
    // Detect and consume session tokens from URL hash (OAuth / magic-link flows)
    detectSessionInUrl: true,
  },
});
