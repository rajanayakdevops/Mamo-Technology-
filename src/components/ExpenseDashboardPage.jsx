import { useState, useEffect } from "react";
import { 
  BarChart2, TrendingUp, TrendingDown, Receipt, Users, Tag, AlertCircle, Calendar,
  Clock, CheckCircle, XCircle, DollarSign, FileText, Zap, RefreshCw
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend, Area, AreaChart } from "recharts";
import { useRealtimeDashboard } from "../hooks/useRealtimeDashboard";

const CHART_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

export default function ExpenseDashboardPage({ onMenuToggle, companyId }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("month"); // month, quarter, year
  const [refreshing, setRefreshing] = useState(false);

  // Real-time dashboard updates
  const { liveExpenseStats, lastExpenseEvent, isConnected } = 
    useRealtimeDashboard(companyId, () => {
      setRefreshing(true);
      loadDashboard();
    });

  const loadDashboard = async () => {
    try {
      // Mock data - replace with actual API call
      setDashboardData({
        summary: {
          totalExpenses: 245000,
          pendingApprovals: 12,
          thisMonth: 45000,
          lastMonth: 38000,
          avgPerEmployee: 8500,
          topCategory: "Travel",
          approvedThisWeek: 8,
          rejectedThisWeek: 2,
          totalEmployees: 24,
          avgProcessingTime: "2.3 days"
        },
        monthlyTrend: [
          { month: "Sep", amount: 32000, expenses: 45 },
          { month: "Oct", amount: 35000, expenses: 52 },
          { month: "Nov", amount: 42000, expenses: 61 },
          { month: "Dec", amount: 38000, expenses: 48 },
          { month: "Jan", amount: 45000, expenses: 67 },
        ],
        weeklyTrend: [
          { day: "Mon", amount: 8500 },
          { day: "Tue", amount: 12300 },
          { day: "Wed", amount: 9800 },
          { day: "Thu", amount: 15600 },
          { day: "Fri", amount: 11200 },
          { day: "Sat", amount: 3400 },
          { day: "Sun", amount: 2100 }
        ],
        categoryBreakdown: [
          { name: "Travel", value: 85000, percentage: 35, color: "#6366f1" },
          { name: "Equipment", value: 72000, percentage: 29, color: "#0ea5e9" },
          { name: "Meals", value: 48000, percentage: 20, color: "#10b981" },
          { name: "Software", value: 25000, percentage: 10, color: "#f59e0b" },
          { name: "Others", value: 15000, percentage: 6, color: "#ef4444" }
        ],
        statusBreakdown: [
          { status: "Approved", count: 156, percentage: 65 },
          { status: "Pending", count: 45, percentage: 19 },
          { status: "Rejected", count: 24, percentage: 10 },
          { status: "Draft", count: 15, percentage: 6 }
        ],
        recentExpenses: [
          { id: 1, description: "Flight booking", employee: "John Doe", amount: 12500, status: "Approved", date: "2024-01-20", category: "Travel" },
          { id: 2, description: "New laptop", employee: "Jane Smith", amount: 75000, status: "Pending", date: "2024-01-19", category: "Equipment" },
          { id: 3, description: "Office supplies", employee: "Mike Johnson", amount: 3200, status: "Approved", date: "2024-01-19", category: "Office" },
          { id: 4, description: "Client dinner", employee: "Sarah Wilson", amount: 4500, status: "Pending", date: "2024-01-18", category: "Meals" },
          { id: 5, description: "Software license", employee: "David Lee", amount: 8900, status: "Approved", date: "2024-01-18", category: "Software" }
        ],
        topSpenders: [
          { employee: "Jane Smith", amount: 125000, expenses: 18 },
          { employee: "John Doe", amount: 89500, expenses: 24 },
          { employee: "Mike Johnson", amount: 76200, expenses: 15 },
          { employee: "Sarah Wilson", amount: 68900, expenses: 21 }
        ]
      });
      setLoading(false);
      setTimeout(() => setRefreshing(false), 500);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [companyId, timeRange]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <>
        <div className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
            <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
              <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>☰</div>
            </button>
            <div className="topbar-left-block">
              <div className="topbar-title">Expense Dashboard</div>
              <div className="topbar-subtitle">Loading...</div>
            </div>
          </div>
        </div>
        <div className="page-body">
          <div className="dashboard-skeleton">
            <div className="stats-grid">
              {[1,2,3,4].map(i => (
                <div key={i} className="stat-card skeleton-card">
                  <div className="skeleton-line" style={{ width: '60%', height: '14px' }}></div>
                  <div className="skeleton-line" style={{ width: '80%', height: '24px', marginTop: '8px' }}></div>
                  <div className="skeleton-line" style={{ width: '50%', height: '12px', marginTop: '6px' }}></div>
                </div>
              ))}
            </div>
            <div className="dashboard-charts-grid" style={{ marginTop: '24px' }}>
              {[1,2,3].map(i => (
                <div key={i} className="chart-card skeleton-card" style={{ gridColumn: i === 1 ? 'span 2' : undefined }}>
                  <div className="skeleton-line" style={{ width: '40%', height: '16px' }}></div>
                  <div className="skeleton-line" style={{ width: '100%', height: '180px', marginTop: '16px' }}></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  const { summary, monthlyTrend, weeklyTrend, categoryBreakdown, statusBreakdown, recentExpenses, topSpenders } = dashboardData;
  const monthChange = summary.thisMonth - summary.lastMonth;
  const monthChangePercent = ((monthChange / summary.lastMonth) * 100).toFixed(1);
  const approvalRate = ((summary.approvedThisWeek / (summary.approvedThisWeek + summary.rejectedThisWeek)) * 100).toFixed(0);

  return (
    <>
      <div className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>☰</div>
          </button>
          <div className="topbar-left-block">
            <div className="topbar-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              Expense Dashboard
              {isConnected && (
                <div className="live-indicator">
                  <div className="live-dot"></div>
                  <span>Live</span>
                </div>
              )}
            </div>
            <div className="topbar-subtitle">
              Overview of company expenses
              {lastExpenseEvent && (
                <span style={{ marginLeft: '8px', color: 'var(--accent)' }}>
                  • Last update: {lastExpenseEvent.type}
                </span>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button 
            className="secondary-button" 
            type="button" 
            onClick={loadDashboard}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? 'spinning' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <select 
            className="search-input dashboard-toolbar-select" 
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      <div className="page-body">
        {/* Enhanced KPI Cards */}
        <div className="stats-grid enhanced-stats">
          <div className="stat-card total-card">
            <div className="stat-card-icon">
              <Receipt size={24} />
            </div>
            <div className="stat-card-content">
              <div className="stat-label">Total Expenses</div>
              <div className="stat-value">₹{summary.totalExpenses.toLocaleString('en-IN')}</div>
              <div className="stat-change positive">
                <TrendingUp size={12} />
                <span>+15% from last period</span>
              </div>
            </div>
          </div>

          <div className="stat-card month-card">
            <div className="stat-card-icon">
              <Calendar size={24} />
            </div>
            <div className="stat-card-content">
              <div className="stat-label">This Month</div>
              <div className="stat-value">₹{summary.thisMonth.toLocaleString('en-IN')}</div>
              <div className={`stat-change ${monthChange >= 0 ? 'positive' : 'negative'}`}>
                {monthChange >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                <span>{monthChange >= 0 ? '+' : ''}{monthChangePercent}% from last month</span>
              </div>
            </div>
          </div>

          <div className="stat-card pending-card">
            <div className="stat-card-icon">
              <Clock size={24} />
            </div>
            <div className="stat-card-content">
              <div className="stat-label">Pending Approvals</div>
              <div className="stat-value">{summary.pendingApprovals}</div>
              <div className="stat-meta">
                <span>{summary.avgProcessingTime} avg. processing</span>
              </div>
            </div>
          </div>

          <div className="stat-card avg-card">
            <div className="stat-card-icon">
              <Users size={24} />
            </div>
            <div className="stat-card-content">
              <div className="stat-label">Avg per Employee</div>
              <div className="stat-value">₹{summary.avgPerEmployee.toLocaleString('en-IN')}</div>
              <div className="stat-meta">
                <span>{summary.totalEmployees} employees</span>
              </div>
            </div>
          </div>

          {/* Additional Mini Stats */}
          <div className="mini-stat-card approved-mini">
            <div className="mini-stat-icon">
              <CheckCircle size={16} />
            </div>
            <div className="mini-stat-content">
              <div className="mini-stat-value">{approvalRate}%</div>
              <div className="mini-stat-label">Approval Rate</div>
            </div>
          </div>

          <div className="mini-stat-card category-mini">
            <div className="mini-stat-icon">
              <Tag size={16} />
            </div>
            <div className="mini-stat-content">
              <div className="mini-stat-value">{summary.topCategory}</div>
              <div className="mini-stat-label">Top Category</div>
            </div>
          </div>
        </div>

        {/* Enhanced Charts Section */}
        <div className="dashboard-charts-grid enhanced-charts">
          {/* Monthly Trend Chart - Enhanced */}
          <div className="chart-card trend-chart" style={{ gridColumn: "span 2" }}>
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">Expense Trends</div>
                <div className="chart-card-sub">Monthly breakdown with expense count</div>
              </div>
              <div className="chart-toggle">
                <button className="chart-toggle-btn active">Monthly</button>
                <button className="chart-toggle-btn">Weekly</button>
              </div>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={monthlyTrend} margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                  <defs>
                    <linearGradient id="amountGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 12, fill: "var(--muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fill: "var(--muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="custom-tooltip">
                          <div className="tooltip-label">{label}</div>
                          <div className="tooltip-values">
                            <div className="tooltip-value">
                              <span className="tooltip-dot" style={{ background: '#6366f1' }}></span>
                              <span>Amount: ₹{payload[0]?.value?.toLocaleString('en-IN')}</span>
                            </div>
                            <div className="tooltip-value">
                              <span className="tooltip-dot" style={{ background: '#0ea5e9' }}></span>
                              <span>Expenses: {payload[1]?.value}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#6366f1" 
                    strokeWidth={3}
                    fill="url(#amountGradient)" 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="expenses" 
                    stroke="#0ea5e9" 
                    strokeWidth={2}
                    dot={{ fill: '#0ea5e9', strokeWidth: 2, r: 4 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Enhanced Category Breakdown */}
          <div className="chart-card category-chart">
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">Category Breakdown</div>
                <div className="chart-card-sub">By expense amount</div>
              </div>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const data = payload[0].payload;
                      return (
                        <div className="custom-tooltip">
                          <div className="tooltip-label">{data.name}</div>
                          <div className="tooltip-values">
                            <div className="tooltip-value">
                              <span>Amount: ₹{data.value.toLocaleString('en-IN')}</span>
                            </div>
                            <div className="tooltip-value">
                              <span>{data.percentage}% of total</span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="category-legend">
                {categoryBreakdown.map((category, index) => (
                  <div key={index} className="legend-item">
                    <span className="legend-color" style={{ background: category.color }}></span>
                    <span className="legend-label">{category.name}</span>
                    <span className="legend-value">{category.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Status Distribution */}
          <div className="chart-card status-chart">
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">Status Distribution</div>
                <div className="chart-card-sub">Current expense status</div>
              </div>
            </div>
            <div className="status-grid">
              {statusBreakdown.map((status, index) => (
                <div key={index} className="status-item">
                  <div className="status-header">
                    <span className={`status-icon ${status.status.toLowerCase()}`}>
                      {status.status === 'Approved' && <CheckCircle size={16} />}
                      {status.status === 'Pending' && <Clock size={16} />}
                      {status.status === 'Rejected' && <XCircle size={16} />}
                      {status.status === 'Draft' && <FileText size={16} />}
                    </span>
                    <span className="status-count">{status.count}</span>
                  </div>
                  <div className="status-label">{status.status}</div>
                  <div className="status-bar">
                    <div 
                      className="status-bar-fill" 
                      style={{ width: `${status.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Enhanced Recent Expenses */}
          <div className="chart-card recent-expenses">
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">Recent Expenses</div>
                <div className="chart-card-sub">Latest submissions</div>
              </div>
              <button className="chart-action">View All</button>
            </div>
            <div className="recent-expenses-list">
              {recentExpenses.map((expense) => (
                <div key={expense.id} className="recent-expense-item">
                  <div className="expense-avatar">
                    <Receipt size={16} />
                  </div>
                  <div className="expense-details">
                    <div className="expense-title">{expense.description}</div>
                    <div className="expense-meta">
                      <span className="expense-employee">{expense.employee}</span>
                      <span className="expense-separator">•</span>
                      <span className="expense-category">{expense.category}</span>
                      <span className="expense-separator">•</span>
                      <span className="expense-date">{new Date(expense.date).toLocaleDateString('en-IN')}</span>
                    </div>
                  </div>
                  <div className="expense-amount">
                    ₹{expense.amount.toLocaleString('en-IN')}
                  </div>
                  <span className={`expense-status ${expense.status.toLowerCase()}`}>
                    {expense.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Spenders */}
          <div className="chart-card top-spenders">
            <div className="chart-card-header">
              <div>
                <div className="chart-card-title">Top Spenders</div>
                <div className="chart-card-sub">This month</div>
              </div>
            </div>
            <div className="spenders-list">
              {topSpenders.map((spender, index) => (
                <div key={index} className="spender-item">
                  <div className="spender-rank">#{index + 1}</div>
                  <div className="spender-info">
                    <div className="spender-name">{spender.employee}</div>
                    <div className="spender-count">{spender.expenses} expenses</div>
                  </div>
                  <div className="spender-amount">
                    ₹{spender.amount.toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        /* Enhanced Dashboard Styles */
        .live-indicator {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.75rem;
          color: var(--accent);
          background: rgba(99, 102, 241, 0.1);
          padding: 2px 6px;
          border-radius: 12px;
        }

        .live-dot {
          width: 6px;
          height: 6px;
          background: var(--accent);
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        .spinning {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .dashboard-skeleton .skeleton-card {
          position: relative;
          overflow: hidden;
        }

        .skeleton-line {
          background: linear-gradient(90deg, var(--surface2) 25%, var(--surface3) 50%, var(--surface2) 75%);
          background-size: 200% 100%;
          animation: loading 1.5s infinite;
          border-radius: 4px;
        }

        @keyframes loading {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Enhanced Stats Grid */
        .enhanced-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr) repeat(2, 120px);
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 20px;
          display: flex;
          align-items: center;
          gap: 16px;
          transition: all 0.2s ease;
          position: relative;
          overflow: hidden;
        }

        .stat-card:hover {
          border-color: var(--accent);
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.15);
          transform: translateY(-2px);
        }

        .stat-card-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: white;
        }

        .total-card .stat-card-icon { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
        .month-card .stat-card-icon { background: linear-gradient(135deg, #10b981, #059669); }
        .pending-card .stat-card-icon { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .avg-card .stat-card-icon { background: linear-gradient(135deg, #8b5cf6, #a855f7); }

        .stat-card-content {
          flex: 1;
          min-width: 0;
        }

        .stat-label {
          font-size: 0.875rem;
          color: var(--muted);
          margin-bottom: 4px;
        }

        .stat-value {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 4px;
        }

        .stat-change {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .stat-change.positive { color: #10b981; }
        .stat-change.negative { color: #ef4444; }

        .stat-meta {
          font-size: 0.8rem;
          color: var(--muted);
        }

        /* Mini Stats */
        .mini-stat-card {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          transition: all 0.2s ease;
        }

        .mini-stat-card:hover {
          border-color: var(--accent);
          transform: translateY(-1px);
        }

        .mini-stat-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 8px;
          color: white;
        }

        .approved-mini .mini-stat-icon { background: #10b981; }
        .category-mini .mini-stat-icon { background: #6366f1; }

        .mini-stat-value {
          font-size: 1rem;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 2px;
        }

        .mini-stat-label {
          font-size: 0.75rem;
          color: var(--muted);
        }

        /* Enhanced Charts */
        .enhanced-charts {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .chart-card {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 12px;
          overflow: hidden;
          transition: all 0.2s ease;
        }

        .chart-card:hover {
          border-color: var(--accent);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .trend-chart { grid-column: span 2; }
        .category-chart { grid-row: span 2; }

        .chart-card-header {
          padding: 20px 20px 0;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        .chart-card-title {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text);
          margin-bottom: 2px;
        }

        .chart-card-sub {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .chart-toggle {
          display: flex;
          background: var(--surface2);
          border-radius: 6px;
          overflow: hidden;
        }

        .chart-toggle-btn {
          padding: 6px 12px;
          font-size: 0.8rem;
          background: none;
          border: none;
          color: var(--muted);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .chart-toggle-btn.active {
          background: var(--accent);
          color: white;
        }

        .chart-action {
          font-size: 0.8rem;
          color: var(--accent);
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 4px;
        }

        .chart-action:hover {
          background: rgba(99, 102, 241, 0.1);
        }

        .chart-container {
          padding: 20px;
        }

        .custom-tooltip {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 12px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .tooltip-label {
          font-weight: 600;
          margin-bottom: 6px;
        }

        .tooltip-values {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .tooltip-value {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.875rem;
        }

        .tooltip-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .category-legend {
          margin-top: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .legend-color {
          width: 12px;
          height: 12px;
          border-radius: 2px;
        }

        .legend-label {
          flex: 1;
          font-size: 0.875rem;
          color: var(--text);
        }

        .legend-value {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--muted);
        }

        /* Status Chart */
        .status-grid {
          padding: 20px;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }

        .status-item {
          text-align: center;
        }

        .status-header {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-bottom: 8px;
        }

        .status-icon {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .status-icon.approved { background: #10b981; }
        .status-icon.pending { background: #f59e0b; }
        .status-icon.rejected { background: #ef4444; }
        .status-icon.draft { background: #6b7280; }

        .status-count {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text);
        }

        .status-label {
          font-size: 0.875rem;
          color: var(--muted);
          margin-bottom: 8px;
        }

        .status-bar {
          width: 100%;
          height: 4px;
          background: var(--surface3);
          border-radius: 2px;
          overflow: hidden;
        }

        .status-bar-fill {
          height: 100%;
          background: var(--accent);
          border-radius: 2px;
          transition: width 0.3s ease;
        }

        /* Recent Expenses Enhanced */
        .recent-expenses-list {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .recent-expense-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: var(--surface2);
          border-radius: 8px;
          border: 1px solid var(--border);
          transition: all 0.2s ease;
        }

        .recent-expense-item:hover {
          border-color: var(--accent);
          background: var(--surface1);
        }

        .expense-avatar {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: var(--accent);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .expense-details {
          flex: 1;
          min-width: 0;
        }

        .expense-title {
          font-weight: 500;
          color: var(--text);
          margin-bottom: 4px;
        }

        .expense-meta {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          color: var(--muted);
        }

        .expense-separator {
          color: var(--border);
        }

        .expense-amount {
          font-weight: 600;
          color: var(--text);
        }

        .expense-status {
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .expense-status.approved {
          background: #dcfce7;
          color: #16a34a;
        }

        .expense-status.pending {
          background: #fef9c3;
          color: #ca8a04;
        }

        .expense-status.rejected {
          background: #fee2e2;
          color: #dc2626;
        }

        /* Top Spenders */
        .spenders-list {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .spender-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 0;
        }

        .spender-rank {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: var(--accent);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .spender-info {
          flex: 1;
        }

        .spender-name {
          font-weight: 500;
          color: var(--text);
          margin-bottom: 2px;
        }

        .spender-count {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .spender-amount {
          font-weight: 600;
          color: var(--text);
        }

        @media (max-width: 1200px) {
          .enhanced-stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .enhanced-charts {
            grid-template-columns: 1fr;
          }

          .trend-chart,
          .category-chart {
            grid-column: span 1;
            grid-row: span 1;
          }
        }

        @media (max-width: 768px) {
          .enhanced-stats {
            grid-template-columns: 1fr;
          }

          .stat-card {
            padding: 16px;
          }

          .stat-card-icon {
            width: 40px;
            height: 40px;
          }

          .stat-value {
            font-size: 1.25rem;
          }
        }
      `}</style>
    </>
  );
}