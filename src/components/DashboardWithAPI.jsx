// ─────────────────────────────────────────────
// src/components/DashboardWithAPI.jsx
// Example of using the new unified dashboard API
// ─────────────────────────────────────────────
import { useEffect, useState, useCallback } from "react";
import { getDashboardData } from "../utils/dashboardApi";
import { useFY } from "../utils/financialYearContext";
import { 
  LayoutDashboard, FilePlus, Settings, Users, FileText, 
  DollarSign, CalendarDays, Activity, TrendingUp, TrendingDown
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from "recharts";

const CHART_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

function DashboardWithAPI({ companyId, onCreateInvoice, onNavigate }) {
  const { selectedFY, activeFY } = useFY();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);

  // Load dashboard data
  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const fyId = selectedFY?.id || activeFY?.id;
      const data = await getDashboardData(companyId, fyId);
      
      setDashboardData(data);
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Dashboard load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [companyId, selectedFY, activeFY]);

  // Initial load and refresh when dependencies change
  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(loadDashboard, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadDashboard]);

  if (loading && !dashboardData) {
    return <DashboardSkeleton />;
  }

  if (error && !dashboardData) {
    return (
      <div className="page-body">
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <h3>Dashboard Load Error</h3>
          <p>{error}</p>
          <button className="primary-button" onClick={loadDashboard}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { analytics } = dashboardData;
  const displayFY = selectedFY || activeFY;

  // Helper function to format currency amounts object
  const formatCurrencyAmounts = (amounts) => {
    if (!amounts || typeof amounts !== 'object') return '—';
    
    const entries = Object.entries(amounts);
    if (entries.length === 0) return '—';
    
    return entries.map(([currency, amount]) => 
      formatCurrency(amount, currency)
    ).join(' + ');
  };

  // Helper to get total revenue display
  const getTotalRevenueDisplay = () => {
    if (!analytics.revenueByCurrency) return '—';
    return formatCurrencyAmounts(analytics.revenueByCurrency);
  };

  // Helper to get paid amount display
  const getPaidAmountDisplay = () => {
    if (!analytics.paidByCurrency) return '—';
    return formatCurrencyAmounts(analytics.paidByCurrency);
  };

  // Helper to get unpaid amount display
  const getUnpaidAmountDisplay = () => {
    if (!analytics.unpaidByCurrency) return '—';
    return formatCurrencyAmounts(analytics.unpaidByCurrency);
  };

  return (
    <div className="page-body">
      {/* Refresh indicator */}
      {lastRefresh && (
        <div className="refresh-indicator">
          Last updated: {lastRefresh.toLocaleTimeString()}
          {loading && <span className="loading-spinner">↻</span>}
        </div>
      )}

      {/* KPI Cards */}
      <div className="stats-grid">
        <StatCard
          title="Total Revenue"
          value={getTotalRevenueDisplay()}
          subtitle={`${analytics.totalInvoices} invoices`}
          icon={<DollarSign size={20} />}
          color="#6366f1"
        />
        
        <StatCard
          title="Invoices"
          value={analytics.totalInvoices}
          subtitle={displayFY ? `FY ${displayFY.title}` : 'All time'}
          icon={<FileText size={20} />}
          color="#0ea5e9"
        />
        
        <StatCard
          title="Collected"
          value={getPaidAmountDisplay()}
          subtitle={`${analytics.paidCount} paid`}
          icon={<TrendingUp size={20} />}
          color="#10b981"
        />
        
        <StatCard
          title="Pending"
          value={getUnpaidAmountDisplay()}
          subtitle={`${analytics.unpaidCount} unpaid`}
          icon={<TrendingDown size={20} />}
          color="#f59e0b"
        />
      </div>

      {/* Charts Grid */}
      <div className="dashboard-charts-grid">
        
        {/* Revenue Trend */}
        <ChartCard title="Revenue Trend" className="chart-span-2">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={analytics.monthlyRevenue}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload[0]) {
                    const data = payload[0].payload;
                    return (
                      <div className="custom-tooltip" style={{ 
                        background: 'white', 
                        padding: '10px', 
                        border: '1px solid #ccc',
                        borderRadius: '4px'
                      }}>
                        <p style={{ margin: '0 0 5px 0', fontWeight: 'bold' }}>{data.month}</p>
                        {data.amounts && Object.entries(data.amounts).map(([currency, amount]) => (
                          <p key={currency} style={{ margin: '2px 0', fontSize: '14px' }}>
                            {formatCurrency(amount, currency)}
                          </p>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line 
                type="monotone" 
                dataKey={(data) => {
                  // Sum all currency amounts for the line chart
                  if (!data.amounts) return 0;
                  return Object.values(data.amounts).reduce((sum, val) => sum + val, 0);
                }}
                stroke="#6366f1" 
                strokeWidth={2}
                dot={{ fill: '#6366f1', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Payment Status */}
        <ChartCard title="Payment Status">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Paid', value: analytics.paidCount, fill: '#10b981' },
                  { name: 'Unpaid', value: analytics.unpaidCount, fill: '#ef4444' },
                  { name: 'Partial', value: analytics.partialCount, fill: '#f59e0b' }
                ].filter(d => d.value > 0)}
                cx="50%"
                cy="50%"
                outerRadius={60}
                dataKey="value"
              >
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Top Buyers */}
        <ChartCard title="Top Buyers">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={analytics.topBuyers} layout="horizontal">
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={100} />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload[0]) {
                    const data = payload[0].payload;
                    return (
                      <div className="custom-tooltip" style={{ 
                        background: 'white', 
                        padding: '10px', 
                        border: '1px solid #ccc',
                        borderRadius: '4px'
                      }}>
                        <p style={{ margin: '0 0 5px 0', fontWeight: 'bold' }}>{data.name}</p>
                        {data.amounts && Object.entries(data.amounts).map(([currency, amount]) => (
                          <p key={currency} style={{ margin: '2px 0', fontSize: '14px' }}>
                            {formatCurrency(amount, currency)}
                          </p>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey={(data) => {
                  // Sum all currency amounts for the bar chart
                  if (!data.amounts) return 0;
                  return Object.values(data.amounts).reduce((sum, val) => sum + val, 0);
                }}
                fill="#8b5cf6" 
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Recent Invoices */}
        <ChartCard title="Recent Invoices" className="chart-span-2">
          <div className="recent-invoices-list">
            {analytics.recentInvoices.map((invoice) => (
              <div key={invoice.id} className="recent-invoice-item">
                <div className="invoice-info">
                  <div className="invoice-number">{invoice.invoiceNumber}</div>
                  <div className="invoice-buyer">{invoice.buyerName}</div>
                </div>
                <div className="invoice-amount">
                  {formatCurrency(invoice.amount, invoice.currency)}
                </div>
                <div className={`payment-status ${invoice.paymentStatus?.toLowerCase() || 'unpaid'}`}>
                  {invoice.paymentStatus || 'Unpaid'}
                </div>
              </div>
            ))}
            {analytics.recentInvoices.length === 0 && (
              <div className="empty-state">
                <p>No invoices found</p>
                <button className="primary-button" onClick={onCreateInvoice}>
                  Create First Invoice
                </button>
              </div>
            )}
          </div>
        </ChartCard>
      </div>

      {/* Action Buttons */}
      <div className="dashboard-actions">
        <button className="primary-button" onClick={onCreateInvoice}>
          <FilePlus size={16} />
          New Invoice
        </button>
        <button className="secondary-button" onClick={() => onNavigate('invoices')}>
          <FileText size={16} />
          View All Invoices
        </button>
        <button className="secondary-button" onClick={() => onNavigate('customers')}>
          <Users size={16} />
          Manage Customers
        </button>
        <button className="secondary-button" onClick={loadDashboard} disabled={loading}>
          <Activity size={16} />
          {loading ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>

      {/* Debug Info (only in development) */}
      {import.meta.env.DEV && (
        <details className="debug-info">
          <summary>Debug Info</summary>
          <pre>{JSON.stringify({ 
            companyId, 
            fyId: selectedFY?.id || activeFY?.id,
            dataVersion: dashboardData.dataVersion,
            generatedAt: dashboardData.generatedAt,
            totalRecords: {
              invoices: dashboardData.invoices?.length,
              customers: dashboardData.customers?.length,
              projects: dashboardData.projects?.length
            }
          }, null, 2)}</pre>
        </details>
      )}
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, color }) {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <div className="stat-title">{title}</div>
        <div className="stat-icon" style={{ color }}>
          {icon}
        </div>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-subtitle">{subtitle}</div>
    </div>
  );
}

function ChartCard({ title, className, children }) {
  return (
    <div className={`chart-card ${className || ''}`}>
      <div className="chart-header">
        <h3>{title}</h3>
      </div>
      <div className="chart-content">
        {children}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="page-body">
      <div className="stats-grid">
        {[1,2,3,4].map(i => (
          <div key={i} className="stat-card skeleton">
            <div className="skeleton-text w-20"></div>
            <div className="skeleton-text w-16"></div>
            <div className="skeleton-text w-24"></div>
          </div>
        ))}
      </div>
      <div className="dashboard-charts-grid">
        {[1,2,3,4].map(i => (
          <div key={i} className={`chart-card skeleton ${i <= 2 ? 'chart-span-2' : ''}`}>
            <div className="skeleton-text w-32"></div>
            <div className="skeleton-chart"></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatCurrency(amount, currency = 'INR') {
  // Handle different currency formats
  const locales = {
    'INR': 'en-IN',
    'USD': 'en-US',
    'EUR': 'en-EU',
    'GBP': 'en-GB',
    'AUD': 'en-AU',
    'CAD': 'en-CA',
    'SGD': 'en-SG',
    'AED': 'en-AE'
  };
  
  const locale = locales[currency] || 'en-US';
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(amount);
}

export default DashboardWithAPI;