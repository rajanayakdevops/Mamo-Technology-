import { useState, useEffect } from "react";
import { 
  Receipt, Plus, Edit, Trash2, Search, Download, Filter, Eye,
  Calendar, User, Tag, DollarSign, MoreHorizontal, FileText,
  CheckCircle, Clock, XCircle, AlertTriangle, Upload
} from "lucide-react";
import AddExpenseModal from "./AddExpenseModal";

export default function ExpensesPage({ onMenuToggle, companyId, countryCode = "IN" }) {
  const curSym = countryCode === "AE" ? "AED " : "₹"; // multi-country display only
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date_desc");
  const [selectedExpenses, setSelectedExpenses] = useState([]);
  const [viewMode, setViewMode] = useState("table"); // table, cards
  const [showAddModal, setShowAddModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [employees, setEmployees] = useState([]);
  const [categories, setCategories] = useState([]);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    loadExpenses();
    loadEmployees();
    loadCategories();
  }, [companyId]);

  async function loadExpenses() {
    try {
      setLoading(true);
      const token = localStorage.getItem('supabase.auth.token');
      if (!token) {
        console.warn('No auth token found');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/rest/v1/expenses', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load expenses');
      }

      const result = await response.json();
      setExpenses(result.data || []);
    } catch (error) {
      console.error('Error loading expenses:', error);
      // Keep the mock data on error for demonstration
    } finally {
      setLoading(false);
    }
  }

  async function loadEmployees() {
    try {
      const token = localStorage.getItem('supabase.auth.token');
      if (!token) return;

      const response = await fetch('/api/rest/v1/employees', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        }
      });

      if (response.ok) {
        const result = await response.json();
        setEmployees(result.data || []);
      }
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  }

  async function loadCategories() {
    try {
      const token = localStorage.getItem('supabase.auth.token');
      if (!token) return;

      const response = await fetch('/api/rest/v1/expense-categories', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        }
      });

      if (response.ok) {
        const result = await response.json();
        setCategories(result.data || []);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  }

  async function handleAddExpense(expenseData) {
    try {
      setAddLoading(true);
      setFeedback("");
      
      const token = localStorage.getItem('supabase.auth.token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch('/api/rest/v1/expenses', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        },
        body: JSON.stringify(expenseData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to add expense');
      }

      setFeedback("Expense added successfully!");
      setExpenses(prev => [result.data, ...prev]);
      
      // Close modal after short delay
      setTimeout(() => {
        setShowAddModal(false);
        setFeedback("");
      }, 1500);

    } catch (error) {
      console.error('Error adding expense:', error);
      setFeedback(error.message || 'Failed to add expense. Please try again.');
    } finally {
      setAddLoading(false);
    }
  }

  useEffect(() => {
    // Mock data with enhanced fields - replace with actual API call
    setTimeout(() => {
      if (expenses.length === 0) { // Only use mock if no real data
        setExpenses([
        {
          id: 1,
          expenseNumber: "EXP-001",
          date: "2024-01-20",
          description: "Flight to Mumbai",
          category: "Travel",
          amount: 8500,
          status: "Approved",
          employee: "John Doe",
          employeeAvatar: "JD",
          receipt: true,
          submittedDate: "2024-01-20",
          approvedDate: "2024-01-21",
          approver: "Sarah Manager",
          paymentMethod: "Corporate Card",
          tags: ["Business Travel", "Client Meeting"]
        },
        {
          id: 2,
          expenseNumber: "EXP-002", 
          date: "2024-01-19",
          description: "MacBook Pro for development team",
          category: "Equipment",
          amount: 165000,
          status: "Pending",
          employee: "Jane Smith",
          employeeAvatar: "JS",
          receipt: true,
          submittedDate: "2024-01-19",
          paymentMethod: "Purchase Order",
          tags: ["Equipment", "Development", "Urgent"]
        },
        {
          id: 3,
          expenseNumber: "EXP-003",
          date: "2024-01-18",
          description: "Client lunch at Taj Hotel",
          category: "Meals & Entertainment", 
          amount: 4250,
          status: "Rejected",
          employee: "Mike Johnson",
          employeeAvatar: "MJ",
          receipt: false,
          submittedDate: "2024-01-18",
          rejectedDate: "2024-01-19",
          rejectionReason: "Receipt not provided",
          paymentMethod: "Personal - Reimbursement",
          tags: ["Client Entertainment"]
        },
        {
          id: 4,
          expenseNumber: "EXP-004",
          date: "2024-01-17",
          description: "Office supplies and stationery",
          category: "Office Supplies",
          amount: 2890,
          status: "Approved",
          employee: "Sarah Wilson", 
          employeeAvatar: "SW",
          receipt: true,
          submittedDate: "2024-01-17",
          approvedDate: "2024-01-18",
          paymentMethod: "Petty Cash",
          tags: ["Office", "Supplies"]
        },
        {
          id: 5,
          expenseNumber: "EXP-005",
          date: "2024-01-16",
          description: "Adobe Creative Suite Annual License",
          category: "Software",
          amount: 52800,
          status: "Paid",
          employee: "David Lee",
          employeeAvatar: "DL", 
          receipt: true,
          submittedDate: "2024-01-16",
          approvedDate: "2024-01-17",
          paidDate: "2024-01-19",
          paymentMethod: "Bank Transfer",
          tags: ["Software", "License", "Design Team"]
        },
        {
          id: 6,
          expenseNumber: "EXP-006",
          date: "2024-01-15",
          description: "Uber rides for client meetings",
          category: "Transportation",
          amount: 1250,
          status: "Draft",
          employee: "Emma Davis",
          employeeAvatar: "ED",
          receipt: true,
          paymentMethod: "Personal - Reimbursement",
          tags: ["Transportation", "Client Meetings"]
        }
      ]);
      }
      setLoading(false);
    }, 500);
  }, [companyId, expenses.length]);

  const filteredExpenses = expenses.filter(expense => {
    const matchesSearch = expense.description.toLowerCase().includes(searchValue.toLowerCase()) ||
                         expense.employee.toLowerCase().includes(searchValue.toLowerCase()) ||
                         expense.category.toLowerCase().includes(searchValue.toLowerCase()) ||
                         expense.expenseNumber.toLowerCase().includes(searchValue.toLowerCase());
    const matchesStatus = statusFilter === "all" || expense.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesCategory = categoryFilter === "all" || expense.category === categoryFilter;
    
    const expenseDate = new Date(expense.date);
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
    
    let matchesDate = true;
    if (dateFilter === "today") {
      matchesDate = expenseDate.toDateString() === new Date().toDateString();
    } else if (dateFilter === "week") {
      matchesDate = expenseDate >= startOfWeek;
    } else if (dateFilter === "month") {
      matchesDate = expenseDate >= startOfMonth;
    }
    
    return matchesSearch && matchesStatus && matchesCategory && matchesDate;
  });

  // Sort expenses
  const sortedExpenses = [...filteredExpenses].sort((a, b) => {
    switch (sortBy) {
      case "date_desc": return new Date(b.date) - new Date(a.date);
      case "date_asc": return new Date(a.date) - new Date(b.date);
      case "amount_desc": return b.amount - a.amount;
      case "amount_asc": return a.amount - b.amount;
      case "status": return a.status.localeCompare(b.status);
      default: return 0;
    }
  });

  const totalAmount = sortedExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const statusCounts = {
    total: sortedExpenses.length,
    approved: sortedExpenses.filter(e => e.status === 'Approved').length,
    pending: sortedExpenses.filter(e => e.status === 'Pending').length,
    rejected: sortedExpenses.filter(e => e.status === 'Rejected').length,
    draft: sortedExpenses.filter(e => e.status === 'Draft').length,
    paid: sortedExpenses.filter(e => e.status === 'Paid').length
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedExpenses(sortedExpenses.map(e => e.id));
    } else {
      setSelectedExpenses([]);
    }
  };

  const handleSelectExpense = (expenseId, checked) => {
    if (checked) {
      setSelectedExpenses([...selectedExpenses, expenseId]);
    } else {
      setSelectedExpenses(selectedExpenses.filter(id => id !== expenseId));
    }
  };

  const getStatusIcon = (status) => {
    switch (status.toLowerCase()) {
      case 'approved': return <CheckCircle size={14} />;
      case 'pending': return <Clock size={14} />;
      case 'rejected': return <XCircle size={14} />;
      case 'paid': return <CheckCircle size={14} />;
      case 'draft': return <FileText size={14} />;
      default: return <AlertTriangle size={14} />;
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'approved': return '#10b981';
      case 'pending': return '#f59e0b';
      case 'rejected': return '#ef4444';
      case 'paid': return '#06b6d4';
      case 'draft': return '#6b7280';
      default: return '#6b7280';
    }
  };

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>☰</div>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Expenses</div>
            <div className="topbar-subtitle">Track and manage business expenses</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {selectedExpenses.length > 0 && (
            <>
              <button className="secondary-button" type="button">
                <Download size={15} />
                Export Selected ({selectedExpenses.length})
              </button>
              <button className="secondary-button" type="button">
                <Trash2 size={15} />
                Delete Selected
              </button>
            </>
          )}
          <button className="secondary-button" type="button">
            <Download size={15} /> Export All
          </button>
          <button className="primary-button" type="button" onClick={() => setShowAddModal(true)}>
            <Plus size={15} /> Add Expense
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Enhanced Stats Bar */}
        <div className="expense-stats-bar">
          <div className="stat-item">
            <span className="stat-number">{statusCounts.total}</span>
            <span className="stat-label">Total</span>
          </div>
          <div className="stat-separator" />
          <div className="stat-item approved">
            <span className="stat-number">{statusCounts.approved}</span>
            <span className="stat-label">Approved</span>
          </div>
          <div className="stat-item pending">
            <span className="stat-number">{statusCounts.pending}</span>
            <span className="stat-label">Pending</span>
          </div>
          <div className="stat-item rejected">
            <span className="stat-number">{statusCounts.rejected}</span>
            <span className="stat-label">Rejected</span>
          </div>
          <div className="stat-item paid">
            <span className="stat-number">{statusCounts.paid}</span>
            <span className="stat-label">Paid</span>
          </div>
          <div className="stat-separator" />
          <div className="stat-item total-amount">
            <span className="stat-number">{curSym}{totalAmount.toLocaleString('en-IN')}</span>
            <span className="stat-label">Total Amount</span>
          </div>
        </div>

        <div className="table-card enhanced-table">
          <div className="table-card-header">
            <div className="table-header-left">
              <span className="table-card-title">All Expenses</span>
              <span className="table-card-count">{sortedExpenses.length}</span>
            </div>
            
            <div className="table-header-actions">
              {/* Enhanced Filters */}
              <div className="filter-group">
                <select 
                  className="filter-select" 
                  value={dateFilter} 
                  onChange={(e) => setDateFilter(e.target.value)}
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                </select>
                
                <select 
                  className="filter-select" 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="paid">Paid</option>
                  <option value="draft">Draft</option>
                </select>
                
                <select 
                  className="filter-select" 
                  value={categoryFilter} 
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  <option value="Travel">Travel</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Meals & Entertainment">Meals & Entertainment</option>
                  <option value="Office Supplies">Office Supplies</option>
                  <option value="Software">Software</option>
                  <option value="Transportation">Transportation</option>
                </select>
                
                <select 
                  className="filter-select" 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="date_desc">Latest First</option>
                  <option value="date_asc">Oldest First</option>
                  <option value="amount_desc">Highest Amount</option>
                  <option value="amount_asc">Lowest Amount</option>
                  <option value="status">By Status</option>
                </select>
              </div>
              
              <div className="search-wrap enhanced-search">
                <span className="search-icon"><Search size={16} /></span>
                <input 
                  className="search-input" 
                  value={searchValue} 
                  onChange={(e) => setSearchValue(e.target.value)} 
                  placeholder="Search expenses, employees, categories..." 
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <span>Loading expenses...</span>
            </div>
          ) : sortedExpenses.length > 0 ? (
            <div className="table-scroll-wrapper enhanced-scroll">
              <table className="expenses-table">
                <thead>
                  <tr>
                    <th className="checkbox-col">
                      <input 
                        type="checkbox" 
                        checked={selectedExpenses.length === sortedExpenses.length && sortedExpenses.length > 0}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                      />
                    </th>
                    <th>Expense #</th>
                    <th>Description</th>
                    <th>Employee</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Receipt</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedExpenses.map((expense) => (
                    <tr 
                      key={expense.id} 
                      className={selectedExpenses.includes(expense.id) ? 'selected' : ''}
                    >
                      <td className="checkbox-col">
                        <input 
                          type="checkbox"
                          checked={selectedExpenses.includes(expense.id)}
                          onChange={(e) => handleSelectExpense(expense.id, e.target.checked)}
                        />
                      </td>
                      <td>
                        <div className="expense-number">
                          <span className="expense-id">{expense.expenseNumber}</span>
                          <div className="expense-tags">
                            {expense.tags?.slice(0, 2).map(tag => (
                              <span key={tag} className="expense-tag">{tag}</span>
                            ))}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="expense-description">
                          <span className="desc-text">{expense.description}</span>
                          <span className="desc-method">{expense.paymentMethod}</span>
                        </div>
                      </td>
                      <td>
                        <div className="employee-info">
                          <div className="employee-avatar">{expense.employeeAvatar}</div>
                          <span className="employee-name">{expense.employee}</span>
                        </div>
                      </td>
                      <td>
                        <span className="category-badge">
                          <Tag size={12} />
                          {expense.category}
                        </span>
                      </td>
                      <td>
                        <div className="date-info">
                          <span className="expense-date">{new Date(expense.date).toLocaleDateString('en-IN')}</span>
                          <span className="submitted-date">
                            Submitted {new Date(expense.submittedDate).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="expense-amount">{curSym}{expense.amount.toLocaleString('en-IN')}</span>
                      </td>
                      <td>
                        <div className="status-container">
                          <span 
                            className="status-badge enhanced" 
                            style={{ 
                              background: `${getStatusColor(expense.status)}15`,
                              color: getStatusColor(expense.status),
                              border: `1px solid ${getStatusColor(expense.status)}30`
                            }}
                          >
                            {getStatusIcon(expense.status)}
                            {expense.status}
                          </span>
                          {expense.rejectionReason && (
                            <div className="rejection-reason" title={expense.rejectionReason}>
                              <AlertTriangle size={12} />
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="receipt-status">
                          {expense.receipt ? (
                            <span className="receipt-yes">
                              <CheckCircle size={14} />
                              Attached
                            </span>
                          ) : (
                            <span className="receipt-no">
                              <XCircle size={14} />
                              Missing
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="action-menu">
                          <button className="action-btn primary" type="button" title="View Details">
                            <Eye size={14} />
                          </button>
                          <button className="action-btn secondary" type="button" title="Edit">
                            <Edit size={14} />
                          </button>
                          <button className="action-btn danger" type="button" title="Delete">
                            <Trash2 size={14} />
                          </button>
                          <button className="action-btn more" type="button" title="More Actions">
                            <MoreHorizontal size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state enhanced-empty">
              <div className="empty-icon">
                <Receipt size={48} strokeWidth={1} />
              </div>
              <h3>{searchValue ? "No expenses found" : "No expenses yet"}</h3>
              <p>
                {searchValue 
                  ? "Try adjusting your search criteria or filters." 
                  : "Create your first expense to start tracking your business spending."
                }
              </p>
              {!searchValue && (
                <button className="primary-button large" type="button" onClick={() => setShowAddModal(true)}>
                  <Plus size={16} /> Create First Expense
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showAddModal && (
        <AddExpenseModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddExpense}
          loading={addLoading}
          feedback={feedback}
          employees={employees}
          categories={categories}
          projects={projects}
          countryCode={countryCode}
        />
      )}

      <style jsx>{`
        /* Enhanced Expenses Page Styles */
        .expense-stats-bar {
          display: flex;
          align-items: center;
          gap: 24px;
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 16px 24px;
          margin-bottom: 20px;
        }

        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          min-width: 80px;
        }

        .stat-item.approved .stat-number { color: #10b981; }
        .stat-item.pending .stat-number { color: #f59e0b; }
        .stat-item.rejected .stat-number { color: #ef4444; }
        .stat-item.paid .stat-number { color: #06b6d4; }
        .stat-item.total-amount .stat-number { color: var(--accent); }

        .stat-number {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 2px;
        }

        .stat-label {
          font-size: 0.8rem;
          color: var(--muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .stat-separator {
          width: 1px;
          height: 40px;
          background: var(--border);
        }

        /* Enhanced Table */
        .enhanced-table {
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .table-card-header {
          background: var(--surface1);
          border-bottom: 1px solid var(--border);
          padding: 20px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }

        .table-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .table-card-title {
          font-size: 1.1rem;
          font-weight: 600;
          color: var(--text);
        }

        .table-card-count {
          background: var(--accent);
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .table-header-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .filter-select {
          padding: 6px 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: var(--surface1);
          color: var(--text);
          font-size: 0.875rem;
          min-width: 120px;
        }

        .filter-select:focus {
          outline: none;
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .enhanced-search {
          position: relative;
          min-width: 280px;
        }

        .enhanced-search .search-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--muted);
        }

        .enhanced-search .search-input {
          padding: 8px 16px 8px 40px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface1);
          color: var(--text);
          font-size: 0.875rem;
          width: 100%;
        }

        .enhanced-search .search-input:focus {
          outline: none;
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .loading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 60px 20px;
          color: var(--muted);
          gap: 16px;
        }

        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Enhanced Table Styles */
        .enhanced-scroll {
          background: var(--surface1);
        }

        .expenses-table {
          width: 100%;
          border-collapse: collapse;
        }

        .expenses-table th,
        .expenses-table td {
          padding: 12px 16px;
          text-align: left;
          border-bottom: 1px solid var(--border);
        }

        .expenses-table th {
          background: var(--surface2);
          font-weight: 600;
          color: var(--text);
          font-size: 0.875rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .expenses-table tbody tr {
          transition: all 0.2s ease;
        }

        .expenses-table tbody tr:hover {
          background: var(--surface2);
        }

        .expenses-table tbody tr.selected {
          background: rgba(99, 102, 241, 0.05);
          border-left: 3px solid var(--accent);
        }

        .checkbox-col {
          width: 40px;
          text-align: center;
        }

        .checkbox-col input[type="checkbox"] {
          width: 16px;
          height: 16px;
          accent-color: var(--accent);
        }

        /* Enhanced Cell Styles */
        .expense-number {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .expense-id {
          font-weight: 600;
          color: var(--text);
        }

        .expense-tags {
          display: flex;
          gap: 4px;
          flex-wrap: wrap;
        }

        .expense-tag {
          background: var(--surface3);
          color: var(--muted);
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 500;
        }

        .expense-description {
          display: flex;
          flex-direction: column;
          gap: 2px;
          max-width: 200px;
        }

        .desc-text {
          font-weight: 500;
          color: var(--text);
        }

        .desc-method {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .employee-info {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .employee-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--accent);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .employee-name {
          font-weight: 500;
          color: var(--text);
        }

        .category-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          background: var(--surface3);
          border-radius: 6px;
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text);
          max-width: fit-content;
        }

        .date-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .expense-date {
          font-weight: 500;
          color: var(--text);
        }

        .submitted-date {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .expense-amount {
          font-weight: 700;
          color: var(--text);
          font-size: 0.95rem;
        }

        .status-container {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .status-badge.enhanced {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 500;
          min-width: fit-content;
        }

        .rejection-reason {
          color: #ef4444;
          cursor: help;
        }

        .receipt-status {
          display: flex;
          align-items: center;
        }

        .receipt-yes {
          display: flex;
          align-items: center;
          gap: 4px;
          color: #10b981;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .receipt-no {
          display: flex;
          align-items: center;
          gap: 4px;
          color: #ef4444;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .action-menu {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .action-btn {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          border: none;
          background: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .action-btn.primary {
          background: rgba(99, 102, 241, 0.1);
          color: var(--accent);
        }

        .action-btn.secondary {
          background: rgba(107, 114, 128, 0.1);
          color: var(--muted);
        }

        .action-btn.danger {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        .action-btn.more {
          background: var(--surface3);
          color: var(--muted);
        }

        .action-btn:hover {
          transform: scale(1.1);
        }

        /* Enhanced Empty State */
        .enhanced-empty {
          padding: 80px 40px;
          text-align: center;
          background: var(--surface1);
        }

        .empty-icon {
          color: var(--muted);
          margin-bottom: 24px;
        }

        .enhanced-empty h3 {
          margin: 0 0 12px;
          font-size: 1.5rem;
          font-weight: 600;
          color: var(--text);
        }

        .enhanced-empty p {
          margin: 0 0 32px;
          color: var(--muted);
          font-size: 1rem;
          line-height: 1.6;
          max-width: 400px;
          margin-left: auto;
          margin-right: auto;
        }

        .primary-button.large {
          padding: 12px 24px;
          font-size: 1rem;
        }

        /* Responsive Design */
        @media (max-width: 1200px) {
          .filter-group {
            flex-wrap: wrap;
          }
          
          .enhanced-search {
            min-width: 220px;
          }
        }

        @media (max-width: 768px) {
          .expense-stats-bar {
            flex-wrap: wrap;
            justify-content: center;
            gap: 16px;
          }

          .table-card-header {
            flex-direction: column;
            align-items: stretch;
          }

          .table-header-actions {
            flex-direction: column;
            align-items: stretch;
          }

          .filter-group {
            grid-template-columns: repeat(2, 1fr);
            display: grid;
            gap: 8px;
          }

          .enhanced-search {
            min-width: auto;
          }

          .expenses-table {
            font-size: 0.875rem;
          }

          .expenses-table th,
          .expenses-table td {
            padding: 8px 12px;
          }

          .expense-description,
          .date-info {
            max-width: 150px;
          }
        }
      `}</style>
    </>
  );
}