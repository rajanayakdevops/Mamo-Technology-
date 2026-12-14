// ─────────────────────────────────────────────────────────────────
// whatsappService.js
// Abstract WhatsApp sharing layer — provider-agnostic.
//
// Current provider: "click_to_chat" (wa.me / web.whatsapp.com)
// Future providers: WhatsApp Business API, Twilio, Interakt, WATI
// ─────────────────────────────────────────────────────────────────
import { supabase } from "./supabaseClient";
import { uploadInvoiceForShare } from "./api";

// ── Provider abstraction ──────────────────────────────────────────
const PROVIDER = "click_to_chat"; // swap to "business_api" when ready

/**
 * Normalise a raw phone string to digits-only with country code.
 * "+91 98765-43210" → "919876543210"
 */
export function sanitizePhone(raw = "") {
  const stripped = String(raw).replace(/[\s\-().]/g, "");
  return stripped.startsWith("+") ? stripped.slice(1) : stripped;
}

/**
 * Build a WhatsApp Click-to-Chat URL.
 * Uses web.whatsapp.com on desktop, wa.me on mobile.
 */
export function buildClickToChatUrl(phone, message) {
  const clean = sanitizePhone(phone);
  const encoded = encodeURIComponent(message);
  // wa.me works on both mobile and desktop (auto-redirects to app or web)
  return `https://wa.me/${clean}?text=${encoded}`;
}

/**
 * Build the standard invoice message from a template.
 */
export function buildInvoiceMessage({ customerName, invoiceNumber, invoiceDate, amount, companyName }) {
  return `Hello ${customerName || "Customer"},

Thank you for your business.
Invoice No: ${invoiceNumber || "—"}
Invoice Date: ${invoiceDate || "—"}
Amount: ${amount || "—"}

Regards,
${companyName || "Us"}`;
}

/**
 * Build a payment reminder message.
 */
export function buildReminderMessage({ customerName, invoiceNumber, amount, dueDate, companyName }) {
  return `Hello ${customerName || "Customer"},

This is a friendly reminder that Invoice #${invoiceNumber || "—"} for ${amount || "—"} is due on ${dueDate || "—"}.

Please make the payment at your earliest convenience.

Thank you,
${companyName || "Us"}`;
}

/**
 * Main share function.
 * - Optionally uploads the PDF blob to Supabase Storage to get a signed URL.
 * - Opens WhatsApp via the configured provider.
 * - Logs the share event to `invoice_shares` table.
 *
 * Returns { success: boolean, signedUrl?: string, error?: string }
 */
export async function shareInvoiceViaWhatsApp({
  invoice,
  companyProfile,
  phone,
  message,
  pdfBlob,       // optional File/Blob
  messageType = "invoice",  // "invoice" | "payment_reminder"
  companyId = null,
}) {
  try {
    const clean = sanitizePhone(phone);
    if (!clean) throw new Error("Valid phone number required");

    let signedUrl = null;

    // Upload PDF and get a shareable link if a blob is provided
    if (pdfBlob) {
      try {
        signedUrl = await uploadInvoiceForShare(pdfBlob, invoice.invoiceNumber || "invoice");
      } catch (uploadErr) {
        // Non-fatal — share without the link
        console.warn("[WhatsApp] PDF upload failed:", uploadErr.message);
      }
    }

    // Build final message — no URL injection, PDF is handled as a download
    const finalMessage = message;

    if (PROVIDER === "click_to_chat") {
      const url = buildClickToChatUrl(clean, finalMessage);
      window.open(url, "_blank", "noopener,noreferrer");
    }
    // Future: else if (PROVIDER === "business_api") { await callWhatsAppApi(...) }

    // Log share event — non-fatal if table doesn't exist yet
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        await supabase.from("invoice_shares").insert({
          invoice_id:     invoice.id || "",
          invoice_number: invoice.invoiceNumber || "",
          customer_id:    invoice.buyer?.customerId || null,
          phone_number:   clean,
          shared_by:      session.user.id,
          company_id:     companyId || invoice.company_id || null,
          share_method:   PROVIDER === "click_to_chat" ? "whatsapp_click" : "whatsapp_api",
          message_type:   messageType,
          status:         "sent",
          signed_url:     signedUrl,
          expires_at:     signedUrl ? new Date(Date.now() + 3600 * 1000).toISOString() : null,
        });
      }
    } catch (logErr) {
      // Silently ignore — table may not exist yet (migration not run)
      console.warn("[WhatsApp] Share logging skipped:", logErr.message);
    }

    return { success: true, signedUrl };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Fetch share history for a given invoice (from Supabase).
 * Returns array of share records, newest first.
 */
export async function fetchShareHistory(invoiceId) {
  const { data, error } = await supabase
    .from("invoice_shares")
    .select("*")
    .eq("invoice_id", invoiceId)
    .order("shared_at", { ascending: false });

  if (error) {
    console.warn("[WhatsApp] fetchShareHistory failed:", error.message);
    return [];
  }
  return data || [];
}

/**
 * Fetch WhatsApp activity summary for the dashboard widget.
 * Returns { today, thisMonth, lastShared }
 */
export async function fetchWhatsAppActivity(companyId = null) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return { today: 0, thisMonth: 0, lastShared: null };

    let query = supabase
      .from("invoice_shares")
      .select("*")
      .eq("shared_by", session.user.id)
      .eq("share_method", "whatsapp_click");

    if (companyId) query = query.eq("company_id", companyId);

    const { data, error } = await query.order("shared_at", { ascending: false });
    if (error) return { today: 0, thisMonth: 0, lastShared: null };

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = now.toISOString().slice(0, 7);

    const today = (data || []).filter(r => r.shared_at?.slice(0, 10) === todayStr).length;
    const thisMonth = (data || []).filter(r => r.shared_at?.slice(0, 7) === monthStr).length;
    const lastShared = data?.[0] || null;

    return { today, thisMonth, lastShared };
  } catch {
    return { today: 0, thisMonth: 0, lastShared: null };
  }
}
