-- ─────────────────────────────────────────────
-- migration_notifications.sql
--
-- Creates the notifications table and
-- user_notification_preferences table for Phase 5.
--
-- Run this in your Supabase SQL editor.
-- Safe to re-run (uses IF NOT EXISTS / OR REPLACE).
--
-- NOTE on company_id:
--   This project stores company profiles as JSON inside user_settings,
--   not as a separate table. company_id is therefore TEXT (matching
--   invoices, customers, expenses, etc.) — no FK constraint.
-- ─────────────────────────────────────────────

-- ── 1. notifications ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id  TEXT,                          -- matches TEXT company_id on all other tables
  type        TEXT        NOT NULL DEFAULT 'info'
                CHECK (type IN ('success', 'error', 'warning', 'info')),
  title       TEXT        NOT NULL,
  message     TEXT        NOT NULL,
  data        JSONB,
  is_read     BOOLEAN     NOT NULL DEFAULT FALSE,
  read_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for the most common access patterns
CREATE INDEX IF NOT EXISTS idx_notifications_user_id    ON notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_company_id ON notifications (company_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread     ON notifications (user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications (created_at DESC);

-- ── 2. user_notification_preferences ─────────────────────────────
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  user_id              UUID     PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email_enabled        BOOLEAN  NOT NULL DEFAULT TRUE,
  browser_enabled      BOOLEAN  NOT NULL DEFAULT TRUE,
  expense_submissions  BOOLEAN  NOT NULL DEFAULT TRUE,
  expense_approvals    BOOLEAN  NOT NULL DEFAULT TRUE,
  budget_alerts        BOOLEAN  NOT NULL DEFAULT TRUE,
  payment_updates      BOOLEAN  NOT NULL DEFAULT TRUE,
  weekly_summaries     BOOLEAN  NOT NULL DEFAULT TRUE,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 3. Row Level Security ─────────────────────────────────────────
ALTER TABLE notifications                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notification_preferences ENABLE ROW LEVEL SECURITY;

-- notifications: users can only read/update/delete their own rows
DROP POLICY IF EXISTS "notifications_select_own"  ON notifications;
DROP POLICY IF EXISTS "notifications_update_own"  ON notifications;
DROP POLICY IF EXISTS "notifications_delete_own"  ON notifications;
DROP POLICY IF EXISTS "notifications_insert_own"  ON notifications;

CREATE POLICY "notifications_select_own" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "notifications_update_own" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "notifications_delete_own" ON notifications
  FOR DELETE USING (auth.uid() = user_id);

-- The backend uses the service role key which bypasses RLS,
-- so this INSERT policy covers direct Supabase client inserts only.
CREATE POLICY "notifications_insert_own" ON notifications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- user_notification_preferences: each user manages their own row
DROP POLICY IF EXISTS "prefs_select_own" ON user_notification_preferences;
DROP POLICY IF EXISTS "prefs_insert_own" ON user_notification_preferences;
DROP POLICY IF EXISTS "prefs_update_own" ON user_notification_preferences;

CREATE POLICY "prefs_select_own" ON user_notification_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "prefs_insert_own" ON user_notification_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "prefs_update_own" ON user_notification_preferences
  FOR UPDATE USING (auth.uid() = user_id);

-- ── 4. Enable Realtime ────────────────────────────────────────────
-- Adds the table to the realtime publication so the frontend
-- notificationService Supabase channel receives live INSERT events.
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ── 5. Verification ───────────────────────────────────────────────
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('notifications', 'user_notification_preferences')
ORDER BY table_name;
