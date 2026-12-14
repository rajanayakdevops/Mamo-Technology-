// ─────────────────────────────────────────────
// backend/routes/invoiceShares.js
// POST /api/rest/v1/invoice-shares  — upload PDF to Supabase Storage
// ─────────────────────────────────────────────
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

// POST /api/rest/v1/invoice-shares
// Body: { pdfBase64: string, invoiceNumber: string }
router.post("/", async (req, res, next) => {
  try {
    const { pdfBase64, invoiceNumber } = req.body ?? {};
    if (!pdfBase64 || !invoiceNumber) {
      return res.status(422).json({ success: false, message: "pdfBase64 and invoiceNumber are required." });
    }

    const userId = req.user.id;
    const fileName = `${userId}/${invoiceNumber}-${Date.now()}.pdf`;
    const buffer = Buffer.from(
      pdfBase64.includes(",") ? pdfBase64.split(",")[1] : pdfBase64,
      "base64"
    );

    // Ensure bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === "invoice-shares");
    if (!exists) {
      await supabase.storage.createBucket("invoice-shares", { public: false });
    }

    const { error: uploadError } = await supabase.storage
      .from("invoice-shares")
      .upload(fileName, buffer, { contentType: "application/pdf", upsert: true });

    if (uploadError) throw Object.assign(new Error(uploadError.message), { status: 500 });

    const { data, error: urlError } = await supabase.storage
      .from("invoice-shares")
      .createSignedUrl(fileName, 3600); // 1 hour

    if (urlError) throw Object.assign(new Error(urlError.message), { status: 500 });

    res.json({ success: true, data: { signedUrl: data.signedUrl } });
  } catch (err) {
    next(err);
  }
});

export default router;
