import { useState, useRef, useCallback } from "react";
import { convertCurrencyToInr, convertInrToCurrency, formatMoney, getCurrencyConfig } from "../utils/invoice";
import { currencyOptions, UNIT_OPTIONS, PAYMENT_MODES, INVOICE_TYPES } from "../data/defaults";
import SAC_CODES from "../data/sacCodes.json";
import { INDIAN_STATES, extractStateCodeFromGST, getStateByCode } from "../data/indianStates";
import { determineTaxType, validatePONumber } from "../utils/gst";
import COUNTRY_LIST from "../data/countryCodes.json";
import { supabase } from "../utils/supabaseClient";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import IndiaEInvoicePanel from "./country/IndiaEInvoicePanel";

// ── Customer search/select dropdown ─────────────────────────────
function CustomerSelector({ customers = [], onSelect }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = query.length >= 1
    ? customers.filter((c) => {
        const q = query.toLowerCase();
        return [c.customer_name, c.company_name, c.gstin, c.email]
          .filter(Boolean).join(" ").toLowerCase().includes(q);
      }).slice(0, 10)
    : customers.slice(0, 10);

  function select(c) {
    onSelect(c);
    setQuery("");
    setOpen(false);
  }

  return (
    <div style={{ position: "relative" }}>
      <input
        value={query}
        placeholder="Search saved customers…"
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 160)}
        style={{ width: "100%" }}
      />
      {open && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 300, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", maxHeight: 240, overflowY: "auto" }}>
          {filtered.length === 0 && (
            <div style={{ padding: "10px 14px", fontSize: "0.8rem", color: "var(--muted)" }}>No customers found</div>
          )}
          {filtered.map((c) => (
            <div key={c.id} onMouseDown={() => select(c)}
              style={{ padding: "9px 14px", cursor: "pointer", borderBottom: "1px solid var(--border)" }}
              onMouseEnter={(e) => e.currentTarget.style.background = "var(--surface2)"}
              onMouseLeave={(e) => e.currentTarget.style.background = ""}>
              <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{c.customer_name}{c.company_name ? ` — ${c.company_name}` : ""}</div>
              {(c.gstin || c.email) && (
                <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>
                  {c.gstin && <span style={{ marginRight: 10 }}>{c.gstin}</span>}
                  {c.email && <span>{c.email}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Searchable Place of Supply (Indian state) dropdown ───────────
function POSSelector({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const filtered = INDIAN_STATES.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase()) || s.code.includes(query)
  ).slice(0, 20);
  const selected = INDIAN_STATES.find(s => s.code === value);
  function select(state) { onChange(state.code, state.name); setQuery(""); setOpen(false); }
  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          style={{ flex: 1 }}
          value={open ? query : (selected ? `${selected.name} (${selected.code})` : "")}
          placeholder="Search state..."
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); setQuery(""); }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {value && !open && (
          <button type="button" onMouseDown={() => onChange("", "")}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontSize: "1rem", padding: "0 4px", lineHeight: 1 }}
            title="Clear">✕</button>
        )}
      </div>
      {open && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 200, background: "var(--surface1,#fff)", border: "1px solid var(--border)", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", maxHeight: 220, overflowY: "auto" }}>
          {filtered.map(s => (
            <div key={s.code} onMouseDown={() => select(s)}
              style={{ padding: "8px 12px", cursor: "pointer", display: "flex", gap: 10, borderBottom: "1px solid var(--border)", background: s.code === value ? "var(--surface2)" : "" }}
              onMouseEnter={e => e.currentTarget.style.background = "var(--surface2)"}
              onMouseLeave={e => e.currentTarget.style.background = s.code === value ? "var(--surface2)" : ""}>
              <span style={{ fontWeight: 700, fontSize: "0.82rem", minWidth: 28, color: "var(--accent)" }}>{s.code}</span>
              <span style={{ fontSize: "0.82rem" }}>{s.name}</span>
            </div>
          ))}
          {filtered.length === 0 && <div style={{ padding: "10px 12px", fontSize: "0.8rem", color: "var(--muted)" }}>No states found</div>}
        </div>
      )}
    </div>
  );
}

// ── Searchable Country dropdown ───────────────────────────────────
function CountrySelector({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const filtered = COUNTRY_LIST.filter(c =>
    c.name.toLowerCase().includes(query.toLowerCase()) || c.iso.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 30);
  const selected = COUNTRY_LIST.find(c => c.name === value);
  function select(country) { onChange(country.name); setQuery(""); setOpen(false); }
  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          style={{ flex: 1 }}
          value={open ? query : (value || "")}
          placeholder="Search country..."
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); setQuery(""); }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {value && value !== "India" && !open && (
          <button type="button" onMouseDown={() => onChange("India")}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontSize: "0.75rem", padding: "0 6px", lineHeight: 1, whiteSpace: "nowrap" }}
            title="Reset to India">↩ India</button>
        )}
      </div>
      {open && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 200, background: "var(--surface1,#fff)", border: "1px solid var(--border)", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", maxHeight: 220, overflowY: "auto" }}>
          {/* Pin India at top */}
          {!query && (
            <div onMouseDown={() => select({ name: "India" })}
              style={{ padding: "8px 12px", cursor: "pointer", display: "flex", gap: 10, borderBottom: "2px solid var(--border)", background: value === "India" ? "var(--surface2)" : "var(--surface3,#f8fafc)", fontWeight: 700, fontSize: "0.82rem" }}
              onMouseEnter={e => e.currentTarget.style.background = "var(--surface2)"}
              onMouseLeave={e => e.currentTarget.style.background = value === "India" ? "var(--surface2)" : "var(--surface3,#f8fafc)"}>
              🇮🇳 India
            </div>
          )}
          {filtered.map(c => (
            <div key={c.iso} onMouseDown={() => select(c)}
              style={{ padding: "8px 12px", cursor: "pointer", display: "flex", gap: 10, borderBottom: "1px solid var(--border)", background: c.name === value ? "var(--surface2)" : "" }}
              onMouseEnter={e => e.currentTarget.style.background = "var(--surface2)"}
              onMouseLeave={e => e.currentTarget.style.background = c.name === value ? "var(--surface2)" : ""}>
              <span style={{ fontWeight: 700, fontSize: "0.78rem", minWidth: 28, color: "var(--accent)" }}>{c.iso}</span>
              <span style={{ fontSize: "0.82rem" }}>{c.name}</span>
            </div>
          ))}
          {filtered.length === 0 && <div style={{ padding: "10px 12px", fontSize: "0.8rem", color: "var(--muted)" }}>No countries found</div>}
        </div>
      )}
    </div>
  );
}

// ── SAC Code selector ────────────────────────────────────────────
function SacSelector({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  // Show dropdown suggestions only when actively searching
  const filtered = query.length >= 2
    ? SAC_CODES.filter(s =>
        s.code.startsWith(query) ||
        s.code.includes(query) ||
        s.description.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 40)
    : [];

  const matched = SAC_CODES.find(s => s.code === value);

  function select(code) {
    onChange(code);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  }

  function handleChange(e) {
    const v = e.target.value;
    setQuery(v);
    setOpen(true);
    // If user clears the input, clear the value too
    if (!v) onChange("");
  }

  function handleBlur() {
    setTimeout(() => {
      setOpen(false);
      // If typed value doesn't match any code, treat it as manual entry
      if (query && query !== value) {
        onChange(query.trim());
      }
      setQuery("");
    }, 160);
  }

  function handleClear(e) {
    e.preventDefault();
    onChange("");
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  }

  const displayValue = open ? query : (value || "");

  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <input
          ref={inputRef}
          value={displayValue}
          placeholder="Type code or search description..."
          onChange={handleChange}
          onFocus={() => { setOpen(true); setQuery(value || ""); }}
          onBlur={handleBlur}
          style={{ flex: 1 }}
        />
        {value && !open && (
          <>
            <span style={{ fontSize: "0.7rem", color: "var(--muted)", alignSelf: "center", whiteSpace: "nowrap", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis" }}>
              {matched?.description?.slice(0, 22) || "manual"}
            </span>
            <button
              type="button"
              onMouseDown={handleClear}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontSize: "0.9rem", padding: "0 2px", lineHeight: 1, flexShrink: 0 }}
              title="Clear"
            >✕</button>
          </>
        )}
      </div>
      {open && filtered.length > 0 && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 200, background: "var(--surface1,#fff)", border: "1px solid var(--border)", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", maxHeight: 240, overflowY: "auto" }}>
          {filtered.map(s => (
            <div key={s.code} onMouseDown={() => select(s.code)}
              style={{ padding: "7px 12px", cursor: "pointer", display: "flex", gap: 10, alignItems: "baseline", borderBottom: "1px solid var(--border)", background: s.code === value ? "var(--surface2)" : "" }}
              onMouseEnter={e => e.currentTarget.style.background = "var(--accent-soft)"}
              onMouseLeave={e => e.currentTarget.style.background = s.code === value ? "var(--surface2)" : ""}>
              <span style={{ fontWeight: 700, fontSize: "0.82rem", minWidth: 60, color: "var(--accent)", flexShrink: 0 }}>{s.code}</span>
              <span style={{ fontSize: "0.78rem", color: "var(--text)", lineHeight: 1.3 }}>{s.description}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Line Item Row ────────────────────────────────────────────────
function InvoiceItemRow({ invoice, item, index, onItemChange, onRemoveItem }) {
  const currencyConfig = getCurrencyConfig(invoice.currency);
  const lineGross = Number(item.quantity || 0) * Number(item.rateInr || 0);
  const discPct = Number(item.discountPct || 0);
  const discAmt = Number(item.discountAmt || 0);
  const discount = discPct > 0 ? lineGross * discPct / 100 : discAmt;
  const taxable = Math.max(0, lineGross - discount);

  return (
    <div className="item-card">
      <div className="item-card-header">
        <strong>Item {index + 1}</strong>
        {invoice.items.length > 1 && (
          <button className="ghost-button" type="button" onClick={() => onRemoveItem(item.id)}>Remove</button>
        )}
      </div>
      <div className="field-grid">
        <label className="field field-span-2">
          <span>Description / Particular</span>
          <input value={item.description} onChange={e => onItemChange(item.id, "description", e.target.value)} />
        </label>
        <label className="field field-span-2">
          <span>Details</span>
          <textarea rows="2" value={item.details} onChange={e => onItemChange(item.id, "details", e.target.value)} />
        </label>
        <label className="field">
          <span>SAC</span>
          <SacSelector value={item.sac || ""} onChange={v => onItemChange(item.id, "sac", v)} />
        </label>
        <label className="field">
          <span>HSN</span>
          <input 
            value={item.hsn || ""} 
            placeholder="Enter HSN code..."
            onChange={e => onItemChange(item.id, "hsn", e.target.value)} 
          />
        </label>
        <label className="field">
          <span>Unit</span>
          <select value={item.unit} onChange={e => onItemChange(item.id, "unit", e.target.value)}>
            {UNIT_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Quantity</span>
          <input type="number" min="1" step="1" value={item.quantity}
            onChange={e => onItemChange(item.id, "quantity", Math.max(1, Math.floor(Number(e.target.value))))} />
        </label>
        <label className="field">
          <span>Rate ({currencyConfig.code})</span>
          <input type="number" min="0" step="0.01"
            value={Number(convertInrToCurrency(item.rateInr, invoice.currency).toFixed(2))}
            onChange={e => onItemChange(item.id, "rateInr", convertCurrencyToInr(Number(e.target.value), invoice.currency))} />
        </label>
        <label className="field">
          <span>Discount %</span>
          <input type="number" min="0" max="100" step="0.01" value={item.discountPct || 0}
            onChange={e => onItemChange(item.id, "discountPct", Number(e.target.value))} />
        </label>
      </div>
      <p className="item-total">
        Taxable Value: <strong>{formatMoney(taxable, invoice.currency)}</strong>
        {discount > 0 && <span style={{ color: "var(--muted)", marginLeft: 8, fontSize: "0.8rem" }}>
          (Discount: {formatMoney(discount, invoice.currency)})
        </span>}
      </p>
    </div>
  );
}

// ── Main Editor ──────────────────────────────────────────────────
export default function InvoiceEditor({
  invoice, companyProfile = {}, services = [], customers = [], bankAccounts = [],
  onServiceChange, onInvoiceChange, onBuyerChange, onConsigneeChange,
  onItemChange, onAddItem, onRemoveItem,
  authToken, onInvoiceUpdated,
}) {
  const [poError, setPoError] = useState("");
  const [poAmountWarn, setPoAmountWarn] = useState(false);
  const [gstLoading, setGstLoading] = useState(false);
  const [gstStatus, setGstStatus] = useState(""); // "success" | "error" | ""
  const [gstMessage, setGstMessage] = useState("");
  const isPO = invoice.invoiceType === "po";

  const sellerCode = companyProfile.sellerStateCode || "";
  const posCode = invoice.placeOfSupplyCode || "";
  const countryOfSupply = invoice.countryOfSupply || "India";
  const isExport = countryOfSupply !== "India";

  // Derived tax type — export overrides everything
  const taxType = isExport
    ? "EXPORT"
    : (posCode && sellerCode ? determineTaxType(sellerCode, posCode) : (invoice.taxType || ""));

  function handleCountryOfSupplyChange(country) {
    onInvoiceChange("countryOfSupply", country);
    if (country !== "India") {
      // Export: GST 0%, taxType EXPORT, clear Indian state
      onInvoiceChange("gstRate", 0);
      onInvoiceChange("taxType", "EXPORT");
      onInvoiceChange("taxMode", "export");
      onInvoiceChange("placeOfSupplyCode", "");
      onInvoiceChange("placeOfSupply", country);
    } else {
      // Back to India: restore intra/inter logic
      onInvoiceChange("taxType", "");
      onInvoiceChange("taxMode", "inter");
      onInvoiceChange("placeOfSupply", "");
      onInvoiceChange("placeOfSupplyCode", "");
    }
  }

  function handlePOSChange(code, name) {
    onInvoiceChange("placeOfSupplyCode", code);
    onInvoiceChange("placeOfSupply", name);
    if (!code) {
      onInvoiceChange("taxType", "");
      return;
    }
    if (sellerCode) {
      const tt = determineTaxType(sellerCode, code);
      onInvoiceChange("taxType", tt);
      onInvoiceChange("taxMode", tt === "INTRA_STATE" ? "intra" : "inter");
    }
    // if no sellerCode set, keep whatever taxMode/taxType the user has chosen
  }

  function handleBuyerGSTChange(val) {
    onBuyerChange("taxId", val);
    
    // Reset GST status when user types
    if (gstStatus) {
      setGstStatus("");
      setGstMessage("");
    }
    
    // Auto-trigger GST lookup when 15 characters are entered
    if (val && val.length === 15) {
      fetchBuyerGstDetails(val);
    }
    
    const code = extractStateCodeFromGST(val);
    if (code) {
      const state = getStateByCode(code);
      if (state) {
        onInvoiceChange("placeOfSupplyCode", state.code);
        onInvoiceChange("placeOfSupply", state.name);
        if (sellerCode) {
          const tt = determineTaxType(sellerCode, state.code);
          onInvoiceChange("taxType", tt);
          onInvoiceChange("taxMode", tt === "INTRA_STATE" ? "intra" : "inter");
        }
      }
    }
  }

  // Auto-fetch GST details for buyer when a valid 15-char GSTIN is entered
  const fetchBuyerGstDetails = useCallback(async (gstin) => {
    if (!gstin || gstin.length !== 15) return;
    
    // Validate format before making API call
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[0-9A-Z]{1}[Z0-9A-Z]{1}[0-9A-Z]{1}$/i.test(gstin)) {
      setGstStatus("error");
      setGstMessage("Invalid GSTIN format");
      return;
    }

    setGstLoading(true);
    setGstStatus("");
    setGstMessage("Fetching GST details...");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch(`/api/gst-verify/${gstin.toUpperCase()}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonErr) {
        setGstStatus("error");
        setGstMessage(
          response.status === 502 || response.status === 504 || !response.ok
            ? "Backend server (port 4000) is not running. Please start the server using 'npm run dev'."
            : "Invalid response from server."
        );
        return;
      }

      if (!response.ok) {
        setGstStatus("error");
        setGstMessage(data.message || "Failed to verify GSTIN");
        return;
      }

      // Extract address information
      const addressInfo = data.address;
      const fullAddress = addressInfo ? 
        [addressInfo.buildingName, addressInfo.street, addressInfo.location, addressInfo.district]
          .filter(Boolean)
          .join(", ") + (addressInfo.pincode ? ` - ${addressInfo.pincode}` : "") :
        "";

      // Auto-fill buyer fields from GST data
      const hasRealName = Boolean(data.hasRealName && (data.tradeName || data.legalName));
      if (hasRealName) {
        onBuyerChange("companyName", data.tradeName || data.legalName);
        onBuyerChange("customerName", data.legalName || data.tradeName);
      } else {
        if ((invoice.buyer?.companyName || "").startsWith("Taxpayer")) onBuyerChange("companyName", "");
        if ((invoice.buyer?.customerName || "").startsWith("GSTIN Entity")) onBuyerChange("customerName", "");
      }

      if (fullAddress) onBuyerChange("addressLine1", fullAddress);

      const targetStateName = data.address?.state || data.state;
      const stateObj = INDIAN_STATES.find((s) => s.name === targetStateName) ||
                       INDIAN_STATES.find((s) => s.code === gstin.slice(0, 2));

      if (stateObj) {
        onBuyerChange("state", stateObj.name);
        onBuyerChange("stateCode", stateObj.code);
        onInvoiceChange("placeOfSupplyCode", stateObj.code);
        onInvoiceChange("placeOfSupply", stateObj.name);
        if (sellerCode) {
          const tt = determineTaxType(sellerCode, stateObj.code);
          onInvoiceChange("taxType", tt);
          onInvoiceChange("taxMode", tt === "INTRA_STATE" ? "intra" : "inter");
        }
      }
      onBuyerChange("country", "India");

      setGstStatus("success");
      if (hasRealName) {
        setGstMessage(`Verified: ${data.tradeName || data.legalName} (${data.status})`);
      } else {
        const stateName = stateObj ? stateObj.name : "State Detected";
        setGstMessage(`Verified GSTIN: ${stateName} (${gstin.slice(0, 2)}) | PAN: ${data.pan || gstin.slice(2, 12)}`);
      }
    } catch (err) {
      setGstStatus("error");
      setGstMessage(err.message || "Failed to fetch GST details");
    } finally {
      setGstLoading(false);
    }
  }, [onBuyerChange, onInvoiceChange, sellerCode, invoice.buyer]);

  function handlePOChange(val) {
    onInvoiceChange("poNumber", val);
    setPoError(validatePONumber(val) || "");
  }

  function handlePOAmountChange(val) {
    onInvoiceChange("poAmount", val);
    const subtotal = invoice.items.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.rateInr || 0), 0);
    setPoAmountWarn(val && Number(val) > 0 && subtotal > Number(val));
  }

  function handleConsigneeSameAsBuyer(checked) {
    onConsigneeChange("sameAsBuyer", checked);
    if (checked) {
      onConsigneeChange("customerName", invoice.buyer.customerName);
      onConsigneeChange("companyName", invoice.buyer.companyName);
      onConsigneeChange("addressLine1", invoice.buyer.addressLine1);
      onConsigneeChange("state", invoice.buyer.state);
      onConsigneeChange("stateCode", invoice.buyer.stateCode);
      onConsigneeChange("country", invoice.buyer.country);
      onConsigneeChange("taxId", invoice.buyer.taxId);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div><p className="eyebrow">Invoice Builder</p><h2>Invoice Details</h2></div>
      </div>

      {/* ── INVOICE META ── */}
      <div className="field-grid">
        {services.length > 0 && (
          <label className="field field-span-2">
            <span>Invoice Category</span>
            <select value={invoice.serviceId || ""} onChange={e => {
              const s = services.find(s => s.id === e.target.value) || null;
              onServiceChange(s);
            }}>
              <option value="">— No category —</option>
              {services.map(s => <option key={s.id} value={s.id}>{s.name} ({s.prefix})</option>)}
            </select>
          </label>
        )}
        <label className="field field-span-2">
          <span>Invoice Type</span>
          <select value={invoice.invoiceSubtype || "gst"} onChange={e => onInvoiceChange("invoiceSubtype", e.target.value)}>
            {INVOICE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label className="field field-span-2">
          <span>Invoice Title</span>
          <input value={invoice.invoiceTitle ?? ""} placeholder="Auto-set from type, or override"
            onChange={e => onInvoiceChange("invoiceTitle", e.target.value)} />
        </label>
        <label className="field field-span-2">
          <span>Invoice Subtitle</span>
          <input value={invoice.invoiceSubtitle ?? ""} placeholder="e.g. (Without Payment of IGST)"
            onChange={e => onInvoiceChange("invoiceSubtitle", e.target.value)} />
        </label>
        <label className="field">
          <span>Invoice No.</span>
          <input value={invoice.invoiceNumber} onChange={e => onInvoiceChange("invoiceNumber", e.target.value)} />
        </label>
        <label className="field">
          <span>Invoice Date</span>
          <input
            type="date"
            value={invoice.invoiceDate}
            onChange={e => {
              const newInvDate = e.target.value;
              onInvoiceChange("invoiceDate", newInvDate);
              // If due date exists and is now before the new invoice date, bump it forward
              if (invoice.dueDate && newInvDate && invoice.dueDate < newInvDate) {
                onInvoiceChange("dueDate", newInvDate);
              }
            }}
          />
        </label>
        <label className="field">
          <span>Due Date</span>
          <input
            type="date"
            value={invoice.dueDate}
            min={invoice.invoiceDate || undefined}
            className={invoice.dueDate && invoice.invoiceDate && invoice.dueDate < invoice.invoiceDate ? "input-error" : ""}
            onChange={e => {
              const newDue = e.target.value;
              if (invoice.invoiceDate && newDue && newDue < invoice.invoiceDate) {
                // Block — don't update, just ignore the invalid value
                return;
              }
              onInvoiceChange("dueDate", newDue);
            }}
          />
          {invoice.dueDate && invoice.invoiceDate && invoice.dueDate < invoice.invoiceDate && (
            <span className="field-error">Due date cannot be before invoice date</span>
          )}
        </label>
        <label className="field">
          <span>Reference Number</span>
          <input value={invoice.referenceNumber || ""} onChange={e => onInvoiceChange("referenceNumber", e.target.value)} />
        </label>
        <label className="field">
          <span>Delivery Note</span>
          <input value={invoice.deliveryNote || ""} onChange={e => onInvoiceChange("deliveryNote", e.target.value)} />
        </label>
        <label className="field">
          <span>E-way Bill No. (optional)</span>
          <input value={invoice.ewayBillNumber || ""} onChange={e => onInvoiceChange("ewayBillNumber", e.target.value)} />
        </label>
        <label className="field">
          <span>State</span>
          <input value={invoice.state} onChange={e => onInvoiceChange("state", e.target.value)} />
        </label>
        <label className="field">
          <span>GST Code</span>
          <input value={invoice.gstCode} onChange={e => onInvoiceChange("gstCode", e.target.value)} />
        </label>
      </div>

      {/* ── PO FIELDS (po type only) ── */}
      {isPO && (
        <div className="editor-section">
          <div className="section-header"><h3>Purchase Order</h3></div>
          <div className="field-grid">
            <label className="field">
              <span>PO Number</span>
              <input value={invoice.poNumber || ""} maxLength={50} placeholder="e.g. PO-2024-001"
                onChange={e => handlePOChange(e.target.value)} />
              {poError && <span style={{ fontSize: "0.72rem", color: "var(--danger,#dc2626)", marginTop: 3 }}>{poError}</span>}
            </label>
            <label className="field">
              <span>PO Date</span>
              <input type="date" value={invoice.poDate || ""} onChange={e => onInvoiceChange("poDate", e.target.value)} />
            </label>
            <label className="field">
              <span>PO Amount (INR)</span>
              <input type="number" min="0" step="0.01" value={invoice.poAmount || ""}
                placeholder="Optional — for validation"
                onChange={e => handlePOAmountChange(e.target.value)} />
              {poAmountWarn && <span style={{ fontSize: "0.72rem", color: "#f59e0b", marginTop: 3 }}>Invoice exceeds PO amount</span>}
            </label>
          </div>
        </div>
      )}

      {/* ── CURRENCY & EXPORT ── */}
      <div className="editor-section">
        <div className="section-header"><h3>Currency & Export</h3></div>
        <div className="field-grid">
          <label className="field">
            <span>Currency</span>
            <select value={invoice.currency} onChange={e => onInvoiceChange("currency", e.target.value)}>
              {currencyOptions.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
            </select>
          </label>
          {(invoice.invoiceSubtype === "export_lut" || invoice.invoiceSubtype === "export_igst") && (
            <label className="field">
              <span>LUT Number</span>
              <input value={invoice.lutNumber || ""} onChange={e => onInvoiceChange("lutNumber", e.target.value)} />
            </label>
          )}
        </div>
      </div>

      {/* ── PLACE OF SUPPLY (GST) ── */}
      <div className="editor-section">
        <div className="section-header"><h3>Place of Supply (GST)</h3></div>
        <div className="field-grid">
          {/* Country */}
          <label className="field">
            <span>Country</span>
            <CountrySelector value={countryOfSupply} onChange={handleCountryOfSupplyChange} />
          </label>

          {/* State — Indian searchable dropdown OR free-text for foreign */}
          <label className="field">
            <span>State / Province</span>
            {!isExport ? (
              <POSSelector value={invoice.placeOfSupplyCode || ""} onChange={handlePOSChange} />
            ) : (
              <input
                value={invoice.placeOfSupply || ""}
                placeholder="State / Province (optional)"
                onChange={e => onInvoiceChange("placeOfSupply", e.target.value)}
              />
            )}
          </label>

          {/* GST Rate — locked to 0 for exports */}
          <label className="field">
            <span>GST Rate (%)</span>
            <input
              type="number" min="0" step="0.01"
              value={isExport ? 0 : invoice.gstRate}
              disabled={isExport}
              style={isExport ? { opacity: 0.5, cursor: "not-allowed" } : {}}
              onChange={e => !isExport && onInvoiceChange("gstRate", Number(e.target.value))}
            />
          </label>

          {/* Tax Mode — hidden for exports */}
          {!isExport && (
            <label className="field">
              <span>Tax Mode</span>
              <select value={invoice.taxMode} onChange={e => {
                const mode = e.target.value;
                onInvoiceChange("taxMode", mode);
                onInvoiceChange("taxType", mode === "intra" ? "INTRA_STATE" : "INTER_STATE");
              }}>
                <option value="intra">Intra-state (CGST + SGST)</option>
                <option value="inter">Inter-state (IGST)</option>
              </select>
            </label>
          )}

          {/* Status badge */}
          <div className="field field-span-2" style={{ background: isExport ? "#fef3c7" : "var(--surface2)", borderRadius: 8, padding: "10px 14px" }}>
            {isExport ? (
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#92400e" }}>
                  Export of Services - GST: 0% &nbsp;|&nbsp; Invoice: Under LUT
                </div>
                <div style={{ fontSize: "0.72rem", color: "#b45309", marginTop: 3 }}>
                  Client is outside India. Tax is exempt under LUT. Use Export Invoice type above.
                </div>
              </div>
            ) : (invoice.placeOfSupplyCode && (
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                  Tax Type:{" "}
                  <span style={{ color: taxType === "INTRA_STATE" ? "#16a34a" : "#2563eb" }}>
                    {taxType === "INTRA_STATE"
                      ? `Intra-State — CGST ${invoice.gstRate / 2}% + SGST ${invoice.gstRate / 2}%`
                      : `Inter-State — IGST ${invoice.gstRate}%`}
                  </span>
                </div>
                {!sellerCode && (
                  <div style={{ fontSize: "0.72rem", color: "#f59e0b", marginTop: 3 }}>
                    Set your Seller State in Company Settings to auto-detect tax type from Place of Supply.
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── BILL TO ── */}
      <div className="editor-section">
        <div className="section-header"><h3>Bill To (Buyer)</h3></div>
        {customers.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <label className="field" style={{ marginBottom: 0 }}>
              <span style={{ fontSize: "0.78rem", color: "var(--muted)", fontWeight: 600 }}>Fill from saved customer</span>
              <CustomerSelector customers={customers} onSelect={(c) => {
                // Reset GST status when manually selecting a customer
                setGstStatus("");
                setGstMessage("");
                
                onBuyerChange("customerName", c.customer_name || "");
                onBuyerChange("companyName", c.company_name || "");
                onBuyerChange("registrationId", c.registration_id || "");
                onBuyerChange("addressLine1", c.address || "");
                onBuyerChange("state", c.state || "");
                onBuyerChange("stateCode", c.state_code || "");
                onBuyerChange("country", c.country || "India");
                onBuyerChange("taxId", c.gstin || "");
                onBuyerChange("contactPerson", c.contact_person || "");
                onBuyerChange("phone", c.phone || "");
                onBuyerChange("mobile", c.mobile || "");
                onBuyerChange("email", c.email || "");
                
                // Auto-detect place of supply from GSTIN
                if (c.gstin) {
                  const code = extractStateCodeFromGST(c.gstin);
                  if (code) {
                    const state = getStateByCode(code);
                    if (state) {
                      onInvoiceChange("placeOfSupplyCode", state.code);
                      onInvoiceChange("placeOfSupply", state.name);
                    }
                  }
                  
                  // Show customer GSTIN as verified if valid format
                  if (c.gstin.length === 15 && /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(c.gstin)) {
                    setGstStatus("success");
                    setGstMessage(`✓ Customer GSTIN: ${c.company_name || c.customer_name}`);
                  }
                }
              }} />
            </label>
          </div>
        )}
        <div className="field-grid">
          <label className="field">
            <span>Customer Name</span>
            <input value={invoice.buyer.customerName} onChange={e => onBuyerChange("customerName", e.target.value)} />
          </label>
          <label className="field">
            <span>Company Name</span>
            <input value={invoice.buyer.companyName || ""} onChange={e => onBuyerChange("companyName", e.target.value)} />
          </label>
          <label className="field">
            <span>Company Registration ID</span>
            <input value={invoice.buyer.registrationId || ""} onChange={e => onBuyerChange("registrationId", e.target.value)} placeholder="CIN / Reg. No." maxLength={21} />
          </label>
          <label className="field field-span-2">
            <span>Address</span>
            <input value={invoice.buyer.addressLine1} onChange={e => onBuyerChange("addressLine1", e.target.value)} />
          </label>
          <label className="field">
            <span>State</span>
            <input value={invoice.buyer.state || ""} onChange={e => onBuyerChange("state", e.target.value)} />
          </label>
          <label className="field">
            <span>State Code</span>
            <input value={invoice.buyer.stateCode || ""} onChange={e => onBuyerChange("stateCode", e.target.value)} />
          </label>
          <label className="field">
            <span>Country</span>
            <input value={invoice.buyer.country} onChange={e => onBuyerChange("country", e.target.value)} />
          </label>
          <label className="field">
            <span>GSTIN / TAX ID</span>
            <div style={{ position: "relative" }}>
              <input 
                value={invoice.buyer.taxId} 
                onChange={e => handleBuyerGSTChange(e.target.value)}
                placeholder="Enter 15-digit GSTIN to auto-fill"
                maxLength={15}
                style={{ paddingRight: invoice.buyer.taxId && invoice.buyer.taxId.length === 15 && !gstLoading ? 80 : 40, textTransform: "uppercase" }}
              />
              {invoice.buyer.taxId && invoice.buyer.taxId.length === 15 && !gstLoading && !gstStatus && (
                <button
                  type="button"
                  onClick={() => fetchBuyerGstDetails(invoice.buyer.taxId)}
                  style={{ 
                    position: "absolute", 
                    right: 40, 
                    top: "50%", 
                    transform: "translateY(-50%)",
                    background: "var(--accent)",
                    color: "white",
                    border: "none",
                    borderRadius: 4,
                    padding: "2px 8px",
                    fontSize: "0.7rem",
                    cursor: "pointer"
                  }}
                >
                  Verify
                </button>
              )}
              {gstLoading && (
                <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center" }}>
                  <Loader2 size={16} className="spin-icon" style={{ color: "var(--accent)" }} />
                </span>
              )}
              {!gstLoading && gstStatus === "success" && (
                <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center" }}>
                  <CheckCircle2 size={16} style={{ color: "var(--success)" }} />
                </span>
              )}
              {!gstLoading && gstStatus === "error" && (
                <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center" }}>
                  <AlertCircle size={16} style={{ color: "var(--danger)" }} />
                </span>
              )}
            </div>
            {gstMessage && (
              <span style={{ 
                fontSize: "0.75rem", 
                marginTop: 4, 
                color: gstStatus === "success" ? "var(--success)" : "var(--danger)",
                display: "block"
              }}>
                {gstMessage}
              </span>
            )}
          </label>
          <label className="field">
            <span>Contact Person</span>
            <input value={invoice.buyer.contactPerson || ""} onChange={e => onBuyerChange("contactPerson", e.target.value)} />
          </label>
          <label className="field">
            <span>Phone</span>
            <input value={invoice.buyer.phone} onChange={e => onBuyerChange("phone", e.target.value)} />
          </label>
          <label className="field">
            <span>Mobile</span>
            <input value={invoice.buyer.mobile || ""} onChange={e => onBuyerChange("mobile", e.target.value)} />
          </label>
          <label className="field">
            <span>Email</span>
            <input value={invoice.buyer.email} onChange={e => onBuyerChange("email", e.target.value)} />
          </label>
        </div>
      </div>

      {/* ── SHIP TO ── */}
      <div className="editor-section">
        <div className="section-header">
          <h3>Ship To (Consignee)</h3>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.82rem", cursor: "pointer" }}>
            <input type="checkbox" checked={!!invoice.consignee.sameAsBuyer}
              onChange={e => handleConsigneeSameAsBuyer(e.target.checked)} />
            Same as Buyer
          </label>
        </div>
        {!invoice.consignee.sameAsBuyer && (
          <div className="field-grid">
            <label className="field">
              <span>Customer Name</span>
              <input value={invoice.consignee.customerName} onChange={e => onConsigneeChange("customerName", e.target.value)} />
            </label>
            <label className="field">
              <span>Company Name</span>
              <input value={invoice.consignee.companyName || ""} onChange={e => onConsigneeChange("companyName", e.target.value)} />
            </label>
            <label className="field field-span-2">
              <span>Address</span>
              <input value={invoice.consignee.addressLine1} onChange={e => onConsigneeChange("addressLine1", e.target.value)} />
            </label>
            <label className="field">
              <span>State</span>
              <input value={invoice.consignee.state || ""} onChange={e => onConsigneeChange("state", e.target.value)} />
            </label>
            <label className="field">
              <span>State Code</span>
              <input value={invoice.consignee.stateCode || ""} onChange={e => onConsigneeChange("stateCode", e.target.value)} />
            </label>
            <label className="field">
              <span>Country</span>
              <input value={invoice.consignee.country} onChange={e => onConsigneeChange("country", e.target.value)} />
            </label>
            <label className="field">
              <span>GSTIN / TAX ID</span>
              <input value={invoice.consignee.taxId} onChange={e => onConsigneeChange("taxId", e.target.value)} />
            </label>
            <label className="field">
              <span>Mobile</span>
              <input value={invoice.consignee.mobile || ""} onChange={e => onConsigneeChange("mobile", e.target.value)} />
            </label>
          </div>
        )}
      </div>

      {/* ── LINE ITEMS ── */}
      <div className="editor-section">
        <div className="section-header">
          <h3>Line Items</h3>
          <button className="primary-button" type="button" onClick={onAddItem}>+ Add Item</button>
        </div>
        <div className="stack">
          {invoice.items.map((item, index) => (
            <InvoiceItemRow key={item.id} invoice={invoice} item={item} index={index}
              onItemChange={onItemChange} onRemoveItem={onRemoveItem} />
          ))}
        </div>
      </div>

      {/* ── TOTALS & CHARGES ── */}
      <div className="editor-section">
        <div className="section-header"><h3>Charges & Adjustments</h3></div>
        <div className="field-grid">
          <label className="field">
            <span>Additional Charges Label</span>
            <input value={invoice.additionalChargesLabel || "Shipping & Handling"}
              onChange={e => onInvoiceChange("additionalChargesLabel", e.target.value)} />
          </label>
          <label className="field">
            <span>Additional Charges (INR)</span>
            <input type="number" min="0" step="0.01" value={invoice.additionalCharges || 0}
              onChange={e => onInvoiceChange("additionalCharges", Number(e.target.value))} />
          </label>
          <label className="field">
            <span>Round Off</span>
            <input type="number" step="0.01" value={invoice.roundOff || 0}
              onChange={e => onInvoiceChange("roundOff", Number(e.target.value))} />
          </label>
        </div>
      </div>

      {/* ── PAYMENT ── */}
      <div className="editor-section">
        <div className="section-header"><h3>Payment</h3></div>
        <div className="field-grid">
          {bankAccounts.length > 0 && (
            <label className="field field-span-2">
              <span>Bank Account</span>
              <select value={invoice.selectedBankAccountId || ""} onChange={e => onInvoiceChange("selectedBankAccountId", e.target.value)}>
                <option value="">— Select bank account —</option>
                {bankAccounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.label || acc.bankName || "Unnamed"} {acc.accountNumber ? `(${acc.accountNumber})` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            <span>Payment Terms</span>
            <input value={invoice.paymentTerms} onChange={e => onInvoiceChange("paymentTerms", e.target.value)} />
          </label>
          <label className="field">
            <span>Payment Mode</span>
            <select value={invoice.paymentMode || "Bank Transfer"} onChange={e => onInvoiceChange("paymentMode", e.target.value)}>
              {PAYMENT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Payment Status</span>
            <select value={invoice.paymentStatus || "Unpaid"} onChange={e => onInvoiceChange("paymentStatus", e.target.value)}>
              <option value="Unpaid">Unpaid</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
            </select>
          </label>
        </div>
      </div>

      {/* ── NOTES & DECLARATION ── */}
      <div className="editor-section">
        <div className="section-header"><h3>Notes & Declaration</h3></div>
        <div className="field-grid">
          <label className="field field-span-2">
            <span>Notes / Remarks</span>
            <textarea rows="2" value={invoice.notes || ""} onChange={e => onInvoiceChange("notes", e.target.value)} />
          </label>
          <label className="field field-span-2">
            <span>Declaration</span>
            <textarea rows="3" value={invoice.declaration} onChange={e => onInvoiceChange("declaration", e.target.value)} />
          </label>
        </div>
      </div>

      {/* ── QR TOGGLE ── */}
      <div className="field-grid" style={{ marginTop: 8 }}>
        <div className="field field-span-2" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--surface2)", borderRadius: 8, padding: "10px 14px" }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>Show QR code on invoice</div>
            <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>Toggle to include/exclude the payment QR from the PDF</div>
          </div>
          <button type="button" onClick={() => onInvoiceChange("showQr", !invoice.showQr)}
            style={{ width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer", background: invoice.showQr ? "var(--accent)" : "var(--surface3)", position: "relative", transition: "background 0.2s", flexShrink: 0 }}
            aria-checked={!!invoice.showQr} role="switch">
            <span style={{ position: "absolute", top: 3, left: invoice.showQr ? 23 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
          </button>
        </div>
      </div>

      {/* ── PAYMENT STATUS TOGGLE ── */}
      <div className="field-grid" style={{ marginTop: 8 }}>
        <div className="field field-span-2" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--surface2)", borderRadius: 8, padding: "10px 14px" }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>Show payment status on invoice</div>
            <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>Toggle to show/hide the payment status badge (Paid / Unpaid) on the PDF</div>
          </div>
          <button type="button" onClick={() => onInvoiceChange("showPaymentStatus", invoice.showPaymentStatus === false ? true : false)}
            style={{ width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer", background: invoice.showPaymentStatus !== false ? "var(--accent)" : "var(--surface3)", position: "relative", transition: "background 0.2s", flexShrink: 0 }}
            aria-checked={invoice.showPaymentStatus !== false} role="switch">
            <span style={{ position: "absolute", top: 3, left: invoice.showPaymentStatus !== false ? 23 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
          </button>
        </div>
      </div>

      {/* ── INDIA GST E-INVOICE (IRN) ── */}
      {invoice.invoiceSubtype === "gst" && invoice.buyer?.taxId?.length === 15 && authToken && (
        <IndiaEInvoicePanel
          invoice={invoice}
          authToken={authToken}
          onUpdated={onInvoiceUpdated}
        />
      )}
    </section>
  );
}
