// ─────────────────────────────────────────────
// pintAE.js — UAE structured eInvoice (Peppol PINT AE, UBL 2.1) generation
// and pre-submission validation.
//
// Verified 2026-11-25 against docs.peppol.eu/poac/ae (PINT AE BIS):
//   CustomizationID  urn:peppol:pint:billing-1@ae-1
//   ProfileID        urn:peppol:bis:billing
//   Endpoint scheme  0235 (UAE TIN = first 10 digits of the 15-digit TRN)
//   Special endpoints 9900000097 (deemed supply), 9900000098 (buyer not in scope),
//                     9900000099 (export, receiver not on Peppol)
// The complete PINT AE rule set (all BR-AE rules, code lists) must be confirmed
// by the chosen Accredited Service Provider, which performs final validation.
// This module never "submits" anything — see backend/services/einvoice.
// ─────────────────────────────────────────────
import { Dec } from "../decimal.js";
import { validateTaxRegistration } from "../countries.js";

export const PINT_AE = Object.freeze({
  customizationId: "urn:peppol:pint:billing-1@ae-1",
  profileId: "urn:peppol:bis:billing",
  endpointScheme: "0235",
  specialEndpoints: { deemedSupply: "9900000097", buyerNotInScope: "9900000098", exportNotOnPeppol: "9900000099" },
  invoiceTypeCode: "380",
  creditNoteTypeCode: "381",
});

// UN/ECE Recommendation 20 unit codes
const UNIT_CODES = { Nos: "H87", Pcs: "H87", Service: "C62", Hours: "HUR", Kg: "KGM", Ltr: "LTR", Mtr: "MTR",
  Box: "XBX", Set: "SET", Job: "C62", Day: "DAY", Month: "MON" };
export const unitCode = (u) => UNIT_CODES[u] || "C62";

const EXEMPTION_REASONS = {
  E: "Exempt from VAT",
  O: "Not subject to VAT",
  AE: "Reverse charge",
  Z: null,
};

/** UAE TIN for Peppol addressing: first 10 digits of the TRN. */
export function tinFromTRN(trn) {
  const d = String(trn || "").replace(/\D/g, "");
  return d.length === 15 ? d.slice(0, 10) : "";
}

const x = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const amt = (v) => Dec.of(v || 0).toFixed(2);

/**
 * Per-line UBL values, built so that, by construction:
 *   LineExtensionAmount = round(qty × price) − line allowance = engine taxable amount
 */
function lineValues(item, lineCalc, inclusive) {
  const rate = Dec.of(lineCalc.vatRate || 0);
  const qty = Dec.of(item.quantity || 0);
  const priceExcl = inclusive
    ? Dec.of(item.unitPrice || 0).times(100).div(Dec.of(100).plus(rate)).round(6)
    : Dec.of(item.unitPrice || 0);
  const grossExcl = qty.times(priceExcl).round(2);
  const net = Dec.of(lineCalc.taxable);
  const allowance = grossExcl.minus(net);
  return { priceExcl, grossExcl, net, allowance: allowance.isNeg() ? Dec.zero() : allowance };
}

function party(tag, p, { endpoint, scheme }) {
  return `
  <cac:${tag}>
    <cac:Party>
      ${endpoint ? `<cbc:EndpointID schemeID="${x(scheme)}">${x(endpoint)}</cbc:EndpointID>` : ""}
      ${p.tradeName ? `<cac:PartyName><cbc:Name>${x(p.tradeName)}</cbc:Name></cac:PartyName>` : ""}
      <cac:PostalAddress>
        ${p.address ? `<cbc:StreetName>${x(p.address)}</cbc:StreetName>` : ""}
        ${p.emirate ? `<cbc:CityName>${x(p.emirate)}</cbc:CityName>` : ""}
        ${p.emirate ? `<cbc:CountrySubentity>${x(p.emirate)}</cbc:CountrySubentity>` : ""}
        <cac:Country><cbc:IdentificationCode>${x(p.countryCode || "AE")}</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      ${p.trn ? `<cac:PartyTaxScheme><cbc:CompanyID>${x(p.trn)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${x(p.name)}</cbc:RegistrationName>
        ${p.tin ? `<cbc:CompanyID schemeID="TL">${x(p.tin)}</cbc:CompanyID>` : ""}
      </cac:PartyLegalEntity>
      ${p.email || p.phone ? `<cac:Contact>${p.phone ? `<cbc:Telephone>${x(p.phone)}</cbc:Telephone>` : ""}${p.email ? `<cbc:ElectronicMail>${x(p.email)}</cbc:ElectronicMail>` : ""}</cac:Contact>` : ""}
    </cac:Party>
  </cac:${tag}>`;
}

/** Resolve the buyer's Peppol endpoint (TIN, or a predefined MoF endpoint). */
export function buyerEndpoint(doc) {
  const flags = doc.transactionTypeFlags || "00000000";
  if (flags[1] === "1") return PINT_AE.specialEndpoints.deemedSupply;
  const tin = tinFromTRN(doc.buyer?.trn);
  if (tin) return tin;
  const isExport = doc.buyer?.country && !/united arab emirates|^uae$|^ae$/i.test(doc.buyer.country);
  if (isExport) return PINT_AE.specialEndpoints.exportNotOnPeppol;
  return PINT_AE.specialEndpoints.buyerNotInScope;
}

/**
 * Build PINT AE UBL XML for an ISSUED invoice or tax credit note.
 * @param {object} doc     issued UAE document (with taxSnapshot)
 * @param {object} opts    { bankAccount }
 */
export function buildPintAEXml(doc, opts = {}) {
  const isCN = doc.docType === "credit_note";
  const calc = doc.taxSnapshot;
  if (!calc) throw new Error("Document has no tax snapshot — issue it first");
  const seller = doc.sellerSnapshot || {};
  const root = isCN ? "CreditNote" : "Invoice";
  const ns = isCN ? "urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2" : "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2";
  const cur = doc.currency || "AED";
  const number = isCN ? doc.creditNoteNumber : doc.invoiceNumber;
  const issueDate = isCN ? doc.issueDate : doc.invoiceDate;
  const lineCalcs = new Map(calc.items.map((l) => [l.id, l]));

  const lines = (doc.items || []).map((it, i) => {
    const lc = lineCalcs.get(it.id);
    const v = lineValues(it, lc, doc.pricesIncludeVat);
    const qtyTag = isCN ? "CreditedQuantity" : "InvoicedQuantity";
    const lineTag = isCN ? "CreditNoteLine" : "InvoiceLine";
    return `
  <cac:${lineTag}>
    <cbc:ID>${i + 1}</cbc:ID>
    <cbc:${qtyTag} unitCode="${unitCode(it.unit)}">${x(Dec.of(it.quantity || 0).toString())}</cbc:${qtyTag}>
    <cbc:LineExtensionAmount currencyID="${cur}">${amt(v.net)}</cbc:LineExtensionAmount>
    ${v.allowance.gt(0) ? `<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:AllowanceChargeReason>Discount</cbc:AllowanceChargeReason><cbc:Amount currencyID="${cur}">${amt(v.allowance)}</cbc:Amount></cac:AllowanceCharge>` : ""}
    <cac:Item>
      <cbc:Description>${x(it.details || it.description)}</cbc:Description>
      <cbc:Name>${x(it.description)}</cbc:Name>
      <cac:ClassifiedTaxCategory>
        <cbc:ID>${x(it.taxCategory)}</cbc:ID>
        <cbc:Percent>${Dec.of(lc.vatRate || 0).toString()}</cbc:Percent>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="${cur}">${v.priceExcl.toFixed(v.priceExcl.round(2).eq(v.priceExcl) ? 2 : 6)}</cbc:PriceAmount></cac:Price>
  </cac:${lineTag}>`;
  }).join("");

  const subtotals = calc.vatBreakdown.map((b) => `
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="${cur}">${amt(b.taxable)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="${cur}">${amt(b.vat)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:ID>${x(b.category)}</cbc:ID>
        <cbc:Percent>${Dec.of(b.rate).toString()}</cbc:Percent>
        ${EXEMPTION_REASONS[b.category] ? `<cbc:TaxExemptionReason>${x(EXEMPTION_REASONS[b.category])}</cbc:TaxExemptionReason>` : ""}
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>`).join("");

  const aedTaxTotal = cur !== "AED" && calc.aed
    ? `<cac:TaxTotal><cbc:TaxAmount currencyID="AED">${amt(calc.aed.totalVat)}</cbc:TaxAmount></cac:TaxTotal>` : "";

  const bank = opts.bankAccount;
  const paymentMeans = bank?.iban ? `
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>
    <cbc:PaymentID>${x(number)}</cbc:PaymentID>
    <cac:PayeeFinancialAccount>
      <cbc:ID>${x(bank.iban)}</cbc:ID>
      ${bank.beneficiary ? `<cbc:Name>${x(bank.beneficiary)}</cbc:Name>` : ""}
      ${bank.swiftCode ? `<cac:FinancialInstitutionBranch><cbc:ID>${x(bank.swiftCode)}</cbc:ID></cac:FinancialInstitutionBranch>` : ""}
    </cac:PayeeFinancialAccount>
  </cac:PaymentMeans>` : "";

  const sellerTin = tinFromTRN(seller.trn);
  const buyerEp = buyerEndpoint(doc);

  return `<?xml version="1.0" encoding="UTF-8"?>
<${root} xmlns="${ns}" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${PINT_AE.customizationId}</cbc:CustomizationID>
  <cbc:ProfileID>${PINT_AE.profileId}</cbc:ProfileID>
  <cbc:ProfileExecutionID>${x(doc.transactionTypeFlags || "00000000")}</cbc:ProfileExecutionID>
  <cbc:ID>${x(number)}</cbc:ID>
  <cbc:IssueDate>${x(issueDate)}</cbc:IssueDate>
  ${!isCN && doc.dueDate ? `<cbc:DueDate>${x(doc.dueDate)}</cbc:DueDate>` : ""}
  <cbc:${isCN ? "CreditNoteTypeCode" : "InvoiceTypeCode"}>${isCN ? PINT_AE.creditNoteTypeCode : PINT_AE.invoiceTypeCode}</cbc:${isCN ? "CreditNoteTypeCode" : "InvoiceTypeCode"}>
  ${isCN && doc.reason ? `<cbc:Note>${x([doc.reason, doc.reasonDetail].filter(Boolean).join(" — "))}</cbc:Note>` : ""}
  ${doc.notes ? `<cbc:Note>${x(doc.notes)}</cbc:Note>` : ""}
  <cbc:DocumentCurrencyCode>${cur}</cbc:DocumentCurrencyCode>
  ${cur !== "AED" ? "<cbc:TaxCurrencyCode>AED</cbc:TaxCurrencyCode>" : ""}
  ${doc.reference ? `<cbc:BuyerReference>${x(doc.reference)}</cbc:BuyerReference>` : ""}
  ${doc.poNumber ? `<cac:OrderReference><cbc:ID>${x(doc.poNumber)}</cbc:ID></cac:OrderReference>` : ""}
  ${isCN ? `<cac:BillingReference><cac:InvoiceDocumentReference><cbc:ID>${x(doc.originalInvoiceNumber)}</cbc:ID>${doc.originalInvoiceDate ? `<cbc:IssueDate>${x(doc.originalInvoiceDate)}</cbc:IssueDate>` : ""}</cac:InvoiceDocumentReference></cac:BillingReference>` : ""}
  ${party("AccountingSupplierParty", { ...seller, tin: sellerTin, countryCode: "AE" }, { endpoint: sellerTin, scheme: PINT_AE.endpointScheme })}
  ${party("AccountingCustomerParty", {
    name: doc.buyer?.companyName || doc.buyer?.name, address: doc.buyer?.address, emirate: doc.buyer?.emirate,
    countryCode: /united arab emirates|^uae$|^ae$/i.test(doc.buyer?.country || "AE") ? "AE" : (doc.buyer?.countryCode || "XX"),
    trn: doc.buyer?.trn, tin: tinFromTRN(doc.buyer?.trn), email: doc.buyer?.email, phone: doc.buyer?.phone,
  }, { endpoint: buyerEp, scheme: PINT_AE.endpointScheme })}
  ${!isCN && doc.supplyDate ? `<cac:Delivery><cbc:ActualDeliveryDate>${x(doc.supplyDate)}</cbc:ActualDeliveryDate></cac:Delivery>` : ""}
  ${paymentMeans}
  ${doc.paymentTerms ? `<cac:PaymentTerms><cbc:Note>${x(doc.paymentTerms)}</cbc:Note></cac:PaymentTerms>` : ""}
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${cur}">${amt(calc.totalVat)}</cbc:TaxAmount>${subtotals}
  </cac:TaxTotal>
  ${aedTaxTotal}
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${cur}">${amt(calc.totalExclVat)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${cur}">${amt(calc.totalExclVat)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${cur}">${amt(calc.totalInclVat)}</cbc:TaxInclusiveAmount>
    ${!Dec.of(calc.roundingAdjustment || 0).isZero() ? `<cbc:PayableRoundingAmount currencyID="${cur}">${amt(calc.roundingAdjustment)}</cbc:PayableRoundingAmount>` : ""}
    <cbc:PayableAmount currencyID="${cur}">${amt(calc.amountDue ?? calc.totalInclVat)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>${lines}
</${root}>
`.replace(/\n\s*\n/g, "\n");
}

/**
 * Pre-submission validation. Returns { valid, errors, warnings }.
 * Errors block generation/submission; the ASP performs the authoritative check.
 */
export function validatePintAE(doc) {
  const errors = [];
  const warnings = [];
  const e = (code, message) => errors.push({ code, message });
  const isCN = doc.docType === "credit_note";
  const seller = doc.sellerSnapshot || {};
  const calc = doc.taxSnapshot;

  if (doc.status !== "issued") e("NOT_ISSUED", "Only issued documents can be converted to an eInvoice");
  if (!isCN && !["tax", "simplified"].includes(doc.invoiceKind)) {
    e("NOT_TAX_DOCUMENT", "Only tax invoices (and tax credit notes) are exchanged as eInvoices; proforma/commercial invoices are not");
  }
  if (!calc) e("NO_TOTALS", "Missing tax snapshot");
  if (!(isCN ? doc.creditNoteNumber : doc.invoiceNumber)) e("NO_NUMBER", "Document number is missing");
  if (!(isCN ? doc.issueDate : doc.invoiceDate)) e("NO_DATE", "Issue date is missing");
  if (!seller.name) e("SELLER_NAME", "Seller legal name is missing");
  if (!seller.trn) e("SELLER_TRN", "Seller TRN is missing");
  else if (validateTaxRegistration("AE", seller.trn)) e("SELLER_TRN", "Seller TRN must be 15 digits");
  if (!tinFromTRN(seller.trn)) e("SELLER_ENDPOINT", "Seller electronic address (TIN) cannot be derived from the TRN");
  if (!doc.buyer?.companyName && !doc.buyer?.name) e("BUYER_NAME", "Buyer name is missing");
  if (doc.buyer?.trn && validateTaxRegistration("AE", doc.buyer.trn)) e("BUYER_TRN", "Buyer TRN must be 15 digits");
  if (doc.buyer?.vatRegistered && !doc.buyer?.trn) e("BUYER_TRN", "Buyer is VAT registered but has no TRN");
  if (!/^[01]{8}$/.test(doc.transactionTypeFlags || "00000000")) e("TXN_TYPE", "Invoice transaction type code must be 8 digits of 0/1");
  if (isCN && !doc.originalInvoiceNumber) e("NO_BILLING_REF", "Credit note must reference the original invoice");
  if (!(doc.items || []).length) e("NO_LINES", "At least one line is required");
  (doc.items || []).forEach((it, i) => {
    if (!String(it.description || "").trim()) e("LINE_NAME", `Line ${i + 1}: item name is missing`);
  });

  if (calc) {
    const sumLines = Dec.sum(calc.items.map((l) => l.taxable));
    if (!sumLines.eq(calc.totalExclVat)) e("SUM_LINES", "Sum of line net amounts does not equal the tax-exclusive total");
    const sumVat = Dec.sum(calc.vatBreakdown.map((b) => b.vat));
    if (!sumVat.eq(calc.totalVat)) e("SUM_VAT", "Sum of VAT breakdown does not equal total VAT");
    for (const b of calc.vatBreakdown) {
      const expected = Dec.of(b.taxable).times(b.rate).div(100).round(2);
      if (!expected.eq(b.vat)) {
        warnings.push({ code: "VAT_ROUNDING", message: `Category ${b.category}: VAT ${b.vat} differs from taxable × rate (${expected.toFixed(2)}). Use “per VAT category” rounding for eInvoices.` });
      }
    }
    if (doc.currency && doc.currency !== "AED" && !calc.aed) e("AED_VAT", "Foreign-currency document must state VAT in AED");
  }
  const buyerEp = buyerEndpoint(doc);
  if (Object.values(PINT_AE.specialEndpoints).includes(buyerEp)) {
    warnings.push({ code: "SPECIAL_ENDPOINT", message: `Buyer has no TRN: using MoF predefined endpoint ${buyerEp}. Confirm with your ASP.` });
  }
  return { valid: errors.length === 0, errors, warnings };
}

export const EINVOICE_STATUSES = Object.freeze([
  "Draft", "Pending Validation", "Validated", "Ready for Submission", "Submitted",
  "Processing", "Accepted", "Rejected", "Delivered", "Failed",
]);
