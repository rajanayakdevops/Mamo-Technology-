import { test } from "node:test";
import assert from "node:assert/strict";
import { Dec, allocateProportionally } from "../../src/country/decimal.js";
import {
  getCompanyCountryConfig, getCountryBadge, normalizeCountryCode, validateTaxRegistration, hasFeature,
} from "../../src/country/countries.js";
import { formatCurrency, convert } from "../../src/country/currency.js";
import { companyRowFilter, filterRowsForCompany } from "../../src/country/companyScope.js";

test("Dec: exact arithmetic and half-up rounding", () => {
  assert.equal(Dec.of(0.1).plus(0.2).toString(), "0.3");
  assert.equal(Dec.of("2.675").round(2).toFixed(2), "2.68");   // float would give 2.67
  assert.equal(Dec.of("-2.675").round(2).toFixed(2), "-2.68"); // away from zero
  assert.equal(Dec.of("1.005").toFixed(2), "1.01");
  assert.equal(Dec.of(100).div(3).toFixed(4), "33.3333");
  assert.equal(Dec.of("1e-7").toString(), "0.0000001");
  assert.equal(Dec.of("1,234.50").toFixed(2), "1234.50");
  assert.throws(() => Dec.of("abc"), RangeError);
  assert.throws(() => Dec.of(1).div(0), RangeError);
});

test("allocateProportionally always sums to the total", () => {
  const parts = allocateProportionally(10, [1, 1, 1]);
  assert.equal(Dec.sum(parts).toFixed(2), "10.00");
  assert.deepEqual(allocateProportionally(5, [0, 0]).map((p) => p.toNumber()), [5, 0]);
});

test("country resolution and config", () => {
  assert.equal(normalizeCountryCode(undefined), "IN");
  assert.equal(normalizeCountryCode("United Arab Emirates"), "AE");
  assert.equal(getCompanyCountryConfig({}).currency.code, "INR");
  assert.equal(getCompanyCountryConfig({ countryCode: "AE" }).currency.code, "AED");
  assert.equal(getCompanyCountryConfig({ countryCode: "AE" }).emirates.length, 7);
  assert.equal(getCountryBadge({ countryCode: "AE" }), "UAE · VAT · AED");
  assert.equal(getCountryBadge({}), "India · GST · INR");
  assert.equal(hasFeature({}, "ewayBill"), true);
  assert.equal(hasFeature({ countryCode: "AE" }, "ewayBill"), false);
});

test("tax registration validation", () => {
  assert.equal(validateTaxRegistration("AE", "100123456700003"), null);
  assert.match(validateTaxRegistration("AE", "12345"), /TRN/);
  assert.equal(validateTaxRegistration("IN", "24AAACC1206D1ZM"), null);
  assert.match(validateTaxRegistration("IN", "BAD"), /GSTIN/);
});

test("formatCurrency does not convert; convert needs an explicit rate", () => {
  assert.equal(formatCurrency(1050, "AED"), "AED 1,050.00");
  assert.match(formatCurrency(1050, "INR"), /1,050\.00/);
  assert.equal(convert(100, "3.6725").toFixed(2), "367.25");
  assert.throws(() => convert(100, 0), RangeError);
});

test("data isolation: India keeps legacy NULL rows, UAE never sees them", () => {
  assert.deepEqual(companyRowFilter("p1", {}), { mode: "or", filter: "company_id.eq.p1,company_id.is.null" });
  assert.deepEqual(companyRowFilter("p2", { countryCode: "AE" }), { mode: "eq", column: "company_id", value: "p2" });
  const rows = [{ company_id: "p1" }, { company_id: null }, { company_id: "p2" }];
  assert.equal(filterRowsForCompany(rows, "p1", {}).length, 2);
  assert.deepEqual(filterRowsForCompany(rows, "p2", { countryCode: "AE" }), [{ company_id: "p2" }]);
});
