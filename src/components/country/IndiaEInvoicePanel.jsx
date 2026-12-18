// src/components/country/IndiaEInvoicePanel.jsx
// Shows IRN status, generate button, cancel button, and IRN details
// Rendered inside InvoiceEditor for eligible Indian GST invoices.
// Does NOT modify any existing component — parent must render this.

import { useState } from "react";

const API = "/api/india-einvoice";

const STATUS_STYLES = {
  Generated:  { background: "#dcfce7", color: "#16a34a" },
  Cancelled:  { background: "#f3f4f6", color: "#6b7280" },
  Failed:     { background: "#fee2e2", color: "#dc2626" },
  Pending:    { background: "#fef9c3", color: "#ca8a04" },
};

const CANCEL_REASONS = [
  { code: 1, label: "Duplicate" },
  { code: 2, label: "Data Entry Mistake" },
  { code: 3, label: "Order Cancelled" },
  { code: 4, label: "Others" },
];

export default function IndiaEInvoicePanel({ invoice, authToken, onUpdated }) {
  const eInv        = invoice?.eInvoice || {};
  const hasIRN      = Boolean(eInv.irn);
  const isCancelled = eInv.status === "Cancelled";

  const [loading,       setLoading]       = useState(false);
  const [error,         setError]         = useState(null);
  const [showCancel,    setShowCancel]     = useState(false);
  const [cancelReason,  setCancelReason]  = useState(1);
  const [cancelRem,     setCancelRem]     = useState("");

  async function callAPI(path, body) {
    const res = await fetch(`${API}${path}`, {
      method:  "POST",
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${authToken}`,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "Request failed");
    return data;
  }

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    try {
      const data = await callAPI("/generate", { invoiceId: invoice.id });
      onUpdated?.({ ...invoice, eInvoice: data.data });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    setLoading(true);
    setError(null);
    try {
      const data = await callAPI("/cancel", {
        invoiceId:     invoice.id,
        cancelRsnCode: cancelReason,
        cancelRem:     cancelRem || CANCEL_REASONS.find(r => r.code === cancelReason)?.label,
      });
      onUpdated?.({ ...invoice, eInvoice: data.data });
      setShowCancel(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const statusStyle = STATUS_STYLES[eInv.status] || STATUS_STYLES.Pending;

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: "16px 18px", marginTop: 16, background: "#fafafa" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>GST E-Invoice (IRN)</span>
        {hasIRN && (
          <span style={{ ...statusStyle, fontSize: "0.72rem", fontWeight: 700, padding: "2px 10px", borderRadius: 20 }}>
            {eInv.status}
          </span>
        )}
      </div>

      {/* IRN Details */}
      {hasIRN && (
        <div style={{ fontSize: "0.8rem", color: "#374151", marginBottom: 12, display: "grid", gap: 4 }}>
          <div><span style={{ color: "#6b7280" }}>IRN: </span><span style={{ fontFamily: "monospace", wordBreak: "break-all" }}>{eInv.irn}</span></div>
          {eInv.ackNo && <div><span style={{ color: "#6b7280" }}>Ack No: </span>{eInv.ackNo}</div>}
          {eInv.ackDt && <div><span style={{ color: "#6b7280" }}>Ack Date: </span>{eInv.ackDt}</div>}
          {eInv.generatedAt && <div><span style={{ color: "#6b7280" }}>Generated: </span>{new Date(eInv.generatedAt).toLocaleString()}</div>}
          {eInv.cancelledAt && <div><span style={{ color: "#6b7280" }}>Cancelled: </span>{new Date(eInv.cancelledAt).toLocaleString()}</div>}
        </div>
      )}

      {/* Signed QR Code */}
      {eInv.signedQrCode && !isCancelled && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: "0.75rem", color: "#6b7280", marginBottom: 4 }}>Signed QR Code (GST e-Invoice)</div>
          <img
            src={`data:image/png;base64,${eInv.signedQrCode}`}
            alt="GST e-Invoice QR"
            style={{ width: 100, height: 100, border: "1px solid #e5e7eb", borderRadius: 6 }}
            onError={e => { e.target.style.display = "none"; }}
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ background: "#fee2e2", color: "#dc2626", fontSize: "0.8rem", padding: "8px 12px", borderRadius: 6, marginBottom: 10 }}>
          {error}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {!hasIRN && (
          <button
            onClick={handleGenerate}
            disabled={loading}
            style={{ background: "#4f46e5", color: "#fff", border: "none", borderRadius: 7, padding: "7px 16px", fontSize: "0.82rem", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Generating…" : "Generate IRN"}
          </button>
        )}

        {hasIRN && !isCancelled && (
          <button
            onClick={() => setShowCancel(s => !s)}
            disabled={loading}
            style={{ background: "#fff", color: "#dc2626", border: "1px solid #dc2626", borderRadius: 7, padding: "7px 16px", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}
          >
            Cancel IRN
          </button>
        )}

        {hasIRN && !isCancelled && (
          <button
            onClick={handleGenerate}
            disabled={loading}
            style={{ background: "#fff", color: "#4f46e5", border: "1px solid #4f46e5", borderRadius: 7, padding: "7px 16px", fontSize: "0.82rem", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "…" : "Refresh"}
          </button>
        )}
      </div>

      {/* Cancel form */}
      {showCancel && (
        <div style={{ marginTop: 12, padding: "12px", background: "#fff1f2", borderRadius: 8, border: "1px solid #fecaca" }}>
          <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#dc2626", marginBottom: 8 }}>Cancel IRN</div>
          <div style={{ marginBottom: 8 }}>
            <label style={{ fontSize: "0.78rem", color: "#374151" }}>Reason</label>
            <select
              value={cancelReason}
              onChange={e => setCancelReason(Number(e.target.value))}
              style={{ display: "block", width: "100%", marginTop: 4, padding: "6px 8px", borderRadius: 6, border: "1px solid #e5e7eb", fontSize: "0.82rem" }}
            >
              {CANCEL_REASONS.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: 10 }}>
            <label style={{ fontSize: "0.78rem", color: "#374151" }}>Remarks (optional)</label>
            <input
              value={cancelRem}
              onChange={e => setCancelRem(e.target.value)}
              placeholder="Additional remarks…"
              style={{ display: "block", width: "100%", marginTop: 4, padding: "6px 8px", borderRadius: 6, border: "1px solid #e5e7eb", fontSize: "0.82rem", boxSizing: "border-box" }}
            />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={handleCancel}
              disabled={loading}
              style={{ background: "#dc2626", color: "#fff", border: "none", borderRadius: 6, padding: "6px 14px", fontSize: "0.8rem", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer" }}
            >
              {loading ? "Cancelling…" : "Confirm Cancel"}
            </button>
            <button
              onClick={() => setShowCancel(false)}
              style={{ background: "#fff", color: "#374151", border: "1px solid #e5e7eb", borderRadius: 6, padding: "6px 14px", fontSize: "0.8rem", cursor: "pointer" }}
            >
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
