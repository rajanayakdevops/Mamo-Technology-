import { useState } from "react";
import {
  Plus, Trash2, FolderOpen, ChevronDown, ChevronRight,
  CheckCircle, Clock, AlertCircle, DollarSign, Edit2, X, FileText
} from "lucide-react";
import { getCurrencyConfig } from "../utils/invoice";

// ── Format amount in its own currency (no INR conversion) ────────────────────
function fmt(amount, currencyCode) {
  const cfg = getCurrencyConfig(currencyCode || "INR");
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency", currency: cfg.code,
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount || 0);
}

function pct(part, total) {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

function milestoneStatus(milestone, invoices) {
  const inv = invoices.find(i => i.id === milestone.invoiceId);
  if (!inv) return "pending";
  if (inv.paymentStatus === "Paid") return "paid";
  if (inv.paymentStatus === "Partial") return "partial";
  return "invoiced";
}

// ── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    pending:  { label: "Pending",  bg: "var(--surface3)",   color: "var(--muted)" },
    invoiced: { label: "Invoiced", bg: "#dbeafe",           color: "#2563eb" },
    partial:  { label: "Partial",  bg: "var(--warning-soft)", color: "#92400e" },
    paid:     { label: "Paid",     bg: "var(--success-soft)", color: "var(--success)" },
  };
  const s = map[status] || map.pending;
  return (
    <span style={{
      fontSize: "0.68rem", fontWeight: 700, padding: "2px 8px", borderRadius: 20,
      background: s.bg, color: s.color, whiteSpace: "nowrap", letterSpacing: "0.02em",
    }}>{s.label}</span>
  );
}

function StatusIcon({ status }) {
  if (status === "paid")     return <CheckCircle size={13} color="var(--success)" />;
  if (status === "invoiced") return <FileText    size={13} color="#2563eb" />;
  if (status === "partial")  return <AlertCircle size={13} color="var(--warning)" />;
  return <Clock size={13} color="var(--muted-light)" />;
}

// ── Shared modal shell ────────────────────────────────────────────────────────
function Modal({ title, onClose, children, width = 480 }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.45)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
    }}>
      <div style={{
        background: "var(--surface)", borderRadius: 16,
        width: `min(100%, ${width}px)`, maxHeight: "90vh", overflowY: "auto",
        boxShadow: "0 16px 48px rgba(0,0,0,0.2)",
      }}>
        {/* Header */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "18px 24px 0",
        }}>
          <h2 style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0 }}>{title}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            style={{ flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>
        {/* Body */}
        <div style={{ padding: "20px 24px 24px" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ── Project Form ──────────────────────────────────────────────────────────────
function ProjectFormModal({ initial, onSave, onClose }) {
  const isEdit = !!initial?.id;
  const [name,        setName]        = useState(initial?.name        || "");
  const [client,      setClient]      = useState(initial?.client      || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [totalAmount, setTotalAmount] = useState(initial?.totalAmount != null ? String(initial.totalAmount) : "");
  const [currency,    setCurrency]    = useState(initial?.currency    || "INR");
  const [startDate,   setStartDate]   = useState(initial?.startDate   || "");
  const [endDate,     setEndDate]     = useState(initial?.endDate     || "");
  const [error,       setError]       = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Project name is required.");
    const amt = parseFloat(totalAmount);
    if (isNaN(amt) || amt <= 0) return setError("Enter a valid project amount.");
    setError("");
    onSave({
      ...(initial || {}),
      id:          initial?.id || `proj-${crypto.randomUUID()}`,
      name:        name.trim(),
      client:      client.trim(),
      description: description.trim(),
      totalAmount: amt, 
      currency,
      startDate,
      endDate,
      milestones:  initial?.milestones || [],
      createdAt:   initial?.createdAt  || new Date().toISOString(),
    });
  }

  return (
    <Modal title={isEdit ? "Edit Project" : "New Project"} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <label className="field">
          <span>Project Name *</span>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Website Redesign" autoFocus />
        </label>

        <label className="field">
          <span>Client / Company</span>
          <input value={client} onChange={e => setClient(e.target.value)} placeholder="Client name" />
        </label>

        <label className="field">
          <span>Description</span>
          <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief project description" />
        </label>

        <div className="field-grid">
          <label className="field">
            <span>Total Amount *</span>
            <input type="number" min="0" step="0.01" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} placeholder="0.00" />
          </label>
          <label className="field">
            <span>Currency</span>
            <select value={currency} onChange={e => setCurrency(e.target.value)}>
              <option value="INR">INR ₹</option>
              <option value="USD">USD $</option>
              <option value="EUR">EUR €</option>
            </select>
          </label>
          <label className="field">
            <span>Start Date</span>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </label>
          <label className="field">
            <span>End Date</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </label>
        </div>

        {error && (
          <p style={{ fontSize: "0.82rem", color: "var(--danger)", margin: 0 }}>{error}</p>
        )}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 4 }}>
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-button">
            {isEdit ? "Save Changes" : "Create Project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Milestone Form ────────────────────────────────────────────────────────────
function MilestoneFormModal({ initial, projectCurrency, projectTotal, usedAmount, onSave, onClose }) {
  const isEdit = !!initial?.id;
  const [name,    setName]    = useState(initial?.name    || "");
  const [amount,  setAmount]  = useState(initial?.amount  != null ? String(initial.amount) : "");
  const [dueDate, setDueDate] = useState(initial?.dueDate || "");
  const [notes,   setNotes]   = useState(initial?.notes   || "");
  const [error,   setError]   = useState("");

  const remaining = projectTotal - usedAmount + (isEdit ? (initial?.amount || 0) : 0);

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Milestone name is required.");
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return setError("Enter a valid amount.");
    if (amt > remaining + 0.01) return setError(`Exceeds remaining budget (${fmt(remaining, projectCurrency)}).`);
    setError("");
    onSave({
      ...(initial || {}),
      id:        initial?.id || `ms-${crypto.randomUUID()}`,
      name:      name.trim(),
      amount:    amt,
      dueDate,
      notes:     notes.trim(),
      invoiceId: initial?.invoiceId || null,
    });
  }

  return (
    <Modal title={isEdit ? "Edit Milestone" : "Add Milestone"} onClose={onClose} width={420}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <label className="field">
          <span>Milestone Name *</span>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Phase 1 — Design" autoFocus />
        </label>

        <div className="field-grid">
          <label className="field">
            <span>Amount ({projectCurrency}) *</span>
            <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
            <span style={{ fontSize: "0.7rem", color: "var(--muted)", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>
              Remaining: {fmt(remaining, projectCurrency)}
            </span>
          </label>
          <label className="field">
            <span>Due Date</span>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
          </label>
        </div>

        <label className="field">
          <span>Notes</span>
          <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes" />
        </label>

        {error && (
          <p style={{ fontSize: "0.82rem", color: "var(--danger)", margin: 0 }}>{error}</p>
        )}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 4 }}>
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-button">
            {isEdit ? "Save Changes" : "Add Milestone"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Project Card ──────────────────────────────────────────────────────────────
function ProjectCard({ project, invoices, onEdit, onDelete, onAddMilestone, onEditMilestone, onDeleteMilestone, onCreateInvoice }) {
  const [expanded, setExpanded] = useState(true);

  const milestones    = project.milestones || [];
  const cur           = project.currency || "INR";
  const totalAmount   = project.totalAmount || 0;
  const allocatedAmt  = milestones.reduce((s, m) => s + (m.amount || 0), 0);
  const remaining     = totalAmount - allocatedAmt;

  const invoicedAmount = milestones.reduce((s, ms) => {
    const inv = invoices.find(i => i.id === ms.invoiceId);
    return s + (inv ? (ms.amount || 0) : 0);
  }, 0);
  const paidAmount = milestones.reduce((s, ms) => {
    const inv = invoices.find(i => i.id === ms.invoiceId);
    return s + (inv?.paymentStatus === "Paid" ? (ms.amount || 0) : 0);
  }, 0);

  const progressPct = pct(paidAmount, totalAmount);
  const invoicedPct = pct(invoicedAmount, totalAmount);

  const allPaid = milestones.length > 0 && milestones.every(ms => {
    const inv = invoices.find(i => i.id === ms.invoiceId);
    return inv?.paymentStatus === "Paid";
  });

  return (
    <div className="project-card">
      {/* ── Header ── */}
      <div className="project-card-header" onClick={() => setExpanded(v => !v)}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <span className="project-expand-btn">
            {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="project-name">{project.name}</span>
              {allPaid && (
                <span className="project-complete-badge">
                  <CheckCircle size={11} /> Complete
                </span>
              )}
            </div>
            {project.client && <div className="project-client">{project.client}</div>}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <div style={{ textAlign: "right" }}>
            <div className="project-amount">{fmt(totalAmount, cur)}</div>
            <div className="project-amount-sub">{fmt(paidAmount, cur)} received</div>
          </div>
          <button
            type="button" className="icon-button" title="Edit project"
            onClick={e => { e.stopPropagation(); onEdit(project); }}
          >
            <Edit2 size={14} />
          </button>
          <button
            type="button" className="icon-button" title="Delete project"
            onClick={e => { e.stopPropagation(); onDelete(project.id); }}
            style={{ color: "var(--danger)" }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="project-progress-wrap">
        <div className="project-progress-track">
          <div className="project-progress-invoiced" style={{ width: `${invoicedPct}%` }} />
          <div className="project-progress-paid"     style={{ width: `${progressPct}%` }} />
        </div>
        <div className="project-progress-labels">
          <span style={{ color: "#6366f1", fontWeight: 600 }}>{progressPct}% paid</span>
          <span>{invoicedPct}% invoiced</span>
        </div>
      </div>

      {/* ── Milestones ── */}
      {expanded && (
        <div className="project-milestones">
          {milestones.length === 0 && (
            <div className="project-empty-ms">
              No milestones yet — add one to start tracking payments.
            </div>
          )}

          {milestones.map((ms, idx) => {
            const status    = milestoneStatus(ms, invoices);
            const linkedInv = invoices.find(i => i.id === ms.invoiceId);
            return (
              <div key={ms.id} className={`milestone-row ${status}`}>
                <div className="milestone-index">{idx + 1}</div>
                <div className="milestone-status-icon"><StatusIcon status={status} /></div>

                <div className="milestone-info">
                  <div className="milestone-name">{ms.name}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 3 }}>
                    {ms.dueDate && (
                      <span className="milestone-due">Due {ms.dueDate}</span>
                    )}
                    {linkedInv && (
                      <span className="milestone-inv-ref">
                        <FileText size={10} />
                        {linkedInv.invoiceNumber}
                        <StatusBadge status={status} />
                      </span>
                    )}
                    {!linkedInv && <StatusBadge status={status} />}
                  </div>
                  {ms.notes && <div className="milestone-notes">{ms.notes}</div>}
                </div>

                <div className="milestone-amount">{fmt(ms.amount || 0, cur)}</div>

                <div className="milestone-actions">
                  {!ms.invoiceId && (
                    <button
                      type="button" className="ms-action-btn primary"
                      onClick={() => onCreateInvoice(project, ms)}
                    >
                      <Plus size={11} /> Invoice
                    </button>
                  )}
                  <button
                    type="button" className="ms-action-btn"
                    onClick={() => onEditMilestone(project, ms)}
                    title="Edit"
                  >
                    <Edit2 size={11} />
                  </button>
                  <button
                    type="button" className="ms-action-btn danger"
                    onClick={() => onDeleteMilestone(project, ms.id)}
                    title="Delete"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add milestone / remaining budget footer */}
          <div className="project-ms-footer">
            <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
              Remaining budget:{" "}
              <strong style={{ color: remaining < 0 ? "var(--danger)" : "var(--text)" }}>
                {fmt(remaining, cur)}
              </strong>
            </span>
            {remaining > 0.009 && (
              <button
                type="button" className="secondary-button"
                style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                onClick={() => onAddMilestone(project)}
              >
                <Plus size={12} /> Add Milestone
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ProjectsPage({
  projects, invoices, onSave, onDelete,
  onCreateMilestoneInvoice, onMenuToggle, Topbar,
}) {
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [editingProject,  setEditingProject]  = useState(null);
  const [msModal,         setMsModal]         = useState(null); // { project, milestone|null }
  const [search,          setSearch]          = useState("");

  // ── Project CRUD ─────────────────────────────────────────────────────────
  function handleSaveProject(proj) {
    onSave(proj);
    setShowProjectForm(false);
    setEditingProject(null);
  }

  function handleDeleteProject(id) {
    if (!window.confirm("Delete this project and all its milestones? Linked invoices will not be deleted.")) return;
    onDelete(id);
  }

  // ── Milestone CRUD ────────────────────────────────────────────────────────
  function handleSaveMilestone(project, ms) {
    const existing = project.milestones || [];
    const idx = existing.findIndex(m => m.id === ms.id);
    const updated = idx >= 0
      ? existing.map(m => m.id === ms.id ? ms : m)
      : [...existing, ms];
    onSave({ ...project, milestones: updated });
    setMsModal(null);
  }

  function handleDeleteMilestone(project, msId) {
    if (!window.confirm("Remove this milestone?")) return;
    onSave({ ...project, milestones: (project.milestones || []).filter(m => m.id !== msId) });
  }

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = (projects || []).filter(p => {
    const q = search.trim().toLowerCase();
    return !q || [p.name, p.client, p.description].filter(Boolean).join(" ").toLowerCase().includes(q);
  });

  // ── Summary stats ─────────────────────────────────────────────────────────
  const totalValue    = projects.reduce((s, p) => s + (p.totalAmount || 0), 0);
  const totalReceived = projects.reduce((sum, p) =>
    sum + (p.milestones || []).reduce((s, ms) => {
      const inv = invoices.find(i => i.id === ms.invoiceId);
      return s + (inv?.paymentStatus === "Paid" ? (ms.amount || 0) : 0);
    }, 0), 0);
  const activeCount = projects.filter(p => {
    const ms = p.milestones || [];
    return ms.length === 0 || ms.some(m => {
      const inv = invoices.find(i => i.id === m.invoiceId);
      return !inv || inv.paymentStatus !== "Paid";
    });
  }).length;

  return (
    <>
      <Topbar
        title="Projects"
        subtitle="Track project budgets and milestone payments"
        onMenuToggle={onMenuToggle}
        actions={
          <button
            className="primary-button" type="button"
            onClick={() => { setEditingProject(null); setShowProjectForm(true); }}
          >
            <Plus size={14} /> New Project
          </button>
        }
      />

      <div className="page-body">
        {/* Stats */}
        {projects.length > 0 && (
          <div className="stats-grid" style={{ marginBottom: 20 }}>
            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Total Projects</span>
                <div className="stat-icon purple"><FolderOpen size={15} /></div>
              </div>
              <div className="stat-value">{projects.length}</div>
              <div className="stat-footer"><span className="stat-sub">{activeCount} active</span></div>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Total Value</span>
                <div className="stat-icon green"><DollarSign size={15} /></div>
              </div>
              <div className="stat-value" style={{ fontSize: "1.1rem" }}>
                {fmt(totalValue, "INR")}
              </div>
              <div className="stat-footer"><span className="stat-sub">Across all projects</span></div>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Received</span>
                <div className="stat-icon amber"><CheckCircle size={15} /></div>
              </div>
              <div className="stat-value" style={{ fontSize: "1.1rem" }}>
                {fmt(totalReceived, "INR")}
              </div>
              <div className="stat-footer"><span className="stat-sub">Paid milestones</span></div>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Outstanding</span>
                <div className="stat-icon red"><Clock size={15} /></div>
              </div>
              <div className="stat-value" style={{ fontSize: "1.1rem" }}>
                {fmt(Math.max(0, totalValue - totalReceived), "INR")}
              </div>
              <div className="stat-footer"><span className="stat-sub">Pending collection</span></div>
            </div>
          </div>
        )}

        {/* Search bar */}
        {projects.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div className="search-wrap" style={{ maxWidth: 340 }}>
              <input
                className="search-input"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search projects…"
                style={{ paddingLeft: 12 }}
              />
            </div>
          </div>
        )}

        {/* Project list */}
        {filtered.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {filtered.map(project => (
              <ProjectCard
                key={project.id}
                project={project}
                invoices={invoices}
                onEdit={p => { setEditingProject(p); setShowProjectForm(true); }}
                onDelete={handleDeleteProject}
                onAddMilestone={p => setMsModal({ project: p, milestone: null })}
                onEditMilestone={(p, ms) => setMsModal({ project: p, milestone: ms })}
                onDeleteMilestone={handleDeleteMilestone}
                onCreateInvoice={onCreateMilestoneInvoice}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon"><FolderOpen size={40} strokeWidth={1} /></div>
            <h3>{search ? "No projects found" : "No projects yet"}</h3>
            <p>
              {search
                ? "Try a different search term."
                : "Create a project to track milestone-based payments."}
            </p>
            {!search && (
              <button
                className="primary-button" type="button" style={{ marginTop: 16 }}
                onClick={() => { setEditingProject(null); setShowProjectForm(true); }}
              >
                <Plus size={14} /> Create Project
              </button>
            )}
          </div>
        )}
      </div>

      {/* Project form modal */}
      {showProjectForm && (
        <ProjectFormModal
          initial={editingProject}
          onSave={handleSaveProject}
          onClose={() => { setShowProjectForm(false); setEditingProject(null); }}
        />
      )}

      {/* Milestone form modal */}
      {msModal && (
        <MilestoneFormModal
          initial={msModal.milestone}
          projectCurrency={msModal.project.currency || "INR"}
          projectTotal={msModal.project.totalAmount || 0}
          usedAmount={(msModal.project.milestones || []).reduce((s, m) => s + (m.amount || 0), 0)}
          onSave={ms => handleSaveMilestone(msModal.project, ms)}
          onClose={() => setMsModal(null)}
        />
      )}
    </>
  );
}
