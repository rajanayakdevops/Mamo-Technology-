// ─────────────────────────────────────────────
// creditNotes.js — Credit Note CRUD via Supabase
// Uses a dedicated `credit_notes` table, one row
// per note — same pattern as the invoices table.
//
// Required table (run once in Supabase SQL editor):
//   create table if not exists credit_notes (
//     id            bigserial primary key,
//     user_id       uuid not null references auth.users(id) on delete cascade,
//     note_id       text not null unique,
//     note_data     jsonb not null,
//     saved_at      timestamptz default now()
//   );
//   create index on credit_notes(user_id);
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";

async function getUserId() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return session.user.id;
}

/** Fetch all credit notes for the current user, optionally scoped to a company.
 *  Includes rows where company_id IS NULL (pre-migration data) so existing data is never hidden. */
export async function fetchCreditNotes(companyId = null, { includeLegacy = true } = {}) {
  const userId = await getUserId();
  let query = supabase
    .from("credit_notes")
    .select("*")
    .eq("user_id", userId)
    .order("saved_at", { ascending: false });

  if (companyId) {
    // includeLegacy=false for non-India companies: never show pre-migration (NULL company) rows
    query = includeLegacy
      ? query.or(`company_id.eq.${companyId},company_id.is.null`)
      : query.eq("company_id", companyId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map((row) => ({ ...row.note_data, _rowId: row.id }));
}

/** Upsert a single credit note (insert or update by note_id). Attaches company_id when provided. */
export async function saveCreditNote(note, companyId = null) {
  const userId = await getUserId();
  const row = {
    user_id:   userId,
    note_id:   note.id,
    note_data: note,
    saved_at:  note.updatedAt || new Date().toISOString(),
  };
  if (companyId) row.company_id = companyId;

  const { error } = await supabase
    .from("credit_notes")
    .upsert(row, { onConflict: "note_id" });
  if (error) throw new Error(error.message);
}

/** Delete a single credit note by its note id. */
export async function deleteCreditNote(noteId) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("credit_notes")
    .delete()
    .eq("user_id", userId)
    .eq("note_id", noteId);
  if (error) throw new Error(error.message);
}

/** Generate a sequential credit note number */
export function generateCreditNoteNumber(existing) {
  const now = new Date();
  const yr = now.getFullYear();
  const mo = now.getMonth() + 1;
  const fy = mo >= 4 ? yr : yr - 1;
  const fyStr = `${fy}/${String(fy + 1).slice(-2)}`;
  const count = (existing || []).length + 1;
  return `CN-${String(count).padStart(3, "0")}-${fyStr}`;
}

/** Build a default credit note (optionally pre-filled from an invoice) */
export function buildDefaultCreditNote(existing, invoice = null) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `CN-${Date.now()}`,
    creditNoteNumber: generateCreditNoteNumber(existing),
    linkedInvoiceId: invoice?.id || "",
    linkedInvoiceNumber: invoice?.invoiceNumber || "",
    issueDate: today,
    status: "Draft", // Draft | Issued | Applied | Cancelled
    reason: "Return",
    notes: "",
    currency: invoice?.currency || "INR",
    taxType: invoice?.taxType || "INTER_STATE", // INTER_STATE or INTRA_STATE
    customerName: invoice?.buyer?.customerName || invoice?.buyer?.companyName || "",
    customerAddress: invoice?.buyer?.addressLine1 || "",
    customerGST: invoice?.buyer?.taxId || "",
    items: invoice?.items
      ? invoice.items.map((it) => ({
          id: `cni-${crypto.randomUUID()}`,
          description: it.description || "",
          quantity: it.quantity || 1,
          rate: it.rateInr || 0,
          taxPct: invoice?.gstRate || 0,
        }))
      : [{ id: `cni-${crypto.randomUUID()}`, description: "", quantity: 1, rate: 0, taxPct: 0 }],
    subtotal: 0,
    taxAmount: 0,
    totalAmount: 0,
    remainingAmount: 0,
    applications: [],
    createdAt: today,
    updatedAt: today,
  };
}

/** Compute totals for a credit note */
export function calcCreditNoteTotals(cn) {
  const subtotal = (cn.items || []).reduce((s, it) =>
    s + Number(it.quantity || 0) * Number(it.rate || 0), 0);
  const taxAmount = (cn.items || []).reduce((s, it) => {
    const lineAmt = Number(it.quantity || 0) * Number(it.rate || 0);
    return s + lineAmt * (Number(it.taxPct || 0) / 100);
  }, 0);
  const totalAmount = subtotal + taxAmount;
  const appliedAmount = (cn.applications || []).reduce((s, a) => s + Number(a.appliedAmount || 0), 0);
  const remainingAmount = Math.max(0, totalAmount - appliedAmount);
  return { subtotal, taxAmount, totalAmount, remainingAmount };
}
