// ─────────────────────────────────────────────
// deliveryDocs.js — Logistics & delivery documentation (UAE).
//
// IMPORTANT: research (2026-11-25) found no UAE government equivalent of
// India's e-way bill. These are the company's OWN commercial documents —
// delivery notes, dispatch notes, shipment and transport documents. They
// are never labelled as government e-way bills, and they are not tax
// invoices or eInvoices.
// ─────────────────────────────────────────────
import { nextDocumentNumber } from "../uae/uaeDocuments.js";

export const DELIVERY_DOC_TYPES = Object.freeze({
  delivery_note:  { value: "delivery_note",  label: "Delivery Note",       prefix: "DN" },
  dispatch_note:  { value: "dispatch_note",  label: "Goods Dispatch Note", prefix: "GDN" },
  shipment:       { value: "shipment",       label: "Shipment Document",   prefix: "SHP" },
  transport:      { value: "transport",      label: "Transport Document",  prefix: "TD" },
});
export const DELIVERY_STATUSES = ["Draft", "Dispatched", "In Transit", "Delivered", "Returned", "Cancelled"];
export const DOCUMENT_DISCLAIMER =
  "This is a commercial delivery document. It is not a tax invoice, an electronic invoice, or a government-issued e-way bill.";

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => `dd-${globalThis.crypto?.randomUUID?.() || Date.now()}`;

export function createDeliveryDoc(type = "delivery_note", invoice = null) {
  return {
    id: uid(),
    docType: type,
    number: "",
    status: "Draft",
    invoiceId: invoice?.id || null,
    invoiceNumber: invoice?.invoiceNumber || "",
    customer: {
      name: invoice?.buyer?.companyName || invoice?.buyer?.name || "",
      address: invoice?.buyer?.address || "", emirate: invoice?.buyer?.emirate || "", phone: invoice?.buyer?.phone || "",
    },
    deliveryAddress: invoice?.shipTo && !invoice.shipTo.sameAsBuyer ? invoice.shipTo.address : (invoice?.buyer?.address || ""),
    deliveryReference: "", shipmentReference: "",
    dispatchDate: today(), deliveryDate: "",
    items: (invoice?.items || []).map((i) => ({ description: i.description, quantity: Number(i.quantity || 0), unit: i.unit || "Nos", weightKg: "" }))
      .concat(invoice ? [] : [{ description: "", quantity: 1, unit: "Nos", weightKg: "" }]),
    totalWeightKg: "",
    transportCompany: "", vehicleNumber: "", vehicleType: "",
    driverName: "", driverPhone: "", trackingNumber: "",
    receivedBy: "", customerSignature: "", signedAt: null,
    notes: "",
    history: [{ at: new Date().toISOString(), action: "created" }],
  };
}

export function validateDeliveryDoc(d) {
  const errors = [];
  if (!DELIVERY_DOC_TYPES[d.docType]) errors.push({ field: "docType", message: "Choose a document type" });
  if (!d.customer?.name) errors.push({ field: "customer.name", message: "Customer name is required" });
  if (!d.deliveryAddress) errors.push({ field: "deliveryAddress", message: "Delivery address is required" });
  if (!d.dispatchDate) errors.push({ field: "dispatchDate", message: "Dispatch date is required" });
  if (d.deliveryDate && d.dispatchDate && d.deliveryDate < d.dispatchDate) errors.push({ field: "deliveryDate", message: "Delivery date cannot be before dispatch date" });
  if (!(d.items || []).some((i) => String(i.description || "").trim() && Number(i.quantity) > 0)) {
    errors.push({ field: "items", message: "At least one item with a quantity is required" });
  }
  if (d.status === "Delivered" && !d.receivedBy) errors.push({ field: "receivedBy", message: "Record who received the goods" });
  return errors;
}

/** Assign a number on first save: e.g. DN-2026-00001 (sequence per document type). */
export function assignDeliveryNumber(doc, existing) {
  if (doc.number) return doc;
  const prefix = DELIVERY_DOC_TYPES[doc.docType]?.prefix || "DN";
  const year = (doc.dispatchDate || today()).slice(0, 4);
  const number = nextDocumentNumber((existing || []).map((d) => ({ invoiceNumber: d.number })), prefix, year);
  return { ...doc, number };
}

export function setDeliveryStatus(doc, status, extra = {}) {
  if (!DELIVERY_STATUSES.includes(status)) throw new Error(`Unknown status ${status}`);
  const next = { ...doc, ...extra, status };
  if (status === "Delivered" && !next.deliveryDate) next.deliveryDate = today();
  next.history = [...(doc.history || []), { at: new Date().toISOString(), action: `status:${status}` }];
  return next;
}
