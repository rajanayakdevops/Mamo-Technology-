-- ============================================================
-- SMART BILLING DESK — EXPENSE MANAGEMENT MODULE
-- Migration: migration_expenses.sql
-- Phase 1 — Database Schema
--
-- Run this in your Supabase SQL Editor.
-- All tables follow existing project conventions:
--   • user_id isolation (always)
--   • company_id isolation (always)
--   • financial_year_id isolation (where applicable)
--   • RLS policies mirror invoices/customers tables
--   • Soft-delete via status fields (no hard deletes on critical records)
--   • created_at / updated_at timestamps on every table
-- ============================================================


-- ============================================================
-- SECTION 1: EMPLOYEES
-- Stores all company employees who can submit expense claims.
-- role controls what they can see/do in the app.
-- ============================================================

CREATE TABLE IF NOT EXISTS employees (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id            UUID,                           -- scoped to company workspace

  -- Identity
  employee_code         TEXT NOT NULL DEFAULT '',       -- e.g. EMP-001
  full_name             TEXT NOT NULL,
  email                 TEXT NOT NULL DEFAULT '',
  phone                 TEXT NOT NULL DEFAULT '',

  -- Organisation
  department            TEXT NOT NULL DEFAULT '',
  designation           TEXT NOT NULL DEFAULT '',
  reporting_manager_id  UUID REFERENCES employees(id) ON DELETE SET NULL,

  -- Employment
  joining_date          DATE,
  status                TEXT NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'inactive', 'on_leave', 'terminated')),

  -- Profile
  profile_image_url     TEXT NOT NULL DEFAULT '',

  -- Role within expenses module
  -- 'employee'  → submit own expenses only
  -- 'manager'   → approve team expenses
  -- 'owner'     → full access (approve, configure, reports)
  expense_role          TEXT NOT NULL DEFAULT 'employee'
                          CHECK (expense_role IN ('employee', 'manager', 'owner')),

  -- Metadata
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_employees_user_id       ON employees(user_id);
CREATE INDEX IF NOT EXISTS idx_employees_company_id    ON employees(company_id);
CREATE INDEX IF NOT EXISTS idx_employees_status        ON employees(status);
CREATE INDEX IF NOT EXISTS idx_employees_expense_role  ON employees(expense_role);
CREATE INDEX IF NOT EXISTS idx_employees_manager       ON employees(reporting_manager_id);

-- Unique constraint: one employee code per company per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_code_unique
  ON employees(user_id, company_id, employee_code)
  WHERE company_id IS NOT NULL;


-- ============================================================
-- SECTION 2: EXPENSE CATEGORIES
-- Configurable list of expense types (Travel, Food, Office, etc.)
-- ============================================================

CREATE TABLE IF NOT EXISTS expense_categories (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id   UUID,

  name         TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  color        TEXT NOT NULL DEFAULT '#6366f1',    -- hex color for UI badge
  icon         TEXT NOT NULL DEFAULT 'receipt',    -- lucide icon name
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,

  -- Sort order for display
  sort_order   INTEGER NOT NULL DEFAULT 0,

  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expense_categories_user_id    ON expense_categories(user_id);
CREATE INDEX IF NOT EXISTS idx_expense_categories_company_id ON expense_categories(company_id);
CREATE INDEX IF NOT EXISTS idx_expense_categories_active     ON expense_categories(is_active);

-- Unique category name per user+company
CREATE UNIQUE INDEX IF NOT EXISTS idx_expense_categories_name_unique
  ON expense_categories(user_id, company_id, name)
  WHERE company_id IS NOT NULL;


-- ============================================================
-- SECTION 3: EXPENSES
-- Core expense claim record.
-- One row = one expense submitted by one employee.
-- ============================================================

CREATE TABLE IF NOT EXISTS expenses (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id          UUID,
  financial_year_id   UUID REFERENCES financial_years(id) ON DELETE SET NULL,

  -- Sequential expense number within company+FY, e.g. EXP-001-2025/26
  expense_number      TEXT NOT NULL DEFAULT '',

  -- Claimant (NULL = owner/admin submitted directly)
  employee_id         UUID REFERENCES employees(id) ON DELETE SET NULL,

  -- Expense details
  title               TEXT NOT NULL,
  category_id         UUID REFERENCES expense_categories(id) ON DELETE SET NULL,
  vendor              TEXT NOT NULL DEFAULT '',
  expense_date        DATE NOT NULL,

  -- Amount
  amount              NUMERIC(14, 2) NOT NULL DEFAULT 0,
  currency            TEXT NOT NULL DEFAULT 'INR',
  gst_included        BOOLEAN NOT NULL DEFAULT FALSE,
  tax_pct             NUMERIC(5, 2) NOT NULL DEFAULT 0,   -- e.g. 18.00 for 18% GST

  -- Derived amounts (computed and stored for report queries)
  base_amount         NUMERIC(14, 2) NOT NULL DEFAULT 0,  -- amount excl. tax
  tax_amount          NUMERIC(14, 2) NOT NULL DEFAULT 0,  -- tax component

  -- Linkages
  project_id          UUID,                               -- references projects(id) — soft ref
  payment_method      TEXT NOT NULL DEFAULT 'Cash'
                        CHECK (payment_method IN (
                          'Cash', 'Credit Card', 'Debit Card', 'UPI',
                          'Bank Transfer', 'Petty Cash', 'Reimbursement', 'Other'
                        )),

  -- Description / notes
  description         TEXT NOT NULL DEFAULT '',

  -- Workflow status
  -- Draft          → saved but not submitted
  -- Submitted      → submitted for approval
  -- Under Review   → manager has opened/viewed it
  -- Approved       → manager approved, awaiting payment
  -- Rejected       → manager rejected
  -- Paid           → finance has marked as paid/reimbursed
  -- Cancelled      → withdrawn by employee
  status              TEXT NOT NULL DEFAULT 'Draft'
                        CHECK (status IN (
                          'Draft', 'Submitted', 'Under Review',
                          'Approved', 'Rejected', 'Paid', 'Cancelled'
                        )),

  -- Approval tracking
  submitted_at        TIMESTAMPTZ,
  reviewed_at         TIMESTAMPTZ,
  approved_at         TIMESTAMPTZ,
  rejected_at         TIMESTAMPTZ,
  paid_at             TIMESTAMPTZ,

  -- Who approved / rejected (employee id from employees table)
  approved_by         UUID REFERENCES employees(id) ON DELETE SET NULL,
  rejected_by         UUID REFERENCES employees(id) ON DELETE SET NULL,
  paid_by             UUID REFERENCES employees(id) ON DELETE SET NULL,

  -- Rejection reason (shown to employee)
  rejection_reason    TEXT NOT NULL DEFAULT '',

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries and filters
CREATE INDEX IF NOT EXISTS idx_expenses_user_id          ON expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_company_id       ON expenses(company_id);
CREATE INDEX IF NOT EXISTS idx_expenses_financial_year   ON expenses(financial_year_id);
CREATE INDEX IF NOT EXISTS idx_expenses_employee_id      ON expenses(employee_id);
CREATE INDEX IF NOT EXISTS idx_expenses_category_id      ON expenses(category_id);
CREATE INDEX IF NOT EXISTS idx_expenses_status           ON expenses(status);
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date     ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_created_at       ON expenses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_project_id       ON expenses(project_id);

-- Unique expense number per user+company
CREATE UNIQUE INDEX IF NOT EXISTS idx_expenses_number_unique
  ON expenses(user_id, company_id, expense_number)
  WHERE company_id IS NOT NULL AND expense_number <> '';


-- ============================================================
-- SECTION 4: EXPENSE FILES (Attachments)
-- Each expense can have up to 10 file attachments.
-- Files are stored in Supabase Storage bucket "expense-files".
-- ============================================================

CREATE TABLE IF NOT EXISTS expense_files (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id   UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  file_name    TEXT NOT NULL,
  file_url     TEXT NOT NULL,          -- Supabase Storage signed/public URL
  storage_path TEXT NOT NULL DEFAULT '', -- internal storage path for deletion
  file_type    TEXT NOT NULL DEFAULT '', -- MIME type: image/jpeg, application/pdf, etc.
  file_size    INTEGER NOT NULL DEFAULT 0, -- size in bytes

  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expense_files_expense_id ON expense_files(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_files_user_id    ON expense_files(user_id);


-- ============================================================
-- SECTION 5: EXPENSE COMMENTS
-- Threaded comments on expense claims (employee ↔ manager).
-- ============================================================

CREATE TABLE IF NOT EXISTS expense_comments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id   UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Who is commenting (resolved at query time via employees table)
  employee_id  UUID REFERENCES employees(id) ON DELETE SET NULL,

  comment      TEXT NOT NULL,
  is_internal  BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE = only managers/owners see this

  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expense_comments_expense_id ON expense_comments(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_comments_user_id    ON expense_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_expense_comments_created_at ON expense_comments(created_at ASC);


-- ============================================================
-- SECTION 6: EXPENSE APPROVALS
-- Full approval action log — every approve/reject/change_request
-- action is recorded as an immutable row.
-- ============================================================

CREATE TABLE IF NOT EXISTS expense_approvals (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id   UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- The employee who performed this approval action
  approver_id  UUID REFERENCES employees(id) ON DELETE SET NULL,

  -- What action was taken
  action       TEXT NOT NULL
                 CHECK (action IN (
                   'submitted', 'under_review', 'approved',
                   'rejected', 'changes_requested', 'paid', 'cancelled'
                 )),

  -- Optional comment with this action
  comment      TEXT NOT NULL DEFAULT '',

  -- Snapshot of expense amount at time of action (for audit)
  amount_at_action NUMERIC(14, 2),

  actioned_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expense_approvals_expense_id ON expense_approvals(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_approvals_approver_id ON expense_approvals(approver_id);
CREATE INDEX IF NOT EXISTS idx_expense_approvals_action      ON expense_approvals(action);
CREATE INDEX IF NOT EXISTS idx_expense_approvals_actioned_at ON expense_approvals(actioned_at DESC);


-- ============================================================
-- SECTION 7: EXPENSE HISTORY (Status Audit Trail)
-- Immutable log of every status transition on an expense.
-- Powers the timeline view in the expense detail page.
-- ============================================================

CREATE TABLE IF NOT EXISTS expense_history (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id   UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Who made the change
  actor_id     UUID REFERENCES employees(id) ON DELETE SET NULL,
  actor_email  TEXT NOT NULL DEFAULT '', -- snapshot — stays even if employee is deleted

  from_status  TEXT NOT NULL DEFAULT '',
  to_status    TEXT NOT NULL,

  note         TEXT NOT NULL DEFAULT '',

  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expense_history_expense_id ON expense_history(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_history_created_at ON expense_history(created_at ASC);


-- ============================================================
-- SECTION 8: DEFAULT EXPENSE CATEGORIES
-- Seed data — inserted per user when they first open the
-- Expenses module. Handled in application code, not here.
-- This reference table stores the global defaults to copy from.
-- ============================================================

CREATE TABLE IF NOT EXISTS expense_category_defaults (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color       TEXT NOT NULL DEFAULT '#6366f1',
  icon        TEXT NOT NULL DEFAULT 'receipt',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- Seed global default categories (idempotent)
INSERT INTO expense_category_defaults (name, description, color, icon, sort_order)
VALUES
  ('Travel',          'Flights, trains, taxis, fuel',             '#3b82f6', 'plane',        1),
  ('Accommodation',   'Hotels, guest houses, lodging',            '#8b5cf6', 'building',     2),
  ('Meals & Food',    'Client entertainment, team lunches, food', '#f59e0b', 'utensils',     3),
  ('Office Supplies', 'Stationery, printer ink, office items',    '#10b981', 'briefcase',    4),
  ('Software',        'SaaS subscriptions, tools, licenses',      '#6366f1', 'monitor',      5),
  ('Marketing',       'Ads, events, promotions, branding',        '#ec4899', 'megaphone',    6),
  ('Communication',   'Phone bills, internet, data plans',        '#0ea5e9', 'phone',        7),
  ('Medical',         'Medical expenses, insurance, health',      '#ef4444', 'heart',        8),
  ('Training',        'Courses, certifications, workshops',       '#f97316', 'book-open',    9),
  ('Miscellaneous',   'Any other business expense',               '#6b7280', 'more-horizontal', 10)
ON CONFLICT DO NOTHING;


-- ============================================================
-- SECTION 9: ROW LEVEL SECURITY (RLS)
-- Mirrors the exact same patterns used on invoices, customers,
-- and projects tables in this project.
-- DROP before CREATE — Supabase does not support
-- CREATE POLICY IF NOT EXISTS syntax.
-- ============================================================

-- ── employees ────────────────────────────────────────────────
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "employees_select_own" ON employees;
DROP POLICY IF EXISTS "employees_insert_own" ON employees;
DROP POLICY IF EXISTS "employees_update_own" ON employees;
DROP POLICY IF EXISTS "employees_delete_own" ON employees;

CREATE POLICY "employees_select_own"
  ON employees FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "employees_insert_own"
  ON employees FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "employees_update_own"
  ON employees FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "employees_delete_own"
  ON employees FOR DELETE
  USING (auth.uid() = user_id);

-- ── expense_categories ────────────────────────────────────────
ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expense_categories_select_own" ON expense_categories;
DROP POLICY IF EXISTS "expense_categories_insert_own" ON expense_categories;
DROP POLICY IF EXISTS "expense_categories_update_own" ON expense_categories;
DROP POLICY IF EXISTS "expense_categories_delete_own" ON expense_categories;

CREATE POLICY "expense_categories_select_own"
  ON expense_categories FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "expense_categories_insert_own"
  ON expense_categories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expense_categories_update_own"
  ON expense_categories FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expense_categories_delete_own"
  ON expense_categories FOR DELETE
  USING (auth.uid() = user_id);

-- ── expenses ─────────────────────────────────────────────────
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expenses_select_own" ON expenses;
DROP POLICY IF EXISTS "expenses_insert_own" ON expenses;
DROP POLICY IF EXISTS "expenses_update_own" ON expenses;
DROP POLICY IF EXISTS "expenses_delete_own" ON expenses;

CREATE POLICY "expenses_select_own"
  ON expenses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "expenses_insert_own"
  ON expenses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expenses_update_own"
  ON expenses FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expenses_delete_own"
  ON expenses FOR DELETE
  USING (auth.uid() = user_id);

-- ── expense_files ─────────────────────────────────────────────
ALTER TABLE expense_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expense_files_select_own" ON expense_files;
DROP POLICY IF EXISTS "expense_files_insert_own" ON expense_files;
DROP POLICY IF EXISTS "expense_files_delete_own" ON expense_files;

CREATE POLICY "expense_files_select_own"
  ON expense_files FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "expense_files_insert_own"
  ON expense_files FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expense_files_delete_own"
  ON expense_files FOR DELETE
  USING (auth.uid() = user_id);

-- ── expense_comments ─────────────────────────────────────────
ALTER TABLE expense_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expense_comments_select_own" ON expense_comments;
DROP POLICY IF EXISTS "expense_comments_insert_own" ON expense_comments;
DROP POLICY IF EXISTS "expense_comments_update_own" ON expense_comments;
DROP POLICY IF EXISTS "expense_comments_delete_own" ON expense_comments;

CREATE POLICY "expense_comments_select_own"
  ON expense_comments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "expense_comments_insert_own"
  ON expense_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expense_comments_update_own"
  ON expense_comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expense_comments_delete_own"
  ON expense_comments FOR DELETE
  USING (auth.uid() = user_id);

-- ── expense_approvals ─────────────────────────────────────────
-- Approvals are immutable — no UPDATE or DELETE policies.
ALTER TABLE expense_approvals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expense_approvals_select_own" ON expense_approvals;
DROP POLICY IF EXISTS "expense_approvals_insert_own" ON expense_approvals;

CREATE POLICY "expense_approvals_select_own"
  ON expense_approvals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "expense_approvals_insert_own"
  ON expense_approvals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ── expense_history ───────────────────────────────────────────
-- History is immutable — no UPDATE or DELETE policies.
ALTER TABLE expense_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expense_history_select_own" ON expense_history;
DROP POLICY IF EXISTS "expense_history_insert_own" ON expense_history;

CREATE POLICY "expense_history_select_own"
  ON expense_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "expense_history_insert_own"
  ON expense_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- expense_category_defaults is a global read-only reference table
-- No RLS needed — it has no user_id column and is publicly readable.


-- ============================================================
-- SECTION 10: UPDATED_AT TRIGGERS
-- Auto-update updated_at on every row modification.
-- Mirrors pattern from financial_years and other tables.
-- ============================================================

-- Generic trigger function (create once, reuse across tables)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to employees
DROP TRIGGER IF EXISTS trg_employees_updated_at ON employees;
CREATE TRIGGER trg_employees_updated_at
  BEFORE UPDATE ON employees
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Apply to expense_categories
DROP TRIGGER IF EXISTS trg_expense_categories_updated_at ON expense_categories;
CREATE TRIGGER trg_expense_categories_updated_at
  BEFORE UPDATE ON expense_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Apply to expenses
DROP TRIGGER IF EXISTS trg_expenses_updated_at ON expenses;
CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Apply to expense_comments
DROP TRIGGER IF EXISTS trg_expense_comments_updated_at ON expense_comments;
CREATE TRIGGER trg_expense_comments_updated_at
  BEFORE UPDATE ON expense_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ============================================================
-- SECTION 11: HELPER VIEWS
-- Read-optimized views for common dashboard/report queries.
-- The backend can query these directly for better performance.
-- ============================================================

-- ── v_expense_summary ────────────────────────────────────────
-- One row per expense with joined category name, employee name,
-- and computed net amount. Used by list pages and reports.
CREATE OR REPLACE VIEW v_expense_summary AS
SELECT
  e.id,
  e.user_id,
  e.company_id,
  e.financial_year_id,
  e.expense_number,
  e.title,
  e.vendor,
  e.expense_date,
  e.amount,
  e.currency,
  e.base_amount,
  e.tax_amount,
  e.tax_pct,
  e.gst_included,
  e.payment_method,
  e.status,
  e.description,
  e.submitted_at,
  e.approved_at,
  e.rejected_at,
  e.paid_at,
  e.rejection_reason,
  e.created_at,
  e.updated_at,

  -- Category fields
  ec.name        AS category_name,
  ec.color       AS category_color,
  ec.icon        AS category_icon,

  -- Employee fields
  emp.full_name  AS employee_name,
  emp.email      AS employee_email,
  emp.department AS employee_department,
  emp.employee_code,
  emp.expense_role,

  -- Approver
  apr.full_name  AS approved_by_name,
  rej.full_name  AS rejected_by_name,
  paid.full_name AS paid_by_name

FROM expenses e
LEFT JOIN expense_categories ec  ON ec.id = e.category_id
LEFT JOIN employees emp           ON emp.id = e.employee_id
LEFT JOIN employees apr           ON apr.id = e.approved_by
LEFT JOIN employees rej           ON rej.id = e.rejected_by
LEFT JOIN employees paid          ON paid.id = e.paid_by;

-- ── v_expense_analytics ──────────────────────────────────────
-- Monthly aggregation per user+company for dashboard charts.
CREATE OR REPLACE VIEW v_expense_analytics AS
SELECT
  user_id,
  company_id,
  financial_year_id,
  DATE_TRUNC('month', expense_date) AS month,
  status,
  currency,
  COUNT(*)                          AS expense_count,
  SUM(amount)                       AS total_amount,
  SUM(base_amount)                  AS total_base,
  SUM(tax_amount)                   AS total_tax
FROM expenses
GROUP BY
  user_id, company_id, financial_year_id,
  DATE_TRUNC('month', expense_date),
  status, currency;


-- ============================================================
-- SECTION 12: SUPABASE STORAGE BUCKET
-- Create the storage bucket for expense file attachments.
-- Run this if the bucket doesn't already exist.
-- If it fails (already exists), that's fine — ignore the error.
-- ============================================================

-- NOTE: Supabase Storage buckets cannot be created via SQL in all environments.
-- Create the bucket manually in your Supabase Dashboard:
--   Storage → New Bucket → Name: "expense-files" → Private (not public)
--
-- Then add the following Storage Policy:
--   Bucket: expense-files
--   Policy name: "Authenticated users manage own files"
--   Allowed operations: SELECT, INSERT, UPDATE, DELETE
--   Policy expression: (auth.uid()::text = (storage.foldername(name))[1])
--
-- This mirrors the same pattern used for "invoice-shares" bucket.


-- ============================================================
-- SECTION 13: VERIFICATION QUERIES
-- Run these after the migration to confirm everything was created.
-- ============================================================

-- Check all tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'employees',
    'expense_categories',
    'expenses',
    'expense_files',
    'expense_comments',
    'expense_approvals',
    'expense_history',
    'expense_category_defaults'
  )
ORDER BY table_name;

-- Check all indexes exist
SELECT indexname, tablename
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN (
    'employees', 'expense_categories', 'expenses',
    'expense_files', 'expense_comments', 'expense_approvals', 'expense_history'
  )
ORDER BY tablename, indexname;

-- Check RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'employees', 'expense_categories', 'expenses',
    'expense_files', 'expense_comments', 'expense_approvals', 'expense_history'
  )
ORDER BY tablename;

-- Check default categories were seeded
SELECT name, color, icon, sort_order
FROM expense_category_defaults
ORDER BY sort_order;

-- Check views exist
SELECT table_name
FROM information_schema.views
WHERE table_schema = 'public'
  AND table_name IN ('v_expense_summary', 'v_expense_analytics')
ORDER BY table_name;

-- ============================================================
-- END OF MIGRATION
-- ============================================================
