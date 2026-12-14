// ─────────────────────────────────────────────
// companyContext.jsx — Company-scoped workspace context
// Provides activeCompanyId + switcher to the entire app.
// ─────────────────────────────────────────────
import { createContext, useContext, useState, useCallback } from "react";

const CompanyContext = createContext(null);

export function CompanyProvider({ children }) {
  const [activeCompanyId, setActiveCompanyId] = useState(null);

  const switchCompany = useCallback((id) => {
    setActiveCompanyId(id);
  }, []);

  return (
    <CompanyContext.Provider value={{ activeCompanyId, setActiveCompanyId, switchCompany }}>
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const ctx = useContext(CompanyContext);
  if (!ctx) throw new Error("useCompany must be used inside <CompanyProvider>");
  return ctx;
}
