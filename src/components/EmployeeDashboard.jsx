// ─────────────────────────────────────────────
// src/components/EmployeeDashboard.jsx
// Limited dashboard for employees - only expenses
// ─────────────────────────────────────────────
import { useState, useEffect } from "react";
import { 
  Receipt, Plus, Filter, Search, Calendar, 
  DollarSign, Clock, CheckCircle, XCircle,
  FileText, LogOut, User, TrendingUp
} from "lucide-react";
import AddExpenseModal from "./AddExpenseModal";

export default function EmployeeDashboard({ employee, onLogout }) {
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    paid: 0,
    totalAmount: 0,
    approvedAmount: 0,
  });

  useEffect(() => {
    loadExpenses();
  }, []);

  useEffect(() => {
    filterExpenses();
  }, [expenses, searchTerm, statusFilter]);

  async function loadExpenses() {
    try {
      setLoading(true);
      const response = await fetch(`/api/rest/v1/expenses?employee_id=${employee.id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`,
          'x-company-id': employee.company_id || '',
        },
      });

      if (!response.ok) throw new Error('Failed to load expenses');

      const result = await response.json();
      const expenseData = result.data || [];
      setExpenses(expenseData);

      // Calculate stats
      const stats = {
        total: expenseData.length,
        draft: expenseData.filter(e => e.status === 'Draft').length,
        submitted: expenseData.filter(e => e.status === 'Submitted').length,
        approved: expenseData.filter(e => e.status === 'Approved').length,
        rejected: expenseData.filter(e => e.status === 'Rejected').length,
        paid: expenseData.filter(e => e.status === 'Paid').length,
        totalAmount: expenseData.reduce((sum, e) => sum + Number(e.amount || 0), 0),
        approvedAmount: expenseData
          .filter(e => e.status === 'Approved' || e.status === 'Paid')
          .reduce((sum, e) => sum + Number(e.amount || 0), 0),
      };
      setStats(stats);
    } catch (error) {
      console.error('Error loading expenses:', error);
      alert('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }

  function filterExpenses() {
    let filtered = [...expenses];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(exp =>
        exp.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.vendor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.expense_number?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(exp => exp.status === statusFilter);
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => 
      new Date(b.expense_date || b.created_at) - new Date(a.expense_date || a.created_at)
    );

    setFilteredExpenses(filtered);
  }

  async function handleAddExpense(data) {
    try {
      const payload = {
        ...data,
        employee_id: employee.id,
        user_id: employee.parent_user_id,
        company_id: employee.company_id,
      };

      const response = await fetch('/api/rest/v1/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`,
          'x-company-id': employee.company_id || '',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error('Failed to add expense');

      const result = await response.json();
      setExpenses(prev => [result.data, ...prev]);
      setShowAddModal(false);
      alert('Expense added successfully!');
    } catch (error) {
      console.error('Error adding expense:', error);
      alert('Failed to add expense');
    }
  }

  function formatCurrency(amount, currency = 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  function formatDate(date) {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  function getStatusColor(status) {
    const colors = {
      'Draft': '#6b7280',
      'Submitted': '#0ea5e9',
      'Under Review': '#f59e0b',
      'Approved': '#10b981',
      'Rejected': '#ef4444',
      'Paid': '#8b5cf6',
      'Cancelled': '#9ca3af',
    };
    return colors[status] || '#6b7280';
  }

  return (
    <div className="employee-dashboard">
      {/* Header */}
      <header className="employee-header">
        <div className="header-content">
          <div className="header-left">
            <Receipt size={32} className="header-icon" />
            <div>
              <h1>Expense Management</h1>
              <p className="header-subtitle">Welcome, {employee.full_name}</p>
            </div>
          </div>
          <div className="header-right">
            <div className="user-info">
              <User size={16} />
              <span>{employee.email}</span>
              <span className="badge">{employee.expense_role}</span>
            </div>
            <button className="logout-button" onClick={onLogout}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(99, 102, 241, 0.1)', color: '#6366f1' }}>
            <FileText size={20} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Expenses</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(14, 165, 233, 0.1)', color: '#0ea5e9' }}>
            <Clock size={20} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.submitted}</div>
            <div className="stat-label">Pending Approval</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
            <CheckCircle size={20} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.approved}</div>
            <div className="stat-label">Approved</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
            <TrendingUp size={20} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{formatCurrency(stats.totalAmount)}</div>
            <div className="stat-label">Total Amount</div>
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="actions-bar">
        <button className="primary-button" onClick={() => setShowAddModal(true)}>
          <Plus size={16} />
          Add Expense
        </button>

        <div className="actions-right">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted</option>
            <option value="Under Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Paid">Paid</option>
          </select>
        </div>
      </div>

      {/* Expenses List */}
      <div className="expenses-container">
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading expenses...</p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="empty-state">
            <Receipt size={48} />
            <h3>No expenses found</h3>
            <p>
              {searchTerm || statusFilter !== "all"
                ? "Try adjusting your filters"
                : "Create your first expense to get started"}
            </p>
            <button className="primary-button" onClick={() => setShowAddModal(true)}>
              <Plus size={16} />
              Add Expense
            </button>
          </div>
        ) : (
          <div className="expenses-list">
            {filteredExpenses.map((expense) => (
              <div key={expense.id} className="expense-card">
                <div className="expense-header">
                  <div className="expense-title">
                    <Receipt size={18} />
                    <div>
                      <h4>{expense.title}</h4>
                      <span className="expense-number">{expense.expense_number}</span>
                    </div>
                  </div>
                  <span
                    className="status-badge"
                    style={{ background: getStatusColor(expense.status) }}
                  >
                    {expense.status}
                  </span>
                </div>

                <div className="expense-body">
                  <div className="expense-details">
                    {expense.vendor && (
                      <div className="detail-item">
                        <span className="detail-label">Vendor:</span>
                        <span className="detail-value">{expense.vendor}</span>
                      </div>
                    )}
                    <div className="detail-item">
                      <span className="detail-label">Date:</span>
                      <span className="detail-value">{formatDate(expense.expense_date)}</span>
                    </div>
                    {expense.category_name && (
                      <div className="detail-item">
                        <span className="detail-label">Category:</span>
                        <span className="detail-value">{expense.category_name}</span>
                      </div>
                    )}
                    <div className="detail-item">
                      <span className="detail-label">Payment:</span>
                      <span className="detail-value">{expense.payment_method}</span>
                    </div>
                  </div>

                  <div className="expense-amount">
                    <DollarSign size={18} />
                    <span>{formatCurrency(expense.amount, expense.currency)}</span>
                  </div>
                </div>

                {expense.description && (
                  <div className="expense-description">
                    <p>{expense.description}</p>
                  </div>
                )}

                {expense.rejection_reason && expense.status === 'Rejected' && (
                  <div className="rejection-reason">
                    <XCircle size={14} />
                    <span>{expense.rejection_reason}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <AddExpenseModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddExpense}
          employees={[]}
          categories={[]}
          projects={[]}
        />
      )}

      <style jsx>{`
        .employee-dashboard {
          min-height: 100vh;
          background: #f9fafb;
        }

        .employee-header {
          background: white;
          border-bottom: 1px solid #e5e7eb;
          padding: 20px;
        }

        .header-content {
          max-width: 1400px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .header-icon {
          color: #6366f1;
        }

        .employee-header h1 {
          font-size: 1.5rem;
          font-weight: 700;
          color: #111827;
          margin: 0;
        }

        .header-subtitle {
          font-size: 0.875rem;
          color: #6b7280;
          margin: 4px 0 0 0;
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .user-info {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: #f3f4f6;
          border-radius: 8px;
          font-size: 0.875rem;
          color: #374151;
        }

        .badge {
          padding: 2px 8px;
          background: #6366f1;
          color: white;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 500;
          text-transform: capitalize;
        }

        .logout-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #ef4444;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .logout-button:hover {
          background: #dc2626;
        }

        .stats-grid {
          max-width: 1400px;
          margin: 24px auto;
          padding: 0 20px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 20px;
        }

        .stat-card {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 20px;
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .stat-content {
          flex: 1;
        }

        .stat-value {
          font-size: 1.75rem;
          font-weight: 700;
          color: #111827;
          line-height: 1;
        }

        .stat-label {
          font-size: 0.875rem;
          color: #6b7280;
          margin-top: 4px;
        }

        .actions-bar {
          max-width: 1400px;
          margin: 0 auto 24px;
          padding: 0 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
        }

        .actions-right {
          display: flex;
          gap: 12px;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          background: white;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          min-width: 280px;
        }

        .search-box input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 0.875rem;
          color: #111827;
        }

        .filter-select {
          padding: 10px 12px;
          background: white;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 0.875rem;
          color: #111827;
          cursor: pointer;
        }

        .expenses-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 0 20px 40px;
        }

        .loading-state,
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          background: white;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #f3f4f6;
          border-top-color: #6366f1;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto 16px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .empty-state svg {
          color: #d1d5db;
          margin-bottom: 16px;
        }

        .empty-state h3 {
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
          margin: 0 0 8px 0;
        }

        .empty-state p {
          color: #6b7280;
          margin: 0 0 24px 0;
        }

        .expenses-list {
          display: grid;
          gap: 16px;
        }

        .expense-card {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 20px;
        }

        .expense-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
        }

        .expense-title {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .expense-title svg {
          color: #6366f1;
        }

        .expense-title h4 {
          font-size: 1rem;
          font-weight: 600;
          color: #111827;
          margin: 0 0 4px 0;
        }

        .expense-number {
          font-size: 0.8rem;
          color: #6b7280;
        }

        .status-badge {
          padding: 4px 12px;
          border-radius: 6px;
          font-size: 0.8rem;
          font-weight: 500;
          color: white;
        }

        .expense-body {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
        }

        .expense-details {
          flex: 1;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }

        .detail-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .detail-label {
          font-size: 0.75rem;
          color: #6b7280;
          font-weight: 500;
        }

        .detail-value {
          font-size: 0.875rem;
          color: #111827;
        }

        .expense-amount {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: rgba(99, 102, 241, 0.1);
          border-radius: 8px;
          color: #6366f1;
          font-size: 1.25rem;
          font-weight: 700;
          white-space: nowrap;
        }

        .expense-description {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid #e5e7eb;
        }

        .expense-description p {
          font-size: 0.875rem;
          color: #6b7280;
          margin: 0;
        }

        .rejection-reason {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 16px;
          padding: 12px;
          background: rgba(239, 68, 68, 0.1);
          border-radius: 8px;
          color: #ef4444;
          font-size: 0.875rem;
        }

        .primary-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #6366f1;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .primary-button:hover {
          background: #4f46e5;
        }

        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }

          .header-right {
            width: 100%;
            flex-direction: column;
            align-items: stretch;
          }

          .actions-bar {
            flex-direction: column;
            align-items: stretch;
          }

          .actions-right {
            flex-direction: column;
          }

          .search-box {
            min-width: auto;
          }

          .expense-body {
            flex-direction: column;
          }

          .expense-details {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
