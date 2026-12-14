-- ─────────────────────────────────────────────────────────────────
-- migration_google_tokens.sql
-- NOTE: This migration is NOT needed if you already have google_drive_tokens table
-- The backend code has been updated to use your existing google_drive_tokens table
-- ─────────────────────────────────────────────────────────────────

-- ⚠️ DO NOT RUN THIS MIGRATION ⚠️
-- Your existing google_drive_tokens table already has:
-- - user_id, access_token, refresh_token, token_expiry, google_email
-- - company_id column (added via migration_drive_company_scoped.sql)
-- - Unique constraint on (user_id, company_id)
-- - RLS enabled (service role only access)

-- This file is kept for reference only.
-- The backend code now uses: google_drive_tokens (not google_tokens)

-- ─────────────────────────────────────────────────────────────────

-- Original migration (DO NOT RUN):
-- Create google_tokens table
CREATE TABLE IF NOT EXISTS public.google_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expiry TIMESTAMPTZ,
  google_email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure one token record per user
  CONSTRAINT google_tokens_user_id_unique UNIQUE (user_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_google_tokens_user_id ON public.google_tokens(user_id);

-- Enable Row Level Security
ALTER TABLE public.google_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only read their own tokens
CREATE POLICY "Users can read own google tokens"
  ON public.google_tokens
  FOR SELECT
  USING (auth.uid() = user_id);

-- RLS Policy: Users can insert their own tokens
CREATE POLICY "Users can insert own google tokens"
  ON public.google_tokens
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Users can update their own tokens
CREATE POLICY "Users can update own google tokens"
  ON public.google_tokens
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Users can delete their own tokens
CREATE POLICY "Users can delete own google tokens"
  ON public.google_tokens
  FOR DELETE
  USING (auth.uid() = user_id);

-- Add comment to table
COMMENT ON TABLE public.google_tokens IS 'Stores Google OAuth tokens for Drive integration';

-- Add comments to columns
COMMENT ON COLUMN public.google_tokens.access_token IS 'Google OAuth access token (short-lived)';
COMMENT ON COLUMN public.google_tokens.refresh_token IS 'Google OAuth refresh token (long-lived)';
COMMENT ON COLUMN public.google_tokens.token_expiry IS 'When the access token expires';
COMMENT ON COLUMN public.google_tokens.google_email IS 'User''s Google account email';
