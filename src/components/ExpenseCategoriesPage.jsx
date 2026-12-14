import { useState, useEffect } from "react";
import { Tag, Plus, Edit, Trash2, Search } from "lucide-react";

export default function ExpenseCategoriesPage({ onMenuToggle, companyId }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchValue, setSearchValue] = useState("");

  useEffect(() => {
    // TODO: Load categories from API
    setTimeout(() => {
      setCategories([
        { id: 1, name: "Travel", description: "Business travel expenses", color: "#3B82F6", isActive: true },
        { id: 2, name: "Office Supplies", description: "Stationery and office equipment", color: "#10B981", isActive: true },
        { id: 3, name: "Meals", description: "Business meals and entertainment", color: "#F59E0B", isActive: true },
        { id: 4, name: "Software", description: "Software subscriptions and licenses", color: "#8B5CF6", isActive: false },
      ]);
      setLoading(false);
    }, 500);
  }, [companyId]);

  const filteredCategories = categories.filter(cat =>
    cat.name.toLowerCase().includes(searchValue.toLowerCase()) ||
    cat.description.toLowerCase().includes(searchValue.toLowerCase())
  );

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>☰</div>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Expense Categories</div>
            <div className="topbar-subtitle">Organize and manage expense categories</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button className="primary-button" type="button">
            <Plus size={15} /> Add Category
          </button>
        </div>
      </div>

      <div className="page-body">
        <div className="table-card">
          <div className="table-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="table-card-title">All Categories</span>
              <span className="table-card-count">{filteredCategories.length}</span>
            </div>
            <div className="dashboard-toolbar">
              <div className="search-wrap dashboard-toolbar-search">
                <span className="search-icon"><Search size={14} /></span>
                <input 
                  className="search-input" 
                  value={searchValue} 
                  onChange={(e) => setSearchValue(e.target.value)} 
                  placeholder="Search categories..." 
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>
              Loading categories...
            </div>
          ) : filteredCategories.length > 0 ? (
            <div className="table-scroll-wrapper">
              <table className="invoice-list-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((category) => (
                    <tr key={category.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div 
                            style={{ 
                              width: 16, 
                              height: 16, 
                              borderRadius: 4, 
                              background: category.color 
                            }} 
                          />
                          {category.name}
                        </div>
                      </td>
                      <td style={{ color: "var(--muted)" }}>{category.description}</td>
                      <td>
                        <span className={`status-badge ${category.isActive ? 'saved' : 'pending'}`}>
                          {category.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="table-link" type="button">
                            <Edit size={13} style={{ marginRight: 3 }} />Edit
                          </button>
                          <button className="table-link table-link-danger" type="button">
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
              <div className="empty-state-icon"><Tag size={40} strokeWidth={1} /></div>
              <h3>{searchValue ? "No categories found" : "No categories yet"}</h3>
              <p>{searchValue ? "Try a different search term." : "Create your first expense category to get started."}</p>
              {!searchValue && (
                <button className="primary-button" type="button">
                  <Plus size={15} /> Add Category
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}