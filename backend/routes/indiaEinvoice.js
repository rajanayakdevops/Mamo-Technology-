// ─────────────────────────────────────────────
// backend/routes/indiaEinvoice.js
// India GST E-Invoice routes
//   POST /api/india-einvoice/generate   — generate IRN for an invoice
//   POST /api/india-einvoice/cancel     — cancel an IRN
//   GET  /api/india-einvoice/status     — GSP config status
//   GET  /api/india-einvoice/irn/:irn   — get IRN details
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { generateIRN, cancelIRN, getIRNDetails, gspConfig } from "../services/einvoice/indiaGspService.js";
import { buildEInvoicePayload, isEInvoiceEligible } from "../services/einvoice/indiaPayloadBuilder.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// GET /api/india-einvoice/status
router.get("/status", (_req, res) => {
  res.json({
    success: true,
    data: {
      configured: gspConfig.isConfigured,
      sandbox:    gspConfig.isSandbox,
      gstin:      gspConfig.gstin,
      message:    gspConfig.isConfigured
        ? `GSP connected (${gspConfig.isSandbox ? "Sandbox" : "Production"})`
        : "GSP credentials not configured",
    },
  });
});

// POST /api/india-einvoice/generate
// Body: { invoiceId }
router.post("/generate", async (req, res, next) => {
  try {
    const { invoiceId } = req.body;
    if (!invoiceId) return res.status(422).json({ success: false, message: "invoiceId is required" });

    // Fetch invoice from DB
    const { data: row, error } = await supabase
      .from("invoices")
      .select("invoice_data")
      .eq("user_id", req.user.id)
      .eq("invoice_id", invoiceId)
      .maybeSingle();

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    if (!row)  return res.status(404).json({ success: false, message: "Invoice not found" });

    const invoice = row.invoice_data;

    // Check eligibility
    if (!isEInvoiceEligible(invoice)) {
      return res.status(422).json({
        success: false,
        message: "Invoice is not eligible for e-invoicing. Ensure it is a B2B GST invoice with buyer GSTIN.",
      });
    }

    // Check if IRN already exists
    if (invoice.eInvoice?.irn) {
      return res.status(409).json({
        success: false,
        message: "IRN already generated for this invoice.",
        data: invoice.eInvoice,
      });
    }

    // Fetch company profile for seller details
    const { data: companyRow } = await supabase
      .from("company_profiles")
      .select("profile_data")
      .eq("user_id", req.user.id)
      .maybeSingle();

    const company = companyRow?.profile_data || {};

    // Build payload and call GSP
    const payload = buildEInvoicePayload(invoice, company);
    const result  = await generateIRN(payload);

    // Save IRN details back to invoice
    const updatedInvoice = {
      ...invoice,
      eInvoice: {
        status:        "Generated",
        irn:           result.irn,
        ackNo:         result.ackNo,
        ackDt:         result.ackDt,
        signedQrCode:  result.signedQrCode,
        signedInvoice: result.signedInvoice,
        generatedAt:   new Date().toISOString(),
      },
    };

    await supabase
      .from("invoices")
      .update({ invoice_data: updatedInvoice })
      .eq("user_id", req.user.id)
      .eq("invoice_id", invoiceId);

    res.json({ success: true, data: updatedInvoice.eInvoice });
  } catch (err) {
    next(err);
  }
});

// POST /api/india-einvoice/cancel
// Body: { invoiceId, cancelRsnCode, cancelRem }
router.post("/cancel", async (req, res, next) => {
  try {
    const { invoiceId, cancelRsnCode = 1, cancelRem = "Data Entry Mistake" } = req.body;
    if (!invoiceId) return res.status(422).json({ success: false, message: "invoiceId is required" });

    const { data: row, error } = await supabase
      .from("invoices")
      .select("invoice_data")
      .eq("user_id", req.user.id)
      .eq("invoice_id", invoiceId)
      .maybeSingle();

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    if (!row)  return res.status(404).json({ success: false, message: "Invoice not found" });

    const invoice = row.invoice_data;
    const irn     = invoice.eInvoice?.irn;

    if (!irn) return res.status(422).json({ success: false, message: "No IRN found for this invoice" });
    if (invoice.eInvoice?.status === "Cancelled") {
      return res.status(409).json({ success: false, message: "IRN is already cancelled" });
    }

    const result = await cancelIRN({ irn, cancelRsnCode, cancelRem });

    const updatedInvoice = {
      ...invoice,
      eInvoice: {
        ...invoice.eInvoice,
        status:      "Cancelled",
        cancelledAt: result.cancelledAt,
        cancelRem,
      },
    };

    await supabase
      .from("invoices")
      .update({ invoice_data: updatedInvoice })
      .eq("user_id", req.user.id)
      .eq("invoice_id", invoiceId);

    res.json({ success: true, data: updatedInvoice.eInvoice });
  } catch (err) {
    next(err);
  }
});

// GET /api/india-einvoice/irn/:irn
router.get("/irn/:irn", async (req, res, next) => {
  try {
    const data = await getIRNDetails(req.params.irn);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
