import { useState } from "react";
import { INVOICE_TEMPLATES } from "./templateConfig";

export default function TemplateSelector({ selectedTemplate, onTemplateChange, invoice, companyProfile, bankAccounts }) {
  const [showPreview, setShowPreview] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState(null);

  const handleTemplateSelect = (templateId) => {
    onTemplateChange(templateId);
    // Save to localStorage for future use
    localStorage.setItem('lastSelectedInvoiceTemplate', templateId);
  };

  const openPreview = (templateId) => {
    setPreviewTemplate(templateId);
    setShowPreview(true);
  };

  return (
    <div className="template-selector">
      <div className="template-selector-header">
        <h3>Invoice Template</h3>
        <p>Choose from 5 professional designs for your business needs</p>
      </div>
      
      <div className="template-grid">
        {INVOICE_TEMPLATES.map((template) => (
          <div
            key={template.id}
            className={`template-card ${selectedTemplate === template.id ? 'selected' : ''}`}
            onClick={() => handleTemplateSelect(template.id)}
          >
            <div className="template-preview">
              <img 
                src={template.previewImage} 
                alt={`${template.name} Preview`}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextElementSibling.style.display = 'flex';
                }}
              />
              <div className="template-preview-fallback" style={{ display: 'none' }}>
                <div className={`template-icon ${template.id}`}>
                  <div className="icon-content">
                    {template.id === 'corporate' && '🏢'}
                    {template.id === 'minimal' && '⚡'}
                    {template.id === 'premium' && '👑'}
                    {template.id === 'creative' && '🎨'}
                    {template.id === 'classic' && '📄'}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="template-info">
              <h4>{template.name}</h4>
              <p>{template.description}</p>
              
              <div className="template-tags">
                {template.tags.map((tag) => (
                  <span key={tag} className={`tag tag-${tag}`}>
                    {tag}
                  </span>
                ))}
              </div>
              
              <div className="template-features">
                <div className="feature-list">
                  {template.features.map((feature, index) => (
                    <span key={index} className="feature">
                      ✓ {feature}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="template-actions">
              <button
                type="button"
                className="btn-preview"
                onClick={(e) => {
                  e.stopPropagation();
                  openPreview(template.id);
                }}
              >
                Preview
              </button>
              
              {selectedTemplate === template.id && (
                <span className="selected-indicator">
                  ✓ Selected
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {showPreview && previewTemplate && (
        <TemplatePreviewModal
          templateId={previewTemplate}
          invoice={invoice}
          companyProfile={companyProfile}
          bankAccounts={bankAccounts}
          onClose={() => setShowPreview(false)}
          onSelect={() => {
            handleTemplateSelect(previewTemplate);
            setShowPreview(false);
          }}
        />
      )}
      
      <style jsx>{`
        .template-selector {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 24px;
          margin-bottom: 24px;
        }
        
        .template-selector-header {
          margin-bottom: 20px;
        }
        
        .template-selector-header h3 {
          font-size: 1.125rem;
          font-weight: 600;
          margin-bottom: 4px;
          color: var(--text);
        }
        
        .template-selector-header p {
          color: var(--muted);
          font-size: 0.875rem;
        }
        
        .template-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 16px;
        }
        
        .template-card {
          border: 2px solid var(--border);
          border-radius: var(--radius);
          overflow: hidden;
          cursor: pointer;
          transition: all var(--transition-fast);
          background: var(--surface);
        }
        
        .template-card:hover {
          border-color: var(--accent-soft2);
          box-shadow: var(--shadow-md);
          transform: translateY(-2px);
        }
        
        .template-card.selected {
          border-color: var(--accent);
          box-shadow: var(--shadow-lg);
          background: var(--accent-soft);
        }
        
        .template-preview {
          height: 160px;
          overflow: hidden;
          position: relative;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
        }
        
        .template-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .template-preview-fallback {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .template-icon {
          width: 60px;
          height: 60px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
        }
        
        .template-icon.corporate {
          background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
        }
        
        .template-icon.minimal {
          background: linear-gradient(135deg, #6b7280 0%, #9ca3af 100%);
        }
        
        .template-icon.premium {
          background: linear-gradient(135deg, #92400e 0%, #d97706 100%);
        }
        
        .template-icon.creative {
          background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%);
        }
        
        .template-icon.classic {
          background: linear-gradient(135deg, #059669 0%, #10b981 100%);
        }
        
        .template-info {
          padding: 16px;
        }
        
        .template-info h4 {
          font-size: 1rem;
          font-weight: 600;
          margin-bottom: 4px;
          color: var(--text);
        }
        
        .template-info p {
          color: var(--muted);
          font-size: 0.875rem;
          margin-bottom: 12px;
          line-height: 1.4;
        }
        
        .template-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 12px;
        }
        
        .tag {
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
          text-transform: capitalize;
        }
        
        .tag-b2b { background: #dbeafe; color: #1d4ed8; }
        .tag-enterprise { background: #f3f4f6; color: #374151; }
        .tag-consulting { background: #fef3c7; color: #92400e; }
        .tag-creative { background: #ede9fe; color: #7c3aed; }
        .tag-finance { background: #d1fae5; color: #059669; }
        .tag-legal { background: #f0fdf4; color: #16a34a; }
        .tag-freelance { background: #fce7f3; color: #be185d; }
        
        .template-features {
          margin-bottom: 12px;
        }
        
        .feature-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .feature {
          font-size: 0.75rem;
          color: var(--muted);
          display: flex;
          align-items: center;
          gap: 6px;
        }
        
        .template-actions {
          padding: 12px 16px;
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .btn-preview {
          padding: 6px 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: var(--surface);
          color: var(--text2);
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        
        .btn-preview:hover {
          border-color: var(--accent);
          color: var(--accent);
        }
        
        .selected-indicator {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--accent);
          display: flex;
          align-items: center;
          gap: 4px;
        }
        
        @media (max-width: 768px) {
          .template-grid {
            grid-template-columns: 1fr;
          }
          
          .template-card {
            margin-bottom: 12px;
          }
        }
      `}</style>
    </div>
  );
}

function TemplatePreviewModal({ templateId, invoice, companyProfile, bankAccounts, onClose, onSelect }) {
  // This will be implemented to show full template previews
  return (
    <div className="template-preview-modal">
      <div className="modal-overlay" onClick={onClose} />
      <div className="modal-content">
        <div className="modal-header">
          <h3>Template Preview</h3>
          <button onClick={onClose} className="modal-close">✕</button>
        </div>
        <div className="modal-body">
          {/* Template preview will be rendered here */}
          <div className="preview-placeholder">
            <p>Template preview for {templateId} will be shown here</p>
          </div>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-cancel">Cancel</button>
          <button onClick={onSelect} className="btn-select">Use This Template</button>
        </div>
      </div>
      
      <style jsx>{`
        .template-preview-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }
        
        .modal-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
        }
        
        .modal-content {
          position: relative;
          background: var(--surface);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-xl);
          max-width: 90vw;
          max-height: 90vh;
          width: 800px;
          overflow: hidden;
        }
        
        .modal-header {
          padding: 20px 24px;
          border-bottom: 1px solid var(--border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .modal-header h3 {
          font-size: 1.125rem;
          font-weight: 600;
        }
        
        .modal-close {
          background: none;
          border: none;
          font-size: 1.25rem;
          color: var(--muted);
          cursor: pointer;
          padding: 4px;
        }
        
        .modal-body {
          padding: 24px;
          max-height: 60vh;
          overflow-y: auto;
        }
        
        .modal-footer {
          padding: 16px 24px;
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }
        
        .btn-cancel, .btn-select {
          padding: 8px 16px;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
        }
        
        .btn-cancel {
          border: 1px solid var(--border);
          background: var(--surface);
          color: var(--text2);
        }
        
        .btn-select {
          border: 1px solid var(--accent);
          background: var(--accent);
          color: white;
        }
      `}</style>
    </div>
  );
}