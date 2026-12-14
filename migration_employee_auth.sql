-- ============================================================
-- EMPLOYEE AUTH & ROLE-BASED ACCESS
-- Migration: migration_employee_auth.sql
-- 
-- This adds the ability for employees to have their own login
-- credentials with limited access to only the expense module.
-- ============================================================

-- ============================================================
-- SECTION 1: EMPLOYEE CREDENTIALS TABLE
-- Stores employee login credentials (email + password)
-- Separate from main user table to maintain security isolation
-- ============================================================

CREATE TABLE IF NOT EXISTS employee_credentials (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id       UUID NOT NULL UNIQUE REFERENCES employees(id) ON DELETE CASCADE,
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id        UUID,
  
  -- Login credentials
  email             TEXT NOT NULL UNIQUE,
  auth_user_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,  -- Supabase auth user
  
  -- Access control
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  can_login         BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at     TIMESTAMPTZ,
  
  -- Metadata
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by        UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_employee_credentials_employee_id ON employee_credentials(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_credentials_user_id ON employee_credentials(user_id);
CREATE INDEX IF NOT EXISTS idx_employee_credentials_company_id ON employee_credentials(company_id);
CREATE INDEX IF NOT EXISTS idx_employee_credentials_email ON employee_credentials(email);
CREATE INDEX IF NOT EXISTS idx_employee_credentials_auth_user_id ON employee_credentials(auth_user_id);

-- RLS Policies
ALTER TABLE employee_credentials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "employee_credentials_select_own" ON employee_credentials;
DROP POLICY IF EXISTS "employee_credentials_select_as_employee" ON employee_credentials;
DROP POLICY IF EXISTS "employee_credentials_insert_own" ON employee_credentials;
DROP POLICY IF EXISTS "employee_credentials_update_own" ON employee_credentials;
DROP POLICY IF EXISTS "employee_credentials_delete_own" ON employee_credentials;

-- Admin can see all employee credentials they created
CREATE POLICY "employee_credentials_select_own"
  ON employee_credentials FOR SELECT
  USING (auth.uid() = user_id);

-- Employees can see their own credentials
CREATE POLICY "employee_credentials_select_as_employee"
  ON employee_credentials FOR SELECT
  USING (auth.uid() = auth_user_id);

-- Only admin can create credentials
CREATE POLICY "employee_credentials_insert_own"
  ON employee_credentials FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Only admin can update credentials
CREATE POLICY "employee_credentials_update_own"
  ON employee_credentials FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Only admin can delete credentials
CREATE POLICY "employee_credentials_delete_own"
  ON employee_credentials FOR DELETE
  USING (auth.uid() = user_id);

-- Updated at trigger
DROP TRIGGER IF EXISTS trg_employee_credentials_updated_at ON employee_credentials;
CREATE TRIGGER trg_employee_credentials_updated_at
  BEFORE UPDATE ON employee_credentials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ============================================================
-- SECTION 2: UPDATE EMPLOYEES TABLE
-- Add fields to track which employees have login access
-- ============================================================

-- Add columns if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'employees' AND column_name = 'has_login_access'
  ) THEN
    ALTER TABLE employees ADD COLUMN has_login_access BOOLEAN NOT NULL DEFAULT FALSE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'employees' AND column_name = 'login_email'
  ) THEN
    ALTER TABLE employees ADD COLUMN login_email TEXT NOT NULL DEFAULT '';
  END IF;
END $$;

-- Index for login email lookups
CREATE INDEX IF NOT EXISTS idx_employees_login_email ON employees(login_email);
CREATE INDEX IF NOT EXISTS idx_employees_has_login_access ON employees(has_login_access);


-- ============================================================
-- SECTION 3: UPDATE EXPENSES RLS POLICIES
-- Allow employees to see and manage their own expenses
-- ============================================================

-- Drop existing policies
DROP POLICY IF EXISTS "expenses_select_own" ON expenses;
DROP POLICY IF EXISTS "expenses_select_as_employee" ON expenses;
DROP POLICY IF EXISTS "expenses_insert_own" ON expenses;
DROP POLICY IF EXISTS "expenses_insert_as_employee" ON expenses;
DROP POLICY IF EXISTS "expenses_update_own" ON expenses;
DROP POLICY IF EXISTS "expenses_update_as_employee" ON expenses;
DROP POLICY IF EXISTS "expenses_delete_own" ON expenses;
DROP POLICY IF EXISTS "expenses_delete_as_employee" ON expenses;

-- Admin/Owner can see all expenses
CREATE POLICY "expenses_select_own"
  ON expenses FOR SELECT
  USING (auth.uid() = user_id);

-- Employees can see their own expenses
CREATE POLICY "expenses_select_as_employee"
  ON expenses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM employee_credentials ec
      WHERE ec.auth_user_id = auth.uid()
        AND ec.user_id = expenses.user_id
        AND ec.company_id = expenses.company_id
        AND (
          -- Employee can see their own expenses
          expenses.employee_id IN (
            SELECT e.id FROM employees e WHERE e.id = ec.employee_id
          )
          OR
          -- Managers can see their team's expenses
          EXISTS (
            SELECT 1 FROM employees e
            WHERE e.id = ec.employee_id
              AND e.expense_role IN ('manager', 'owner')
              AND e.company_id = expenses.company_id
          )
        )
    )
  );

-- Admin can insert expenses
CREATE POLICY "expenses_insert_own"
  ON expenses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Employees can insert their own expenses
CREATE POLICY "expenses_insert_as_employee"
  ON expenses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employee_credentials ec
      JOIN employees e ON e.id = ec.employee_id
      WHERE ec.auth_user_id = auth.uid()
        AND ec.user_id = expenses.user_id
        AND ec.company_id = expenses.company_id
        AND expenses.employee_id = e.id
        AND ec.is_active = TRUE
        AND ec.can_login = TRUE
    )
  );

-- Admin can update expenses
CREATE POLICY "expenses_update_own"
  ON expenses FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Employees can update their own draft/submitted expenses
CREATE POLICY "expenses_update_as_employee"
  ON expenses FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM employee_credentials ec
      JOIN employees e ON e.id = ec.employee_id
      WHERE ec.auth_user_id = auth.uid()
        AND ec.user_id = expenses.user_id
        AND expenses.employee_id = e.id
        AND ec.is_active = TRUE
        AND ec.can_login = TRUE
        AND expenses.status IN ('Draft', 'Submitted')  -- Can only edit draft/submitted
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employee_credentials ec
      WHERE ec.auth_user_id = auth.uid()
        AND ec.user_id = expenses.user_id
        AND expenses.employee_id = ec.employee_id
    )
  );

-- Admin can delete expenses
CREATE POLICY "expenses_delete_own"
  ON expenses FOR DELETE
  USING (auth.uid() = user_id);

-- Employees can delete only their own draft expenses
CREATE POLICY "expenses_delete_as_employee"
  ON expenses FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM employee_credentials ec
      WHERE ec.auth_user_id = auth.uid()
        AND ec.user_id = expenses.user_id
        AND expenses.employee_id = ec.employee_id
        AND expenses.status = 'Draft'  -- Can only delete drafts
        AND ec.is_active = TRUE
        AND ec.can_login = TRUE
    )
  );


-- ============================================================
-- SECTION 4: UPDATE EMPLOYEES RLS POLICIES
-- Allow employees to see their own profile
-- ============================================================

DROP POLICY IF EXISTS "employees_select_own" ON employees;
DROP POLICY IF EXISTS "employees_select_as_employee" ON employees;

-- Admin can see all employees
CREATE POLICY "employees_select_own"
  ON employees FOR SELECT
  USING (auth.uid() = user_id);

-- Employees can see their own profile
CREATE POLICY "employees_select_as_employee"
  ON employees FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM employee_credentials ec
      WHERE ec.auth_user_id = auth.uid()
        AND ec.employee_id = employees.id
    )
  );


-- ============================================================
-- SECTION 5: HELPER VIEW FOR EMPLOYEE SESSION
-- Quickly identify if logged-in user is an employee or admin
-- ============================================================

CREATE OR REPLACE VIEW v_user_role AS
SELECT
  auth.uid() AS auth_user_id,
  
  -- Check if user is admin (has records in main tables)
  EXISTS (
    SELECT 1 FROM invoices WHERE user_id = auth.uid() LIMIT 1
  ) AS is_admin,
  
  -- Check if user is employee
  EXISTS (
    SELECT 1 FROM employee_credentials 
    WHERE auth_user_id = auth.uid() AND is_active = TRUE
  ) AS is_employee,
  
  -- Get employee details if employee
  (
    SELECT jsonb_build_object(
      'employee_id', e.id,
      'employee_code', e.employee_code,
      'full_name', e.full_name,
      'email', e.email,
      'expense_role', e.expense_role,
      'user_id', ec.user_id,
      'company_id', ec.company_id
    )
    FROM employee_credentials ec
    JOIN employees e ON e.id = ec.employee_id
    WHERE ec.auth_user_id = auth.uid() AND ec.is_active = TRUE
    LIMIT 1
  ) AS employee_profile;


-- ============================================================
-- SECTION 6: VERIFICATION QUERIES
-- Run these to confirm migration completed successfully
-- ============================================================

-- Check table created
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_schema = 'public' AND table_name = 'employee_credentials'
) AS employee_credentials_exists;

-- Check new columns added to employees
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'employees' 
  AND column_name IN ('has_login_access', 'login_email')
ORDER BY column_name;

-- Check RLS enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'employee_credentials';

-- Check view created
SELECT EXISTS (
  SELECT 1 FROM information_schema.views 
  WHERE table_schema = 'public' AND table_name = 'v_user_role'
) AS user_role_view_exists;

-- ============================================================
-- END OF MIGRATION
-- ============================================================
