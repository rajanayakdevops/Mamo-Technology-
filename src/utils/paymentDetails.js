// ─────────────────────────────────────────────────────────────────────────────
// Payment details (gateway payment ID, bank RRN, method, UPI ID)
// Stored on invoice.paymentDetails. Older invoices / pasted CSV notes may carry
// the same info as free text, e.g.
//   "Payment ID: pay_X Bank RRN: 6142… Payment method UPI: (upi-icon a@oksbi)"
// so we also extract it from notes and strip it out of the remaining text.
// ─────────────────────────────────────────────────────────────────────────────

const METHOD_LABELS = {
  upi: "UPI", card: "Card", netbanking: "Net Banking", wallet: "Wallet",
  emi: "EMI", bank_transfer: "Bank Transfer", paylater: "Pay Later", cash: "Cash", cheque: "Cheque",
};

const NOTE_PATTERNS = {
  paymentId: /Payment\s*ID\s*[:\-]?\s*(pay_[A-Za-z0-9]+)/i,
  bankRrn: /(?:Bank\s*)?RRN\s*[:\-]?\s*([A-Za-z0-9]{6,})/i,
  // "Payment method UPI: (upi-icon a@oksbi)" / "Payment method: Card"
  method: /Payment\s*method\s*[:\-]?\s*([A-Za-z_]+)\s*[:\-]?\s*(?:\(\s*(?:[a-z]+-icon\s*)?([^\s()]+@[^\s()]+)?\s*\))?/i,
};

export function formatPaymentMethod(method) {
  const key = String(method || "").trim().toLowerCase().replace(/\s+/g, "_");
  return METHOD_LABELS[key] || String(method || "").trim();
}

/** Pulls payment details out of free-text notes. Returns { details, rest }. */
export function extractPaymentDetailsFromText(text) {
  let rest = String(text || "");
  const details = {};
  const take = (re, fn) => {
    const m = rest.match(re);
    if (!m) return;
    fn(m);
    rest = rest.replace(m[0], " ");
  };
  take(NOTE_PATTERNS.paymentId, (m) => { details.paymentId = m[1]; });
  take(NOTE_PATTERNS.bankRrn, (m) => { details.bankRrn = m[1]; });
  take(NOTE_PATTERNS.method, (m) => {
    details.method = m[1].trim();
    if (m[2]) details.upiId = m[2];
  });
  rest = rest.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return { details, rest };
}

const hasAny = (d) => !!(d && (d.paymentId || d.bankRrn || d.method || d.upiId));

/**
 * Payment details to show on an invoice, merged from invoice.paymentDetails
 * and anything found in invoice.notes. Returns { details | null, notes }.
 */
export function getInvoicePaymentDetails(invoice) {
  const { details: fromNotes, rest } = extractPaymentDetailsFromText(invoice?.notes);
  if (!hasAny(fromNotes) && !hasAny(invoice?.paymentDetails)) {
    return { details: null, notes: invoice?.notes || "" };
  }
  const stored = invoice?.paymentDetails || {};
  const details = {
    paymentId: stored.paymentId || fromNotes.paymentId || "",
    bankRrn: stored.bankRrn || fromNotes.bankRrn || "",
    method: stored.method || fromNotes.method || "",
    upiId: stored.upiId || fromNotes.upiId || "",
  };
  return { details, notes: hasAny(fromNotes) ? rest : (invoice?.notes || "") };
}
