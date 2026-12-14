import { useState, useEffect, useRef } from "react";
import {
  X, MessageCircle, FileText, Trash2, Clock, Send,
  CheckCircle, AlertCircle, ChevronDown, Bell,
} from "lucide-react";
import {
  buildInvoiceMessage,
  buildReminderMessage,
  shareInvoiceViaWhatsApp,
  fetchShareHistory,
  sanitizePhone,
} from "../utils/whatsappService";
import { calculateInvoiceTotals, formatMoney } from "../utils/invoice";
import { buildInvoicePdf } from "../utils/invoice";
import InvoicePreview from "./InvoicePreview";

// ── Toast notification ────────────────────────────────────────────
function Toast({ message, type = "success", onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3500);
    return () => clearTimeout(t);
  }, [onDismiss]);
  return (
    <div className={`wa-toast wa-toast--${type}`}>
      {type === "success" ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
      <span>{message}</span>
    </div>
  );
}

// ── Phone field with customer selector ───────────────────────────
function PhoneField({ value, onChange, customers, invoicePhone }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handler(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = (customers || []).filter(c => {
    const phone = c.phone || c.mobile || c.customer_data?.phone || c.customer_data?.mobile || "";
    return phone.length > 0;
  });

  return (
    <div className="wa-phone-wrap" ref={ref}>
      <label className="wa-label">WhatsApp number</label>
      <div className="wa-phone-row">
        <input
          className="wa-input"
          type="tel"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="+91 98765 43210"
          required
        />
        {filtered.length > 0 && (
          <button type="button" className="wa-customer-btn" onClick={() => setOpen(o => !o)}>
            <ChevronDown size={13} />
          </button>
        )}
      </div>

      {open && (
        <div className="wa-dropdown">
          <div className="wa-dropdown-label">Select customer</div>
          {invoicePhone && (
            <button
              type="button"
              className="wa-dropdown-item"
              onClick={() => { onChange(invoicePhone); setOpen(false); }}
            >
              <span className="wa-dropdown-name">From invoice</span>
              <span className="wa-dropdown-phone">{invoicePhone}</span>
            </button>
          )}
          {filtered.map(c => {
            const phone = c.phone || c.mobile || c.customer_data?.phone || c.customer_data?.mobile || "";
            const name = c.name || c.customer_name || c.customer_data?.name || "Customer";
            return (
              <button
                key={c.id}
                type="button"
                className="wa-dropdown-item"
                onClick={() => { onChange(phone); setOpen(false); }}
              >
                <span className="wa-dropdown-name">{name}</span>
                <span className="wa-dropdown-phone">{phone}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Share history panel ───────────────────────────────────────────
function ShareHistory({ invoiceId }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchShareHistory(invoiceId).then(h => { setHistory(h); setLoading(false); });
  }, [invoiceId]);

  if (loading) return <div className="wa-history-loading">Loading history…</div>;
  if (!history.length) return (
    <div className="wa-history-empty">
      <Clock size={16} style={{ opacity: 0.4 }} />
      <span>No shares yet</span>
    </div>
  );

  return (
    <div className="wa-history-list">
      {history.slice(0, 5).map(r => (
        <div key={r.id} className="wa-history-item">
          <MessageCircle size={13} style={{ color: "#25D366", flexShrink: 0 }} />
          <div className="wa-history-detail">
            <span className="wa-history-phone">{r.phone_number}</span>
            <span className="wa-history-meta">
              {r.message_type === "payment_reminder" ? "Reminder" : "Invoice"} ·{" "}
              {new Date(r.shared_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
          {r.status === "sent" && <CheckCircle size={12} style={{ color: "#16a34a" }} />}
        </div>
      ))}
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────────
export default function WhatsAppModal({
  invoice,
  companyProfile,
  onClose,
  onGeneratePdf,   // optional — used when invoice preview is already mounted (editor page)
  customers = [],
  companyId = null,
  bankAccounts = [],
  mode = "invoice",
}) {
  const totals = calculateInvoiceTotals(invoice);
  const cur = invoice.currency || "INR";
  const amountFormatted = formatMoney(totals.totalInr, cur);
  const customerName = invoice.buyer?.customerName || invoice.buyer?.companyName || "Customer";
  const invoicePhone = invoice.buyer?.phone || invoice.buyer?.mobile || "";

  const [tab, setTab] = useState(mode);
  const [phone, setPhone] = useState(invoicePhone);
  const [generating, setGenerating] = useState(false);
  const [pdfBlob, setPdfBlob] = useState(null);
  const [pdfName, setPdfName] = useState(null);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);
  const [showHistory, setShowHistory] = useState(false);

  // Hidden invoice preview ref — used to render the invoice DOM for PDF generation
  // when the editor's invoiceRef is not available (e.g. opened from the list page)
  const hiddenPreviewRef = useRef(null);

  const invoiceMessage = buildInvoiceMessage({
    customerName,
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate,
    amount: amountFormatted,
    companyName: companyProfile?.name,
  });

  const reminderMessage = buildReminderMessage({
    customerName,
    invoiceNumber: invoice.invoiceNumber,
    amount: amountFormatted,
    dueDate: invoice.dueDate || "—",
    companyName: companyProfile?.name,
  });

  const [invoiceMsg, setInvoiceMsg] = useState(invoiceMessage);
  const [reminderMsg, setReminderMsg] = useState(reminderMessage);

  const activeMessage = tab === "invoice" ? invoiceMsg : reminderMsg;
  const setActiveMessage = tab === "invoice" ? setInvoiceMsg : setReminderMsg;

  // Generate PDF — tries parent-provided generator first (has live DOM),
  // falls back to the hidden InvoicePreview rendered inside this modal.
  async function generatePdf() {
    if (onGeneratePdf) {
      try {
        return await onGeneratePdf();
      } catch {
        // Fall through to hidden preview
      }
    }
    // Wait a tick to ensure the hidden preview is fully painted
    await new Promise(r => requestAnimationFrame(r));
    await new Promise(r => requestAnimationFrame(r));
    if (!hiddenPreviewRef.current) throw new Error("Preview not ready");
    const { blob } = await buildInvoicePdf(hiddenPreviewRef.current, null);
    if (!blob) throw new Error("PDF generation failed");
    return blob;
  }

  async function handleAutoAttach() {
    if (pdfBlob) { setPdfBlob(null); setPdfName(null); return; }
    setGenerating(true);
    try {
      const blob = await generatePdf();
      const fileName = `${invoice.invoiceNumber || "invoice"}.pdf`;
      setPdfBlob(blob);
      setPdfName(fileName);
      // Auto-download the PDF so user can attach it in WhatsApp
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setToast({ type: "error", message: "Failed to generate PDF. Try again." });
      console.error("[WhatsApp PDF]", err);
    } finally {
      setGenerating(false);
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    const cleanPhone = sanitizePhone(phone);
    if (!cleanPhone) { setToast({ type: "error", message: "Please enter a phone number." }); return; }

    setSending(true);

    try {
      // If PDF is attached, try Web Share API first (works on Android Chrome)
      // This sends both message + file directly into WhatsApp in one step
      if (pdfBlob && tab === "invoice") {
        const file = new File([pdfBlob], pdfName || `${invoice.invoiceNumber || "invoice"}.pdf`, { type: "application/pdf" });
        if (navigator.canShare?.({ files: [file], text: activeMessage })) {
          try {
            await navigator.share({ files: [file], text: activeMessage });
            // Log and close on success
            await shareInvoiceViaWhatsApp({
              invoice, companyProfile, phone,
              message: activeMessage, pdfBlob,
              messageType: tab, companyId,
            });
            setSending(false);
            setToast({ type: "success", message: "Shared successfully!" });
            setTimeout(onClose, 1500);
            return;
          } catch (shareErr) {
            if (shareErr.name !== "AbortError") {
              // Share failed for a non-cancel reason — fall through to fallback
              console.warn("[WebShare] failed, falling back:", shareErr.message);
            } else {
              // User cancelled
              setSending(false);
              return;
            }
          }
        }
      }

      // Desktop fallback: open WhatsApp with text, PDF auto-downloads separately
      const result = await shareInvoiceViaWhatsApp({
        invoice, companyProfile, phone,
        message: activeMessage, pdfBlob,
        messageType: tab, companyId,
      });

      setSending(false);

      if (result.success) {
        if (pdfBlob) {
          setToast({ type: "success", message: "WhatsApp opened. Attach the downloaded PDF in the chat." });
        } else {
          setToast({ type: "success", message: "WhatsApp opened successfully!" });
        }
        setTimeout(onClose, 2500);
      } else {
        setToast({ type: "error", message: result.error || "Failed to open WhatsApp." });
      }
    } catch (err) {
      setSending(false);
      setToast({ type: "error", message: err.message || "Something went wrong." });
    }
  }

  return (
    <div className="wa-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="wa-modal">

        {/* Hidden invoice preview for PDF generation when not in editor */}
        <div style={{
          position: "fixed", top: "-99999px", left: "-99999px",
          width: "794px", pointerEvents: "none", zIndex: -1,
        }}>
          <InvoicePreview
            invoice={invoice}
            companyProfile={companyProfile}
            invoiceRef={hiddenPreviewRef}
            bankAccounts={bankAccounts}
          />
        </div>

        {/* Header */}
        <div className="wa-header">
          <div className="wa-header-left">
            <div className="wa-header-icon">
              <MessageCircle size={18} color="#fff" />
            </div>
            <div>
              <div className="wa-header-title">Share via WhatsApp</div>
              <div className="wa-header-sub">{invoice.invoiceNumber || "Invoice"}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="wa-icon-btn"
              title="Share history"
              onClick={() => setShowHistory(h => !h)}
            >
              <Clock size={15} />
            </button>
            <button type="button" className="wa-icon-btn" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="wa-tabs">
          <button
            type="button"
            className={`wa-tab ${tab === "invoice" ? "active" : ""}`}
            onClick={() => setTab("invoice")}
          >
            <Send size={13} /> Invoice
          </button>
          <button
            type="button"
            className={`wa-tab ${tab === "reminder" ? "active" : ""}`}
            onClick={() => setTab("reminder")}
          >
            <Bell size={13} /> Payment Reminder
          </button>
        </div>

        {/* History panel */}
        {showHistory && (
          <div className="wa-history-panel">
            <div className="wa-history-title">
              <Clock size={13} /> Share History
            </div>
            <ShareHistory invoiceId={invoice.id} />
          </div>
        )}

        <form onSubmit={handleSend} className="wa-form">

          {/* Invoice summary strip */}
          <div className="wa-invoice-strip">
            <div className="wa-strip-item">
              <span className="wa-strip-label">Customer</span>
              <span className="wa-strip-value">{customerName}</span>
            </div>
            <div className="wa-strip-item">
              <span className="wa-strip-label">Amount</span>
              <span className="wa-strip-value wa-strip-amount">{amountFormatted}</span>
            </div>
            {invoice.dueDate && (
              <div className="wa-strip-item">
                <span className="wa-strip-label">Due</span>
                <span className="wa-strip-value">{invoice.dueDate}</span>
              </div>
            )}
          </div>

          {/* Phone */}
          <PhoneField
            value={phone}
            onChange={setPhone}
            customers={customers}
            invoicePhone={invoicePhone}
          />

          {/* Message editor */}
          <div>
            <div className="wa-label">
              Message
              {tab === "reminder" && (
                <span className="wa-badge wa-badge--reminder">Reminder</span>
              )}
            </div>
            <textarea
              className="wa-textarea"
              rows={8}
              value={activeMessage}
              onChange={e => setActiveMessage(e.target.value)}
            />
            <div className="wa-msg-hint">You can edit the message above.</div>
          </div>

          {/* PDF attachment */}
          {tab === "invoice" && (
            <div className="wa-attach-box">
              <div className="wa-attach-label">
                <FileText size={13} />
                Invoice PDF
              </div>
              {pdfBlob ? (
                <>
                  <div className="wa-attached-file">
                    <FileText size={16} style={{ color: "#16a34a" }} />
                    <span className="wa-attached-name">{pdfName} — ready ✓</span>
                    <button type="button" className="wa-icon-btn" title="Re-download" onClick={() => {
                      const url = URL.createObjectURL(pdfBlob);
                      const a = document.createElement("a");
                      a.href = url; a.download = pdfName; a.click();
                      URL.revokeObjectURL(url);
                    }}>
                      <FileText size={13} />
                    </button>
                    <button type="button" className="wa-icon-btn" onClick={() => { setPdfBlob(null); setPdfName(null); }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                  {/* Show different hint based on device capability */}
                  {(() => {
                    const file = new File([pdfBlob], pdfName || "invoice.pdf", { type: "application/pdf" });
                    const canShare = navigator.canShare?.({ files: [file], text: " " });
                    return canShare ? (
                      <p className="wa-attach-note wa-attach-note--success">
                        ✅ Your device supports direct sharing — the PDF will be attached automatically when you tap "Send via WhatsApp".
                      </p>
                    ) : (
                      <p className="wa-attach-note">
                        📎 Desktop browser detected. WhatsApp will open with the message — tap the <strong>paperclip icon</strong> in WhatsApp and attach the downloaded PDF manually.
                        <button
                          type="button"
                          style={{ display: "block", marginTop: 6, fontSize: "0.75rem", color: "#6366f1", background: "none", border: "none", cursor: "pointer", padding: 0, textDecoration: "underline" }}
                          onClick={() => {
                            const url = URL.createObjectURL(pdfBlob);
                            const a = document.createElement("a");
                            a.href = url; a.download = pdfName; a.click();
                            URL.revokeObjectURL(url);
                          }}
                        >
                          Download PDF again
                        </button>
                      </p>
                    );
                  })()}
                </>
              ) : (
                <button
                  type="button"
                  className="wa-attach-btn"
                  onClick={handleAutoAttach}
                  disabled={generating}
                >
                  {generating ? (
                    <><span className="wa-spinner" /> Generating PDF…</>
                  ) : (
                    <><FileText size={13} /> Generate &amp; attach invoice PDF</>
                  )}
                </button>
              )}
            </div>
          )}

          <div className="wa-preview">
            <div className="wa-preview-label">Preview</div>
            <div className="wa-preview-bubble">
              {activeMessage
                .split("\n")
                .map((line, i) => <p key={i} style={{ margin: "2px 0" }}>{line || "\u00A0"}</p>)}
            </div>
          </div>

          {/* Actions */}
          <div className="wa-actions">
            <button
              className="wa-send-btn"
              type="submit"
              disabled={sending || generating}
            >
              {sending ? (
                <><span className="wa-spinner" /> Opening…</>
              ) : (() => {
                if (tab === "reminder") return <><MessageCircle size={15} /> Send Reminder</>;
                if (pdfBlob) {
                  const file = new File([pdfBlob], pdfName || "invoice.pdf", { type: "application/pdf" });
                  const canShare = navigator.canShare?.({ files: [file], text: " " });
                  return canShare
                    ? <><MessageCircle size={15} /> Share with PDF on WhatsApp</>
                    : <><MessageCircle size={15} /> Open WhatsApp (attach PDF manually)</>;
                }
                return <><MessageCircle size={15} /> Send via WhatsApp</>;
              })()}
            </button>
            <button type="button" className="wa-cancel-btn" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>

        {/* Toast */}
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onDismiss={() => setToast(null)}
          />
        )}
      </div>
    </div>
  );
}
