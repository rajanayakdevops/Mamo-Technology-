// ─────────────────────────────────────────────────────────────────────────────
// src/components/CsvBulkInvoicePage.jsx
// Upload a CSV → auto-generate invoices → preview each → bulk-save to All Invoices
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useRef, useState } from "react";
import {
  FileText, X, Download, ChevronLeft, ChevronRight, ChevronDown,
  CheckCircle, AlertCircle, Loader, Trash2, Eye, Save,
  FileSpreadsheet, Info, ArrowRight, Upload, Sparkles,
  Table2, Settings2, Zap, Layers, Search,
} from "lucide-react";
import { calculateInvoiceTotals, formatMoney } from "../utils/invoice";
import { defaultInvoice, defaultItem, UNIT_OPTIONS, PAYMENT_MODES } from "../data/defaults";
import InvoicePreview from "./InvoicePreview";
import { extractPaymentDetailsFromText, formatPaymentMethod } from "../utils/paymentDetails";

// ── Invoice type map ─────────────────────────────────────────────────────────
const INVOICE_TYPE_MAP = {
  gst:         { invoiceType: "standard", invoiceSubtype: "gst",         taxMode: "inter",  label: "GST Invoice" },
  export_lut:  { invoiceType: "standard", invoiceSubtype: "export_lut",  taxMode: "export", label: "Export (LUT)" },
  export_igst: { invoiceType: "standard", invoiceSubtype: "export_igst", taxMode: "export", label: "Export (IGST)" },
  proforma:    { invoiceType: "standard", invoiceSubtype: "proforma",    taxMode: "inter",  label: "Proforma" },
  po:          { invoiceType: "po",       invoiceSubtype: "po",          taxMode: "inter",  label: "PO Invoice" },
  standard:    { invoiceType: "standard", invoiceSubtype: "gst",         taxMode: "inter",  label: "General Invoice" },
};

// ── CSV column headers for sample download ───────────────────────────────────
// These are the recommended column names, but the parser also accepts common variations:
// - invoice_date (or: date, payment_date) - supports YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY
// - customer_name (or: name, client_name, customer)
// - company_name (or: company, business_name)
// - customer_email (or: email)
// - customer_phone (or: phone, mobile)
// - customer_address (or: address)
// - customer_gstin (or: gstin, gst)
// - customer_state (or: state)
// - item_description (or: description, service)
// - item_quantity (or: quantity, qty)
// - item_unit (or: unit)
// - item_price (or: amount, total_amount, rate, price)
// - item_discount_pct (or: discount)
// - item_sac (or: sac)
// - item_hsn (or: hsn)
// - item_details (or: details)
// - payment_id (or: paymentid, payment_reference, transaction_id) - will be appended to notes
const SAMPLE_CSV_HEADERS = [
  "invoice_number","invoice_date","due_date","invoice_type",
  "customer_name","company_name","customer_email","customer_phone",
  "customer_address","customer_gstin","customer_state",
  "item_description","item_details","item_quantity","item_unit","item_price",
  "item_discount_pct","item_sac","item_hsn",
  "currency","gst_rate","tax_type","payment_terms","payment_mode","notes","payment_id",
  "bank_rrn","payment_method","upi_id",
];

const today = new Date().toISOString().slice(0, 10);

const SAMPLE_CSV_ROWS = [
  ["INV-001",today,"","gst","Rahul Sharma","Acme Technologies Pvt Ltd","rahul@acme.com","+91 9876543210","B-12, Industrial Area, Pune - 411001","27AABCU9603R1ZX","Maharashtra","Website Development","Full-stack web development for e-commerce platform","1","Service","75000","0","998314","","INR","18","INTER_STATE","Net 30","Bank Transfer","Thank you for your business!","pay_TWOnr4C1Dy6f6R","614267750536","upi","rahul@oksbi"],
  ["INV-002",today,"","gst","Priya Mehta","Globex Exports","priya@globex.com","+91 9988776655","5th Floor, Tech Park, Bengaluru - 560001","","Karnataka","UI/UX Design Services","Mobile app design — 12 screens","1","Service","45000","5","998313","","INR","18","INTRA_STATE","Immediate","UPI","","pay_XYZ123ABC456","","card",""],
  ["INV-003",today,"","export_lut","John Carter","Carter Consulting LLC","john@carter.com","+1-555-0100","123 Main Street, New York, NY 10001","","United States","Software Consulting","Monthly retainer - September 2026","1","Hours","2500","0","998314","","USD","0","EXPORT","Net 15","Bank Transfer","Wire transfer details enclosed.",""],
  ["INV-004",today,"","proforma","Aditya Kumar","Sunrise Pharma Ltd","aditya@sunrise.com","+91 9112223344","Plot 45, GIDC Estate, Ahmedabad - 380015","24AAACS9999Q1ZX","Gujarat","API Raw Material Supply","Grade A pharmaceutical grade","500","Kg","320","0","","29051110","INR","12","INTER_STATE","Net 45","Cheque","Subject to final quality inspection.",""],
  ["INV-005",today,"","po","Meera Nair","TechBuild Infrastructure","meera@techbuild.com","+91 9876001122","Tower B, DLF Cyber City, Gurugram - 122002","06AABCT1234F1ZX","Haryana","Annual Maintenance Contract","IT infrastructure support and maintenance","12","Months","18000","10","998311","","INR","18","INTER_STATE","Net 30","Bank Transfer","PO Number: TB/2026/AMC/001","pay_ABC789DEF012"],
];

// ── Sequential invoice number helpers ────────────────────────────────────────
// FY is derived from the invoice date (falls back to today) so back-dated
// payments land in the correct financial year.
function getFinancialYear(dateStr) {
  const d = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  const ref = isNaN(d.getTime()) ? new Date() : d;
  const month = ref.getMonth() + 1;
  const startYear = month >= 4 ? ref.getFullYear() : ref.getFullYear() - 1;
  return `${startYear}/${String(startYear + 1).slice(-2)}`;
}

function generateBulkInvoiceNumber(service, drafts, batchCount = 0, invoiceDate = "") {
  if (!service) return "";
  // Continue from the highest existing sequence for this prefix — counting
  // saved invoices alone collides with existing numbers once there are gaps.
  const prefixRe = new RegExp(`^${service.prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-(\\d+)-`);
  const maxSeq = drafts.reduce((max, d) => {
    const m = (d.invoiceNumber || "").match(prefixRe);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  const savedCount = drafts.filter((d) => d.serviceId === service.id).length;
  const next = Math.max(maxSeq, savedCount) + batchCount + 1;
  const fy = getFinancialYear(invoiceDate);
  return `${service.prefix}-${String(next).padStart(3, "0")}-${fy}`;
}

// ── Date helpers ─────────────────────────────────────────────────────────────
const MONTHS = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];

function toIsoDate(y, m, d) {
  let year = Number(y);
  if (year < 100) year += 2000;
  const month = Number(m), day = Number(d);
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function monthIndex(name) {
  const idx = MONTHS.indexOf(name.slice(0, 3).toLowerCase());
  return idx >= 0 ? idx + 1 : 0;
}

// Parses the date formats payment/bank exports commonly use. Any trailing time
// (e.g. "04/10/2026 14:22:05") is ignored. Returns "" when unreadable.
function parseCsvDate(raw) {
  const str = String(raw || "").trim();
  if (!str) return "";
  let m;

  // Excel serial number (days since 1899-12-30)
  if ((m = str.match(/^(\d{5})(\.\d+)?$/))) {
    const dt = new Date(1899, 11, 30 + Number(m[1]));
    return toIsoDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  }
  // YYYY-MM-DD / YYYY/MM/DD (optionally followed by time or "T…")
  if ((m = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) {
    return toIsoDate(m[1], m[2], m[3]);
  }
  // DD-MM-YYYY / DD/MM/YYYY / DD.MM.YY — day-first (Indian format); if the
  // second part can't be a month, treat it as US month-first.
  if ((m = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/))) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return b > 12 && a <= 12 ? toIsoDate(m[3], a, b) : toIsoDate(m[3], b, a);
  }
  // 04-Oct-2026 / 4 Oct 2026 / 04 October, 2026
  if ((m = str.match(/^(\d{1,2})[\s\-/]+([A-Za-z]{3,})\.?[\s\-/,]+(\d{2,4})/))) {
    const mon = monthIndex(m[2]);
    return mon ? toIsoDate(m[3], mon, m[1]) : "";
  }
  // Oct 4, 2026 / October 04 2026
  if ((m = str.match(/^([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/))) {
    const mon = monthIndex(m[1]);
    return mon ? toIsoDate(m[3], mon, m[2]) : "";
  }
  // Last resort — use local date parts (toISOString would shift to UTC)
  const dt = new Date(str);
  return isNaN(dt.getTime()) ? "" : toIsoDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

// Payment date takes priority over invoice_date: the invoice is dated the day
// the payment was received.
const PAYMENT_DATE_KEYS = [
  "payment_date", "paymentdate", "date_of_payment", "payment_received_date", "payment_on",
  "paid_on", "paid_at", "paid_date", "payment_time", "payment_datetime", "transaction_date", "txn_date",
];
const INVOICE_DATE_KEYS = ["invoice_date", "invoicedate", "bill_date", "date"];

function findDateColumn(row) {
  const has = (k) => String(row[k] ?? "").trim() !== "";
  const exact = PAYMENT_DATE_KEYS.find(has);
  if (exact) return exact;
  // Fuzzy: any column mentioning payment/paid together with date/on/at/time
  const fuzzy = Object.keys(row).find(
    (k) => /(payment|paid)/.test(k) && /(date|_on$|_at$|time)/.test(k) && has(k)
  );
  if (fuzzy) return fuzzy;
  return INVOICE_DATE_KEYS.find(has) || "";
}

// ── CSV parser ───────────────────────────────────────────────────────────────
function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) throw new Error("CSV must have a header row and at least one data row.");
  // Normalise headers: strip BOM, "Payment Date (IST)" → "payment_date_ist"
  const headers = parseCsvLine(lines[0].replace(/^﻿/, "")).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")
  );
  return lines.slice(1).map((line, idx) => {
    const vals = parseCsvLine(line);
    const row = {};
    headers.forEach((h, i) => { row[h] = vals[i] ?? ""; });
    row._rowIndex = idx + 2;
    return row;
  });
}

// ── Build invoice from CSV row ───────────────────────────────────────────────
function buildInvoiceFromRow(row, index, services, activeFY, assignedService, assignedNumber) {
  const now = new Date();
  const todayStr = toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const id = `INV-CSV-${Date.now()}-${index}`;
  const rawType = (row.invoice_type || "gst").toLowerCase().trim();
  const typeConfig = INVOICE_TYPE_MAP[rawType] || INVOICE_TYPE_MAP.gst;
  const invoiceNumber = assignedNumber || row.invoice_number?.trim() || "";

  // Invoice date = payment date when the CSV has one (see findDateColumn)
  const dateCol = findDateColumn(row);
  const invoiceDate = parseCsvDate(dateCol ? row[dateCol] : "") || todayStr;
  const dueDate = parseCsvDate(row.due_date) || invoiceDate;
  
  const col = (...keys) => keys.map((k) => String(row[k] ?? "").trim()).find(Boolean) || "";
  // A bare "gst" column may hold either a rate ("18%") or a GSTIN — tell them apart
  const gstCol = col("gst");
  const gstColIsGstin = /^[0-9A-Z]{15}$/i.test(gstCol);

  const currency = ["INR", "USD", "EUR"].includes((row.currency || "").toUpperCase()) ? row.currency.toUpperCase() : "INR";
  const gstRate = parseFloat(col("gst_rate", "gst_percent", "gst_pct", "tax_rate") || (gstColIsGstin ? "" : gstCol)) || 0;
  const rawTaxType = (row.tax_type || "").toUpperCase();
  const taxType = rawTaxType === "INTRA_STATE" ? "INTRA_STATE" : rawTaxType === "EXPORT" ? "EXPORT" : "INTER_STATE";
  const resolvedTaxType = (typeConfig.invoiceSubtype === "export_lut" || typeConfig.invoiceSubtype === "export_igst") ? "EXPORT" : taxType;
  const resolvedTaxMode = resolvedTaxType === "INTRA_STATE" ? "intra" : resolvedTaxType === "EXPORT" ? "export" : "inter";
  const resolvedGstRate = (typeConfig.invoiceSubtype === "export_lut") ? 0 : gstRate;
  
  // Support multiple column name variations for customer name
  const customerName = row.customer_name?.trim() || row.name?.trim() || row.client_name?.trim() || row.customer?.trim() || "";
  const companyName = row.company_name?.trim() || row.company?.trim() || row.business_name?.trim() || "";
  
  // Excel turns long numbers into "9.88E+09" — those digits are lost, so drop them
  const rawPhone = col("customer_phone", "phone", "mobile", "mobile_number", "number", "contact", "contact_number");
  const phone = /e\+/i.test(rawPhone) ? "" : rawPhone;

  const buyer = {
    ...defaultInvoice.buyer,
    customerName: customerName,
    companyName: companyName,
    email: col("customer_email", "email", "email_id"),
    phone,
    mobile: phone,
    addressLine1: col("customer_address", "address", "place", "city"),
    taxId: col("customer_gstin", "gstin") || (gstColIsGstin ? gstCol : ""),
    state: row.customer_state?.trim() || row.state?.trim() || "",
    country: (resolvedTaxType === "EXPORT") ? (row.customer_state?.trim() || "United States") : "India",
  };
  const qty = Math.max(1, parseFloat(row.item_quantity || row.quantity || row.qty) || 1);
  const unit = UNIT_OPTIONS.includes(row.item_unit) ? row.item_unit : (UNIT_OPTIONS.includes(row.unit) ? row.unit : "Service");
  // Accept: item_price (standard), or amount / total_amount / price as fallbacks
  const rawRate = row.item_price || row.amount || row.total_amount || row.rate || row.price || "0";
  const rateInr = parseFloat(rawRate) || 0;
  const discountPct = parseFloat(row.item_discount_pct || row.discount) || 0;
  const item = {
    ...defaultItem(),
    id: `item-${crypto.randomUUID()}`,
    description: row.item_description?.trim() || row.description?.trim() || row.service?.trim() || "Service",
    details: col("item_details", "details") || (col("intern_code") ? `Intern Code: ${col("intern_code")}` : ""),
    sac: row.item_sac?.trim() || row.sac?.trim() || "",
    hsn: row.item_hsn?.trim() || row.hsn?.trim() || "",
    quantity: qty, unit, rateInr, discountPct, discountAmt: 0,
  };
  const paymentTerms = row.payment_terms?.trim() || "Immediate";
  const paymentMode = PAYMENT_MODES.includes(row.payment_mode) ? row.payment_mode : "Bank Transfer";
  
  // Payment details: dedicated columns win; anything pasted into notes
  // (e.g. "Payment ID: … Bank RRN: … Payment method UPI: (…)") is extracted too
  // and removed from the notes text so it isn't printed twice.
  const { details: fromNotes, rest: notes } = extractPaymentDetailsFromText(row.notes?.trim() || "");
  // A "Razorpay id" cell sometimes holds just the method (e.g. "UPI") instead of a pay_ id
  const rawPayId = col("payment_id", "paymentid", "razorpay_id", "razorpay_payment_id", "razorpay", "payment_reference", "transaction_id");
  const payIdIsMethod = /^(upi|card|netbanking|wallet|cash|cheque|bank transfer)$/i.test(rawPayId);
  const paymentDetails = {
    paymentId: (payIdIsMethod ? "" : rawPayId) || fromNotes.paymentId || "",
    bankRrn: col("bank_rrn", "rrn", "utr", "bank_reference", "bank_ref_no", "acquirer_data_rrn", "acquirer_rrn") || fromNotes.bankRrn || "",
    method: col("payment_method", "method") || (payIdIsMethod ? rawPayId : "") || fromNotes.method || "",
    upiId: col("upi_id", "vpa", "payer_vpa", "upi_vpa", "customer_vpa") || fromNotes.upiId || "",
  };
  
  const svc = assignedService || services[0] || null;
  
  // Automatically set Ship To (consignee) same as Bill To (buyer) for CSV imports
  const consignee = {
    ...buyer,  // Copy all buyer information to consignee
  };
  
  return {
    ...defaultInvoice, id, invoiceNumber, invoiceDate, dueDate, currency,
    gstRate: resolvedGstRate, taxType: resolvedTaxType, taxMode: resolvedTaxMode,
    paymentTerms, paymentMode, notes, paymentDetails, buyer,
    consignee,  // Ship To is now automatically same as Bill To
    items: [item],
    serviceId: svc?.id || null, serviceName: svc?.name || null,
    financial_year_id: activeFY?.id || null,
    invoiceType: typeConfig.invoiceType, invoiceSubtype: typeConfig.invoiceSubtype,
    paymentStatus: ["Paid", "Unpaid", "Partial"].find((s) => s.toLowerCase() === (row.payment_status || "").trim().toLowerCase()) || "Unpaid",
    countryOfSupply: (resolvedTaxType === "EXPORT") ? (buyer.country || "United States") : "India",
    exportType: typeConfig.invoiceSubtype === "export_igst" ? "igst" : "lut",
    poNumber: "", poDate: "", poAmount: "",
    _csvRow: row._rowIndex, _invoiceType: rawType,
  };
}

// ── Download sample CSV ──────────────────────────────────────────────────────
function downloadSampleCsv() {
  const escape = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [SAMPLE_CSV_HEADERS.join(","), ...SAMPLE_CSV_ROWS.map((r) => r.map(escape).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "invoice_template.csv"; a.click();
  URL.revokeObjectURL(url);
}

// ── Type badge ───────────────────────────────────────────────────────────────
const TYPE_BADGE_COLORS = {
  gst:         { bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
  export_lut:  { bg: "#f0fdf4", color: "#15803d", border: "#bbf7d0" },
  export_igst: { bg: "#f0fdf4", color: "#15803d", border: "#bbf7d0" },
  proforma:    { bg: "#fefce8", color: "#854d0e", border: "#fde68a" },
  po:          { bg: "#faf5ff", color: "#6d28d9", border: "#e9d5ff" },
};

function TypeBadge({ subtype }) {
  const s = TYPE_BADGE_COLORS[subtype] || TYPE_BADGE_COLORS.gst;
  const label = INVOICE_TYPE_MAP[subtype]?.label || "GST Invoice";
  return (
    <span style={{
      fontSize: "0.67rem", fontWeight: 700, letterSpacing: "0.04em",
      padding: "2px 8px", borderRadius: 999, display: "inline-block",
      textTransform: "uppercase", background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>
      {label}
    </span>
  );
}

// ── Step indicator ───────────────────────────────────────────────────────────
function StepBar({ step }) {
  const steps = [
    { key: "upload",  label: "Upload",  icon: <Upload size={14} /> },
    { key: "preview", label: "Preview", icon: <Eye size={14} /> },
    { key: "done",    label: "Done",    icon: <CheckCircle size={14} /> },
  ];
  const order = ["upload", "preview", "saving", "done"];
  const currentIdx = order.indexOf(step);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
      {steps.map((s, i) => {
        const sIdx = order.indexOf(s.key === "done" ? "done" : s.key);
        const isActive = s.key === step || (step === "saving" && s.key === "preview");
        const isDone = sIdx < currentIdx;
        return (
          <div key={s.key} style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "5px 12px", borderRadius: 999, fontSize: "0.78rem", fontWeight: 600,
              background: isActive ? "var(--accent)" : isDone ? "var(--success-soft)" : "var(--surface3)",
              color: isActive ? "#fff" : isDone ? "var(--success)" : "var(--muted)",
              border: `1.5px solid ${isActive ? "var(--accent)" : isDone ? "#a7f3d0" : "var(--border)"}`,
              transition: "all 0.2s",
            }}>
              {isDone ? <CheckCircle size={13} /> : s.icon}
              {s.label}
            </div>
            {i < steps.length - 1 && (
              <div style={{ width: 28, height: 2, background: isDone ? "var(--success)" : "var(--border)", margin: "0 2px" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Invoice list row (left panel) ────────────────────────────────────────────
function BulkListRow({ invoice, index, isSelected, onSelect, onRemove }) {
  const total = calculateInvoiceTotals(invoice).totalInr;
  const method = invoice.paymentDetails?.method;
  return (
    <div
      role="button"
      tabIndex={0}
      className={`bulk-row${isSelected ? " is-selected" : ""}`}
      onClick={onSelect}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(); } }}
    >
      <span className="bulk-row-index">{index + 1}</span>
      <div className="bulk-row-main">
        <div className="bulk-row-top">
          <span className="bulk-row-name">{invoice.buyer?.companyName || invoice.buyer?.customerName || "Unknown client"}</span>
          <span className="bulk-row-amount">{formatMoney(total, invoice.currency)}</span>
        </div>
        <div className="bulk-row-meta">
          <span>{invoice.invoiceNumber || "No number"}</span>
          <span className="bulk-row-dot">·</span>
          <span>{invoice.invoiceDate}</span>
          {method && <span className="bulk-badge bulk-badge--method">{formatPaymentMethod(method)}</span>}
          {invoice.paymentStatus === "Paid" && <span className="bulk-badge bulk-badge--paid">Paid</span>}
        </div>
      </div>
      <button
        type="button"
        className="bulk-row-remove"
        onClick={(e) => { e.stopPropagation(); onRemove(invoice.id); }}
        title="Remove from import"
        aria-label="Remove from import"
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

// ── Labelled form field ──────────────────────────────────────────────────────
function Field({ label, wide, children }) {
  return (
    <label className={`bulk-field${wide ? " bulk-field--wide" : ""}`}>
      <span className="bulk-field-label">{label}</span>
      {children}
    </label>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page Component
// ─────────────────────────────────────────────────────────────────────────────
export default function CsvBulkInvoicePage({
  onBulkSave, onMenuToggle, companyProfile, bankAccounts = [], services = [], activeFY, drafts = [],
}) {
  const fileInputRef = useRef(null);
  const [csvFile, setCsvFile] = useState(null);
  const [parseError, setParseError] = useState("");
  const [warnings, setWarnings] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [step, setStep] = useState("upload");
  const [saveResults, setSaveResults] = useState([]);
  const [saveProgress, setSaveProgress] = useState({ done: 0, total: 0 });
  const [dragOver, setDragOver] = useState(false);
  const [dateColumn, setDateColumn] = useState("");

  // Universal Edit — selects reset after applying so the same value can be re-applied
  const [universalSacHsn, setUniversalSacHsn] = useState("");
  const [universalDescription, setUniversalDescription] = useState("");
  const [universalNotice, setUniversalNotice] = useState("");
  const noticeTimer = useRef(null);
  const [universalOpen, setUniversalOpen] = useState(false);
  const [detailTab, setDetailTab] = useState("details");
  const [showWarnings, setShowWarnings] = useState(false);
  const [listQuery, setListQuery] = useState("");

  function flashNotice(msg) {
    setUniversalNotice(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setUniversalNotice(""), 2500);
  }

  function resetState() {
    setParseError(""); setWarnings([]); setInvoices([]); setStep("upload");
    setSaveResults([]); setDateColumn(""); setUniversalSacHsn(""); setUniversalDescription("");
    setListQuery(""); setShowWarnings(false); setDetailTab("details");
  }

  function handleFile(f) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".csv")) { setParseError("Please upload a .csv file."); return; }
    resetState(); setCsvFile(f);
  }

  function clearFile() {
    resetState(); setCsvFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleParse() {
    if (!csvFile) return;
    setParseError(""); setWarnings([]);
    try {
      const text = await csvFile.text();
      const rows = parseCsv(text);
      const newWarnings = [];
      const usedDateCols = new Set();
      const generated = [];
      const batchCounts = {};
      rows.forEach((row, idx) => {
        const rowWarns = [];
        
        // Check for customer name using all possible column variations
        const hasCustomerName = row.customer_name?.trim() || row.name?.trim() || row.client_name?.trim() || row.customer?.trim();
        const hasCompanyName = row.company_name?.trim() || row.company?.trim() || row.business_name?.trim();
        if (!hasCustomerName && !hasCompanyName) rowWarns.push("No customer name or company name found");
        
        const hasDescription = row.item_description?.trim() || row.description?.trim() || row.service?.trim();
        if (!hasDescription) rowWarns.push("No item description — defaulting to 'Service'");
        
        const hasPrice = row.item_price || row.amount || row.total_amount || row.rate || row.price;
        if (!hasPrice) rowWarns.push("Missing or invalid item price — defaulting to 0");
        
        const dateCol = findDateColumn(row);
        if (!dateCol) rowWarns.push("No payment date / invoice date — using today's date");
        else if (!parseCsvDate(row[dateCol])) rowWarns.push(`Couldn't read ${dateCol} "${row[dateCol]}" — using today's date`);
        else usedDateCols.add(dateCol);

        const rawType = (row.invoice_type || "").toLowerCase().trim();
        if (rawType && !INVOICE_TYPE_MAP[rawType]) rowWarns.push(`Unknown invoice_type "${row.invoice_type}" — defaulting to GST Invoice`);
        
        if (rowWarns.length) newWarnings.push({ row: row._rowIndex, messages: rowWarns });
        
        const defaultService = services[0] || null;
        const svcId = defaultService?.id || "__none__";
        const batchCount = batchCounts[svcId] || 0;
        batchCounts[svcId] = batchCount + 1;

        const invoice = buildInvoiceFromRow(row, idx, services, activeFY, defaultService, "");
        // Number is generated after the date is known so the FY suffix matches the invoice date
        if (defaultService) invoice.invoiceNumber = generateBulkInvoiceNumber(defaultService, drafts, batchCount, invoice.invoiceDate);
        generated.push(invoice);
      });
      setWarnings(newWarnings); setInvoices(generated); setSelectedIdx(0);
      setDateColumn([...usedDateCols].join(", ")); setStep("preview");
    } catch (err) {
      setParseError(err.message || "Failed to parse CSV.");
    }
  }

  function goPrev() { setSelectedIdx((i) => Math.max(0, i - 1)); }
  function goNext() { setSelectedIdx((i) => Math.min(invoices.length - 1, i + 1)); }

  function removeInvoice(id) {
    const removedIdx = invoices.findIndex((inv) => inv.id === id);
    const updated = invoices.filter((inv) => inv.id !== id);
    setInvoices(recalculateNumbers(updated));
    // Keep the same invoice selected when one above it is removed
    setSelectedIdx((prev) => {
      const next = removedIdx >= 0 && removedIdx < prev ? prev - 1 : prev;
      return Math.min(next, Math.max(0, updated.length - 1));
    });
  }

  function updateSelected(updater) {
    setInvoices((prev) => prev.map((inv, i) => (i === selectedIdx ? updater(inv) : inv)));
  }

  function updateItem0(patch) {
    updateSelected((inv) => ({ ...inv, items: inv.items.map((item, idx) => (idx === 0 ? { ...item, ...patch } : item)) }));
  }

  // Ship To mirrors Bill To for CSV imports, so keep both in sync
  function updateBuyer(patch) {
    updateSelected((inv) => ({ ...inv, buyer: { ...inv.buyer, ...patch }, consignee: { ...(inv.consignee || inv.buyer), ...patch } }));
  }

  function handleTypeChange(newRawType) {
    const config = INVOICE_TYPE_MAP[newRawType] || INVOICE_TYPE_MAP.gst;
    updateSelected((inv) => ({
      ...inv,
      invoiceType: config.invoiceType, invoiceSubtype: config.invoiceSubtype, taxMode: config.taxMode,
      taxType: config.invoiceSubtype === "export_lut" || config.invoiceSubtype === "export_igst" ? "EXPORT" : inv.taxType,
      gstRate: config.invoiceSubtype === "export_lut" ? 0 : inv.gstRate,
      countryOfSupply: config.invoiceSubtype === "export_lut" || config.invoiceSubtype === "export_igst" ? "United States" : "India",
      exportType: config.invoiceSubtype === "export_igst" ? "igst" : "lut",
      _invoiceType: newRawType,
    }));
  }

  function handleCategoryChange(serviceId) {
    const svc = services.find((s) => s.id === serviceId) || null;
    // Renumber the whole batch so moving one invoice doesn't leave gaps/duplicates
    setInvoices((prev) => recalculateNumbers(prev.map((inv, i) =>
      i === selectedIdx
        ? { ...inv, serviceId: svc?.id || null, serviceName: svc?.name || null, invoiceNumber: svc ? inv.invoiceNumber : "" }
        : inv
    )));
  }

  function recalculateNumbers(updatedInvoices) {
    const batchCounts = {};
    return updatedInvoices.map((inv) => {
      const svcId = inv.serviceId || "__none__";
      const svc = services.find((s) => s.id === inv.serviceId) || null;
      if (!svc) return inv;
      const count = batchCounts[svcId] || 0;
      const newNumber = generateBulkInvoiceNumber(svc, drafts, count, inv.invoiceDate);
      batchCounts[svcId] = count + 1;
      return { ...inv, invoiceNumber: newNumber };
    });
  }

  // ── Universal Edit Functions - Apply changes to ALL invoices ──
  const isExport = (inv) => inv.invoiceSubtype === "export_lut" || inv.invoiceSubtype === "export_igst";

  function applyUniversalCategory(serviceId) {
    if (!serviceId) return;
    const svc = services.find((s) => s.id === serviceId) || null;
    setInvoices((prev) => recalculateNumbers(prev.map((inv) => ({ ...inv, serviceId: svc?.id || null, serviceName: svc?.name || null }))));
    flashNotice(`Category set to ${svc?.name || "—"} on all invoices`);
  }

  function applyUniversalType(newRawType) {
    if (!newRawType) return;
    const config = INVOICE_TYPE_MAP[newRawType] || INVOICE_TYPE_MAP.gst;
    setInvoices((prev) => prev.map((inv) => ({
      ...inv,
      invoiceType: config.invoiceType, 
      invoiceSubtype: config.invoiceSubtype, 
      taxMode: config.taxMode,
      taxType: config.invoiceSubtype === "export_lut" || config.invoiceSubtype === "export_igst" ? "EXPORT" : inv.taxType,
      gstRate: config.invoiceSubtype === "export_lut" ? 0 : inv.gstRate,
      countryOfSupply: config.invoiceSubtype === "export_lut" || config.invoiceSubtype === "export_igst" ? "United States" : "India",
      exportType: config.invoiceSubtype === "export_igst" ? "igst" : "lut",
      _invoiceType: newRawType,
    })));
    flashNotice(`Type set to ${config.label} on all invoices`);
  }

  function applyUniversalGstRate(rate) {
    if (rate === "") return;
    const gstRate = Number(rate);
    // Export (LUT) invoices are always 0%
    setInvoices((prev) => prev.map((inv) => inv.invoiceSubtype === "export_lut" ? inv : { ...inv, gstRate }));
    flashNotice(`GST set to ${gstRate}% on all invoices`);
  }

  function applyUniversalTaxType(taxType) {
    if (!taxType) return;
    // Export invoices keep their EXPORT tax type
    setInvoices((prev) => prev.map((inv) => isExport(inv) ? inv : {
      ...inv,
      taxType,
      taxMode: taxType === "INTRA_STATE" ? "intra" : "inter",
    }));
    flashNotice(`Tax type set to ${taxType === "INTRA_STATE" ? "CGST+SGST" : "IGST"} on all invoices`);
  }

  function applyUniversalCurrency(currency) {
    if (!currency) return;
    setInvoices((prev) => prev.map((inv) => ({ ...inv, currency })));
    flashNotice(`Currency set to ${currency} on all invoices`);
  }

  function applyUniversalStatus(paymentStatus) {
    if (!paymentStatus) return;
    setInvoices((prev) => prev.map((inv) => ({ ...inv, paymentStatus })));
    flashNotice(`Status set to ${paymentStatus} on all invoices`);
  }

  function applyUniversalSacHsn(code) {
    if (!code) return;
    setInvoices((prev) => prev.map((inv) => ({
      ...inv,
      items: inv.items.map((item, idx) => 
        idx === 0 ? { ...item, sac: code, hsn: code } : item
      ),
    })));
    flashNotice(`SAC/HSN set to ${code} on all invoices`);
  }

  function applyUniversalDescription(description) {
    if (!description.trim()) return;
    setInvoices((prev) => prev.map((inv) => ({
      ...inv,
      items: inv.items.map((item, idx) => 
        idx === 0 ? { ...item, description: description.trim() } : item
      ),
    })));
    flashNotice("Description updated on all invoices");
  }

  async function handleSaveAll() {
    if (!invoices.length) return;

    // Pre-flight checks: missing / duplicate invoice numbers
    const missingIdx = invoices.findIndex((inv) => !inv.invoiceNumber?.trim());
    if (missingIdx >= 0) {
      setSelectedIdx(missingIdx);
      alert(`Invoice ${missingIdx + 1} has no invoice number. Pick a category or enter a number before saving.`);
      return;
    }
    const existingNumbers = new Set(drafts.map((d) => (d.invoiceNumber || "").trim()));
    const seen = new Set();
    const dupes = [];
    invoices.forEach((inv) => {
      const n = inv.invoiceNumber.trim();
      if (existingNumbers.has(n) || seen.has(n)) dupes.push(n);
      seen.add(n);
    });
    if (dupes.length && !window.confirm(
      `${dupes.length} invoice number${dupes.length !== 1 ? "s" : ""} already exist (e.g. ${dupes.slice(0, 3).join(", ")}). Save anyway?`
    )) return;

    setStep("saving");
    setSaveProgress({ done: 0, total: invoices.length });
    const toSave = invoices.map((inv) => ({ ...inv, savedAt: new Date().toISOString() }));
    let results;
    try {
      results = await onBulkSave(toSave, (done, total) => setSaveProgress({ done, total }));
    } catch (err) {
      results = toSave.map((inv) => ({ id: inv.id, status: "error", error: err.message }));
    }
    if (!Array.isArray(results)) results = toSave.map((inv) => ({ id: inv.id, status: "saved" }));

    // Keep only the failed invoices so they can be retried
    const failedIds = new Set(results.filter((r) => r.status === "error").map((r) => r.id));
    setInvoices((prev) => prev.filter((inv) => failedIds.has(inv.id)));
    setSelectedIdx(0);
    setSaveResults(results); setStep("done");
  }

  const current = invoices[selectedIdx] || null;
  const savedCount = saveResults.filter((r) => r.status === "saved").length;
  const errorCount = saveResults.filter((r) => r.status === "error").length;

  const batchStats = useMemo(() => {
    const dates = invoices.map((inv) => inv.invoiceDate).filter(Boolean).sort();
    return {
      total: invoices.reduce((s, inv) => s + calculateInvoiceTotals(inv).totalInr, 0),
      paid: invoices.filter((inv) => inv.paymentStatus === "Paid").length,
      from: dates[0] || "",
      to: dates[dates.length - 1] || "",
    };
  }, [invoices]);

  // Value shared by every invoice ("" when they differ) — Universal Edit shows
  // this so the selects reflect the batch's real state after applying
  function commonValue(getter, list = invoices) {
    if (!list.length) return "";
    const first = String(getter(list[0]) ?? "");
    return list.every((inv) => String(getter(inv) ?? "") === first) ? first : "";
  }
  const nonExport = invoices.filter((inv) => inv.invoiceSubtype !== "export_lut" && inv.invoiceSubtype !== "export_igst");
  const shared = {
    category: commonValue((inv) => inv.serviceId || ""),
    type: commonValue((inv) => inv._invoiceType || "gst"),
    gst: commonValue((inv) => inv.gstRate),
    taxType: commonValue((inv) => inv.taxType, nonExport),
    currency: commonValue((inv) => inv.currency),
    status: commonValue((inv) => inv.paymentStatus || "Unpaid"),
    sac: commonValue((inv) => inv.items[0]?.sac || inv.items[0]?.hsn || ""),
    description: commonValue((inv) => inv.items[0]?.description || ""),
  };
  const mixedLabel = "Mixed — choose to apply…";

  // Search keeps each invoice's real index so selection still works
  const visibleRows = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    return invoices
      .map((inv, idx) => ({ inv, idx }))
      .filter(({ inv }) => !q || [
        inv.buyer?.customerName, inv.buyer?.companyName, inv.buyer?.email,
        inv.invoiceNumber, inv.paymentDetails?.paymentId,
      ].some((v) => (v || "").toLowerCase().includes(q)));
  }, [invoices, listQuery]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Topbar ── */}
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Bulk CSV Import</div>
            <div className="topbar-subtitle">Upload a CSV to generate, preview, and save multiple invoices at once</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <StepBar step={step} />
          {step === "preview" && invoices.length > 0 && (
            <button type="button" className="primary-button" onClick={handleSaveAll} style={{ gap: 6 }}>
              <Save size={14} /> Save All ({invoices.length})
            </button>
          )}
        </div>
      </div>

      <div className="page-body">
        <div style={{ maxWidth: step === "preview" ? 1480 : 1200, margin: "0 auto", padding: "0 0 40px" }}>

          {/* ══════════════════════════════════════════════════════════════
              STEP 1 — UPLOAD
              ══════════════════════════════════════════════════════════════ */}
          {step === "upload" && (
            <div style={{ maxWidth: 760, margin: "0 auto" }}>

              {/* Hero info card */}
              <div style={{
                display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 28,
              }}>
                {[
                  { icon: <Upload size={18} />, color: "#6366f1", bg: "#eef2ff", title: "Upload CSV", desc: "One row per invoice. Any spreadsheet app works." },
                  { icon: <Sparkles size={18} />, color: "#10b981", bg: "#d1fae5", title: "Auto-Generate", desc: "Invoice numbers, tax, and formatting handled for you." },
                  { icon: <Eye size={18} />, color: "#f59e0b", bg: "#fef9c3", title: "Preview & Save", desc: "Review each invoice before saving to All Invoices." },
                ].map((c) => (
                  <div key={c.title} style={{
                    padding: "16px 18px", borderRadius: 12, border: "1px solid var(--border)",
                    background: "var(--surface)", display: "flex", gap: 12, alignItems: "flex-start",
                  }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: c.bg, color: c.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {c.icon}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.87rem", marginBottom: 2 }}>{c.title}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--muted)", lineHeight: 1.4 }}>{c.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Upload zone */}
              <div style={{
                background: "var(--surface)", borderRadius: 16, border: "1px solid var(--border)",
                overflow: "hidden", marginBottom: 20,
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              }}>
                {/* Header */}
                <div style={{
                  padding: "16px 22px", borderBottom: "1px solid var(--border)",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--accent-soft)", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <FileSpreadsheet size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>Upload CSV File</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>Step 1 of 3</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <a
                      href="/invoice_bulk_import_template.csv"
                      download="invoice_bulk_import_template.csv"
                      className="secondary-button"
                      style={{ fontSize: "0.8rem", padding: "7px 14px", textDecoration: "none", gap: 6 }}
                    >
                      <Download size={13} /> Example CSV (10 invoices)
                    </a>
                    <button type="button" className="secondary-button" onClick={downloadSampleCsv} style={{ fontSize: "0.8rem", padding: "7px 14px", gap: 6 }}>
                      <Download size={13} /> Blank Template
                    </button>
                  </div>
                </div>

                <div style={{ padding: "22px" }}>
                  {!csvFile ? (
                    <div
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        border: `2px dashed ${dragOver ? "var(--accent)" : "var(--border-strong)"}`,
                        borderRadius: 12, padding: "52px 24px", textAlign: "center", cursor: "pointer",
                        background: dragOver ? "var(--accent-soft)" : "var(--surface2)",
                        transition: "all 0.18s",
                      }}
                    >
                      <div style={{
                        width: 56, height: 56, borderRadius: 14, margin: "0 auto 14px",
                        background: dragOver ? "var(--accent)" : "var(--surface3)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        transition: "all 0.18s",
                      }}>
                        <Upload size={24} style={{ color: dragOver ? "#fff" : "var(--muted)" }} />
                      </div>
                      <p style={{ fontWeight: 700, color: "var(--text)", marginBottom: 4, fontSize: "0.95rem" }}>
                        {dragOver ? "Drop your file here" : "Drag & drop your CSV here"}
                      </p>
                      <p style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: 18 }}>
                        or click to browse — only <strong>.csv</strong> files are supported
                      </p>
                      <button type="button" className="secondary-button" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} style={{ gap: 6 }}>
                        <FileSpreadsheet size={14} /> Browse file
                      </button>
                      <input ref={fileInputRef} type="file" accept=".csv,text/csv" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files?.[0])} />
                    </div>
                  ) : (
                    <div>
                      {/* File selected */}
                      <div style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "14px 16px",
                        background: "var(--surface2)", borderRadius: 10,
                        border: "1.5px solid #a7f3d0", marginBottom: 16,
                      }}>
                        <div style={{ width: 38, height: 38, borderRadius: 8, background: "#d1fae5", color: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <FileSpreadsheet size={18} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: "0.87rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{csvFile.name}</div>
                          <div style={{ fontSize: "0.74rem", color: "var(--muted)" }}>{(csvFile.size / 1024).toFixed(1)} KB · CSV File</div>
                        </div>
                        <button type="button" onClick={clearFile} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", padding: 4, borderRadius: 6 }}>
                          <X size={16} />
                        </button>
                      </div>

                      {parseError && (
                        <div style={{
                          display: "flex", alignItems: "center", gap: 8, marginBottom: 14,
                          padding: "10px 14px", background: "#fef2f2", borderRadius: 8,
                          color: "#dc2626", fontSize: "0.84rem", border: "1px solid #fca5a5",
                        }}>
                          <AlertCircle size={15} />{parseError}
                        </div>
                      )}

                      <button type="button" className="primary-button" onClick={handleParse} style={{ gap: 8 }}>
                        <Zap size={15} /> Generate Invoices & Preview
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Invoice type + column reference — collapsible-looking panels */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>

                {/* Invoice types */}
                <div style={{ background: "var(--surface)", borderRadius: 14, border: "1px solid var(--border)", overflow: "hidden" }}>
                  <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
                    <Table2 size={15} style={{ color: "var(--accent)" }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>invoice_type values</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>Use in the invoice_type column</div>
                    </div>
                  </div>
                  <div style={{ padding: "6px 0" }}>
                    {[
                      ["gst", "GST Invoice", "#eff6ff", "#1d4ed8"],
                      ["export_lut", "Export (LUT) — 0% GST", "#f0fdf4", "#15803d"],
                      ["export_igst", "Export with IGST", "#f0fdf4", "#15803d"],
                      ["proforma", "Proforma / Quote", "#fefce8", "#854d0e"],
                      ["po", "PO Invoice", "#faf5ff", "#6d28d9"],
                      ["standard", "Alias for gst", "#f3f4f6", "#374151"],
                    ].map(([val, label, bg, color]) => (
                      <div key={val} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 18px", borderBottom: "1px solid var(--border-light, #f1f5f9)" }}>
                        <code style={{ fontSize: "0.77rem", background: bg, color, padding: "2px 7px", borderRadius: 5, fontFamily: "monospace", fontWeight: 700, flexShrink: 0 }}>{val}</code>
                        <span style={{ fontSize: "0.78rem", color: "var(--text2)" }}>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Key columns */}
                <div style={{ background: "var(--surface)", borderRadius: 14, border: "1px solid var(--border)", overflow: "hidden" }}>
                  <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
                    <Settings2 size={15} style={{ color: "var(--accent)" }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>Key columns</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>Required & important fields</div>
                    </div>
                  </div>
                  <div style={{ padding: "6px 0" }}>
                    {[
                      ["customer_name", "Yes*", "Contact / buyer name"],
                      ["company_name", "Yes*", "*One of these required"],
                      ["item_description", "Yes", "Service or product name"],
                      ["item_price", "Yes", "Rate per unit"],
                      ["payment_date", "No", "Used as invoice date"],
                      ["invoice_date", "No", "Fallback if no payment date"],
                      ["gst_rate", "No", "0 / 5 / 12 / 18 / 28"],
                      ["tax_type", "No", "INTER_STATE or INTRA_STATE"],
                      ["currency", "No", "INR / USD / EUR"],
                      ["invoice_number", "No", "Auto-generated if blank"],
                    ].map(([col, req, note]) => (
                      <div key={col} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 18px", borderBottom: "1px solid var(--border-light, #f1f5f9)" }}>
                        <code style={{ fontSize: "0.73rem", color: "var(--accent)", fontFamily: "monospace", flexShrink: 0, minWidth: 120 }}>{col}</code>
                        <span style={{ fontSize: "0.7rem", fontWeight: 700, color: req.startsWith("Yes") ? "#dc2626" : "var(--muted)", flexShrink: 0 }}>{req}</span>
                        <span style={{ fontSize: "0.73rem", color: "var(--text2)" }}>{note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Full column reference */}
              <div style={{ background: "var(--surface)", borderRadius: 14, border: "1px solid var(--border)", overflow: "hidden" }}>
                <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
                  <Info size={15} style={{ color: "var(--accent)" }} />
                  <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>All 30 CSV columns</div>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.79rem" }}>
                    <thead>
                      <tr style={{ background: "var(--surface2)" }}>
                        <th style={{ textAlign: "left", padding: "8px 18px", fontWeight: 700, color: "var(--text2)", borderBottom: "1px solid var(--border)" }}>Column</th>
                        <th style={{ textAlign: "left", padding: "8px 12px", fontWeight: 700, color: "var(--text2)", borderBottom: "1px solid var(--border)" }}>Required</th>
                        <th style={{ textAlign: "left", padding: "8px 12px", fontWeight: 700, color: "var(--text2)", borderBottom: "1px solid var(--border)" }}>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["invoice_number","No","Leave blank — auto-generated from Invoice Category. Fill in to override."],
                        ["invoice_date","No","YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY or 04-Oct-2026 (time is ignored). If a payment_date / Payment Date column exists, it is used as the invoice date instead. Defaults to today."],
                        ["due_date","No","Same date formats as invoice_date. Defaults to invoice_date"],
                        ["invoice_type","No","gst | export_lut | export_igst | proforma | po. Defaults to gst"],
                        ["customer_name","Yes*","Contact or customer name"],
                        ["company_name","Yes*","*At least one of these required"],
                        ["customer_email","No","Buyer email address"],
                        ["customer_phone","No","Buyer phone / mobile"],
                        ["customer_address","No","Full address on one line"],
                        ["customer_gstin","No","15-digit GST number"],
                        ["customer_state","No","Indian state name e.g. Maharashtra"],
                        ["item_description","Yes","Service / product name"],
                        ["item_details","No","Extra detail text for the line item"],
                        ["item_quantity","No","Defaults to 1"],
                        ["item_unit","No","Service, Nos, Hours, Kg, Pcs, Ltr, Mtr, Box, Set, Job"],
                        ["item_price","Yes","Rate per unit in the selected currency"],
                        ["item_discount_pct","No","Discount as a percentage e.g. 10 for 10%"],
                        ["item_sac","No","SAC code for services"],
                        ["item_hsn","No","HSN code for goods"],
                        ["currency","No","INR (default), USD, or EUR"],
                        ["gst_rate","No","0, 5, 12, 18, or 28. Forced to 0 for export_lut"],
                        ["tax_type","No","INTER_STATE (default) or INTRA_STATE. Auto-set for export types"],
                        ["payment_terms","No","e.g. Immediate, Net 30, Net 45"],
                        ["payment_mode","No","Bank Transfer, UPI, Cheque, Cash, Online, Other"],
                        ["payment_status","No","Paid, Unpaid (default) or Partial"],
                        ["notes","No","Footer notes. Text like 'Payment ID: … Bank RRN: … Payment method UPI: (…)' is detected and moved into Payment Details"],
                        ["payment_id","No","Gateway payment ID (e.g. pay_…). Printed under Payment Details at the bottom of the invoice"],
                        ["bank_rrn","No","Bank RRN / UTR for the payment (also accepts: rrn, utr)"],
                        ["payment_method","No","upi, card, netbanking, wallet… (also accepts: method)"],
                        ["upi_id","No","Payer UPI ID e.g. name@oksbi (also accepts: vpa)"],
                      ].map(([col, req, note], i) => (
                        <tr key={col} style={{ background: i % 2 === 0 ? "transparent" : "var(--surface2)" }}>
                          <td style={{ padding: "7px 18px", fontFamily: "monospace", color: "var(--accent)", fontSize: "0.78rem" }}>{col}</td>
                          <td style={{ padding: "7px 12px", color: req.startsWith("Yes") ? "#dc2626" : "var(--muted)", fontWeight: 600, whiteSpace: "nowrap" }}>{req}</td>
                          <td style={{ padding: "7px 12px", color: "var(--text2)" }}>{note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 2 — PREVIEW
              ══════════════════════════════════════════════════════════════ */}
          {step === "preview" && (
            <div className="bulk-preview">

              {/* ── Summary strip ── */}
              <div className="bulk-summary">
                <div className="bulk-stat">
                  <span className="bulk-stat-label">Invoices</span>
                  <span className="bulk-stat-value">{invoices.length}</span>
                </div>
                <div className="bulk-stat">
                  <span className="bulk-stat-label">Total (incl. GST)</span>
                  <span className="bulk-stat-value">{formatMoney(batchStats.total, "INR")}</span>
                </div>
                <div className="bulk-stat">
                  <span className="bulk-stat-label">Invoice dates</span>
                  <span className="bulk-stat-value bulk-stat-value--sm">
                    {batchStats.from ? (batchStats.from === batchStats.to ? batchStats.from : `${batchStats.from} → ${batchStats.to}`) : "—"}
                  </span>
                  {dateColumn && <span className="bulk-stat-hint">from <code>{dateColumn}</code></span>}
                </div>
                <div className="bulk-stat">
                  <span className="bulk-stat-label">Status</span>
                  <span className="bulk-stat-value bulk-stat-value--sm">
                    <span className="bulk-badge bulk-badge--paid">{batchStats.paid} Paid</span>{" "}
                    <span className="bulk-badge bulk-badge--unpaid">{invoices.length - batchStats.paid} Unpaid</span>
                  </span>
                </div>
                <div className="bulk-summary-actions">
                  {warnings.length > 0 && (
                    <button type="button" className="bulk-chip bulk-chip--warn" onClick={() => setShowWarnings((v) => !v)}>
                      <AlertCircle size={13} /> {warnings.length} warning{warnings.length !== 1 ? "s" : ""}
                    </button>
                  )}
                  <button type="button" className="secondary-button" onClick={clearFile} style={{ padding: "6px 12px", fontSize: "0.8rem" }}>
                    <Upload size={13} /> Re-upload
                  </button>
                </div>
              </div>

              {showWarnings && warnings.length > 0 && (
                <div className="bulk-warnings">
                  <div className="bulk-warnings-head">
                    <AlertCircle size={14} /> Defaults were applied to these rows
                    <button type="button" className="bulk-icon-btn" onClick={() => setShowWarnings(false)} aria-label="Close"><X size={14} /></button>
                  </div>
                  <ul>
                    {warnings.map((w) => w.messages.map((msg, mi) => (
                      <li key={`${w.row}-${mi}`}><b>Row {w.row}:</b> {msg}</li>
                    )))}
                  </ul>
                </div>
              )}

              {/* ── Universal edit (collapsible) ── */}
              <div className={`bulk-card bulk-universal${universalOpen ? " is-open" : ""}`}>
                <button type="button" className="bulk-universal-head" onClick={() => setUniversalOpen((v) => !v)}>
                  <span className="bulk-universal-icon"><Layers size={14} /></span>
                  <span className="bulk-universal-title">Apply to all invoices</span>
                  <span className="bulk-universal-sub">Change category, tax, status, SAC or description for all {invoices.length} at once</span>
                  {universalNotice && (
                    <span className="bulk-chip bulk-chip--ok" onClick={(e) => e.stopPropagation()}>
                      <CheckCircle size={12} /> {universalNotice}
                    </span>
                  )}
                  <ChevronDown size={16} className="bulk-universal-chevron" />
                </button>

                {universalOpen && (
                  <div className="bulk-field-grid bulk-universal-body">
                    {services.length > 0 && (
                      <Field label="Category">
                        <select className={`bulk-input${shared.category ? " is-uniform" : ""}`} value={shared.category} onChange={(e) => e.target.value && applyUniversalCategory(e.target.value)}>
                          <option value="">{mixedLabel}</option>
                          {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.prefix})</option>)}
                        </select>
                      </Field>
                    )}
                    <Field label="Type">
                      <select className={`bulk-input${shared.type ? " is-uniform" : ""}`} value={shared.type} onChange={(e) => e.target.value && applyUniversalType(e.target.value)}>
                        <option value="">{mixedLabel}</option>
                        <option value="gst">GST Invoice</option>
                        <option value="export_lut">Export (LUT)</option>
                        <option value="export_igst">Export (IGST)</option>
                        <option value="proforma">Proforma</option>
                        <option value="po">PO Invoice</option>
                      </select>
                    </Field>
                    <Field label="GST %">
                      <select className={`bulk-input${shared.gst !== "" ? " is-uniform" : ""}`} value={shared.gst} onChange={(e) => e.target.value !== "" && applyUniversalGstRate(e.target.value)}>
                        <option value="">{mixedLabel}</option>
                        {[...new Set(["0", "5", "12", "18", "28", ...(shared.gst !== "" ? [shared.gst] : [])])].map((r) => <option key={r} value={r}>{r}%</option>)}
                      </select>
                    </Field>
                    <Field label="Tax type">
                      <select className={`bulk-input${shared.taxType ? " is-uniform" : ""}`} value={shared.taxType} disabled={!nonExport.length} onChange={(e) => e.target.value && applyUniversalTaxType(e.target.value)}>
                        <option value="">{nonExport.length ? mixedLabel : "Export invoices only"}</option>
                        <option value="INTER_STATE">IGST (Inter-State)</option>
                        <option value="INTRA_STATE">CGST+SGST (Intra)</option>
                      </select>
                    </Field>
                    <Field label="Currency">
                      <select className={`bulk-input${shared.currency ? " is-uniform" : ""}`} value={shared.currency} onChange={(e) => e.target.value && applyUniversalCurrency(e.target.value)}>
                        <option value="">{mixedLabel}</option>
                        <option value="INR">INR ₹</option>
                        <option value="USD">USD $</option>
                        <option value="EUR">EUR €</option>
                      </select>
                    </Field>
                    <Field label="Status">
                      <select className={`bulk-input${shared.status ? " is-uniform" : ""}`} value={shared.status} onChange={(e) => e.target.value && applyUniversalStatus(e.target.value)}>
                        <option value="">{mixedLabel}</option>
                        <option value="Unpaid">Unpaid</option>
                        <option value="Paid">Paid</option>
                        <option value="Partial">Partial</option>
                      </select>
                    </Field>
                    <Field label="SAC / HSN">
                      <input
                        className={`bulk-input${shared.sac ? " is-uniform" : ""}`} value={universalSacHsn}
                        placeholder={shared.sac ? `All: ${shared.sac} — type to change` : "e.g. 999294 — press Enter"}
                        onChange={(e) => setUniversalSacHsn(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter" && e.target.value.trim()) { applyUniversalSacHsn(e.target.value.trim()); setUniversalSacHsn(""); } }}
                        onBlur={(e) => { if (e.target.value.trim()) { applyUniversalSacHsn(e.target.value.trim()); setUniversalSacHsn(""); } }}
                      />
                    </Field>
                    <Field label="Item description" wide>
                      <input
                        className={`bulk-input${shared.description ? " is-uniform" : ""}`} value={universalDescription}
                        placeholder={shared.description ? `All: ${shared.description} — type to change` : "Different per invoice — type a description and press Enter"}
                        onChange={(e) => setUniversalDescription(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter" && e.target.value.trim()) { applyUniversalDescription(e.target.value); setUniversalDescription(""); } }}
                        onBlur={(e) => { if (e.target.value.trim()) { applyUniversalDescription(e.target.value); setUniversalDescription(""); } }}
                      />
                    </Field>
                  </div>
                )}
              </div>

              {/* ── List + detail ── */}
              <div className="bulk-layout">
                <aside className="bulk-card bulk-list">
                  <div className="bulk-list-head">
                    <div className="bulk-list-search">
                      <Search size={13} />
                      <input value={listQuery} onChange={(e) => setListQuery(e.target.value)} placeholder="Search name, number, payment ID…" />
                      {listQuery && <button type="button" className="bulk-icon-btn" onClick={() => setListQuery("")} aria-label="Clear search"><X size={12} /></button>}
                    </div>
                  </div>
                  <div className="bulk-list-body">
                    {visibleRows.map(({ inv, idx }) => (
                      <BulkListRow
                        key={inv.id} invoice={inv} index={idx}
                        isSelected={idx === selectedIdx}
                        onSelect={() => setSelectedIdx(idx)}
                        onRemove={removeInvoice}
                      />
                    ))}
                    {!visibleRows.length && <div className="bulk-list-empty">No invoices match “{listQuery}”</div>}
                  </div>
                </aside>

                <section className="bulk-card bulk-detail">
                  {current ? (
                    <>
                      <div className="bulk-detail-head">
                        <div className="bulk-detail-nav">
                          <button type="button" className="bulk-icon-btn bulk-icon-btn--bordered" onClick={goPrev} disabled={selectedIdx === 0} aria-label="Previous invoice"><ChevronLeft size={15} /></button>
                          <button type="button" className="bulk-icon-btn bulk-icon-btn--bordered" onClick={goNext} disabled={selectedIdx === invoices.length - 1} aria-label="Next invoice"><ChevronRight size={15} /></button>
                        </div>
                        <div className="bulk-detail-title">
                          <div className="bulk-detail-name">{current.buyer?.companyName || current.buyer?.customerName || "Unknown client"}</div>
                          <div className="bulk-detail-sub">
                            Invoice {selectedIdx + 1} of {invoices.length}
                            {current._csvRow ? ` · CSV row ${current._csvRow}` : ""}
                            {" · "}<b>{formatMoney(calculateInvoiceTotals(current).totalInr, current.currency)}</b>
                          </div>
                        </div>
                        <div className="bulk-tabs" role="tablist">
                          <button type="button" role="tab" aria-selected={detailTab === "details"} className={detailTab === "details" ? "is-active" : ""} onClick={() => setDetailTab("details")}>
                            <Settings2 size={13} /> Details
                          </button>
                          <button type="button" role="tab" aria-selected={detailTab === "preview"} className={detailTab === "preview" ? "is-active" : ""} onClick={() => setDetailTab("preview")}>
                            <Eye size={13} /> Preview
                          </button>
                        </div>
                      </div>

                      {detailTab === "details" ? (
                        <div className="bulk-detail-body">
                          <div className="bulk-section">
                            <div className="bulk-section-title">Invoice</div>
                            <div className="bulk-field-grid">
                              {services.length > 0 && (
                                <Field label="Category">
                                  <select className="bulk-input" value={current.serviceId || ""} onChange={(e) => handleCategoryChange(e.target.value)}>
                                    <option value="">— None —</option>
                                    {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.prefix})</option>)}
                                  </select>
                                </Field>
                              )}
                              <Field label="Type">
                                <select className="bulk-input" value={current._invoiceType || "gst"} onChange={(e) => handleTypeChange(e.target.value)}>
                                  <option value="gst">GST Invoice</option>
                                  <option value="export_lut">Export (LUT)</option>
                                  <option value="export_igst">Export (IGST)</option>
                                  <option value="proforma">Proforma</option>
                                  <option value="po">PO Invoice</option>
                                </select>
                              </Field>
                              <Field label="Number">
                                <input className="bulk-input" value={current.invoiceNumber} placeholder="Auto" onChange={(e) => updateSelected((inv) => ({ ...inv, invoiceNumber: e.target.value }))} />
                              </Field>
                              <Field label="Invoice date">
                                <input type="date" className="bulk-input" value={current.invoiceDate} onChange={(e) => {
                                  const val = e.target.value;
                                  // Renumber so the FY suffix follows the new date
                                  setInvoices((prev) => recalculateNumbers(prev.map((inv, i) => (i === selectedIdx ? { ...inv, invoiceDate: val } : inv))));
                                }} />
                              </Field>
                              <Field label="Due date">
                                <input type="date" className="bulk-input" value={current.dueDate} onChange={(e) => updateSelected((inv) => ({ ...inv, dueDate: e.target.value }))} />
                              </Field>
                              <Field label="Status">
                                <select className="bulk-input" value={current.paymentStatus || "Unpaid"} onChange={(e) => updateSelected((inv) => ({ ...inv, paymentStatus: e.target.value }))}>
                                  <option value="Unpaid">Unpaid</option>
                                  <option value="Paid">Paid</option>
                                  <option value="Partial">Partial</option>
                                </select>
                              </Field>
                            </div>
                          </div>

                          <div className="bulk-section">
                            <div className="bulk-section-title">Customer</div>
                            <div className="bulk-field-grid">
                              <Field label="Name">
                                <input className="bulk-input" value={current.buyer?.customerName || ""} onChange={(e) => updateBuyer({ customerName: e.target.value })} />
                              </Field>
                              <Field label="Company">
                                <input className="bulk-input" value={current.buyer?.companyName || ""} placeholder="Optional" onChange={(e) => updateBuyer({ companyName: e.target.value })} />
                              </Field>
                              <Field label="Email">
                                <input className="bulk-input" value={current.buyer?.email || ""} onChange={(e) => updateBuyer({ email: e.target.value })} />
                              </Field>
                              <Field label="Phone">
                                <input className="bulk-input" value={current.buyer?.phone || ""} onChange={(e) => updateBuyer({ phone: e.target.value, mobile: e.target.value })} />
                              </Field>
                              <Field label="State">
                                <input className="bulk-input" value={current.buyer?.state || ""} onChange={(e) => updateBuyer({ state: e.target.value })} />
                              </Field>
                              <Field label="GSTIN">
                                <input className="bulk-input" value={current.buyer?.taxId || ""} placeholder="Optional" onChange={(e) => updateBuyer({ taxId: e.target.value })} />
                              </Field>
                            </div>
                          </div>

                          <div className="bulk-section">
                            <div className="bulk-section-title">Item &amp; tax</div>
                            <div className="bulk-field-grid">
                              <Field label="Description" wide>
                                <input className="bulk-input" value={current.items[0]?.description || ""} onChange={(e) => updateItem0({ description: e.target.value })} />
                              </Field>
                              <Field label="Price">
                                <input type="number" min={0} className="bulk-input" value={current.items[0]?.rateInr ?? 0} onChange={(e) => updateItem0({ rateInr: Number(e.target.value) || 0 })} />
                              </Field>
                              <Field label="SAC / HSN">
                                <input className="bulk-input" value={current.items[0]?.sac || current.items[0]?.hsn || ""} placeholder="e.g. 999294" onChange={(e) => updateItem0({ sac: e.target.value, hsn: e.target.value })} />
                              </Field>
                              {current.invoiceSubtype !== "export_lut" && (
                                <Field label="GST %">
                                  <input type="number" min={0} max={28} className="bulk-input" value={current.gstRate} onChange={(e) => updateSelected((inv) => ({ ...inv, gstRate: Number(e.target.value) }))} />
                                </Field>
                              )}
                              {current.invoiceSubtype !== "export_lut" && current.invoiceSubtype !== "export_igst" && (
                                <Field label="Tax type">
                                  <select className="bulk-input" value={current.taxType} onChange={(e) => updateSelected((inv) => ({ ...inv, taxType: e.target.value, taxMode: e.target.value === "INTRA_STATE" ? "intra" : "inter" }))}>
                                    <option value="INTER_STATE">IGST (Inter-State)</option>
                                    <option value="INTRA_STATE">CGST+SGST (Intra)</option>
                                  </select>
                                </Field>
                              )}
                              <Field label="Currency">
                                <select className="bulk-input" value={current.currency} onChange={(e) => updateSelected((inv) => ({ ...inv, currency: e.target.value }))}>
                                  <option value="INR">INR ₹</option>
                                  <option value="USD">USD $</option>
                                  <option value="EUR">EUR €</option>
                                </select>
                              </Field>
                            </div>
                          </div>

                          <div className="bulk-section">
                            <div className="bulk-section-title">Payment <span>· printed at the bottom of the invoice</span></div>
                            <div className="bulk-field-grid">
                              {[
                                ["paymentId", "Payment ID", "pay_…"],
                                ["bankRrn", "Bank RRN", "e.g. 614267750536"],
                                ["method", "Method", "UPI / Card / Netbanking"],
                                ["upiId", "UPI ID", "name@oksbi"],
                              ].map(([key, label, ph]) => (
                                <Field key={key} label={label}>
                                  <input
                                    className="bulk-input"
                                    value={current.paymentDetails?.[key] || ""}
                                    placeholder={ph}
                                    list={key === "method" ? "csv-payment-methods" : undefined}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateSelected((inv) => ({ ...inv, paymentDetails: { ...(inv.paymentDetails || {}), [key]: val } }));
                                    }}
                                  />
                                </Field>
                              ))}
                              <datalist id="csv-payment-methods">
                                <option value="UPI" /><option value="Card" /><option value="Netbanking" /><option value="Wallet" /><option value="Bank Transfer" />
                              </datalist>
                              <Field label="Notes" wide>
                                <textarea
                                  rows={2}
                                  className="bulk-input"
                                  value={current.notes || ""}
                                  placeholder="Footer notes printed on the invoice"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateSelected((inv) => ({ ...inv, notes: val }));
                                  }}
                                />
                              </Field>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bulk-preview-frame">
                          <InvoicePreview invoice={current} companyProfile={companyProfile || {}} bankAccounts={bankAccounts || []} />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="bulk-empty">
                      <FileText size={40} strokeWidth={1} />
                      <p>All invoices removed</p>
                      <button type="button" className="secondary-button" onClick={clearFile}>Re-upload CSV</button>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 3 — SAVING
              ══════════════════════════════════════════════════════════════ */}
          {step === "saving" && (
            <div style={{ textAlign: "center", padding: "100px 20px" }}>
              <div style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--accent-soft)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
                <Loader size={32} className="spin" style={{ color: "var(--accent)" }} />
              </div>
              <h3 style={{ margin: "0 0 8px", fontSize: "1.2rem" }}>Saving invoices…</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.85rem", marginBottom: 16 }}>
                {saveProgress.done} of {saveProgress.total} saved. Please keep this page open.
              </p>
              <div style={{ maxWidth: 320, height: 6, margin: "0 auto", borderRadius: 999, background: "var(--surface3)", overflow: "hidden" }}>
                <div style={{
                  height: "100%", background: "var(--accent)", transition: "width 0.2s",
                  width: `${saveProgress.total ? (saveProgress.done / saveProgress.total) * 100 : 0}%`,
                }} />
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 4 — DONE
              ══════════════════════════════════════════════════════════════ */}
          {step === "done" && (
            <div style={{ maxWidth: 480, margin: "80px auto", textAlign: "center" }}>
              <div style={{
                width: 80, height: 80, borderRadius: "50%",
                background: errorCount === 0 ? "#dcfce7" : "#fef2f2",
                display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px",
                boxShadow: errorCount === 0 ? "0 0 0 12px #f0fdf4" : "0 0 0 12px #fff5f5",
              }}>
                {errorCount === 0
                  ? <CheckCircle size={36} style={{ color: "#16a34a" }} />
                  : <AlertCircle size={36} style={{ color: "#dc2626" }} />
                }
              </div>
              <h2 style={{ margin: "0 0 8px", fontSize: "1.4rem" }}>
                {errorCount === 0 ? "All invoices saved!" : "Saved with errors"}
              </h2>
              <p style={{ color: "var(--muted)", marginBottom: 8 }}>
                {errorCount === 0
                  ? <><strong>{savedCount}</strong> invoice{savedCount !== 1 ? "s" : ""} added to <strong>All Invoices</strong>.</>
                  : <><strong>{savedCount}</strong> saved, <strong style={{ color: "#dc2626" }}>{errorCount}</strong> failed. The failed invoices were kept so you can retry them.</>
                }
              </p>
              {errorCount > 0 && saveResults.find((r) => r.error) && (
                <p style={{ fontSize: "0.78rem", color: "#dc2626", marginBottom: 20 }}>
                  {saveResults.find((r) => r.error).error}
                </p>
              )}
              {errorCount === 0 && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "6px 14px", fontSize: "0.8rem", color: "#15803d", marginBottom: 28 }}>
                  <CheckCircle size={13} /> You can now find them in All Invoices
                </div>
              )}
              <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                {errorCount > 0 && invoices.length > 0 && (
                  <button type="button" className="primary-button" onClick={() => { setSaveResults([]); setStep("preview"); }}>
                    Review & retry {invoices.length} failed
                  </button>
                )}
                <button type="button" className="secondary-button" onClick={clearFile}>
                  Import Another CSV
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
