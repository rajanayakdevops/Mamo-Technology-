import { useState, useEffect } from "react";
import { BarChart2, Download, Calendar, Filter, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

export default function ExpenseReportsPage({ onMenuToggle, companyId }) {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState("monthly"); // monthly, category, employee
  const [dateRange, setDateRange] = useState("last6months");

  useEffect(() => {
    // TODO: Load report data from API
    setTimeout(() => {
      setReportData({
        monthly: [
          { period: "Aug 2023", expenses: 32000, count: 45 },
          { period: "Sep 2023", expenses: 28000, count: 38 },
          { period: "Oct 2023", expenses: 35000, count: 52 },
          { period: "Nov 2023", expenses: 42000, count: 48 },
          { period: "Dec 2023", expenses: 38000, count: 41 },
          { period: "Jan 2024", expenses: 45000, count: 55 },
        ],
        categoryWise: [
          { category: "Travel", amount: 125000, count: 78, avgAmount: 1603 },
          { category: "Equipment", amount: 89000, count: 23, avgAmount: 3870 },
          { category: "Meals", amount: 56000, count: 145, avgAmount: 386 },
          { category: "Software", amount: 45000, count: 12, avgAmount: 3750 },
          { category: "Office Supplies", amount: 23000, count: 67, avgAmount: 343 },
        ],
        employeeWise: [
          { employee: "John Doe", amount: 45000, count: 28, avgAmount: 1607 },
          { employee: "Jane Smith", amount: 38000, count: 22, avgAmount: 1727 },
          { employee: "Mike Johnson", amount: 32000, count: 35, avgAmount: 914 },
          { employee: "Sarah Wilson", amount: 28000, count: 18, avgAmount: 1556 },
          { employee: "Tom Brown", amount: 25000, count: 31, avgAmount: 806 },
        ],
        summary: {
          totalAmount: 338000,
          totalCount: 279,
          avgPerExpense: 1211,
          topCategory: "Travel",
          topEmployee: "John Doe"
        }
      });
      setLoading(false);
    }, 500);
  }, [companyId, reportType, dateRange]);

  const getCurrentData = () => {
    if (!reportData) return [];
    switch (reportType) {
      case "monthly": return reportData.monthly;
      case "category": return reportData.categoryWise;
      case "employee": return reportData.employeeWise;
      default: return [];
    }
  };

  const getChartConfig = () => {
    switch (reportType) {
      case "monthly":
        return { dataKey: "expenses", xAxisKey: "period", label: "Monthly Expenses" };
      case "category":
        return { dataKey: "amount", xAxisKey: "category", label: "Expenses by Category" };
      case "employee":
        return { dataKey: "amount", xAxisKey: "employee", label: "Expenses by Employee" };
      default:
        return { dataKey: "amount", xAxisKey: "name", label: "Expenses" };
    }
  };

  const currentData = getCurrentData();
  const chartConfig = getChartConfig();

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>☰</div>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title">Expense Reports</div>
            <div className="topbar-subtitle">Detailed analytics and insights</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button className="secondary-button" type="button">
            <Download size={15} /> Export Report
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Controls */}
        <div className="table-card" style={{ marginBottom: 20 }}>
          <div className="table-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="table-card-title">Report Configuration</span>
            </div>
            <div className="dashboard-toolbar">
              <select 
                className="search-input dashboard-toolbar-select" 
                value={reportType} 
                onChange={(e) => setReportType(e.target.value)}
              >
                <option value="monthly">Monthly Trend</option>
                <option value="category">By Category</option>
                <option value="employee">By Employee</option>
              </select>
              <select 
                className="search-input dashboard-toolbar-select" 
                value={dateRange} 
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option value="last3months">Last 3 Months</option>
                <option value="last6months">Last 6 Months</option>
                <option value="last12months">Last 12 Months</option>
                <option value="thisyear">This Year</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>
            Loading reports...
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            {reportData?.summary && (
              <div className="stats-grid" style={{ marginBottom: 24 }}>
                <div className="stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">Total Amount</span>
                    <BarChart2 size={20} style={{ color: "#6366f1" }} />
                  </div>
                  <div className="stat-value">₹{reportData.summary.totalAmount.toLocaleString('en-IN')}</div>
                  <div className="stat-change neutral">
                    <span>{reportData.summary.totalCount} expenses</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">Average per Expense</span>
                    <TrendingUp size={20} style={{ color: "#10b981" }} />
                  </div>
                  <div className="stat-value">₹{reportData.summary.avgPerExpense.toLocaleString('en-IN')}</div>
                  <div className="stat-change positive">
                    <span>Per expense average</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">Top Category</span>
                    <Filter size={20} style={{ color: "#f59e0b" }} />
                  </div>
                  <div className="stat-value">{reportData.summary.topCategory}</div>
                  <div className="stat-change neutral">
                    <span>Highest spending</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-top">
                    <span className="stat-label">Top Employee</span>
                    <TrendingUp size={20} style={{ color: "#8b5cf6" }} />
                  </div>
                  <div className="stat-value" style={{ fontSize: "1.25rem" }}>{reportData.summary.topEmployee}</div>
                  <div className="stat-change neutral">
                    <span>Most expenses</span>
                  </div>
                </div>
              </div>
            )}

            {/* Chart */}
            <div className="chart-card" style={{ marginBottom: 24 }}>
              <div className="chart-card-header">
                <div className="chart-card-title">{chartConfig.label}</div>
                <div className="chart-card-sub">Analysis for selected period</div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={currentData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <XAxis 
                    dataKey={chartConfig.xAxisKey} 
                    tick={{ fontSize: 11, fill: "var(--muted)" }}
                    angle={reportType === 'employee' ? -45 : 0}
                    textAnchor={reportType === 'employee' ? 'end' : 'middle'}
                    height={reportType === 'employee' ? 80 : 60}
                  />
                  <YAxis 
                    tick={{ fontSize: 11, fill: "var(--muted)" }}
                    tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip 
                    formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Amount']}
                    labelStyle={{ color: 'var(--text)' }}
                  />
                  <Bar dataKey={chartConfig.dataKey} fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Data Table */}
            <div className="table-card">
              <div className="table-card-header">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="table-card-title">Detailed Breakdown</span>
                  <span className="table-card-count">{currentData.length}</span>
                </div>
              </div>

              <div className="table-scroll-wrapper">
                <table className="invoice-list-table">
                  <thead>
                    <tr>
                      {reportType === "monthly" && (
                        <>
                          <th>Period</th>
                          <th>Total Amount</th>
                          <th>Expense Count</th>
                          <th>Average</th>
                        </>
                      )}
                      {reportType === "category" && (
                        <>
                          <th>Category</th>
                          <th>Total Amount</th>
                          <th>Expense Count</th>
                          <th>Average per Expense</th>
                        </>
                      )}
                      {reportType === "employee" && (
                        <>
                          <th>Employee</th>
                          <th>Total Amount</th>
                          <th>Expense Count</th>
                          <th>Average per Expense</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {currentData.map((row, index) => (
                      <tr key={index}>
                        {reportType === "monthly" && (
                          <>
                            <td style={{ fontWeight: 600 }}>{row.period}</td>
                            <td style={{ fontWeight: 600 }}>₹{row.expenses.toLocaleString('en-IN')}</td>
                            <td>{row.count}</td>
                            <td>₹{Math.round(row.expenses / row.count).toLocaleString('en-IN')}</td>
                          </>
                        )}
                        {reportType === "category" && (
                          <>
                            <td style={{ fontWeight: 600 }}>{row.category}</td>
                            <td style={{ fontWeight: 600 }}>₹{row.amount.toLocaleString('en-IN')}</td>
                            <td>{row.count}</td>
                            <td>₹{row.avgAmount.toLocaleString('en-IN')}</td>
                          </>
                        )}
                        {reportType === "employee" && (
                          <>
                            <td style={{ fontWeight: 600 }}>{row.employee}</td>
                            <td style={{ fontWeight: 600 }}>₹{row.amount.toLocaleString('en-IN')}</td>
                            <td>{row.count}</td>
                            <td>₹{row.avgAmount.toLocaleString('en-IN')}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}