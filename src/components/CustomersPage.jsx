import { useState, useRef, useEffect, useCallback } from "react";
import { UserPlus, Pencil, Trash2, Search, X, Users, Building2, Mail, Phone, MapPin, CreditCard, User, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { createCustomer, updateCustomer, deleteCustomer } from "../utils/api";
import { INDIAN_STATES } from "../data/indianStates";
import { supabase } from "../utils/supabaseClient";
import UAECustomerModal from "./country/UAECustomerModal";
import { resolveCompanyCountry } from "../country/countries";

const EMPTY_FORM = {
  customer_name: "",
  company_name: "",
  registration_id: "",
  address: "",
  state: "",
  state_code: "",
  country: "India",
  gstin: "",
  contact_person: "",
  phone: "",
  mobile: "",
  email: "",
};

function CustomerModal({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [gstLoading, setGstLoading] = useState(false);
  const [gstStatus, setGstStatus] = useState(""); // "success" | "error" | ""
  const [gstMessage, setGstMessage] = useState("");

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleStateChange(e) {
    const name = e.target.value;
    const found = INDIAN_STATES.find((s) => s.name === name);
    set("state", name);
    set("state_code", found ? found.code : "");
  }

  // Auto-fetch GST details when a valid 15-char GSTIN is entered
  const fetchGstDetails = useCallback(async (gstin) => {
    if (!gstin || gstin.length !== 15) return;
    
    // Validate format before making API call
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[0-9A-Z]{1}[Z0-9A-Z]{1}[0-9A-Z]{1}$/i.test(gstin)) {
      setGstStatus("error");
      setGstMessage("Invalid GSTIN format");
      return;
    }

    setGstLoading(true);
    setGstStatus("");
    setGstMessage("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch(`/api/gst-verify/${gstin.toUpperCase()}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonErr) {
        throw new Error(
          response.status === 502 || response.status === 504 || !response.ok
            ? "Backend server (port 4000) is not running. Please start the server using 'npm run dev'."
            : "Invalid response from server."
        );
      }

      if (!response.ok) {
        setGstStatus("error");
        setGstMessage(data.message || "Failed to verify GSTIN");
        return;
      }

      // Auto-fill form fields from GST data
      const stateObj = INDIAN_STATES.find((s) => s.name === data.state) || 
                       INDIAN_STATES.find((s) => s.code === data.gstin?.slice(0, 2));
      const resolvedStateCode = data.stateCode || (stateObj ? stateObj.code : "");
      const resolvedStateName = stateObj ? stateObj.name : (data.state || "");

      const hasRealName = Boolean(data.hasRealName && (data.tradeName || data.legalName));

      setForm((prev) => {
        const cleanCompany = (prev.company_name || "").startsWith("Taxpayer") ? "" : prev.company_name;
        const cleanCustomer = (prev.customer_name || "").startsWith("GSTIN Entity") ? "" : prev.customer_name;
        return {
          ...prev,
          company_name: hasRealName ? (data.tradeName || data.legalName) : cleanCompany,
          customer_name: hasRealName ? (data.legalName || data.tradeName) : cleanCustomer,
          address: (data.address && Object.values(data.address).some(Boolean))
            ? [data.address.buildingName, data.address.street, data.address.location, data.address.district].filter(Boolean).join(", ")
            : prev.address,
          state: resolvedStateName || prev.state,
          state_code: resolvedStateCode || prev.state_code,
          country: "India",
        };
      });

      setGstStatus("success");
      if (hasRealName) {
        setGstMessage(`Verified: ${data.tradeName || data.legalName} (${data.status})`);
      } else {
        setGstMessage(`Verified GSTIN: State: ${resolvedStateName} (${resolvedStateCode}) | PAN: ${data.pan || data.gstin?.slice(2, 12)}`);
      }
    } catch (err) {
      setGstStatus("error");
      setGstMessage(err.message || "Failed to fetch GST details");
    } finally {
      setGstLoading(false);
    }
  }, []);

  function handleGstinChange(e) {
    const value = e.target.value.toUpperCase();
    set("gstin", value);
    // Reset status when user types
    if (gstStatus) {
      setGstStatus("");
      setGstMessage("");
    }
    // Auto-trigger when 15 characters are entered
    if (value.length === 15) {
      fetchGstDetails(value);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.customer_name.trim()) { setError("Customer name is required."); return; }
    setSaving(true); setError("");
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-container" style={{ width: "min(100%, 720px)" }}>
        <div className="modal-header">
          <div className="modal-header-content">
            <div className="modal-icon">
              {initial ? <Pencil size={18} /> : <UserPlus size={18} />}
            </div>
            <div>
              <h2 className="modal-title">{initial ? "Edit Customer" : "New Customer"}</h2>
              <p className="modal-subtitle">
                {initial ? "Update customer information" : "Add a new customer to your directory"}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="modal-close">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-body">
          {/* GST Lookup Section — at the top for quick auto-fill */}
          <div className="form-section">
            <div className="form-section-header">
              <CreditCard size={16} />
              <span>GST Lookup</span>
            </div>
            <div className="field-grid">
              <label className="field field-span-2">
                <span>GSTIN / TAX ID</span>
                <div style={{ position: "relative" }}>
                  <input 
                    value={form.gstin} 
                    onChange={handleGstinChange} 
                    placeholder="Enter 15-digit GSTIN to auto-fill details" 
                    maxLength={15}
                    style={{ paddingRight: 40, textTransform: "uppercase" }}
                    autoFocus={!initial}
                  />
                  {gstLoading && (
                    <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center" }}>
                      <Loader2 size={16} className="spin-icon" style={{ color: "var(--accent)" }} />
                    </span>
                  )}
                  {!gstLoading && gstStatus === "success" && (
                    <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center" }}>
                      <CheckCircle2 size={16} style={{ color: "var(--success)" }} />
                    </span>
                  )}
                  {!gstLoading && gstStatus === "error" && (
                    <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center" }}>
                      <AlertCircle size={16} style={{ color: "var(--danger)" }} />
                    </span>
                  )}
                </div>
                {gstMessage && (
                  <span style={{ 
                    fontSize: "0.75rem", 
                    marginTop: 4, 
                    color: gstStatus === "success" ? "var(--success)" : "var(--danger)",
                    display: "block"
                  }}>
                    {gstMessage}
                  </span>
                )}
              </label>
            </div>
          </div>

          {/* Basic Information Section */}
          <div className="form-section">
            <div className="form-section-header">
              <User size={16} />
              <span>Basic Information</span>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>Customer Name <span style={{ color: "var(--danger)" }}>*</span></span>
                <input value={form.customer_name} onChange={(e) => set("customer_name", e.target.value)} placeholder="Full name" />
              </label>
              <label className="field">
                <span>Contact Person</span>
                <input value={form.contact_person} onChange={(e) => set("contact_person", e.target.value)} placeholder="Name of contact" />
              </label>
            </div>
          </div>

          {/* Company Information Section */}
          <div className="form-section">
            <div className="form-section-header">
              <Building2 size={16} />
              <span>Company Information</span>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>Company Name</span>
                <input value={form.company_name} onChange={(e) => set("company_name", e.target.value)} placeholder="Company / Business name" />
              </label>
              <label className="field">
                <span>Registration ID</span>
                <input value={form.registration_id} onChange={(e) => set("registration_id", e.target.value)} placeholder="CIN / Reg. No." maxLength={21} />
              </label>
            </div>
          </div>

          {/* Address Section */}
          <div className="form-section">
            <div className="form-section-header">
              <MapPin size={16} />
              <span>Address Details</span>
            </div>
            <div className="field-grid">
              <label className="field field-span-2">
                <span>Address</span>
                <input value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="Street, City, PIN" />
              </label>
              <label className="field">
                <span>State</span>
                <select value={form.state} onChange={handleStateChange}>
                  <option value="">— Select state —</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>{s.name}</option>
                  ))}
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="field">
                <span>State Code</span>
                <input value={form.state_code} onChange={(e) => set("state_code", e.target.value)} placeholder="e.g. 27" maxLength={4} />
              </label>
              <label className="field field-span-2">
                <span>Country</span>
                <input value={form.country} onChange={(e) => set("country", e.target.value)} placeholder="India" />
              </label>
            </div>
          </div>

          {/* Contact Information Section */}
          <div className="form-section">
            <div className="form-section-header">
              <Phone size={16} />
              <span>Contact Information</span>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>Phone</span>
                <input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 XXXXX XXXXX" />
              </label>
              <label className="field">
                <span>Mobile</span>
                <input value={form.mobile} onChange={(e) => set("mobile", e.target.value)} placeholder="+91 XXXXX XXXXX" />
              </label>
              <label className="field field-span-2">
                <span>Email</span>
                <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="customer@example.com" />
              </label>
            </div>
          </div>

          {error && (
            <div className="form-error">
              {error}
            </div>
          )}
        </form>

        <div className="modal-footer">
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-button" disabled={saving} onClick={handleSubmit}>
            {saving ? "Saving…" : initial ? "Update Customer" : "Create Customer"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CustomersPage({ customers, onCustomersChange, onMenuToggle, companyProfile, companyId }) {
  // Multi-country: UAE companies get the UAE customer form (TRN, emirate, VAT status).
  const isUAE = resolveCompanyCountry(companyProfile) === "AE";
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // Sticky horizontal scrollbar refs
  const tableWrapperRef = useRef(null);
  const stickyScrollRef = useRef(null);
  const stickyScrollContentRef = useRef(null);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return !q || [c.customer_name, c.company_name, c.gstin, c.email, c.mobile, c.phone, c.state]
      .filter(Boolean).join(" ").toLowerCase().includes(q);
  });

  useEffect(() => {
    const tableWrapper = tableWrapperRef.current;
    const stickyScroll = stickyScrollRef.current;
    const stickyContent = stickyScrollContentRef.current;
    if (!tableWrapper || !stickyScroll || !stickyContent) return;

    let ticking = false;
    const reposition = () => {
      const rect = tableWrapper.getBoundingClientRect();
      stickyScroll.style.left   = `${rect.left}px`;
      stickyScroll.style.width  = `${rect.width}px`;
      stickyContent.style.width = `${tableWrapper.scrollWidth}px`;
      stickyScroll.style.display = tableWrapper.scrollWidth > tableWrapper.clientWidth ? "block" : "none";
    };
    reposition();

    let syncingFromTable = false, syncingFromSticky = false;
    const onTableScroll  = () => { if (syncingFromSticky) return; syncingFromTable = true;  stickyScroll.scrollLeft  = tableWrapper.scrollLeft; syncingFromTable  = false; };
    const onStickyScroll = () => { if (syncingFromTable)  return; syncingFromSticky = true; tableWrapper.scrollLeft  = stickyScroll.scrollLeft;  syncingFromSticky = false; };
    const onViewport     = () => { if (!ticking) { requestAnimationFrame(() => { reposition(); ticking = false; }); ticking = true; } };

    tableWrapper.addEventListener("scroll", onTableScroll);
    stickyScroll.addEventListener("scroll", onStickyScroll);
    window.addEventListener("scroll", onViewport, true);
    window.addEventListener("resize", onViewport);
    return () => {
      tableWrapper.removeEventListener("scroll", onTableScroll);
      stickyScroll.removeEventListener("scroll", onStickyScroll);
      window.removeEventListener("scroll", onViewport, true);
      window.removeEventListener("resize", onViewport);
    };
  }, [filtered]);

  async function handleSave(form) {
    if (editing) {
      const updated = await updateCustomer(editing.id, form);
      onCustomersChange(customers.map((c) => (c.id === updated.id ? updated : c)));
    } else {
      // India: unchanged (no company_id passed — existing behaviour).
      // UAE: always scoped to the company, otherwise it would be hidden by data isolation.
      const created = isUAE ? await createCustomer(form, companyId) : await createCustomer(form);
      onCustomersChange([created, ...customers]);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this customer? This action cannot be undone.")) return;
    setDeleting(id);
    try {
      await deleteCustomer(id);
      onCustomersChange(customers.filter((c) => c.id !== id));
    } catch (err) {
      alert("Failed to delete: " + err.message);
    } finally {
      setDeleting(null);
    }
  }

  function openCreate() { setEditing(null); setModalOpen(true); }
  function openEdit(c) { setEditing(c); setModalOpen(true); }

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
          {onMenuToggle && (
            <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
              <Users size={18} />
            </button>
          )}
          <div className="topbar-left-block">
            <div className="topbar-title">Customers</div>
            <div className="topbar-subtitle">Manage your customer directory</div>
          </div>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>
          <UserPlus size={16} /> New Customer
        </button>
      </div>

      <div className="page-body">
        {/* Stats Cards */}
        <div className="customers-stats">
          <div className="customer-stat-card">
            <div className="customer-stat-icon" style={{ background: "linear-gradient(135deg, var(--accent-soft) 0%, var(--accent-soft2) 100%)", color: "var(--accent)" }}>
              <Users size={20} />
            </div>
            <div className="customer-stat-content">
              <div className="customer-stat-value">{customers.length}</div>
              <div className="customer-stat-label">Total Customers</div>
            </div>
          </div>
          
          <div className="customer-stat-card">
            <div className="customer-stat-icon" style={{ background: "linear-gradient(135deg, var(--success-soft) 0%, #a7f3d0 100%)", color: "var(--success)" }}>
              <Building2 size={20} />
            </div>
            <div className="customer-stat-content">
              <div className="customer-stat-value">{customers.filter(c => c.company_name).length}</div>
              <div className="customer-stat-label">With Company</div>
            </div>
          </div>
          
          <div className="customer-stat-card">
            <div className="customer-stat-icon" style={{ background: "linear-gradient(135deg, var(--info-soft) 0%, #bfdbfe 100%)", color: "var(--info)" }}>
              <CreditCard size={20} />
            </div>
            <div className="customer-stat-content">
              <div className="customer-stat-value">{customers.filter(c => (isUAE ? c.trn : c.gstin)).length}</div>
              <div className="customer-stat-label">{isUAE ? "With TRN" : "With GSTIN"}</div>
            </div>
          </div>
          
          <div className="customer-stat-card">
            <div className="customer-stat-icon" style={{ background: "linear-gradient(135deg, var(--warning-soft) 0%, #fde68a 100%)", color: "var(--warning)" }}>
              <Mail size={20} />
            </div>
            <div className="customer-stat-content">
              <div className="customer-stat-value">{customers.filter(c => c.email).length}</div>
              <div className="customer-stat-label">With Email</div>
            </div>
          </div>
        </div>

        <div className="table-card">
          <div className="table-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span className="table-card-title">All Customers</span>
              <span className="table-card-count">{filtered.length}</span>
            </div>
            <div className="search-wrap" style={{ maxWidth: 320 }}>
              <Search size={16} className="search-icon" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customers…"
                className="search-input"
              />
            </div>
          </div>

          {customers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Users size={48} />
              </div>
              <h3 className="empty-state-title">No customers yet</h3>
              <p className="empty-state-description">Add your first customer to get started with managing your client directory.</p>
              <button className="primary-button" type="button" onClick={openCreate}>
                <UserPlus size={16} /> Add First Customer
              </button>
            </div>
          ) : (
            <div className="table-scroll-wrapper" ref={tableWrapperRef}>
              <table className="customers-table">
                <thead>
                  <tr>
                    <th style={{ width: 50 }}>#</th>
                    <th>Customer</th>
                    <th>Company</th>
                    <th>{isUAE ? "TRN" : "GSTIN"}</th>
                    <th>Location</th>
                    <th>Contact</th>
                    <th style={{ width: 180 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="empty-table">
                        No customers match your search criteria.
                      </td>
                    </tr>
                  )}
                  {filtered.map((c, i) => (
                    <tr key={c.id}>
                      <td className="customer-index">{i + 1}</td>
                      <td>
                        <div className="customer-name-cell">
                          <div className="customer-avatar">
                            {c.customer_name ? c.customer_name.charAt(0).toUpperCase() : "?"}
                          </div>
                          <div>
                            <div className="customer-name">{c.customer_name || "—"}</div>
                            {c.contact_person && (
                              <div className="customer-contact-person">{c.contact_person}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="customer-company">
                          {c.company_name || <span className="text-muted">—</span>}
                        </div>
                        {c.registration_id && (
                          <div className="customer-reg-id">{c.registration_id}</div>
                        )}
                      </td>
                      <td>
                        <div className="customer-gstin">
                          {(isUAE ? c.trn : c.gstin) || <span className="text-muted">—</span>}
                        </div>
                      </td>
                      <td>
                        <div className="customer-location">
                          {(isUAE ? c.emirate : c.state) ? (
                            <>
                              <MapPin size={12} style={{ flexShrink: 0, opacity: 0.5 }} />
                              <span>{isUAE ? c.emirate : <>{c.state}{c.state_code ? ` (${c.state_code})` : ""}</>}</span>
                            </>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </div>
                        {c.country && c.country !== "India" && (
                          <div className="customer-country">{c.country}</div>
                        )}
                      </td>
                      <td>
                        <div className="customer-contact-info">
                          {c.email && (
                            <div className="customer-email">
                              <Mail size={12} />
                              <span>{c.email}</span>
                            </div>
                          )}
                          {c.mobile && (
                            <div className="customer-phone">
                              <Phone size={12} />
                              <span>{c.mobile}</span>
                            </div>
                          )}
                          {!c.email && !c.mobile && <span className="text-muted">—</span>}
                        </div>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button 
                            type="button" 
                            onClick={() => openEdit(c)}
                            className="action-button action-button-edit"
                            title="Edit customer"
                          >
                            <Pencil size={14} />
                            <span>Edit</span>
                          </button>
                          <button 
                            type="button" 
                            onClick={() => handleDelete(c.id)} 
                            disabled={deleting === c.id}
                            className="action-button action-button-delete"
                            title="Delete customer"
                          >
                            <Trash2 size={14} />
                            <span>{deleting === c.id ? "…" : "Delete"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* Sticky Horizontal Scrollbar */}
          <div className="sticky-scroll-wrapper" ref={stickyScrollRef} style={{ display: "none" }}>
            <div className="sticky-scroll-content" ref={stickyScrollContentRef}></div>
          </div>
        </div>
      </div>

      {modalOpen && isUAE && (
        <UAECustomerModal
          initial={editing ? Object.fromEntries(Object.entries(editing).filter(([k]) =>
            !["id", "user_id", "company_id", "created_at", "updated_at", "financial_year_id"].includes(k))) : null}
          onSave={handleSave}
          onClose={() => setModalOpen(false)}
        />
      )}
      {modalOpen && !isUAE && (
        <CustomerModal
          initial={editing ? {
            customer_name: editing.customer_name || "",
            company_name: editing.company_name || "",
            registration_id: editing.registration_id || "",
            address: editing.address || "",
            state: editing.state || "",
            state_code: editing.state_code || "",
            country: editing.country || "India",
            gstin: editing.gstin || "",
            contact_person: editing.contact_person || "",
            phone: editing.phone || "",
            mobile: editing.mobile || "",
            email: editing.email || "",
          } : null}
          onSave={handleSave}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}
