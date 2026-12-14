import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateCountryChange, countryDefaultsPatch } from "../../src/country/countryChange.js";

const none = { own: 0, legacyUnscoped: 0 };

test("same country is always allowed", () => {
  assert.equal(evaluateCountryChange({ counts: { own: 5, legacyUnscoped: 0 }, fromCode: "IN", toCode: "IN" }).allowed, true);
});

test("a company with documents cannot change country", () => {
  const r = evaluateCountryChange({ counts: { own: 3, legacyUnscoped: 0 }, fromCode: "IN", toCode: "AE", isOnlyIndiaCompany: false });
  assert.equal(r.allowed, false);
  assert.match(r.reason, /3 invoice/);
  assert.equal(evaluateCountryChange({ counts: { own: 1, legacyUnscoped: 0 }, fromCode: "AE", toCode: "IN" }).allowed, false);
});

test("the only Indian company cannot switch if legacy rows would be hidden", () => {
  const counts = { own: 0, legacyUnscoped: 12 };
  assert.equal(evaluateCountryChange({ counts, fromCode: "IN", toCode: "AE", isOnlyIndiaCompany: true }).allowed, false);
  assert.equal(evaluateCountryChange({ counts, fromCode: "IN", toCode: "AE", isOnlyIndiaCompany: false }).allowed, true);
});

test("an empty company can switch either way", () => {
  assert.equal(evaluateCountryChange({ counts: none, fromCode: "IN", toCode: "AE", isOnlyIndiaCompany: true }).allowed, true);
  assert.equal(evaluateCountryChange({ counts: none, fromCode: "AE", toCode: "IN" }).allowed, true);
});

test("UAE defaults patch: AED, VAT not assumed registered, Indian declaration removed", () => {
  const p = countryDefaultsPatch("AE", { defaultDeclaration: "Export of services under LUT without payment of IGST", gst: "24AAACC1206D1ZM" });
  assert.equal(p.countryCode, "AE");
  assert.equal(p.defaultCurrency, "AED");
  assert.equal(p.vatRegistered, false);
  assert.equal(p.defaultDeclaration, "");
  assert.equal("gst" in p, false); // tax IDs are never cleared
});

test("India defaults patch keeps declaration and sets INR", () => {
  const p = countryDefaultsPatch("IN", { defaultDeclaration: "LUT text" });
  assert.equal(p.defaultCurrency, "INR");
  assert.equal("defaultDeclaration" in p, false);
});
