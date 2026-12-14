// ─────────────────────────────────────────────
// ewayBill.js — India E-Way Bill records (CGST Rule 138).
//
// The official NIC e-way bill API needs GSP/registered API credentials,
// which are NOT connected. This module supports:
//   • preparing an e-way bill (Part A + Part B) from an existing GST invoice
//   • validation of the data the portal requires
//   • recording an e-way bill generated on ewaybillgst.gov.in
//   • validity tracking, cancellation and extension records
// Legal values are configuration (EWB_RULES) — verify before relying on them.
// ─────────────────────────────────────────────
import { calculateInvoiceTotals } from "../../utils/invoice.js";

export const EWB_RULES = Object.freeze({
  // Rule 138: inter-State threshold; intra-State threshold is notified by each State.
  interStateThresholdINR: 50000,
  // Validity: 1 day up to 200 km, +1 day per additional 200 km (20 km for over-dimensional cargo)
  kmPerDay: 200,
  kmPerDayODC: 20,
  cancellationWindowHours: 24,
  extensionWindowHours: 8, // extension allowed within 8 hours before/after expiry
  apiConnected: false,
  verify: true,
});

export const EWB_STATUSES = ["Draft", "Ready", "Generated", "Active", "Expired", "Cancelled", "Error"];
export const TRANSPORT_MODES = [
  { value: "1", label: "Road" }, { value: "2", label: "Rail" }, { value: "3", label: "Air" }, { value: "4", label: "Ship" },
];
export const SUPPLY_TYPES = [
  { value: "O", label: "Outward" }, { value: "I", label: "Inward" },
];
export const SUB_SUPPLY_TYPES = ["Supply", "Export", "Job Work", "SKD/CKD", "Recipient not known", "For own use",
  "Exhibition or fairs", "Line sales", "Others"];
export const CANCEL_REASONS = ["Duplicate", "Order cancelled", "Data entry mistake", "Others"];
export const EXTEND_REASONS = ["Natural calamity", "Law and order situation", "Transshipment", "Accident", "Others"];

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[0-9A-Z]{1}[Z0-9A-Z]{1}[0-9A-Z]{1}$/i;
const VEHICLE_RE = /^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$|^TM[A-Z0-9]{6}$/i; // incl. temporary TM numbers
const PIN_RE = /^[1-9][0-9]{5}$/;
const EWB_NO_RE = /^\d{12}$/;

const uid = () => `ewb-${globalThis.crypto?.randomUUID?.() || Date.now()}`;

/** Consignment value used for the threshold (taxable + tax, excluding exempt). */
export function consignmentValue(invoice) {
  const t = calculateInvoiceTotals(invoice);
  return Math.round((t.taxableTotal + t.gstValueInr) * 100) / 100;
}

export function ewayBillHint(invoice, profile = {}) {
  const value = consignmentValue(invoice);
  const threshold = Number(profile?.ewayBillThreshold) || EWB_RULES.interStateThresholdINR;
  const hasGoods = (invoice.items || []).some((i) => i.hsn);
  return {
    value, threshold, hasGoods,
    likelyRequired: hasGoods && value > threshold,
    note: hasGoods
      ? (value > threshold ? "Movement of goods above the threshold — an e-way bill is likely required." : "Below the threshold.")
      : "No HSN (goods) lines — e-way bills apply to movement of goods, not services.",
  };
}

/** Build an e-way bill draft from an Indian GST invoice. Reads amounts from the existing GST engine. */
export function createEwayBillFromInvoice(invoice, profile = {}) {
  const t = calculateInvoiceTotals(invoice);
  const goods = (t.items || []).filter((i) => i.hsn || !i.sac);
  const rate = Number(invoice.gstRate || 0);
  return {
    id: uid(),
    status: "Draft",
    invoiceId: invoice.id,
    documentType: "Tax Invoice",
    documentNumber: invoice.invoiceNumber,
    documentDate: invoice.invoiceDate,
    supplyType: "O",
    subSupplyType: invoice.countryOfSupply && invoice.countryOfSupply !== "India" ? "Export" : "Supply",
    transactionType: "Regular",
    supplier: {
      gstin: profile.gst || "", name: profile.name || "",
      address: [profile.addressLine1, profile.addressLine2].filter(Boolean).join(", "),
      place: profile.city || "", pincode: profile.pincode || "", stateCode: profile.sellerStateCode || "",
    },
    recipient: {
      gstin: invoice.buyer?.taxId || "URP", name: invoice.buyer?.companyName || invoice.buyer?.customerName || "",
      address: invoice.buyer?.addressLine1 || "", place: "", pincode: "", stateCode: invoice.buyer?.stateCode || invoice.placeOfSupplyCode || "",
    },
    dispatchFrom: { address: "", place: profile.city || "", pincode: profile.pincode || "", stateCode: profile.sellerStateCode || "" },
    shipTo: {
      address: (invoice.consignee?.sameAsBuyer ? invoice.buyer?.addressLine1 : invoice.consignee?.addressLine1) || invoice.buyer?.addressLine1 || "",
      place: "", pincode: "",
      stateCode: (invoice.consignee?.sameAsBuyer ? invoice.buyer?.stateCode : invoice.consignee?.stateCode) || invoice.buyer?.stateCode || "",
    },
    items: goods.map((i) => ({
      description: i.description || "", hsn: i.hsn || "", quantity: Number(i.quantity || 0), unit: i.unit || "Nos",
      taxableValue: Math.round(i.taxable * 100) / 100, taxRate: rate,
    })),
    totals: {
      taxableValue: t.taxableTotal, cgst: t.cgstInr, sgst: t.sgstInr, igst: t.igstInr, cess: 0,
      otherCharges: t.additionalCharges || 0, total: t.totalInr,
    },
    transport: { mode: "1", distanceKm: "", transporterId: "", transporterName: "", vehicleNumber: "", vehicleType: "Regular",
      transportDocNumber: "", transportDocDate: "", isODC: false },
    ewbNumber: "", generatedAt: null, validUntil: null,
    cancellation: null, extensions: [],
    history: [{ at: new Date().toISOString(), action: "created", note: `Prepared from invoice ${invoice.invoiceNumber || ""}` }],
    source: "manual",
  };
}

/** Field validation before an e-way bill is marked Ready. */
export function validateEwayBill(ewb) {
  const errors = [];
  const err = (field, message) => errors.push({ field, message });
  if (!GSTIN_RE.test(ewb.supplier?.gstin || "")) err("supplier.gstin", "Supplier GSTIN is invalid or missing");
  const rg = ewb.recipient?.gstin || "";
  if (rg !== "URP" && !GSTIN_RE.test(rg)) err("recipient.gstin", "Recipient GSTIN is invalid (use URP for unregistered persons)");
  if (!ewb.documentNumber) err("documentNumber", "Document number is required");
  if (!ewb.documentDate) err("documentDate", "Document date is required");
  if (!PIN_RE.test(ewb.dispatchFrom?.pincode || "")) err("dispatchFrom.pincode", "Dispatch PIN code must be 6 digits");
  if (!PIN_RE.test(ewb.shipTo?.pincode || "")) err("shipTo.pincode", "Delivery PIN code must be 6 digits");
  if (!(ewb.items || []).length) err("items", "At least one goods line (with HSN) is required");
  (ewb.items || []).forEach((it, i) => {
    if (!/^\d{4,8}$/.test(String(it.hsn || ""))) err(`items[${i}].hsn`, `Line ${i + 1}: HSN code (4–8 digits) is required`);
  });
  const dist = Number(ewb.transport?.distanceKm);
  if (!Number.isFinite(dist) || dist < 1 || dist > 4000) err("transport.distanceKm", "Approximate distance must be between 1 and 4000 km");
  const t = ewb.transport || {};
  const hasVehicle = Boolean(t.vehicleNumber);
  const hasTransporter = Boolean(t.transporterId);
  if (!hasVehicle && !hasTransporter) err("transport", "Part B: enter a vehicle number, or a transporter ID for the transporter to update later");
  if (t.mode === "1" && hasVehicle && !VEHICLE_RE.test(t.vehicleNumber.replace(/\s|-/g, ""))) err("transport.vehicleNumber", "Vehicle number format looks invalid (e.g. GJ06AB1234)");
  if (t.mode !== "1" && !t.transportDocNumber) err("transport.transportDocNumber", "Rail/Air/Ship: transport document number is required");
  if (hasTransporter && !/^[0-9A-Z]{15}$/i.test(t.transporterId)) err("transport.transporterId", "Transporter ID must be a 15-character GSTIN/TRANSIN");
  return errors;
}

/**
 * Validity end per Rule 138(10): counted from generation, 1 day per 200 km
 * (20 km for ODC); each "day" expires at midnight of the following date.
 */
export function computeValidity(generatedAt, distanceKm, isODC = false) {
  const km = Math.max(1, Number(distanceKm) || 1);
  const days = Math.ceil(km / (isODC ? EWB_RULES.kmPerDayODC : EWB_RULES.kmPerDay));
  const g = new Date(generatedAt);
  const end = new Date(g.getFullYear(), g.getMonth(), g.getDate() + days, 23, 59, 59);
  return { days, validUntil: end.toISOString() };
}

/** Record an e-way bill that was generated on the official portal. */
export function recordGeneratedEwayBill(ewb, { ewbNumber, generatedAt, validUntil }) {
  if (!EWB_NO_RE.test(String(ewbNumber || ""))) throw new Error("E-way bill number must be 12 digits");
  if (!generatedAt) throw new Error("Generation date/time is required");
  const computed = computeValidity(generatedAt, ewb.transport?.distanceKm, ewb.transport?.isODC);
  return {
    ...ewb, ewbNumber: String(ewbNumber), generatedAt: new Date(generatedAt).toISOString(),
    validUntil: validUntil ? new Date(validUntil).toISOString() : computed.validUntil,
    status: "Generated", source: "portal",
    history: [...(ewb.history || []), { at: new Date().toISOString(), action: "recorded", note: `EWB ${ewbNumber} recorded from portal` }],
  };
}

export function deriveStatus(ewb, now = new Date()) {
  if (ewb.cancellation) return "Cancelled";
  if (ewb.status === "Error") return "Error";
  if (ewb.ewbNumber && ewb.validUntil) return new Date(ewb.validUntil) < now ? "Expired" : "Active";
  if (ewb.ewbNumber) return "Generated";
  return validateEwayBill(ewb).length === 0 ? "Ready" : "Draft";
}

export function canCancel(ewb, now = new Date()) {
  if (!ewb.ewbNumber || ewb.cancellation) return { allowed: false, reason: "Only generated, uncancelled e-way bills can be cancelled" };
  const hours = (now - new Date(ewb.generatedAt)) / 36e5;
  if (hours > EWB_RULES.cancellationWindowHours) return { allowed: false, reason: `Cancellation is only allowed within ${EWB_RULES.cancellationWindowHours} hours of generation` };
  return { allowed: true };
}

export function cancelEwayBill(ewb, { reason, remarks = "" }, now = new Date()) {
  const c = canCancel(ewb, now);
  if (!c.allowed) throw new Error(c.reason);
  if (!reason) throw new Error("Cancellation reason is required");
  return { ...ewb, status: "Cancelled", cancellation: { at: now.toISOString(), reason, remarks },
    history: [...(ewb.history || []), { at: now.toISOString(), action: "cancelled", note: `${reason}${remarks ? ` — ${remarks}` : ""}` }] };
}

export function canExtend(ewb, now = new Date()) {
  if (!ewb.ewbNumber || ewb.cancellation || !ewb.validUntil) return { allowed: false, reason: "Only active e-way bills can be extended" };
  const diffH = (now - new Date(ewb.validUntil)) / 36e5;
  if (Math.abs(diffH) > EWB_RULES.extensionWindowHours) return { allowed: false, reason: `Extension is allowed only within ${EWB_RULES.extensionWindowHours} hours before or after expiry` };
  return { allowed: true };
}

export function extendEwayBill(ewb, { reason, remainingKm, newValidUntil, vehicleNumber = "" }, now = new Date()) {
  const c = canExtend(ewb, now);
  if (!c.allowed) throw new Error(c.reason);
  if (!reason) throw new Error("Extension reason is required");
  const until = newValidUntil ? new Date(newValidUntil).toISOString() : computeValidity(now, remainingKm, ewb.transport?.isODC).validUntil;
  return { ...ewb, validUntil: until,
    extensions: [...(ewb.extensions || []), { at: now.toISOString(), reason, remainingKm, previousValidUntil: ewb.validUntil, newValidUntil: until }],
    transport: vehicleNumber ? { ...ewb.transport, vehicleNumber } : ewb.transport,
    history: [...(ewb.history || []), { at: now.toISOString(), action: "extended", note: `${reason}; valid until ${until}` }] };
}
