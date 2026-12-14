// ─────────────────────────────────────────────
// backend/routes/employeeAuth.js
//
// Employee authentication endpoints
// Separate from main user auth - employees have limited access
// POST   /api/rest/v1/employee-auth/create-account    - Admin creates employee account
// POST   /api/rest/v1/employee-auth/login             - Employee login
// GET    /api/rest/v1/employee-auth/me                - Get current employee profile
// PUT    /api/rest/v1/employee-auth/toggle-access     - Admin toggles employee access
// DELETE /api/rest/v1/employee-auth/revoke-access     - Admin revokes employee access
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();

// ── Validation schemas ────────────────────────────────────────
const CreateEmployeeAccountSchema = z.object({
  employee_id: z.string().uuid("Invalid employee ID"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  send_invite_email: z.boolean().optional().default(true),
});

const EmployeeLoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ── POST /api/rest/v1/employee-auth/create-account ────────────
// Admin creates login credentials for an employee
router.post("/create-account", requireAuth, async (req, res, next) => {
  try {
    const parsed = CreateEmployeeAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const { employee_id, email, password } = parsed.data;
    const companyId = req.headers["x-company-id"] || null;

    // Verify employee belongs to this user
    const { data: employee, error: empError } = await supabase
      .from("employees")
      .select("*")
      .eq("id", employee_id)
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (empError) throw new Error(empError.message);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    // Check if credentials already exist
    const { data: existing, error: existErr } = await supabase
      .from("employee_credentials")
      .select("*")
      .eq("employee_id", employee_id)
      .maybeSingle();

    if (existErr && existErr.code !== 'PGRST116') {
      throw new Error(existErr.message);
    }

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Employee already has login credentials",
      });
    }

    // Create Supabase auth user for employee
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        name: employee.full_name,
        role: 'employee',
        employee_id: employee_id,
        company_id: companyId,
        parent_user_id: req.user.id,
      },
    });

    if (authError) {
      console.error('[Employee Auth] Supabase auth creation failed:', authError);
      throw new Error(`Failed to create auth account: ${authError.message}`);
    }

    // Create employee credentials record
    const { data: credentials, error: credError } = await supabase
      .from("employee_credentials")
      .insert({
        employee_id,
        user_id: req.user.id,
        company_id: companyId,
        email: email.trim().toLowerCase(),
        auth_user_id: authData.user.id,
        is_active: true,
        can_login: true,
        created_by: req.user.id,
      })
      .select()
      .single();

    if (credError) {
      // Rollback: delete the auth user
      await supabase.auth.admin.deleteUser(authData.user.id);
      throw new Error(credError.message);
    }

    // Update employee record
    await supabase
      .from("employees")
      .update({
        has_login_access: true,
        login_email: email.trim().toLowerCase(),
      })
      .eq("id", employee_id);

    res.status(201).json({
      success: true,
      message: `Login credentials created for ${employee.full_name}`,
      data: {
        employee_id,
        email: credentials.email,
        can_login: credentials.can_login,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/rest/v1/employee-auth/login ─────────────────────
// Employee login (returns employee profile + limited session)
router.post("/login", async (req, res, next) => {
  try {
    const parsed = EmployeeLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        message: parsed.error.errors[0].message,
      });
    }

    const { email, password } = parsed.data;

    // Authenticate with Supabase
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (authError) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Check if this is an employee account
    const { data: credentials, error: credError } = await supabase
      .from("employee_credentials")
      .select(`
        *,
        employees!inner (
          id,
          employee_code,
          full_name,
          email,
          phone,
          department,
          designation,
          expense_role,
          status,
          company_id,
          user_id
        )
      `)
      .eq("auth_user_id", authData.user.id)
      .eq("is_active", true)
      .eq("can_login", true)
      .maybeSingle();

    if (credError || !credentials) {
      // Not an employee or access revoked
      await supabase.auth.signOut();
      return res.status(403).json({
        success: false,
        message: "Access denied or account inactive",
      });
    }

    // Update last login
    await supabase
      .from("employee_credentials")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", credentials.id);

    const employee = credentials.employees;

    res.json({
      success: true,
      message: `Welcome back, ${employee.full_name}!`,
      user: {
        id: authData.user.id,
        email: authData.user.email,
        name: employee.full_name,
        role: 'employee',
        employee_id: employee.id,
        employee_code: employee.employee_code,
        expense_role: employee.expense_role,
        department: employee.department,
        designation: employee.designation,
        company_id: employee.company_id,
        parent_user_id: employee.user_id,
      },
      session: authData.session,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/rest/v1/employee-auth/me ─────────────────────────
// Get current employee profile (for both admin and employee)
router.get("/me", requireAuth, async (req, res, next) => {
  try {
    // Check if user is an employee
    const { data: credentials, error: credError } = await supabase
      .from("employee_credentials")
      .select(`
        *,
        employees!inner (
          id,
          employee_code,
          full_name,
          email,
          phone,
          department,
          designation,
          expense_role,
          status,
          company_id,
          user_id
        )
      `)
      .eq("auth_user_id", req.user.id)
      .maybeSingle();

    if (credError && credError.code !== 'PGRST116') {
      throw new Error(credError.message);
    }

    if (!credentials) {
      // Not an employee, might be admin
      return res.json({
        success: true,
        is_employee: false,
        is_admin: true,
      });
    }

    const employee = credentials.employees;

    res.json({
      success: true,
      is_employee: true,
      is_admin: false,
      employee: {
        id: employee.id,
        employee_code: employee.employee_code,
        full_name: employee.full_name,
        email: employee.email,
        phone: employee.phone,
        department: employee.department,
        designation: employee.designation,
        expense_role: employee.expense_role,
        status: employee.status,
        company_id: employee.company_id,
        parent_user_id: employee.user_id,
        can_login: credentials.can_login,
        is_active: credentials.is_active,
        last_login_at: credentials.last_login_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/rest/v1/employee-auth/toggle-access ──────────────
// Admin toggles employee login access
router.put("/toggle-access/:employee_id", requireAuth, async (req, res, next) => {
  try {
    const { employee_id } = req.params;
    const { can_login } = req.body;

    if (typeof can_login !== 'boolean') {
      return res.status(422).json({
        success: false,
        message: "can_login must be a boolean",
      });
    }

    // Update credentials
    const { data, error } = await supabase
      .from("employee_credentials")
      .update({ can_login })
      .eq("employee_id", employee_id)
      .eq("user_id", req.user.id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    res.json({
      success: true,
      message: `Login access ${can_login ? 'enabled' : 'disabled'}`,
      data,
    });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/rest/v1/employee-auth/revoke-access ───────────
// Admin completely revokes employee access (deletes credentials)
router.delete("/revoke-access/:employee_id", requireAuth, async (req, res, next) => {
  try {
    const { employee_id } = req.params;

    // Get credentials
    const { data: credentials, error: getError } = await supabase
      .from("employee_credentials")
      .select("*")
      .eq("employee_id", employee_id)
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (getError) throw new Error(getError.message);
    if (!credentials) {
      return res.status(404).json({
        success: false,
        message: "Employee credentials not found",
      });
    }

    // Delete Supabase auth user
    if (credentials.auth_user_id) {
      const { error: authDelError } = await supabase.auth.admin.deleteUser(
        credentials.auth_user_id
      );
      if (authDelError) {
        console.error('[Employee Auth] Failed to delete auth user:', authDelError);
      }
    }

    // Delete credentials record
    const { error: delError } = await supabase
      .from("employee_credentials")
      .delete()
      .eq("id", credentials.id);

    if (delError) throw new Error(delError.message);

    // Update employee record
    await supabase
      .from("employees")
      .update({
        has_login_access: false,
        login_email: '',
      })
      .eq("id", employee_id);

    res.json({
      success: true,
      message: "Employee access revoked successfully",
    });
  } catch (err) {
    next(err);
  }
});

export default router;
