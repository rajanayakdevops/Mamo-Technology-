-- Migration: scope google_drive_tokens by company_id
-- Run this in your Supabase SQL editor.

-- 1. Add company_id column (nullable so existing rows aren't broken)
ALTER TABLE google_drive_tokens
  ADD COLUMN IF NOT EXISTS company_id TEXT;

-- 2. Drop the old unique constraint on user_id alone and replace with (user_id, company_id)
--    so each user can have one token per company.
ALTER TABLE google_drive_tokens
  DROP CONSTRAINT IF EXISTS google_drive_tokens_user_id_key;

ALTER TABLE google_drive_tokens
  ADD CONSTRAINT google_drive_tokens_user_company_key
  UNIQUE (user_id, company_id);

-- 3. Backfill existing rows: set company_id = 'default' so they still work
UPDATE google_drive_tokens
  SET company_id = 'default'
  WHERE company_id IS NULL;

-- 4. Make company_id NOT NULL now that backfill is done
ALTER TABLE google_drive_tokens
  ALTER COLUMN company_id SET NOT NULL;
