// ─────────────────────────────────────────────
// Shared UI primitives for the multi-country screens. They reuse the app's
// existing CSS variables and classes (topbar, page-body, primary-button…)
// so new pages match the current SmartBillingDesk design.
// ─────────────────────────────────────────────
import { Menu, X } from "lucide-react";
import { formatCurrency } from "../../country/currency";

export const money = (v, cur = "AED") => formatCurrency(v ?? 0, cur);
export const fmtDate = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");

export function PageTopbar({ title, subtitle, onMenuToggle, actions }) {
  return (
    <div className="topbar">
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
        {onMenuToggle && (
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu"><Menu size={18} /></button>
        )}
        <div className="topbar-left-block">
          <div className="topbar-title">{title}</div>
          {subtitle && <div className="topbar-subtitle">{subtitle}</div>}
        </div>
      </div>
      {actions && <div className="topbar-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, style, bodyStyle }) {
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", boxShadow: "var(--shadow-xs)", ...style }}>
      {(title || actions) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: "1px solid var(--border)", flexWrap: "wrap" }}>
          <div>
            {title && <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{title}</div>}
            {subtitle && <div style={{ fontSize: "0.76rem", color: "var(--muted)", marginTop: 2 }}>{subtitle}</div>}
          </div>
          {actions && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{actions}</div>}
        </div>
      )}
      <div style={{ padding: 16, ...bodyStyle }}>{children}</div>
    </div>
  );
}

export function Kpi({ label, value, hint, tone = "default" }) {
  const color = { default: "var(--text)", good: "var(--success)", bad: "var(--danger)", accent: "var(--accent)", warn: "#b45309" }[tone];
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "14px 16px", minWidth: 0 }}>
      <div style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--muted)" }}>{label}</div>
      <div style={{ fontSize: "1.25rem", fontWeight: 800, color, marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{value}</div>
      {hint && <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginTop: 2 }}>{hint}</div>}
    </div>
  );
}

export const KpiGrid = ({ children, min = 180 }) => (
  <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: 12 }}>{children}</div>
);

const BADGE_TONES = {
  draft: ["var(--surface3)", "var(--text2)"], issued: ["var(--info-soft)", "#1d4ed8"], paid: ["var(--success-soft)", "#047857"],
  partial: ["var(--warning-soft)", "#92400e"], unpaid: ["var(--danger-soft)", "#b91c1c"], cancelled: ["var(--surface3)", "var(--muted)"],
  active: ["var(--success-soft)", "#047857"], expired: ["var(--danger-soft)", "#b91c1c"], ready: ["var(--accent-soft)", "var(--accent)"],
  error: ["var(--danger-soft)", "#b91c1c"], test: ["var(--warning-soft)", "#92400e"], off: ["var(--warning-soft)", "#92400e"],
};
export function Badge({ children, tone }) {
  const [bg, fg] = BADGE_TONES[tone || String(children).toLowerCase()] || BADGE_TONES.draft;
  return <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 4, fontSize: "0.7rem", fontWeight: 700, background: bg, color: fg, whiteSpace: "nowrap", boxShadow: "inset 0 0 0 1px rgba(15,23,42,0.06)" }}>{children}</span>;
}

export function Table({ columns, rows, empty = "Nothing here yet.", onRowClick, footer }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={{ textAlign: c.align || "left", padding: "9px 10px", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.04em",
                textTransform: "uppercase", color: "var(--muted)", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap", background: "var(--surface2)" }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>{empty}</td></tr>
          )}
          {rows.map((r, i) => (
            <tr key={r.id || r.key || i} onClick={onRowClick ? () => onRowClick(r) : undefined}
              style={{ cursor: onRowClick ? "pointer" : "default", borderBottom: "1px solid var(--border)" }}>
              {columns.map((c) => (
                <td key={c.key} style={{ padding: "9px 10px", textAlign: c.align || "left", whiteSpace: c.wrap ? "normal" : "nowrap", verticalAlign: "middle" }}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer}
      </table>
    </div>
  );
}

export function Modal({ title, onClose, children, footer, width = 720 }) {
  return (
    <div className="modal-overlay">
      <div className="modal-container" style={{ width: `min(100%, ${width}px)`, maxHeight: "92vh", display: "flex", flexDirection: "column" }}>
        <div className="modal-header">
          <h2 className="modal-title" style={{ margin: 0 }}>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="modal-body" style={{ overflowY: "auto", flex: 1 }}>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ErrorList({ errors = [], warnings = [] }) {
  if (!errors.length && !warnings.length) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, margin: "8px 0" }}>
      {errors.length > 0 && (
        <div style={{ background: "var(--danger-soft)", color: "#991b1b", borderRadius: 8, padding: "8px 12px", fontSize: "0.8rem" }}>
          <b>Fix before continuing:</b>
          <ul style={{ margin: "4px 0 0 16px", padding: 0 }}>{errors.map((e, i) => <li key={i}>{e.message}</li>)}</ul>
        </div>
      )}
      {warnings.length > 0 && (
        <div style={{ background: "var(--warning-soft)", color: "#92400e", borderRadius: 8, padding: "8px 12px", fontSize: "0.8rem" }}>
          <ul style={{ margin: 0, paddingLeft: 16 }}>{warnings.map((e, i) => <li key={i}>{e.message}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

export function Notice({ tone = "info", children }) {
  const [bg, fg] = { info: ["var(--info-soft)", "#1e40af"], warn: ["var(--warning-soft)", "#92400e"], ok: ["var(--success-soft)", "#065f46"] }[tone];
  return <div style={{ background: bg, color: fg, borderRadius: 10, padding: "10px 14px", fontSize: "0.8rem", lineHeight: 1.5 }}>{children}</div>;
}

export function downloadText(filename, text, mime = "text/plain") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const inputStyle = { width: "100%" };
