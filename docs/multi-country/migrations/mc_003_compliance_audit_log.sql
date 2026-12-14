-- ═══════════════════════════════════════════════════════════════
-- MIGRATION mc_003: Compliance audit log (append-only)
-- Run ONCE in the Supabase SQL editor.
--
-- Records: company country/currency changes, tax configuration changes,
-- invoice issuance, credit notes, eInvoice submissions, e-way bills.
--
-- SAFE: creates a new table only.
-- Users may INSERT and SELECT their own rows; there are deliberately NO
-- update/delete policies, so entries cannot be altered from the client.
--
-- ROLLBACK:  DROP TABLE IF EXISTS compliance_audit_logs;
-- ═══════════════════════════════════════════════════════════════

BEGIN;

CREATE TABLE IF NOT EXISTS compliance_audit_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL,          -- plain UUID (no FK) so logs survive account changes
  company_id   TEXT,
  action       TEXT NOT NULL,          -- e.g. 'company.country_changed', 'invoice.issued'
  entity_type  TEXT,
  entity_id    TEXT,
  details      JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cal_user_company ON compliance_audit_logs(user_id, company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cal_entity       ON compliance_audit_logs(entity_type, entity_id);

ALTER TABLE compliance_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cal_select_own" ON compliance_audit_logs;
DROP POLICY IF EXISTS "cal_insert_own" ON compliance_audit_logs;

CREATE POLICY "cal_select_own" ON compliance_audit_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "cal_insert_own" ON compliance_audit_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

COMMIT;

SELECT 'compliance_audit_logs' AS table_name, COUNT(*) AS rows FROM compliance_audit_logs;
