import { useRef, useState } from "react";
import { Upload, FileText, X, Plus, Trash2, CheckCircle, Sparkles, AlertCircle, Loader } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { defaultInvoice } from "../data/defaults";
import { INDIAN_STATES } from "../data/indianStates";

pdfjsLib.GlobalWorkerOptions.workerSrc = PdfWorker;

async function pdfToBase64Image(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2.5 });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.92).split(",")[1];
}

async function imageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function emptyInvoice() {
  return {
    id: "INV-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
    invoiceNumber: "",
    invoiceDate: "",
    dueDate: "",
    currency: "INR",
    gstRate: 0,
    taxType: "INTER_STATE",
    placeOfSupply: "",
    placeOfSupplyCode: "",
    poNumber: "",
    buyer: { customerName: "", companyName: "", addressLine1: "", phone: "", email: "", taxId: "", country: "" },
    consignee: { ...defaultInvoice.consignee },
    items: [{ id: "item-" + crypto.randomUUID(), description: "", details: "", sac: "", hsn: "", quantity: 1, unit: "Service", rateInr: 0 }],
    declaration: defaultInvoice.declaration,
    showQr: false,
    serviceId: null,
    serviceName: null,
    isImported: true,
  };
}

function mergeExtracted(extracted) {
  const base = emptyInvoice();
  return {
    ...base,
    invoiceNumber: extracted.invoiceNumber || "",
    invoiceDate: extracted.invoiceDate || "",
    dueDate: extracted.dueDate || "",
    currency: ["INR", "USD", "EUR"].includes(extracted.currency) ? extracted.currency : "INR",
    gstRate: Number(extracted.gstRate) || 0,
    taxType: extracted.taxType === "INTRA_STATE" ? "INTRA_STATE" : "INTER_STATE",
    placeOfSupply: extracted.placeOfSupply || "",
    placeOfSupplyCode: extracted.placeOfSupplyCode || "",
    poNumber: extracted.poNumber || "",
    declaration: extracted.declaration || base.declaration,
    buyer: {
      customerName: extracted.buyer?.customerName || "",
      companyName: extracted.buyer?.companyName || "",
      addressLine1: extracted.buyer?.addressLine1 || "",
      phone: extracted.buyer?.phone || "",
      email: extracted.buyer?.email || "",
      taxId: extracted.buyer?.taxId || "",
      country: extracted.buyer?.country || "",
    },
    consignee: { ...base.consignee },
    items:
      Array.isArray(extracted.items) && extracted.items.length > 0
        ? extracted.items.map((it) => ({
            id: "item-" + crypto.randomUUID(),
            description: it.description || "",
            details: it.details || "",
            sac: it.sac || it.hsnSac || "",
            hsn: it.hsn || "",
            quantity: Number(it.quantity) || 1,
            unit: it.unit || "Service",
            rateInr: Number(it.rateInr) || 0,
          }))
        : base.items,
  };
}

export default function ImportInvoicePage({ onSave, onMenuToggle }) {
  const [file, setFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState("");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef(null);

  function handleFile(f) {
    if (!f) return;
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFile(f);
    setFilePreviewUrl(URL.createObjectURL(f));
    setForm(null);
    setExtractError("");
    setSaved(false);
  }

  function clearFile() {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFile(null);
    setFilePreviewUrl(null);
    setForm(null);
    setExtractError("");
    setSaved(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleExtract() {
    if (!file) return;
    setExtracting(true);
    setExtractError("");
    try {
      let base64, mimeType;
      if (file.type === "application/pdf") {
        base64 = await pdfToBase64Image(file);
        mimeType = "image/jpeg";
      } else {
        base64 = await imageToBase64(file);
        mimeType = file.type || "image/jpeg";
      }
      const res = await fetch("/api/extract-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Extraction failed.");
      setForm(mergeExtracted(data.data));
    } catch (err) {
      setExtractError(err.message || "Could not extract invoice data.");
    } finally {
      setExtracting(false);
    }
  }

  function setField(field, value) { setForm((p) => ({ ...p, [field]: value })); }
  function setBuyer(field, value) { setForm((p) => ({ ...p, buyer: { ...p.buyer, [field]: value } })); }
  function setItem(id, field, value) {
    setForm((p) => ({ ...p, items: p.items.map((it) => (it.id === id ? { ...it, [field]: value } : it)) }));
  }
  function addItem() {
    setForm((p) => ({
      ...p,
      items: [...p.items, { id: "item-" + crypto.randomUUID(), description: "", details: "", sac: "", hsn: "", quantity: 1, unit: "Service", rateInr: 0 }],
    }));
  }
  function removeItem(id) { setForm((p) => ({ ...p, items: p.items.filter((it) => it.id !== id) })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.invoiceNumber.trim()) { alert("Invoice number is required."); return; }
    setSaving(true);
    try {
      await onSave({ ...form, savedAt: new Date().toISOString() });
      setSaved(true);
      setTimeout(() => { setSaved(false); clearFile(); }, 3000);
    } catch (err) {
      alert(err.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  const isPdf = file?.type === "application/pdf";

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Import Invoice</div>
            <div className="topbar-subtitle">Upload an old invoice - AI will read and extract all details automatically</div>
          </div>
        </div>
      </div>

      <div className="page-body">
        <div className="settings-page" style={{ maxWidth: 860 }}>

          <section className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Step 1</p>
                <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Upload size={16} /> Upload Invoice
                </h2>
              </div>
            </div>

            {!file ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: "2px dashed var(--border-strong)",
                  borderRadius: "var(--radius)",
                  padding: "40px 24px",
                  textAlign: "center",
                  cursor: "pointer",
                  background: "var(--surface2)",
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--accent)")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border-strong)")}
              >
                <FileText size={40} strokeWidth={1} style={{ color: "var(--muted-light)", marginBottom: 12 }} />
                <p style={{ fontWeight: 600, color: "var(--text2)", marginBottom: 4 }}>Drag &amp; drop your invoice here</p>
                <p style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: 16 }}>PDF or image (JPG, PNG)</p>
                <button type="button" className="secondary-button">Browse file</button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  style={{ display: "none" }}
                  onChange={(e) => handleFile(e.target.files[0])}
                />
              </div>
            ) : (
              <div>
                <div style={{
                  display: "flex", alignItems: "center", gap: 10, marginBottom: 14,
                  padding: "10px 14px", background: "var(--surface2)",
                  borderRadius: "var(--radius)", border: "1px solid var(--border)",
                }}>
                  <FileText size={18} style={{ color: "var(--accent)", flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: "0.85rem", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {file.name}
                  </span>
                  <button type="button" className="ghost-button" onClick={clearFile} style={{ padding: "2px 6px" }}>
                    <X size={15} />
                  </button>
                </div>

                {isPdf ? (
                  <iframe
                    src={filePreviewUrl}
                    title="Invoice preview"
                    style={{ width: "100%", height: 420, border: "1px solid var(--border)", borderRadius: "var(--radius)", marginBottom: 16 }}
                  />
                ) : (
                  <img
                    src={filePreviewUrl}
                    alt="Invoice preview"
                    style={{ maxWidth: "100%", maxHeight: 420, borderRadius: "var(--radius)", border: "1px solid var(--border)", display: "block", marginBottom: 16 }}
                  />
                )}

                {!form && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={handleExtract}
                    disabled={extracting}
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    {extracting ? (
                      <><Loader size={15} className="spin" /> Reading invoice with AI...</>
                    ) : (
                      <><Sparkles size={15} /> Extract with AI</>
                    )}
                  </button>
                )}

                {extractError && (
                  <div style={{
                    display: "flex", alignItems: "center", gap: 8, marginTop: 12,
                    padding: "10px 14px", background: "var(--danger-soft)",
                    borderRadius: "var(--radius)", color: "#dc2626", fontSize: "0.85rem",
                  }}>
                    <AlertCircle size={15} />
                    {extractError}
                    <button type="button" className="ghost-button" onClick={handleExtract} style={{ marginLeft: "auto", fontSize: "0.8rem" }}>
                      Retry
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {form && (
            <form onSubmit={handleSubmit}>
              <div style={{
                display: "flex", alignItems: "center", gap: 10, marginBottom: 4,
                padding: "12px 16px", background: "#f0fdf4", border: "1px solid #bbf7d0",
                borderRadius: "var(--radius)", color: "#15803d", fontSize: "0.85rem", fontWeight: 500,
              }}>
                <CheckCircle size={16} />
                AI extracted the invoice data below. Review and edit if needed, then save.
              </div>

              <section className="panel" style={{ marginTop: 16 }}>
                <div className="panel-header">
                  <div>
                    <p className="eyebrow">Step 2 - Review</p>
                    <h2>Invoice Details</h2>
                  </div>
                </div>
                <div className="field-grid">
                  <label className="field">
                    <span>Invoice Number *</span>
                    <input value={form.invoiceNumber} onChange={(e) => setField("invoiceNumber", e.target.value)} required />
                  </label>
                  <label className="field">
                    <span>Invoice Date</span>
                    <input type="date" value={form.invoiceDate} onChange={(e) => setField("invoiceDate", e.target.value)} />
                  </label>
                  <label className="field">
                    <span>Due Date</span>
                    <input type="date" value={form.dueDate} onChange={(e) => setField("dueDate", e.target.value)} />
                  </label>
                  <label className="field">
                    <span>Currency</span>
                    <select value={form.currency} onChange={(e) => setField("currency", e.target.value)}>
                      <option value="INR">INR</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>GST Rate (%)</span>
                    <input type="number" value={form.gstRate} min={0} max={28} onChange={(e) => setField("gstRate", Number(e.target.value))} />
                  </label>
                  <label className="field">
                    <span>Tax Type</span>
                    <select value={form.taxType} onChange={(e) => setField("taxType", e.target.value)}>
                      <option value="INTER_STATE">Inter-State (IGST)</option>
                      <option value="INTRA_STATE">Intra-State (CGST+SGST)</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Place of Supply</span>
                    <select
                      value={form.placeOfSupplyCode}
                      onChange={(e) => {
                        const s = INDIAN_STATES.find((x) => x.code === e.target.value);
                        setField("placeOfSupplyCode", e.target.value);
                        setField("placeOfSupply", s?.name || "");
                      }}
                    >
                      <option value="">-- Select state --</option>
                      {INDIAN_STATES.map((s) => (
                        <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>PO Number</span>
                    <input value={form.poNumber} onChange={(e) => setField("poNumber", e.target.value)} placeholder="Optional" />
                  </label>
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div><h2>Buyer / Client</h2></div>
                </div>
                <div className="field-grid">
                  <label className="field">
                    <span>Customer / Contact Name</span>
                    <input value={form.buyer.customerName} onChange={(e) => setBuyer("customerName", e.target.value)} />
                  </label>
                  <label className="field">
                    <span>Company Name</span>
                    <input value={form.buyer.companyName} onChange={(e) => setBuyer("companyName", e.target.value)} />
                  </label>
                  <label className="field field-span-2">
                    <span>Address</span>
                    <input value={form.buyer.addressLine1} onChange={(e) => setBuyer("addressLine1", e.target.value)} />
                  </label>
                  <label className="field">
                    <span>Country</span>
                    <input value={form.buyer.country} onChange={(e) => setBuyer("country", e.target.value)} />
                  </label>
                  <label className="field">
                    <span>Email</span>
                    <input type="email" value={form.buyer.email} onChange={(e) => setBuyer("email", e.target.value)} />
                  </label>
                  <label className="field">
                    <span>Phone</span>
                    <input value={form.buyer.phone} onChange={(e) => setBuyer("phone", e.target.value)} />
                  </label>
                  <label className="field">
                    <span>GSTIN / Tax ID</span>
                    <input value={form.buyer.taxId} onChange={(e) => setBuyer("taxId", e.target.value)} />
                  </label>
                </div>
              </section>

              <section className="panel">
                <div className="panel-header" style={{ justifyContent: "space-between" }}>
                  <div><h2>Line Items</h2></div>
                  <button type="button" className="secondary-button" style={{ alignSelf: "center" }} onClick={addItem}>
                    <Plus size={14} /> Add Item
                  </button>
                </div>
                <div className="table-responsive">
                  <table className="invoice-list-table">
                    <thead>
                      <tr>
                        <th style={{ minWidth: 200 }}>Description</th>
                        <th style={{ minWidth: 90 }}>SAC</th>
                        <th style={{ minWidth: 90 }}>HSN</th>
                        <th style={{ minWidth: 70 }}>Qty</th>
                        <th style={{ minWidth: 90 }}>Unit</th>
                        <th style={{ minWidth: 120 }}>Rate (INR)</th>
                        <th style={{ width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.items.map((item) => (
                        <tr key={item.id}>
                          <td><input style={{ width: "100%" }} value={item.description} onChange={(e) => setItem(item.id, "description", e.target.value)} /></td>
                          <td><input style={{ width: "100%" }} value={item.sac || ""} onChange={(e) => setItem(item.id, "sac", e.target.value)} /></td>
                          <td><input style={{ width: "100%" }} value={item.hsn || ""} onChange={(e) => setItem(item.id, "hsn", e.target.value)} /></td>
                          <td><input type="number" style={{ width: "100%" }} value={item.quantity} min={1} onChange={(e) => setItem(item.id, "quantity", Number(e.target.value))} /></td>
                          <td><input style={{ width: "100%" }} value={item.unit} onChange={(e) => setItem(item.id, "unit", e.target.value)} /></td>
                          <td><input type="number" style={{ width: "100%" }} value={item.rateInr} min={0} onChange={(e) => setItem(item.id, "rateInr", Number(e.target.value))} /></td>
                          <td>
                            {form.items.length > 1 && (
                              <button type="button" className="table-link table-link-danger" onClick={() => removeItem(item.id)}>
                                <Trash2 size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="settings-footer">
                {saved && (
                  <span className="settings-feedback" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <CheckCircle size={15} /> Invoice imported and saved to dashboard.
                  </span>
                )}
                <button type="submit" className="primary-button" disabled={saving || saved}>
                  {saving ? "Saving..." : saved ? "Saved!" : "Confirm & Save to Dashboard"}
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </>
  );
}
