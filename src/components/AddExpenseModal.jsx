import { useState, useEffect } from "react";
import { Plus, X, Receipt, Calendar, DollarSign, Tag, Upload, File } from "lucide-react";

export default function AddExpenseModal({ 
  onClose, 
  onAdd, 
  loading = false, 
  feedback = "",
  employees = [],
  categories = [],
  projects = [],
  countryCode = "IN", // multi-country: "AE" shows UAE input-VAT fields
}) {
  const isUAE = countryCode === "AE";
  const [formData, setFormData] = useState({
    title: "",
    category_id: "",
    employee_id: "",
    vendor: "",
    expense_date: new Date().toISOString().split('T')[0],
    amount: "",
    currency: isUAE ? "AED" : "INR",
    gst_included: false,
    tax_pct: isUAE ? "5" : "18",
    // UAE only (sent only when isUAE)
    supplier_trn: "",
    tax_treatment: "S",
    recoverable_pct: "",
    invoice_reference: "",
    project_id: "",
    payment_method: "Cash",
    description: "",
    status: "Draft"
  });

  const [errors, setErrors] = useState({});
  const [attachments, setAttachments] = useState([]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  }

  function handleFileUpload(e) {
    const files = Array.from(e.target.files);
    const maxSize = 10 * 1024 * 1024; // 10MB
    
    const validFiles = files.filter(file => {
      if (file.size > maxSize) {
        alert(`File ${file.name} is too large. Maximum size is 10MB.`);
        return false;
      }
      return true;
    });

    // Read files as base64
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setAttachments(prev => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            file: e.target.result, // base64 data URL
            name: file.name,
            size: file.size,
            type: file.type
          }
        ]);
      };
      reader.readAsDataURL(file);
    });
  }

  function removeAttachment(id) {
    setAttachments(prev => prev.filter(att => att.id !== id));
  }

  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function validateForm() {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }
    
    if (!formData.expense_date) {
      newErrors.expense_date = "Expense date is required";
    }
    
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = "Please enter a valid amount";
    }

    if (isUAE && formData.supplier_trn && !/^\d{15}$/.test(formData.supplier_trn)) {
      newErrors.supplier_trn = "Supplier TRN must be 15 digits";
    }
    if (isUAE && formData.recoverable_pct !== "" && (Number(formData.recoverable_pct) < 0 || Number(formData.recoverable_pct) > 100)) {
      newErrors.recoverable_pct = "Must be between 0 and 100";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;
    
    const { supplier_trn, tax_treatment, recoverable_pct, invoice_reference, ...base } = formData;
    const submitData = {
      ...base,
      amount: parseFloat(formData.amount),
      tax_pct: isUAE && ["Z", "E", "O"].includes(tax_treatment) ? 0 : parseFloat(formData.tax_pct),
      category_id: formData.category_id || null,
      employee_id: formData.employee_id || null,
      project_id: formData.project_id || null,
      attachments: attachments,
      // UAE input VAT fields — never sent for India, so India expenses are unchanged
      ...(isUAE ? {
        supplier_trn, tax_treatment, invoice_reference,
        // Recoverability is never assumed: blank = not yet classified
        recoverable_pct: recoverable_pct === "" ? null : Number(recoverable_pct),
      } : {}),
    };
    
    onAdd(submitData);
  }

  const calculatedAmount = () => {
    const amount = parseFloat(formData.amount) || 0;
    const taxPct = parseFloat(formData.tax_pct) || 0;
    
    if (taxPct === 0) return amount;
    
    if (formData.gst_included) {
      // Amount includes GST - show base and tax breakdown
      const base = amount / (1 + taxPct / 100);
      const tax = amount - base;
      return { total: amount, base: base.toFixed(2), tax: tax.toFixed(2) };
    } else {
      // Amount is base - calculate tax on top
      const tax = amount * (taxPct / 100);
      const total = amount + tax;
      return { total: total.toFixed(2), base: amount, tax: tax.toFixed(2) };
    }
  };

  const amountBreakdown = calculatedAmount();

  return (
    <div className="modal-overlay">
      <div className="modal-container large">
        {/* Header */}
        <div className="modal-header">
          <div>
            <p className="eyebrow">New Expense</p>
            <h2 className="modal-title">Add Expense</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Basic Information */}
          <div className="form-section">
            <h3 className="form-section-title">
              <Receipt size={16} />
              Expense Details
            </h3>
            
            <div className="form-row">
              <label className="field full-width">
                <span>Expense Title <span className="required">*</span></span>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g., Flight tickets to Mumbai"
                  className={errors.title ? "error" : ""}
                />
                {errors.title && <span className="error-text">{errors.title}</span>}
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                <span>Category</span>
                <select name="category_id" value={formData.category_id} onChange={handleChange}>
                  <option value="">Select Category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                  <option value="travel">Travel</option>
                  <option value="equipment">Equipment</option>
                  <option value="meals">Meals & Entertainment</option>
                  <option value="office">Office Supplies</option>
                  <option value="software">Software</option>
                  <option value="transportation">Transportation</option>
                  <option value="other">Other</option>
                </select>
              </label>
              
              <label className="field">
                <span>Employee</span>
                <select name="employee_id" value={formData.employee_id} onChange={handleChange}>
                  <option value="">Select Employee</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                <span>Vendor/Supplier</span>
                <input
                  type="text"
                  name="vendor"
                  value={formData.vendor}
                  onChange={handleChange}
                  placeholder="e.g., IndiGo Airlines"
                />
              </label>
              
              <label className="field">
                <span>Expense Date <span className="required">*</span></span>
                <input
                  type="date"
                  name="expense_date"
                  value={formData.expense_date}
                  onChange={handleChange}
                  className={errors.expense_date ? "error" : ""}
                />
                {errors.expense_date && <span className="error-text">{errors.expense_date}</span>}
              </label>
            </div>
          </div>

          {/* Financial Information */}
          <div className="form-section">
            <h3 className="form-section-title">
              <DollarSign size={16} />
              Financial Details
            </h3>
            
            <div className="form-row">
              <label className="field">
                <span>Amount <span className="required">*</span></span>
                <div className="amount-input">
                  <select name="currency" value={formData.currency} onChange={handleChange} className="currency-select">
                    {isUAE && <option value="AED">AED</option>}
                    <option value="INR">₹ INR</option>
                    <option value="USD">$ USD</option>
                    <option value="EUR">€ EUR</option>
                  </select>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    placeholder="0.00"
                    step="0.01"
                    className={errors.amount ? "error" : ""}
                  />
                </div>
                {errors.amount && <span className="error-text">{errors.amount}</span>}
              </label>
              
              <label className="field">
                <span>Payment Method</span>
                <select name="payment_method" value={formData.payment_method} onChange={handleChange}>
                  <option value="Cash">Cash</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Petty Cash">Petty Cash</option>
                  <option value="Reimbursement">Reimbursement</option>
                  <option value="Other">Other</option>
                </select>
              </label>
            </div>

            {isUAE && (
              <>
                <div className="form-row">
                  <label className="field">
                    <span>Supplier TRN</span>
                    <input type="text" name="supplier_trn" value={formData.supplier_trn} maxLength={15} placeholder="15 digits"
                      onChange={(e) => setFormData((p) => ({ ...p, supplier_trn: e.target.value.replace(/\D/g, "") }))}
                      className={errors.supplier_trn ? "error" : ""} />
                    {errors.supplier_trn && <span className="error-text">{errors.supplier_trn}</span>}
                  </label>
                  <label className="field">
                    <span>Supplier invoice reference</span>
                    <input type="text" name="invoice_reference" value={formData.invoice_reference} onChange={handleChange} />
                  </label>
                </div>
                <div className="form-row">
                  <label className="field">
                    <span>VAT treatment</span>
                    <select name="tax_treatment" value={formData.tax_treatment} onChange={handleChange}>
                      <option value="S">Standard rated (5%)</option>
                      <option value="Z">Zero rated</option>
                      <option value="E">Exempt</option>
                      <option value="O">Out of scope</option>
                      <option value="AE">Reverse charge (import / designated supply)</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Recoverable input VAT (%)</span>
                    <input type="number" name="recoverable_pct" value={formData.recoverable_pct} onChange={handleChange}
                      placeholder="Blank = not yet classified" min="0" max="100" step="0.01" className={errors.recoverable_pct ? "error" : ""} />
                    {errors.recoverable_pct && <span className="error-text">{errors.recoverable_pct}</span>}
                    <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>Input VAT is not assumed recoverable (e.g. entertainment is often blocked).</span>
                  </label>
                </div>
              </>
            )}
            <div className="form-row">
              <label className="field">
                <span>{isUAE ? "VAT Rate (%)" : "GST/Tax Rate (%)"}</span>
                <input
                  type="number"
                  name="tax_pct"
                  value={formData.tax_pct}
                  onChange={handleChange}
                  placeholder="18"
                  step="0.01"
                  min="0"
                  max="100"
                />
              </label>
              
              <label className="field">
                <span>{isUAE ? "Pricing" : "GST Treatment"}</span>
                <div className="checkbox-field">
                  <input
                    type="checkbox"
                    name="gst_included"
                    checked={formData.gst_included}
                    onChange={handleChange}
                    id="gst_included"
                  />
                  <label htmlFor="gst_included">{isUAE ? "Amount includes VAT" : "Amount includes GST"}</label>
                </div>
              </label>
            </div>

            {/* Amount Breakdown */}
            {formData.amount && parseFloat(formData.amount) > 0 && parseFloat(formData.tax_pct) > 0 && (
              <div className="amount-breakdown">
                <h4>Amount Breakdown</h4>
                <div className="breakdown-row">
                  <span>Base Amount:</span>
                  <span>{isUAE ? "AED " : "₹"}{typeof amountBreakdown === 'object' ? amountBreakdown.base : amountBreakdown}</span>
                </div>
                {typeof amountBreakdown === 'object' && (
                  <>
                    <div className="breakdown-row">
                      <span>{isUAE ? "VAT" : "GST"} ({formData.tax_pct}%):</span>
                      <span>{isUAE ? "AED " : "₹"}{amountBreakdown.tax}</span>
                    </div>
                    <div className="breakdown-row total">
                      <span>Total Amount:</span>
                      <span>{isUAE ? "AED " : "₹"}{amountBreakdown.total}</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Additional Information */}
          <div className="form-section">
            <h3 className="form-section-title">
              <Tag size={16} />
              Additional Information
            </h3>
            
            <div className="form-row">
              <label className="field">
                <span>Project</span>
                <select name="project_id" value={formData.project_id} onChange={handleChange}>
                  <option value="">Select Project (Optional)</option>
                  {projects.map(proj => (
                    <option key={proj.id} value={proj.id}>{proj.name}</option>
                  ))}
                </select>
              </label>
              
              <label className="field">
                <span>Status</span>
                <select name="status" value={formData.status} onChange={handleChange}>
                  <option value="Draft">Draft</option>
                  <option value="Submitted">Submit for Approval</option>
                </select>
              </label>
            </div>

            <label className="field">
              <span>Description</span>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                placeholder="Additional details about this expense..."
              />
            </label>
          </div>

          {/* File Attachments */}
          <div className="form-section">
            <h3 className="form-section-title">
              <Upload size={16} />
              Attachments
            </h3>
            
            <div className="file-upload-area">
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx"
                onChange={handleFileUpload}
                id="file-upload"
                style={{ display: 'none' }}
              />
              <label htmlFor="file-upload" className="file-upload-button">
                <Upload size={16} />
                Choose Files
              </label>
              <span className="file-upload-hint">
                Upload receipts, invoices, or supporting documents (Max 10MB per file)
              </span>
            </div>

            {attachments.length > 0 && (
              <div className="attachments-list">
                {attachments.map(attachment => (
                  <div key={attachment.id} className="attachment-item">
                    <File size={14} />
                    <div className="attachment-info">
                      <span className="attachment-name">{attachment.name}</span>
                      <span className="attachment-size">{formatFileSize(attachment.size)}</span>
                    </div>
                    <button
                      type="button"
                      className="remove-attachment"
                      onClick={() => removeAttachment(attachment.id)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
              {loading ? "Adding..." : "Add Expense"}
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
          width: min(100%, 700px);
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          border: 1px solid #e5e7eb;
          position: relative;
        }

        .modal-container.large {
          width: min(100%, 800px);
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

        .field.full-width {
          grid-column: 1 / -1;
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
        .field select,
        .field textarea {
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: #ffffff;
          color: #111827;
          font-size: 0.875rem;
          transition: all 0.2s ease;
          font-family: inherit;
        }

        .field input:focus,
        .field select:focus,
        .field textarea:focus {
          outline: none;
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
          background: #ffffff;
        }

        .field input.error,
        .field select.error,
        .field textarea.error {
          border-color: #ef4444;
          box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
        }

        .amount-input {
          display: flex;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          overflow: hidden;
          background: #ffffff;
        }

        .currency-select {
          border: none;
          border-right: 1px solid #d1d5db;
          border-radius: 0;
          padding: 10px 8px;
          background: #f3f4f6;
          font-size: 0.8rem;
          width: 80px;
          color: #111827;
        }

        .amount-input input {
          border: none;
          border-radius: 0;
          flex: 1;
          background: #ffffff;
        }

        .amount-input input:focus {
          box-shadow: none;
          background: #ffffff;
        }

        .amount-input:focus-within {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .checkbox-field {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 4px;
        }

        .checkbox-field input[type="checkbox"] {
          width: 16px;
          height: 16px;
          margin: 0;
        }

        .checkbox-field label {
          font-size: 0.875rem;
          color: var(--text);
          cursor: pointer;
        }

        .amount-breakdown {
          margin-top: 16px;
          padding: 16px;
          background: #f0f9ff;
          border-radius: 6px;
          border: 1px solid #bae6fd;
        }

        .amount-breakdown h4 {
          font-size: 0.875rem;
          font-weight: 600;
          margin: 0 0 12px 0;
          color: #0c4a6e;
        }

        .breakdown-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          font-size: 0.875rem;
          color: #1e40af;
        }

        .breakdown-row.total {
          font-weight: 600;
          border-top: 2px solid #3b82f6;
          padding-top: 8px;
          margin-top: 8px;
          color: #1e3a8a;
        }

        .file-upload-area {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 20px;
          border: 2px dashed #d1d5db;
          border-radius: 6px;
          background: #f9fafb;
        }

        .file-upload-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #6366f1;
          color: white;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          transition: all 0.2s ease;
          border: none;
        }

        .file-upload-button:hover {
          background: #4f46e5;
        }

        .file-upload-hint {
          font-size: 0.8rem;
          color: #6b7280;
          text-align: center;
        }

        .attachments-list {
          margin-top: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .attachment-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
        }

        .attachment-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .attachment-name {
          font-size: 0.875rem;
          font-weight: 500;
          color: #111827;
        }

        .attachment-size {
          font-size: 0.8rem;
          color: #6b7280;
        }

        .remove-attachment {
          background: none;
          border: none;
          color: #6b7280;
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          transition: all 0.2s ease;
        }

        .remove-attachment:hover {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        .error-text {
          font-size: 0.8rem;
          color: #ef4444;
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