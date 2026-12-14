// ─────────────────────────────────────────────
// UAECompanyFields — UAE-only company setup fields.
// Rendered by CompanyProfileCard only when the company's country is UAE.
// All values live in profile_data (no DB migration needed).
// ─────────────────────────────────────────────
import { UAE_EMIRATES, validateTaxRegistration } from "../../country/countries";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

const BUSINESS_TYPES = ["LLC", "Sole Establishment", "Civil Company", "Free Zone Company (FZE/FZCO/FZ-LLC)",
  "Branch of Foreign Company", "Public Joint Stock Company", "Private Joint Stock Company", "Other"];

export function UAEAddressFields({ companyProfile: p, onCompanyChange: set }) {
  return (
    <div className="settings-field-grid" style={{ marginTop: 12 }}>
      <label className="field">
        <span>Legal company name</span>
        <input value={p.legalName || ""} onChange={(e) => set("legalName", e.target.value)}
          placeholder="As on trade licence" />
      </label>
      <label className="field">
        <span>Trade name</span>
        <input value={p.tradeName || ""} onChange={(e) => set("tradeName", e.target.value)} />
      </label>
      <label className="field">
        <span>Business type</span>
        <select value={p.businessType || ""} onChange={(e) => set("businessType", e.target.value)}>
          <option value="">— Select —</option>
          {BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Emirate</span>
        <select value={p.emirate || ""} onChange={(e) => set("emirate", e.target.value)}>
          <option value="">— Select emirate —</option>
          {UAE_EMIRATES.map((em) => <option key={em.code} value={em.name}>{em.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Building</span>
        <input value={p.building || ""} onChange={(e) => set("building", e.target.value)} />
      </label>
      <label className="field">
        <span>Street</span>
        <input value={p.street || ""} onChange={(e) => set("street", e.target.value)} />
      </label>
      <label className="field">
        <span>Area</span>
        <input value={p.area || ""} onChange={(e) => set("area", e.target.value)} />
      </label>
      <label className="field">
        <span>PO Box</span>
        <input value={p.poBox || ""} onChange={(e) => set("poBox", e.target.value)} maxLength={10} />
      </label>
    </div>
  );
}

export function UAETaxFields({ companyProfile: p, onCompanyChange: set }) {
  const trnError = validateTaxRegistration("AE", p.trn);
  const registered = Boolean(p.vatRegistered);

  return (
    <div className="settings-field-grid">
      <label className="field field-span-2" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input type="checkbox" checked={registered} style={{ width: "auto" }}
          onChange={(e) => set("vatRegistered", e.target.checked)} />
        <span style={{ margin: 0 }}>This company is registered for UAE VAT</span>
      </label>

      {!registered && (
        <div className="field-span-2" style={{ fontSize: "0.78rem", color: "var(--muted)", lineHeight: 1.5 }}>
          Not VAT registered: invoices will be issued without VAT and must not be titled "Tax Invoice".
        </div>
      )}

      {registered && (
        <>
          <label className="field">
            <span>TRN (Tax Registration Number)</span>
            <input value={p.trn || ""} inputMode="numeric" maxLength={15} placeholder="15 digits"
              onChange={(e) => set("trn", e.target.value.replace(/\D/g, "").slice(0, 15))}
              style={trnError ? { borderColor: "var(--danger, #dc2626)" } : {}} />
            {trnError && <span style={{ fontSize: "0.7rem", color: "var(--danger, #dc2626)" }}>{trnError}</span>}
          </label>
          <label className="field">
            <span>VAT registration date</span>
            <input type="date" value={p.vatRegistrationDate || ""} onChange={(e) => set("vatRegistrationDate", e.target.value)} />
          </label>
          <label className="field">
            <span>VAT filing period</span>
            <select value={p.vatFilingPeriod || "quarterly"} onChange={(e) => set("vatFilingPeriod", e.target.value)}>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
            <span style={{ fontSize: "0.7rem", color: "var(--muted)" }}>As assigned by the FTA</span>
          </label>
          <label className="field">
            <span>First VAT period starts</span>
            <input type="date" value={p.vatPeriodAnchorDate || ""} onChange={(e) => set("vatPeriodAnchorDate", e.target.value)} />
          </label>
          <label className="field">
            <span>Default pricing</span>
            <select value={p.pricesIncludeVat ? "inclusive" : "exclusive"}
              onChange={(e) => set("pricesIncludeVat", e.target.value === "inclusive")}>
              <option value="exclusive">Prices exclude VAT</option>
              <option value="inclusive">Prices include VAT</option>
            </select>
          </label>
          <label className="field">
            <span>VAT rounding</span>
            <select value={p.vatRoundingMode || "category"} onChange={(e) => set("vatRoundingMode", e.target.value)}>
              <option value="category">Per VAT category (recommended)</option>
              <option value="line">Per line</option>
            </select>
          </label>
        </>
      )}

      <label className="field">
        <span>Financial year starts</span>
        <select value={p.financialYearStartMonth || 1}
          onChange={(e) => set("financialYearStartMonth", Number(e.target.value))}>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Currency</span>
        <input value="AED — UAE Dirham" readOnly />
      </label>
    </div>
  );
}
