import { test } from "node:test";
import assert from "node:assert/strict";
import { createUAEInvoice, issueUAEInvoice, createUAECreditNote, issueUAECreditNote } from "../../src/country/uae/uaeDocuments.js";
import { buildPintAEXml, validatePintAE, tinFromTRN, buyerEndpoint, PINT_AE } from "../../src/country/einvoice/pintAE.js";
import {
  createEwayBillFromInvoice, validateEwayBill, computeValidity, recordGeneratedEwayBill, deriveStatus,
  cancelEwayBill, canCancel, extendEwayBill, ewayBillHint,
} from "../../src/country/india/ewayBill.js";
import { createDeliveryDoc, validateDeliveryDoc, assignDeliveryNumber, setDeliveryStatus } from "../../src/country/logistics/deliveryDocs.js";

const profile = { name: "Gulf Trading LLC", building: "Tower 1", emirate: "Dubai", vatRegistered: true, trn: "100123456700003" };
function issued(mod = (d) => d) {
  const d = createUAEInvoice(profile, "tax");
  const doc = mod({ ...d, invoiceDate: "2026-11-25", supplyDate: "2026-11-25",
    buyer: { ...d.buyer, companyName: "Buyer Co", address: "Abu Dhabi", emirate: "Abu Dhabi", trn: "100987654300003", vatRegistered: true },
    items: [{ ...d.items[0], description: "Consulting", quantity: 2, unitPrice: 500, discountPct: 10 }] });
  return issueUAEInvoice(doc, profile, []).doc;
}

test("TIN derivation and buyer endpoints", () => {
  assert.equal(tinFromTRN("100123456700003"), "1001234567");
  assert.equal(tinFromTRN("123"), "");
  assert.equal(buyerEndpoint({ buyer: { trn: "100987654300003" } }), "1009876543");
  assert.equal(buyerEndpoint({ buyer: { trn: "" } }), PINT_AE.specialEndpoints.buyerNotInScope);
  assert.equal(buyerEndpoint({ buyer: { trn: "", country: "India" } }), PINT_AE.specialEndpoints.exportNotOnPeppol);
  assert.equal(buyerEndpoint({ buyer: { trn: "100987654300003" }, transactionTypeFlags: "01000000" }), PINT_AE.specialEndpoints.deemedSupply);
});

test("PINT AE XML for an invoice contains the identifiers and consistent totals", () => {
  const inv = issued();
  const v = validatePintAE(inv);
  assert.equal(v.valid, true, JSON.stringify(v.errors));
  const xml = buildPintAEXml(inv);
  assert.match(xml, /<cbc:CustomizationID>urn:peppol:pint:billing-1@ae-1<\/cbc:CustomizationID>/);
  assert.match(xml, /<cbc:InvoiceTypeCode>380<\/cbc:InvoiceTypeCode>/);
  assert.match(xml, /<cbc:EndpointID schemeID="0235">1001234567<\/cbc:EndpointID>/);
  assert.match(xml, /<cbc:LineExtensionAmount currencyID="AED">900.00<\/cbc:LineExtensionAmount>/);
  assert.match(xml, /<cbc:Amount currencyID="AED">100.00<\/cbc:Amount>/); // line allowance
  assert.match(xml, /<cbc:TaxAmount currencyID="AED">45.00<\/cbc:TaxAmount>/);
  assert.match(xml, /<cbc:PayableAmount currencyID="AED">945.00<\/cbc:PayableAmount>/);
  assert.doesNotMatch(xml, /undefined|NaN/);
});

test("PINT AE XML for tax-inclusive pricing keeps line nets equal to the engine", () => {
  const inv = issued((d) => ({ ...d, pricesIncludeVat: true, items: [{ ...d.items[0], unitPrice: 105, discountPct: 0 }] }));
  const xml = buildPintAEXml(inv);
  assert.match(xml, /<cbc:LineExtensionAmount currencyID="AED">200.00<\/cbc:LineExtensionAmount>/);
  assert.match(xml, /<cbc:PayableAmount currencyID="AED">210.00<\/cbc:PayableAmount>/);
});

test("PINT AE credit note references the original invoice", () => {
  const inv = issued();
  const cn = createUAECreditNote(inv); cn.items[0].quantity = 1;
  const { doc } = issueUAECreditNote(cn, inv, profile, []);
  assert.equal(validatePintAE(doc).valid, true);
  const xml = buildPintAEXml(doc);
  assert.match(xml, /<CreditNote /);
  assert.match(xml, /<cbc:CreditNoteTypeCode>381<\/cbc:CreditNoteTypeCode>/);
  assert.match(xml, new RegExp(`<cbc:ID>${inv.invoiceNumber}</cbc:ID>`));
});

test("PINT AE validation rejects drafts, non-tax documents and missing TRN", () => {
  const d = createUAEInvoice(profile, "proforma");
  const codes = validatePintAE(d).errors.map((e) => e.code);
  assert.ok(codes.includes("NOT_ISSUED"));
  assert.ok(codes.includes("NOT_TAX_DOCUMENT"));
  const inv = issued();
  const noTrn = { ...inv, sellerSnapshot: { ...inv.sellerSnapshot, trn: "" } };
  assert.ok(validatePintAE(noTrn).errors.some((e) => e.code === "SELLER_TRN"));
});

// ── India E-Way Bill ──
const inProfile = { name: "MaMo", gst: "24AAACC1206D1ZM", sellerStateCode: "24", city: "Vadodara", pincode: "390011", addressLine1: "Manjalpur" };
const gstInvoice = {
  id: "INV-1", invoiceNumber: "DD-001-2026/27", invoiceDate: "2026-11-20", gstRate: 18, taxType: "INTER_STATE",
  buyer: { companyName: "Buyer", taxId: "27AAACC1206D1ZK", stateCode: "27", addressLine1: "Mumbai" }, consignee: { sameAsBuyer: true },
  items: [{ description: "Steel rods", hsn: "7214", quantity: 100, rateInr: 600, unit: "Kg" }],
};

test("e-way bill: built from the GST invoice without changing its amounts", () => {
  const e = createEwayBillFromInvoice(gstInvoice, inProfile);
  assert.equal(e.totals.taxableValue, 60000);
  assert.equal(e.totals.igst, 10800);
  assert.equal(e.items[0].hsn, "7214");
  assert.equal(ewayBillHint(gstInvoice).likelyRequired, true);
  assert.equal(ewayBillHint({ ...gstInvoice, items: [{ description: "SaaS", sac: "998314", quantity: 1, rateInr: 90000 }] }).likelyRequired, false);
});

test("e-way bill validation", () => {
  const e = createEwayBillFromInvoice(gstInvoice, inProfile);
  const codes = validateEwayBill(e).map((x) => x.field);
  assert.ok(codes.includes("shipTo.pincode"));
  assert.ok(codes.includes("transport.distanceKm"));
  assert.ok(codes.includes("transport"));
  const ok = { ...e, shipTo: { ...e.shipTo, pincode: "400001" }, transport: { ...e.transport, distanceKm: 520, vehicleNumber: "GJ06AB1234" } };
  assert.deepEqual(validateEwayBill(ok), []);
  assert.equal(deriveStatus(ok), "Ready");
});

test("e-way bill validity: 1 day per 200 km, ODC 20 km", () => {
  assert.equal(computeValidity("2026-11-20T10:00:00", 150).days, 1);
  assert.equal(computeValidity("2026-11-20T10:00:00", 201).days, 2);
  assert.equal(computeValidity("2026-11-20T10:00:00", 520).days, 3);
  assert.equal(computeValidity("2026-11-20T10:00:00", 50, true).days, 3);
  const v = new Date(computeValidity("2026-11-20T10:00:00", 150).validUntil);
  assert.equal(v.getDate(), 21);
});

test("e-way bill record, cancel within 24h, extend near expiry", () => {
  const base = { ...createEwayBillFromInvoice(gstInvoice, inProfile), transport: { mode: "1", distanceKm: 150, vehicleNumber: "GJ06AB1234" } };
  assert.throws(() => recordGeneratedEwayBill(base, { ewbNumber: "123", generatedAt: "2026-11-20T10:00:00" }));
  const rec = recordGeneratedEwayBill(base, { ewbNumber: "331001234567", generatedAt: "2026-11-20T10:00:00" });
  assert.equal(deriveStatus(rec, new Date("2026-11-20T12:00:00")), "Active");
  assert.equal(deriveStatus(rec, new Date("2026-11-23T12:00:00")), "Expired");
  assert.equal(canCancel(rec, new Date("2026-11-22T12:00:00")).allowed, false);
  const c = cancelEwayBill(rec, { reason: "Data entry mistake" }, new Date("2026-11-20T15:00:00"));
  assert.equal(deriveStatus(c), "Cancelled");
  const nearExpiry = new Date(new Date(rec.validUntil).getTime() - 2 * 36e5);
  const ext = extendEwayBill(rec, { reason: "Accident", remainingKm: 100 }, nearExpiry);
  assert.equal(ext.extensions.length, 1);
  assert.throws(() => extendEwayBill(rec, { reason: "Accident", remainingKm: 100 }, new Date("2026-11-20T11:00:00")));
});

test("delivery documents: numbering, validation, status", () => {
  const inv = issued();
  const dn = createDeliveryDoc("delivery_note", inv);
  assert.equal(dn.items[0].description, "Consulting");
  assert.deepEqual(validateDeliveryDoc(dn), []);
  const numbered = assignDeliveryNumber(dn, [{ number: "DN-2026-00004" }]);
  assert.match(numbered.number, /^DN-\d{4}-0000[15]$/);
  assert.ok(validateDeliveryDoc(setDeliveryStatus(dn, "Delivered")).some((e) => e.field === "receivedBy"));
  assert.throws(() => setDeliveryStatus(dn, "Lost"));
});
