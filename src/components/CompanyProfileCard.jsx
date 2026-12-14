import { useState } from "react";
import COUNTRY_CODES from "../data/countryCodes.json";
import { INDIAN_STATES, extractStateCodeFromGST, getStateByCode } from "../data/indianStates";
import { Plus, Trash2, ChevronDown, ChevronUp, Building2, CreditCard, FileText, Image, Globe } from "lucide-react";
import { PLANS } from "../utils/plan";
import { listCountries, resolveCompanyCountry } from "../country/countries";
import CountryChip, { CountryCodePill } from "./country/CountryChip";
import { UAEAddressFields, UAETaxFields } from "./country/UAECompanyFields";

const FIELD_RULES = {
  gst:    { maxLength: 15, pattern: /^[A-Z0-9]{0,15}$/, hint: "15 characters (alphanumeric)" },
  pan:    { maxLength: 10, pattern: /^[A-Z0-9]{0,10}$/, hint: "10 characters (alphanumeric)" },
  lut:    { maxLength: 15, pattern: /^[A-Z0-9]{0,15}$/, hint: "10–15 characters" },
  iec:    { maxLength: 10, pattern: /^[A-Z0-9]{0,10}$/, hint: "10 digits/characters" },
  udyam:  { maxLength: 16, pattern: /^[A-Z0-9\-]{0,19}$/, hint: "16 characters (e.g. UDYAM-XX-00-0000000)" },
  llpId:  { maxLength: 8,  pattern: /^[A-Z0-9]{0,8}$/,  hint: "8 characters (LLPIN)" },
  cin:    { maxLength: 21, pattern: /^[A-Z0-9]{0,21}$/, hint: "21 characters (CIN)" },
};

function RestrictedInput({ field, value, onChange, placeholder }) {
  const rule = FIELD_RULES[field];
  const [touched, setTouched] = useState(false);
  const val = value || "";
  const isInvalid = touched && val.length > 0 && val.length < (field === "lut" ? 10 : rule.maxLength);
  function handleChange(e) {
    const upper = e.target.value.toUpperCase();
    if (rule.pattern.test(upper)) onChange(upper);
  }
  return (
    <input
      value={val}
      maxLength={rule.maxLength}
      placeholder={placeholder}
      onChange={handleChange}
      onBlur={() => setTouched(true)}
      style={isInvalid ? { borderColor: "var(--danger, #dc2626)" } : {}}
    />
  );
}

function parsePhone(phone = "") {
  const match = COUNTRY_CODES.slice().sort((a, b) => b.code.length - a.code.length)
    .find((c) => phone.startsWith(c.code + " ") || phone.startsWith(c.code));
  if (match) return { dialCode: match.code, number: phone.slice(match.code.length).replace(/^\s+/, "") };
  return { dialCode: "+91", number: phone };
}

function Section({ icon, title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="settings-section">
      <div className="settings-section-header" onClick={() => setOpen((o) => !o)}>
        <div className="settings-section-title">
          <div className="settings-section-icon">{icon}</div>
          {title}
        </div>
        {open ? <ChevronUp size={15} color="var(--muted)" /> : <ChevronDown size={15} color="var(--muted)" />}
      </div>
      {open && <div className="settings-section-body">{children}</div>}
    </div>
  );
}

export default function CompanyProfileCard({
  companyProfile, onCompanyChange, onLogoUpload, onQrUpload, onSignatureUpload, onStampUpload, onReset,
  companyProfiles, activeProfileId, userPlan, onSwitchProfile, onAddProfile, onDeleteProfile,
  onCountryChange,
}) {
  const { dialCode, number: phoneNumber } = parsePhone(companyProfile.phone || "");
  const countryCode = resolveCompanyCountry(companyProfile);
  const isUAE = countryCode === "AE";
  const [addingCompany, setAddingCompany] = useState(false);
  const [countryBusy, setCountryBusy] = useState(false);
  const [countryError, setCountryError] = useState("");

  async function handleCountrySelect(code) {
    if (code === countryCode || !onCountryChange) return;
    setCountryError("");
    setCountryBusy(true);
    try {
      const res = await onCountryChange(code);
      if (res && !res.allowed) setCountryError(res.reason || "Country cannot be changed.");
    } catch (err) {
      setCountryError(err?.message || "Could not change country.");
    } finally {
      setCountryBusy(false);
    }
  }
  function handleDialCode(e) { onCompanyChange("phone", `${e.target.value} ${phoneNumber}`); }
  function handlePhoneNumber(e) { onCompanyChange("phone", `${dialCode} ${e.target.value}`); }

  const planId = userPlan?.planId || "starter";
  const profileLimit = PLANS[planId]?.companyProfileLimit ?? 1;
  const canAdd = companyProfiles ? companyProfiles.length < profileLimit : false;
  const isMulti = companyProfiles && companyProfiles.length > 0;

  function handleGSTChange(v) {
    onCompanyChange("gst", v);
    if (v.length >= 2) {
      const code = extractStateCodeFromGST(v);
      const state = code ? getStateByCode(code) : null;
      if (state) {
        onCompanyChange("sellerStateCode", state.code);
        onCompanyChange("sellerStateName", state.name);
      }
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Profile switcher */}
      {isMulti && (
        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: "var(--radius)", padding: "14px 16px",
        }}>
          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
            Company Profiles
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            {companyProfiles.map((p, idx) => {
              const isActive = p.id === activeProfileId;
              const initials = (p.profile_data?.name || `C${idx + 1}`).slice(0, 2).toUpperCase();
              return (
                <div key={p.id} style={{ display: "flex", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => onSwitchProfile(p.id)}
                    style={{
                      display: "flex", alignItems: "center", gap: 7,
                      padding: "6px 12px 6px 8px",
                      borderRadius: companyProfiles.length > 1 ? "8px 0 0 8px" : 8,
                      borderTop: `1.5px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                      borderBottom: `1.5px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                      borderLeft: `1.5px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                      borderRight: companyProfiles.length > 1 ? "none" : `1.5px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                      background: isActive ? "var(--accent-soft)" : "var(--surface2)",
                      color: isActive ? "var(--accent)" : "var(--text2)",
                      fontWeight: isActive ? 700 : 500, fontSize: "0.82rem", cursor: "pointer",
                    }}
                  >
                    <div style={{
                      width: 20, height: 20, borderRadius: 5, flexShrink: 0,
                      background: isActive ? "var(--accent)" : "var(--border)",
                      color: isActive ? "#fff" : "var(--muted)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "0.58rem", fontWeight: 800,
                    }}>{initials}</div>
                    {p.profile_data?.name || `Company ${idx + 1}`}
                  </button>
                  {companyProfiles.length > 1 && (
                    <button
                      type="button"
                      title="Delete this profile"
                      onClick={() => {
                        if (!window.confirm(`Delete "${p.profile_data?.name || `Company ${idx + 1}`}"?`)) return;
                        onDeleteProfile(p.id);
                      }}
                      style={{
                        padding: "6px 8px", borderRadius: "0 8px 8px 0",
                        borderTop: `1.5px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                        borderBottom: `1.5px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                        borderRight: `1.5px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                        borderLeft: "1px solid var(--border)",
                        background: isActive ? "var(--accent-soft)" : "var(--surface2)",
                        color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center",
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
            {canAdd ? (
              addingCompany ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>New company in:</span>
                  {listCountries().map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => { setAddingCompany(false); onAddProfile(c.code); }}
                      style={{
                        padding: "6px 12px", borderRadius: 8, border: "1.5px solid var(--accent)",
                        background: "var(--accent-soft)", color: "var(--accent)",
                        fontSize: "0.8rem", fontWeight: 600, cursor: "pointer",
                      }}
                    >
                      <CountryChip code={c.code} size={13} />
                    </button>
                  ))}
                  <button type="button" className="ghost-button" style={{ fontSize: "0.78rem" }}
                    onClick={() => setAddingCompany(false)}>Cancel</button>
                </div>
              ) : (
              <button
                type="button"
                onClick={() => setAddingCompany(true)}
                style={{
                  display: "flex", alignItems: "center", gap: 5,
                  padding: "6px 12px", borderRadius: 8,
                  border: "1.5px dashed var(--accent)",
                  background: "transparent", color: "var(--accent)",
                  fontSize: "0.82rem", fontWeight: 600, cursor: "pointer",
                }}
              >
                <Plus size={13} /> Add Company
              </button>
              )
            ) : (
              <span style={{ fontSize: "0.72rem", color: "var(--muted)", padding: "6px 10px", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8 }}>
                🔒 {profileLimit} max on {PLANS[planId]?.name}
              </span>
            )}
          </div>
          <div style={{ fontSize: "0.7rem", color: "var(--muted-light)" }}>
            {companyProfiles.length} / {profileLimit} profile{profileLimit !== 1 ? "s" : ""} used
          </div>
        </div>
      )}

      {/* Country & Tax Jurisdiction */}
      <Section icon={<Globe size={14} />} title={<>Country &amp; Tax Jurisdiction —&nbsp;<CountryChip profile={companyProfile} size={15} /></>}>
        <div style={{ paddingTop: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {listCountries().map((c) => {
              const active = c.code === countryCode;
              return (
                <button
                  key={c.code}
                  type="button"
                  disabled={countryBusy}
                  onClick={() => handleCountrySelect(c.code)}
                  style={{
                    padding: "10px 14px", borderRadius: 10, textAlign: "left", cursor: countryBusy ? "wait" : "pointer",
                    border: `1.5px solid ${active ? "var(--accent)" : "var(--border)"}`,
                    background: active ? "var(--accent-soft)" : "var(--surface2)",
                    color: active ? "var(--accent)" : "var(--text2)", minWidth: 200,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: "0.88rem", display: "flex", alignItems: "center", gap: 6 }}>
                    <CountryCodePill code={c.code} size={15} /> {c.name}
                  </div>
                  <div style={{ fontSize: "0.74rem", opacity: 0.85 }}>
                    {c.taxSystemLabel} · {c.registration.label} · {c.currency.code}
                  </div>
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: "0.74rem", color: "var(--muted)", marginTop: 8, lineHeight: 1.5 }}>
            The country sets this company's tax system, currency, invoice format and reports.
            It can only be changed while the company has no invoices, credit notes or customers.
          </div>
          {countryError && (
            <div style={{ fontSize: "0.78rem", color: "var(--danger, #dc2626)", marginTop: 8, lineHeight: 1.5 }}>
              {countryError}
            </div>
          )}
        </div>
      </Section>

      {/* Brand & Identity */}
      <Section icon={<Building2 size={14} />} title="Brand & Identity" defaultOpen={true}>
        {/* Logo */}
        <div className="logo-editor" style={{ marginTop: 16 }}>
          <img className="logo-preview" src={companyProfile.logo} alt={companyProfile.name} />
          <div className="logo-upload-label">
            <span>Company Logo</span>
            <input type="file" accept="image/*" onChange={onLogoUpload} style={{ fontSize: "0.82rem" }} />
          </div>
        </div>
        <div className="settings-field-grid">
          <label className="field">
            <span>Company name</span>
            <input value={companyProfile.name} onChange={(e) => onCompanyChange("name", e.target.value)} />
          </label>
          <label className="field">
            <span>Tagline</span>
            <input value={companyProfile.tagline} onChange={(e) => onCompanyChange("tagline", e.target.value)} />
          </label>
          <label className="field field-span-2">
            <span>Address line 1</span>
            <input value={companyProfile.addressLine1} onChange={(e) => onCompanyChange("addressLine1", e.target.value)} />
          </label>
          <label className="field field-span-2">
            <span>Address line 2</span>
            <input value={companyProfile.addressLine2} onChange={(e) => onCompanyChange("addressLine2", e.target.value)} />
          </label>
          <label className="field">
            <span>City</span>
            <input value={companyProfile.city || ""} onChange={(e) => onCompanyChange("city", e.target.value)} />
          </label>
          <label className="field">
            <span>State</span>
            <input value={companyProfile.state || ""} onChange={(e) => onCompanyChange("state", e.target.value)} />
          </label>
          <label className="field">
            <span>Pincode</span>
            <input value={companyProfile.pincode || ""} onChange={(e) => onCompanyChange("pincode", e.target.value)} maxLength={10} />
          </label>
          <label className="field">
            <span>Country</span>
            <input value={companyProfile.country || ""} onChange={(e) => onCompanyChange("country", e.target.value)} />
          </label>
          <label className="field">
            <span>Email</span>
            <input value={companyProfile.email} onChange={(e) => onCompanyChange("email", e.target.value)} />
          </label>
          <div className="field">
            <span>Phone</span>
            <div style={{ display: "flex", gap: 6 }}>
              <select value={dialCode} onChange={handleDialCode} style={{ width: 120, flexShrink: 0 }}>
                {COUNTRY_CODES.map((c) => (
                  <option key={c.name} value={c.code}>{c.code} {c.name}</option>
                ))}
              </select>
              <input style={{ flex: 1 }} value={phoneNumber} onChange={handlePhoneNumber} placeholder="Phone number" />
            </div>
          </div>
          <label className="field field-span-2">
            <span>Website</span>
            <input value={companyProfile.website || ""} onChange={(e) => onCompanyChange("website", e.target.value)} />
          </label>
        </div>
        {isUAE && <UAEAddressFields companyProfile={companyProfile} onCompanyChange={onCompanyChange} />}
      </Section>

      {/* Tax & Compliance */}
      <Section icon={<FileText size={14} />} title="Tax & Compliance">
        {isUAE ? (
          <UAETaxFields companyProfile={companyProfile} onCompanyChange={onCompanyChange} />
        ) : (
        <div className="settings-field-grid">
          <label className="field">
            <span>GST / GSTIN</span>
            <RestrictedInput field="gst" value={companyProfile.gst} onChange={handleGSTChange} placeholder="e.g. 24AABCM1234A1Z5" />
            {companyProfile.sellerStateCode && (
              <span style={{ fontSize: "0.7rem", color: "var(--muted)", marginTop: 2 }}>
                Seller state: {companyProfile.sellerStateName} ({companyProfile.sellerStateCode})
              </span>
            )}
          </label>
          <label className="field">
            <span>Seller State (for GST)</span>
            <select
              value={companyProfile.sellerStateCode || ""}
              onChange={(e) => {
                const state = INDIAN_STATES.find(s => s.code === e.target.value);
                onCompanyChange("sellerStateCode", e.target.value);
                onCompanyChange("sellerStateName", state?.name || "");
              }}
            >
              <option value="">— Select state —</option>
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>PAN</span>
            <RestrictedInput field="pan" value={companyProfile.pan} onChange={(v) => onCompanyChange("pan", v)} placeholder="e.g. AABCM1234A" />
          </label>
          <label className="field">
            <span>LUT Number</span>
            <RestrictedInput field="lut" value={companyProfile.lut} onChange={(v) => onCompanyChange("lut", v)} placeholder="10–15 characters" />
          </label>
          <label className="field">
            <span>IEC (Import Export Code)</span>
            <RestrictedInput field="iec" value={companyProfile.iec} onChange={(v) => onCompanyChange("iec", v)} placeholder="e.g. AABCM1234A" />
          </label>
          <label className="field">
            <span>UDYAM Registration</span>
            <RestrictedInput field="udyam" value={companyProfile.udyam} onChange={(v) => onCompanyChange("udyam", v)} placeholder="e.g. UDYAM-GJ-00-0000000" />
          </label>
          <label className="field">
            <span>LLPIN</span>
            <RestrictedInput field="llpId" value={companyProfile.llpId} onChange={(v) => onCompanyChange("llpId", v)} placeholder="8 characters" />
          </label>
          <label className="field">
            <span>CIN</span>
            <RestrictedInput field="cin" value={companyProfile.cin} onChange={(v) => onCompanyChange("cin", v)} placeholder="21 characters" />
          </label>
          <label className="field field-span-2">
            <span>Purpose Codes for Inward Remittance</span>
            <input value={companyProfile.purposeCodes || ""} onChange={(e) => onCompanyChange("purposeCodes", e.target.value)} />
          </label>
        </div>
        )}
      </Section>

      {/* Bank Details */}
      <Section icon={<CreditCard size={14} />} title="Bank Details">
        <div className="settings-field-grid">
          <label className="field">
            <span>Bank name</span>
            <input value={companyProfile.bankName} onChange={(e) => onCompanyChange("bankName", e.target.value)} />
          </label>
          <label className="field">
            <span>Account type</span>
            <input value={companyProfile.accountType} onChange={(e) => onCompanyChange("accountType", e.target.value)} />
          </label>
          <label className="field">
            <span>Account no.</span>
            <input value={companyProfile.accountNumber} onChange={(e) => onCompanyChange("accountNumber", e.target.value)} />
          </label>
          {isUAE ? (
            <label className="field">
              <span>IBAN</span>
              <input value={companyProfile.iban || ""} placeholder="AE + 21 digits"
                onChange={(e) => onCompanyChange("iban", e.target.value.toUpperCase().replace(/\s/g, ""))} />
            </label>
          ) : (
          <label className="field">
            <span>IFSC</span>
            <input value={companyProfile.ifsc} onChange={(e) => onCompanyChange("ifsc", e.target.value)} />
          </label>
          )}
          <label className="field">
            <span>BIC / Swift Code</span>
            <input value={companyProfile.swiftCode || ""} onChange={(e) => onCompanyChange("swiftCode", e.target.value)} />
          </label>
          <label className="field">
            <span>Branch</span>
            <input value={companyProfile.branch} onChange={(e) => onCompanyChange("branch", e.target.value)} />
          </label>
          <label className="field field-span-2">
            <span>Bank Address</span>
            <input value={companyProfile.bankAddress || ""} onChange={(e) => onCompanyChange("bankAddress", e.target.value)} placeholder="e.g. 123 Main Street, Manjalpur" />
          </label>
        </div>
      </Section>

      {/* Branding Assets */}
      <Section icon={<Image size={14} />} title="Branding Assets">
        <div className="settings-field-grid" style={{ paddingTop: 16 }}>
          {/* QR Code */}
          <div className="field">
            <span>Payment QR Code</span>
            <input type="file" accept="image/*" onChange={onQrUpload} style={{ fontSize: "0.82rem" }} />
            {companyProfile.qrCode && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
                <img src={companyProfile.qrCode} alt="QR preview" style={{ width: 52, height: 52, objectFit: "contain", border: "1px solid var(--border)", borderRadius: 6 }} />
                <button className="ghost-button" type="button" style={{ fontSize: "0.78rem" }} onClick={() => onCompanyChange("qrCode", "")}>Remove</button>
              </div>
            )}
          </div>

          {/* Signature */}
          <div className="field">
            <span>Signature Image</span>
            <input type="file" accept="image/*" onChange={onSignatureUpload} style={{ fontSize: "0.82rem" }} />
            {companyProfile.signatureImage && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
                <img src={companyProfile.signatureImage} alt="Signature" style={{ height: 44, maxWidth: 140, objectFit: "contain", border: "1px solid var(--border)", borderRadius: 6, background: "#fff", padding: 4 }} />
                <button className="ghost-button" type="button" style={{ fontSize: "0.78rem" }} onClick={() => onCompanyChange("signatureImage", "")}>Remove</button>
              </div>
            )}
          </div>

          {/* Stamp */}
          <div className="field">
            <span>Stamp Image</span>
            <input type="file" accept="image/*" onChange={onStampUpload} style={{ fontSize: "0.82rem" }} />
            {companyProfile.stampImage && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
                <img src={companyProfile.stampImage} alt="Stamp" style={{ height: 52, maxWidth: 140, objectFit: "contain", border: "1px solid var(--border)", borderRadius: 6, background: "#fff", padding: 4 }} />
                <button className="ghost-button" type="button" style={{ fontSize: "0.78rem" }} onClick={() => onCompanyChange("stampImage", "")}>Remove</button>
              </div>
            )}
          </div>

          {/* Signatory */}
          <label className="field">
            <span>Authorised Signatory Name</span>
            <input value={companyProfile.signatory || ""} onChange={(e) => onCompanyChange("signatory", e.target.value)} placeholder="e.g. John Doe" />
          </label>

          <label className="field field-span-2">
            <span>Default Declaration</span>
            <textarea rows="3" value={companyProfile.defaultDeclaration || ""} onChange={(e) => onCompanyChange("defaultDeclaration", e.target.value)} placeholder="e.g. Export of services under LUT without payment of IGST..." />
          </label>
        </div>
      </Section>

      {/* Reset */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="ghost-button" type="button" onClick={onReset} style={{ fontSize: "0.8rem" }}>
          Restore defaults
        </button>
      </div>
    </div>
  );
}
