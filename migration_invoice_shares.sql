-- ═══════════════════════════════════════════════════════════════
-- MIGRATION: invoice_shares table
-- Run ONCE in your Supabase SQL editor.
-- Tracks every WhatsApp share event for history + dashboard widget.
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS invoice_shares (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id      TEXT NOT NULL,
  invoice_number  TEXT,
  customer_id     TEXT,
  phone_number    TEXT,
  shared_by       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id      TEXT,
  shared_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  share_method    TEXT NOT NULL DEFAULT 'whatsapp_click',  -- 'whatsapp_click' | 'whatsapp_api' | 'email'
  message_type    TEXT NOT NULL DEFAULT 'invoice',         -- 'invoice' | 'payment_reminder'
  status          TEXT NOT NULL DEFAULT 'sent',            -- 'sent' | 'failed'
  signed_url      TEXT,
  expires_at      TIMESTAMPTZ
);

-- Indexes for dashboard queries
CREATE INDEX IF NOT EXISTS idx_invoice_shares_shared_by   ON invoice_shares(shared_by);
CREATE INDEX IF NOT EXISTS idx_invoice_shares_company     ON invoice_shares(company_id);
CREATE INDEX IF NOT EXISTS idx_invoice_shares_shared_at   ON invoice_shares(shared_at);
CREATE INDEX IF NOT EXISTS idx_invoice_shares_invoice_id  ON invoice_shares(invoice_id);

-- RLS: users can only see their own share records
ALTER TABLE invoice_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "invoice_shares_select" ON invoice_shares
  FOR SELECT USING (auth.uid() = shared_by);

CREATE POLICY "invoice_shares_insert" ON invoice_shares
  FOR INSERT WITH CHECK (auth.uid() = shared_by);

CREATE POLICY "invoice_shares_delete" ON invoice_shares
  FOR DELETE USING (auth.uid() = shared_by);
