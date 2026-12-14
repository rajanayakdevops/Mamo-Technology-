// ─────────────────────────────────────────────
// siteContent.js — copy for the public website.
// Every feature listed here exists in the app today. Items that depend on an
// external connection are labelled as such (status: "connect").
// ─────────────────────────────────────────────

export const SITE_PAGES = {
  home:     { path: "/",                     title: "SmartBillingDesk — GST & UAE VAT Billing Software",
              description: "Invoices, credit notes, e-way bills, VAT reports, expenses and projects for businesses in India and the UAE." },
  features: { path: "/features",             title: "Features — SmartBillingDesk",
              description: "Every SmartBillingDesk feature: GST & VAT invoicing, credit notes, receipts, e-way bills, expenses, projects, reports and integrations." },
  india:    { path: "/gst-billing-software", title: "GST Billing Software for India — SmartBillingDesk",
              description: "GST invoices with automatic CGST/SGST/IGST, GSTIN lookup, HSN/SAC codes, export invoices under LUT, credit notes and e-way bills." },
  uae:      { path: "/uae-vat-invoicing",    title: "UAE VAT Invoicing Software — SmartBillingDesk",
              description: "Bilingual UAE tax invoices with TRN, 5% VAT, zero-rated, exempt and reverse charge, tax credit notes, VAT reports and PINT AE e-invoice files." },
  pricing:  { path: "/plans",                title: "Pricing — SmartBillingDesk",
              description: "Start with a free 30-day trial. Growth ₹299/month, Pro ₹499/month." },
  about:    { path: "/about",                title: "About — SmartBillingDesk",
              description: "Why we built SmartBillingDesk and how we approach accuracy, compliance and privacy." },
  contact:  { path: "/contact",              title: "Contact — SmartBillingDesk",
              description: "Talk to the SmartBillingDesk team about sales, support or billing." },
};

export const NAV = [
  { page: "features", label: "Features" },
  { page: "india", label: "India GST" },
  { page: "uae", label: "UAE VAT" },
  { page: "pricing", label: "Pricing" },
  { page: "about", label: "About" },
  { page: "contact", label: "Contact" },
];

/** icon keys map to lucide icons in MarketingSite.jsx */
export const FEATURE_GROUPS = [
  {
    id: "invoicing", icon: "file", title: "Invoicing",
    intro: "Create professional invoices with a live preview and export them as print-ready PDFs.",
    items: [
      ["Live invoice editor", "Edit on the left, see the finished invoice on the right as you type."],
      ["Invoice types", "GST invoices, export invoices under LUT or with IGST, proforma, PO-based and project milestone invoices."],
      ["HSN / SAC codes", "Add HSN or SAC per line, with an automatic HSN/SAC tax summary on the invoice."],
      ["Discounts & charges", "Line discounts by % or amount, additional charges and round-off."],
      ["Multi-currency", "Bill in INR, USD or EUR (India) and AED or foreign currency with AED equivalents (UAE)."],
      ["Ship-to / consignee", "Separate billing and shipping details for goods and logistics invoices."],
      ["Smart numbering", "Service-wise prefixes with financial-year suffixes in India; sequential, locked numbers in the UAE."],
      ["Branding", "Your logo, signature, company stamp, payment QR code and multiple bank accounts."],
      ["PDF export", "One-click PDF, or download many invoices at once as a ZIP."],
      ["Copy invoice", "Duplicate a past invoice to bill a repeat client in seconds."],
    ],
  },
  {
    id: "paid", icon: "wallet", title: "Getting paid",
    intro: "Send invoices where your clients are and always know what is outstanding.",
    items: [
      ["Email invoices", "Send the PDF straight from the app using reusable email templates."],
      ["WhatsApp sharing", "Share invoices and payment reminders on WhatsApp."],
      ["Secure share links", "Share a time-limited link to the invoice PDF."],
      ["Payment tracking", "Mark invoices paid, partly paid or unpaid; record payment mode, date and reference."],
      ["Receipts", "Every payment received in one list, with printable receipts."],
      ["Overdue alerts", "See overdue invoices and the total outstanding at a glance on the dashboard."],
    ],
  },
  {
    id: "credit", icon: "receipt", title: "Credit notes",
    intro: "Correct or reduce an invoice the proper way — with a credit note linked to it.",
    items: [
      ["Linked credit notes", "Raise a credit note against any invoice and apply it to the balance."],
      ["Invoice + credit note PDF", "Download the invoice and its credit note together as one package."],
      ["UAE tax credit notes", "VAT is reversed automatically, and crediting more than the invoice is blocked."],
    ],
  },
  {
    id: "customers", icon: "users", title: "Customers & projects",
    intro: "Keep client details in one place and bill projects milestone by milestone.",
    items: [
      ["Customer directory", "Save customers once and pick them when invoicing."],
      ["GSTIN auto-fill", "Enter a GSTIN to verify it and fill in the business name, state and address."],
      ["UAE customers", "TRN, VAT registration, emirate and default VAT treatment per customer."],
      ["Projects & milestones", "Plan project milestones and create an invoice from each one."],
    ],
  },
  {
    id: "expenses", icon: "card", title: "Expenses & team",
    intro: "Track company spending with a proper approval workflow.",
    items: [
      ["Expense tracking", "Record expenses with GST/VAT, vendor details and receipt attachments."],
      ["Approvals", "Employees submit, managers approve or reject, and every step is recorded."],
      ["Employee accounts", "Give employees their own login with role-based access."],
      ["Categories", "Organise spending with your own expense categories."],
      ["Expense dashboard & reports", "See spending by category, employee, project and period."],
      ["UAE input VAT", "Supplier TRN and recoverable / non-recoverable VAT — never assumed recoverable."],
    ],
  },
  {
    id: "reports", icon: "chart", title: "Dashboard & reports",
    intro: "A clear view of revenue, collections and tax for each company.",
    items: [
      ["Revenue dashboard", "Billed revenue, collections, outstanding, overdue and tax output with monthly trends."],
      ["FY, month or all-time views", "Switch the dashboard between financial year, month and all time."],
      ["Top clients & status", "See your biggest clients and how many invoices are paid, partial or unpaid."],
      ["Financial years", "Open and close financial years; closed years are protected from edits."],
      ["UAE VAT reports", "VAT summary, sales and purchase VAT, transactions, credit notes and customer tax reports — export to CSV, Excel or PDF."],
    ],
  },
  {
    id: "india", icon: "india", title: "India compliance",
    intro: "Built around GST from the start.",
    items: [
      ["Automatic CGST / SGST / IGST", "Intra-state or inter-state tax is worked out from the seller state and place of supply."],
      ["Export invoices", "Export of services under LUT or with IGST, with the right declaration."],
      ["E-way bills", "Prepare an e-way bill from an invoice, validate Part A and Part B, record the portal EWB number, track validity, and cancel or extend it."],
      ["E-way bill print", "A clean e-way bill document laid out like the official print."],
      ["Direct portal generation", "Generating e-way bills directly on the government portal needs a GST Suvidha Provider (GSP) connection.", "connect"],
    ],
  },
  {
    id: "uae", icon: "uae", title: "UAE compliance",
    intro: "UAE VAT handled properly, from the invoice to the VAT return.",
    items: [
      ["Bilingual tax invoices", "English / Arabic Tax Invoice, Simplified Tax Invoice, Invoice (non-VAT-registered), Proforma and Commercial Invoice."],
      ["All VAT treatments", "5% standard rate, zero-rated, exempt, out of scope and reverse charge."],
      ["Accurate VAT maths", "Exact decimal arithmetic, prices inclusive or exclusive of VAT, and invoice-level discounts."],
      ["Locked numbering", "Issued invoices get a sequential number, are locked, and can only be corrected with a tax credit note."],
      ["VAT dashboard", "Output VAT, input VAT, recoverable VAT and net VAT payable for any period."],
      ["E-invoice files (PINT AE)", "Generate and validate structured e-invoices in the UAE PINT AE format."],
      ["E-invoice transmission", "Sending e-invoices to the network needs an Accredited Service Provider connection.", "connect"],
      ["Delivery notes", "Delivery notes, dispatch notes, shipment and transport documents linked to invoices."],
    ],
  },
  {
    id: "workspace", icon: "building", title: "Workspace, security & integrations",
    intro: "Run more than one business — in more than one country — from a single login.",
    items: [
      ["Multiple companies", "Up to 5 company workspaces, each with its own data, numbering and settings."],
      ["Country per company", "Each company is set to India (GST, INR) or the UAE (VAT, AED); data never mixes."],
      ["Google Drive backup", "Back up invoice PDFs to your own Google Drive automatically, organised by company and year."],
      ["Bulk CSV import", "Import many invoices at once from a spreadsheet using our template."],
      ["Notifications", "Real-time in-app and browser notifications for approvals and payments."],
      ["Secure sign-in", "Email or Google sign-in; every record is scoped to your account."],
      ["Audit trail", "Key compliance actions such as issuing invoices and changing tax settings are logged."],
    ],
  },
];

export const PLANS = [
  {
    id: "starter", name: "Starter", price: 0, period: "for 30 days", tagline: "Try SmartBillingDesk free — no card needed.",
    cta: "Start free trial",
    features: ["Free for 30 days", "Up to 5 invoices / month", "1 company", "PDF export", "GST (CGST / SGST / IGST) or UAE VAT", "Dashboard", "Signature & stamp on invoices", "Email support"],
  },
  {
    id: "growth", name: "Growth", price: 299, period: "/ month", tagline: "For freelancers and small teams billing every week.", popular: true,
    cta: "Choose Growth",
    features: ["Up to 50 invoices / month", "3 companies", "PDF export + email delivery", "Google Drive backup", "Multi-currency invoicing", "Email templates", "Service categories & CSV export", "Signature & stamp on invoices", "Priority email support"],
  },
  {
    id: "pro", name: "Pro", price: 499, period: "/ month", tagline: "For businesses that need everything, without limits.",
    cta: "Choose Pro",
    features: ["Unlimited invoices", "5 companies", "Everything in Growth", "WhatsApp invoice sharing", "Import invoices", "Dedicated priority support"],
  },
];

export const COMPARISON = [
  ["Invoices per month", "5", "50", "Unlimited"],
  ["Company workspaces", "1", "3", "5"],
  ["India GST invoicing", true, true, true],
  ["UAE VAT invoicing", true, true, true],
  ["PDF export", true, true, true],
  ["Email delivery & templates", false, true, true],
  ["Google Drive backup", false, true, true],
  ["Multi-currency", false, true, true],
  ["WhatsApp sharing", false, false, true],
  ["Invoice import", false, false, true],
  ["Support", "Email", "Priority email", "Dedicated priority"],
];

export const FAQS = [
  ["Can I use SmartBillingDesk for both India and the UAE?",
    "Yes. Each company workspace is set to India or the UAE. An Indian company uses GST and INR; a UAE company uses VAT and AED, with bilingual tax invoices. The data of each company is kept separate."],
  ["Does it calculate CGST, SGST and IGST automatically?",
    "Yes. The tax type is worked out from your state and the place of supply, and the invoice shows the right split with an HSN/SAC summary."],
  ["Can I generate e-way bills?",
    "You can prepare and validate e-way bills from your invoices, record the EWB number generated on the official portal and track its validity. Generating directly on the portal needs a GSP connection."],
  ["Is a PDF invoice a UAE e-invoice?",
    "No. Under the UAE e-invoicing mandate, invoices must be exchanged in a structured format (PINT AE) through an Accredited Service Provider. SmartBillingDesk generates and validates PINT AE files; sending them requires an ASP connection."],
  ["Is there a free trial?",
    "Yes — the Starter plan is free for 30 days and needs no credit card."],
  ["Where is my data stored and who can see it?",
    "Your data is stored in a secured cloud database and every record is tied to your account. You can also back up invoice PDFs to your own Google Drive."],
];
