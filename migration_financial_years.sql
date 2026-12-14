-- ═══════════════════════════════════════════════════════════════
-- MIGRATION: Financial Year Management System
-- Run this ONCE in your Supabase SQL editor.
-- Safe: creates new tables, adds nullable columns, zero data loss.
-- Includes rollback support and duplicate prevention.
-- ═══════════════════════════════════════════════════════════════

-- ── ROLLBACK SUPPORT ─────────────────────────────────────────────
-- To rollback, run:
--   DROP TABLE IF EXISTS financial_year_audit_logs CASCADE;
--   DROP TABLE IF EXISTS financial_years CASCADE;
--   ALTER TABLE invoices DROP COLUMN IF EXISTS financial_year_id;
--   ALTER TABLE credit_notes DROP COLUMN IF EXISTS financial_year_id;
--   ALTER TABLE customers DROP COLUMN IF EXISTS financial_year_id;
-- ─────────────────────────────────────────────────────────────────

BEGIN;

-- ── 1. Create financial_years table ──────────────────────────────
-- NOTE: Only user_id uses a FK to auth.users.
-- created_by / closed_by / reopened_by are stored as plain UUIDs
-- to avoid FK validation issues inside PL/pgSQL DO blocks.
CREATE TABLE IF NOT EXISTS financial_years (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id    TEXT,
  title         TEXT NOT NULL,                    -- e.g. "FY 2025-26"
  start_date    DATE NOT NULL,                    -- e.g. 2025-04-01
  end_date      DATE NOT NULL,                    -- e.g. 2026-03-31
  is_active     BOOLEAN NOT NULL DEFAULT FALSE,
  is_closed     BOOLEAN NOT NULL DEFAULT FALSE,
  closed_at     TIMESTAMPTZ,
  closed_by     UUID,                             -- plain UUID, no FK
  created_by    UUID,                             -- plain UUID, no FK
  reopened_at   TIMESTAMPTZ,
  reopened_by   UUID,                             -- plain UUID, no FK
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Prevent duplicate FY titles per user+company
  CONSTRAINT financial_years_unique_title
    UNIQUE NULLS NOT DISTINCT (user_id, company_id, title),

  -- Validate date range
  CONSTRAINT financial_years_valid_dates
    CHECK (end_date > start_date)
);

-- ── 2. Indexes ────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_fy_user_id        ON financial_years(user_id);
CREATE INDEX IF NOT EXISTS idx_fy_company_id     ON financial_years(company_id);
CREATE INDEX IF NOT EXISTS idx_fy_user_company   ON financial_years(user_id, company_id);
CREATE INDEX IF NOT EXISTS idx_fy_is_active      ON financial_years(user_id, company_id, is_active);
CREATE INDEX IF NOT EXISTS idx_fy_is_closed      ON financial_years(is_closed);

-- ── 3. Add financial_year_id to invoices ─────────────────────────
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS financial_year_id UUID;

CREATE INDEX IF NOT EXISTS idx_invoices_fy_id    ON invoices(financial_year_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user_fy  ON invoices(user_id, financial_year_id);

-- ── 4. Add financial_year_id to credit_notes ─────────────────────
ALTER TABLE credit_notes
  ADD COLUMN IF NOT EXISTS financial_year_id UUID;

CREATE INDEX IF NOT EXISTS idx_credit_notes_fy_id ON credit_notes(financial_year_id);

-- ── 5. Add financial_year_id to customers (informational) ────────
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS financial_year_id UUID;

-- ── 6. Audit log table ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS financial_year_audit_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  financial_year_id UUID NOT NULL,                -- no FK to avoid cascade issues
  user_id           UUID NOT NULL,                -- plain UUID, no FK
  action            TEXT NOT NULL,                -- 'created' | 'closed' | 'reopened' | 'activated'
  details           JSONB,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fy_audit_fy_id ON financial_year_audit_logs(financial_year_id);
CREATE INDEX IF NOT EXISTS idx_fy_audit_user  ON financial_year_audit_logs(user_id);

-- ── 7. Enable RLS ─────────────────────────────────────────────────
ALTER TABLE financial_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_year_audit_logs ENABLE ROW LEVEL SECURITY;

-- ── 8. RLS Policies for financial_years ──────────────────────────
DROP POLICY IF EXISTS "fy_select_own" ON financial_years;
DROP POLICY IF EXISTS "fy_insert_own" ON financial_years;
DROP POLICY IF EXISTS "fy_update_own" ON financial_years;
DROP POLICY IF EXISTS "fy_delete_own" ON financial_years;

CREATE POLICY "fy_select_own" ON financial_years
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "fy_insert_own" ON financial_years
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "fy_update_own" ON financial_years
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "fy_delete_own" ON financial_years
  FOR DELETE USING (auth.uid() = user_id);

-- ── 9. RLS Policies for audit logs ───────────────────────────────
DROP POLICY IF EXISTS "fy_audit_select_own" ON financial_year_audit_logs;
DROP POLICY IF EXISTS "fy_audit_insert_own" ON financial_year_audit_logs;

CREATE POLICY "fy_audit_select_own" ON financial_year_audit_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "fy_audit_insert_own" ON financial_year_audit_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ── 10. Auto-update updated_at trigger ───────────────────────────
CREATE OR REPLACE FUNCTION update_fy_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS fy_updated_at ON financial_years;
CREATE TRIGGER fy_updated_at
  BEFORE UPDATE ON financial_years
  FOR EACH ROW EXECUTE FUNCTION update_fy_updated_at();

-- ── 11. Enforce single active FY per user+company ─────────────────
CREATE OR REPLACE FUNCTION enforce_single_active_fy()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_active = TRUE THEN
    UPDATE financial_years
       SET is_active = FALSE, updated_at = NOW()
     WHERE user_id = NEW.user_id
       AND id != NEW.id
       AND is_active = TRUE
       AND (
         (company_id IS NULL AND NEW.company_id IS NULL)
         OR company_id = NEW.company_id
       );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS fy_single_active ON financial_years;
CREATE TRIGGER fy_single_active
  BEFORE INSERT OR UPDATE ON financial_years
  FOR EACH ROW EXECUTE FUNCTION enforce_single_active_fy();

-- ── 12. SAFE MIGRATION: Create current FY and attach existing data ─
-- Runs as a security definer function so it can read auth.users.
-- Idempotent — safe to run multiple times.
CREATE OR REPLACE FUNCTION _migrate_financial_years()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec           RECORD;
  fy_id         UUID;
  fy_title      TEXT;
  fy_start      DATE;
  fy_end        DATE;
  curr_month    INT;
  curr_year     INT;
  start_year    INT;
BEGIN
  curr_month := EXTRACT(MONTH FROM NOW());
  curr_year  := EXTRACT(YEAR FROM NOW());

  -- Indian FY: April to March
  IF curr_month >= 4 THEN
    start_year := curr_year;
  ELSE
    start_year := curr_year - 1;
  END IF;

  fy_title := 'FY ' || start_year || '-' || LPAD(CAST((start_year + 1) % 100 AS TEXT), 2, '0');
  fy_start := (start_year || '-04-01')::DATE;
  fy_end   := ((start_year + 1) || '-03-31')::DATE;

  -- ── A. Process each user who has invoices without a FY ──────────
  FOR rec IN
    SELECT DISTINCT i.user_id, i.company_id
      FROM invoices i
     WHERE i.financial_year_id IS NULL
       AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = i.user_id)
  LOOP
    -- Check if this FY already exists for this user+company
    SELECT id INTO fy_id
      FROM financial_years
     WHERE user_id = rec.user_id
       AND title   = fy_title
       AND (
         (company_id IS NULL AND rec.company_id IS NULL)
         OR company_id = rec.company_id
       )
     LIMIT 1;

    -- Create FY if it doesn't exist
    IF fy_id IS NULL THEN
      INSERT INTO financial_years (
        user_id, company_id, title, start_date, end_date,
        is_active, is_closed, created_by
      ) VALUES (
        rec.user_id, rec.company_id, fy_title, fy_start, fy_end,
        TRUE, FALSE, rec.user_id
      )
      RETURNING id INTO fy_id;
    END IF;

    -- Attach existing invoices to this FY
    UPDATE invoices
       SET financial_year_id = fy_id
     WHERE user_id = rec.user_id
       AND financial_year_id IS NULL
       AND (
         (company_id IS NULL AND rec.company_id IS NULL)
         OR company_id = rec.company_id
       );

    -- Attach existing credit_notes to this FY
    UPDATE credit_notes
       SET financial_year_id = fy_id
     WHERE user_id = rec.user_id
       AND financial_year_id IS NULL
       AND (
         (company_id IS NULL AND rec.company_id IS NULL)
         OR company_id = rec.company_id
       );
  END LOOP;

  -- ── B. Create FY for users who have NO invoices yet ─────────────
  FOR rec IN
    SELECT u.id AS user_id
      FROM auth.users u
     WHERE NOT EXISTS (
       SELECT 1 FROM financial_years fy WHERE fy.user_id = u.id
     )
  LOOP
    INSERT INTO financial_years (
      user_id, company_id, title, start_date, end_date,
      is_active, is_closed, created_by
    ) VALUES (
      rec.user_id, NULL, fy_title, fy_start, fy_end,
      TRUE, FALSE, rec.user_id
    )
    ON CONFLICT ON CONSTRAINT financial_years_unique_title DO NOTHING;
  END LOOP;

END;
$$;

-- Run the migration
SELECT _migrate_financial_years();

-- Clean up the helper function
DROP FUNCTION IF EXISTS _migrate_financial_years();

COMMIT;

-- ── 13. Verify ────────────────────────────────────────────────────
SELECT
  'financial_years'     AS table_name,
  COUNT(*)              AS total_rows,
  COUNT(*) FILTER (WHERE is_active)  AS active_count,
  COUNT(*) FILTER (WHERE is_closed)  AS closed_count
FROM financial_years
UNION ALL
SELECT 'invoices_with_fy',    COUNT(*), COUNT(financial_year_id), 0 FROM invoices
UNION ALL
SELECT 'credit_notes_with_fy', COUNT(*), COUNT(financial_year_id), 0 FROM credit_notes;
