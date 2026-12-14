// ─────────────────────────────────────────────
// backend/services/emailNotificationService.js
//
// ESM email notification service for expense workflows.
// Sends HTML emails via nodemailer for:
//   - Expense submitted (notify approvers)
//   - Expense approved  (notify employee)
//   - Expense rejected  (notify employee with reason)
//   - Budget alert      (notify managers)
// ─────────────────────────────────────────────
import nodemailer from "nodemailer";

class EmailNotificationService {
  constructor() {
    this.transporter = null;
    this.initialized = false;
  }

  /**
   * Lazily initialize the SMTP transporter.
   * Called automatically before any send operation.
   */
  async initialize() {
    if (this.initialized) return;

    if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
      console.warn("[EmailNotification] SMTP_USER or SMTP_PASSWORD not set — email notifications disabled.");
      return;
    }

    this.transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST || "smtp.gmail.com",
      port:   parseInt(process.env.SMTP_PORT || "587", 10),
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
      tls: { rejectUnauthorized: false },
    });

    try {
      await this.transporter.verify();
      this.initialized = true;
      console.log("[EmailNotification] SMTP transporter ready.");
    } catch (err) {
      console.error("[EmailNotification] SMTP verify failed:", err.message);
      this.transporter = null;
    }
  }

  /** Shared send helper — skips gracefully if SMTP is not configured. */
  async sendEmail({ to, subject, html, attachments = [] }) {
    await this.initialize();
    if (!this.transporter) {
      console.warn(`[EmailNotification] Skipping email to ${to} — SMTP not configured.`);
      return null;
    }

    const from = `"${process.env.COMPANY_NAME || "Smart Billing Desk"}" <${process.env.SMTP_USER}>`;
    try {
      const result = await this.transporter.sendMail({ from, to, subject, html, attachments });
      console.log(`[EmailNotification] Sent "${subject}" → ${to} (${result.messageId})`);
      return result;
    } catch (err) {
      console.error(`[EmailNotification] Failed to send "${subject}" → ${to}:`, err.message);
      throw err;
    }
  }

  // ── Template variable replacement ──────────────────────────────

  /** Replace {{key}} placeholders; format {{currency:key}} and {{date:key}}. */
  render(template, vars) {
    let html = template;
    for (const [k, v] of Object.entries(vars)) {
      html = html.replace(new RegExp(`{{${k}}}`, "g"), v ?? "");
    }
    html = html.replace(/{{currency:(\w+)}}/g, (_, k) => {
      const n = parseFloat(vars[k] || 0);
      return isNaN(n) ? "" : `₹${n.toLocaleString("en-IN")}`;
    });
    html = html.replace(/{{date:(\w+)}}/g, (_, k) => {
      const d = vars[k];
      return d ? new Date(d).toLocaleDateString("en-IN") : "";
    });
    return html;
  }

  // ── Public API ─────────────────────────────────────────────────

  /**
   * Notify one or more approvers that a new expense was submitted.
   * @param {{ expense, employee, approvers: Array<{name,email}>, companyProfile }} opts
   */
  async sendExpenseSubmissionNotification({ expense, employee, approvers, companyProfile }) {
    const subject = `New Expense Submission: ${expense.title || expense.description}`;
    for (const approver of approvers) {
      const html = this.render(TEMPLATES.expenseSubmitted, {
        approverName:       approver.name,
        employeeName:       employee.name || "Team Member",
        expenseDescription: expense.title || expense.description || "",
        expenseAmount:      expense.amount,
        expenseDate:        expense.expense_date || expense.date,
        expenseCategory:    expense.category_name || expense.category || "",
        companyName:        companyProfile?.name || "Company",
        approvalUrl:        `${process.env.APP_URL || "https://smartbillingdesk.com"}/expense-approvals`,
      });
      await this.sendEmail({ to: approver.email, subject, html });
    }
  }

  /**
   * Notify an employee that their expense was approved.
   * @param {{ expense, employee: {name,email}, approver: {name}, companyProfile }} opts
   */
  async sendExpenseApprovalNotification({ expense, employee, approver, companyProfile }) {
    const subject = `Expense Approved: ${expense.title || expense.description}`;
    const html = this.render(TEMPLATES.expenseApproved, {
      employeeName:       employee.name,
      expenseDescription: expense.title || expense.description || "",
      expenseAmount:      expense.amount,
      approverName:       approver?.name || "Your Manager",
      companyName:        companyProfile?.name || "Company",
      expenseUrl:         `${process.env.APP_URL || "https://smartbillingdesk.com"}/expenses`,
    });
    await this.sendEmail({ to: employee.email, subject, html });
  }

  /**
   * Notify an employee that their expense was rejected.
   * @param {{ expense, employee: {name,email}, approver: {name}, rejectionReason, companyProfile }} opts
   */
  async sendExpenseRejectionNotification({ expense, employee, approver, rejectionReason, companyProfile }) {
    const subject = `Expense Rejected: ${expense.title || expense.description}`;
    const html = this.render(TEMPLATES.expenseRejected, {
      employeeName:       employee.name,
      expenseDescription: expense.title || expense.description || "",
      expenseAmount:      expense.amount,
      approverName:       approver?.name || "Your Manager",
      rejectionReason:    rejectionReason || "No reason provided",
      companyName:        companyProfile?.name || "Company",
      expenseUrl:         `${process.env.APP_URL || "https://smartbillingdesk.com"}/expenses`,
    });
    await this.sendEmail({ to: employee.email, subject, html });
  }

  /**
   * Notify managers when a budget category reaches a threshold.
   * @param {{ category, currentAmount, budgetLimit, percentage, recipients: Array<{name,email}>, companyProfile }} opts
   */
  async sendBudgetAlertNotification({ category, currentAmount, budgetLimit, percentage, recipients, companyProfile }) {
    const subject = `Budget Alert: ${category} at ${Math.round(percentage)}%`;
    for (const recipient of recipients) {
      const html = this.render(TEMPLATES.budgetAlert, {
        recipientName: recipient.name,
        category,
        currentAmount,
        budgetLimit,
        percentage:    Math.round(percentage),
        companyName:   companyProfile?.name || "Company",
        dashboardUrl:  `${process.env.APP_URL || "https://smartbillingdesk.com"}/expense-dashboard`,
      });
      await this.sendEmail({ to: recipient.email, subject, html });
    }
  }
}

// ── HTML Templates ─────────────────────────────────────────────────────────────

const SHARED_STYLES = `
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;margin:0;padding:0;background:#f7f8fa}
  .container{max-width:600px;margin:0 auto;background:#fff}
  .content{padding:30px}
  .expense-card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:20px;margin:20px 0}
  .amount{font-size:24px;font-weight:700}
  .btn{display:inline-block;padding:12px 24px;text-decoration:none;border-radius:6px;margin:20px 0;font-weight:600;color:#fff}
  .footer{background:#f1f5f9;padding:20px;text-align:center;color:#64748b;font-size:13px}
`;

const TEMPLATES = {
  expenseSubmitted: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SHARED_STYLES}
    .header{background:#6366f1;color:#fff;padding:20px;text-align:center}
    .amount{color:#6366f1}
    .btn{background:#6366f1}
  </style></head><body><div class="container">
    <div class="header"><h1>New Expense Submission</h1></div>
    <div class="content">
      <p>Hello {{approverName}},</p>
      <p><strong>{{employeeName}}</strong> has submitted a new expense for your approval.</p>
      <div class="expense-card">
        <h3>{{expenseDescription}}</h3>
        <div class="amount">{{currency:expenseAmount}}</div>
        <p><strong>Date:</strong> {{date:expenseDate}}</p>
        <p><strong>Category:</strong> {{expenseCategory}}</p>
      </div>
      <p>Please review and take appropriate action.</p>
      <a href="{{approvalUrl}}" class="btn">Review Expense</a>
    </div>
    <div class="footer"><p>{{companyName}} | Expense Management</p></div>
  </div></body></html>`,

  expenseApproved: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SHARED_STYLES}
    .header{background:#10b981;color:#fff;padding:20px;text-align:center}
    .expense-card{background:#f0fdf4;border-color:#bbf7d0}
    .amount{color:#10b981}
    .btn{background:#10b981}
  </style></head><body><div class="container">
    <div class="header"><h1>✅ Expense Approved</h1></div>
    <div class="content">
      <p>Hello {{employeeName}},</p>
      <p>Your expense has been approved by <strong>{{approverName}}</strong>.</p>
      <div class="expense-card">
        <h3>{{expenseDescription}}</h3>
        <div class="amount">{{currency:expenseAmount}}</div>
        <p>Your expense will be processed for reimbursement.</p>
      </div>
      <a href="{{expenseUrl}}" class="btn">View Expense</a>
    </div>
    <div class="footer"><p>{{companyName}} | Expense Management</p></div>
  </div></body></html>`,

  expenseRejected: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SHARED_STYLES}
    .header{background:#ef4444;color:#fff;padding:20px;text-align:center}
    .expense-card{background:#fef2f2;border-color:#fecaca}
    .amount{color:#ef4444}
    .reason{background:#fff1f2;border-left:4px solid #ef4444;padding:15px;margin:15px 0;border-radius:0 6px 6px 0}
    .btn{background:#6366f1}
  </style></head><body><div class="container">
    <div class="header"><h1>❌ Expense Rejected</h1></div>
    <div class="content">
      <p>Hello {{employeeName}},</p>
      <p>Your expense was rejected by <strong>{{approverName}}</strong>.</p>
      <div class="expense-card">
        <h3>{{expenseDescription}}</h3>
        <div class="amount">{{currency:expenseAmount}}</div>
        <div class="reason"><strong>Rejection Reason:</strong><br>{{rejectionReason}}</div>
      </div>
      <a href="{{expenseUrl}}" class="btn">View Expense</a>
    </div>
    <div class="footer"><p>{{companyName}} | Expense Management</p></div>
  </div></body></html>`,

  budgetAlert: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SHARED_STYLES}
    .header{background:#f59e0b;color:#fff;padding:20px;text-align:center}
    .expense-card{background:#fffbeb;border-color:#fde68a}
    .percentage{font-size:32px;font-weight:700;color:#f59e0b}
    .progress-bar{background:#e5e7eb;height:20px;border-radius:10px;overflow:hidden;margin:10px 0}
    .progress-fill{height:100%;background:#f59e0b}
    .btn{background:#6366f1}
  </style></head><body><div class="container">
    <div class="header"><h1>⚠️ Budget Alert</h1></div>
    <div class="content">
      <p>Hello {{recipientName}},</p>
      <p>The <strong>{{category}}</strong> category has reached a significant portion of its budget.</p>
      <div class="expense-card">
        <h3>{{category}} Budget Status</h3>
        <div class="percentage">{{percentage}}%</div>
        <div class="progress-bar"><div class="progress-fill" style="width:min({{percentage}}%,100%)"></div></div>
        <p><strong>Current Spending:</strong> {{currency:currentAmount}}</p>
        <p><strong>Budget Limit:</strong> {{currency:budgetLimit}}</p>
      </div>
      <a href="{{dashboardUrl}}" class="btn">View Dashboard</a>
    </div>
    <div class="footer"><p>{{companyName}} | Expense Management</p></div>
  </div></body></html>`,
};

export default new EmailNotificationService();
