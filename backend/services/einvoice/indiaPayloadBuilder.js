// ─────────────────────────────────────────────
// backend/services/einvoice/indiaPayloadBuilder.js
// Converts Smart Billing Desk invoice object → GSTN e-Invoice JSON schema (v1.1)
// Reference: https://einvoice1.gst.gov.in/Documents/EINVOICE_SCHEMA.pdf
// ─────────────────────────────────────────────

function pad2(n) { return String(n).padStart(2, "0"); }

/** Convert YYYY-MM-DD → DD/MM/YYYY (GSTN date format) */
function toGSTNDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${pad2(d)}/${pad2(m)}/${y}`;
}

/** Round to 2 decimal places */
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

/**
 * Check if this invoice is eligible for e-invoicing.
 * Rules:
 *  - Must be a GST invoice (not proforma, not export LUT)
 *  - Buyer must have a GSTIN (B2B)
 *  - Invoice type must be standard or PO
 */
export function isEInvoiceEligible(invoice) {
  const subtype = invoice.invoiceSubtype || "";
  if (["proforma", "export_lut"].includes(subtype)) return false;
  const buyerGstin = invoice.buyer?.taxId || invoice.buyer?.gstin || "";
  if (!buyerGstin || buyerGstin.length !== 15) return false;
  return true;
}

/**
 * Build the GSTN e-Invoice JSON payload from a Smart Billing Desk invoice.
 * @param {object} invoice  — invoice_data object
 * @param {object} company  — company profile (seller details)
 * @returns {object}        — GSTN schema payload
 */
export function buildEInvoicePayload(invoice, company) {
  const buyer     = invoice.buyer     || {};
  const consignee = invoice.consignee || {};
  const items     = invoice.items     || [];
  const isIntra   = (invoice.taxType || "").toUpperCase() === "INTRA_STATE";
  const gstRate   = Number(invoice.gstRate || 0);

  // ── Item lines ──────────────────────────────
  const itemList = items.map((item, idx) => {
    const qty      = Number(item.quantity  || 1);
    const rate     = Number(item.rateInr   || 0);
    const discount = Number(item.discount  || item.discountPct || 0);
    const grossAmt = r2(qty * rate);
    const discAmt  = r2(grossAmt * discount / 100);
    const taxable  = r2(grossAmt - discAmt);
    const igstAmt  = isIntra ? 0 : r2(taxable * gstRate / 100);
    const cgstAmt  = isIntra ? r2(taxable * (gstRate / 2) / 100) : 0;
    const sgstAmt  = isIntra ? r2(taxable * (gstRate / 2) / 100) : 0;
    const totalAmt = r2(taxable + igstAmt + cgstAmt + sgstAmt);

    return {
      SlNo:        String(idx + 1),
      PrdDesc:     item.description || "",
      IsServc:     item.hsn ? "N" : "Y",
      HsnCd:       item.hsn || item.sac || "",
      Qty:         qty,
      Unit:        item.unit || "OTH",
      UnitPrice:   rate,
      TotAmt:      grossAmt,
      Discount:    discAmt,
      AssAmt:      taxable,
      GstRt:       gstRate,
      IgstAmt:     igstAmt,
      CgstAmt:     cgstAmt,
      SgstAmt:     sgstAmt,
      CesRt:       0,
      CesAmt:      0,
      CesNonAdvlAmt: 0,
      StateCesRt:  0,
      StateCesAmt: 0,
      StateCesNonAdvlAmt: 0,
      OthChrg:     0,
      TotItemVal:  totalAmt,
    };
  });

  // ── Totals ──────────────────────────────────
  const assAmt   = r2(itemList.reduce((s, i) => s + i.AssAmt,   0));
  const igstAmt  = r2(itemList.reduce((s, i) => s + i.IgstAmt,  0));
  const cgstAmt  = r2(itemList.reduce((s, i) => s + i.CgstAmt,  0));
  const sgstAmt  = r2(itemList.reduce((s, i) => s + i.SgstAmt,  0));
  const othChrg  = r2(Number(invoice.additionalCharges || 0));
  const rndOff   = r2(Number(invoice.roundOff || 0));
  const totInvVal= r2(assAmt + igstAmt + cgstAmt + sgstAmt + othChrg + rndOff);

  // ── Document type ────────────────────────────
  const subtypeMap = {
    gst:         "INV",
    export_igst: "INV",
    po:          "INV",
  };
  const docType = subtypeMap[invoice.invoiceSubtype] || "INV";

  // ── Supply type ──────────────────────────────
  const supplyTypeMap = {
    INTRA_STATE:  "B2B",
    INTER_STATE:  "B2B",
    EXPORT:       "EXPWP",
  };
  const supplyType = supplyTypeMap[(invoice.taxType || "").toUpperCase()] || "B2B";

  const payload = {
    Version: "1.1",
    TranDtls: {
      TaxSch:    "GST",
      SupTyp:    supplyType,
      RegRev:    "N",
      EcmGstin:  null,
      IgstOnIntra: "N",
    },
    DocDtls: {
      Typ:  docType,
      No:   invoice.invoiceNumber || "",
      Dt:   toGSTNDate(invoice.invoiceDate),
    },
    SellerDtls: {
      Gstin:   company.gst  || "",
      LglNm:   company.name || "",
      TrdNm:   company.name || "",
      Addr1:   company.addressLine1 || "",
      Addr2:   company.addressLine2 || "",
      Loc:     company.city  || "",
      Pin:     Number(company.pincode || 0),
      Stcd:    company.stateCode || company.sellerStateCode || "",
      Ph:      company.phone || "",
      Em:      company.email || "",
    },
    BuyerDtls: {
      Gstin:   buyer.taxId || buyer.gstin || "",
      LglNm:   buyer.companyName || buyer.customerName || "",
      TrdNm:   buyer.companyName || buyer.customerName || "",
      Pos:     invoice.placeOfSupplyCode || "",
      Addr1:   buyer.addressLine1 || "",
      Addr2:   buyer.addressLine2 || "",
      Loc:     buyer.city  || "",
      Pin:     Number(buyer.pincode || 0),
      Stcd:    buyer.stateCode || "",
      Ph:      buyer.mobile || buyer.phone || "",
      Em:      buyer.email  || "",
    },
    ItemList: itemList,
    ValDtls: {
      AssVal:      assAmt,
      CgstVal:     cgstAmt,
      SgstVal:     sgstAmt,
      IgstVal:     igstAmt,
      CesVal:      0,
      StCesVal:    0,
      Discount:    0,
      OthChrg:     othChrg,
      RndOffAmt:   rndOff,
      TotInvVal:   totInvVal,
    },
  };

  // ── Consignee (if different from buyer) ──────
  if (consignee && !consignee.sameAsBuyer && consignee.companyName) {
    payload.DispDtls = {
      Nm:    consignee.companyName || "",
      Addr1: consignee.addressLine1 || "",
      Loc:   consignee.city || "",
      Pin:   Number(consignee.pincode || 0),
      Stcd:  consignee.stateCode || "",
    };
  }

  // ── E-way bill number ────────────────────────
  if (invoice.ewayBillNumber) {
    payload.EwbDtls = { EwbNo: invoice.ewayBillNumber };
  }

  return payload;
}
