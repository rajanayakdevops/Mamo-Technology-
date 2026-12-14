// ─────────────────────────────────────────────
// backend/services/einvoice/providers.js
// UAE eInvoicing — Accredited Service Provider (ASP) adapter layer.
//
// Every provider implements the ElectronicInvoiceProvider interface:
//   validateInvoice(xml)            → { valid, errors[] }
//   generateStructuredInvoice()     → done client-side (src/country/einvoice/pintAE.js)
//   submitInvoice({ xml, documentNumber, documentType })
//   getInvoiceStatus(submissionId)
//   sendInvoice / receiveInvoice / generateCreditNote / processWebhook
//
// Providers shipped:
//   "none" (default)  NotConnectedProvider — every call reports NOT CONNECTED.
//   "mock"            MockProvider — TEST MODE ONLY. Never transmits anything,
//                     never reports "Accepted" or "Delivered".
//
// To connect a real ASP: create an adapter implementing the same methods with
// the ASP's documented API, register it in PROVIDERS, and set the env vars.
// Credentials are read from the server environment only and are never
// returned to the browser.
// ─────────────────────────────────────────────
import crypto from "node:crypto";

class NotConnectedError extends Error {
  constructor(msg = "eInvoicing is NOT CONNECTED: no Accredited Service Provider is configured on the server.") {
    super(msg);
    this.status = 503;
    this.code = "EINVOICE_NOT_CONNECTED";
  }
}

/** Minimal structural check — the ASP performs authoritative PINT AE validation. */
export function basicXmlChecks(xml) {
  const errors = [];
  if (typeof xml !== "string" || xml.length < 100) errors.push("XML document is empty");
  else {
    if (!/^<\?xml/.test(xml.trim())) errors.push("Missing XML declaration");
    if (!/<(Invoice|CreditNote)\s/.test(xml)) errors.push("Root element must be Invoice or CreditNote (UBL 2.1)");
    if (!/<cbc:CustomizationID>urn:peppol:pint:billing-1@ae-1<\/cbc:CustomizationID>/.test(xml)) errors.push("CustomizationID is not PINT AE");
    if (!/<cbc:EndpointID schemeID="0235">\d{10}<\/cbc:EndpointID>/.test(xml)) errors.push("Seller endpoint (scheme 0235, 10-digit TIN) missing");
    if (xml.length > 5_000_000) errors.push("XML exceeds 5 MB");
  }
  return { valid: errors.length === 0, errors };
}

const NotConnectedProvider = {
  id: "none",
  label: "Not connected",
  live: false,
  async validateInvoice(xml) { return basicXmlChecks(xml); },
  async submitInvoice() { throw new NotConnectedError(); },
  async getInvoiceStatus() { throw new NotConnectedError(); },
  async sendInvoice() { throw new NotConnectedError(); },
  async receiveInvoice() { throw new NotConnectedError(); },
  async generateCreditNote() { throw new NotConnectedError(); },
  async processWebhook() { throw new NotConnectedError(); },
};

const MockProvider = {
  id: "mock",
  label: "Mock provider (TEST MODE — nothing is transmitted)",
  live: false,
  async validateInvoice(xml) { return basicXmlChecks(xml); },
  async submitInvoice({ xml, documentNumber }) {
    const v = basicXmlChecks(xml);
    if (!v.valid) return { status: "Rejected", submissionId: null, errors: v.errors, message: "Rejected by local pre-checks (test mode)" };
    return {
      status: "Submitted",
      submissionId: `MOCK-${crypto.randomUUID()}`,
      message: `TEST MODE: ${documentNumber} was NOT sent to any ASP or the FTA.`,
      testMode: true,
    };
  },
  async getInvoiceStatus(submissionId) {
    // A mock can never claim acceptance by a real network.
    return { submissionId, status: "Processing", message: "TEST MODE: no real provider — acceptance cannot be confirmed.", testMode: true };
  },
  async sendInvoice() { throw new NotConnectedError("Mock provider does not send documents"); },
  async receiveInvoice() { return { documents: [], testMode: true }; },
  async generateCreditNote() { throw new NotConnectedError("Credit notes are generated client-side as PINT AE CreditNote documents"); },
  async processWebhook() { return { handled: false, testMode: true }; },
};

const PROVIDERS = { none: NotConnectedProvider, mock: MockProvider };

export function getProviderConfig(env = process.env) {
  const requested = (env.EINVOICE_PROVIDER || "none").toLowerCase();
  const environment = (env.EINVOICE_ENVIRONMENT || "test").toLowerCase();
  let provider = PROVIDERS[requested] || NotConnectedProvider;
  // Safety: the mock may never run in production.
  if (provider === MockProvider && environment === "production") provider = NotConnectedProvider;
  return {
    provider,
    publicStatus: {
      provider: provider.id,
      providerLabel: provider.label,
      environment,
      connected: provider.live === true,
      testMode: provider === MockProvider,
      credentialsConfigured: Boolean(env.EINVOICE_ASP_API_KEY || env.EINVOICE_ASP_CLIENT_SECRET),
      endpointConfigured: Boolean(env.EINVOICE_ASP_ENDPOINT),
      message: provider.live
        ? "Connected to an Accredited Service Provider."
        : provider === MockProvider
          ? "TEST MODE — documents are validated locally and never transmitted."
          : "NOT CONNECTED — appoint an Accredited Service Provider and configure its adapter on the server.",
    },
  };
}

export { NotConnectedError };
