import { useState, useEffect } from "react";
import { Users, Plus, Edit, Trash2, Search } from "lucide-react";
import AddEmployeeModal from "./AddEmployeeModal";

export default function EmployeesPage({ onMenuToggle, companyId }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchValue, setSearchValue] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [editingEmployee, setEditingEmployee] = useState(null);

  useEffect(() => {
    loadEmployees();
  }, [companyId]);

  async function loadEmployees() {
    try {
      setLoading(true);
      const token = localStorage.getItem('supabase.auth.token');
      if (!token) {
        console.warn('No auth token found');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/rest/v1/employees', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load employees');
      }

      const result = await response.json();
      setEmployees(result.data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
      // Fallback to mock data for development
      setEmployees([
        { 
          id: 1, 
          full_name: "John Doe", 
          email: "john@example.com", 
          phone: "+91 98765 43210",
          department: "Engineering", 
          designation: "Senior Developer",
          status: "active",
          expense_role: "employee",
          employee_code: "EMP-001"
        },
        { 
          id: 2, 
          full_name: "Jane Smith", 
          email: "jane@example.com", 
          phone: "+91 98765 43211",
          department: "Marketing", 
          designation: "Marketing Manager",
          status: "active",
          expense_role: "manager",
          employee_code: "EMP-002"
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddEmployee(employeeData) {
    try {
      setAddLoading(true);
      setFeedback("");
      
      const { data: { session } } = await import("../utils/supabaseClient.js")
        .then(m => m.supabase.auth.getSession());
      const token = session?.access_token;
      if (!token) throw new Error("Not authenticated");

      // Step 1 — Create the employee record
      const { password, ...employeeFields } = employeeData;
      const empRes = await fetch('/api/rest/v1/employees', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        },
        body: JSON.stringify(employeeFields)
      });

      const empResult = await empRes.json();
      if (!empRes.ok) throw new Error(empResult.message || 'Failed to add employee');

      const newEmployee = empResult.data;

      // Step 2 — Create login credentials so the employee can sign in
      const authRes = await fetch('/api/rest/v1/employee-auth/create-account', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        },
        body: JSON.stringify({
          employee_id: newEmployee.id,
          email: employeeFields.email,
          password,
          send_invite_email: false,
        })
      });

      const authResult = await authRes.json();
      if (!authRes.ok) throw new Error(authResult.message || 'Employee created but login setup failed');

      setFeedback("Employee added — they can now log in with their email and password.");
      setEmployees(prev => [{ ...newEmployee, has_login_access: true }, ...prev]);
      
      setTimeout(() => {
        setShowAddModal(false);
        setFeedback("");
      }, 2000);

    } catch (error) {
      console.error('Error adding employee:', error);
      setFeedback(error.message || 'Failed to add employee. Please try again.');
    } finally {
      setAddLoading(false);
    }
  }

  async function handleEditEmployee(employee) {
    setEditingEmployee(employee);
    setShowAddModal(true);
  }

  async function handleDeleteEmployee(employeeId) {
    if (!confirm('Are you sure you want to delete this employee?')) {
      return;
    }

    try {
      const token = localStorage.getItem('supabase.auth.token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`/api/rest/v1/employees/${employeeId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(companyId && { 'X-Company-ID': companyId })
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to delete employee');
      }

      setEmployees(prev => prev.filter(emp => emp.id !== employeeId));
      alert('Employee deleted successfully');
    } catch (error) {
      console.error('Error deleting employee:', error);
      alert(error.message || 'Failed to delete employee. Please try again.');
    }
  }

  function handleCloseModal() {
    setShowAddModal(false);
    setEditingEmployee(null);
    setFeedback("");
  }

  const filteredEmployees = employees.filter(emp =>
    (emp.full_name || emp.name || "").toLowerCase().includes(searchValue.toLowerCase()) ||
    (emp.email || "").toLowerCase().includes(searchValue.toLowerCase()) ||
    (emp.department || "").toLowerCase().includes(searchValue.toLowerCase()) ||
    (emp.employee_code || "").toLowerCase().includes(searchValue.toLowerCase())
  );

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>☰</div>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Employees</div>
            <div className="topbar-subtitle">Manage employee information and access</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button 
            className="primary-button" 
            type="button"
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={15} /> Add Employee
          </button>
        </div>
      </div>

      <div className="page-body">
        <div className="table-card">
          <div className="table-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="table-card-title">All Employees</span>
              <span className="table-card-count">{filteredEmployees.length}</span>
            </div>
            <div className="dashboard-toolbar">
              <div className="search-wrap dashboard-toolbar-search">
                <span className="search-icon"><Search size={14} /></span>
                <input 
                  className="search-input" 
                  value={searchValue} 
                  onChange={(e) => setSearchValue(e.target.value)} 
                  placeholder="Search employees..." 
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>
              Loading employees...
            </div>
          ) : filteredEmployees.length > 0 ? (
            <div className="table-scroll-wrapper">
              <table className="invoice-list-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((employee) => (
                    <tr key={employee.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div className="user-avatar" style={{ width: 32, height: 32, fontSize: "0.75rem" }}>
                            {(employee.full_name || employee.name || "").split(" ").map(n => n[0]).join("")}
                          </div>
                          {employee.full_name || employee.name}
                        </div>
                      </td>
                      <td>{employee.email}</td>
                      <td>{employee.department}</td>
                      <td>
                        <span className={`status-badge ${employee.status === 'active' ? 'saved' : 'pending'}`}>
                          {employee.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="table-link" type="button" onClick={() => handleEditEmployee(employee)}>
                            <Edit size={13} style={{ marginRight: 3 }} />Edit
                          </button>
                          <button className="table-link table-link-danger" type="button" onClick={() => handleDeleteEmployee(employee.id)}>
                            <Trash2 size={13} style={{ marginRight: 3 }} />Delete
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
              <div className="empty-state-icon"><Users size={40} strokeWidth={1} /></div>
              <h3>{searchValue ? "No employees found" : "No employees yet"}</h3>
              <p>{searchValue ? "Try a different search term." : "Add your first employee to get started."}</p>
              {!searchValue && (
                <button className="primary-button" type="button" onClick={() => setShowAddModal(true)}>
                  <Plus size={15} /> Add Employee
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showAddModal && (
        <AddEmployeeModal
          onClose={handleCloseModal}
          onAdd={handleAddEmployee}
          loading={addLoading}
          feedback={feedback}
        />
      )}
    </>
  );
}