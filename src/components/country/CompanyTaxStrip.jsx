// ─────────────────────────────────────────────
// CompanyTaxStrip — dashboard row showing the active company's tax
// jurisdiction (country, tax system, currency, registration, region).
// Purely informational; reads profile_data only.
// ─────────────────────────────────────────────
import { getCompanyCountryConfig } from "../../country/countries";
import { CountryCodePill } from "./CountryChip";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

function Item({ label, value, warn }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: "0.66rem", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--muted)" }}>
        {label}
      </span>
      <span style={{ fontSize: "0.82rem", fontWeight: 600, color: warn ? "var(--warning, #b45309)" : "var(--text, #0f172a)",
        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {value}
      </span>
    </div>
  );
}

function StatusRow({ name, status, tone }) {
  const colors = {
    next: { bg: "#ede9fe", fg: "#6d28d9" },
    planned: { bg: "#f1f5f9", fg: "#475569" },
    off: { bg: "#fef3c7", fg: "#92400e" },
  }[tone];
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "6px 0",
      borderTop: "1px solid var(--border)", fontSize: "0.8rem" }}>
      <span>{name}</span>
      <span style={{ fontSize: "0.7rem", fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: colors.bg, color: colors.fg, whiteSpace: "nowrap" }}>
        {status}
      </span>
    </div>
  );
}

export default function CompanyTaxStrip({ companyProfile = {}, onOpenSettings }) {
  const cfg = getCompanyCountryConfig(companyProfile);
  const isUAE = cfg.code === "AE";

  const items = isUAE
    ? [
        { label: "Tax system", value: companyProfile.vatRegistered ? "UAE VAT · 5% standard" : "UAE VAT · not registered" },
        { label: "TRN", value: companyProfile.vatRegistered ? (companyProfile.trn || "Not set") : "—",
          warn: companyProfile.vatRegistered && !companyProfile.trn },
        { label: "Emirate", value: companyProfile.emirate || "Not set", warn: !companyProfile.emirate },
        { label: "Currency", value: "AED — UAE Dirham" },
        { label: "VAT filing", value: companyProfile.vatRegistered ? (companyProfile.vatFilingPeriod === "monthly" ? "Monthly" : "Quarterly") : "—" },
        { label: "Financial year", value: `Starts ${MONTHS[(companyProfile.financialYearStartMonth || 1) - 1]}` },
      ]
    : [
        { label: "Tax system", value: "GST · CGST / SGST / IGST" },
        { label: "GSTIN", value: companyProfile.gst || "Not set", warn: !companyProfile.gst },
        { label: "Seller state", value: companyProfile.sellerStateName
            ? `${companyProfile.sellerStateName} (${companyProfile.sellerStateCode})` : "Not set",
          warn: !companyProfile.sellerStateName },
        { label: "Currency", value: "INR — Indian Rupee" },
        { label: "Financial year", value: "April – March" },
      ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap",
        background: "var(--surface, #fff)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "12px 16px",
        boxShadow: "var(--shadow-xs)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, paddingRight: 16, borderRight: "1px solid var(--border)" }}>
          <CountryCodePill code={cfg.code} size={22} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "0.66rem", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--muted)" }}>
              Tax jurisdiction
            </span>
            <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{cfg.name}</span>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${items.length}, minmax(110px, auto))`, gap: 18, flex: 1, overflowX: "auto" }}>
          {items.map((it) => <Item key={it.label} {...it} />)}
        </div>
        {onOpenSettings && (
          <button type="button" className="secondary-button" onClick={onOpenSettings}>
            Tax settings
          </button>
        )}
      </div>

    </div>
  );
}
