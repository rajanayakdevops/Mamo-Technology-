// Strictly company-scoped data fetches for UAE reporting.
import { supabase } from "../../utils/supabaseClient";

/** Expenses of exactly this company (never legacy unscoped rows). Returns { rows, warning }. */
export async function fetchCompanyExpenses(companyId) {
  if (!companyId) return { rows: [], warning: null };
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { rows: [], warning: "Not signed in" };
  const { data, error } = await supabase.from("expenses").select("*")
    .eq("user_id", session.user.id).eq("company_id", companyId).order("expense_date", { ascending: false });
  if (error) {
    // Audit risk R6: expenses.company_id may be UUID while company ids are TEXT.
    return { rows: [], warning: `Purchases could not be loaded (${error.message}). Input VAT is shown as zero — see migration mc_004 notes.` };
  }
  return { rows: data || [], warning: null };
}
