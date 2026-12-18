// ─────────────────────────────────────────────
// auth.js — Supabase Auth (email/password)
// Replaces the old localStorage-based JWT auth
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";
import { clearUserIdCache, primeUserIdCache } from "./api";

/**
 * Register a new user with Supabase Auth.
 * Supabase automatically handles password hashing and session management.
 */
export async function registerUser({ name, email, password }) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { name: name.trim() }, // stored in auth.users raw_user_meta_data
    },
  });

  if (error) throw new Error(error.message);

  return { id: data.user?.id, name: name.trim(), email: email.trim().toLowerCase() };
}

/**
 * Sign in with email + password.
 * Supabase persists the session in localStorage automatically.
 */
export async function loginUser({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) throw new Error(error.message);

  const user = {
    id: data.user.id,
    name: data.user.user_metadata?.name || data.user.email,
    email: data.user.email,
  };

  return { user };
}

/**
 * Returns the currently authenticated user from the active Supabase session,
 * or null if no session exists.
 */
export async function getAuthenticatedUser() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;

  primeUserIdCache(session.user.id);

  return {
    id: session.user.id,
    name: session.user.user_metadata?.name || session.user.email,
    email: session.user.email,
  };
}

export async function logoutUser() {
  await supabase.auth.signOut();
  // Clear the userId cache so the next login gets a fresh session
  clearUserIdCache();
  // Clear non-sensitive UI preference — safe to store, safe to clear on logout
  try { localStorage.removeItem("activeProfileId"); } catch {}
}

export async function sendPasswordResetEmail(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: `${window.location.origin}/reset-password` }
  );
  if (error) throw new Error(error.message);
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export async function loginWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/dashboard`,
      queryParams: {
        // Force account picker every time so users can switch Google accounts
        prompt: "select_account",
      },
    },
  });
  if (error) throw new Error(error.message);
}
