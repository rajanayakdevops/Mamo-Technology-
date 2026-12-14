// ─────────────────────────────────────────────
// financialYearContext.jsx
// Provides active Financial Year + FY list to the entire app.
// ─────────────────────────────────────────────
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { supabase } from "./supabaseClient";

const FYContext = createContext(null);

export function FYProvider({ children, userId, companyId }) {
  const [financialYears, setFinancialYears] = useState([]);
  const [activeFY, setActiveFY] = useState(null);
  const [selectedFY, setSelectedFY] = useState(null); // for dashboard/filter switching
  const [loading, setLoading] = useState(false);
  const [showNewFYPopup, setShowNewFYPopup] = useState(false);

  const loadFYs = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      let query = supabase
        .from("financial_years")
        .select("*")
        .eq("user_id", userId)
        .order("start_date", { ascending: false });

      if (companyId) {
        query = query.or(`company_id.eq.${companyId},company_id.is.null`);
      }

      const { data, error } = await query;
      if (error) throw error;

      const fys = data || [];
      setFinancialYears(fys);

      const active = fys.find((f) => f.is_active && !f.is_closed) || fys[0] || null;
      setActiveFY(active);

      // Keep selectedFY in sync — if it was set, find the updated version
      setSelectedFY((prev) => {
        if (!prev) return active;
        const updated = fys.find((f) => f.id === prev.id);
        return updated || active;
      });

      // Check if we should show the "New FY available" popup
      if (active) {
        const now = new Date();
        const endDate = new Date(active.end_date);
        const nextFYTitle = suggestNextFYTitle(active.title);
        const nextExists = fys.some((f) => f.title === nextFYTitle);
        // Show popup on April 1 if next FY doesn't exist yet
        if (
          now.getMonth() === 3 && // April (0-indexed)
          now.getDate() === 1 &&
          !nextExists
        ) {
          setShowNewFYPopup(true);
        }
      }
    } catch (err) {
      console.error("[FY] Failed to load financial years:", err.message);
    } finally {
      setLoading(false);
    }
  }, [userId, companyId]);

  useEffect(() => {
    loadFYs();
  }, [loadFYs]);

  const switchFY = useCallback((fy) => {
    setSelectedFY(fy);
  }, []);

  return (
    <FYContext.Provider
      value={{
        financialYears,
        activeFY,
        selectedFY,
        loading,
        showNewFYPopup,
        setShowNewFYPopup,
        loadFYs,
        switchFY,
      }}
    >
      {children}
    </FYContext.Provider>
  );
}

export function useFY() {
  const ctx = useContext(FYContext);
  if (!ctx) throw new Error("useFY must be used inside <FYProvider>");
  return ctx;
}

// ── Helpers ───────────────────────────────────────────────────────

/** Returns the current Indian FY title, e.g. "FY 2025-26" */
export function getCurrentFYTitle() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const startYear = month >= 4 ? year : year - 1;
  return `FY ${startYear}-${String(startYear + 1).slice(-2)}`;
}

/** Given a FY title like "FY 2025-26", returns the next one "FY 2026-27" */
export function suggestNextFYTitle(currentTitle) {
  const match = currentTitle?.match(/FY (\d{4})-(\d{2})/);
  if (!match) return null;
  const startYear = parseInt(match[1], 10) + 1;
  return `FY ${startYear}-${String(startYear + 1).slice(-2)}`;
}

/** Returns start/end dates for a given FY title */
export function getFYDates(title) {
  const match = title?.match(/FY (\d{4})-(\d{2})/);
  if (!match) return null;
  const startYear = parseInt(match[1], 10);
  return {
    start_date: `${startYear}-04-01`,
    end_date: `${startYear + 1}-03-31`,
  };
}

/** Returns the FY-based invoice number prefix, e.g. "FY25-26" */
export function getFYInvoicePrefix(fyTitle) {
  const match = fyTitle?.match(/FY (\d{4})-(\d{2})/);
  if (!match) return "";
  return `FY${String(match[1]).slice(-2)}-${match[2]}`;
}

/** Format a FY for display */
export function formatFYLabel(fy) {
  if (!fy) return "No FY";
  return fy.title;
}
