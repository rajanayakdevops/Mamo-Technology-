// ─────────────────────────────────────────────
// CountryChip — small country indicator that renders identically on every OS.
// (Flag emojis like 🇮🇳 / 🇦🇪 show as the letters "IN" / "AE" on Windows,
// so we draw a coloured code pill instead.)
// ─────────────────────────────────────────────
import { getCompanyCountryConfig, getCountryConfig } from "../../country/countries";

// Flags are drawn as inline SVG (3:2). Emoji flags are not rendered on Windows.

/** India — saffron / white / green with the navy 24-spoke Ashoka Chakra. */
function IndiaFlag() {
  const spokes = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 15 * Math.PI) / 180;
    return <line key={i} x1="45" y1="30" x2={45 + 8.6 * Math.cos(a)} y2={30 + 8.6 * Math.sin(a)} stroke="#000080" strokeWidth="0.7" />;
  });
  return (
    <>
      <rect width="90" height="20" fill="#FF9933" />
      <rect y="20" width="90" height="20" fill="#FFFFFF" />
      <rect y="40" width="90" height="20" fill="#138808" />
      <circle cx="45" cy="30" r="9" fill="none" stroke="#000080" strokeWidth="1.2" />
      <circle cx="45" cy="30" r="1.6" fill="#000080" />
      {spokes}
    </>
  );
}

/** United Arab Emirates — red hoist band, green / white / black stripes. */
function UAEFlag() {
  return (
    <>
      <rect width="90" height="20" fill="#00732F" />
      <rect y="20" width="90" height="20" fill="#FFFFFF" />
      <rect y="40" width="90" height="20" fill="#000000" />
      <rect width="22.5" height="60" fill="#FF0000" />
    </>
  );
}

const FLAGS = { IN: { Flag: IndiaFlag, name: "India" }, AE: { Flag: UAEFlag, name: "United Arab Emirates" } };

/** Country flag (kept under its original name so every existing usage shows the flag). */
export function CountryCodePill({ code, size = 16, dark = false }) {
  const entry = FLAGS[code];
  const h = size;
  const w = Math.round(size * 1.5);
  if (!entry) {
    return <span style={{ fontSize: Math.max(9, size * 0.55), fontWeight: 700 }}>{code}</span>;
  }
  const { Flag, name } = entry;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 90 60"
      role="img"
      aria-label={`Flag of ${name}`}
      style={{
        flexShrink: 0,
        borderRadius: 2,
        display: "inline-block",
        verticalAlign: "middle",
        boxShadow: dark ? "0 0 0 1px rgba(255,255,255,0.25)" : "0 0 0 1px rgba(15,23,42,0.18)",
      }}
    >
      <title>{name}</title>
      <Flag />
    </svg>
  );
}

/** "[IN] India · GST · INR" — pass either a profile_data object or a country code. */
export default function CountryChip({ profile, code, size = 14, style = {}, short = true, dark = false }) {
  const cfg = code ? getCountryConfig(code) : getCompanyCountryConfig(profile);
  const name = short && cfg.code === "AE" ? "UAE" : cfg.name;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...style }}>
      <CountryCodePill code={cfg.code} size={size} dark={dark} />
      <span>{name} · {cfg.taxSystemLabel} · {cfg.currency.code}</span>
    </span>
  );
}
