-- ═══════════════════════════════════════════════════════════════
-- MIGRATION: Company-Scoped Workspace
-- Run this ONCE in your Supabase SQL editor.
-- Safe: adds nullable columns, zero data loss.
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Add company_id to invoices ────────────────────────────────
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS company_id TEXT;

CREATE INDEX IF NOT EXISTS idx_invoices_company_id ON invoices(company_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user_company ON invoices(user_id, company_id);

-- ── 2. Add company_id to credit_notes ────────────────────────────
ALTER TABLE credit_notes
  ADD COLUMN IF NOT EXISTS company_id TEXT;

CREATE INDEX IF NOT EXISTS idx_credit_notes_company_id ON credit_notes(company_id);
CREATE INDEX IF NOT EXISTS idx_credit_notes_user_company ON credit_notes(user_id, company_id);

-- ── 3. Add company_id to customers ───────────────────────────────
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS company_id TEXT;

CREATE INDEX IF NOT EXISTS idx_customers_company_id ON customers(company_id);
CREATE INDEX IF NOT EXISTS idx_customers_user_company ON customers(user_id, company_id);

-- ── 4. Backfill: assign existing records to the user's first company profile ──
-- This reads the company_profiles_list from user_settings and assigns
-- the first profile's id as company_id for all existing unscoped records.
-- Existing data is preserved — just tagged with the default company.

DO $$
DECLARE
  rec RECORD;
  first_company_id TEXT;
BEGIN
  FOR rec IN
    SELECT DISTINCT user_id FROM invoices WHERE company_id IS NULL
  LOOP
    -- Get the first company profile id for this user
    SELECT value->0->>'id'
      INTO first_company_id
      FROM user_settings
     WHERE user_id = rec.user_id
       AND key = 'company_profiles_list'
     LIMIT 1;

    IF first_company_id IS NOT NULL THEN
      UPDATE invoices
         SET company_id = first_company_id
       WHERE user_id = rec.user_id
         AND company_id IS NULL;

      UPDATE credit_notes
         SET company_id = first_company_id
       WHERE user_id = rec.user_id
         AND company_id IS NULL;

      UPDATE customers
         SET company_id = first_company_id
       WHERE user_id = rec.user_id
         AND company_id IS NULL;
    END IF;
  END LOOP;
END $$;

-- ── 5. Verify ─────────────────────────────────────────────────────
SELECT 'invoices' AS tbl, COUNT(*) AS total, COUNT(company_id) AS with_company FROM invoices
UNION ALL
SELECT 'credit_notes', COUNT(*), COUNT(company_id) FROM credit_notes
UNION ALL
SELECT 'customers', COUNT(*), COUNT(company_id) FROM customers;
