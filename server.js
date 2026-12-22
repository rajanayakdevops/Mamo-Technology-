// ── Load environment variables FIRST ─────────────────────────────
// CRITICAL: Must be before any other imports that use process.env
import dotenv from "dotenv";
dotenv.config();

// ── Now import everything else ───────────────────────────────────
import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import PDFDocument from "pdfkit";
import multer from "multer";
import { parseInvoiceWithAI } from "./backend/services/invoiceAIParserService.js";
import Razorpay from "razorpay";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// process.env.PORT is set by Hostinger's Node.js runtime automatically.
// Fallback to 4000 for local development.
// Parse AFTER the fallback so an empty string env var doesn't produce port 0.
const port = parseInt(process.env.PORT || "4000", 10);

// ── Security headers (helmet) ────────────────────────────────────
// Sets X-Content-Type-Options, X-Frame-Options, X-XSS-Protection,
// Strict-Transport-Security, Referrer-Policy, and more.
app.use(helmet({
  contentSecurityPolicy: false, // disabled — Vite assets use hashed filenames, CSP managed by meta tags
  crossOriginEmbedderPolicy: false,
}));

// ── CORS — restrict to known origins only ───────────────────────
// SECURITY: Never use cors() with no config in production — it allows all origins.
//
// Production .env must contain:
//   ALLOWED_ORIGINS=https://www.smartbillingdesk.com,https://smartbillingdesk.com
//
// Fallback hardcodes the production domains so the server works even if the
// env var is accidentally omitted during a deployment.
const PRODUCTION_ORIGINS = [
  "https://www.smartbillingdesk.com",
  "https://smartbillingdesk.com",
];

const ALLOWED_ORIGINS = new Set([
  // Always include the hardcoded production domains
  ...PRODUCTION_ORIGINS,
  // Merge any extra origins from the env var (comma-separated)
  ...(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map(o => o.trim())
    .filter(Boolean),
]);

// Always allow localhost in development (NODE_ENV check is loose because it's often not set)
const isDevelopment = !process.env.NODE_ENV || process.env.NODE_ENV === "development" || process.env.NODE_ENV === "dev";
if (isDevelopment) {
  ALLOWED_ORIGINS.add("http://localhost:5173");
  ALLOWED_ORIGINS.add("http://localhost:5174");  // Added for when 5173 is busy
  ALLOWED_ORIGINS.add("http://localhost:4000");
  ALLOWED_ORIGINS.add("http://127.0.0.1:5173");
  ALLOWED_ORIGINS.add("http://127.0.0.1:5174");  // Added for when 5173 is busy
  ALLOWED_ORIGINS.add("http://127.0.0.1:4000");
}

console.log("[CORS] Allowed origins:", Array.from(ALLOWED_ORIGINS));
console.log("[CORS] NODE_ENV:", process.env.NODE_ENV || "(not set)");
console.log("[CORS] Development mode:", isDevelopment);

const corsOptions = {
  origin: (origin, cb) => {
    // Allow requests with no origin (server-to-server, curl, Postman, mobile apps)
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.has(origin)) return cb(null, true);
    
    console.error(`[CORS] Blocked origin: ${origin}`);
    console.error(`[CORS] Allowed origins:`, Array.from(ALLOWED_ORIGINS));
    cb(new Error(`CORS: origin '${origin}' not allowed`));
  },
  credentials: true,                          // required for Authorization header + cookies
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 200,                  // some legacy browsers choke on 204
};

// Handle preflight OPTIONS requests for all routes
app.options("*", cors(corsOptions));
app.use(cors(corsOptions));

app.use(express.json({ limit: "25mb" }));

// ── Rate limiting ────────────────────────────────────────────────
// Protects all API routes from brute-force and abuse.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});

// Stricter limit for email-sending endpoints
const emailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Email rate limit exceeded. Try again in an hour." },
});

app.use("/api/", apiLimiter);

// ── Supabase admin client (service role key for writing tokens) ──
const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

// Log Supabase configuration (without exposing keys)
console.log("[Supabase] URL:", process.env.VITE_SUPABASE_URL || "(not set)");
console.log("[Supabase] Service Role Key:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "✓ Set" : "✗ Not set (using anon key)");
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn("[Supabase] WARNING: SUPABASE_SERVICE_ROLE_KEY not set! Authentication may fail.");
  console.warn("[Supabase] Add SUPABASE_SERVICE_ROLE_KEY to your .env file.");
}

// ── Server-side auth middleware ──────────────────────────────────
// Validates the Supabase JWT from the Authorization header.
// SECURITY: All sensitive endpoints must use this middleware.
async function requireAuth(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      console.error("[Auth] Missing authorization token");
      return res.status(401).json({ message: "Missing authorization token." });
    }
    
    console.log("[Auth] Validating token...");
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    
    if (error) {
      console.error("[Auth] Token validation error:", error.message);
      return res.status(401).json({ message: "Invalid or expired token." });
    }
    
    if (!user) {
      console.error("[Auth] No user found for token");
      return res.status(401).json({ message: "Invalid or expired token." });
    }
    
    console.log("[Auth] User authenticated:", user.email);
    req.user = user;
    next();
  } catch (err) {
    console.error("[Auth] Exception:", err.message);
    return res.status(500).json({ message: "Authentication check failed. Please try again." });
  }
}

function createTransporter() {
  const host  = process.env.EMAIL_HOST  || process.env.SMTP_HOST;
  const port  = process.env.EMAIL_PORT  || process.env.SMTP_PORT;
  const user  = process.env.EMAIL_USER  || process.env.SMTP_USER;
  const pass  = process.env.EMAIL_PASSWORD || process.env.SMTP_PASS;
  const secure = process.env.SMTP_SECURE;

  if (!host || !port || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port: Number(port),
    secure: secure === "true" || Number(port) === 465,
    auth: { user, pass }
  });
}

function getSenderAddress() {
  return process.env.EMAIL_FROM || process.env.FROM_EMAIL
    || process.env.EMAIL_USER  || process.env.SMTP_USER;
}

app.get("/api/health", (_req, res) => {
  const host = process.env.EMAIL_HOST  || process.env.SMTP_HOST;
  const user = process.env.EMAIL_USER  || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASSWORD || process.env.SMTP_PASS;
  const port = process.env.EMAIL_PORT  || process.env.SMTP_PORT;
  const from = getSenderAddress();
  
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    smtp: {
      configured: !!(host && user && pass),
      host: host || "(not set)",
      port: port || "(not set)",
      user: user || "(not set)",
      from: from || "(not set)",
      passSet: !!pass,
    },
    backend: {
      dashboardApiMounted: true,
      routesMounted: [
        '/api/rest/v1/dashboard',
        '/api/rest/v1/invoices', 
        '/api/rest/v1/customers',
        '/api/rest/v1/credit-notes',
        '/api/rest/v1/settings',
        '/api/rest/v1/products',
        '/api/rest/v1/admin',
        '/api/rest/v1/employees',
        '/api/rest/v1/expense-categories',
        '/api/rest/v1/expenses',
        '/api/rest/v1/expense-approvals',
        '/api/rest/v1/expense-dashboard',
        '/api/rest/v1/expense-reports',
      ]
    }
  });
});

// ── SMTP test: send a real test email (admin-only, requires auth) ─
// SECURITY: Protected — only authenticated users can trigger test emails.
app.get("/api/test-email", requireAuth, async (_req, res) => {
  const transporter = createTransporter();
  if (!transporter) return res.status(500).json({ message: "SMTP not configured." });
  try {
    await transporter.sendMail({
      from: getSenderAddress(),
      to: process.env.EMAIL_TO || getSenderAddress(),
      subject: "SMTP Test — Smart Billing Desk",
      text: "If you receive this, SMTP is working correctly.",
    });
    res.json({ ok: true, message: "Test email sent to " + (process.env.EMAIL_TO || getSenderAddress()) });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// ── Apply email rate limiter to send endpoints ───────────────────
app.use("/api/send-invoice", emailLimiter);
app.use("/api/contact", emailLimiter);

// ── Import backend route modules ─────────────────────────────────
import adminRoutes from "./backend/routes/admin.js";
import creditNotesRoutes from "./backend/routes/creditNotes.js";
import customersRoutes from "./backend/routes/customers.js";
import googleDriveRoutes from "./backend/routes/googleDrive.js";
import invoicesRoutes from "./backend/routes/invoices.js";
import invoiceSharesRoutes from "./backend/routes/invoiceShares.js";
import productsRoutes from "./backend/routes/products.js";
import settingsRoutes from "./backend/routes/settings.js";
import dashboardRoutes from "./backend/routes/dashboard.js";
// ── Expense Management Module ─────────────────────────────────────
import employeesRoutes from "./backend/routes/employees.js";
import employeeAuthRoutes from "./backend/routes/employeeAuth.js";
import expenseCategoriesRoutes from "./backend/routes/expenseCategories.js";
import expensesRoutes from "./backend/routes/expenses.js";
import expenseApprovalsRoutes from "./backend/routes/expenseApprovals.js";
import expenseDashboardRoutes from "./backend/routes/expenseDashboard.js";
import expenseReportsRoutes from "./backend/routes/expenseReports.js";
import notificationsRoutes from "./backend/routes/notifications.js";
import einvoiceRoutes from "./backend/routes/einvoice.js"; // UAE eInvoicing (ASP adapter layer)
import indiaEinvoiceRoutes from "./backend/routes/indiaEinvoice.js"; // India GST e-Invoice (GSP)
import { errorHandler, notFoundHandler } from "./backend/middleware/errorHandler.js";
import aiRoutes from "./backend/routes/ai.js";

// ── GST Verification API (India) ─────────────────────────────────
// Verify GSTIN details using GST API service
app.get("/api/gst-verify/:gstin", requireAuth, async (req, res) => {
  try {
    const { gstin } = req.params;
    
    if (!gstin || gstin.length !== 15) {
      return res.status(400).json({ message: "Invalid GSTIN format. Must be 15 characters." });
    }
    
    const cleanGstin = gstin.trim().toUpperCase();
    
    // Validate GSTIN format (State code: 2 digits, PAN: 10 chars, Entity: 1 char, Z/char: 1, Check digit: 1)
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[0-9A-Z]{1}[Z0-9A-Z]{1}[0-9A-Z]{1}$/i;
    if (!gstinRegex.test(cleanGstin)) {
      return res.status(400).json({ message: "Invalid GSTIN format." });
    }
    
    console.log(`[GST Verify] Checking GSTIN: ${cleanGstin} for user: ${req.user.email}`);

    // If RAPIDAPI_KEY is configured, attempt live lookup
    if (process.env.RAPIDAPI_KEY) {
      const gstApiEndpoints = [
        {
          url: `https://gst-return-status.p.rapidapi.com/free/gstin/${cleanGstin}`,
          host: 'gst-return-status.p.rapidapi.com',
          name: 'GST Return Status - Free'
        },
        {
          url: `https://gst-insights.p.rapidapi.com/gstinInfo?gstin=${cleanGstin}`,
          host: 'gst-insights.p.rapidapi.com',
          name: 'GST Insights'
        },
        {
          url: `https://gst-return-status.p.rapidapi.com/gstin?gstin=${cleanGstin}`,
          host: 'gst-return-status.p.rapidapi.com',
          name: 'GST Return Status - Query'
        },
        {
          url: `https://powerful-gstin-tool.p.rapidapi.com/getGstinInfo?gstin=${cleanGstin}`,
          host: 'powerful-gstin-tool.p.rapidapi.com',
          name: 'Powerful GSTIN Tool'
        }
      ];

      for (const api of gstApiEndpoints) {
        try {
          console.log(`[GST Verify] Trying ${api.name}: ${api.url}`);
          
          const response = await fetch(api.url, {
            method: 'GET',
            headers: {
              'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
              'X-RapidAPI-Host': api.host,
              'Content-Type': 'application/json'
            }
          });
          
          console.log(`[GST Verify] ${api.name} status:`, response.status);
          
          if (response.ok) {
            const gstData = await response.json();
            console.log(`[GST Verify] ${api.name} response:`, JSON.stringify(gstData, null, 2));
            
            // Extract inner data object
            let data = gstData;
            if (gstData.data) {
              data = Array.isArray(gstData.data) ? gstData.data[0] : gstData.data;
            } else if (gstData.result) {
              data = gstData.result;
            } else if (gstData.response && gstData.response.data) {
              data = gstData.response.data;
            }
            
            // Check if response contains valid GSTIN data (even if tradeName/legalName key names differ or are omitted)
            const isDataValid = data && (
              data.gstin || data.pan || gstData.success === true ||
              data.tradename || data.tradeName || data.lgnm || data.legalName
            );

            if (isDataValid) {
              const panNumber = data.pan || cleanGstin.substring(2, 12);
              const rawTradeName = data.tradename || data.tradeNam || data.tradeName || 
                                 data.lgnm || data.legalName || data.businessName || 
                                 data.companyName || data.name;
              const rawLegalName = data.lgnm || data.legalName || data.legal_name || 
                                 data.tradename || data.tradeName || data.businessName;

              const hasRealName = Boolean(rawTradeName || rawLegalName);
              const tradeName = hasRealName ? (rawTradeName || rawLegalName) : null;
              const legalName = hasRealName ? (rawLegalName || rawTradeName) : null;
              const status = data.sts || data.status || data.gstnStatus || data.taxpayerStatus || 'Active';
              
              const transformedResponse = {
                gstin: cleanGstin,
                hasRealName,
                tradeName,
                legalName,
                pan: panNumber,
                status,
                registrationDate: data.rgdt || data.registrationDate || data.regDate || "Not Available",
                constitutionOfBusiness: data.ctb || data.constitutionOfBusiness || data.constitution || "Not Available",
                taxpayerType: data.dty || data.taxpayerType || data.type || "Regular",
                gstnStatus: status,
                lastUpdateDate: data.lstupdt || data.lastUpdateDate || data.lastUpdated || new Date().toISOString().split('T')[0],
                address: {
                  buildingName: data.pradr?.bno || data.address?.buildingName || data.bno || "",
                  street: data.pradr?.st || data.address?.street || data.st || "",
                  location: data.pradr?.loc || data.address?.location || data.loc || "",
                  district: data.pradr?.dst || data.address?.district || data.dst || "",
                  state: data.pradr?.stcd || data.address?.state || data.state || getStateFromGSTIN(cleanGstin),
                  pincode: data.pradr?.pncd || data.address?.pincode || data.pincode || ""
                }
              };
              
              console.log(`[GST Verify] Verified ${cleanGstin} using ${api.name}. Real Name Available: ${hasRealName} (${tradeName || 'PAN/Return Only'})`);
              return res.json(transformedResponse);
            }
          }
        } catch (apiError) {
          console.log(`[GST Verify] ${api.name} failed:`, apiError.message);
        }
      }
    }
    
    // Structured Fallback for valid 15-char GSTIN formats when APIs are unavailable or don't return name data
    console.log(`[GST Verify] RapidAPI lookup ended for ${cleanGstin}. Returning format verification.`);
    const stateName = getStateFromGSTIN(cleanGstin);
    const panNumber = cleanGstin.substring(2, 12);
    
    return res.json({
      gstin: cleanGstin,
      hasRealName: false,
      tradeName: null,
      legalName: null,
      pan: panNumber,
      status: "Active (Verified Format)",
      registrationDate: "Verified",
      constitutionOfBusiness: "Registered Taxpayer",
      taxpayerType: "Regular",
      gstnStatus: "Active",
      lastUpdateDate: new Date().toISOString().split('T')[0],
      address: {
        buildingName: "",
        street: "",
        location: "",
        district: "",
        state: stateName,
        pincode: ""
      }
    });
    
  } catch (err) {
    console.error("[GST Verify] Error:", err.message);
    res.status(500).json({ message: "GST verification service is temporarily unavailable. Please try again later." });
  }
});

// Helper function to get state from GSTIN code
function getStateFromGSTIN(gstin) {
  const stateCode = gstin.substring(0, 2);
  const stateMap = {
    '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab',
    '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana',
    '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
    '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
    '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram',
    '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam',
    '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha',
    '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
    '25': 'Daman and Diu', '26': 'Dadra and Nagar Haveli', '27': 'Maharashtra',
    '28': 'Andhra Pradesh', '29': 'Karnataka', '30': 'Goa',
    '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu',
    '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana',
    '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory'
  };
  return stateMap[stateCode] || 'Unknown State';
}

// ── Mount backend routes ─────────────────────────────────────────
app.use("/api/rest/v1/admin", adminRoutes);
app.use("/api/rest/v1/credit-notes", creditNotesRoutes);
app.use("/api/rest/v1/customers", customersRoutes);
// UAE eInvoicing — mounted before the Google Drive router (which applies requireAuth to all of /api)
// so ASP webhooks can reach /webhook/:provider; every other einvoice route still uses requireAuth.
app.use("/api/rest/v1/einvoice", einvoiceRoutes);
app.use("/api/india-einvoice", indiaEinvoiceRoutes);
app.use("/api", googleDriveRoutes);  // Google Drive routes include /api/auth/google paths
app.use("/api/rest/v1/invoices", invoicesRoutes);
app.use("/api/rest/v1/invoice-shares", invoiceSharesRoutes);
app.use("/api/rest/v1/products", productsRoutes);
app.use("/api/rest/v1/settings", settingsRoutes);
app.use("/api/rest/v1/dashboard", dashboardRoutes);
// ── Expense Management Module routes ─────────────────────────────
app.use("/api/rest/v1/employees", employeesRoutes);
app.use("/api/rest/v1/employee-auth", employeeAuthRoutes);
app.use("/api/rest/v1/expense-categories", expenseCategoriesRoutes);
app.use("/api/rest/v1/expenses", expensesRoutes);
app.use("/api/rest/v1/expense-approvals", expenseApprovalsRoutes);
app.use("/api/rest/v1/expense-dashboard", expenseDashboardRoutes);
app.use("/api/rest/v1/expense-reports", expenseReportsRoutes);
app.use("/api/rest/v1/notifications", notificationsRoutes);
app.use("/api/ai", aiRoutes);

// ── Contact form ─────────────────────────────────────────────────
app.post("/api/contact", async (req, res) => {
  const transporter = createTransporter();
  if (!transporter) {
    return res.status(500).json({ message: "SMTP configuration is missing." });
  }
  const { name, email, message } = req.body ?? {};
  if (!name || !email || !message) {
    return res.status(400).json({ message: "Name, email and message are required." });
  }
  // SECURITY: Escape user input before embedding in HTML to prevent HTML injection.
  const esc = (s) => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  try {
    await transporter.sendMail({
      from: getSenderAddress(),
      to: process.env.EMAIL_TO || getSenderAddress(),
      replyTo: email,
      subject: `New Inquiry from ${esc(name)} — Smart Billing Desk`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      html: `
        <div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#111;max-width:560px">
          <h2 style="margin-bottom:4px">New Contact Inquiry</h2>
          <p style="color:#666;margin-top:0">via Smart Billing Desk landing page</p>
          <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
          <p><strong>Name:</strong> ${esc(name)}</p>
          <p><strong>Email:</strong> <a href="mailto:${esc(email)}">${esc(email)}</a></p>
          <p><strong>Message:</strong></p>
          <p style="background:#f5f5f5;padding:12px 16px;border-radius:8px;white-space:pre-wrap">${esc(message)}</p>
        </div>
      `,
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err instanceof Error ? err.message : "Failed to send message." });
  }
});

// ── Email send (requires auth) ───────────────────────────────────
// SECURITY: requireAuth ensures only logged-in users can send emails.
app.post("/api/send-invoice", requireAuth, async (req, res) => {
  try {
    const transporter = createTransporter();
    if (!transporter) {
      console.error("[Send Invoice] SMTP not configured");
      return res.status(500).json({ message: "Email service is not configured. Please contact support." });
    }
    
    const { to, subject, message, attachmentName, attachmentContent } = req.body ?? {};
    
    if (!to) {
      console.error("[Send Invoice] Missing recipient email");
      return res.status(400).json({ message: "Recipient email is required." });
    }
    
    if (!attachmentContent) {
      console.error("[Send Invoice] Missing attachment");
      return res.status(400).json({ message: "Invoice attachment is required." });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      console.error("[Send Invoice] Invalid email format:", to);
      return res.status(400).json({ message: "Invalid recipient email format." });
    }
    
    console.log("[Send Invoice] Preparing email to:", to);
    
    // SECURITY: Escape user-supplied message before embedding in HTML.
    const esc = (s) => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const safeMessage = message ? esc(message).replace(/\n/g, "<br />") : null;
    
    const base64Content = String(attachmentContent).includes(",")
      ? String(attachmentContent).split(",")[1]
      : String(attachmentContent);

    const mailOptions = {
      from: `"Smart Billing Desk" <${getSenderAddress()}>`,
      to,
      subject: subject || "Tax Invoice",
      text: message || "Please find the attached invoice.",
      html: safeMessage
        ? `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#111">${safeMessage}</div>`
        : `<p>Please find the attached invoice.</p>`,
      attachments: [{
        filename: attachmentName || "invoice.pdf",
        content: base64Content,
        encoding: "base64",
        contentType: "application/pdf",
      }]
    };
    
    console.log("[Send Invoice] Sending email via SMTP...");

    console.log("STEP 1 - Verifying SMTP");
    await transporter.verify();

    console.log("STEP 2 - SMTP Verified");

    console.log("Attachment Size:", base64Content?.length);

    await transporter.sendMail(mailOptions);

    console.log("STEP 3 - Email Sent Successfully:", to);
    
    res.json({ ok: true, message: "Invoice sent successfully" });
  } catch (err) {
    console.error("FULL SEND ERROR:", err);
    res.status(500).json({ 
      message: err instanceof Error ? err.message : "Unable to send the invoice email. Please try again." 
    });
  }
});

// ── AI Invoice extraction via file upload (requires auth) ───────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
    cb(null, allowed.includes(file.mimetype));
  },
});

app.post("/api/invoices/ai-extract", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded. Supported: PDF, PNG, JPG." });
    const extracted = await parseInvoiceWithAI(req.file.buffer, req.file.mimetype);
    res.json({ success: true, data: extracted });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Extraction failed.", raw: err.raw });
  }
});

// ── Invoice extraction via GPT-4o Vision (requires auth) ────────
app.post("/api/extract-invoice", requireAuth, async (req, res) => {
  const { imageBase64, mimeType } = req.body ?? {};
  if (!imageBase64) return res.status(400).json({ message: "imageBase64 is required." });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ message: "OPENAI_API_KEY is not configured on the server." });

  const openai = new OpenAI({ apiKey });

  const prompt = `You are an invoice data extraction assistant. Extract ALL details from this invoice image and return ONLY a valid JSON object with this exact structure (use null for missing fields):

{
  "invoiceNumber": "",
  "invoiceDate": "YYYY-MM-DD",
  "dueDate": "YYYY-MM-DD",
  "currency": "INR",
  "gstRate": 0,
  "taxType": "INTER_STATE",
  "placeOfSupply": "",
  "placeOfSupplyCode": "",
  "poNumber": "",
  "buyer": {
    "customerName": "",
    "companyName": "",
    "addressLine1": "",
    "phone": "",
    "email": "",
    "taxId": "",
    "country": ""
  },
  "items": [
    {
      "description": "",
      "details": "",
      "sac": "",
      "hsn": "",
      "quantity": 1,
      "unit": "Service",
      "rateInr": 0
    }
  ],
  "declaration": "",
  "notes": ""
}

Rules:
- taxType must be "INTRA_STATE" (CGST+SGST) or "INTER_STATE" (IGST)
- currency must be INR, USD, or EUR
- dates must be YYYY-MM-DD format
- rateInr is the per-unit amount in INR (or the invoice currency)
- Extract every line item separately
- Return ONLY the JSON, no markdown, no explanation`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}`,
                detail: "high",
              },
            },
          ],
        },
      ],
    });

    const raw = response.choices[0]?.message?.content || "";
    // Strip markdown code fences if present
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

    let extracted;
    try {
      extracted = JSON.parse(cleaned);
    } catch {
      return res.status(422).json({ message: "Could not parse extracted data. Try a clearer image.", raw });
    }

    res.json({ data: extracted });
  } catch (err) {
    const msg = err?.message || "Extraction failed.";
    res.status(500).json({ message: msg });
  }
});

// ── Razorpay: create order ───────────────────────────────────────
const PLAN_AMOUNTS = { growth: 29900, pro: 49900 }; // paise (₹299, ₹499)

// requireAuth ensures only authenticated users can create orders.
// userId is derived from the verified JWT — never trusted from the request body.
app.post("/api/razorpay/create-order", requireAuth, async (req, res) => {
  const { planId } = req.body ?? {};
  // userId comes from the authenticated token, not from the client body
  const userId = req.user.id;

  if (!planId) return res.status(400).json({ message: "planId is required." });
  const amount = PLAN_AMOUNTS[planId];
  if (!amount) return res.status(400).json({ message: "Invalid planId." });

  const key_id     = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  // ── DEBUG: log key presence and mode (never logs the actual secret) ──
  console.log("[Razorpay] create-order called — user:", req.user.email);
  console.log("[Razorpay] planId :", planId);
  console.log("[Razorpay] amount (paise):", amount);
  console.log("[Razorpay] KEY_ID present :", !!key_id);
  console.log("[Razorpay] KEY_ID prefix  :", key_id ? key_id.slice(0, 14) : "(missing)");
  console.log("[Razorpay] KEY_SECRET present:", !!key_secret);
  console.log("[Razorpay] Mode:", key_id?.startsWith("rzp_live_") ? "LIVE" : key_id?.startsWith("rzp_test_") ? "TEST" : "UNKNOWN");

  if (!key_id || !key_secret) {
    console.error("[Razorpay] ERROR: keys not found in process.env");
    return res.status(503).json({ message: "Payment gateway is not configured yet. Please contact support to upgrade." });
  }

  try {
    const rzp = new Razorpay({ key_id, key_secret });
    console.log("[Razorpay] Calling rzp.orders.create ...");
    const order = await rzp.orders.create({
      amount,
      currency: "INR",
      receipt: `${planId}_${userId.slice(0, 8)}_${Date.now()}`,
      notes: { planId, userId },
    });
    console.log("[Razorpay] Order created successfully. order.id:", order.id, "| status:", order.status);
    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: key_id });
  } catch (err) {
    // Log the full Razorpay error object so we can see exactly what they return
    console.error("[Razorpay] create-order FAILED");
    console.error("[Razorpay] err.message       :", err.message);
    console.error("[Razorpay] err.statusCode     :", err.statusCode);
    console.error("[Razorpay] err.error          :", JSON.stringify(err.error ?? null));
    console.error("[Razorpay] err.code           :", err.code);
    const razorpayMessage = err.error?.description || err.message || "Failed to create Razorpay order.";
    res.status(502).json({
      message: razorpayMessage,
      _debug: {
        statusCode:  err.statusCode  ?? null,
        errorCode:   err.error?.code ?? null,
        description: err.error?.description ?? null,
        source:      err.error?.source ?? null,
        step:        err.error?.step  ?? null,
        reason:      err.error?.reason ?? null,
      },
    });
  }
});

// ── Razorpay: verify payment + activate plan ─────────────────────
// requireAuth ensures only the authenticated user can verify their own payment.
// userId from the body is cross-checked against req.user.id from the JWT.
app.post("/api/razorpay/verify", requireAuth, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId, userId } = req.body ?? {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !planId || !userId) {
    return res.status(400).json({ message: "Missing required fields." });
  }

  // Guard: the userId in the payload must match the authenticated user.
  // This prevents a valid Razorpay signature from being replayed for a different account.
  if (userId !== req.user.id) {
    console.error("[Razorpay] verify — userId mismatch. token user:", req.user.id, "body userId:", userId);
    return res.status(403).json({ message: "Forbidden: user mismatch." });
  }

  // Verify HMAC signature
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return res.status(503).json({ message: "Payment gateway not configured." });
  const body   = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  if (expected !== razorpay_signature) {
    return res.status(400).json({ message: "Payment verification failed — invalid signature." });
  }

  // Activate plan in DB
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from("user_plans")
    .upsert({
      user_id:          userId,
      plan_id:          planId,
      status:           "active",
      purchased_at:     now,
      expires_at:       null,
      trial_started_at: null,
      updated_at:       now,
    }, { onConflict: "user_id" });

  if (error) return res.status(500).json({ message: "Plan activation failed: " + error.message });

  // ── Send purchase invoice email ──────────────────────────────────
  try {
    const { data: { user: authUser } } = await supabaseAdmin.auth.admin.getUserById(userId);
    const userEmail = authUser?.email;
    const userName  = authUser?.user_metadata?.name || authUser?.user_metadata?.full_name || userEmail;

    if (userEmail) {
      const transporter = createTransporter();
      if (transporter) {
        const PLAN_NAMES  = { growth: "Growth", pro: "Pro" };
        const PLAN_PRICES = { growth: "₹299", pro: "₹499" };
        const planName    = PLAN_NAMES[planId]  || planId;
        const planPrice   = PLAN_PRICES[planId] || "";
        const year        = new Date(now).getFullYear();

        // ── Sequential invoice number: SBD-001-2026 ──────────────
        // Count existing plan invoices for this year to get next seq
        const { count } = await supabaseAdmin
          .from("plan_invoices")
          .select("*", { count: "exact", head: true })
          .gte("created_at", `${year}-01-01T00:00:00.000Z`)
          .lt("created_at",  `${year + 1}-01-01T00:00:00.000Z`);

        const seq       = String((count || 0) + 1).padStart(3, "0");
        const invoiceNo = `SBD-${seq}-${year}`;

        // Save invoice record
        await supabaseAdmin.from("plan_invoices").insert({
          user_id:            userId,
          invoice_number:     invoiceNo,
          plan_id:            planId,
          amount:             planPrice,
          razorpay_payment_id,
          razorpay_order_id,
          created_at:         now,
        });

        const purchaseDate = new Date(now).toLocaleDateString("en-IN", {
          day: "2-digit", month: "long", year: "numeric"
        });

        // ── Generate PDF invoice ──────────────────────────────────
        const pdfBuffer = await new Promise((resolve, reject) => {
          const doc    = new PDFDocument({ size: "A4", margin: 50 });
          const chunks = [];
          doc.on("data",  c => chunks.push(c));
          doc.on("end",   () => resolve(Buffer.concat(chunks)));
          doc.on("error", reject);

          const W = 595 - 100; // usable width

          // Header band
          doc.rect(0, 0, 595, 90).fill("#6366f1");
          doc.fillColor("#ffffff")
             .fontSize(22).font("Helvetica-Bold")
             .text("Smart Billing Desk", 50, 28, { align: "center", width: W });
          doc.fontSize(11).font("Helvetica")
             .text("Payment Confirmation Receipt", 50, 56, { align: "center", width: W });

          // Invoice meta
          doc.fillColor("#374151").fontSize(10).font("Helvetica")
             .text(`Invoice No: ${invoiceNo}`,   50, 110)
             .text(`Date: ${purchaseDate}`,       50, 126)
             .text(`Payment ID: ${razorpay_payment_id}`, 50, 142);

          // Divider
          doc.moveTo(50, 162).lineTo(545, 162).strokeColor("#e5e7eb").lineWidth(1).stroke();

          // Billed to
          doc.fillColor("#6b7280").fontSize(9).font("Helvetica-Bold")
             .text("BILLED TO", 50, 174);
          doc.fillColor("#374151").fontSize(10).font("Helvetica")
             .text(userName,   50, 188)
             .text(userEmail,  50, 203);

          // Table header
          const tableTop = 240;
          doc.rect(50, tableTop, W, 26).fill("#f3f4f6");
          doc.fillColor("#374151").fontSize(10).font("Helvetica-Bold")
             .text("Description",  60, tableTop + 8)
             .text("Amount",      450, tableTop + 8, { width: 80, align: "right" });

          // Table row
          const rowTop = tableTop + 26;
          doc.rect(50, rowTop, W, 30).fill("#ffffff").strokeColor("#e5e7eb").lineWidth(0.5).stroke();
          doc.fillColor("#374151").fontSize(10).font("Helvetica")
             .text(`${planName} Plan — Monthly Subscription`, 60, rowTop + 10)
             .text(planPrice, 450, rowTop + 10, { width: 80, align: "right" });

          // Total row
          const totalTop = rowTop + 30;
          doc.rect(50, totalTop, W, 32).fill("#f0fdf4");
          doc.fillColor("#166534").fontSize(11).font("Helvetica-Bold")
             .text("Total Paid", 60, totalTop + 10)
             .text(planPrice,   450, totalTop + 10, { width: 80, align: "right" });

          // Footer note
          doc.fillColor("#9ca3af").fontSize(9).font("Helvetica")
             .text("Thank you for choosing Smart Billing Desk.", 50, totalTop + 60, { align: "center", width: W })
             .text("smartbillingdesk.com", 50, totalTop + 74, { align: "center", width: W });

          doc.end();
        });

        // ── HTML email body ───────────────────────────────────────
        const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:28px 36px;text-align:center;">
            <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:0.5px;">Smart Billing Desk</h1>
            <p style="margin:6px 0 0;color:rgba(255,255,255,0.85);font-size:13px;">Payment Confirmation</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 36px;">
            <p style="margin:0 0 8px;color:#374151;font-size:15px;">Hi <strong>${userName}</strong>,</p>
            <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">
              Thank you for your purchase! Your <strong>${planName} Plan</strong> is now active.
              Your invoice is attached as a PDF. Here's a quick summary:
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1.5px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:24px;">
              <tr style="background:#f9fafb;">
                <td style="padding:12px 18px;color:#374151;font-size:13px;font-weight:600;">Invoice No.</td>
                <td style="padding:12px 18px;color:#374151;font-size:13px;text-align:right;">${invoiceNo}</td>
              </tr>
              <tr>
                <td style="padding:12px 18px;color:#6b7280;font-size:13px;border-top:1px solid #e5e7eb;">Date</td>
                <td style="padding:12px 18px;color:#374151;font-size:13px;text-align:right;border-top:1px solid #e5e7eb;">${purchaseDate}</td>
              </tr>
              <tr style="background:#f9fafb;">
                <td style="padding:12px 18px;color:#6b7280;font-size:13px;border-top:1px solid #e5e7eb;">Plan</td>
                <td style="padding:12px 18px;color:#374151;font-size:13px;text-align:right;border-top:1px solid #e5e7eb;">${planName} Plan — Monthly</td>
              </tr>
              <tr>
                <td style="padding:12px 18px;color:#6b7280;font-size:13px;border-top:1px solid #e5e7eb;">Payment ID</td>
                <td style="padding:12px 18px;color:#374151;font-size:13px;text-align:right;border-top:1px solid #e5e7eb;">${razorpay_payment_id}</td>
              </tr>
              <tr style="background:#f0fdf4;">
                <td style="padding:14px 18px;color:#166534;font-size:14px;font-weight:700;border-top:1px solid #e5e7eb;">Amount Paid</td>
                <td style="padding:14px 18px;color:#166534;font-size:14px;font-weight:700;text-align:right;border-top:1px solid #e5e7eb;">${planPrice}</td>
              </tr>
            </table>
            <p style="margin:0 0 24px;color:#6b7280;font-size:13px;line-height:1.6;">
              Your account <strong>${userEmail}</strong> has been upgraded. You can now enjoy all the features included in the ${planName} plan.
            </p>
            <div style="text-align:center;margin-bottom:8px;">
              <a href="https://www.smartbillingdesk.com" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;">Go to Dashboard</a>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background:#f9fafb;padding:18px 36px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">Smart Billing Desk · <a href="https://www.smartbillingdesk.com" style="color:#6366f1;text-decoration:none;">smartbillingdesk.com</a></p>
            <p style="margin:4px 0 0;color:#9ca3af;font-size:11px;">If you have any questions, reply to this email or contact support.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

        await transporter.sendMail({
          from:    `"Smart Billing Desk" <${getSenderAddress()}>`,
          to:      userEmail,
          subject: `🎉 Your ${planName} Plan is Active — Invoice ${invoiceNo}`,
          html,
          attachments: [{
            filename:    `Invoice-${invoiceNo}.pdf`,
            content:     pdfBuffer,
            contentType: "application/pdf",
          }],
        });
      }
    }
  } catch (emailErr) {
    console.error("[Plan Invoice Email] Failed to send:", emailErr.message);
  }

  res.json({ ok: true, planId, status: "active" });
});

// ── Admin: list all users with their plans ───────────────────────
app.get("/api/admin/users", async (req, res) => {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@gmail.com";

  // Verify caller is the admin via their JWT
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace("Bearer ", "").trim();
  if (!token) return res.status(401).json({ message: "Unauthorized." });

  const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(token);
  if (authErr || !user) return res.status(401).json({ message: "Unauthorized." });
  if (user.email !== adminEmail) return res.status(403).json({ message: "Forbidden." });

  try {
    // Fetch all auth users
    const { data: { users }, error: usersErr } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
    if (usersErr) throw new Error(usersErr.message);

    // Fetch all plans
    const { data: plans, error: plansErr } = await supabaseAdmin
      .from("user_plans")
      .select("*");
    if (plansErr) throw new Error(plansErr.message);

    const planMap = {};
    (plans || []).forEach(p => { planMap[p.user_id] = p; });

    const result = users.map(u => ({
      id:           u.id,
      email:        u.email,
      display_name: u.user_metadata?.full_name || u.user_metadata?.name || "",
      provider:     u.app_metadata?.provider || "email",
      created_at:   u.created_at,
      last_sign_in: u.last_sign_in_at,
      plan:         planMap[u.id] ?? null,
    }));

    res.json({ users: result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ Serve frontend
app.use(express.static(path.join(__dirname, "dist")));

// ✅ Serve sitemap and robots explicitly before catch-all
app.get("/sitemap.xml", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "sitemap.xml"));
});
app.get("/robots.txt", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "robots.txt"));
});



// ── Global JSON error handler — must be before the React catch-all ──
// Ensures API routes always return JSON errors, never HTML pages.

// Global error handler for API routes
app.use(errorHandler);

// 404 handler for API routes (must be after all route definitions)
app.use("/api/*", notFoundHandler);

// ✅ Handle React routing
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});
// ── Unhandled rejection guard — prevents server crash on prod ────
process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[uncaughtException]", err.message, err.stack);
});

app.listen(port, "0.0.0.0", () => {
  console.log(`[server] Environment : ${process.env.NODE_ENV || "development"}`);
  console.log(`[server] Listening on : 0.0.0.0:${port}`);
  console.log(`[server] Process ID   : ${process.pid}`);
});
