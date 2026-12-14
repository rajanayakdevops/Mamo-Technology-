// ─────────────────────────────────────────────
// BrandLogo — the single source for the SmartBillingDesk logo.
//   variant="dark"  → navy wordmark, for light backgrounds (default)
//   variant="light" → white wordmark, for dark backgrounds (sidebar, dark footers)
//   variant="icon"  → document-and-arrow mark only
// Files: public/assets/sbd-logo-dark.png, sbd-logo-light.png, sbd-icon.png
// (cropped web versions of smartbillingdesk_dark.png / smartbillingdesk_light.png)
// ─────────────────────────────────────────────
const SOURCES = {
  dark: "/assets/sbd-logo-dark.png",
  light: "/assets/sbd-logo-light.png",
  icon: "/assets/sbd-icon.png",
};

export default function BrandLogo({ variant = "dark", height = 36, style, className, onClick }) {
  return (
    <img
      src={SOURCES[variant] || SOURCES.dark}
      alt="SmartBillingDesk"
      height={height}
      draggable={false}
      onClick={onClick}
      className={className}
      style={{ height, width: "auto", display: "block", userSelect: "none", cursor: onClick ? "pointer" : undefined, ...style }}
    />
  );
}
