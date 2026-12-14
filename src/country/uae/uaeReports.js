// ─────────────────────────────────────────────
// uaeReports.js — UAE VAT & financial reporting (pure functions).
//
// Sources (all already scoped to ONE UAE company by the caller):
//   invoices     — UAE invoice documents (only status "issued" tax documents count for VAT)
//   creditNotes  — UAE tax credit notes (status "issued")
//   expenses     — rows from the expenses table (VAT columns from migration mc_004)
//
// Output VAT  = VAT on issued tax invoices − VAT reversed by issued credit notes
//             + reverse-charge VAT self-assessed on purchases
// Input VAT   = VAT on purchases; only the explicitly recoverable part reduces liability
// Net payable = Output VAT − Recoverable input VAT
// ─────────────────────────────────────────────
import { Dec } from "../decimal.js";
import { UAE_INVOICE_KINDS, docTotals } from "./uaeDocuments.js";
import { calculatePurchaseVat } from "../tax/UAEVATProvider.js";

const inRange = (date, from, to) => (!from || date >= from) && (!to || date <= to);
const ZERO_BUCKETS = () => ({ standardRated: 0, zeroRated: 0, exempt: 0, outOfScope: 0, reverseCharge: 0 });

/** Convert a document amount to AED using its stored rate (AED documents: 1). */
function toAED(amount, doc) {
  if (!doc.currency || doc.currency === "AED") return Dec.of(amount || 0);
  return Dec.of(amount || 0).times(doc.exchangeRateToAED || 0).round(2);
}

export function isTaxDoc(inv) {
  return Boolean(UAE_INVOICE_KINDS[inv.invoiceKind]?.isTaxDocument);
}

/** Purchase VAT for one expense row (supports VAT columns from mc_004, falls back safely). */
export function expenseVat(e) {
  const hasClassification = e.recoverable_pct !== null && e.recoverable_pct !== undefined && e.recoverable_pct !== "";
  try {
    const r = calculatePurchaseVat({
      amount: e.gst_included ? e.amount : (e.base_amount ?? e.amount),
      amountIncludesVat: Boolean(e.gst_included),
      taxCategory: e.tax_treatment || (Number(e.tax_pct) > 0 ? "S" : "O"),
      vatRate: Number(e.tax_pct) > 0 ? Number(e.tax_pct) : undefined,
      recoverablePct: hasClassification ? Number(e.recoverable_pct) : undefined,
    });
    return r;
  } catch {
    return { amountExclVat: Number(e.base_amount || 0), inputVat: Number(e.tax_amount || 0), recoverableVat: 0,
      nonRecoverableVat: 0, recoverabilityPending: true, reverseChargeOutputVat: 0, taxCategory: e.tax_treatment || "S" };
  }
}

/**
 * Build all UAE reports for a period.
 * @param {object} p { invoices, creditNotes, expenses, from, to, customerId, customerName, category }
 */
export function buildVATReport({ invoices = [], creditNotes = [], expenses = [], from, to, customerKey, category } = {}) {
  const matchesCustomer = (doc) => !customerKey ||
    doc.buyer?.customerId === customerKey || (doc.buyer?.companyName || doc.buyer?.name) === customerKey;

  const issued = invoices.filter((i) => i.countryCode === "AE" && i.status === "issued"
    && inRange(i.invoiceDate, from, to) && matchesCustomer(i));
  const issuedCNs = creditNotes.filter((c) => c.countryCode === "AE" && c.status === "issued"
    && inRange(c.issueDate, from, to) && matchesCustomer(c));
  const periodExpenses = expenses.filter((e) => inRange(e.expense_date, from, to)
    && !["Rejected", "Cancelled", "Draft"].includes(e.status));

  const transactions = [];
  const sales = ZERO_BUCKETS();
  let outputVat = Dec.zero();
  let totalInvoiced = Dec.zero();
  let totalCollected = Dec.zero();
  let outstanding = Dec.zero();
  let overdueCount = 0;
  let overdueAmount = Dec.zero();
  const todayStr = new Date().toISOString().slice(0, 10);
  const customers = new Map();

  const customerRow = (doc) => {
    const key = doc.buyer?.customerId || doc.buyer?.companyName || doc.buyer?.name || "—";
    if (!customers.has(key)) {
      customers.set(key, { customer: doc.buyer?.companyName || doc.buyer?.name || "—", trn: doc.buyer?.trn || "",
        invoices: 0, taxable: Dec.zero(), vat: Dec.zero(), credited: Dec.zero(), total: Dec.zero() });
    }
    return customers.get(key);
  };

  for (const inv of issued) {
    const t = docTotals(inv);
    if (!t) continue;
    const tax = isTaxDoc(inv);
    const lines = (t.vatBreakdown || []).filter((b) => !category || b.category === category);
    if (category && lines.length === 0) continue;
    for (const b of lines) {
      const bucket = { S: "standardRated", Z: "zeroRated", E: "exempt", O: "outOfScope", AE: "reverseCharge" }[b.category];
      if (tax || b.category !== "S") sales[bucket] = Dec.of(sales[bucket]).plus(toAED(b.taxable, inv)).toNumber();
      transactions.push({
        date: inv.invoiceDate, type: "Sale", document: inv.invoiceNumber, party: inv.buyer?.companyName || inv.buyer?.name || "",
        trn: inv.buyer?.trn || "", category: b.category, rate: b.rate,
        taxable: toAED(b.taxable, inv).toNumber(), vat: tax ? toAED(b.vat, inv).toNumber() : 0,
      });
    }
    const invVat = tax ? toAED(category ? Dec.sum(lines.map((l) => l.vat)) : t.totalVat, inv) : Dec.zero();
    const invTaxable = toAED(Dec.sum(lines.map((l) => l.taxable)), inv);
    outputVat = outputVat.plus(invVat);
    const gross = toAED(t.amountDue ?? t.totalInclVat, inv);
    totalInvoiced = totalInvoiced.plus(gross);
    const paid = toAED(Dec.sum((inv.payments || []).map((p) => p.amount)), inv);
    totalCollected = totalCollected.plus(paid);
    const credited = Dec.sum(creditNotes.filter((c) => c.originalInvoiceId === inv.id && c.status === "issued")
      .map((c) => toAED(c.taxSnapshot?.totalInclVat || 0, c)));
    const open = gross.minus(paid).minus(credited).max(0);
    outstanding = outstanding.plus(open);
    if (open.gt(0) && inv.dueDate && inv.dueDate < todayStr) { overdueCount += 1; overdueAmount = overdueAmount.plus(open); }

    const row = customerRow(inv);
    row.invoices += 1; row.taxable = row.taxable.plus(invTaxable); row.vat = row.vat.plus(invVat); row.total = row.total.plus(gross);
  }

  let creditVat = Dec.zero();
  let creditTaxable = Dec.zero();
  const creditNoteRows = [];
  for (const cn of issuedCNs) {
    const t = cn.taxSnapshot;
    if (!t) continue;
    const lines = (t.vatBreakdown || []).filter((b) => !category || b.category === category);
    if (category && lines.length === 0) continue;
    const vat = toAED(Dec.sum(lines.map((l) => l.vat)), cn);
    const taxable = toAED(Dec.sum(lines.map((l) => l.taxable)), cn);
    creditVat = creditVat.plus(vat);
    creditTaxable = creditTaxable.plus(taxable);
    for (const b of lines) {
      const bucket = { S: "standardRated", Z: "zeroRated", E: "exempt", O: "outOfScope", AE: "reverseCharge" }[b.category];
      sales[bucket] = Dec.of(sales[bucket]).minus(toAED(b.taxable, cn)).toNumber();
      transactions.push({ date: cn.issueDate, type: "Credit note", document: cn.creditNoteNumber, party: cn.buyer?.companyName || cn.buyer?.name || "",
        trn: cn.buyer?.trn || "", category: b.category, rate: b.rate,
        taxable: toAED(b.taxable, cn).neg().toNumber(), vat: toAED(b.vat, cn).neg().toNumber() });
    }
    creditNoteRows.push({ date: cn.issueDate, number: cn.creditNoteNumber, originalInvoice: cn.originalInvoiceNumber,
      customer: cn.buyer?.companyName || cn.buyer?.name || "", reason: cn.reason,
      taxable: taxable.toNumber(), vat: vat.toNumber(), total: toAED(t.totalInclVat, cn).toNumber() });
    const row = customerRow(cn);
    row.credited = row.credited.plus(toAED(t.totalInclVat, cn)); row.vat = row.vat.minus(vat); row.taxable = row.taxable.minus(taxable);
  }

  // Purchases
  let inputVat = Dec.zero(), recoverable = Dec.zero(), nonRecoverable = Dec.zero(), pendingVat = Dec.zero(), rcOutput = Dec.zero();
  let purchasesExcl = Dec.zero();
  const purchaseRows = [];
  for (const e of periodExpenses) {
    const v = expenseVat(e);
    if (category && v.taxCategory !== category) continue;
    inputVat = inputVat.plus(v.inputVat);
    recoverable = recoverable.plus(v.recoverableVat);
    nonRecoverable = nonRecoverable.plus(v.nonRecoverableVat);
    if (v.recoverabilityPending) pendingVat = pendingVat.plus(v.inputVat);
    rcOutput = rcOutput.plus(v.reverseChargeOutputVat || 0);
    purchasesExcl = purchasesExcl.plus(v.amountExclVat);
    purchaseRows.push({ date: e.expense_date, supplier: e.vendor || "", trn: e.supplier_trn || "", reference: e.invoice_reference || e.expense_number || "",
      title: e.title, category: v.taxCategory, amountExclVat: v.amountExclVat, vat: v.inputVat,
      recoverable: v.recoverableVat, nonRecoverable: v.nonRecoverableVat, pending: v.recoverabilityPending });
    transactions.push({ date: e.expense_date, type: "Purchase", document: e.invoice_reference || e.expense_number || "", party: e.vendor || "",
      trn: e.supplier_trn || "", category: v.taxCategory, rate: v.vatRate, taxable: v.amountExclVat, vat: v.inputVat });
  }

  const netOutput = outputVat.minus(creditVat).plus(rcOutput);
  const totalSales = Dec.sum(Object.values(sales));
  transactions.sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  return {
    period: { from: from || null, to: to || null },
    kpis: {
      totalSales: totalSales.toNumber(),
      taxableSales: Dec.of(sales.standardRated).toNumber(),
      zeroRatedSales: sales.zeroRated,
      exemptSales: sales.exempt,
      outOfScopeSales: sales.outOfScope,
      reverseChargeSales: sales.reverseCharge,
      outputVat: netOutput.toNumber(),
      outputVatOnSales: outputVat.toNumber(),
      vatCredits: creditVat.toNumber(),
      reverseChargeOutputVat: rcOutput.toNumber(),
      inputVat: inputVat.toNumber(),
      recoverableVat: recoverable.toNumber(),
      nonRecoverableVat: nonRecoverable.toNumber(),
      inputVatPendingClassification: pendingVat.toNumber(),
      netVatPayable: netOutput.minus(recoverable).toNumber(),
      totalPurchasesExclVat: purchasesExcl.toNumber(),
      // financial
      totalInvoiced: totalInvoiced.toNumber(),
      totalCollected: totalCollected.toNumber(),
      outstandingReceivables: outstanding.toNumber(),
      overdueInvoices: overdueCount,
      overdueAmount: overdueAmount.toNumber(),
      // Revenue excludes VAT and is reduced by credited taxable amounts
      revenue: totalInvoiced.minus(outputVat).minus(creditTaxable).toNumber(),
      issuedInvoices: issued.length,
      issuedCreditNotes: issuedCNs.length,
    },
    sales,
    transactions,
    salesRows: transactions.filter((t) => t.type !== "Purchase"),
    purchaseRows,
    creditNoteRows,
    customerRows: [...customers.values()].map((r) => ({ ...r, taxable: r.taxable.toNumber(), vat: r.vat.toNumber(),
      credited: r.credited.toNumber(), total: r.total.toNumber() })).sort((a, b) => b.total - a.total),
  };
}

/** VAT return periods for a year, anchored on the company's first period month. */
export function vatPeriods(profile = {}, year = new Date().getFullYear()) {
  const monthly = profile.vatFilingPeriod === "monthly";
  const step = monthly ? 1 : 3;
  const anchorMonth = profile.vatPeriodAnchorDate ? Number(profile.vatPeriodAnchorDate.slice(5, 7)) : 1;
  const out = [];
  const startOffset = ((anchorMonth - 1) % step);
  for (let m = startOffset; m < 12; m += step) {
    const start = new Date(Date.UTC(year, m, 1));
    const end = new Date(Date.UTC(year, m + step, 0));
    const label = monthly
      ? start.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })
      : `${start.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}–${end.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })}`;
    out.push({ label, from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) });
  }
  return out;
}

/** RFC-4180 CSV. */
export function toCSV(rows, columns) {
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.map((c) => esc(c.label)).join(","), ...rows.map((r) => columns.map((c) => esc(r[c.key])).join(","))].join("\n");
}
