import { useState } from "react";
import { Plus, X, User, Mail, Phone, Building, Calendar, Eye, EyeOff, Lock } from "lucide-react";

export default function AddEmployeeModal({ onClose, onAdd, loading = false, feedback = "" }) {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    department: "",
    designation: "",
    joining_date: "",
    status: "active",
    expense_role: "employee",
    employee_code: "",
    profile_image_url: ""
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  }

  function validateForm() {
    const newErrors = {};
    
    if (!formData.full_name.trim()) {
      newErrors.full_name = "Full name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required for login access";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }
    
    if (formData.phone && !/^[\d\s\-\+\(\)]{10,15}$/.test(formData.phone.replace(/\s/g, ""))) {
      newErrors.phone = "Please enter a valid phone number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;
    
    const submitData = {
      ...formData,
      phone: formData.phone || null,
      joining_date: formData.joining_date || null
    };
    
    onAdd(submitData);
  }

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        {/* Header */}
        <div className="modal-header">
          <div>
            <p className="eyebrow">New Employee</p>
            <h2 className="modal-title">Add Employee</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Basic Information */}
          <div className="form-section">
            <h3 className="form-section-title">
              <User size={16} />
              Basic Information
            </h3>
            
            <div className="form-row">
              <label className="field">
                <span>Full Name <span className="required">*</span></span>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  className={errors.full_name ? "error" : ""}
                />
                {errors.full_name && <span className="error-text">{errors.full_name}</span>}
              </label>
              
              <label className="field">
                <span>Employee Code</span>
                <input
                  type="text"
                  name="employee_code"
                  value={formData.employee_code}
                  onChange={handleChange}
                  placeholder="Auto-generated if empty"
                />
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                <span>Email Address <span className="required">*</span></span>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="employee@company.com"
                  className={errors.email ? "error" : ""}
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
              </label>
              
              <label className="field">
                <span>Phone Number</span>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className={errors.phone ? "error" : ""}
                />
                {errors.phone && <span className="error-text">{errors.phone}</span>}
              </label>
            </div>

            {/* Login password — required so the employee can sign in */}
            <div className="form-row">
              <label className="field">
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Lock size={13} /> Login Password <span className="required">*</span>
                </span>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min. 8 characters"
                    className={errors.password ? "error" : ""}
                    style={{ paddingRight: 40 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(s => !s)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--muted)", display: "flex", alignItems: "center" }}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password
                  ? <span className="error-text">{errors.password}</span>
                  : <span style={{ fontSize: "0.72rem", color: "var(--muted)", marginTop: 2 }}>The employee will use this to log in</span>
                }
              </label>
            </div>
          </div>

          {/* Work Information */}
          <div className="form-section">
            <h3 className="form-section-title">
              <Building size={16} />
              Work Information
            </h3>
            
            <div className="form-row">
              <label className="field">
                <span>Department</span>
                <select name="department" value={formData.department} onChange={handleChange}>
                  <option value="">Select Department</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Sales">Sales</option>
                  <option value="Marketing">Marketing</option>
                  <option value="HR">Human Resources</option>
                  <option value="Finance">Finance</option>
                  <option value="Operations">Operations</option>
                  <option value="Support">Support</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              
              <label className="field">
                <span>Designation</span>
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  placeholder="Software Engineer, Manager, etc."
                />
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                <span>Joining Date</span>
                <input
                  type="date"
                  name="joining_date"
                  value={formData.joining_date}
                  onChange={handleChange}
                />
              </label>
              
              <label className="field">
                <span>Status</span>
                <select name="status" value={formData.status} onChange={handleChange}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="terminated">Terminated</option>
                </select>
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                <span>Expense Role</span>
                <select name="expense_role" value={formData.expense_role} onChange={handleChange}>
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="owner">Owner</option>
                </select>
                <div className="field-hint">
                  Determines expense approval permissions
                </div>
              </label>
            </div>
          </div>

          {feedback && (
            <div className={`feedback ${feedback.includes("success") ? "success" : "error"}`}>
              {feedback}
            </div>
          )}

          <div className="modal-actions">
            <button 
              className="primary-button" 
              type="submit" 
              disabled={loading}
            >
              <Plus size={14} />
              {loading ? "Adding..." : "Add Employee"}
            </button>
            <button 
              className="secondary-button" 
              type="button" 
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      <style jsx>{`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(8px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          overflow-y: auto;
        }

        .modal-container {
          background: #ffffff;
          border-radius: 12px;
          padding: 24px;
          width: min(100%, 600px);
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          border: 1px solid #e5e7eb;
          position: relative;
        }

        .modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 24px;
        }

        .modal-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
          margin: 4px 0 0 0;
        }

        .eyebrow {
          font-size: 0.8rem;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 500;
          margin: 0;
        }

        .icon-button {
          background: #f3f4f6;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 8px;
          cursor: pointer;
          color: #6b7280;
          transition: all 0.2s ease;
        }

        .icon-button:hover {
          background: #e5e7eb;
          color: #111827;
        }

        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .form-section {
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          background: #f9fafb;
        }

        .form-section-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 1rem;
          font-weight: 600;
          color: #111827;
          margin: 0 0 16px 0;
          padding-bottom: 8px;
          border-bottom: 1px solid #e5e7eb;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }

        .form-row:last-child {
          margin-bottom: 0;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field > span {
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
        }

        .required {
          color: #ef4444;
        }

        .field input,
        .field select {
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: #ffffff;
          color: #111827;
          font-size: 0.875rem;
          transition: all 0.2s ease;
        }

        .field input:focus,
        .field select:focus {
          outline: none;
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
          background: #ffffff;
        }

        .field input.error,
        .field select.error {
          border-color: #ef4444;
          box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
        }

        .error-text {
          font-size: 0.8rem;
          color: #ef4444;
          margin-top: 4px;
        }

        .field-hint {
          font-size: 0.8rem;
          color: #6b7280;
          margin-top: 4px;
        }

        .feedback {
          padding: 12px;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .feedback.success {
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
          border: 1px solid rgba(16, 185, 129, 0.2);
        }

        .feedback.error {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.2);
        }

        .modal-actions {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          padding-top: 8px;
        }

        .primary-button,
        .secondary-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          font-size: 0.875rem;
          font-weight: 500;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .primary-button {
          background: #6366f1;
          color: white;
          border: 1px solid #6366f1;
        }

        .primary-button:hover:not(:disabled) {
          background: #4f46e5;
        }

        .primary-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .secondary-button {
          background: #f3f4f6;
          color: #374151;
          border: 1px solid #d1d5db;
        }

        .secondary-button:hover {
          background: #e5e7eb;
        }

        @media (max-width: 640px) {
          .form-row {
            grid-template-columns: 1fr;
          }
          
          .modal-container {
            padding: 16px;
            margin: 8px;
          }
          
          .modal-actions {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}