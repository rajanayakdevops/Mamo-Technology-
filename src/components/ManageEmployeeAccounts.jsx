// ─────────────────────────────────────────────
// src/components/ManageEmployeeAccounts.jsx
// Admin interface for creating employee login accounts
// ─────────────────────────────────────────────
import { useState, useEffect } from "react";
import { 
  Users, Plus, Key, Mail, Lock, CheckCircle, 
  XCircle, ToggleLeft, ToggleRight, Trash2, AlertCircle 
} from "lucide-react";

export default function ManageEmployeeAccounts({ companyId }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => {
    loadEmployees();
  }, [companyId]);

  async function loadEmployees() {
    try {
      setLoading(true);
      const response = await fetch('/api/rest/v1/employees', {
        headers: {
          'x-company-id': companyId || '',
        },
      });

      if (!response.ok) throw new Error('Failed to load employees');

      const result = await response.json();
      setEmployees(result.data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
      alert('Failed to load employees');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAccount(employeeId, email, password) {
    try {
      const response = await fetch('/api/rest/v1/employee-auth/create-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-company-id': companyId || '',
        },
        body: JSON.stringify({
          employee_id: employeeId,
          email,
          password,
          send_invite_email: false,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create account');
      }

      alert('Login credentials created successfully!');
      loadEmployees();
      setShowCreateModal(false);
      setSelectedEmployee(null);
    } catch (error) {
      console.error('Error creating account:', error);
      alert(error.message || 'Failed to create account');
    }
  }

  async function handleToggleAccess(employeeId, currentStatus) {
    if (!confirm(`Are you sure you want to ${currentStatus ? 'disable' : 'enable'} login access?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/rest/v1/employee-auth/toggle-access/${employeeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-company-id': companyId || '',
        },
        body: JSON.stringify({
          can_login: !currentStatus,
        }),
      });

      if (!response.ok) throw new Error('Failed to toggle access');

      alert(`Login access ${!currentStatus ? 'enabled' : 'disabled'} successfully!`);
      loadEmployees();
    } catch (error) {
      console.error('Error toggling access:', error);
      alert('Failed to toggle access');
    }
  }

  async function handleRevokeAccess(employeeId, employeeName) {
    if (!confirm(`Are you sure you want to completely revoke login access for ${employeeName}? This will delete their account.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/rest/v1/employee-auth/revoke-access/${employeeId}`, {
        method: 'DELETE',
        headers: {
          'x-company-id': companyId || '',
        },
      });

      if (!response.ok) throw new Error('Failed to revoke access');

      alert('Access revoked successfully!');
      loadEmployees();
    } catch (error) {
      console.error('Error revoking access:', error);
      alert('Failed to revoke access');
    }
  }

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading employees...</div>;
  }

  return (
    <div className="manage-employee-accounts">
      <div className="section-header">
        <div>
          <h2>
            <Key size={20} />
            Employee Login Accounts
          </h2>
          <p>Grant employees access to submit and track their expenses</p>
        </div>
      </div>

      <div className="info-banner">
        <AlertCircle size={18} />
        <div>
          <strong>How it works:</strong> Create login credentials for employees so they can access
          the expense section. Employees will only see their own expenses and cannot access invoices,
          customers, or other admin features.
        </div>
      </div>

      <div className="employees-grid">
        {employees.length === 0 ? (
          <div className="empty-state">
            <Users size={48} />
            <p>No employees found. Create employees first before granting login access.</p>
          </div>
        ) : (
          employees.map((employee) => (
            <div key={employee.id} className="employee-card">
              <div className="employee-info">
                <div className="employee-avatar">
                  {employee.full_name.charAt(0).toUpperCase()}
                </div>
                <div className="employee-details">
                  <h3>{employee.full_name}</h3>
                  <p className="employee-code">{employee.employee_code}</p>
                  <div className="employee-meta">
                    {employee.department && (
                      <span className="meta-tag">{employee.department}</span>
                    )}
                    <span className="meta-tag role">{employee.expense_role}</span>
                  </div>
                </div>
              </div>

              <div className="employee-actions">
                {employee.has_login_access ? (
                  <>
                    <div className="access-status enabled">
                      <CheckCircle size={16} />
                      <span>Login Active</span>
                    </div>
                    <div className="access-email">
                      <Mail size={14} />
                      <span>{employee.login_email}</span>
                    </div>
                    <div className="action-buttons">
                      <button
                        className="toggle-button"
                        onClick={() => handleToggleAccess(employee.id, true)}
                        title="Disable login"
                      >
                        <ToggleRight size={18} />
                      </button>
                      <button
                        className="revoke-button"
                        onClick={() => handleRevokeAccess(employee.id, employee.full_name)}
                        title="Revoke access completely"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="access-status disabled">
                      <XCircle size={16} />
                      <span>No Login Access</span>
                    </div>
                    <button
                      className="create-button"
                      onClick={() => {
                        setSelectedEmployee(employee);
                        setShowCreateModal(true);
                      }}
                    >
                      <Plus size={16} />
                      Create Login
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Account Modal */}
      {showCreateModal && selectedEmployee && (
        <CreateAccountModal
          employee={selectedEmployee}
          onClose={() => {
            setShowCreateModal(false);
            setSelectedEmployee(null);
          }}
          onCreate={handleCreateAccount}
        />
      )}

      <style jsx>{`
        .manage-employee-accounts {
          padding: 24px;
          max-width: 1400px;
          margin: 0 auto;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
        }

        .section-header h2 {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 1.5rem;
          font-weight: 700;
          color: #111827;
          margin: 0 0 8px 0;
        }

        .section-header p {
          color: #6b7280;
          margin: 0;
          font-size: 0.875rem;
        }

        .info-banner {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          background: rgba(14, 165, 233, 0.1);
          border: 1px solid rgba(14, 165, 233, 0.2);
          border-radius: 8px;
          margin-bottom: 24px;
          color: #0c4a6e;
          font-size: 0.875rem;
        }

        .info-banner svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        .employees-grid {
          display: grid;
          gap: 16px;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          background: white;
          border-radius: 12px;
          border: 1px dashed #d1d5db;
          color: #6b7280;
        }

        .empty-state svg {
          color: #d1d5db;
          margin-bottom: 16px;
        }

        .employee-card {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .employee-info {
          display: flex;
          align-items: center;
          gap: 16px;
          flex: 1;
        }

        .employee-avatar {
          width: 56px;
          height: 56px;
          border-radius: 12px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          font-weight: 700;
        }

        .employee-details h3 {
          font-size: 1rem;
          font-weight: 600;
          color: #111827;
          margin: 0 0 4px 0;
        }

        .employee-code {
          font-size: 0.8rem;
          color: #6b7280;
          margin: 0 0 8px 0;
        }

        .employee-meta {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .meta-tag {
          padding: 2px 8px;
          background: #f3f4f6;
          color: #6b7280;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .meta-tag.role {
          background: rgba(99, 102, 241, 0.1);
          color: #6366f1;
        }

        .employee-actions {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
        }

        .access-status {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .access-status.enabled {
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
        }

        .access-status.disabled {
          background: rgba(107, 114, 128, 0.1);
          color: #6b7280;
        }

        .access-email {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          color: #6b7280;
        }

        .action-buttons {
          display: flex;
          gap: 8px;
        }

        .toggle-button,
        .revoke-button {
          padding: 8px;
          border: 1px solid #d1d5db;
          background: white;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .toggle-button {
          color: #6366f1;
        }

        .toggle-button:hover {
          background: rgba(99, 102, 241, 0.1);
          border-color: #6366f1;
        }

        .revoke-button {
          color: #ef4444;
        }

        .revoke-button:hover {
          background: rgba(239, 68, 68, 0.1);
          border-color: #ef4444;
        }

        .create-button {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          background: #6366f1;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .create-button:hover {
          background: #4f46e5;
        }

        @media (max-width: 768px) {
          .employee-card {
            flex-direction: column;
            align-items: flex-start;
          }

          .employee-actions {
            width: 100%;
            align-items: stretch;
          }

          .action-buttons {
            justify-content: space-between;
          }
        }
      `}</style>
    </div>
  );
}

// Create Account Modal Component
function CreateAccountModal({ employee, onClose, onCreate }) {
  const [email, setEmail] = useState(employee.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const newErrors = {};

    if (!email || !email.includes('@')) {
      newErrors.email = 'Valid email is required';
    }

    if (!password || password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    await onCreate(employee.id, email, password);
    setLoading(false);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>Create Login Account</h3>
            <p>for {employee.full_name}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>
              <Mail size={16} />
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="employee@company.com"
              className={errors.email ? 'error' : ''}
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label>
              <Lock size={16} />
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className={errors.password ? 'error' : ''}
            />
            {errors.password && <span className="error-text">{errors.password}</span>}
          </div>

          <div className="form-group">
            <label>
              <Lock size={16} />
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className={errors.confirmPassword ? 'error' : ''}
            />
            {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
          </div>

          <div className="info-note">
            <AlertCircle size={16} />
            <span>
              The employee will be able to log in with this email and password to access
              only the expense management section.
            </span>
          </div>

          <div className="modal-actions">
            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Creating...' : 'Create Account'}
            </button>
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>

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
          }

          .modal-container {
            background: white;
            border-radius: 12px;
            padding: 24px;
            width: min(100%, 500px);
            max-height: 90vh;
            overflow-y: auto;
          }

          .modal-header h3 {
            font-size: 1.25rem;
            font-weight: 600;
            color: #111827;
            margin: 0 0 4px 0;
          }

          .modal-header p {
            font-size: 0.875rem;
            color: #6b7280;
            margin: 0 0 24px 0;
          }

          .modal-form {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }

          .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .form-group label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.875rem;
            font-weight: 500;
            color: #374151;
          }

          .form-group input {
            padding: 10px 12px;
            border: 1px solid #d1d5db;
            border-radius: 6px;
            font-size: 0.875rem;
            transition: all 0.2s ease;
          }

          .form-group input:focus {
            outline: none;
            border-color: #6366f1;
            box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
          }

          .form-group input.error {
            border-color: #ef4444;
          }

          .error-text {
            font-size: 0.8rem;
            color: #ef4444;
          }

          .info-note {
            display: flex;
            gap: 12px;
            padding: 12px;
            background: rgba(99, 102, 241, 0.1);
            border-radius: 6px;
            font-size: 0.8rem;
            color: #4f46e5;
          }

          .info-note svg {
            flex-shrink: 0;
            margin-top: 2px;
          }

          .modal-actions {
            display: flex;
            gap: 12px;
            margin-top: 8px;
          }

          .primary-button,
          .secondary-button {
            flex: 1;
            padding: 10px 16px;
            border-radius: 6px;
            font-size: 0.875rem;
            font-weight: 500;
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
            background: white;
            color: #374151;
            border: 1px solid #d1d5db;
          }

          .secondary-button:hover {
            background: #f3f4f6;
          }
        `}</style>
      </div>
    </div>
  );
}
