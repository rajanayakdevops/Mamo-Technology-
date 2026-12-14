-- ═══════════════════════════════════════════════════════════════
-- MIGRATION: Projects & Milestone Invoicing
-- Run this ONCE in your Supabase SQL editor.
-- Safe: creates new table + adds nullable column to invoices.
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Create projects table ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id          TEXT PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id  TEXT,
  project_data JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_user_id    ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_company_id ON projects(company_id);
CREATE INDEX IF NOT EXISTS idx_projects_user_company ON projects(user_id, company_id);

-- ── 2. Add project_id to invoices ────────────────────────────────
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS project_id TEXT;

CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON invoices(project_id);

-- ── 3. Enable Row Level Security on projects ─────────────────────
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- ── 4. RLS Policies ──────────────────────────────────────────────
-- Users can only see/modify their own projects
CREATE POLICY IF NOT EXISTS "projects_select_own"
  ON projects FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "projects_insert_own"
  ON projects FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "projects_update_own"
  ON projects FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "projects_delete_own"
  ON projects FOR DELETE
  USING (auth.uid() = user_id);

-- ── 5. Auto-update updated_at ────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS projects_updated_at ON projects;
CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
