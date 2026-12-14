import { useState } from "react";
import { Plus, Trash2, Pencil, Check, X } from "lucide-react";

const VARIABLES = ["{{invoiceNumber}}", "{{buyerName}}", "{{amount}}", "{{invoiceDate}}", "{{companyName}}"];

const emptyTemplate = { name: "", subject: "", body: "" };

export default function EmailTemplatesCard({ templates, onTemplatesChange }) {
  const [editing, setEditing] = useState(null); // null | "new" | template id
  const [form, setForm] = useState(emptyTemplate);
  const [error, setError] = useState("");

  function startNew() {
    setForm(emptyTemplate);
    setEditing("new");
    setError("");
  }

  function startEdit(tpl) {
    setForm({ name: tpl.name, subject: tpl.subject, body: tpl.body });
    setEditing(tpl.id);
    setError("");
  }

  function cancel() {
    setEditing(null);
    setForm(emptyTemplate);
    setError("");
  }

  function save() {
    if (!form.name.trim()) { setError("Template name is required."); return; }
    if (!form.subject.trim()) { setError("Subject is required."); return; }
    if (!form.body.trim()) { setError("Body is required."); return; }

    if (editing === "new") {
      onTemplatesChange([...templates, { id: `tpl-${Date.now()}`, ...form }]);
    } else {
      onTemplatesChange(templates.map((t) => t.id === editing ? { ...t, ...form } : t));
    }
    cancel();
  }

  function remove(id) {
    onTemplatesChange(templates.filter((t) => t.id !== id));
  }

  function insertVariable(variable) {
    setForm((c) => ({ ...c, body: c.body + variable }));
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Email Templates</p>
          <h2>Reusable email formats</h2>
        </div>
        {editing === null && (
          <button className="secondary-button" type="button" onClick={startNew}>
            <Plus size={14} /> New Template
          </button>
        )}
      </div>

      <p style={{ fontSize: "0.82rem", color: "var(--muted)", marginBottom: 16 }}>
        Use variables like <code style={{ background: "var(--surface3)", padding: "1px 5px", borderRadius: 4, fontSize: "0.78rem" }}>{"{{invoiceNumber}}"}</code> that get replaced automatically when sending.
      </p>

      {/* Editor form */}
      {editing !== null && (
        <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 20, marginBottom: 20, background: "var(--surface2)" }}>
          <p className="eyebrow" style={{ marginBottom: 14 }}>{editing === "new" ? "New Template" : "Edit Template"}</p>
          <div className="stack">
            <label className="field">
              <span>Template name</span>
              <input value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} placeholder="e.g. Standard Invoice" />
            </label>
            <label className="field">
              <span>Email subject</span>
              <input value={form.subject} onChange={(e) => setForm((c) => ({ ...c, subject: e.target.value }))} placeholder="e.g. Invoice {{invoiceNumber}} from {{companyName}}" />
            </label>
            <div className="field">
              <span>Email body</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                {VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="ghost-button"
                    style={{ fontSize: "0.72rem", padding: "3px 8px", background: "var(--accent-soft)", color: "var(--accent)", borderRadius: 6 }}
                    onClick={() => insertVariable(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <textarea
                rows={7}
                value={form.body}
                onChange={(e) => setForm((c) => ({ ...c, body: e.target.value }))}
                placeholder={"Dear {{buyerName}},\n\nPlease find attached invoice {{invoiceNumber}}.\n\nRegards,\n{{companyName}}"}
                style={{ fontFamily: "inherit", fontSize: "0.875rem" }}
              />
            </div>
          </div>
          {error && <p style={{ color: "var(--danger)", fontSize: "0.82rem", marginTop: 10 }}>{error}</p>}
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="primary-button" type="button" onClick={save}><Check size={14} /> Save</button>
            <button className="ghost-button" type="button" onClick={cancel}><X size={14} /> Cancel</button>
          </div>
        </div>
      )}

      {/* Template list */}
      {templates.length === 0 && editing === null ? (
        <div className="empty-state" style={{ padding: "40px 20px" }}>
          <div className="empty-state-icon" style={{ fontSize: "2rem" }}>✉️</div>
          <h3>No templates yet</h3>
          <p>Create a reusable email template to speed up sending invoices.</p>
          <button className="primary-button" type="button" onClick={startNew}><Plus size={14} /> Create Template</button>
        </div>
      ) : (
        <div className="stack">
          {templates.map((tpl) => (
            <div key={tpl.id} style={{ border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "14px 16px", background: "var(--surface)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--text)" }}>{tpl.name}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: 3 }}>Subject: {tpl.subject}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: 4, whiteSpace: "pre-wrap", maxHeight: 48, overflow: "hidden", textOverflow: "ellipsis" }}>{tpl.body}</div>
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button className="icon-button" type="button" onClick={() => startEdit(tpl)} title="Edit"><Pencil size={14} /></button>
                  <button className="icon-button" type="button" onClick={() => remove(tpl.id)} title="Delete" style={{ color: "var(--danger)", borderColor: "var(--danger-soft)" }}><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
