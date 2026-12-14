// ─────────────────────────────────────────────
// backend/routes/einvoice.js — UAE eInvoicing (ASP) endpoints
//   GET  /api/rest/v1/einvoice/status                 provider status (no secrets)
//   POST /api/rest/v1/einvoice/validate               { xml }
//   POST /api/rest/v1/einvoice/submit                 { xml, documentId, documentNumber, documentType }
//   GET  /api/rest/v1/einvoice/submissions/:id        provider status for a submission
//   POST /api/rest/v1/einvoice/webhook/:provider      ASP callbacks (not connected by default)
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { getProviderConfig } from "../services/einvoice/providers.js";

const router = Router();

const SubmitSchema = z.object({
  xml: z.string().min(100).max(5_000_000),
  documentId: z.string().min(1).max(200),
  documentNumber: z.string().min(1).max(100),
  documentType: z.enum(["invoice", "credit_note"]),
});

// Webhooks are authenticated by the provider adapter (signature check), not by user JWT.
router.post("/webhook/:provider", async (req, res) => {
  const { provider } = getProviderConfig();
  try {
    if (provider.id !== req.params.provider) return res.status(404).json({ success: false, message: "Unknown provider" });
    const result = await provider.processWebhook(req.body, req.headers);
    res.json({ success: true, result });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

router.use(requireAuth);

router.get("/status", (_req, res) => {
  res.json({ success: true, data: getProviderConfig().publicStatus });
});

router.post("/validate", async (req, res, next) => {
  try {
    const xml = String(req.body?.xml || "");
    const { provider } = getProviderConfig();
    res.json({ success: true, data: await provider.validateInvoice(xml) });
  } catch (err) { next(err); }
});

router.post("/submit", async (req, res) => {
  const parsed = SubmitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ success: false, message: parsed.error.errors[0].message });
  const { provider, publicStatus } = getProviderConfig();
  try {
    const result = await provider.submitInvoice(parsed.data);
    console.info(`[eInvoice] ${publicStatus.provider} submit ${parsed.data.documentNumber} by ${req.user.id}: ${result.status}`);
    res.json({ success: true, data: { ...result, provider: publicStatus.provider, environment: publicStatus.environment } });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message,
      data: { status: "Failed", provider: publicStatus.provider, environment: publicStatus.environment } });
  }
});

router.get("/submissions/:id", async (req, res) => {
  const { provider, publicStatus } = getProviderConfig();
  try {
    const result = await provider.getInvoiceStatus(req.params.id);
    res.json({ success: true, data: { ...result, provider: publicStatus.provider } });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

export default router;
