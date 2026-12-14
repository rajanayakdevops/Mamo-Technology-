-- ═══════════════════════════════════════════════════════════════
-- MIGRATION mc_001: Country-specific customer fields (India + UAE)
-- Run ONCE in the Supabase SQL editor.
--
-- SAFE: adds nullable / defaulted columns only. No existing row is
-- modified. Existing India customer fields (gstin, state, state_code,
-- country, ...) are untouched.
--
-- ROLLBACK (only if no UAE data has been entered yet):
--   ALTER TABLE customers
--     DROP COLUMN IF EXISTS country_code,
--     DROP COLUMN IF EXISTS trn,
--     DROP COLUMN IF EXISTS vat_registered,
--     DROP COLUMN IF EXISTS tax_treatment,
--     DROP COLUMN IF EXISTS emirate,
--     DROP COLUMN IF EXISTS customer_type,
--     DROP COLUMN IF EXISTS shipping_address,
--     DROP COLUMN IF EXISTS po_box;
-- ═══════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS country_code     TEXT,                  -- NULL = India (legacy)
  ADD COLUMN IF NOT EXISTS trn              TEXT,                  -- UAE Tax Registration Number
  ADD COLUMN IF NOT EXISTS vat_registered   BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS tax_treatment    TEXT,                  -- S | Z | E | O | AE (default VAT category)
  ADD COLUMN IF NOT EXISTS emirate          TEXT,
  ADD COLUMN IF NOT EXISTS customer_type    TEXT,                  -- business | individual | government
  ADD COLUMN IF NOT EXISTS shipping_address TEXT,
  ADD COLUMN IF NOT EXISTS po_box           TEXT;

-- TRN format guard (15 digits) — NOT VALID so existing rows are not checked.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customers_trn_format') THEN
    ALTER TABLE customers
      ADD CONSTRAINT customers_trn_format
      CHECK (trn IS NULL OR trn = '' OR trn ~ '^[0-9]{15}$') NOT VALID;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_customers_country_code ON customers(country_code);

COMMIT;

-- Verify
SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
 WHERE table_name = 'customers'
   AND column_name IN ('country_code','trn','vat_registered','tax_treatment','emirate','customer_type','shipping_address','po_box')
 ORDER BY column_name;
