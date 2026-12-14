// ─────────────────────────────────────────────
// backend/routes/dashboard.js
// GET /api/rest/v1/dashboard - Aggregated dashboard data
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// Helper function to get user settings
async function getUserSetting(userId, key) {
  const { data, error } = await supabase
    .from("user_settings")
    .select("value")
    .eq("user_id", userId)
    .eq("key", key)
    .maybeSingle();
  
  if (error && error.code !== 'PGRST116') { // PGRST116 is "not found" error
    throw new Error(error.message);
  }
  
  return data?.value ?? null;
}

// Helper function to get invoices with filters
async function getInvoices(userId, companyId = null, fyId = null) {
  let query = supabase
    .from("invoices")
    .select("*")
    .eq("user_id", userId)
    .order("saved_at", { ascending: false });

  if (companyId) {
    query = query.eq("company_id", companyId);
  }

  if (fyId) {
    query = query.eq("invoice_data->>financial_year_id", fyId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data || []).map(row => ({
    ...row.invoice_data,
    _rowId: row.id,
    savedAt: row.saved_at
  }));
}

// Helper function to get credit notes
async function getCreditNotes(userId, companyId = null) {
  let query = supabase
    .from("credit_notes")
    .select("*")
    .eq("user_id", userId)
    .order("saved_at", { ascending: false });

  if (companyId) {
    query = query.eq("company_id", companyId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data || []).map(row => ({
    ...row.note_data,
    _rowId: row.id
  }));
}

// Helper function to get customers
async function getCustomers(userId, companyId = null) {
  let query = supabase
    .from("customers")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (companyId) {
    query = query.eq("company_id", companyId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return data || [];
}

// Helper function to get projects
async function getProjects(userId, companyId = null) {
  let query = supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (companyId) {
    query = query.eq("company_id", companyId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return data || [];
}

// Helper function to get financial years
async function getFinancialYears(userId) {
  const { data, error } = await supabase
    .from("financial_years")
    .select("*")
    .eq("user_id", userId)
    .order("start_date", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

// Helper function to get user plan
async function getUserPlan(userId) {
  const { data, error } = await supabase
    .from("user_plans")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') {
    throw new Error(error.message);
  }

  if (!data) return null;

  return {
    planId: data.plan_id,
    status: data.status,
    purchasedAt: data.purchased_at,
    expiresAt: data.expires_at,
    trialStartedAt: data.trial_started_at,
  };
}

// Helper function to calculate invoice totals
function calculateInvoiceTotals(invoice) {
  const items = invoice.items || [];
  const currency = invoice.currency || 'INR';
  
  let subtotal = 0;
  let totalTax = 0;
  
  items.forEach(item => {
    // Use the original rate in the invoice's currency (not converted)
    const rate = parseFloat(item.rate || 0);
    const quantity = parseFloat(item.quantity || 1);
    const itemTotal = rate * quantity;
    subtotal += itemTotal;
    
    // Calculate tax based on tax type
    const gstRate = parseFloat(invoice.gstRate || 0) / 100;
    const itemTax = itemTotal * gstRate;
    totalTax += itemTax;
  });
  
  const total = subtotal + totalTax;
  
  return {
    subtotal,
    totalTax,
    total,
    currency
  };
}

// GET /api/rest/v1/dashboard
router.get("/", async (req, res, next) => {
  try {
    const companyId = req.headers["x-company-id"] || null;
    const fyId = req.query.financial_year_id || null;
    
    // Fetch all data in parallel
    const [
      invoices,
      creditNotes,
      customers,
      projects,
      financialYears,
      userPlan,
      companyProfiles,
      services,
      emailTemplates,
      bankAccounts
    ] = await Promise.all([
      getInvoices(req.user.id, companyId, fyId),
      getCreditNotes(req.user.id, companyId),
      getCustomers(req.user.id, companyId),
      getProjects(req.user.id, companyId),
      getFinancialYears(req.user.id),
      getUserPlan(req.user.id),
      getUserSetting(req.user.id, "company_profiles_list"),
      getUserSetting(req.user.id, "services"),
      getUserSetting(req.user.id, "email_templates"),
      getUserSetting(req.user.id, "bank_accounts")
    ]);

    // Calculate analytics data - now grouped by currency
    const analytics = {
      totalInvoices: invoices.length,
      totalCustomers: customers.length,
      totalProjects: projects.length,
      
      // Revenue analytics by currency
      revenueByCurrency: {},
      
      // Payment status analytics by currency
      paidByCurrency: {},
      unpaidByCurrency: {},
      paidCount: 0,
      unpaidCount: 0,
      partialCount: 0,
      
      // Monthly data by currency
      monthlyRevenue: {},
      monthlyInvoices: {},
      
      // Top buyers with currency breakdown
      topBuyers: {},
      
      // Invoice type breakdown
      invoiceTypes: {
        standard: 0,
        po: 0
      },
      
      // Tax type breakdown
      taxTypes: {
        intraState: 0,
        interState: 0,
        export: 0
      }
    };

    // Process invoices for analytics
    invoices.forEach(invoice => {
      const totals = calculateInvoiceTotals(invoice);
      const currency = invoice.currency || 'INR';
      const monthKey = (invoice.invoiceDate || invoice.savedAt || '').slice(0, 7);
      
      // Revenue by currency (keep separate by currency)
      analytics.revenueByCurrency[currency] = (analytics.revenueByCurrency[currency] || 0) + totals.total;
      
      // Payment status by currency
      if (invoice.paymentStatus === 'Paid') {
        analytics.paidCount++;
        analytics.paidByCurrency[currency] = (analytics.paidByCurrency[currency] || 0) + totals.total;
      } else if (invoice.paymentStatus === 'Partial') {
        analytics.partialCount++;
        analytics.unpaidByCurrency[currency] = (analytics.unpaidByCurrency[currency] || 0) + totals.total;
      } else {
        analytics.unpaidCount++;
        analytics.unpaidByCurrency[currency] = (analytics.unpaidByCurrency[currency] || 0) + totals.total;
      }
      
      // Monthly data by currency
      if (monthKey) {
        if (!analytics.monthlyRevenue[monthKey]) {
          analytics.monthlyRevenue[monthKey] = {};
        }
        analytics.monthlyRevenue[monthKey][currency] = (analytics.monthlyRevenue[monthKey][currency] || 0) + totals.total;
        analytics.monthlyInvoices[monthKey] = (analytics.monthlyInvoices[monthKey] || 0) + 1;
      }
      
      // Top buyers with currency breakdown
      const buyerName = invoice.buyer?.customerName || invoice.buyer?.companyName || invoice.buyer?.contactPerson || '(No name)';
      if (!analytics.topBuyers[buyerName]) {
        analytics.topBuyers[buyerName] = {};
      }
      analytics.topBuyers[buyerName][currency] = (analytics.topBuyers[buyerName][currency] || 0) + totals.total;
      
      // Invoice types
      if (invoice.invoiceType === 'po') {
        analytics.invoiceTypes.po++;
      } else {
        analytics.invoiceTypes.standard++;
      }
      
      // Tax types
      const taxType = invoice.taxType || (
        invoice.taxMode === 'intra' ? 'INTRA_STATE' :
        invoice.taxMode === 'inter' ? 'INTER_STATE' :
        invoice.taxMode === 'export' ? 'EXPORT' : ''
      );
      
      if (taxType === 'INTRA_STATE') {
        analytics.taxTypes.intraState++;
      } else if (taxType === 'INTER_STATE') {
        analytics.taxTypes.interState++;
      } else if (taxType === 'EXPORT') {
        analytics.taxTypes.export++;
      }
    });

    // Format top buyers for display - sum across all currencies for sorting
    const topBuyersListWithCurrency = Object.entries(analytics.topBuyers)
      .map(([name, currencyAmounts]) => {
        // Calculate a sort value (use first currency's amount for sorting)
        const currencies = Object.keys(currencyAmounts);
        const primaryCurrency = currencies[0];
        const sortValue = currencyAmounts[primaryCurrency];
        
        return {
          name: name.length > 14 ? name.slice(0, 13) + '…' : name,
          amounts: currencyAmounts,
          sortValue
        };
      })
      .sort((a, b) => b.sortValue - a.sortValue)
      .slice(0, 5);

    // Format monthly data for charts - combine all currencies
    const monthlyRevenueChart = Object.entries(analytics.monthlyRevenue)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, currencyAmounts]) => {
        const monthLabel = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        return {
          month: monthLabel,
          amounts: currencyAmounts
        };
      });

    const monthlyInvoicesChart = Object.entries(analytics.monthlyInvoices)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, count]) => ({
        month: new Date(month + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        count
      }));

    // Recent invoices (last 5)
    const recentInvoices = invoices.slice(0, 5).map(invoice => {
      const totals = calculateInvoiceTotals(invoice);
      return {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        buyerName: invoice.buyer?.customerName || invoice.buyer?.companyName || '(No name)',
        amount: totals.total,
        currency: totals.currency,
        paymentStatus: invoice.paymentStatus || 'Unpaid',
        invoiceDate: invoice.invoiceDate,
        savedAt: invoice.savedAt
      };
    });

    // Format response
    const dashboardData = {
      // Raw data arrays
      invoices: invoices.slice(0, 50), // Limit for performance
      creditNotes: creditNotes.slice(0, 20),
      customers: customers.slice(0, 50),
      projects: projects.slice(0, 50),
      financialYears,
      
      // User settings
      userPlan,
      companyProfiles: companyProfiles || [],
      services: services || [],
      emailTemplates: emailTemplates || [],
      bankAccounts: bankAccounts || [],
      
      // Analytics summary
      analytics: {
        ...analytics,
        topBuyers: topBuyersListWithCurrency,
        monthlyRevenue: monthlyRevenueChart,
        monthlyInvoices: monthlyInvoicesChart,
        recentInvoices
      },
      
      // Current state
      currentFY: fyId ? financialYears.find(fy => fy.id === fyId) : null,
      companyId,
      
      // Metadata
      generatedAt: new Date().toISOString(),
      dataVersion: '1.0'
    };

    res.json({
      success: true,
      data: dashboardData
    });

  } catch (err) {
    console.error('[Dashboard API Error]:', err);
    next(err);
  }
});

export default router;