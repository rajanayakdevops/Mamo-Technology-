import { test } from "node:test";
import assert from "node:assert/strict";
import { getProviderConfig, basicXmlChecks } from "../../backend/services/einvoice/providers.js";
import { createUAEInvoice, issueUAEInvoice } from "../../src/country/uae/uaeDocuments.js";
import { buildPintAEXml } from "../../src/country/einvoice/pintAE.js";

const profile = { name: "Gulf Trading LLC", building: "Tower 1", emirate: "Dubai", vatRegistered: true, trn: "100123456700003" };
function xml() {
  const d = createUAEInvoice(profile, "tax");
  const doc = { ...d, buyer: { ...d.buyer, companyName: "B", address: "AD", trn: "100987654300003", vatRegistered: true },
    items: [{ ...d.items[0], description: "Item", unitPrice: 100 }] };
  return buildPintAEXml(issueUAEInvoice(doc, profile, []).doc);
}

test("default provider is NOT CONNECTED and never exposes secrets", async () => {
  const { provider, publicStatus } = getProviderConfig({ EINVOICE_ASP_API_KEY: "secret-value" });
  assert.equal(publicStatus.provider, "none");
  assert.equal(publicStatus.connected, false);
  assert.equal(publicStatus.credentialsConfigured, true);
  assert.doesNotMatch(JSON.stringify(publicStatus), /secret-value/);
  await assert.rejects(() => provider.submitInvoice({ xml: xml() }), /NOT CONNECTED/);
});

test("mock provider: test mode only, never 'Accepted', disabled in production", async () => {
  const { provider, publicStatus } = getProviderConfig({ EINVOICE_PROVIDER: "mock", EINVOICE_ENVIRONMENT: "test" });
  assert.equal(publicStatus.testMode, true);
  const sub = await provider.submitInvoice({ xml: xml(), documentNumber: "UAE-INV-2026-00001" });
  assert.equal(sub.status, "Submitted");
  assert.match(sub.message, /NOT sent/);
  const st = await provider.getInvoiceStatus(sub.submissionId);
  assert.notEqual(st.status, "Accepted");
  assert.notEqual(st.status, "Delivered");
  assert.equal(getProviderConfig({ EINVOICE_PROVIDER: "mock", EINVOICE_ENVIRONMENT: "production" }).publicStatus.provider, "none");
});

test("server XML pre-checks accept generated PINT AE and reject junk", () => {
  assert.equal(basicXmlChecks(xml()).valid, true);
  assert.equal(basicXmlChecks("<x/>").valid, false);
});
