import { useRef } from "react";
import { X, Download, CheckCircle } from "lucide-react";
import { buildInvoicePdf, calculateInvoiceTotals, formatMoney } from "../utils/invoice";

export default function ReceiptModal({ invoice, companyProfile, onClose }) {
  const receiptRef = useRef(null);

  const totals = calculateInvoiceTotals(invoice);
  const currency = invoice.currency || "INR";
  const amountPaid = formatMoney(totals.totalInr, currency);
  const receiptDate = new Date().toLocaleDateString("en-IN", {
    day: "2-digit", month: "long", year: "numeric",
  });

  async function handleDownload() {
    if (!receiptRef.current) return;
    const fileName = `Receipt-${invoice.invoiceNumber || "receipt"}.pdf`;
    await buildInvoicePdf(receiptRef.current, fileName);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: 480, padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", maxHeight: "90vh" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #e5e7eb", flexShrink: 0 }}>
          <span style={{ fontWeight: 600, fontSize: 15 }}>Payment Receipt</span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}>
            <X size={18} />
          </button>
        </div>

        {/* Receipt preview */}
        <div style={{ padding: "24px 20px", overflowY: "auto", flex: 1 }}>
          <div
            ref={receiptRef}
            style={{
              background: "#fff",
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: "36px 32px",
              textAlign: "center",
              fontFamily: "'Segoe UI', sans-serif",
            }}
          >
            {/* Logo */}
            {companyProfile?.logo ? (
              <img
                src={companyProfile.logo}
                alt="Company Logo"
                style={{ maxHeight: 64, maxWidth: 180, objectFit: "contain", marginBottom: 20 }}
              />
            ) : (
              <div style={{ fontSize: 20, fontWeight: 700, color: "#111827", marginBottom: 20 }}>
                {companyProfile?.name || "Your Company"}
              </div>
            )}

            {/* Green check */}
            <div style={{ marginBottom: 12 }}>
              <CheckCircle size={48} color="#16a34a" strokeWidth={1.5} />
            </div>

            <div style={{ fontSize: 22, fontWeight: 700, color: "#111827", marginBottom: 4 }}>
              Payment Received
            </div>
            <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 28 }}>
              Transaction completed successfully
            </div>

            {/* Amount */}
            <div style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: 10,
              padding: "18px 24px",
              marginBottom: 24,
            }}>
              <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Amount Paid
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, color: "#15803d" }}>
                {amountPaid}
              </div>
            </div>

            {/* Details */}
            <div style={{ textAlign: "left", fontSize: 13, color: "#374151" }}>
              {[
                ["Invoice No.", invoice.invoiceNumber || "—"],
                ["Client", invoice.buyer?.companyName || invoice.buyer?.customerName || "—"],
                ["Payment Mode", invoice.paymentMode || "—"],
                ["Date", receiptDate],
              ].map(([label, value]) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f3f4f6" }}>
                  <span style={{ color: "#9ca3af" }}>{label}</span>
                  <span style={{ fontWeight: 500 }}>{value}</span>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div style={{ marginTop: 24, fontSize: 11, color: "#9ca3af" }}>
              {companyProfile?.name || ""}{companyProfile?.gstin ? ` · GSTIN: ${companyProfile.gstin}` : ""}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 10, padding: "12px 20px 20px", justifyContent: "flex-end", borderTop: "1px solid #e5e7eb", flexShrink: 0, background: "#fff" }}>
          <button className="secondary-button" onClick={onClose}>Close</button>
          <button className="primary-button" onClick={handleDownload}>
            <Download size={14} style={{ marginRight: 6 }} />
            Download Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
