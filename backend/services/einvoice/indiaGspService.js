// ─────────────────────────────────────────────
// backend/services/einvoice/indiaGspService.js
// India GST E-Invoice — GSP API integration
// Handles: auth token, generate IRN, cancel IRN, get IRN details
// Replace placeholder env vars with real GSP credentials when ready.
// ─────────────────────────────────────────────

const BASE_URL     = process.env.GSP_BASE_URL      || "https://gsp.adaequare.com";
const CLIENT_ID    = process.env.GSP_CLIENT_ID     || "";
const CLIENT_SECRET= process.env.GSP_CLIENT_SECRET || "";
const USERNAME     = process.env.GSP_USERNAME      || "";
const PASSWORD     = process.env.GSP_PASSWORD      || "";
const GSTIN        = process.env.GSP_GSTIN         || "";
const IS_SANDBOX   = (process.env.GSP_ENVIRONMENT  || "sandbox") !== "production";

// In-memory token cache (per process)
let _tokenCache = null;

async function getAuthToken() {
  if (_tokenCache && _tokenCache.expiresAt > Date.now()) return _tokenCache.token;

  const res = await fetch(`${BASE_URL}/gsp/authenticate?grant_type=token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "gspappid":     CLIENT_ID,
      "gspsecret":    CLIENT_SECRET,
    },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw Object.assign(new Error(data.message || "GSP authentication failed"), { status: 502, code: "GSP_AUTH_FAILED" });
  }

  _tokenCache = {
    token:     data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000 - 60_000, // refresh 1 min early
  };
  return _tokenCache.token;
}

async function gspPost(path, body) {
  const token = await getAuthToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "gstin":         GSTIN,
      "user_name":     USERNAME,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw Object.assign(new Error(data.message || "GSP API error"), { status: res.status, code: data.error_cd || "GSP_ERROR", gspData: data });
  }
  return data;
}

async function gspGet(path) {
  const token = await getAuthToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "gstin":         GSTIN,
      "user_name":     USERNAME,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw Object.assign(new Error(data.message || "GSP API error"), { status: res.status, code: data.error_cd || "GSP_ERROR" });
  }
  return data;
}

/**
 * Generate IRN for an invoice.
 * @param {object} payload — built by indiaPayloadBuilder.js
 * @returns {{ irn, ackNo, ackDt, signedQrCode, signedInvoice, status }}
 */
export async function generateIRN(payload) {
  const endpoint = IS_SANDBOX
    ? "/enriched/ei/api/invoice"
    : "/enriched/ei/api/invoice";

  const data = await gspPost(endpoint, payload);

  const result = data.data || data;
  return {
    irn:           result.Irn         || result.irn         || null,
    ackNo:         result.AckNo       || result.ackNo       || null,
    ackDt:         result.AckDt       || result.ackDt       || null,
    signedQrCode:  result.SignedQRCode || result.signedQrCode|| null,
    signedInvoice: result.SignedInvoice|| result.signedInvoice|| null,
    status:        "Generated",
  };
}

/**
 * Cancel an IRN within 24 hours of generation.
 * @param {{ irn, cancelRsnCode, cancelRem }} params
 */
export async function cancelIRN({ irn, cancelRsnCode = 1, cancelRem = "Data Entry Mistake" }) {
  const endpoint = IS_SANDBOX
    ? "/enriched/ei/api/invoice/cancel"
    : "/enriched/ei/api/invoice/cancel";

  const data = await gspPost(endpoint, {
    Irn:           irn,
    CnlRsn:        cancelRsnCode,
    CnlRem:        cancelRem,
  });

  return { irn, status: "Cancelled", cancelledAt: new Date().toISOString(), raw: data };
}

/**
 * Get IRN details by IRN hash.
 */
export async function getIRNDetails(irn) {
  const data = await gspGet(`/enriched/ei/api/invoice/irn/${irn}`);
  return data.data || data;
}

export const gspConfig = {
  isConfigured: Boolean(CLIENT_ID && CLIENT_SECRET && USERNAME && PASSWORD && GSTIN),
  isSandbox:    IS_SANDBOX,
  gstin:        GSTIN,
};
