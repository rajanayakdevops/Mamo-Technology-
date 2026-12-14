import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

const ToastNotification = ({ toast, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Trigger entrance animation
    const timer = setTimeout(() => setIsVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => onClose(toast.id), 300);
  };

  useEffect(() => {
    // Auto-close after duration
    if (toast.duration > 0) {
      const timer = setTimeout(handleClose, toast.duration);
      return () => clearTimeout(timer);
    }
  }, [toast.duration]);

  const getIcon = () => {
    switch (toast.type) {
      case 'success': return <CheckCircle size={18} />;
      case 'error': return <XCircle size={18} />;
      case 'warning': return <AlertCircle size={18} />;
      default: return <Info size={18} />;
    }
  };

  const getStyles = () => {
    const baseStyles = {
      background: 'var(--surface1)',
      border: '1px solid var(--border)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    };

    const typeStyles = {
      success: { borderLeftColor: '#10B981', color: '#10B981' },
      error: { borderLeftColor: '#EF4444', color: '#EF4444' },
      warning: { borderLeftColor: '#F59E0B', color: '#F59E0B' },
      info: { borderLeftColor: '#3B82F6', color: '#3B82F6' },
    };

    return { ...baseStyles, ...typeStyles[toast.type] };
  };

  return (
    <div 
      className={`toast-notification ${isVisible ? 'toast-visible' : ''} ${isExiting ? 'toast-exiting' : ''}`}
      style={getStyles()}
      onClick={toast.onClick}
    >
      <div className="toast-content">
        <div className="toast-icon">
          {getIcon()}
        </div>
        <div className="toast-text">
          <div className="toast-title">{toast.title}</div>
          {toast.message && (
            <div className="toast-message">{toast.message}</div>
          )}
        </div>
      </div>
      <button 
        className="toast-close" 
        onClick={(e) => {
          e.stopPropagation();
          handleClose();
        }}
        type="button"
        aria-label="Close notification"
      >
        <X size={14} />
      </button>

      <style jsx>{`
        .toast-notification {
          position: relative;
          min-width: 300px;
          max-width: 400px;
          padding: 16px;
          border-radius: 8px;
          border-left-width: 4px;
          margin-bottom: 12px;
          cursor: ${toast.onClick ? 'pointer' : 'default'};
          transform: translateX(100%);
          opacity: 0;
          transition: all 0.3s ease-in-out;
        }

        .toast-visible {
          transform: translateX(0);
          opacity: 1;
        }

        .toast-exiting {
          transform: translateX(100%);
          opacity: 0;
        }

        .toast-content {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }

        .toast-icon {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .toast-text {
          flex: 1;
          min-width: 0;
        }

        .toast-title {
          font-weight: 600;
          font-size: 0.875rem;
          color: var(--text);
          margin-bottom: 2px;
          line-height: 1.3;
        }

        .toast-message {
          font-size: 0.8rem;
          color: var(--muted);
          line-height: 1.4;
          word-wrap: break-word;
        }

        .toast-close {
          position: absolute;
          top: 8px;
          right: 8px;
          background: transparent;
          border: none;
          color: var(--muted);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background-color 0.15s ease;
        }

        .toast-close:hover {
          background: var(--surface3);
          color: var(--text);
        }

        .toast-notification:hover {
          transform: scale(1.02);
        }
      `}</style>
    </div>
  );
};

const ToastContainer = ({ toasts, removeToast }) => {
  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <ToastNotification
          key={toast.id}
          toast={toast}
          onClose={removeToast}
        />
      ))}

      <style jsx>{`
        .toast-container {
          position: fixed;
          top: 80px;
          right: 20px;
          z-index: 9999;
          pointer-events: none;
        }

        .toast-container > :global(.toast-notification) {
          pointer-events: auto;
        }

        @media (max-width: 480px) {
          .toast-container {
            top: 70px;
            right: 10px;
            left: 10px;
          }
          
          .toast-container > :global(.toast-notification) {
            min-width: auto;
            max-width: none;
          }
        }
      `}</style>
    </div>
  );
};

export default ToastContainer;