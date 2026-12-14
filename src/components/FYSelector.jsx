// ─────────────────────────────────────────────
// FYSelector.jsx — Financial Year switcher dropdown
// Used in the topbar to switch the active FY context for filtering
// ─────────────────────────────────────────────
import { useState } from "react";
import { Calendar, ChevronDown, Lock, CheckCircle } from "lucide-react";
import { useFY } from "../utils/financialYearContext";

export default function FYSelector() {
  const { financialYears, selectedFY, activeFY, switchFY } = useFY();
  const [open, setOpen] = useState(false);

  const displayFY = selectedFY || activeFY;
  if (!displayFY && financialYears.length === 0) return null;

  const label = displayFY?.title || "Select FY";
  const isClosed = displayFY?.is_closed;

  return (
    <div className="fy-selector" style={{ position: "relative" }}>
      <button
        type="button"
        className={`fy-selector-btn ${isClosed ? "fy-selector-closed" : ""}`}
        onClick={() => setOpen((o) => !o)}
        title="Switch Financial Year"
      >
        <Calendar size={13} />
        <span className="fy-selector-label">{label}</span>
        {isClosed && <Lock size={11} style={{ color: "#ef4444" }} />}
        <ChevronDown size={12} className={open ? "rotated" : ""} />
      </button>

      {open && (
        <>
          <div
            style={{ position: "fixed", inset: 0, zIndex: 199 }}
            onClick={() => setOpen(false)}
          />
          <div className="fy-selector-menu">
            <div className="fy-selector-menu-label">Switch Financial Year</div>
            {financialYears.map((fy) => {
              const isSelected = displayFY?.id === fy.id;
              return (
                <button
                  key={fy.id}
                  type="button"
                  className={`fy-selector-option ${isSelected ? "active" : ""}`}
                  onClick={() => { switchFY(fy); setOpen(false); }}
                >
                  <div className="fy-selector-option-left">
                    {fy.is_closed ? (
                      <Lock size={12} style={{ color: "#ef4444" }} />
                    ) : fy.is_active ? (
                      <CheckCircle size={12} style={{ color: "#10b981" }} />
                    ) : (
                      <Calendar size={12} style={{ color: "var(--muted)" }} />
                    )}
                    <span>{fy.title}</span>
                  </div>
                  <div className="fy-selector-option-right">
                    {fy.is_active && !fy.is_closed && (
                      <span className="fy-badge fy-badge-active" style={{ fontSize: "0.65rem", padding: "1px 6px" }}>Active</span>
                    )}
                    {fy.is_closed && (
                      <span className="fy-badge fy-badge-closed" style={{ fontSize: "0.65rem", padding: "1px 6px" }}>Closed</span>
                    )}
                    {isSelected && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                </button>
              );
            })}
            {financialYears.length === 0 && (
              <div style={{ padding: "10px 14px", fontSize: "0.8rem", color: "var(--muted)" }}>
                No financial years found.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
