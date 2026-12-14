-- ═══════════════════════════════════════════════════════════════
-- MIGRATION: Row Level Security (RLS) Policies
-- Run this ONCE in your Supabase SQL editor.
--
-- SECURITY: These policies ensure users can only access their own
-- data even if the anon key is used directly. The backend service
-- role bypasses RLS intentionally, but these policies provide
-- defense-in-depth for direct Supabase client access.
-- ═══════════════════════════════════════════════════════════════

-- ── Enable RLS on all user-data tables ───────────────────────────
ALTER TABLE invoices       ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_notes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_plans     ENABLE ROW LEVEL SECURITY;
ALTER TABLE google_drive_tokens ENABLE ROW LEVEL SECURITY;

-- ── invoices ─────────────────────────────────────────────────────
DROP POLICY IF EXISTS "invoices_select_own" ON invoices;
DROP POLICY IF EXISTS "invoices_insert_own" ON invoices;
DROP POLICY IF EXISTS "invoices_update_own" ON invoices;
DROP POLICY IF EXISTS "invoices_delete_own" ON invoices;

CREATE POLICY "invoices_select_own" ON invoices
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "invoices_insert_own" ON invoices
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "invoices_update_own" ON invoices
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "invoices_delete_own" ON invoices
  FOR DELETE USING (auth.uid() = user_id);

-- ── credit_notes ─────────────────────────────────────────────────
DROP POLICY IF EXISTS "credit_notes_select_own" ON credit_notes;
DROP POLICY IF EXISTS "credit_notes_insert_own" ON credit_notes;
DROP POLICY IF EXISTS "credit_notes_update_own" ON credit_notes;
DROP POLICY IF EXISTS "credit_notes_delete_own" ON credit_notes;

CREATE POLICY "credit_notes_select_own" ON credit_notes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "credit_notes_insert_own" ON credit_notes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "credit_notes_update_own" ON credit_notes
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "credit_notes_delete_own" ON credit_notes
  FOR DELETE USING (auth.uid() = user_id);

-- ── customers ────────────────────────────────────────────────────
DROP POLICY IF EXISTS "customers_select_own" ON customers;
DROP POLICY IF EXISTS "customers_insert_own" ON customers;
DROP POLICY IF EXISTS "customers_update_own" ON customers;
DROP POLICY IF EXISTS "customers_delete_own" ON customers;

CREATE POLICY "customers_select_own" ON customers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "customers_insert_own" ON customers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "customers_update_own" ON customers
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "customers_delete_own" ON customers
  FOR DELETE USING (auth.uid() = user_id);

-- ── user_settings ────────────────────────────────────────────────
DROP POLICY IF EXISTS "user_settings_select_own" ON user_settings;
DROP POLICY IF EXISTS "user_settings_insert_own" ON user_settings;
DROP POLICY IF EXISTS "user_settings_update_own" ON user_settings;
DROP POLICY IF EXISTS "user_settings_delete_own" ON user_settings;

CREATE POLICY "user_settings_select_own" ON user_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_settings_insert_own" ON user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_settings_update_own" ON user_settings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "user_settings_delete_own" ON user_settings
  FOR DELETE USING (auth.uid() = user_id);

-- ── user_plans ───────────────────────────────────────────────────
-- Users can read their own plan; only service role can write (via backend).
DROP POLICY IF EXISTS "user_plans_select_own" ON user_plans;

CREATE POLICY "user_plans_select_own" ON user_plans
  FOR SELECT USING (auth.uid() = user_id);

-- ── google_drive_tokens ──────────────────────────────────────────
-- Tokens are sensitive — only the service role (backend) should access them.
-- No direct client access allowed.
-- (No policies = no access for anon/authenticated roles via client)

-- ── Verify RLS is enabled ────────────────────────────────────────
SELECT
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('invoices','credit_notes','customers','user_settings','user_plans','google_drive_tokens')
ORDER BY tablename;
