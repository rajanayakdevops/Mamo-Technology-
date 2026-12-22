# AI Tool Calling Reference — Smart Billing Desk

This document maps every database table and business module to its AI tool definitions.
Use this as the master reference when building `backend/ai/toolDefinitions.js` and `backend/ai/toolExecutor.js`.

---

## Database Schema Overview

| Table | Scoped By | Key Status/Enum Fields |
|---|---|---|
| `invoices` | `user_id`, `company_id`, `financial_year_id` | `invoice_data->paymentStatus`: Paid, Unpaid, Partial, Overdue |
| `customers` | `user_id`, `company_id` | — |
| `credit_notes` | `user_id`, `company_id`, `financial_year_id` | — |
| `projects` | `user_id`, `company_id` | `project_data` (JSONB) |
| `financial_years` | `user_id`, `company_id` | `is_active`, `is_closed` |
| `employees` | `user_id`, `company_id` | `status`: active, inactive, on_leave, terminated |
| `expense_categories` | `user_id`, `company_id` | `is_active` |
| `expenses` | `user_id`, `company_id`, `financial_year_id` | `status`: Draft, Submitted, Under Review, Approved, Rejected, Paid, Cancelled |
| `expense_approvals` | `user_id` | `action`: submitted, under_review, approved, rejected, changes_requested, paid, cancelled |
| `notifications` | `user_id`, `company_id` | `is_read`, `type`: success, error, warning, info |
| `invoice_shares` | `shared_by` (user_id), `company_id` | `share_method`: whatsapp_click, whatsapp_api, email |
| `user_settings` | `user_id` | key-value store (company_profiles_list, bank_accounts, services, etc.) |
| `user_plans` | `user_id` | `status`: active, trial, expired |

> **Important:** Invoices store all their data inside a `invoice_data` JSONB column.
> Fields like `paymentStatus`, `invoiceNumber`, `buyer`, `items`, `gstRate`, `currency`, `invoiceDate` are all inside `invoice_data`.

---

## Module 1 — Invoices

### Key invoice_data fields
```
invoiceNumber, invoiceDate, dueDate, currency, gstRate, taxType (INTRA_STATE / INTER_STATE / EXPORT)
paymentStatus (Paid / Unpaid / Partial / Overdue)
buyer.customerName, buyer.companyName, buyer.email, buyer.phone
items[].description, items[].quantity, items[].rate
totalAmount, paidAmount, balanceDue
```

### Tools

#### `get_pending_invoices`
Get all invoices with Unpaid or Partial payment status.
```json
{
  "name": "get_pending_invoices",
  "description": "Get all invoices that have pending or partial payments. Use when user asks about pending payments, outstanding amounts, or unpaid invoices.",
  "parameters": {
    "paymentStatus": { "type": "string", "enum": ["Unpaid", "Partial", "Overdue"], "description": "Filter by payment status" },
    "limit": { "type": "number", "description": "Max records to return, default 20" }
  },
  "required": []
}
```
**Supabase query:**
```js
supabase.from("invoices").select("*")
  .eq("user_id", userId).eq("company_id", companyId)
  .eq("invoice_data->>paymentStatus", paymentStatus)
  .order("saved_at", { ascending: false }).limit(limit)
```

---

#### `get_invoice_summary`
Get total revenue, paid amount, unpaid amount, and invoice count.
```json
{
  "name": "get_invoice_summary",
  "description": "Get a financial summary of all invoices — total revenue, paid, unpaid, number of invoices. Use when user asks about total revenue, how much is collected, or overall billing summary.",
  "parameters": {
    "financial_year_id": { "type": "string", "description": "Optional. Filter by financial year ID." }
  },
  "required": []
}
```
**Supabase query:**
```js
supabase.from("invoices").select("invoice_data")
  .eq("user_id", userId).eq("company_id", companyId)
// Then aggregate in JS: sum totals, group by paymentStatus
```

---

#### `get_overdue_invoices`
Get invoices where dueDate has passed and payment is not complete.
```json
{
  "name": "get_overdue_invoices",
  "description": "Get invoices that are past their due date and still unpaid or partially paid. Use when user asks about overdue invoices or late payments.",
  "parameters": {
    "limit": { "type": "number", "description": "Max records, default 10" }
  },
  "required": []
}
```
**Supabase query:**
```js
supabase.from("invoices").select("*")
  .eq("user_id", userId).eq("company_id", companyId)
  .lt("invoice_data->>dueDate", new Date().toISOString().split("T")[0])
  .in("invoice_data->>paymentStatus", ["Unpaid", "Partial"])
```

---

#### `get_recent_invoices`
Get the most recently created invoices.
```json
{
  "name": "get_recent_invoices",
  "description": "Get the most recently created invoices. Use when user asks about recent invoices, latest bills, or what was invoiced recently.",
  "parameters": {
    "limit": { "type": "number", "description": "Number of invoices to return, default 5" }
  },
  "required": []
}
```

---

#### `get_invoice_by_number`
Find a specific invoice by its invoice number.
```json
{
  "name": "get_invoice_by_number",
  "description": "Find a specific invoice by its invoice number. Use when user mentions a specific invoice number like INV-001.",
  "parameters": {
    "invoiceNumber": { "type": "string", "description": "The invoice number to search for, e.g. INV-001" }
  },
  "required": ["invoiceNumber"]
}
```

---

#### `get_invoices_by_customer`
Get all invoices for a specific customer.
```json
{
  "name": "get_invoices_by_customer",
  "description": "Get all invoices for a specific customer by name. Use when user asks about invoices for a particular client or company.",
  "parameters": {
    "customerName": { "type": "string", "description": "Customer or company name to search" }
  },
  "required": ["customerName"]
}
```

---

#### `get_revenue_by_month`
Get monthly revenue breakdown.
```json
{
  "name": "get_revenue_by_month",
  "description": "Get month-wise revenue breakdown. Use when user asks about monthly revenue, which month had highest billing, or revenue trends.",
  "parameters": {
    "year": { "type": "number", "description": "Year to filter, e.g. 2025" }
  },
  "required": []
}
```

---

## Module 2 — Customers

### Key columns
```
id, user_id, company_id
customer_data JSONB → customerName, companyName, email, phone, gstin, address
created_at
```

### Tools

#### `get_all_customers`
```json
{
  "name": "get_all_customers",
  "description": "Get the list of all customers. Use when user asks how many customers they have, or wants to see their client list.",
  "parameters": {
    "limit": { "type": "number", "description": "Max records, default 20" }
  },
  "required": []
}
```

---

#### `get_customer_by_name`
```json
{
  "name": "get_customer_by_name",
  "description": "Find a customer by their name or company name. Use when user asks about a specific customer.",
  "parameters": {
    "name": { "type": "string", "description": "Customer name or company name to search" }
  },
  "required": ["name"]
}
```

---

#### `get_top_customers`
Get customers ranked by total invoice value.
```json
{
  "name": "get_top_customers",
  "description": "Get top customers by total billing amount. Use when user asks who their best clients are or which customer generates the most revenue.",
  "parameters": {
    "limit": { "type": "number", "description": "Number of top customers, default 5" }
  },
  "required": []
}
```

---

## Module 3 — Expenses

### Key columns
```
id, user_id, company_id, financial_year_id
expense_number, title, vendor, expense_date
amount, currency, base_amount, tax_amount, tax_pct, gst_included
payment_method: Cash, Credit Card, Debit Card, UPI, Bank Transfer, Petty Cash, Reimbursement, Other
status: Draft, Submitted, Under Review, Approved, Rejected, Paid, Cancelled
employee_id → employees.full_name
category_id → expense_categories.name
submitted_at, approved_at, rejected_at, paid_at
rejection_reason
```

### Tools

#### `get_expense_summary`
```json
{
  "name": "get_expense_summary",
  "description": "Get total expenses, approved amount, pending amount, and count by status. Use when user asks about total expenses, how much was spent, or expense overview.",
  "parameters": {
    "financial_year_id": { "type": "string", "description": "Optional financial year filter" },
    "status": { "type": "string", "enum": ["Draft", "Submitted", "Under Review", "Approved", "Rejected", "Paid", "Cancelled"] }
  },
  "required": []
}
```

---

#### `get_pending_expenses`
```json
{
  "name": "get_pending_expenses",
  "description": "Get all expenses that are submitted or under review and waiting for approval. Use when user asks about pending expense approvals or expenses awaiting review.",
  "parameters": {
    "limit": { "type": "number", "description": "Max records, default 10" }
  },
  "required": []
}
```
**Supabase query:**
```js
supabase.from("expenses").select("*, expense_categories(name), employees(full_name)")
  .eq("user_id", userId).eq("company_id", companyId)
  .in("status", ["Submitted", "Under Review"])
  .order("submitted_at", { ascending: false })
```

---

#### `get_expenses_by_category`
```json
{
  "name": "get_expenses_by_category",
  "description": "Get expense breakdown by category (Travel, Food, Software, etc.). Use when user asks which category has the most expenses or wants a category-wise breakdown.",
  "parameters": {
    "financial_year_id": { "type": "string", "description": "Optional financial year filter" }
  },
  "required": []
}
```

---

#### `get_expenses_by_employee`
```json
{
  "name": "get_expenses_by_employee",
  "description": "Get all expenses submitted by a specific employee. Use when user asks about a particular employee's expenses.",
  "parameters": {
    "employeeName": { "type": "string", "description": "Employee full name to search" }
  },
  "required": ["employeeName"]
}
```

---

#### `get_rejected_expenses`
```json
{
  "name": "get_rejected_expenses",
  "description": "Get all rejected expense claims with rejection reasons. Use when user asks about rejected expenses or why expenses were rejected.",
  "parameters": {
    "limit": { "type": "number", "description": "Max records, default 10" }
  },
  "required": []
}
```

---

#### `get_expense_by_month`
```json
{
  "name": "get_expense_by_month",
  "description": "Get month-wise expense totals. Use when user asks about monthly spending trends or which month had the highest expenses.",
  "parameters": {
    "year": { "type": "number", "description": "Year to filter" }
  },
  "required": []
}
```

---

## Module 4 — Employees

### Key columns
```
id, user_id, company_id
employee_code, full_name, email, phone
department, designation
reporting_manager_id → employees.full_name
joining_date
status: active, inactive, on_leave, terminated
expense_role: employee, manager, owner
has_login_access, login_email
```

### Tools

#### `get_all_employees`
```json
{
  "name": "get_all_employees",
  "description": "Get the list of all employees. Use when user asks how many employees they have or wants to see the team list.",
  "parameters": {
    "status": { "type": "string", "enum": ["active", "inactive", "on_leave", "terminated"], "description": "Optional status filter" }
  },
  "required": []
}
```

---

#### `get_employee_by_name`
```json
{
  "name": "get_employee_by_name",
  "description": "Find an employee by their name. Use when user asks about a specific employee.",
  "parameters": {
    "name": { "type": "string", "description": "Employee full name to search" }
  },
  "required": ["name"]
}
```

---

#### `get_employees_by_department`
```json
{
  "name": "get_employees_by_department",
  "description": "Get all employees in a specific department. Use when user asks about a department's headcount or team members.",
  "parameters": {
    "department": { "type": "string", "description": "Department name" }
  },
  "required": ["department"]
}
```

---

#### `get_employee_expense_summary`
```json
{
  "name": "get_employee_expense_summary",
  "description": "Get total expenses submitted per employee, ranked by amount. Use when user asks which employee has the highest expenses or wants an employee-wise expense report.",
  "parameters": {
    "limit": { "type": "number", "description": "Top N employees, default 5" }
  },
  "required": []
}
```

---

## Module 5 — Projects

### Key columns
```
id, user_id, company_id
project_data JSONB → name, clientName, status, startDate, endDate, totalValue, milestones[]
```

### Tools

#### `get_all_projects`
```json
{
  "name": "get_all_projects",
  "description": "Get all projects. Use when user asks about their projects, active work, or project list.",
  "parameters": {
    "status": { "type": "string", "description": "Optional status filter (active, completed, on_hold)" }
  },
  "required": []
}
```

---

#### `get_project_by_name`
```json
{
  "name": "get_project_by_name",
  "description": "Find a project by its name. Use when user asks about a specific project.",
  "parameters": {
    "name": { "type": "string", "description": "Project name to search" }
  },
  "required": ["name"]
}
```

---

#### `get_project_invoice_summary`
```json
{
  "name": "get_project_invoice_summary",
  "description": "Get all invoices linked to a specific project. Use when user asks how much has been billed for a project or project billing status.",
  "parameters": {
    "projectId": { "type": "string", "description": "Project ID" }
  },
  "required": ["projectId"]
}
```
**Supabase query:**
```js
supabase.from("invoices").select("*")
  .eq("user_id", userId).eq("project_id", projectId)
```

---

## Module 6 — Financial Years

### Key columns
```
id, user_id, company_id
title (e.g. "FY 2025-26"), start_date, end_date
is_active, is_closed
closed_at, closed_by, reopened_at
```

### Tools

#### `get_financial_years`
```json
{
  "name": "get_financial_years",
  "description": "Get all financial years and their status. Use when user asks about financial years, which FY is active, or FY history.",
  "parameters": {},
  "required": []
}
```

---

#### `get_active_financial_year`
```json
{
  "name": "get_active_financial_year",
  "description": "Get the currently active financial year. Use when user asks what the current financial year is.",
  "parameters": {},
  "required": []
}
```

---

## Module 7 — Credit Notes

### Key columns
```
id, user_id, company_id, financial_year_id
note_data JSONB → creditNoteNumber, invoiceNumber, customerName, amount, reason, date
```

### Tools

#### `get_credit_notes`
```json
{
  "name": "get_credit_notes",
  "description": "Get all credit notes issued. Use when user asks about credit notes, refunds, or adjustments made to invoices.",
  "parameters": {
    "limit": { "type": "number", "description": "Max records, default 10" }
  },
  "required": []
}
```

---

## Module 8 — Notifications

### Key columns
```
id, user_id, company_id
type: success, error, warning, info
title, message, data JSONB
is_read, read_at, created_at
```

### Tools

#### `get_unread_notifications`
```json
{
  "name": "get_unread_notifications",
  "description": "Get all unread notifications. Use when user asks about notifications, alerts, or what's new.",
  "parameters": {},
  "required": []
}
```

---

## Module 9 — Dashboard / Analytics

### Tools

#### `get_dashboard_summary`
```json
{
  "name": "get_dashboard_summary",
  "description": "Get a complete business overview — total invoices, revenue, paid vs unpaid, top customers, recent activity. Use when user asks for a business summary, how things are going, or a general overview.",
  "parameters": {
    "financial_year_id": { "type": "string", "description": "Optional financial year filter" }
  },
  "required": []
}
```
**Uses:** existing `/api/rest/v1/dashboard` endpoint logic — reuse `getInvoices`, `getCustomers`, `getProjects` helpers.

---

#### `get_gst_summary`
```json
{
  "name": "get_gst_summary",
  "description": "Get total GST collected — CGST, SGST, IGST breakdown. Use when user asks about GST collected, tax liability, or GST summary.",
  "parameters": {
    "financial_year_id": { "type": "string", "description": "Optional financial year filter" }
  },
  "required": []
}
```
**Logic:** Iterate invoices, compute `gstRate * subtotal`, split by `taxType` (INTRA_STATE → CGST+SGST, INTER_STATE → IGST).

---

## Module 10 — Invoice Shares (WhatsApp / Email)

### Key columns
```
id, invoice_id, invoice_number, customer_id, phone_number
shared_by (user_id), company_id
shared_at, share_method: whatsapp_click, whatsapp_api, email
message_type: invoice, payment_reminder
status: sent, failed
```

### Tools

#### `get_share_history`
```json
{
  "name": "get_share_history",
  "description": "Get history of invoices shared via WhatsApp or email. Use when user asks how many invoices were shared, sent via WhatsApp, or communication history.",
  "parameters": {
    "share_method": { "type": "string", "enum": ["whatsapp_click", "whatsapp_api", "email"] },
    "limit": { "type": "number", "description": "Max records, default 10" }
  },
  "required": []
}
```

---

## Module 11 — User Plan & Settings

### Tools

#### `get_user_plan`
```json
{
  "name": "get_user_plan",
  "description": "Get the user's current subscription plan and status. Use when user asks about their plan, subscription, or account status.",
  "parameters": {},
  "required": []
}
```

---

#### `get_company_profiles`
```json
{
  "name": "get_company_profiles",
  "description": "Get all company profiles set up by the user. Use when user asks about their companies or workspaces.",
  "parameters": {},
  "required": []
}
```
**Supabase query:**
```js
supabase.from("user_settings").select("value")
  .eq("user_id", userId).eq("key", "company_profiles_list").maybeSingle()
```

---

## Natural Language → Tool Mapping

| User says | Tool called |
|---|---|
| "How many pending payments?" | `get_pending_invoices` |
| "Show overdue invoices" | `get_overdue_invoices` |
| "What is my total revenue?" | `get_invoice_summary` |
| "How much GST did I collect?" | `get_gst_summary` |
| "Show invoices for Tata Consultancy" | `get_invoices_by_customer` |
| "Find invoice INV-042" | `get_invoice_by_number` |
| "Which month had highest billing?" | `get_revenue_by_month` |
| "How many customers do I have?" | `get_all_customers` |
| "Who are my top clients?" | `get_top_customers` |
| "Show pending expense approvals" | `get_pending_expenses` |
| "How much did we spend on Travel?" | `get_expenses_by_category` |
| "Show Rahul's expenses" | `get_expenses_by_employee` |
| "How many employees are active?" | `get_all_employees` |
| "Who is in the Sales department?" | `get_employees_by_department` |
| "Show all projects" | `get_all_projects` |
| "How much billed for Project Alpha?" | `get_project_invoice_summary` |
| "What is the current financial year?" | `get_active_financial_year` |
| "Show credit notes" | `get_credit_notes` |
| "Any new notifications?" | `get_unread_notifications` |
| "Give me a business overview" | `get_dashboard_summary` |
| "How many invoices sent on WhatsApp?" | `get_share_history` |
| "What plan am I on?" | `get_user_plan` |

---

## Recommended File Structure

```
backend/
├── ai/
│   ├── toolDefinitions.js    ← export const tools = [ ... ] (all tool schemas above)
│   ├── toolExecutor.js       ← switch(toolName) → calls supabase queries
│   └── aiService.js          ← OpenAI chat loop with tool_choice handling
└── routes/
    └── ai.js                 ← POST /api/ai/chat  (requireAuth)
```

---

## Security Rules (Non-Negotiable)

1. `user_id` and `company_id` always come from `req.user` (JWT) — never from the request body.
2. The AI never gets direct database access — it only calls named tools.
3. The AI never executes arbitrary SQL.
4. Every tool executor function validates that the result belongs to the authenticated user.
5. Tool results are summarized before being sent back to OpenAI — never send raw PII in bulk.

---

## Next Steps

1. Create `backend/ai/toolDefinitions.js` — export the tools array
2. Create `backend/ai/toolExecutor.js` — implement each tool as a function
3. Create `backend/ai/aiService.js` — OpenAI chat loop (send message → get tool call → execute → send result → get final answer)
4. Create `backend/routes/ai.js` — mount at `POST /api/ai/chat`
5. Mount in `server.js`
6. Build React `AIAssistant` component — microphone → STT → POST to `/api/ai/chat` → TTS
