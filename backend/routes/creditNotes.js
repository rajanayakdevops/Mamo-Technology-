// ─────────────────────────────────────────────
// backend/routes/creditNotes.js
// GET    /api/rest/v1/credit-notes
// POST   /api/rest/v1/credit-notes        (upsert)
// DELETE /api/rest/v1/credit-notes/:noteId
// ─────────────────────────────────────────────
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { supabase } from "../services/supabaseService.js";

const router = Router();
router.use(requireAuth);

const CreditNoteSchema = z.object({
  id:       z.string().min(1),
  note_data: z.record(z.unknown()).optional(),
}).passthrough();

// GET /api/rest/v1/credit-notes
router.get("/", async (req, res, next) => {
  try {
    const { page = 1, limit = 100 } = req.query;
    const companyId = req.headers["x-company-id"] || null;
    const from = (Number(page) - 1) * Number(limit);
    const to = from + Number(limit) - 1;

    let query = supabase
      .from("credit_notes")
      .select("*", { count: "exact" })
      .eq("user_id", req.user.id)
      .order("saved_at", { ascending: false })
      .range(from, to);

    if (companyId) query = query.eq("company_id", companyId);

    const { data, error, count } = await query;

    if (error) throw Object.assign(new Error(error.message), { status: 400 });

    const notes = (data || []).map((row) => ({ ...row.note_data, _rowId: row.id }));
    res.json({ success: true, data: notes, total: count || 0, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
});

// POST /api/rest/v1/credit-notes  (upsert by note_id)
router.post("/", async (req, res, next) => {
  try {
    const note = req.body;
    if (!note?.id) {
      return res.status(422).json({ success: false, message: "note.id is required." });
    }
    const companyId = req.headers["x-company-id"] || null;
    const row = {
      user_id:   req.user.id,
      note_id:   note.id,
      note_data: note,
      saved_at:  note.updatedAt || new Date().toISOString(),
    };
    if (companyId) row.company_id = companyId;

    const { error } = await supabase
      .from("credit_notes")
      .upsert(row, { onConflict: "note_id" });
    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.status(201).json({ success: true, message: "Credit note saved." });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rest/v1/credit-notes/:noteId
router.delete("/:noteId", async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("credit_notes")
      .delete()
      .eq("user_id", req.user.id)
      .eq("note_id", req.params.noteId);

    if (error) throw Object.assign(new Error(error.message), { status: 400 });
    res.json({ success: true, message: "Credit note deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
