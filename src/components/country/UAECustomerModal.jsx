// ─────────────────────────────────────────────
// UAECustomerModal — customer form for UAE companies (TRN, VAT status,
// emirate, tax treatment). Requires migration mc_001 (customers columns).
// ─────────────────────────────────────────────
import { useState } from "react";
import { Modal, ErrorList } from "./ui";
import { UAE_EMIRATES, validateTaxRegistration } from "../../country/countries";
import { VAT_CATEGORIES } from "../../country/tax/UAEVATProvider";

export const EMPTY_UAE_CUSTOMER = {
  customer_name: "", company_name: "", contact_person: "", email: "", phone: "", mobile: "",
  country: "United Arab Emirates", emirate: "", address: "", shipping_address: "", po_box: "",
  trn: "", vat_registered: false, tax_treatment: "S", customer_type: "business", registration_id: "",
};

export default function UAECustomerModal({ initial, onSave, onClose }) {
  const [form, setForm] = useState({ ...EMPTY_UAE_CUSTOMER, ...(initial || {}) });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));
  const input = (label, f, props = {}) => (
    <label className="field" {...(props.span ? { className: "field field-span-2" } : {})}>
      <span>{label}</span><input value={form[f] ?? ""} onChange={(e) => set(f, e.target.value)} {...props.input} />
    </label>
  );

  async function submit() {
    if (!form.customer_name.trim() && !form.company_name.trim()) { setError("Customer or company name is required."); return; }
    if (form.vat_registered && !form.trn) { setError("A VAT-registered customer needs a TRN."); return; }
    const trnErr = validateTaxRegistration("AE", form.trn);
    if (trnErr) { setError(trnErr); return; }
    setSaving(true); setError("");
    try {
      await onSave({ ...form, customer_name: form.customer_name || form.company_name, country_code: "AE" });
      onClose();
    } catch (e) {
      setError(/column .* does not exist|schema cache/i.test(e.message)
        ? "The database is missing the UAE customer columns. Run docs/multi-country/migrations/mc_001_customers_country_fields.sql in Supabase, then try again."
        : e.message);
    } finally { setSaving(false); }
  }

  return (
    <Modal title={initial ? "Edit Customer" : "New Customer"} onClose={onClose} width={760}
      footer={<><button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
        <button type="button" className="primary-button" disabled={saving} onClick={submit}>{saving ? "Saving…" : initial ? "Update Customer" : "Create Customer"}</button></>}>
      <div className="settings-field-grid">
        {input("Customer name *", "customer_name")}
        {input("Company name", "company_name")}
        {input("Contact person", "contact_person")}
        <label className="field"><span>Customer type</span>
          <select value={form.customer_type} onChange={(e) => set("customer_type", e.target.value)}>
            <option value="business">Business</option><option value="individual">Individual</option><option value="government">Government</option>
          </select>
        </label>
        {input("Email", "email", { input: { type: "email" } })}
        {input("Phone", "phone", { input: { placeholder: "+971 …" } })}
        {input("Mobile", "mobile")}
        {input("Trade licence / registration no.", "registration_id")}
      </div>
      <div style={{ fontWeight: 700, margin: "16px 0 6px" }}>Tax</div>
      <div className="settings-field-grid">
        <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={form.vat_registered} onChange={(e) => set("vat_registered", e.target.checked)} />
          <span style={{ margin: 0 }}>VAT registered</span>
        </label>
        <label className="field"><span>TRN</span>
          <input value={form.trn} maxLength={15} inputMode="numeric" placeholder="15 digits" onChange={(e) => set("trn", e.target.value.replace(/\D/g, ""))} />
        </label>
        <label className="field"><span>Default tax treatment</span>
          <select value={form.tax_treatment} onChange={(e) => set("tax_treatment", e.target.value)}>
            {Object.values(VAT_CATEGORIES).map((c) => <option key={c.code} value={c.code}>{c.code === "S" ? "Standard rated (5%)" : c.label}</option>)}
          </select>
        </label>
      </div>
      <div style={{ fontWeight: 700, margin: "16px 0 6px" }}>Address</div>
      <div className="settings-field-grid">
        <label className="field"><span>Country</span><input value={form.country} onChange={(e) => set("country", e.target.value)} /></label>
        <label className="field"><span>Emirate</span>
          <select value={form.emirate} onChange={(e) => set("emirate", e.target.value)}>
            <option value="">—</option>{UAE_EMIRATES.map((em) => <option key={em.code}>{em.name}</option>)}
          </select>
        </label>
        <label className="field field-span-2"><span>Billing address</span><input value={form.address} onChange={(e) => set("address", e.target.value)} /></label>
        <label className="field field-span-2"><span>Shipping address</span><input value={form.shipping_address} placeholder="Leave blank if same as billing" onChange={(e) => set("shipping_address", e.target.value)} /></label>
        {input("PO Box", "po_box")}
      </div>
      {error && <ErrorList errors={[{ message: error }]} />}
    </Modal>
  );
}
