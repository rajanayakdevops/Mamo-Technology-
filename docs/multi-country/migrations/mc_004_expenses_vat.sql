-- ═══════════════════════════════════════════════════════════════
-- MIGRATION mc_004: UAE input-VAT fields on expenses
-- Run ONCE in the Supabase SQL editor, before UAE companies add expenses.
--
-- SAFE: adds nullable columns only. India expense rows are untouched
-- (the API only writes these columns for UAE companies).
--
-- ROLLBACK (only if no UAE expenses exist):
--   ALTER TABLE expenses
--     DROP COLUMN IF EXISTS supplier_trn, DROP COLUMN IF EXISTS tax_treatment,
--     DROP COLUMN IF EXISTS recoverable_pct, DROP COLUMN IF EXISTS recoverable_vat,
--     DROP COLUMN IF EXISTS non_recoverable_vat, DROP COLUMN IF EXISTS invoice_reference;
-- ═══════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS supplier_trn        TEXT,
  ADD COLUMN IF NOT EXISTS tax_treatment       TEXT,            -- S | Z | E | O | AE
  ADD COLUMN IF NOT EXISTS recoverable_pct     NUMERIC(5,2),    -- NULL = not yet classified (never assumed)
  ADD COLUMN IF NOT EXISTS recoverable_vat     NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS non_recoverable_vat NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS invoice_reference   TEXT;

COMMIT;

-- ── Check R6 from the audit: what type is expenses.company_id? ──
-- Company ids in this app are TEXT like 'profile-<uuid>' / 'default'.
-- If this returns 'uuid', expense inserts for those companies fail.
SELECT column_name, data_type FROM information_schema.columns
 WHERE table_name = 'expenses' AND column_name = 'company_id';
-- If it is 'uuid' and you confirm the fix is wanted, the (reviewed, non-destructive) change is:
--   ALTER TABLE expenses ALTER COLUMN company_id TYPE TEXT USING company_id::text;
-- (do the same for employees / expense_categories if they show the same type)
