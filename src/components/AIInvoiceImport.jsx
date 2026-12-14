// src/components/AIInvoiceImport.jsx
import { useState, useRef } from "react";
import { Upload, CheckCircle, AlertCircle, X, Loader } from "lucide-react";
import { supabase } from "../utils/supabaseClient";

function Field({ label, value, onChange }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <label style={{ fontSize: "0.75rem", color: "var(--muted)", display: "block", marginBottom: 3 }}>{label}</label>
      <input
        className="field-input"
        style={{ fontSize: "0.85rem" }}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>{title}</div>
      {children}
    </div>
  );
}

export default function AIInvoiceImport({ onApply, onCancel }) {
  const [stage, setStage] = useState("upload");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState("");
  const [extracted, setExtracted] = useState(null);
  const fileRef = useRef(null);

  async function processFile(file) {
    if (!file) return;
    const allowed = ["application/pdf", "image/png", "image/jpeg"];
    if (!allowed.includes(file.type)) {
      setError("Unsupported file. Please upload a PDF, PNG, or JPG.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File too large. Maximum size is 10 MB.");
      return;
    }

    setFileName(file.name);
    setError("");
    setStage("processing");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Session expired. Please log in again.");

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/invoices/ai-extract", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Extraction failed.");

      setExtracted(json.data);
      setStage("review");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setStage("upload");
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    processFile(e.dataTransfer.files[0]);
  }

  function updateField(path, value) {
    setExtracted((prev) => {
      const next = { ...prev };
      const parts = path.split(".");
      if (parts.length === 1) {
        next[parts[0]] = value;
      } else if (parts.length === 2) {
        next[parts[0]] = { ...next[parts[0]], [parts[1]]: value };
      } else if (parts.length === 3) {
        const arr = [...(next[parts[0]] || [])];
        arr[Number(parts[1])] = { ...arr[Number(parts[1])], [parts[2]]: value };
        next[parts[0]] = arr;
      }
      return next;
    });
  }

  function handleApply() {
    if (!extracted) return;
    onApply({
      // Invoice Details
      invoiceType:              extracted.invoiceType || "standard",
      invoiceTitle:             extracted.invoiceTitle || "",
      invoiceSubtitle:          extracted.invoiceSubtitle || "",
      invoiceNumber:            extracted.invoiceNumber || "",
      invoiceDate:              extracted.invoiceDate || "",
      dueDate:                  extracted.dueDate || "",
      referenceNumber:          extracted.referenceNumber || "",
      deliveryNote:             extracted.deliveryNote || "",
      ewayBillNumber:           extracted.ewayBillNumber || "",
      state:                    extracted.state || "",
      gstCode:                  extracted.gstCode || "",
      currency:                 extracted.currency || "INR",
      gstRate:                  extracted.gstRate ?? 18,
      taxType:                  extracted.taxType || "INTER_STATE",
      placeOfSupply:            extracted.placeOfSupply || "",
      placeOfSupplyCode:        extracted.placeOfSupplyCode || "",
      country:                  extracted.country || "India",
      poNumber:                 extracted.poNumber || "",
      notes:                    extracted.notes || "",
      declaration:              extracted.declaration || "",
      // Charges
      additionalCharges:        extracted.additionalCharges || 0,
      additionalChargesLabel:   extracted.additionalChargesLabel || "",
      roundOff:                 extracted.roundOff || 0,
      // Payment
      paymentTerms:             extracted.paymentTerms || "",
      paymentMode:              extracted.paymentMode || "",
      paymentStatus:            extracted.paymentStatus || "Unpaid",
      // Buyer
      buyer: {
        customerName:   extracted.buyer?.customerName || "",
        companyName:    extracted.buyer?.companyName || "",
        companyRegId:   extracted.buyer?.companyRegId || "",
        cin:            extracted.buyer?.cin || "",
        addressLine1:   extracted.buyer?.addressLine1 || "",
        addressLine2:   extracted.buyer?.addressLine2 || "",
        city:           extracted.buyer?.city || "",
        state:          extracted.buyer?.state || "",
        stateCode:      extracted.buyer?.stateCode || "",
        country:        extracted.buyer?.country || "",
        gstin:          extracted.buyer?.gstin || "",
        contactPerson:  extracted.buyer?.contactPerson || "",
        phone:          extracted.buyer?.phone || "",
        mobile:         extracted.buyer?.mobile || "",
        email:          extracted.buyer?.email || "",
      },
      // Consignee
      consignee: extracted.consignee?.sameAsBuyer
        ? { sameAsBuyer: true }
        : {
            sameAsBuyer:  false,
            customerName: extracted.consignee?.customerName || "",
            companyName:  extracted.consignee?.companyName || "",
            addressLine1: extracted.consignee?.addressLine1 || "",
            state:        extracted.consignee?.state || "",
            stateCode:    extracted.consignee?.stateCode || "",
            country:      extracted.consignee?.country || "",
            gstin:        extracted.consignee?.gstin || "",
            mobile:       extracted.consignee?.mobile || "",
          },
      // Items
      items: Array.isArray(extracted.items) && extracted.items.length > 0
        ? extracted.items
        : [{ id: `item-${Date.now()}`, description: "", details: "", sac: "", hsn: "", quantity: 1, unit: "Service", rateInr: 0, discount: 0 }],
    });
  }

  // ── Upload screen ──────────────────────────────────────────────
  if (stage === "upload") {
    return (
      <div style={{ padding: "32px 28px", maxWidth: 480, margin: "0 auto" }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: "1.1rem" }}>Import Invoice with AI</h2>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
            Upload an existing invoice PDF or image. AI will extract the details and fill the form automatically.
          </p>
        </div>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? "var(--accent)" : "var(--border)"}`,
            borderRadius: 12, padding: "40px 24px", textAlign: "center",
            cursor: "pointer", background: dragOver ? "var(--surface2)" : "var(--surface1)",
            transition: "all 0.15s", marginBottom: 16,
          }}
        >
          <Upload size={32} style={{ color: "var(--accent)", marginBottom: 12 }} />
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Drag & drop or click to browse</div>
          <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>PDF, PNG, JPG — max 10 MB</div>
          <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg" style={{ display: "none" }}
            onChange={(e) => processFile(e.target.files[0])} />
        </div>
        {error && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#dc2626", fontSize: "0.85rem", marginBottom: 12 }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}
        <button className="secondary-button" style={{ width: "100%" }} type="button" onClick={onCancel}>Cancel</button>
      </div>
    );
  }

  // ── Processing screen ──────────────────────────────────────────
  if (stage === "processing") {
    return (
      <div style={{ padding: "48px 28px", textAlign: "center", maxWidth: 480, margin: "0 auto" }}>
        <Loader size={36} style={{ color: "var(--accent)", animation: "spin 1s linear infinite", marginBottom: 16 }} />
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Extracting invoice data…</div>
        <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{fileName}</div>
        <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: 8 }}>This may take 10–20 seconds</div>
      </div>
    );
  }

  // ── Review screen ──────────────────────────────────────────────
  return (
    <div style={{ maxHeight: "80vh", overflowY: "auto", padding: "24px 28px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: "1.05rem" }}>Review Extracted Data</h2>
          <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Edit any field before applying to the invoice form.</div>
        </div>
        <button type="button" onClick={onCancel} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)" }}>
          <X size={18} />
        </button>
      </div>

      {/* Invoice Details */}
      <Section title="Invoice Details">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
          <Field label="Invoice Type" value={extracted?.invoiceType} onChange={(v) => updateField("invoiceType", v)} />
          <Field label="Invoice Title" value={extracted?.invoiceTitle} onChange={(v) => updateField("invoiceTitle", v)} />
          <Field label="Invoice Subtitle" value={extracted?.invoiceSubtitle} onChange={(v) => updateField("invoiceSubtitle", v)} />
          <Field label="Invoice Number" value={extracted?.invoiceNumber} onChange={(v) => updateField("invoiceNumber", v)} />
          <Field label="Invoice Date" value={extracted?.invoiceDate} onChange={(v) => updateField("invoiceDate", v)} />
          <Field label="Due Date" value={extracted?.dueDate} onChange={(v) => updateField("dueDate", v)} />
          <Field label="Reference Number" value={extracted?.referenceNumber} onChange={(v) => updateField("referenceNumber", v)} />
          <Field label="Delivery Note" value={extracted?.deliveryNote} onChange={(v) => updateField("deliveryNote", v)} />
          <Field label="E-way Bill No." value={extracted?.ewayBillNumber} onChange={(v) => updateField("ewayBillNumber", v)} />
          <Field label="State" value={extracted?.state} onChange={(v) => updateField("state", v)} />
          <Field label="GST Code" value={extracted?.gstCode} onChange={(v) => updateField("gstCode", v)} />
          <Field label="Currency" value={extracted?.currency} onChange={(v) => updateField("currency", v)} />
          <Field label="GST Rate (%)" value={extracted?.gstRate} onChange={(v) => updateField("gstRate", v)} />
          <Field label="Tax Mode" value={extracted?.taxType} onChange={(v) => updateField("taxType", v)} />
          <Field label="Place of Supply" value={extracted?.placeOfSupply} onChange={(v) => updateField("placeOfSupply", v)} />
          <Field label="Place of Supply Code" value={extracted?.placeOfSupplyCode} onChange={(v) => updateField("placeOfSupplyCode", v)} />
          <Field label="Country" value={extracted?.country} onChange={(v) => updateField("country", v)} />
          <Field label="PO Number" value={extracted?.poNumber} onChange={(v) => updateField("poNumber", v)} />
        </div>
      </Section>

      {/* Buyer */}
      <Section title="Bill To (Buyer)">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
          <Field label="Customer Name" value={extracted?.buyer?.customerName} onChange={(v) => updateField("buyer.customerName", v)} />
          <Field label="Company Name" value={extracted?.buyer?.companyName} onChange={(v) => updateField("buyer.companyName", v)} />
          <Field label="Company Reg. ID" value={extracted?.buyer?.companyRegId} onChange={(v) => updateField("buyer.companyRegId", v)} />
          <Field label="CIN / Reg. No." value={extracted?.buyer?.cin} onChange={(v) => updateField("buyer.cin", v)} />
          <Field label="Address Line 1" value={extracted?.buyer?.addressLine1} onChange={(v) => updateField("buyer.addressLine1", v)} />
          <Field label="Address Line 2" value={extracted?.buyer?.addressLine2} onChange={(v) => updateField("buyer.addressLine2", v)} />
          <Field label="City" value={extracted?.buyer?.city} onChange={(v) => updateField("buyer.city", v)} />
          <Field label="State" value={extracted?.buyer?.state} onChange={(v) => updateField("buyer.state", v)} />
          <Field label="State Code" value={extracted?.buyer?.stateCode} onChange={(v) => updateField("buyer.stateCode", v)} />
          <Field label="Country" value={extracted?.buyer?.country} onChange={(v) => updateField("buyer.country", v)} />
          <Field label="GSTIN / TAX ID" value={extracted?.buyer?.gstin} onChange={(v) => updateField("buyer.gstin", v)} />
          <Field label="Contact Person" value={extracted?.buyer?.contactPerson} onChange={(v) => updateField("buyer.contactPerson", v)} />
          <Field label="Phone" value={extracted?.buyer?.phone} onChange={(v) => updateField("buyer.phone", v)} />
          <Field label="Mobile" value={extracted?.buyer?.mobile} onChange={(v) => updateField("buyer.mobile", v)} />
          <Field label="Email" value={extracted?.buyer?.email} onChange={(v) => updateField("buyer.email", v)} />
        </div>
      </Section>

      {/* Consignee */}
      <Section title="Ship To (Consignee)">
        <div style={{ marginBottom: 10 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", cursor: "pointer" }}>
            <input type="checkbox" checked={extracted?.consignee?.sameAsBuyer ?? true}
              onChange={(e) => updateField("consignee.sameAsBuyer", e.target.checked)} />
            Same as Buyer
          </label>
        </div>
        {!extracted?.consignee?.sameAsBuyer && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
            <Field label="Customer Name" value={extracted?.consignee?.customerName} onChange={(v) => updateField("consignee.customerName", v)} />
            <Field label="Company Name" value={extracted?.consignee?.companyName} onChange={(v) => updateField("consignee.companyName", v)} />
            <Field label="Address" value={extracted?.consignee?.addressLine1} onChange={(v) => updateField("consignee.addressLine1", v)} />
            <Field label="State" value={extracted?.consignee?.state} onChange={(v) => updateField("consignee.state", v)} />
            <Field label="State Code" value={extracted?.consignee?.stateCode} onChange={(v) => updateField("consignee.stateCode", v)} />
            <Field label="Country" value={extracted?.consignee?.country} onChange={(v) => updateField("consignee.country", v)} />
            <Field label="GSTIN / TAX ID" value={extracted?.consignee?.gstin} onChange={(v) => updateField("consignee.gstin", v)} />
            <Field label="Mobile" value={extracted?.consignee?.mobile} onChange={(v) => updateField("consignee.mobile", v)} />
          </div>
        )}
      </Section>

      {/* Line Items */}
      <Section title={`Line Items (${extracted?.items?.length || 0})`}>
        {(extracted?.items || []).map((item, i) => (
          <div key={item.id || i} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
            <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginBottom: 8 }}>Item {i + 1}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
              <Field label="Description" value={item.description} onChange={(v) => updateField(`items.${i}.description`, v)} />
              <Field label="Details" value={item.details} onChange={(v) => updateField(`items.${i}.details`, v)} />
              <Field label="SAC Code" value={item.sac} onChange={(v) => updateField(`items.${i}.sac`, v)} />
              <Field label="HSN Code" value={item.hsn} onChange={(v) => updateField(`items.${i}.hsn`, v)} />
              <Field label="Unit" value={item.unit} onChange={(v) => updateField(`items.${i}.unit`, v)} />
              <Field label="Quantity" value={item.quantity} onChange={(v) => updateField(`items.${i}.quantity`, v)} />
              <Field label="Rate" value={item.rateInr} onChange={(v) => updateField(`items.${i}.rateInr`, v)} />
              <Field label="Discount %" value={item.discount} onChange={(v) => updateField(`items.${i}.discount`, v)} />
            </div>
          </div>
        ))}
      </Section>

      {/* Charges & Payment */}
      <Section title="Charges & Payment">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
          <Field label="Additional Charges Label" value={extracted?.additionalChargesLabel} onChange={(v) => updateField("additionalChargesLabel", v)} />
          <Field label="Additional Charges" value={extracted?.additionalCharges} onChange={(v) => updateField("additionalCharges", v)} />
          <Field label="Round Off" value={extracted?.roundOff} onChange={(v) => updateField("roundOff", v)} />
          <Field label="Payment Terms" value={extracted?.paymentTerms} onChange={(v) => updateField("paymentTerms", v)} />
          <Field label="Payment Mode" value={extracted?.paymentMode} onChange={(v) => updateField("paymentMode", v)} />
          <Field label="Payment Status" value={extracted?.paymentStatus} onChange={(v) => updateField("paymentStatus", v)} />
        </div>
      </Section>

      {/* Notes */}
      <Section title="Notes & Declaration">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
          <Field label="Notes / Remarks" value={extracted?.notes} onChange={(v) => updateField("notes", v)} />
          <Field label="Declaration" value={extracted?.declaration} onChange={(v) => updateField("declaration", v)} />
        </div>
      </Section>

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
        <button className="secondary-button" type="button" onClick={onCancel} style={{ flex: 1 }}>Cancel</button>
        <button className="primary-button" type="button" onClick={handleApply}
          style={{ flex: 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <CheckCircle size={15} /> Apply to Invoice Builder
        </button>
      </div>
    </div>
  );
}
