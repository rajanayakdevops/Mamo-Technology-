import { supabase } from "../services/supabaseService.js";

// ── helpers ───────────────────────────────────────────────────────────────────

function calcInvoiceTotals(inv) {
  const items = inv.items || [];
  let subtotal = 0;
  items.forEach((it) => {
    subtotal += parseFloat(it.rate || it.rateInr || 0) * parseFloat(it.quantity || 1);
  });
  const gstRate = parseFloat(inv.gstRate || 0) / 100;
  const tax = subtotal * gstRate;
  return { subtotal, tax, total: subtotal + tax, taxType: inv.taxType || "" };
}

function safeLimit(val, def = 10) {
  const n = parseInt(val, 10);
  return isNaN(n) || n < 1 ? def : Math.min(n, 100);
}

// ── executor ──────────────────────────────────────────────────────────────────

export async function executeTool(toolName, args, { userId, companyId }) {
  switch (toolName) {

    // ── INVOICES ────────────────────────────────────────────────────────────

    case "get_invoice_summary": {
      let q = supabase.from("invoices").select("invoice_data").eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      let totalRevenue = 0, paidAmount = 0, unpaidAmount = 0;
      let paidCount = 0, unpaidCount = 0, partialCount = 0;

      (data || []).forEach((row) => {
        const inv = row.invoice_data || {};
        const { total } = calcInvoiceTotals(inv);
        totalRevenue += total;
        const ps = inv.paymentStatus || "Unpaid";
        if (ps === "Paid") { paidAmount += total; paidCount++; }
        else if (ps === "Partial") { unpaidAmount += total; partialCount++; }
        else { unpaidAmount += total; unpaidCount++; }
      });

      return {
        totalInvoices: (data || []).length,
        totalRevenue: Math.round(totalRevenue),
        paidAmount: Math.round(paidAmount),
        unpaidAmount: Math.round(unpaidAmount),
        paidCount,
        unpaidCount,
        partialCount,
      };
    }

    case "get_paid_invoices": {
      const limit = safeLimit(args.limit, 10);
      let q = supabase.from("invoices").select("invoice_data, saved_at")
        .eq("user_id", userId)
        .order("saved_at", { ascending: false })
        .limit(200);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const paid = (data || [])
        .filter((r) => (r.invoice_data?.paymentStatus || "").toLowerCase() === "paid")
        .slice(0, limit)
        .map((r) => {
          const inv = r.invoice_data || {};
          const { total } = calcInvoiceTotals(inv);
          return {
            invoiceNumber: inv.invoiceNumber,
            buyer: inv.buyer?.customerName || inv.buyer?.companyName || "—",
            date: inv.invoiceDate,
            amount: Math.round(total),
            currency: inv.currency || "INR",
          };
        });

      return { count: paid.length, invoices: paid };
    }

    case "get_pending_invoices": {
      const limit = safeLimit(args.limit, 10);
      let q = supabase.from("invoices").select("invoice_data, saved_at")
        .eq("user_id", userId)
        .order("saved_at", { ascending: false })
        .limit(500);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const pending = (data || [])
        .filter((r) => {
          const ps = (r.invoice_data?.paymentStatus || "").toLowerCase();
          return !r.invoice_data?.paymentStatus || ps === "unpaid" || ps === "partial" || ps === "overdue";
        })
        .slice(0, limit)
        .map((r) => {
          const inv = r.invoice_data || {};
          const { total } = calcInvoiceTotals(inv);
          return {
            invoiceNumber: inv.invoiceNumber,
            buyer: inv.buyer?.customerName || inv.buyer?.companyName || "—",
            date: inv.invoiceDate,
            dueDate: inv.dueDate,
            amount: Math.round(total),
            currency: inv.currency || "INR",
            status: inv.paymentStatus || "Unpaid",
          };
        });

      return { count: pending.length, invoices: pending };
    }

    case "get_overdue_invoices": {
      const limit = safeLimit(args.limit, 10);
      const today = new Date().toISOString().split("T")[0];
      let q = supabase.from("invoices").select("invoice_data, saved_at")
        .eq("user_id", userId)
        .order("saved_at", { ascending: false })
        .limit(200);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const overdue = (data || [])
        .filter((r) => {
          const inv = r.invoice_data || {};
          const ps = (inv.paymentStatus || "").toLowerCase();
          return (ps === "unpaid" || ps === "partial") && inv.dueDate && inv.dueDate < today;
        })
        .slice(0, limit)
        .map((r) => {
          const inv = r.invoice_data || {};
          const { total } = calcInvoiceTotals(inv);
          return {
            invoiceNumber: inv.invoiceNumber,
            buyer: inv.buyer?.customerName || inv.buyer?.companyName || "—",
            dueDate: inv.dueDate,
            amount: Math.round(total),
            currency: inv.currency || "INR",
            status: inv.paymentStatus,
          };
        });

      return { count: overdue.length, invoices: overdue };
    }

    case "get_recent_invoices": {
      const limit = safeLimit(args.limit, 5);
      let q = supabase.from("invoices").select("invoice_data, saved_at")
        .eq("user_id", userId)
        .order("saved_at", { ascending: false })
        .limit(limit);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      return {
        invoices: (data || []).map((r) => {
          const inv = r.invoice_data || {};
          const { total } = calcInvoiceTotals(inv);
          return {
            invoiceNumber: inv.invoiceNumber,
            buyer: inv.buyer?.customerName || inv.buyer?.companyName || "—",
            date: inv.invoiceDate,
            amount: Math.round(total),
            currency: inv.currency || "INR",
            status: inv.paymentStatus || "Unpaid",
          };
        }),
      };
    }

    case "get_invoices_by_customer": {
      const name = (args.customerName || "").toLowerCase().trim();
      let q = supabase.from("invoices").select("invoice_data, saved_at")
        .eq("user_id", userId)
        .order("saved_at", { ascending: false })
        .limit(200);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const matched = (data || []).filter((r) => {
        const inv = r.invoice_data || {};
        const buyer = (inv.buyer?.customerName || inv.buyer?.companyName || "").toLowerCase();
        return buyer.includes(name);
      }).map((r) => {
        const inv = r.invoice_data || {};
        const { total } = calcInvoiceTotals(inv);
        return {
          invoiceNumber: inv.invoiceNumber,
          date: inv.invoiceDate,
          amount: Math.round(total),
          currency: inv.currency || "INR",
          status: inv.paymentStatus || "Unpaid",
        };
      });

      return { customer: args.customerName, count: matched.length, invoices: matched.slice(0, 20) };
    }

    case "get_revenue_by_month": {
      let q = supabase.from("invoices").select("invoice_data, saved_at")
        .eq("user_id", userId)
        .order("saved_at", { ascending: false })
        .limit(500);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const year = args.year ? String(args.year) : null;
      const monthly = {};
      (data || []).forEach((r) => {
        const inv = r.invoice_data || {};
        const dateStr = inv.invoiceDate || r.saved_at || "";
        if (!dateStr) return;
        const monthKey = dateStr.slice(0, 7); // YYYY-MM
        if (year && !monthKey.startsWith(year)) return;
        const { total } = calcInvoiceTotals(inv);
        monthly[monthKey] = (monthly[monthKey] || 0) + total;
      });

      const result = Object.entries(monthly)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([month, revenue]) => ({ month, revenue: Math.round(revenue) }));

      return { months: result };
    }

    case "get_gst_summary": {
      let q = supabase.from("invoices").select("invoice_data").eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      let cgst = 0, sgst = 0, igst = 0;
      (data || []).forEach((r) => {
        const inv = r.invoice_data || {};
        const { subtotal, taxType } = calcInvoiceTotals(inv);
        const gstRate = parseFloat(inv.gstRate || 0) / 100;
        const totalTax = subtotal * gstRate;
        if (taxType === "INTRA_STATE") { cgst += totalTax / 2; sgst += totalTax / 2; }
        else if (taxType === "INTER_STATE") { igst += totalTax; }
      });

      return {
        cgst: Math.round(cgst),
        sgst: Math.round(sgst),
        igst: Math.round(igst),
        totalGST: Math.round(cgst + sgst + igst),
      };
    }

    // ── CUSTOMERS ───────────────────────────────────────────────────────────

    case "get_all_customers": {
      const limit = safeLimit(args.limit, 20);
      let q = supabase.from("customers").select("customer_name, company_name, email, phone, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      return {
        count: (data || []).length,
        customers: (data || []).map((r) => ({
          name: r.customer_name || r.company_name || "—",
          email: r.email || "",
          phone: r.phone || "",
        })),
      };
    }

    case "get_top_customers": {
      const limit = safeLimit(args.limit, 5);
      let q = supabase.from("invoices").select("invoice_data").eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const totals = {};
      (data || []).forEach((r) => {
        const inv = r.invoice_data || {};
        const name = inv.buyer?.customerName || inv.buyer?.companyName || "Unknown";
        const { total } = calcInvoiceTotals(inv);
        totals[name] = (totals[name] || 0) + total;
      });

      const top = Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([name, revenue]) => ({ name, revenue: Math.round(revenue) }));

      return { customers: top };
    }

    // ── EXPENSES ────────────────────────────────────────────────────────────

    case "get_expense_summary": {
      let q = supabase.from("expenses").select("amount, status").eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const summary = { total: 0, approved: 0, pending: 0, paid: 0, rejected: 0, counts: {} };
      (data || []).forEach((r) => {
        const amt = parseFloat(r.amount || 0);
        summary.total += amt;
        summary.counts[r.status] = (summary.counts[r.status] || 0) + 1;
        if (r.status === "Approved") summary.approved += amt;
        else if (r.status === "Paid") summary.paid += amt;
        else if (r.status === "Submitted" || r.status === "Under Review") summary.pending += amt;
        else if (r.status === "Rejected") summary.rejected += amt;
      });

      return {
        totalExpenses: Math.round(summary.total),
        approvedAmount: Math.round(summary.approved),
        pendingAmount: Math.round(summary.pending),
        paidAmount: Math.round(summary.paid),
        rejectedAmount: Math.round(summary.rejected),
        countByStatus: summary.counts,
      };
    }

    case "get_pending_expenses": {
      const limit = safeLimit(args.limit, 10);
      let q = supabase.from("expenses")
        .select("expense_number, title, amount, status, submitted_at, employee_id, employees(full_name)")
        .eq("user_id", userId)
        .in("status", ["Submitted", "Under Review"])
        .order("submitted_at", { ascending: false })
        .limit(limit);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      return {
        count: (data || []).length,
        expenses: (data || []).map((r) => ({
          number: r.expense_number,
          title: r.title,
          amount: Math.round(parseFloat(r.amount || 0)),
          status: r.status,
          submittedAt: r.submitted_at,
          employee: r.employees?.full_name || "—",
        })),
      };
    }

    case "get_expenses_by_category": {
      let q = supabase.from("expenses")
        .select("amount, status, expense_categories(name)")
        .eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const cats = {};
      (data || []).forEach((r) => {
        const cat = r.expense_categories?.name || "Uncategorized";
        cats[cat] = (cats[cat] || 0) + parseFloat(r.amount || 0);
      });

      const result = Object.entries(cats)
        .sort((a, b) => b[1] - a[1])
        .map(([category, amount]) => ({ category, amount: Math.round(amount) }));

      return { categories: result };
    }

    // ── EMPLOYEES ───────────────────────────────────────────────────────────

    case "get_all_employees": {
      let q = supabase.from("employees")
        .select("full_name, department, designation, status, expense_role")
        .eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      if (args.status) q = q.eq("status", args.status);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      return {
        count: (data || []).length,
        employees: (data || []).map((r) => ({
          name: r.full_name,
          department: r.department,
          designation: r.designation,
          status: r.status,
        })),
      };
    }

    // ── DELETE CUSTOMER ────────────────────────────────────────────────────────

    case "prepare_delete_customer": {
      const { customerName } = args;
      return {
        ready: true,
        customerName,
        message: `Are you sure you want to delete customer "${customerName}"? This cannot be undone.`,
      };
    }

    case "confirm_delete_customer": {
      const { customerName } = args;
      let q = supabase.from("customers")
        .select("id, customer_name, company_name")
        .eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const row = (data || []).find((r) => {
        const name = (r.customer_name || r.company_name || "").toLowerCase();
        return name.includes((customerName || "").toLowerCase());
      });
      if (!row) throw new Error(`Customer "${customerName}" not found.`);

      const { error: deleteError } = await supabase.from("customers")
        .delete()
        .eq("id", row.id)
        .eq("user_id", userId);
      if (deleteError) throw new Error(deleteError.message);

      return { success: true, customerName, message: "Customer deleted successfully." };
    }

    // ── CREATE CUSTOMER ────────────────────────────────────────────────────────

    case "prepare_create_customer": {
      const { customer_name, company_name, email, phone, gstin, address, country } = args;
      return {
        ready: true,
        customer: {
          customer_name: customer_name || "—",
          company_name:  company_name  || "",
          email:         email         || "",
          phone:         phone         || "",
          gstin:         gstin         || "",
          address:       address       || "",
          country:       country       || "India",
        },
        message: "Customer details extracted. Awaiting user confirmation.",
      };
    }

    case "confirm_create_customer": {
      const { customer_name, company_name, email, phone, gstin, address, country } = args;
      const row = {
        user_id:       userId,
        customer_name: customer_name || "",
        company_name:  company_name  || "",
        email:         email         || "",
        phone:         phone         || "",
        gstin:         gstin         || "",
        address:       address       || "",
        country:       country       || "India",
        created_at:    new Date().toISOString(),
      };
      if (companyId) row.company_id = companyId;

      const { error } = await supabase.from("customers").insert(row);
      if (error) throw new Error(error.message);

      return { success: true, customer_name, message: "Customer created successfully." };
    }

    // ── CREATE PROJECT ────────────────────────────────────────────────────

    case "prepare_create_project": {
      const { name, client, totalAmount, currency, startDate, endDate, description } = args;
      return {
        ready: true,
        project: {
          name:        name        || "—",
          client:      client      || "—",
          totalAmount: totalAmount || 0,
          currency:    currency    || "INR",
          startDate:   startDate   || "",
          endDate:     endDate     || "",
          description: description || "",
        },
        message: "Project details extracted. Awaiting user confirmation.",
      };
    }

    case "confirm_create_project": {
      const { name, client, totalAmount, currency, startDate, endDate, description } = args;
      const projectId = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const now = new Date().toISOString();
      const projectData = {
        id:          projectId,
        name:        name        || "—",
        client:      client      || "",
        totalAmount: totalAmount || 0,
        currency:    currency    || "INR",
        startDate:   startDate   || "",
        endDate:     endDate     || "",
        description: description || "",
        milestones:  [],
        createdAt:   now,
      };

      const insertObj = {
        id:           projectId,
        user_id:      userId,
        project_data: projectData,
        created_at:   now,
        updated_at:   now,
      };
      if (companyId) insertObj.company_id = companyId;

      const { error } = await supabase.from("projects").insert(insertObj);
      if (error) throw new Error(error.message);

      return { success: true, projectId, name, message: "Project created successfully." };
    }

    case "prepare_delete_project": {
      const { projectName } = args;
      return {
        ready: true,
        projectName,
        message: `Are you sure you want to delete project "${projectName}"? This cannot be undone.`,
      };
    }

    case "confirm_delete_project": {
      const { projectName } = args;

      let q = supabase.from("projects").select("id, project_data")
        .eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const row = (data || []).find(
        (r) => (r.project_data?.name || "").toLowerCase() === (projectName || "").toLowerCase()
      );
      if (!row) throw new Error(`Project "${projectName}" not found.`);

      const { error: deleteError } = await supabase.from("projects")
        .delete()
        .eq("id", row.id)
        .eq("user_id", userId);
      if (deleteError) throw new Error(deleteError.message);

      return { success: true, projectName, message: "Project deleted successfully." };
    }

    // ── ADD MILESTONE ────────────────────────────────────────────────────────

    case "prepare_add_milestone": {
      const { projectName, milestoneName, amount, dueDate, notes } = args;
      return {
        ready: true,
        projectName,
        milestone: {
          name:    milestoneName || "—",
          amount:  amount  || 0,
          dueDate: dueDate || "",
          notes:   notes   || "",
        },
        message: "Milestone details extracted. Awaiting user confirmation.",
      };
    }

    case "confirm_add_milestone": {
      const { projectName, milestoneName, amount, dueDate, notes } = args;

      let q = supabase.from("projects").select("id, project_data")
        .eq("user_id", userId);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      const row = (data || []).find(
        (r) => (r.project_data?.name || "").toLowerCase() === (projectName || "").toLowerCase()
      );
      if (!row) throw new Error(`Project "${projectName}" not found.`);

      const projectData = row.project_data || {};
      const milestones = Array.isArray(projectData.milestones) ? [...projectData.milestones] : [];
      milestones.push({ name: milestoneName, amount: amount || 0, dueDate: dueDate || "", notes: notes || "" });

      const { error: updateError } = await supabase.from("projects")
        .update({ project_data: { ...projectData, milestones }, updated_at: new Date().toISOString() })
        .eq("id", row.id)
        .eq("user_id", userId);
      if (updateError) throw new Error(updateError.message);

      return { success: true, projectName, milestoneName, message: "Milestone added successfully." };
    }

    // ── PROJECTS ────────────────────────────────────────────────────────────

    case "get_all_projects": {
      let q = supabase.from("projects").select("project_data, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (companyId) q = q.eq("company_id", companyId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      return {
        count: (data || []).length,
        projects: (data || []).map((r) => {
          const p = r.project_data || {};
          return {
            name:        p.name        || "—",
            client:      p.client      || "—",
            description: p.description || "",
            totalAmount: p.totalAmount || 0,
            currency:    p.currency    || "INR",
            startDate:   p.startDate   || "",
            endDate:     p.endDate     || "",
            milestones: (p.milestones || []).map((ms) => ({
              name:    ms.name    || "—",
              amount:  ms.amount  || 0,
              dueDate: ms.dueDate || "",
              notes:   ms.notes   || "",
              status:  ms.invoiceId ? "invoiced" : "pending",
            })),
          };
        }),
      };
    }

    // ── DASHBOARD ───────────────────────────────────────────────────────────

    case "get_dashboard_summary": {
      const [invResult, custResult, expResult, projResult] = await Promise.all([
        executeTool("get_invoice_summary", {}, { userId, companyId }),
        executeTool("get_all_customers", { limit: 100 }, { userId, companyId }),
        executeTool("get_expense_summary", {}, { userId, companyId }).catch(() => null),
        executeTool("get_all_projects", {}, { userId, companyId }).catch(() => null),
      ]);

      return {
        invoices: invResult,
        totalCustomers: custResult.count,
        expenses: expResult,
        projects: projResult,
      };
    }

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}
