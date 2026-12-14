import { useState, useEffect } from "react";
import { UserCheck, CheckCircle, XCircle, Clock, Eye } from "lucide-react";

export default function ExpenseApprovalsPage({ onMenuToggle, companyId }) {
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // TODO: Load pending approvals from API
    setTimeout(() => {
      setPendingApprovals([
        {
          id: 1,
          expenseId: "EXP-001",
          date: "2024-01-15",
          description: "Business flight to Delhi",
          employee: "John Doe",
          amount: 12500,
          category: "Travel",
          submittedAt: "2024-01-15T10:30:00Z",
          receipt: true,
          priority: "high"
        },
        {
          id: 2,
          expenseId: "EXP-002", 
          date: "2024-01-14",
          description: "New laptop for development",
          employee: "Jane Smith",
          amount: 75000,
          category: "Equipment",
          submittedAt: "2024-01-14T14:20:00Z",
          receipt: true,
          priority: "medium"
        },
        {
          id: 3,
          expenseId: "EXP-003",
          date: "2024-01-13",
          description: "Team lunch with client",
          employee: "Mike Johnson", 
          amount: 3200,
          category: "Meals",
          submittedAt: "2024-01-13T16:45:00Z",
          receipt: false,
          priority: "low"
        }
      ]);
      setLoading(false);
    }, 500);
  }, [companyId]);

  const handleApprove = (expenseId) => {
    // TODO: Implement approval logic
    console.log("Approving expense:", expenseId);
  };

  const handleReject = (expenseId) => {
    // TODO: Implement rejection logic
    console.log("Rejecting expense:", expenseId);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  const totalPendingAmount = pendingApprovals.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>☰</div>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Expense Approvals</div>
            <div className="topbar-subtitle">Review and approve expense submissions</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {pendingApprovals.length > 0 && (
            <div style={{ 
              padding: "8px 12px", 
              background: "#FEF3C7", 
              color: "#D97706", 
              borderRadius: 8,
              fontSize: "0.875rem",
              fontWeight: 600
            }}>
              {pendingApprovals.length} pending • ₹{totalPendingAmount.toLocaleString('en-IN')}
            </div>
          )}
        </div>
      </div>

      <div className="page-body">
        <div className="table-card">
          <div className="table-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="table-card-title">Pending Approvals</span>
              <span className="table-card-count">{pendingApprovals.length}</span>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>
              Loading pending approvals...
            </div>
          ) : pendingApprovals.length > 0 ? (
            <div className="table-scroll-wrapper">
              <table className="invoice-list-table">
                <thead>
                  <tr>
                    <th>Expense ID</th>
                    <th>Employee</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Receipt</th>
                    <th>Priority</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingApprovals.map((expense) => (
                    <tr key={expense.id}>
                      <td>
                        <span style={{ fontFamily: "monospace", fontWeight: 600 }}>
                          {expense.expenseId}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div className="user-avatar" style={{ width: 32, height: 32, fontSize: "0.75rem" }}>
                            {expense.employee.split(" ").map(n => n[0]).join("")}
                          </div>
                          {expense.employee}
                        </div>
                      </td>
                      <td>{expense.description}</td>
                      <td>
                        <span className="status-badge saved" style={{ background: "var(--surface3)", color: "var(--text)" }}>
                          {expense.category}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>₹{expense.amount.toLocaleString('en-IN')}</td>
                      <td>{new Date(expense.date).toLocaleDateString('en-IN')}</td>
                      <td>
                        {expense.receipt ? (
                          <span style={{ color: "#10B981" }}>✓ Yes</span>
                        ) : (
                          <span style={{ color: "#EF4444" }}>✗ Missing</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <div 
                            style={{ 
                              width: 8, 
                              height: 8, 
                              borderRadius: "50%", 
                              background: getPriorityColor(expense.priority) 
                            }} 
                          />
                          <span style={{ 
                            textTransform: "capitalize", 
                            fontSize: "0.875rem",
                            color: getPriorityColor(expense.priority)
                          }}>
                            {expense.priority}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="table-link" type="button">
                            <Eye size={13} style={{ marginRight: 3 }} />View
                          </button>
                          <button 
                            className="table-link" 
                            type="button"
                            style={{ color: "#10B981" }}
                            onClick={() => handleApprove(expense.expenseId)}
                          >
                            <CheckCircle size={13} style={{ marginRight: 3 }} />Approve
                          </button>
                          <button 
                            className="table-link table-link-danger" 
                            type="button"
                            onClick={() => handleReject(expense.expenseId)}
                          >
                            <XCircle size={13} style={{ marginRight: 3 }} />Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon"><UserCheck size={40} strokeWidth={1} /></div>
              <h3>No pending approvals</h3>
              <p>All expense submissions have been reviewed.</p>
            </div>
          )}
        </div>

        {pendingApprovals.length > 0 && (
          <div style={{ 
            marginTop: 20, 
            padding: 16, 
            background: "var(--surface2)", 
            borderRadius: 12,
            border: "1px solid var(--border)"
          }}>
            <h4 style={{ margin: "0 0 8px 0", fontSize: "0.875rem", fontWeight: 600 }}>
              Quick Actions
            </h4>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button className="secondary-button" type="button">
                <CheckCircle size={15} style={{ color: "#10B981" }} /> 
                Approve All
              </button>
              <button className="secondary-button" type="button">
                <Clock size={15} style={{ color: "#F59E0B" }} /> 
                Request More Info
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}