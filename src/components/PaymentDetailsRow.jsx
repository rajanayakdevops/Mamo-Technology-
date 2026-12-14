// Payment details strip printed at the bottom of an invoice (above notes).
// Used by InvoicePreview and CombinedPdfModal, which pass their own cell style.
import { formatPaymentMethod } from "../utils/paymentDetails";

const sep = <span style={{ color: "#bbb", margin: "0 8px" }}>|</span>;

export default function PaymentDetailsRow({ details, tdStyle }) {
  if (!details) return null;
  const { paymentId, bankRrn, method, upiId } = details;
  const parts = [];
  if (paymentId) parts.push(<span key="id"><b>Payment ID:</b> <span style={{ fontFamily: "monospace" }}>{paymentId}</span></span>);
  if (bankRrn) parts.push(<span key="rrn"><b>Bank RRN:</b> <span style={{ fontFamily: "monospace" }}>{bankRrn}</span></span>);
  if (method || upiId) {
    parts.push(
      <span key="method">
        <b>Payment Method:</b>{" "}
        {method && (
          <span style={{
            display: "inline-block", padding: "0 6px", borderRadius: 3, fontSize: 9, fontWeight: 700,
            background: "#eef2ff", color: "#4338ca", border: "1px solid #c7d2fe", lineHeight: "14px",
          }}>
            {formatPaymentMethod(method)}
          </span>
        )}
        {upiId && <span style={{ marginLeft: 5 }}>{upiId}</span>}
      </span>
    );
  }
  if (!parts.length) return null;

  return (
    <tr><td style={{ ...tdStyle, padding: "7px 12px", fontSize: 10, lineHeight: 1.7 }}>
      <b>Payment Details: </b>
      {parts.map((p, i) => <span key={i}>{i > 0 && sep}{p}</span>)}
    </td></tr>
  );
}
