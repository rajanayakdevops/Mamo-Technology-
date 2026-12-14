import { useState, useEffect } from "react";
import { Calendar, Lock, Unlock, Plus, ChevronRight, AlertTriangle, CheckCircle, Clock, FileText, TrendingUp, IndianRupee, Trash2, Pencil } from "lucide-react";
import { useFY, suggestNextFYTitle, getFYDates, getCurrentFYTitle } from "../utils/financialYearContext";
import {
  createFinancialYear, closeFinancialYear, reopenFinancialYear,
  activateFinancialYear, fetchFYAuditLogs, deleteFinancialYear,
  updateFinancialYear,
} from "../utils/financialYearApi";
import { calculateInvoiceTotals } from "../utils/invoice";

// ── Status badge ─────────────────────────────────────────────────
function FYStatusBadge({ fy }) {
  if (fy.is_closed) return <span className="fy-badge fy-badge-closed"><Lock size={11} /> Closed</span>;
  if (fy.is_active) return <span className="fy-badge fy-badge-active"><CheckCircle size={11} /> Active</span>;
  return <span className="fy-badge fy-badge-inactive"><Clock size={11} /> Inactive</span>;
}

// ── FY Card ───────────────────────────────────────────────────────
function FYCard({ fy, isAdmin, onClose, onReopen, onActivate, onViewDetails, onDelete, onEdit, fyStats = {}, activeFYId = null }) {
  const stats = fyStats[fy.id] || { count: 0, revenue: 0, paid: 0, unpaid: 0 };

  function fmtRevenue(amount) {
    if (amount >= 10_00_000) return `₹${(amount / 10_00_000).toFixed(2)}L`;
    if (amount >= 1_000) return `₹${(amount / 1_000).toFixed(1)}k`;
    return `₹${Math.round(amount)}`;
  }

  return (
    <div className={`fy-card ${fy.is_active ? "fy-card-active" : ""} ${fy.is_closed ? "fy-card-closed" : ""}`}>
      <div className="fy-card-header">
        <div className="fy-card-title-row">
          <Calendar size={16} className="fy-card-icon" />
          <span className="fy-card-title">{fy.title}</span>
          <FYStatusBadge fy={fy} />
        </div>
        <div className="fy-card-dates">
          {new Date(fy.start_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          {" — "}
          {new Date(fy.end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
        </div>
      </div>

      {/* Stats row */}
      <div className="fy-stats-row">
        <div className="fy-stat-box">
          <FileText size={13} className="fy-stat-icon" />
          <div>
            <div className="fy-stat-value">{stats.count}</div>
            <div className="fy-stat-label">Invoices</div>
          </div>
        </div>
        <div className="fy-stat-box">
          <IndianRupee size={13} className="fy-stat-icon fy-stat-icon-green" />
          <div>
            <div className="fy-stat-value">{stats.count > 0 ? fmtRevenue(stats.revenue) : "—"}</div>
            <div className="fy-stat-label">Revenue</div>
          </div>
        </div>
        <div className="fy-stat-box">
          <CheckCircle size={13} className="fy-stat-icon fy-stat-icon-green" />
          <div>
            <div className="fy-stat-value">{stats.paid}</div>
            <div className="fy-stat-label">Paid</div>
          </div>
        </div>
        <div className="fy-stat-box">
          <Clock size={13} className="fy-stat-icon fy-stat-icon-amber" />
          <div>
            <div className="fy-stat-value">{stats.unpaid}</div>
            <div className="fy-stat-label">Unpaid</div>
          </div>
        </div>
      </div>

      <div className="fy-card-meta">
        {fy.closed_at && (
          <span className="fy-meta-item"><Lock size={12} /> Closed {new Date(fy.closed_at).toLocaleDateString("en-IN")}</span>
        )}
        {stats.count > 0 && stats.revenue > 0 && (
          <span className="fy-meta-item">
            <TrendingUp size={12} />
            avg {fmtRevenue(stats.revenue / stats.count)}/inv
          </span>
        )}
      </div>

      <div className="fy-card-actions">
        <button className="ghost-button" type="button" onClick={() => onViewDetails(fy)}>
          Details <ChevronRight size={13} />
        </button>
        {!fy.is_closed && fy.id !== activeFYId && (
          <button className="ghost-button" type="button" onClick={() => onActivate(fy)}>
            Set Active
          </button>
        )}
        {!fy.is_closed && fy.id !== activeFYId && (
          <button className="ghost-button" type="button" onClick={() => onEdit(fy)} title="Edit this financial year">
            <Pencil size={13} />
          </button>
        )}
        {!fy.is_closed && isAdmin && (
          <button className="danger-ghost-button" type="button" onClick={() => onClose(fy)}>
            <Lock size={13} /> Close FY
          </button>
        )}
        {fy.is_closed && isAdmin && (
          <button className="ghost-button" type="button" onClick={() => onReopen(fy)}>
            <Unlock size={13} /> Reopen
          </button>
        )}
        {fy.id !== activeFYId && (
          <button
            className="danger-ghost-button fy-delete-btn"
            type="button"
            onClick={() => onDelete(fy)}
            title="Delete this financial year"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Create FY Modal ───────────────────────────────────────────────
function CreateFYModal({ onClose, onCreated, existingFYs, companyId }) {
  const currentTitle = getCurrentFYTitle();
  const lastFY = existingFYs.find((f) => !f.is_closed) || existingFYs[0];
  const suggested = lastFY ? suggestNextFYTitle(lastFY.title) : currentTitle;
  const suggestedDates = getFYDates(suggested || currentTitle);

  const [title, setTitle] = useState(suggested || currentTitle);
  const [startDate, setStartDate] = useState(suggestedDates?.start_date || "");
  const [endDate, setEndDate] = useState(suggestedDates?.end_date || "");
  const [makeActive, setMakeActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleTitleChange(val) {
    setTitle(val);
    const dates = getFYDates(val);
    if (dates) { setStartDate(dates.start_date); setEndDate(dates.end_date); }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return setError("Title is required.");
    if (!startDate || !endDate) return setError("Start and end dates are required.");
    if (new Date(endDate) <= new Date(startDate)) return setError("End date must be after start date.");
    if (existingFYs.some((f) => f.title === title.trim())) return setError(`"${title}" already exists.`);
    setSaving(true); setError("");
    try {
      const fy = await createFinancialYear({ title: title.trim(), start_date: startDate, end_date: endDate, is_active: makeActive, companyId });
      onCreated(fy);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <div className="modal-header">
          <h3>Create Financial Year</h3>
          <button className="modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="fy-error-banner"><AlertTriangle size={14} /> {error}</div>}
          <label className="field">
            <span>FY Title</span>
            <input value={title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="e.g. FY 2026-27" required />
            <span className="field-hint">Format: FY YYYY-YY (e.g. FY 2026-27)</span>
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label className="field">
              <span>Start Date</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </label>
            <label className="field">
              <span>End Date</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </label>
          </div>
          <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 10, cursor: "pointer" }}>
            <input type="checkbox" checked={makeActive} onChange={(e) => setMakeActive(e.target.checked)} style={{ width: "auto" }} />
            <span>Set as active financial year</span>
          </label>
          <div className="modal-footer">
            <button type="button" className="ghost-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Creating…" : "Create Financial Year"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Close FY Confirm Modal ────────────────────────────────────────
function CloseFYModal({ fy, onClose, onConfirm }) {
  const [confirming, setConfirming] = useState(false);
  const nextTitle = suggestNextFYTitle(fy.title);

  async function handleConfirm() {
    setConfirming(true);
    try { await onConfirm(fy); } finally { setConfirming(false); }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h3>Close Financial Year</h3>
          <button className="modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <div className="modal-body">
          <div className="fy-warning-box">
            <AlertTriangle size={18} style={{ color: "#f59e0b", flexShrink: 0 }} />
            <div>
              <strong>This action will lock {fy.title}.</strong>
              <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: "0.82rem", lineHeight: 1.7 }}>
                <li>No new invoices can be created</li>
                <li>No existing invoices can be edited or deleted</li>
                <li>No new transactions or expenses</li>
                <li>FY becomes read-only (view, export, print only)</li>
                <li>Reports and analytics remain accessible</li>
              </ul>
            </div>
          </div>
          {nextTitle && (
            <div className="fy-info-box">
              <CheckCircle size={14} style={{ color: "#10b981" }} />
              After closing, you can create <strong>{nextTitle}</strong> as the next financial year.
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-button" onClick={onClose}>Cancel</button>
          <button type="button" className="danger-button" onClick={handleConfirm} disabled={confirming}>
            {confirming ? "Closing…" : `Close ${fy.title}`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Delete FY Confirm Modal ───────────────────────────────────────
function DeleteFYModal({ fy, invoiceCount, onClose, onConfirm }) {
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const hasInvoices = invoiceCount > 0;
  const confirmWord = fy.title.replace(/\s+/g, ""); // e.g. "FY2027-28"
  const canDelete = !hasInvoices && confirmText === confirmWord;

  async function handleConfirm() {
    setDeleting(true);
    try { await onConfirm(fy); } finally { setDeleting(false); }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h3>Delete Financial Year</h3>
          <button className="modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <div className="modal-body">
          <div className="fy-warning-box">
            <AlertTriangle size={18} style={{ color: "#ef4444", flexShrink: 0 }} />
            <div>
              <strong>This will permanently delete {fy.title}.</strong>
              <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: "0.82rem", lineHeight: 1.7 }}>
                <li>This action <strong>cannot be undone</strong></li>
                <li>All audit logs for this FY will be removed</li>
                <li>Invoice data is <strong>not</strong> deleted — only the FY record</li>
              </ul>
            </div>
          </div>

          {hasInvoices ? (
            <div className="fy-error-banner" style={{ marginTop: 12 }}>
              <AlertTriangle size={14} />
              Cannot delete — <strong>{invoiceCount} invoice{invoiceCount !== 1 ? "s" : ""}</strong> are linked to this FY. Remove or reassign them first.
            </div>
          ) : (
            <div style={{ marginTop: 14 }}>
              <label className="field">
                <span style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
                  Type <strong>{confirmWord}</strong> to confirm deletion
                </span>
                <input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={confirmWord}
                  autoFocus
                />
              </label>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-button" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="danger-button"
            onClick={handleConfirm}
            disabled={!canDelete || deleting}
          >
            {deleting ? "Deleting…" : "Delete Permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Edit FY Modal ─────────────────────────────────────────────────
function EditFYModal({ fy, onClose, onSaved, existingFYs }) {
  const [title, setTitle] = useState(fy.title);
  const [startDate, setStartDate] = useState(fy.start_date);
  const [endDate, setEndDate] = useState(fy.end_date);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleTitleChange(val) {
    setTitle(val);
    const dates = getFYDates(val);
    if (dates) { setStartDate(dates.start_date); setEndDate(dates.end_date); }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return setError("Title is required.");
    if (!startDate || !endDate) return setError("Start and end dates are required.");
    if (new Date(endDate) <= new Date(startDate)) return setError("End date must be after start date.");
    const duplicate = existingFYs.find((f) => f.title === title.trim() && f.id !== fy.id);
    if (duplicate) return setError(`"${title}" already exists.`);
    setSaving(true); setError("");
    try {
      await updateFinancialYear(fy.id, { title: title.trim(), start_date: startDate, end_date: endDate });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <div className="modal-header">
          <h3>Edit Financial Year</h3>
          <button className="modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="fy-error-banner"><AlertTriangle size={14} /> {error}</div>}
          <label className="field">
            <span>FY Title</span>
            <input value={title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="e.g. FY 2026-27" required />
            <span className="field-hint">Format: FY YYYY-YY (e.g. FY 2026-27)</span>
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label className="field">
              <span>Start Date</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </label>
            <label className="field">
              <span>End Date</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </label>
          </div>
          <div className="modal-footer">
            <button type="button" className="ghost-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── FY Details Modal ──────────────────────────────────────────────
function FYDetailsModal({ fy, onClose, fyStats = {} }) {
  const stats = fyStats[fy.id] || { count: 0, revenue: 0, paid: 0, unpaid: 0 };
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    fetchFYAuditLogs(fy.id)
      .then(setAuditLogs)
      .catch(() => { })
      .finally(() => setLoadingLogs(false));
  }, [fy.id]);

  function fmtINR(amount) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div className="modal-header">
          <h3>{fy.title} — Details</h3>
          <button className="modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <div className="modal-body">
          <div className="fy-details-grid">
            <div className="fy-detail-item"><span>Status</span><FYStatusBadge fy={fy} /></div>
            <div className="fy-detail-item"><span>Start Date</span><strong>{new Date(fy.start_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</strong></div>
            <div className="fy-detail-item"><span>End Date</span><strong>{new Date(fy.end_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</strong></div>
            <div className="fy-detail-item"><span>Total Invoices</span><strong>{stats.count}</strong></div>
            <div className="fy-detail-item"><span>Total Revenue</span><strong>{stats.count > 0 ? fmtINR(stats.revenue) : "—"}</strong></div>
            <div className="fy-detail-item"><span>Paid Invoices</span><strong style={{ color: "#10b981" }}>{stats.paid}</strong></div>
            <div className="fy-detail-item"><span>Unpaid Invoices</span><strong style={{ color: "#f59e0b" }}>{stats.unpaid}</strong></div>
            {stats.count > 0 && <div className="fy-detail-item"><span>Avg per Invoice</span><strong>{fmtINR(stats.revenue / stats.count)}</strong></div>}
            <div className="fy-detail-item"><span>Created</span><strong>{new Date(fy.created_at).toLocaleDateString("en-IN")}</strong></div>
            {fy.closed_at && <div className="fy-detail-item"><span>Closed On</span><strong>{new Date(fy.closed_at).toLocaleDateString("en-IN")}</strong></div>}
            {fy.reopened_at && <div className="fy-detail-item"><span>Reopened On</span><strong>{new Date(fy.reopened_at).toLocaleDateString("en-IN")}</strong></div>}
          </div>
          <div style={{ marginTop: 20 }}>
            <div style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--muted)", marginBottom: 8 }}>AUDIT LOG</div>
            {loadingLogs ? (
              <div style={{ color: "var(--muted)", fontSize: "0.82rem" }}>Loading…</div>
            ) : auditLogs.length === 0 ? (
              <div style={{ color: "var(--muted)", fontSize: "0.82rem" }}>No audit entries yet.</div>
            ) : (
              <div className="fy-audit-list">
                {auditLogs.map((log) => (
                  <div key={log.id} className="fy-audit-item">
                    <span className={`fy-audit-action fy-audit-${log.action}`}>{log.action}</span>
                    <span className="fy-audit-date">{new Date(log.created_at).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="primary-button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
export default function FinancialYearsPage({ onMenuToggle, authUser, companyId, drafts = [], onNavigate }) {
  const { financialYears, activeFY, loadFYs } = useFY();
  const isAdmin = authUser?.email === import.meta.env.VITE_ADMIN_EMAIL;

  const [showCreate, setShowCreate] = useState(false);
  const [closingFY, setClosingFY] = useState(null);
  const [deletingFY, setDeletingFY] = useState(null);
  const [editingFY, setEditingFY] = useState(null);
  const [detailFY, setDetailFY] = useState(null);
  const [toast, setToast] = useState("");
  const [subPage, setSubPage] = useState("list"); // list | closed | settings

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  // Build per-FY stats from invoice data
  const fyStats = {};
  drafts.forEach((inv) => {
    const fyId = inv.financial_year_id;
    if (!fyId) return;
    if (!fyStats[fyId]) fyStats[fyId] = { count: 0, revenue: 0, paid: 0, unpaid: 0 };
    fyStats[fyId].count += 1;
    try {
      const totals = calculateInvoiceTotals(inv);
      fyStats[fyId].revenue += totals.totalInr || 0;
    } catch (_) { /* skip if totals fail */ }
    if ((inv.paymentStatus || "").toLowerCase() === "paid") {
      fyStats[fyId].paid += 1;
    } else {
      fyStats[fyId].unpaid += 1;
    }
  });

  async function handleClose(fy) {
    try {
      await closeFinancialYear(fy.id);
      await loadFYs();
      setClosingFY(null);
      showToast(`${fy.title} has been closed successfully.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  }

  async function handleReopen(fy) {
    if (!window.confirm(`Reopen ${fy.title}? This will allow invoice creation and editing again.`)) return;
    try {
      await reopenFinancialYear(fy.id);
      await loadFYs();
      showToast(`${fy.title} has been reopened.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  }

  async function handleActivate(fy) {
    try {
      await activateFinancialYear(fy.id);
      await loadFYs();
      showToast(`${fy.title} is now the active financial year.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  }

  async function handleCreated(fy) {
    await loadFYs();
    setShowCreate(false);
    showToast(`${fy.title} created successfully.`);
  }

  async function handleEdited(fy) {
    await loadFYs();
    setEditingFY(null);
    showToast(`${fy.title} updated successfully.`);
  }

  async function handleDelete(fy) {
    const count = (fyStats[fy.id] || {}).count || 0;
    try {
      await deleteFinancialYear(fy.id, count);
      await loadFYs();
      setDeletingFY(null);
      showToast(`${fy.title} has been deleted.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
      setDeletingFY(null);
    }
  }

  const openFYs = financialYears.filter((f) => !f.is_closed);
  const closedFYs = financialYears.filter((f) => f.is_closed);

  return (
    <>
      {/* Topbar */}
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
          {onMenuToggle && (
            <button className="mobile-menu-btn" type="button" onClick={onMenuToggle}>
              <span style={{ fontSize: 18 }}>☰</span>
            </button>
          )}
          <div className="topbar-left-block">
            <div className="topbar-title">Financial Years</div>
            <div className="topbar-subtitle">
              {activeFY ? `Active: ${activeFY.title}` : "No active financial year"}
            </div>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="primary-button" type="button" onClick={() => setShowCreate(true)}>
            <Plus size={14} /> New Financial Year
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Sub-nav tabs */}
        <div className="fy-tabs">
          {[
            { id: "list", label: "All Financial Years" },
            { id: "closed", label: `Closed (${closedFYs.length})` },
            { id: "settings", label: "FY Settings" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`fy-tab ${subPage === tab.id ? "active" : ""}`}
              onClick={() => setSubPage(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Toast */}
        {toast && (
          <div className="fy-toast">
            <CheckCircle size={14} /> {toast}
          </div>
        )}

        {/* All FYs */}
        {subPage === "list" && (
          <div>
            {financialYears.length === 0 ? (
              <div className="dash-empty">
                <Calendar size={32} />
                <div className="dash-empty-title">No financial years yet</div>
                <div className="dash-empty-sub">Create your first financial year to get started.</div>
                <button className="primary-button" type="button" onClick={() => setShowCreate(true)} style={{ marginTop: 16 }}>
                  <Plus size={14} /> Create Financial Year
                </button>
              </div>
            ) : (
              <div className="fy-grid">
                {openFYs.map((fy) => (
                  <FYCard
                    key={fy.id} fy={fy} isAdmin={isAdmin}
                    onClose={(f) => setClosingFY(f)}
                    onReopen={handleReopen}
                    onActivate={handleActivate}
                    onViewDetails={setDetailFY}
                    onEdit={(f) => setEditingFY(f)}
                    onDelete={(f) => setDeletingFY(f)}
                    fyStats={fyStats}
                    activeFYId={activeFY?.id}
                  />
                ))}
                {closedFYs.map((fy) => (
                  <FYCard
                    key={fy.id} fy={fy} isAdmin={isAdmin}
                    onClose={(f) => setClosingFY(f)}
                    onReopen={handleReopen}
                    onActivate={handleActivate}
                    onViewDetails={setDetailFY}
                    onEdit={(f) => setEditingFY(f)}
                    onDelete={(f) => setDeletingFY(f)}
                    fyStats={fyStats}
                    activeFYId={activeFY?.id}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Closed FYs */}
        {subPage === "closed" && (
          <div>
            {closedFYs.length === 0 ? (
              <div className="dash-empty">
                <Lock size={32} />
                <div className="dash-empty-title">No closed financial years</div>
                <div className="dash-empty-sub">Closed financial years will appear here.</div>
              </div>
            ) : (
              <div className="fy-grid">
                {closedFYs.map((fy) => (
                  <FYCard
                    key={fy.id} fy={fy} isAdmin={isAdmin}
                    onClose={(f) => setClosingFY(f)}
                    onReopen={handleReopen}
                    onActivate={handleActivate}
                    onViewDetails={setDetailFY}
                    onEdit={(f) => setEditingFY(f)}
                    onDelete={(f) => setDeletingFY(f)}
                    fyStats={fyStats}
                    activeFYId={activeFY?.id}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* FY Settings */}
        {subPage === "settings" && (
          <div className="fy-settings-panel">
            <h3 style={{ marginBottom: 16 }}>Financial Year Settings</h3>
            <div className="fy-settings-grid">
              <div className="fy-setting-item">
                <div className="fy-setting-label">Indian FY Cycle</div>
                <div className="fy-setting-value">April 1 — March 31</div>
              </div>
              <div className="fy-setting-item">
                <div className="fy-setting-label">Active Financial Year</div>
                <div className="fy-setting-value">{activeFY?.title || "None"}</div>
              </div>
              <div className="fy-setting-item">
                <div className="fy-setting-label">Invoice Numbering</div>
                <div className="fy-setting-value">Resets each FY (e.g. FY25-26/0001)</div>
              </div>
              <div className="fy-setting-item">
                <div className="fy-setting-label">Total Financial Years</div>
                <div className="fy-setting-value">{financialYears.length}</div>
              </div>
              <div className="fy-setting-item">
                <div className="fy-setting-label">Closed Financial Years</div>
                <div className="fy-setting-value">{closedFYs.length}</div>
              </div>
            </div>
            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: "0.82rem", color: "var(--muted)", lineHeight: 1.7 }}>
                <strong>How FY locking works:</strong> When a financial year is closed, all invoices, transactions, and expenses within it become read-only. You can still view, export, and print them. Only admins can reopen a closed FY.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showCreate && (
        <CreateFYModal
          onClose={() => setShowCreate(false)}
          onCreated={handleCreated}
          existingFYs={financialYears}
          companyId={companyId}
        />
      )}
      {closingFY && (
        <CloseFYModal
          fy={closingFY}
          onClose={() => setClosingFY(null)}
          onConfirm={handleClose}
        />
      )}
      {deletingFY && (
        <DeleteFYModal
          fy={deletingFY}
          invoiceCount={(fyStats[deletingFY.id] || {}).count || 0}
          onClose={() => setDeletingFY(null)}
          onConfirm={handleDelete}
        />
      )}
      {editingFY && (
        <EditFYModal
          fy={editingFY}
          existingFYs={financialYears}
          onClose={() => setEditingFY(null)}
          onSaved={async () => {
            await loadFYs();
            showToast(`${editingFY.title} updated successfully.`);
            setEditingFY(null);
          }}
        />
      )}
      {detailFY && (
        <FYDetailsModal
          fy={detailFY}
          onClose={() => setDetailFY(null)}
          fyStats={fyStats}
        />
      )}
    </>
  );
}
