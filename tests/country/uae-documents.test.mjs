import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createUAEInvoice, issueUAEInvoice, nextDocumentNumber, recordPayment, outstandingAmount,
  createUAECreditNote, issueUAECreditNote, availableInvoiceKinds, isEditable, amountInWordsAED,
  validateUAEInvoiceForIssue,
} from "../../src/country/uae/uaeDocuments.js";
import { buildVATReport, vatPeriods, toCSV } from "../../src/country/uae/uaeReports.js";

const profile = { name: "Gulf Trading LLC", legalName: "Gulf Trading LLC", building: "Tower 1", street: "SZR", emirate: "Dubai",
  vatRegistered: true, trn: "100123456700003", countryCode: "AE" };

function draft(overrides = {}) {
  const d = createUAEInvoice(profile, "tax");
  return { ...d, buyer: { ...d.buyer, name: "Buyer Co", companyName: "Buyer Co", address: "Abu Dhabi", trn: "100987654300003", vatRegistered: true },
    items: [{ ...d.items[0], description: "Consulting", quantity: 1, unitPrice: 1000 }], ...overrides };
}

test("numbering: UAE-INV-YYYY-00001, uses max sequence, unique per prefix/year", () => {
  assert.equal(nextDocumentNumber([], "UAE-INV", "2026"), "UAE-INV-2026-00001");
  const existing = [{ invoiceNumber: "UAE-INV-2026-00007" }, { invoiceNumber: "UAE-INV-2026-00003" }, { invoiceNumber: "UAE-INV-2025-00099" }, { invoiceNumber: "DD-009-2026/27" }];
  assert.equal(nextDocumentNumber(existing, "UAE-INV", "2026"), "UAE-INV-2026-00008");
  assert.equal(nextDocumentNumber(existing, "UAE-INV", "2027"), "UAE-INV-2027-00001");
});

test("issue: assigns number, freezes tax snapshot and seller, locks document", () => {
  const { doc, errors } = issueUAEInvoice(draft({ invoiceDate: "2026-11-25" }), profile, []);
  assert.deepEqual(errors, []);
  assert.equal(doc.status, "issued");
  assert.equal(doc.invoiceNumber, "UAE-INV-2026-00001");
  assert.equal(doc.taxSnapshot.totalVat, 50);
  assert.equal(doc.sellerSnapshot.trn, profile.trn);
  assert.equal(isEditable(doc), false);
  // re-issuing an issued doc is refused
  assert.equal(issueUAEInvoice(doc, profile, []).errors.length, 1);
});

test("issue validation: TRN, buyer TRN, descriptions, non-registered companies", () => {
  const noTrn = validateUAEInvoiceForIssue(draft(), { ...profile, trn: "" });
  assert.ok(noTrn.errors.some((e) => e.field === "seller.trn"));
  const buyerNoTrn = validateUAEInvoiceForIssue(draft({ buyer: { name: "X", address: "Y", vatRegistered: true, trn: "" } }), profile);
  assert.ok(buyerNoTrn.errors.some((e) => e.field === "buyer.trn"));
  const unregistered = { ...profile, vatRegistered: false, trn: "" };
  assert.deepEqual(availableInvoiceKinds(unregistered).map((k) => k.value), ["invoice", "proforma", "commercial"]);
  assert.ok(validateUAEInvoiceForIssue(draft(), unregistered).errors.some((e) => e.field === "invoiceKind"));
});

test("simplified tax invoice blocked above AED 10,000 for a registered buyer", () => {
  const big = draft({ invoiceKind: "simplified" });
  big.items[0].unitPrice = 10000; // 10,500 incl VAT
  assert.ok(validateUAEInvoiceForIssue(big, profile).errors.some((e) => e.field === "invoiceKind"));
  big.buyer.vatRegistered = false; big.buyer.trn = "";
  assert.equal(validateUAEInvoiceForIssue(big, profile).errors.length, 0);
});

test("payments: partial then paid, overpayment refused, drafts refused", () => {
  const { doc } = issueUAEInvoice(draft(), profile, []);
  assert.throws(() => recordPayment(draft(), { amount: 10 }));
  const p1 = recordPayment(doc, { amount: 500, date: "2026-11-26" });
  assert.equal(p1.paymentStatus, "Partial");
  assert.throws(() => recordPayment(p1, { amount: 600 }), /exceeds/);
  const p2 = recordPayment(p1, { amount: 550 });
  assert.equal(p2.paymentStatus, "Paid");
  assert.equal(outstandingAmount(p2), 0);
});

test("tax credit note: numbered, VAT reversed, cannot exceed invoice", () => {
  const { doc: inv } = issueUAEInvoice(draft(), profile, []);
  const cn = createUAECreditNote(inv);
  cn.items[0].unitPrice = 400;
  const { doc: issued, errors } = issueUAECreditNote(cn, inv, profile, []);
  assert.deepEqual(errors, []);
  assert.match(issued.creditNoteNumber, /^UAE-CN-\d{4}-00001$/);
  assert.equal(issued.vatAdjustment, -20);
  assert.equal(outstandingAmount(inv, [issued]), 630);

  const cn2 = createUAECreditNote(inv);
  cn2.items[0].unitPrice = 700; // 735 > remaining 630
  assert.ok(issueUAECreditNote(cn2, inv, profile, [issued]).errors.some((e) => e.code === "OVER_CREDIT"));
  assert.ok(issueUAECreditNote(createUAECreditNote(inv), draft(), profile, []).errors.length > 0);
});

test("VAT report: output, credits, input (recoverable only), net payable, buckets", () => {
  const { doc: inv1 } = issueUAEInvoice(draft({ invoiceDate: "2026-10-05" }), profile, []);
  const zero = draft({ invoiceDate: "2026-10-10" });
  zero.items = [{ ...zero.items[0], taxCategory: "Z", unitPrice: 2000 }];
  const { doc: inv2 } = issueUAEInvoice(zero, profile, [inv1]);
  const cn = createUAECreditNote(inv1); cn.items[0].unitPrice = 200; cn.issueDate = "2026-10-20";
  const { doc: cnIssued } = issueUAECreditNote(cn, inv1, profile, []);
  const expenses = [
    { expense_date: "2026-10-03", status: "Approved", amount: 1000, base_amount: 1000, gst_included: false, tax_pct: 5, recoverable_pct: 100, vendor: "Supplier A" },
    { expense_date: "2026-10-04", status: "Approved", amount: 400, base_amount: 400, gst_included: false, tax_pct: 5, vendor: "Supplier B" }, // pending
    { expense_date: "2026-10-04", status: "Rejected", amount: 9999, base_amount: 9999, tax_pct: 5, recoverable_pct: 100 },
  ];
  const r = buildVATReport({ invoices: [inv1, inv2, draft()], creditNotes: [cnIssued], expenses, from: "2026-10-01", to: "2026-12-31" });
  assert.equal(r.kpis.outputVatOnSales, 50);
  assert.equal(r.kpis.vatCredits, 10);
  assert.equal(r.kpis.outputVat, 40);
  assert.equal(r.kpis.inputVat, 70);
  assert.equal(r.kpis.recoverableVat, 50);
  assert.equal(r.kpis.inputVatPendingClassification, 20);
  assert.equal(r.kpis.netVatPayable, -10);
  assert.equal(r.sales.standardRated, 800);
  assert.equal(r.sales.zeroRated, 2000);
  assert.equal(r.kpis.issuedInvoices, 2);
  assert.equal(r.kpis.totalInvoiced, 3050);
  assert.equal(r.kpis.revenue, 2800);
  assert.equal(r.creditNoteRows.length, 1);
  assert.ok(r.transactions.length >= 5);
});

test("VAT periods and CSV export", () => {
  const q = vatPeriods({ vatFilingPeriod: "quarterly", vatPeriodAnchorDate: "2026-02-01" }, 2026);
  assert.equal(q[0].from, "2026-02-01");
  assert.equal(q[0].to, "2026-04-30");
  assert.equal(vatPeriods({ vatFilingPeriod: "monthly" }, 2026).length, 12);
  assert.equal(toCSV([{ a: "x,y", b: 2 }], [{ key: "a", label: "A" }, { key: "b", label: "B" }]), 'A,B\n"x,y",2');
});

test("amount in words", () => {
  assert.equal(amountInWordsAED(1050.5), "AED One Thousand Fifty and Fifty Fils Only");
});
