// ─────────────────────────────────────────────
// uaeDocuments.js — UAE invoice & tax credit note document model.
//
// Documents are stored like every other invoice: one JSON row in the
// `invoices` / `credit_notes` tables, distinguished by countryCode: "AE".
// Amounts are native transaction-currency values (never INR).
//
// Lifecycle:  draft ──issue──▶ issued   (number assigned, tax snapshot frozen,
//                                       document locked; corrections only by
//                                       tax credit note — never edited/deleted)
// ─────────────────────────────────────────────
import { Dec } from "../decimal.js";
import { calculateInvoice, simplifiedInvoiceEligibility, validateCreditNote, VAT_CATEGORIES } from "../tax/UAEVATProvider.js";
import { validateTaxRegistration, getCountryConfig } from "../countries.js";

export const UAE_INVOICE_KINDS = Object.freeze({
  tax:        { value: "tax",        title: "TAX INVOICE",            titleAr: "فاتورة ضريبية",          isTaxDocument: true,  requiresVatRegistration: true,  prefix: "UAE-INV" },
  simplified: { value: "simplified", title: "SIMPLIFIED TAX INVOICE", titleAr: "فاتورة ضريبية مبسطة",    isTaxDocument: true,  requiresVatRegistration: true,  prefix: "UAE-SINV" },
  invoice:    { value: "invoice",    title: "INVOICE",                titleAr: "فاتورة",                isTaxDocument: false, requiresVatRegistration: false, prefix: "INV" },
  proforma:   { value: "proforma",   title: "PROFORMA INVOICE",       titleAr: "فاتورة مبدئية",          isTaxDocument: false, requiresVatRegistration: false, prefix: "PRO" },
  commercial: { value: "commercial", title: "COMMERCIAL INVOICE",     titleAr: "فاتورة تجارية",          isTaxDocument: false, requiresVatRegistration: false, prefix: "CI" },
});
export const UAE_CREDIT_NOTE = Object.freeze({ title: "TAX CREDIT NOTE", titleAr: "إشعار دائن ضريبي", prefix: "UAE-CN" });

export const CREDIT_NOTE_REASONS = [
  "Goods returned", "Price reduction / discount after supply", "Incorrect amount invoiced",
  "Supply cancelled", "Incorrect VAT treatment", "Other",
];

/** Invoice kinds available to a company (non-registered companies cannot issue tax invoices). */
export function availableInvoiceKinds(profile) {
  const registered = Boolean(profile?.vatRegistered);
  return Object.values(UAE_INVOICE_KINDS).filter((k) => registered ? k.value !== "invoice" : !k.requiresVatRegistration);
}

const today = () => new Date().toISOString().slice(0, 10);
const uid = (p) => `${p}-${(globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`)}`;

export function newUAELine(defaultCategory = "S") {
  return { id: uid("li"), description: "", details: "", quantity: 1, unit: "Nos", unitPrice: 0,
    discountPct: 0, discountAmount: 0, taxCategory: defaultCategory, vatRate: null };
}

export function createUAEInvoice(profile = {}, kind = null) {
  const registered = Boolean(profile.vatRegistered);
  const k = kind || (registered ? "tax" : "invoice");
  const defaultCategory = registered ? "S" : "O";
  return {
    id: `INV-${Date.now()}`,
    countryCode: "AE",
    docType: "invoice",
    invoiceKind: k,
    status: "draft",
    invoiceNumber: "",           // assigned when issued
    invoiceDate: today(),
    supplyDate: today(),
    dueDate: today(),
    currency: "AED",
    exchangeRateToAED: null,
    pricesIncludeVat: Boolean(profile.pricesIncludeVat),
    roundingMode: profile.vatRoundingMode || "category",
    placeOfSupply: profile.emirate || "",
    buyer: { customerId: null, name: "", companyName: "", address: "", emirate: "", country: "United Arab Emirates",
      trn: "", vatRegistered: false, email: "", phone: "", contactPerson: "" },
    shipTo: { sameAsBuyer: true, name: "", address: "", emirate: "", country: "United Arab Emirates" },
    items: [newUAELine(defaultCategory)],
    invoiceDiscount: { type: "amount", value: 0 },
    reference: "", poNumber: "",
    paymentTerms: "Due on receipt",
    notes: "", terms: "",
    selectedBankAccountId: "",
    paymentStatus: "Unpaid",
    payments: [],
    // Peppol PINT AE invoice transaction type flags (8 positions, 0/1). verify against MoF spec.
    transactionTypeFlags: "00000000",
    createdAt: new Date().toISOString(),
  };
}

/** Run the VAT engine for a UAE invoice / credit note document. */
export function calcUAEDocument(doc) {
  return calculateInvoice({
    currency: doc.currency || "AED",
    exchangeRateToAED: doc.exchangeRateToAED,
    pricesIncludeVat: doc.pricesIncludeVat,
    roundingMode: doc.roundingMode,
    invoiceDiscount: doc.invoiceDiscount,
    items: (doc.items || []).map((it) => ({
      id: it.id,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discountPct: it.discountPct,
      discountAmount: it.discountAmount,
      taxCategory: it.taxCategory,
      vatRate: it.taxCategory === "S" && it.vatRate !== null && it.vatRate !== "" ? it.vatRate : undefined,
    })),
  });
}

/** Safe variant for live previews: returns { calc, error }. */
export function tryCalcUAEDocument(doc) {
  try { return { calc: calcUAEDocument(doc), error: null }; }
  catch (err) { return { calc: null, error: err }; }
}

// ── Numbering ─────────────────────────────────────────────────

export function numberingPrefix(profile, kind) {
  const custom = profile?.uaeNumbering?.[kind]?.prefix;
  if (custom) return custom;
  return kind === "credit_note" ? UAE_CREDIT_NOTE.prefix : (UAE_INVOICE_KINDS[kind]?.prefix || "UAE-INV");
}

/**
 * Next sequential number for a prefix and year, e.g. UAE-INV-2026-00001.
 * Uses the highest existing sequence (not a count), so deleted drafts never
 * cause a duplicate, and numbers are unique within the company's documents.
 */
export function nextDocumentNumber(existingDocs, prefix, year, pad = 5) {
  const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-${year}-(\\d+)$`);
  let max = 0;
  for (const d of existingDocs || []) {
    const m = re.exec(d.invoiceNumber || d.creditNoteNumber || "");
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}-${year}-${String(max + 1).padStart(pad, "0")}`;
}

// ── Issue validation ──────────────────────────────────────────

/** Errors that block issuing; warnings are advisory. */
export function validateUAEInvoiceForIssue(doc, profile, calc = null) {
  const errors = [];
  const warnings = [];
  const kind = UAE_INVOICE_KINDS[doc.invoiceKind];
  const err = (field, message) => errors.push({ field, message });

  if (!kind) err("invoiceKind", "Choose an invoice type");
  if (kind?.requiresVatRegistration && !profile?.vatRegistered) {
    err("invoiceKind", "Only VAT-registered companies can issue tax invoices. Mark the company VAT registered in Settings or use “Invoice”.");
  }
  if (!profile?.name && !profile?.legalName) err("seller", "Company name is missing (Settings)");
  if (!profile?.addressLine1 && !profile?.street && !profile?.building) err("seller", "Company address is missing (Settings)");
  if (kind?.isTaxDocument) {
    if (!profile?.trn) err("seller.trn", "Company TRN is required on tax invoices (Settings → Tax & Compliance)");
    else if (validateTaxRegistration("AE", profile.trn)) err("seller.trn", "Company TRN must be 15 digits");
  }
  if (!doc.invoiceDate) err("invoiceDate", "Invoice date is required");
  if (!doc.buyer?.name && !doc.buyer?.companyName) err("buyer", "Customer name is required");

  if (doc.invoiceKind === "tax") {
    if (!doc.buyer?.address) err("buyer.address", "Customer address is required on a full tax invoice");
    if (doc.buyer?.vatRegistered && !doc.buyer?.trn) err("buyer.trn", "Customer is VAT registered: their TRN is required");
  }
  if (doc.buyer?.trn && validateTaxRegistration("AE", doc.buyer.trn)) err("buyer.trn", "Customer TRN must be 15 digits");

  (doc.items || []).forEach((it, i) => {
    if (!String(it.description || "").trim()) err(`items[${i}].description`, `Line ${i + 1}: description is required`);
    if (!kind?.isTaxDocument && it.taxCategory === "S" && !profile?.vatRegistered) {
      err(`items[${i}].taxCategory`, `Line ${i + 1}: a non-registered company cannot charge VAT`);
    }
  });

  let c = calc;
  try { c = c || calcUAEDocument(doc); }
  catch (e) { (e.errors || [{ message: e.message }]).forEach((x) => err(x.path || "items", x.message)); }

  if (c && doc.invoiceKind === "simplified") {
    const aedTotal = c.aed?.totalInclVat ?? c.totalInclVat;
    const elig = simplifiedInvoiceEligibility({
      recipientVatRegistered: Boolean(doc.buyer?.vatRegistered),
      totalInclVatAED: aedTotal,
      thresholdAED: getCountryConfig("AE").vat.simplifiedInvoiceThresholdAED,
    });
    if (!elig.eligible) err("invoiceKind", elig.reason);
  }
  if (c?.hasReverseCharge && !doc.buyer?.trn) warnings.push({ field: "buyer.trn", message: "Reverse charge lines: the customer's TRN should be shown" });
  if (doc.supplyDate && doc.invoiceDate && doc.supplyDate > doc.invoiceDate) {
    warnings.push({ field: "supplyDate", message: "Supply date is after the invoice date" });
  }
  if (c && Dec.of(c.totalInclVat).lte(0)) err("items", "Invoice total must be greater than zero");
  return { errors, warnings, calc: c };
}

/**
 * Issue a draft: assign number, freeze tax snapshot, lock.
 * @returns {{ doc?: object, errors: array, warnings: array }}
 */
export function issueUAEInvoice(doc, profile, existingDocs, now = new Date()) {
  if (doc.status && doc.status !== "draft") return { errors: [{ field: "status", message: "This document has already been issued" }], warnings: [] };
  const { errors, warnings, calc } = validateUAEInvoiceForIssue(doc, profile);
  if (errors.length) return { errors, warnings };
  const year = (doc.invoiceDate || now.toISOString()).slice(0, 4);
  const sameCompanyAE = (existingDocs || []).filter((d) => d.countryCode === "AE" && d.id !== doc.id);
  const invoiceNumber = nextDocumentNumber(sameCompanyAE, numberingPrefix(profile, doc.invoiceKind), year);
  return {
    errors: [],
    warnings,
    doc: {
      ...doc,
      status: "issued",
      invoiceNumber,
      issuedAt: now.toISOString(),
      sellerSnapshot: sellerSnapshot(profile),
      taxSnapshot: calc,
    },
  };
}

/** Seller details frozen at issue time so later Settings edits never alter issued documents. */
export function sellerSnapshot(p = {}) {
  return {
    name: p.legalName || p.name || "", tradeName: p.tradeName || "",
    address: [p.building, p.street, p.area, p.addressLine1, p.addressLine2].filter(Boolean).join(", "),
    emirate: p.emirate || "", poBox: p.poBox || "", country: "United Arab Emirates",
    trn: p.trn || "", vatRegistered: Boolean(p.vatRegistered),
    phone: p.phone || "", email: p.email || "", website: p.website || "",
  };
}

export const isEditable = (doc) => !doc.status || doc.status === "draft";
export const isDeletable = (doc) => isEditable(doc); // issued documents are never deleted

/** Totals used by lists/reports: issued docs use the frozen snapshot. */
export function docTotals(doc) {
  if (doc.taxSnapshot) return doc.taxSnapshot;
  const { calc } = tryCalcUAEDocument(doc);
  return calc;
}

// ── Payments ──────────────────────────────────────────────────

export function recordPayment(doc, { amount, date, mode = "Bank Transfer", reference = "" }) {
  if (doc.status !== "issued") throw new Error("Payments can only be recorded on issued invoices");
  const amt = Dec.of(amount);
  if (amt.lte(0)) throw new Error("Payment amount must be greater than zero");
  const totals = docTotals(doc);
  const due = Dec.of(totals?.amountDue ?? totals?.totalInclVat ?? 0);
  const paidSoFar = Dec.sum((doc.payments || []).map((p) => p.amount));
  if (paidSoFar.plus(amt).gt(due)) throw new Error(`Payment exceeds the outstanding amount (${due.minus(paidSoFar).toFixed(2)})`);
  const payments = [...(doc.payments || []), { id: uid("pay"), amount: amt.toNumber(), date: date || today(), mode, reference }];
  const paid = paidSoFar.plus(amt);
  return { ...doc, payments, paymentStatus: paid.gte(due) ? "Paid" : "Partial", paidAt: paid.gte(due) ? (date || today()) : doc.paidAt };
}

export function outstandingAmount(doc, creditNotes = []) {
  const totals = docTotals(doc);
  if (!totals) return 0;
  const credited = Dec.sum(creditNotes.filter((c) => c.originalInvoiceId === doc.id && c.status === "issued")
    .map((c) => c.taxSnapshot?.totalInclVat || 0));
  const paid = Dec.sum((doc.payments || []).map((p) => p.amount));
  return Dec.of(totals.amountDue ?? totals.totalInclVat).minus(paid).minus(credited).max(0).toNumber();
}

// ── Tax credit notes ─────────────────────────────────────────

export function createUAECreditNote(invoice) {
  return {
    id: `CN-${Date.now()}`,
    countryCode: "AE",
    docType: "credit_note",
    status: "draft",
    creditNoteNumber: "",
    issueDate: today(),
    reason: CREDIT_NOTE_REASONS[0],
    reasonDetail: "",
    originalInvoiceId: invoice.id,
    originalInvoiceNumber: invoice.invoiceNumber,
    originalInvoiceDate: invoice.invoiceDate,
    originalInvoiceTotal: docTotals(invoice)?.totalInclVat ?? 0,
    currency: invoice.currency || "AED",
    exchangeRateToAED: invoice.exchangeRateToAED,
    pricesIncludeVat: invoice.pricesIncludeVat,
    roundingMode: invoice.roundingMode,
    buyer: { ...invoice.buyer },
    items: (invoice.items || []).map((it) => ({ ...it, id: uid("cni"), originalLineId: it.id, discountAmount: 0, discountPct: it.discountPct })),
    invoiceDiscount: { type: "amount", value: 0 },
    notes: "",
    createdAt: new Date().toISOString(),
  };
}

export function issueUAECreditNote(note, invoice, profile, existingNotes, now = new Date()) {
  const errors = [];
  if (note.status && note.status !== "draft") errors.push({ message: "This credit note has already been issued" });
  if (!invoice || invoice.status !== "issued") errors.push({ message: "A tax credit note must reference an issued invoice" });
  if (!note.reason) errors.push({ message: "Reason for the credit note is required" });
  if (UAE_INVOICE_KINDS[invoice?.invoiceKind]?.isTaxDocument && !profile?.trn) errors.push({ message: "Company TRN is required" });
  let calc = null;
  try { calc = calcUAEDocument(note); }
  catch (e) { (e.errors || [{ message: e.message }]).forEach((x) => errors.push({ message: x.message })); }
  if (calc && Dec.of(calc.totalInclVat).lte(0)) errors.push({ message: "Credit amount must be greater than zero" });

  if (calc && invoice) {
    const previously = Dec.sum((existingNotes || [])
      .filter((n) => n.originalInvoiceId === invoice.id && n.status === "issued" && n.id !== note.id)
      .map((n) => n.taxSnapshot?.totalInclVat || 0));
    const v = validateCreditNote({ originalCalc: docTotals(invoice), creditCalc: calc, previouslyCreditedInclVat: previously.toNumber() });
    v.errors.forEach((e) => errors.push(e));
  }
  if (errors.length) return { errors };
  const year = (note.issueDate || now.toISOString()).slice(0, 4);
  const creditNoteNumber = nextDocumentNumber(
    (existingNotes || []).filter((n) => n.countryCode === "AE").map((n) => ({ invoiceNumber: n.creditNoteNumber })),
    numberingPrefix(profile, "credit_note"), year);
  return {
    errors: [],
    doc: { ...note, status: "issued", creditNoteNumber, issuedAt: now.toISOString(),
      sellerSnapshot: sellerSnapshot(profile), taxSnapshot: calc,
      vatAdjustment: Dec.of(calc.totalVat).neg().toNumber() },
  };
}

export function categoryLabel(code) {
  return VAT_CATEGORIES[code]?.label || code;
}

// ── Amount in words (English, AED / Fils) ─────────────────────
const ONES = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function hundreds(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "");
  return `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${hundreds(n % 100)}` : ""}`;
}
function intWords(n) {
  if (n === 0) return "Zero";
  const scales = ["", "Thousand", "Million", "Billion"];
  const parts = [];
  for (let i = 0; n > 0; i += 1, n = Math.floor(n / 1000)) {
    const chunk = n % 1000;
    if (chunk) parts.unshift(`${hundreds(chunk)}${scales[i] ? ` ${scales[i]}` : ""}`);
  }
  return parts.join(" ");
}
export function amountInWordsAED(amount, currency = "AED") {
  const fixed = Dec.of(amount || 0).abs().toFixed(2);
  const [whole, frac] = fixed.split(".");
  const minor = currency === "AED" ? "Fils" : "Cents";
  const fracN = Number(frac);
  return `${currency} ${intWords(Number(whole))}${fracN ? ` and ${intWords(fracN)} ${minor}` : ""} Only`;
}
