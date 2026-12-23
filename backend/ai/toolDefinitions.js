export const tools = [
  // ── INVOICES ──────────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_invoice_summary",
      description: "Get total revenue, paid amount, unpaid amount, and invoice count. Use when user asks about total revenue, how much is collected, billing summary, or overall financial overview.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "get_paid_invoices",
      description: "Get all invoices with Paid payment status. Use when user asks about paid invoices, collected payments, or completed bills.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Max records to return, default 10" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_pending_invoices",
      description: "Get all invoices with Unpaid or Partial payment status. Use when user asks about pending payments, outstanding amounts, or unpaid invoices.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Max records to return, default 10" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_overdue_invoices",
      description: "Get invoices that are past their due date and still unpaid or partially paid. Use when user asks about overdue invoices or late payments.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Max records, default 10" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_recent_invoices",
      description: "Get the most recently created invoices. Use when user asks about recent invoices, latest bills, or what was invoiced recently.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Number of invoices to return, default 5" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_invoices_by_customer",
      description: "Get all invoices for a specific customer by name. Use when user asks about invoices for a particular client or company.",
      parameters: {
        type: "object",
        properties: {
          customerName: { type: "string", description: "Customer or company name to search" },
        },
        required: ["customerName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_revenue_by_month",
      description: "Get month-wise revenue breakdown. Use when user asks about monthly revenue, which month had highest billing, or revenue trends.",
      parameters: {
        type: "object",
        properties: {
          year: { type: "number", description: "Year to filter, e.g. 2025" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_gst_summary",
      description: "Get total GST collected — CGST, SGST, IGST breakdown. Use when user asks about GST collected, tax liability, or GST summary.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },

  // ── CUSTOMERS ─────────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_all_customers",
      description: "Get the list of all customers. Use when user asks how many customers they have or wants to see their client list.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Max records, default 20" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_top_customers",
      description: "Get top customers ranked by total invoice value. Use when user asks who their best clients are or which customer generates the most revenue.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Number of top customers, default 5" },
        },
        required: [],
      },
    },
  },

  // ── EXPENSES ──────────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_expense_summary",
      description: "Get total expenses, approved amount, pending amount, and count by status. Use when user asks about total expenses, how much was spent, or expense overview.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "get_pending_expenses",
      description: "Get all expenses submitted or under review waiting for approval. Use when user asks about pending expense approvals.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Max records, default 10" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_expenses_by_category",
      description: "Get expense breakdown by category (Travel, Food, Software, etc.). Use when user asks which category has the most expenses.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },

  // ── EMPLOYEES ─────────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_all_employees",
      description: "Get the list of all employees. Use when user asks how many employees they have or wants to see the team list.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["active", "inactive", "on_leave", "terminated"] },
        },
        required: [],
      },
    },
  },

  // ── PROJECTS ──────────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_all_projects",
      description: "Get all projects with their milestones, budget, client, dates and milestone payment status. Use when user asks about projects, milestones, project budgets, or project progress.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },

  // ── CREATE PROJECT ─────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "prepare_create_project",
      description: "Extract project details from the user's message and return a confirmation summary before creating. Use when user asks to create a new project. Do NOT save yet — just prepare and confirm.",
      parameters: {
        type: "object",
        properties: {
          name:        { type: "string",  description: "Project name" },
          client:      { type: "string",  description: "Client or company name" },
          totalAmount: { type: "number",  description: "Total project budget amount" },
          currency:    { type: "string",  description: "Currency code e.g. INR, USD, AED" },
          startDate:   { type: "string",  description: "Start date in YYYY-MM-DD format" },
          endDate:     { type: "string",  description: "End date in YYYY-MM-DD format" },
          description: { type: "string",  description: "Brief project description" },
        },
        required: ["name", "totalAmount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "confirm_create_project",
      description: "Actually save the project to the database after user confirms. Only call this when user explicitly says yes, confirm, ok, proceed or similar confirmation.",
      parameters: {
        type: "object",
        properties: {
          name:        { type: "string"  },
          client:      { type: "string"  },
          totalAmount: { type: "number"  },
          currency:    { type: "string"  },
          startDate:   { type: "string"  },
          endDate:     { type: "string"  },
          description: { type: "string"  },
        },
        required: ["name", "totalAmount"],
      },
    },
  },

  {
    type: "function",
    function: {
      name: "prepare_delete_project",
      description: "Ask for confirmation before deleting a project. Use when user asks to delete or remove an existing project. Do NOT delete yet — just confirm.",
      parameters: {
        type: "object",
        properties: {
          projectName: { type: "string", description: "Name of the project to delete" },
        },
        required: ["projectName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "confirm_delete_project",
      description: "Actually delete the project from the database after user confirms. Only call this when user explicitly says yes, confirm, ok, proceed or similar confirmation.",
      parameters: {
        type: "object",
        properties: {
          projectName: { type: "string" },
        },
        required: ["projectName"],
      },
    },
  },

  // ── DELETE CUSTOMER ─────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "prepare_delete_customer",
      description: "Ask for confirmation before deleting a customer. Use when user asks to delete or remove an existing customer. Do NOT delete yet — just confirm.",
      parameters: {
        type: "object",
        properties: {
          customerName: { type: "string", description: "Name of the customer or company to delete" },
        },
        required: ["customerName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "confirm_delete_customer",
      description: "Actually delete the customer from the database after user confirms. Only call this when user explicitly says yes, confirm, ok, proceed or similar confirmation.",
      parameters: {
        type: "object",
        properties: {
          customerName: { type: "string" },
        },
        required: ["customerName"],
      },
    },
  },

  // ── CREATE CUSTOMER ─────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "prepare_create_customer",
      description: "Extract customer details from the user's message and return a confirmation summary before creating. Use when user asks to create or add a new customer. Do NOT save yet — just prepare and confirm.",
      parameters: {
        type: "object",
        properties: {
          customer_name: { type: "string", description: "Individual customer name" },
          company_name:  { type: "string", description: "Company or business name" },
          email:         { type: "string", description: "Email address" },
          phone:         { type: "string", description: "Phone number" },
          gstin:         { type: "string", description: "GST Identification Number" },
          address:       { type: "string", description: "Full address" },
          country:       { type: "string", description: "Country, default India" },
        },
        required: ["customer_name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "confirm_create_customer",
      description: "Actually save the customer to the database after user confirms. Only call this when user explicitly says yes, confirm, ok, proceed or similar confirmation.",
      parameters: {
        type: "object",
        properties: {
          customer_name: { type: "string" },
          company_name:  { type: "string" },
          email:         { type: "string" },
          phone:         { type: "string" },
          gstin:         { type: "string" },
          address:       { type: "string" },
          country:       { type: "string" },
        },
        required: ["customer_name"],
      },
    },
  },

  // ── ADD MILESTONE ──────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "prepare_add_milestone",
      description: "Extract milestone details and the target project name from the user's message and return a confirmation summary before adding. Use when user asks to add a milestone to an existing project. Do NOT save yet — just prepare and confirm.",
      parameters: {
        type: "object",
        properties: {
          projectName: { type: "string", description: "Name of the existing project to add the milestone to" },
          milestoneName: { type: "string", description: "Name or title of the milestone" },
          amount:        { type: "number", description: "Payment amount for this milestone" },
          dueDate:       { type: "string", description: "Due date in YYYY-MM-DD format" },
          notes:         { type: "string", description: "Optional notes about the milestone" },
        },
        required: ["projectName", "milestoneName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "confirm_add_milestone",
      description: "Actually add the milestone to the project in the database after user confirms. Only call this when user explicitly says yes, confirm, ok, proceed or similar confirmation.",
      parameters: {
        type: "object",
        properties: {
          projectName:   { type: "string" },
          milestoneName: { type: "string" },
          amount:        { type: "number" },
          dueDate:       { type: "string" },
          notes:         { type: "string" },
        },
        required: ["projectName", "milestoneName"],
      },
    },
  },

  // ── DASHBOARD ─────────────────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_dashboard_summary",
      description: "Get a complete business overview — total invoices, revenue, paid vs unpaid, top customers, recent activity. Use when user asks for a business summary or general overview.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
];
