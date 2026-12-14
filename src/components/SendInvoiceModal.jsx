import { useState } from "react";
import { Send, X, ChevronDown } from "lucide-react";

function resolveTemplate(text, vars) {
  return text
    .replace(/\{\{invoiceNumber\}\}/g, vars.invoiceNumber || "")
    .replace(/\{\{buyerName\}\}/g, vars.buyerName || "")
    .replace(/\{\{amount\}\}/g, vars.amount || "")
    .replace(/\{\{invoiceDate\}\}/g, vars.invoiceDate || "")
    .replace(/\{\{companyName\}\}/g, vars.companyName || "");
}

export default function SendInvoiceModal({ invoice, companyProfile, templates, onClose, onSend, loading, feedback }) {
  const vars = {
    invoiceNumber: invoice.invoiceNumber,
    buyerName: invoice.buyer.customerName,
    amount: "",          
    invoiceDate: invoice.invoiceDate,
    companyName: companyProfile.name,
  };

  const [selectedId, setSelectedId] = useState(templates[0]?.id || "__custom__");
  const [to, setTo] = useState(invoice.buyer.email || "");
  const [subject, setSubject] = useState(() => {
    const tpl = templates[0];
    return tpl ? resolveTemplate(tpl.subject, vars) : `Invoice ${invoice.invoiceNumber}`;
  });
  const [body, setBody] = useState(() => {
    const tpl = templates[0];
    return tpl ? resolveTemplate(tpl.body, vars) : "Please find the attached invoice.";
  });

  function applyTemplate(id) {
    setSelectedId(id);
    if (id === "__custom__") return;
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) return;
    setSubject(resolveTemplate(tpl.subject, vars));
    setBody(resolveTemplate(tpl.body, vars));
  }

  function handleSend(e) {
    e.preventDefault();
    onSend({ to, subject, body });
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "var(--surface)", borderRadius: 16, padding: 28, width: "min(100%, 520px)", boxShadow: "0 16px 48px rgba(0,0,0,0.2)", maxHeight: "90vh", overflowY: "auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div>
            <p className="eyebrow">Send Invoice</p>
            <h2 style={{ fontSize: "1.1rem", marginTop: 2 }}>{invoice.invoiceNumber || "Invoice"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSend} style={{ display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Template picker */}
          {templates.length > 0 && (
            <div className="field">
              <span>Email template</span>
              <div style={{ position: "relative" }}>
                <select
                  value={selectedId}
                  onChange={(e) => applyTemplate(e.target.value)}
                  style={{ width: "100%", appearance: "none", paddingRight: 36 }}
                  className="field"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                  <option value="__custom__">Custom (no template)</option>
                </select>
                <ChevronDown size={14} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--muted)" }} />
              </div>
            </div>
          )}

          <label className="field">
            <span>Recipient email</span>
            <input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="client@example.com"
              required
            />
          </label>

          <label className="field">
            <span>Email subject</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Tax Invoice"
              required
            />
          </label>

          <label className="field">
            <span>Email body</span>
            <textarea
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              style={{ fontFamily: "inherit", fontSize: "0.875rem" }}
            />
          </label>

          <div style={{ background: "var(--surface3)", borderRadius: 8, padding: "10px 14px", fontSize: "0.78rem", color: "var(--muted)" }}>
            📎 Invoice PDF will be attached automatically
          </div>

          {feedback && (
            <p style={{ fontSize: "0.85rem", color: feedback.includes("success") || feedback.includes("sent") ? "var(--success)" : "var(--danger)", fontWeight: 500 }}>
              {feedback}
            </p>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button className="primary-button" type="submit" disabled={loading} style={{ flex: 1, justifyContent: "center" }}>
              <Send size={14} /> {loading ? "Sending…" : "Send Invoice"}
            </button>
            <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
