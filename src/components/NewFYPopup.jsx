// ─────────────────────────────────────────────
// NewFYPopup.jsx — April 1 popup suggesting new FY creation
// ─────────────────────────────────────────────
import { useState } from "react";
import { Calendar, X, Plus } from "lucide-react";
import { useFY, suggestNextFYTitle, getFYDates } from "../utils/financialYearContext";
import { createFinancialYear } from "../utils/financialYearApi";

export default function NewFYPopup({ companyId, onNavigateToFY }) {
  const { activeFY, setShowNewFYPopup, loadFYs } = useFY();
  const [creating, setCreating] = useState(false);
  const [done, setDone] = useState(false);

  const nextTitle = activeFY ? suggestNextFYTitle(activeFY.title) : null;
  if (!nextTitle) return null;

  async function handleCreate() {
    const dates = getFYDates(nextTitle);
    if (!dates) return;
    setCreating(true);
    try {
      await createFinancialYear({
        title: nextTitle,
        start_date: dates.start_date,
        end_date: dates.end_date,
        is_active: false,
        companyId,
      });
      await loadFYs();
      setDone(true);
      setTimeout(() => {
        setShowNewFYPopup(false);
        onNavigateToFY?.();
      }, 1500);
    } catch (err) {
      console.error("[NewFYPopup]", err.message);
      setShowNewFYPopup(false);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="modal-overlay" style={{ zIndex: 9999 }}>
      <div className="modal-box" style={{ maxWidth: 400, textAlign: "center" }}>
        <button
          className="modal-close"
          type="button"
          onClick={() => setShowNewFYPopup(false)}
          style={{ position: "absolute", top: 12, right: 12 }}
        >
          <X size={16} />
        </button>
        <div style={{ padding: "24px 24px 8px" }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--accent-soft)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Calendar size={24} style={{ color: "var(--accent)" }} />
          </div>
          {done ? (
            <>
              <h3 style={{ marginBottom: 8 }}>Financial Year Created!</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.88rem" }}>
                {nextTitle} has been created. You can activate it from Financial Years.
              </p>
            </>
          ) : (
            <>
              <h3 style={{ marginBottom: 8 }}>New Financial Year Available</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.88rem", lineHeight: 1.6 }}>
                It's April 1st! Would you like to create <strong>{nextTitle}</strong>?
              </p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20 }}>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => setShowNewFYPopup(false)}
                >
                  Later
                </button>
                <button
                  type="button"
                  className="primary-button"
                  onClick={handleCreate}
                  disabled={creating}
                >
                  <Plus size={14} />
                  {creating ? "Creating…" : `Create ${nextTitle}`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
