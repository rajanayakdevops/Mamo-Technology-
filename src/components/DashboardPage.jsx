// ─────────────────────────────────────────────────────────────────────────────
// src/components/DashboardPage.jsx
// Executive-Grade, Real-Time Financial Operations Dashboard for Smart Billing Desk
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  LayoutDashboard, FilePlus, Users, CheckCircle, Clock,
  AlertCircle, TrendingUp, TrendingDown, DollarSign, CalendarDays,
  Activity, MessageCircle, FileText, ArrowUpRight, ArrowDownRight,
  ExternalLink, Sparkles, RefreshCw, Calendar, ChevronRight,
  ShieldAlert, ReceiptText, Percent, Layers, Copy, Check, Eye,
  Building2, Plus, ArrowRight, Share2, Wallet
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { useFY } from "../utils/financialYearContext";
import { getDashboardData } from "../utils/dashboardApi";
import { fetchWhatsAppActivity } from "../utils/whatsappService";
import { useRealtimeDashboard } from "../hooks/useRealtimeDashboard";
import { calculateInvoiceTotals } from "../utils/invoice";
import CompanyTaxStrip from "./country/CompanyTaxStrip";

const CHART_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6"];

// ── Native Currency Formatter ────────────────────────────────────────────────
function fmtNative(amount, code = "INR") {
  const localeMap = { INR: "en-IN", USD: "en-US", EUR: "de-DE", GBP: "en-GB", AED: "en-AE" };
  const locale = localeMap[code] || "en-IN";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code || "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// ── Compact Indian / Global Number Shortener ─────────────────────────────────
function fmtCompact(amount, currency = "INR") {
  if (currency === "INR") {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)}Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
    if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
    return `₹${Math.round(amount)}`;
  }
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(0)}k`;
  return `${Math.round(amount)}`;
}

// ── Custom Area Tooltip with Glassmorphism ────────────────────────────────────
function ModernAreaTooltip({ active, payload, label, metric = "revenue" }) {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  return (
    <div className="dash-tooltip-card">
      <div className="dash-tooltip-label">{label}</div>
      <div className="dash-tooltip-val">
        {metric === "revenue" ? fmtNative(val, "INR") : `${val} invoice${val !== 1 ? "s" : ""}`}
      </div>
      {payload[1] && (
        <div className="dash-tooltip-sub" style={{ color: "#10b981" }}>
          Collected: {fmtNative(payload[1].value, "INR")}
        </div>
      )}
    </div>
  );
}

// ── Custom Bar Tooltip ───────────────────────────────────────────────────────
function ModernBarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="dash-tooltip-card">
      <div className="dash-tooltip-label">{label || payload[0]?.name}</div>
      <div className="dash-tooltip-val" style={{ color: payload[0]?.fill || "var(--accent)" }}>
        {typeof payload[0]?.value === "number"
          ? payload[0].value > 500
            ? fmtNative(payload[0].value, "INR")
            : `${payload[0].value} Invoices`
          : payload[0]?.value}
      </div>
    </div>
  );
}

// ── Custom Pie Tooltip ───────────────────────────────────────────────────────
function ModernPieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="dash-tooltip-card">
      <div className="dash-tooltip-label" style={{ color: item.payload?.fill || item.color }}>
        {item.name}
      </div>
      <div className="dash-tooltip-val">
        {item.value} ({item.payload?.percent ? `${(item.payload.percent * 100).toFixed(0)}%` : `${item.value}`})
      </div>
    </div>
  );
}

export default function DashboardPage({
  drafts = [],
  services = [],
  creditNotes = [],
  onCreateInvoice,
  onOpenDraft,
  onNavigate,
  onMenuToggle,
  authUser,
  onWhatsApp,
  companyId,
  Topbar: TopbarComponent,
  companyProfile,     // multi-country: active company's profile_data (optional)
  onOpenSettings,     // multi-country: link from the tax jurisdiction strip (optional)
}) {
  const { selectedFY, activeFY } = useFY();

  // ── States ─────────────────────────────────────────────────────────────────
  const [dashMode, setDashMode] = useState("fy"); // "fy" | "month" | "overall"
  const [chartMetric, setChartMetric] = useState("revenue"); // "revenue" | "invoices"
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const todayYM = new Date().toISOString().slice(0, 7);
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedMonth, setSelectedMonth] = useState(todayYM);
  const [waActivity, setWaActivity] = useState({ today: 0, thisMonth: 0, lastShared: null });
  const [copiedId, setCopiedId] = useState(null);

  // ── Load Dashboard API Callback ───────────────────────────────────────────
  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const fyId = dashMode === "fy" ? (selectedFY?.id || activeFY?.id) : null;
      const data = await getDashboardData(companyId, fyId);
      setDashboardData(data);
    } catch (err) {
      console.error("Dashboard load error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [companyId, selectedFY, activeFY, dashMode]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    fetchWhatsAppActivity(companyId).then(setWaActivity).catch(() => {});
  }, [companyId]);

  // ── Realtime Postgres listener ─────────────────────────────────────────────
  const { liveExpenseStats, isConnected: realtimeConnected } =
    useRealtimeDashboard(companyId, loadDashboard);

  // ── Data Fallbacks ─────────────────────────────────────────────────────────
  const displayDrafts = dashboardData?.invoices ?? drafts;
  const displayCreditNotes = dashboardData?.creditNotes ?? creditNotes;

  // ── Available Months ───────────────────────────────────────────────────────
  const availableMonths = useMemo(() => {
    const set = new Set();
    displayDrafts.forEach((d) => {
      const m = (d.invoiceDate || "").slice(0, 7);
      if (m) set.add(m);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [displayDrafts]);

  // ── Filter drafts based on current active view ────────────────────────────
  const displayFY = selectedFY || activeFY;
  const filteredDrafts = useMemo(() => {
    if (dashMode === "fy" && displayFY) {
      return displayDrafts.filter((d) => {
        const matchesById = d.financial_year_id === displayFY.id;
        const date = d.invoiceDate || d.savedAt || "";
        const dateInRange = date && date >= displayFY.start_date && date <= displayFY.end_date;
        return matchesById || dateInRange;
      });
    }
    if (dashMode === "month") {
      return displayDrafts.filter((d) => (d.invoiceDate || d.savedAt || "").startsWith(selectedMonth));
    }
    return displayDrafts; // "overall"
  }, [dashMode, displayFY, displayDrafts, selectedMonth]);

  // ── Previous Month Comparison (for month mode) ────────────────────────────
  const prevMonth = useMemo(() => {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 2, 1);
    return d.toISOString().slice(0, 7);
  }, [selectedMonth]);

  const prevMonthDrafts = useMemo(() => {
    return displayDrafts.filter((d) => (d.invoiceDate || d.savedAt || "").startsWith(prevMonth));
  }, [displayDrafts, prevMonth]);

  // ── Revenue Aggregations ───────────────────────────────────────────────────
  const revenueByCode = useMemo(() => {
    return filteredDrafts.reduce((acc, d) => {
      const code = d.currency || "INR";
      const totals = calculateInvoiceTotals(d);
      acc[code] = (acc[code] || 0) + totals.total;
      return acc;
    }, {});
  }, [filteredDrafts]);

  const totalRevenueInr = useMemo(() => {
    return filteredDrafts.reduce((sum, d) => sum + calculateInvoiceTotals(d).totalInr, 0);
  }, [filteredDrafts]);

  // ── Paid & Pending Collections ─────────────────────────────────────────────
  const paidCount = useMemo(() => filteredDrafts.filter((d) => d.paymentStatus === "Paid").length, [filteredDrafts]);
  const unpaidCount = useMemo(() => filteredDrafts.filter((d) => !d.paymentStatus || d.paymentStatus === "Unpaid").length, [filteredDrafts]);
  const partialCount = useMemo(() => filteredDrafts.filter((d) => d.paymentStatus === "Partial").length, [filteredDrafts]);

  const paidByCode = useMemo(() => {
    return filteredDrafts
      .filter((d) => d.paymentStatus === "Paid")
      .reduce((acc, d) => {
        const code = d.currency || "INR";
        acc[code] = (acc[code] || 0) + calculateInvoiceTotals(d).total;
        return acc;
      }, {});
  }, [filteredDrafts]);

  const unpaidByCode = useMemo(() => {
    return filteredDrafts
      .filter((d) => !d.paymentStatus || d.paymentStatus === "Unpaid" || d.paymentStatus === "Partial")
      .reduce((acc, d) => {
        const code = d.currency || "INR";
        acc[code] = (acc[code] || 0) + calculateInvoiceTotals(d).total;
        return acc;
      }, {});
  }, [filteredDrafts]);

  const paidAmountInr = useMemo(() => {
    return filteredDrafts
      .filter((d) => d.paymentStatus === "Paid")
      .reduce((s, d) => s + calculateInvoiceTotals(d).totalInr, 0);
  }, [filteredDrafts]);

  const unpaidAmountInr = useMemo(() => {
    return filteredDrafts
      .filter((d) => !d.paymentStatus || d.paymentStatus === "Unpaid" || d.paymentStatus === "Partial")
      .reduce((s, d) => s + calculateInvoiceTotals(d).totalInr, 0);
  }, [filteredDrafts]);

  // Overdue Invoices (dueDate set and is before today, not Paid)
  const overdueList = useMemo(() => {
    return filteredDrafts.filter((d) => {
      if (d.paymentStatus === "Paid") return false;
      const due = d.dueDate || d.paymentDueDate;
      return due && due < todayStr;
    });
  }, [filteredDrafts, todayStr]);

  // Realization / Collection Efficiency Rate
  const realizationRate = totalRevenueInr > 0 ? Math.min(100, Math.round((paidAmountInr / totalRevenueInr) * 100)) : 0;

  // Average Invoice Size
  const avgInvoiceInr = filteredDrafts.length > 0 ? Math.round(totalRevenueInr / filteredDrafts.length) : 0;

  // ── Month-over-month / Period Comparisons ──────────────────────────────────
  const thisMonth = new Date().toISOString().slice(0, 7);
  const lastMonth = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  })();
  const thisMonthCount = filteredDrafts.filter((d) => (d.invoiceDate || "").startsWith(thisMonth)).length;
  const lastMonthCount = filteredDrafts.filter((d) => (d.invoiceDate || "").startsWith(lastMonth)).length;
  const countDiff = thisMonthCount - lastMonthCount;

  const displayMonthCount = dashMode === "month" ? filteredDrafts.length : thisMonthCount;
  const displayMonthDiff = dashMode === "month" ? filteredDrafts.length - prevMonthDrafts.length : countDiff;
  const displayMonthLabel = dashMode === "month"
    ? new Date(selectedMonth + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "This Month";

  // ── GST Tax Liabilities Breakdown ──────────────────────────────────────────
  const gstBreakdown = useMemo(() => {
    return filteredDrafts.reduce(
      (acc, d) => {
        const t = calculateInvoiceTotals(d);
        acc.totalTax += t.gstValueInr || 0;
        acc.cgst += t.cgstInr || 0;
        acc.sgst += t.sgstInr || 0;
        acc.igst += t.igstInr || 0;
        acc.taxable += t.taxableTotal || 0;
        return acc;
      },
      { totalTax: 0, cgst: 0, sgst: 0, igst: 0, taxable: 0 }
    );
  }, [filteredDrafts]);

  // ── Credit Notes Impact ────────────────────────────────────────────────────
  const creditNotesStats = useMemo(() => {
    const list = displayCreditNotes || [];
    const count = list.length;
    const totalInr = list.reduce((sum, cn) => sum + Number(cn.totalInr || cn.total || 0), 0);
    return { count, totalInr };
  }, [displayCreditNotes]);

  const netRevenueInr = Math.max(0, totalRevenueInr - creditNotesStats.totalInr);

  // ── Chart Time Slots ───────────────────────────────────────────────────────
  const chartMonths = useMemo(() => {
    const slots = [];
    const today = new Date();
    today.setDate(1);

    if (dashMode === "fy" && displayFY) {
      const fyStart = new Date(displayFY.start_date);
      fyStart.setDate(1);
      const fyEnd = new Date(displayFY.end_date);
      const cap = fyEnd < today ? fyEnd : today;
      cap.setDate(1);

      const cur = new Date(fyStart);
      while (cur <= cap) {
        slots.push(new Date(cur));
        cur.setMonth(cur.getMonth() + 1);
      }
    } else if (dashMode === "month") {
      slots.push(new Date(selectedMonth + "-01"));
    } else {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(today);
        d.setMonth(d.getMonth() - i);
        slots.push(d);
      }
    }
    return slots;
  }, [dashMode, displayFY, selectedMonth]);

  // ── Revenue & Volume Trajectory Series ─────────────────────────────────────
  const monthlyRevenue = useMemo(() => {
    const map = {};
    chartMonths.forEach((d) => {
      const key = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      map[key] = { month: label, revenue: 0, count: 0, collected: 0 };
    });
    filteredDrafts.forEach((d) => {
      const key = (d.invoiceDate || "").slice(0, 7);
      if (map[key]) {
        const t = calculateInvoiceTotals(d);
        map[key].revenue += t.totalInr;
        map[key].count += 1;
        if (d.paymentStatus === "Paid") {
          map[key].collected += t.totalInr;
        }
      }
    });
    return Object.values(map);
  }, [chartMonths, filteredDrafts]);

  // ── Daily Breakdown (for Month view) ───────────────────────────────────────
  const dailyRevenue = useMemo(() => {
    if (dashMode !== "month") return [];
    const [y, m] = selectedMonth.split("-").map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const map = {};
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${selectedMonth}-${String(day).padStart(2, "0")}`;
      map[key] = { day: String(day), revenue: 0, count: 0 };
    }
    filteredDrafts.forEach((d) => {
      const key = d.invoiceDate || "";
      if (map[key]) {
        map[key].revenue += calculateInvoiceTotals(d).totalInr;
        map[key].count += 1;
      }
    });
    return Object.values(map);
  }, [dashMode, selectedMonth, filteredDrafts]);

  // ── Payment Status Donut Series ────────────────────────────────────────────
  const paymentStatusData = useMemo(() => {
    return [
      { name: "Paid", value: paidCount, amount: paidAmountInr, color: "#10b981" },
      { name: "Unpaid", value: unpaidCount, amount: unpaidAmountInr, color: "#ef4444" },
      { name: "Partial", value: partialCount, amount: 0, color: "#f59e0b" },
    ].filter((d) => d.value > 0);
  }, [paidCount, unpaidCount, partialCount, paidAmountInr, unpaidAmountInr]);

  // ── Top Buyers / Client Concentration ──────────────────────────────────────
  const topBuyers = useMemo(() => {
    const map = {};
    filteredDrafts.forEach((d) => {
      const name = d.buyer?.customerName || d.buyer?.companyName || d.buyer?.contactPerson || "(No name)";
      const totals = calculateInvoiceTotals(d);
      if (!map[name]) {
        map[name] = { name, revenue: 0, count: 0 };
      }
      map[name].revenue += totals.totalInr;
      map[name].count += 1;
    });

    const sorted = Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    return sorted.map((b) => ({
      ...b,
      shortName: b.name.length > 18 ? b.name.slice(0, 17) + "…" : b.name,
      sharePct: totalRevenueInr > 0 ? Math.round((b.revenue / totalRevenueInr) * 100) : 0,
      initials: (b.name || "C").slice(0, 2).toUpperCase(),
    }));
  }, [filteredDrafts, totalRevenueInr]);

  // ── Invoice Types & Tax Distributions ──────────────────────────────────────
  const typeData = useMemo(() => {
    const counts = { General: 0, "PO Invoice": 0 };
    filteredDrafts.forEach((d) => {
      if ((d.invoiceType || "standard") === "po") counts["PO Invoice"]++;
      else counts["General"]++;
    });
    return Object.entries(counts).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  }, [filteredDrafts]);

  const taxData = useMemo(() => {
    const counts = { "Inter-State": 0, "Intra-State": 0, Export: 0 };
    filteredDrafts.forEach((d) => {
      const t = d.taxType || (d.taxMode === "intra" ? "INTRA_STATE" : d.taxMode === "inter" ? "INTER_STATE" : d.taxMode === "export" ? "EXPORT" : "");
      if (t === "INTRA_STATE") counts["Intra-State"]++;
      else if (t === "INTER_STATE") counts["Inter-State"]++;
      else if (t === "EXPORT") counts["Export"]++;
    });
    return Object.entries(counts).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  }, [filteredDrafts]);

  // ── Monthly Counts for Secondary Charts ────────────────────────────────────
  const buildMonthlyCounts = useCallback(
    (items, dateKey) => {
      const map = {};
      chartMonths.forEach((d) => {
        const key = d.toISOString().slice(0, 7);
        const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
        map[key] = { month: label, count: 0 };
      });
      items.forEach((item) => {
        const key = (item[dateKey] || item.savedAt || item.issueDate || item.createdAt || "").slice(0, 7);
        if (map[key]) map[key].count++;
      });
      return Object.values(map);
    },
    [chartMonths]
  );

  const monthlyInvoices = useMemo(() => buildMonthlyCounts(filteredDrafts, "invoiceDate"), [buildMonthlyCounts, filteredDrafts]);
  const monthlyReceipts = useMemo(() => buildMonthlyCounts(filteredDrafts.filter((d) => d.paymentStatus === "Paid"), "invoiceDate"), [buildMonthlyCounts, filteredDrafts]);
  const monthlyCNs = useMemo(() => buildMonthlyCounts(displayCreditNotes || [], "issueDate"), [buildMonthlyCounts, displayCreditNotes]);

  // ── Recent Invoices ────────────────────────────────────────────────────────
  const recentInvoices = useMemo(() => {
    return [...filteredDrafts]
      .sort((a, b) => (b.invoiceDate || b.savedAt || "").localeCompare(a.invoiceDate || a.savedAt || ""))
      .slice(0, 6);
  }, [filteredDrafts]);

  const hasData = filteredDrafts.length > 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = (authUser?.name || "").split(" ")[0] || "there";

  const handleCopyNum = (e, num) => {
    e.stopPropagation();
    navigator.clipboard.writeText(num);
    setCopiedId(num);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // ── Topbar Actions ─────────────────────────────────────────────────────────
  const topbarActions = (
    <div className="dash-topbar-controls">
      {/* Month Selector dropdown in month mode */}
      {dashMode === "month" && (
        <div className="month-picker-wrap">
          <select
            className="month-picker-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            {(availableMonths.includes(todayYM) ? availableMonths : [todayYM, ...availableMonths]).map((m) => (
              <option key={m} value={m}>
                {new Date(m + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
              </option>
            ))}
          </select>
          <Calendar size={13} className="month-picker-icon" />
        </div>
      )}

      {/* Segments: FY | Month | All Time */}
      <div className="dash-seg-control">
        <button
          type="button"
          className={`dash-seg-btn ${dashMode === "fy" ? "active" : ""}`}
          onClick={() => setDashMode("fy")}
          title="Financial Year dashboard"
        >
          FY View
        </button>
        <button
          type="button"
          className={`dash-seg-btn ${dashMode === "month" ? "active" : ""}`}
          onClick={() => setDashMode("month")}
          title="Monthly breakdown dashboard"
        >
          Month
        </button>
        <button
          type="button"
          className={`dash-seg-btn ${dashMode === "overall" ? "active" : ""}`}
          onClick={() => setDashMode("overall")}
          title="All-time overall analytics"
        >
          All Time
        </button>
      </div>

      {/* Refresh Button with Spinner Animation */}
      <button
        className="dash-action-btn secondary"
        type="button"
        onClick={loadDashboard}
        disabled={loading}
        title="Sync & refresh dashboard data"
      >
        <RefreshCw size={14} className={loading ? "spin-icon" : ""} />
        <span>{loading ? "Syncing…" : "Refresh"}</span>
      </button>

      {/* Create Invoice Primary Button */}
      <button className="dash-action-btn primary" type="button" onClick={onCreateInvoice}>
        <Plus size={15} />
        <span>New Invoice</span>
      </button>
    </div>
  );

  return (
    <>
      {TopbarComponent ? (
        <TopbarComponent
          title="Dashboard"
          subtitle={
            dashMode === "fy" && displayFY
              ? `${displayFY.title} · Financial Overview`
              : dashMode === "month"
              ? `${displayMonthLabel} · Performance`
              : `${greeting}, ${firstName}`
          }
          onMenuToggle={onMenuToggle}
          showFYSelector={dashMode === "fy"}
          showNotifications={true}
          authUser={authUser}
          companyId={companyId}
          actions={topbarActions}
        />
      ) : (
        <div className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
            {onMenuToggle && (
              <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
                <LayoutDashboard size={18} />
              </button>
            )}
            <div className="topbar-left-block">
              <div className="topbar-title">Dashboard</div>
              <div className="topbar-subtitle">
                {dashMode === "fy" && displayFY
                  ? displayFY.title
                  : dashMode === "month"
                  ? displayMonthLabel
                  : `${greeting}, ${firstName}`}
              </div>
            </div>
          </div>
          {topbarActions}
        </div>
      )}

      <div className="page-body dash-enhanced-body">
        {/* Multi-country: active company's tax jurisdiction (India GST / UAE VAT) */}
        {companyProfile && <CompanyTaxStrip companyProfile={companyProfile} onOpenSettings={onOpenSettings} />}

        {/* Real-time Status & Notice Banner */}
        {error && (
          <div className="dashboard-error-banner">
            <AlertCircle size={15} />
            <span>{error}</span>
            <button onClick={loadDashboard} className="error-retry-btn">
              Retry Sync
            </button>
          </div>
        )}

        {/* Expense Approvals Alert Pill (if any pending) */}
        {liveExpenseStats?.pendingApprovals > 0 && (
          <div className="dash-expense-pill" onClick={() => onNavigate?.("expense-approvals")}>
            <div className="dash-expense-dot" />
            <span>
              <strong>{liveExpenseStats.pendingApprovals}</strong> expense approval
              {liveExpenseStats.pendingApprovals > 1 ? "s" : ""} pending review
            </span>
            <ChevronRight size={14} />
          </div>
        )}

        {/* Overdue Alert Banner if invoices are past due */}
        {overdueList.length > 0 && (
          <div className="dash-overdue-banner">
            <div className="dash-overdue-left">
              <ShieldAlert size={16} className="dash-overdue-icon" />
              <span>
                <strong>{overdueList.length}</strong> invoice{overdueList.length > 1 ? "s are" : " is"} overdue.
                Total outstanding:{" "}
                <strong>
                  {fmtNative(
                    overdueList.reduce((s, d) => s + calculateInvoiceTotals(d).totalInr, 0),
                    "INR"
                  )}
                </strong>
              </span>
            </div>
            {onNavigate && (
              <button
                type="button"
                className="dash-overdue-action"
                onClick={() => onNavigate("invoices")}
              >
                Review Invoices <ArrowRight size={13} />
              </button>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            HERO EXECUTIVE KPI GRID
            ═══════════════════════════════════════════════════════════════════════ */}
        <div className="dash-kpi-grid">
          {/* 1. Total Revenue / Billed Card */}
          <div className="dash-kpi-card hero">
            <div className="kpi-top-row">
              <div className="kpi-icon-wrap hero-icon">
                <DollarSign size={18} />
              </div>
              <div className="dash-live-chip">
                <span className="pulse-dot" />
                <span>{realtimeConnected ? "Live" : "Synced"}</span>
              </div>
            </div>
            <div className="kpi-body">
              <div className="kpi-label">Gross Revenue (Billed)</div>
              {filteredDrafts.length === 0 ? (
                <div className="kpi-value">₹0</div>
              ) : Object.keys(revenueByCode).length === 1 ? (
                <div className="kpi-value">
                  {fmtNative(revenueByCode[Object.keys(revenueByCode)[0]], Object.keys(revenueByCode)[0])}
                </div>
              ) : (
                <div className="kpi-value-multi">
                  {Object.entries(revenueByCode).map(([code, amt]) => (
                    <div key={code} className="kpi-value-row">
                      <span className="kpi-currency-badge">{code}</span>
                      <span className="kpi-value-sm">{fmtNative(amt, code)}</span>
                    </div>
                  ))}
                </div>
              )}

              {creditNotesStats.count > 0 && (
                <div className="kpi-meta-tag">
                  Net: {fmtNative(netRevenueInr, "INR")} (-{creditNotesStats.count} CN)
                </div>
              )}
              <div className="kpi-sub">
                {dashMode === "fy" && displayFY
                  ? displayFY.title
                  : dashMode === "month"
                  ? displayMonthLabel
                  : "All time billing"}
                {avgInvoiceInr > 0 && ` · Avg ${fmtCompact(avgInvoiceInr)}/inv`}
              </div>
            </div>
          </div>

          {/* 2. Collected (Cash Inflow) */}
          <div className="dash-kpi-card green-tint">
            <div className="kpi-top-row">
              <div className="kpi-icon-wrap green-icon">
                <CheckCircle size={18} />
              </div>
              <div className="kpi-badge-pct green-badge">
                <Percent size={11} /> {realizationRate}% Paid
              </div>
            </div>
            <div className="kpi-body">
              <div className="kpi-label">Total Collected</div>
              <div className="kpi-value kpi-value--green">
                {paidCount > 0
                  ? Object.keys(paidByCode).length === 1
                    ? fmtNative(paidByCode[Object.keys(paidByCode)[0]], Object.keys(paidByCode)[0])
                    : Object.entries(paidByCode).map(([code, amt]) => (
                        <div key={code} className="kpi-value-row">
                          <span className="kpi-currency-badge green-badge-light">{code}</span>
                          <span style={{ fontSize: "1.1rem" }}>{fmtNative(amt, code)}</span>
                        </div>
                      ))
                  : "₹0"}
              </div>
              {/* Progress bar of realization rate */}
              <div className="kpi-progress-bar">
                <div
                  className="kpi-progress-fill green"
                  style={{ width: `${Math.min(100, Math.max(0, realizationRate))}%` }}
                />
              </div>
              <div className="kpi-trend green-trend">
                <TrendingUp size={12} />
                <span>{paidCount} of {filteredDrafts.length} invoice{filteredDrafts.length !== 1 ? "s" : ""} settled</span>
              </div>
            </div>
          </div>

          {/* 3. Pending Receivables */}
          <div className="dash-kpi-card amber-tint">
            <div className="kpi-top-row">
              <div className="kpi-icon-wrap amber-icon">
                <Clock size={18} />
              </div>
              {overdueList.length > 0 && (
                <div className="kpi-badge-pct red-badge">
                  {overdueList.length} Overdue
                </div>
              )}
            </div>
            <div className="kpi-body">
              <div className="kpi-label">Outstanding Receivables</div>
              <div className="kpi-value kpi-value--amber">
                {unpaidCount > 0 || partialCount > 0
                  ? Object.keys(unpaidByCode).length === 1
                    ? fmtNative(unpaidByCode[Object.keys(unpaidByCode)[0]], Object.keys(unpaidByCode)[0])
                    : Object.entries(unpaidByCode).map(([code, amt]) => (
                        <div key={code} className="kpi-value-row">
                          <span className="kpi-currency-badge amber-badge-light">{code}</span>
                          <span style={{ fontSize: "1.1rem" }}>{fmtNative(amt, code)}</span>
                        </div>
                      ))
                  : "₹0"}
              </div>
              <div className="kpi-progress-bar">
                <div
                  className="kpi-progress-fill amber"
                  style={{ width: `${totalRevenueInr > 0 ? Math.round((unpaidAmountInr / totalRevenueInr) * 100) : 0}%` }}
                />
              </div>
              <div className="kpi-trend amber-trend">
                <AlertCircle size={12} />
                <span>
                  {unpaidCount} unpaid{partialCount > 0 ? `, ${partialCount} partial` : ""}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Invoices Count & Velocity */}
          <div className="dash-kpi-card blue-tint">
            <div className="kpi-top-row">
              <div className="kpi-icon-wrap blue-icon">
                <FileText size={18} />
              </div>
              <div className="kpi-meta-badge">
                {dashMode === "month" ? displayMonthLabel : "This Month"}
              </div>
            </div>
            <div className="kpi-body">
              <div className="kpi-label">Total Invoices</div>
              <div className="kpi-value">{filteredDrafts.length}</div>
              <div className="kpi-sub">
                {displayMonthCount} issued in {displayMonthLabel}
              </div>
              <div className={`kpi-trend ${displayMonthDiff >= 0 ? "green-trend" : "red-trend"}`}>
                {displayMonthDiff >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                <span>
                  {displayMonthDiff >= 0 ? `+${displayMonthDiff}` : displayMonthDiff} vs prior month
                </span>
              </div>
            </div>
          </div>

          {/* 5. GST Output Tax Liability */}
          <div className="dash-kpi-card purple-tint">
            <div className="kpi-top-row">
              <div className="kpi-icon-wrap purple-icon">
                <ReceiptText size={18} />
              </div>
              <div className="kpi-meta-badge">GST Return</div>
            </div>
            <div className="kpi-body">
              <div className="kpi-label">GST Tax Output</div>
              <div className="kpi-value" style={{ color: "#7c3aed" }}>
                {fmtNative(gstBreakdown.totalTax, "INR")}
              </div>
              <div className="dash-tax-breakdown-row">
                <span title="Central GST">CGST: {fmtCompact(gstBreakdown.cgst)}</span>
                <span className="dot-sep">·</span>
                <span title="State GST">SGST: {fmtCompact(gstBreakdown.sgst)}</span>
                <span className="dot-sep">·</span>
                <span title="Integrated GST">IGST: {fmtCompact(gstBreakdown.igst)}</span>
              </div>
              <div className="kpi-sub" style={{ marginTop: 4 }}>
                On {fmtCompact(gstBreakdown.taxable)} taxable turnover
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════════
            EMPTY STATE
            ═══════════════════════════════════════════════════════════════════════ */}
        {!hasData && (
          <div className="dash-empty-state">
            <div className="dash-empty-icon-wrap">
              <FileText size={36} />
            </div>
            <h3 className="dash-empty-title">No invoices found for this period</h3>
            <p className="dash-empty-sub">
              Create your first invoice or adjust the financial year/month filter above to see live financial analytics.
            </p>
            <button className="dash-action-btn primary" type="button" onClick={onCreateInvoice}>
              <Plus size={15} /> Create Invoice
            </button>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            ANALYTICS HUB & CHARTS
            ═══════════════════════════════════════════════════════════════════════ */}
        {hasData && (
          <>
            {/* ROW 1: REVENUE / VOLUME TRAJECTORY + PAYMENT BREAKDOWN */}
            <div className="dash-main-grid">
              {/* Main Area Trajectory Chart */}
              <div className="dash-chart-card dash-span-2">
                <div className="dash-card-header">
                  <div>
                    <div className="dash-title-wrap">
                      <span className="dash-section-title">
                        {chartMetric === "revenue" ? "Revenue Trajectory" : "Invoice Volume Trend"}
                      </span>
                      <span className="dash-card-badge indigo-badge">
                        <Activity size={12} /> Live
                      </span>
                    </div>
                    <div className="dash-card-sub">
                      {dashMode === "fy" && displayFY
                        ? `${displayFY.title} Financial Year`
                        : dashMode === "month"
                        ? `${displayMonthLabel} billing flow`
                        : "Last 6 calendar months"}
                      {" · "}
                      {chartMetric === "revenue" ? "Amounts in INR (₹)" : "Total Invoices Issued"}
                    </div>
                  </div>

                  {/* Toggle between Revenue and Invoices Count */}
                  <div className="dash-chart-toggle">
                    <button
                      type="button"
                      className={`dash-chart-toggle-btn ${chartMetric === "revenue" ? "active" : ""}`}
                      onClick={() => setChartMetric("revenue")}
                    >
                      Revenue (₹)
                    </button>
                    <button
                      type="button"
                      className={`dash-chart-toggle-btn ${chartMetric === "invoices" ? "active" : ""}`}
                      onClick={() => setChartMetric("invoices")}
                    >
                      Count (#)
                    </button>
                  </div>
                </div>

                <div className="dash-chart-wrapper">
                  <ResponsiveContainer width="100%" height={240}>
                    <AreaChart data={monthlyRevenue} margin={{ top: 12, right: 12, left: -4, bottom: 0 }}>
                      <defs>
                        <linearGradient id="areaRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                          <stop offset="60%" stopColor="#6366f1" stopOpacity={0.08} />
                          <stop offset="100%" stopColor="#6366f1" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="areaCollectedGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: "var(--muted)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "var(--muted)" }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) =>
                          chartMetric === "revenue" ? fmtCompact(v, "INR") : String(v)
                        }
                        width={54}
                      />
                      <Tooltip
                        content={<ModernAreaTooltip metric={chartMetric} />}
                        cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
                      />
                      {chartMetric === "revenue" ? (
                        <>
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#6366f1"
                            strokeWidth={2.5}
                            fill="url(#areaRevenueGradient)"
                            dot={{ r: 3, fill: "#6366f1", strokeWidth: 0 }}
                            activeDot={{ r: 6, fill: "#6366f1", stroke: "#fff", strokeWidth: 2 }}
                            name="Total Billed"
                          />
                          <Area
                            type="monotone"
                            dataKey="collected"
                            stroke="#10b981"
                            strokeWidth={2}
                            strokeDasharray="4 4"
                            fill="url(#areaCollectedGradient)"
                            dot={false}
                            name="Collected"
                          />
                        </>
                      ) : (
                        <Area
                          type="monotone"
                          dataKey="count"
                          stroke="#0ea5e9"
                          strokeWidth={2.5}
                          fill="url(#areaRevenueGradient)"
                          dot={{ r: 3, fill: "#0ea5e9", strokeWidth: 0 }}
                          activeDot={{ r: 6, fill: "#0ea5e9", stroke: "#fff", strokeWidth: 2 }}
                          name="Invoices"
                        />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Payment Status Donut Card with Center Stats */}
              <div className="dash-chart-card">
                <div className="dash-card-header">
                  <div>
                    <div className="dash-section-title">Collection Health</div>
                    <div className="dash-card-sub">Settlement status breakdown</div>
                  </div>
                  <div className="dash-pill-stat">
                    {realizationRate}% Realized
                  </div>
                </div>

                <div className="dash-donut-container">
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={paymentStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={54}
                        outerRadius={76}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {paymentStatusData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} stroke="transparent" />
                        ))}
                      </Pie>
                      <Tooltip content={<ModernPieTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Centered Donut Stat Overlay */}
                  <div className="dash-donut-center">
                    <span className="dash-donut-center-num">{filteredDrafts.length}</span>
                    <span className="dash-donut-center-lbl">Invoices</span>
                  </div>
                </div>

                {/* Enhanced Status Legend */}
                <div className="dash-status-legend">
                  {paymentStatusData.map((d) => (
                    <div key={d.name} className="dash-status-row">
                      <span className="dash-status-dot" style={{ background: d.color }} />
                      <span className="dash-status-name">{d.name}</span>
                      <span className="dash-status-count">{d.value}</span>
                      <span className="dash-status-pct">
                        {filteredDrafts.length > 0
                          ? `${Math.round((d.value / filteredDrafts.length) * 100)}%`
                          : "0%"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ROW 2: TOP CLIENTS + INVOICE BREAKDOWN + RECENT TRANSACTIONS */}
            <div className="dash-main-grid">
              {/* Top Buyers / Client Concentration */}
              <div className="dash-chart-card">
                <div className="dash-card-header">
                  <div>
                    <div className="dash-section-title">Top Clients</div>
                    <div className="dash-card-sub">Revenue concentration</div>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      className="dash-text-link"
                      onClick={() => onNavigate("customers")}
                    >
                      Directory <ChevronRight size={13} />
                    </button>
                  )}
                </div>

                {topBuyers.length === 0 ? (
                  <div className="dash-card-empty">No client billing data</div>
                ) : (
                  <div className="dash-top-clients-list">
                    {topBuyers.map((b, idx) => (
                      <div key={b.name} className="dash-client-row">
                        <div className="dash-client-avatar" style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }}>
                          {b.initials}
                        </div>
                        <div className="dash-client-details">
                          <div className="dash-client-name-bar">
                            <span className="dash-client-name" title={b.name}>
                              {b.shortName}
                            </span>
                            <span className="dash-client-amt">
                              {fmtNative(b.revenue, "INR")}
                            </span>
                          </div>
                          <div className="dash-client-progress">
                            <div
                              className="dash-client-progress-fill"
                              style={{
                                width: `${b.sharePct}%`,
                                background: CHART_COLORS[idx % CHART_COLORS.length],
                              }}
                            />
                          </div>
                          <div className="dash-client-sub">
                            <span>{b.count} invoice{b.count !== 1 ? "s" : ""}</span>
                            <span>{b.sharePct}% of total</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Invoice Breakdown: General vs PO & GST Tax mode */}
              <div className="dash-chart-card dash-stacked-charts">
                <div className="dash-card-header">
                  <div>
                    <div className="dash-section-title">Tax & Mode Distribution</div>
                    <div className="dash-card-sub">Types & Interstate vs Local</div>
                  </div>
                  <Layers size={15} style={{ color: "var(--muted)" }} />
                </div>

                <div className="dash-mini-charts">
                  {/* GST Place of Supply Breakdown */}
                  {taxData.length > 0 && (
                    <div className="dash-mini-chart">
                      <div className="dash-mini-title">GST Tax Modes</div>
                      <ResponsiveContainer width="100%" height={125}>
                        <PieChart>
                          <Pie
                            data={taxData}
                            cx="50%"
                            cy="50%"
                            innerRadius={30}
                            outerRadius={48}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {taxData.map((entry, i) => {
                              const color =
                                entry.name === "Inter-State"
                                  ? "#0ea5e9"
                                  : entry.name === "Intra-State"
                                  ? "#10b981"
                                  : "#f59e0b";
                              return <Cell key={i} fill={color} stroke="transparent" />;
                            })}
                          </Pie>
                          <Tooltip content={<ModernPieTooltip />} />
                          <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: "0.72rem" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Invoice Types Breakdown (General vs PO) */}
                  {typeData.length > 0 && (
                    <div className="dash-mini-chart">
                      <div className="dash-mini-title">Invoice Classification</div>
                      <ResponsiveContainer width="100%" height={125}>
                        <PieChart>
                          <Pie
                            data={typeData}
                            cx="50%"
                            cy="50%"
                            innerRadius={30}
                            outerRadius={48}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {typeData.map((_, i) => (
                              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} stroke="transparent" />
                            ))}
                          </Pie>
                          <Tooltip content={<ModernPieTooltip />} />
                          <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: "0.72rem" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Invoices with Direct Interactive Actions */}
              <div className="dash-chart-card">
                <div className="dash-card-header">
                  <div>
                    <div className="dash-section-title">Recent Invoices</div>
                    <div className="dash-card-sub">Latest transactions</div>
                  </div>
                  <button
                    type="button"
                    className="dash-view-all-btn"
                    onClick={() => onNavigate?.("invoices")}
                    title="View all invoices in table"
                  >
                    View all ({filteredDrafts.length})
                  </button>
                </div>

                <div className="dash-recent-list">
                  {recentInvoices.length === 0 ? (
                    <div className="dash-recent-empty">No invoices recorded yet</div>
                  ) : (
                    recentInvoices.map((inv) => {
                      const totals = calculateInvoiceTotals(inv);
                      const cur = inv.currency || "INR";
                      const status = inv.paymentStatus || "Unpaid";
                      const statusClass =
                        status === "Paid"
                          ? "badge-paid"
                          : status === "Partial"
                          ? "badge-partial"
                          : "badge-unpaid";
                      const buyerName =
                        inv.buyer?.customerName ||
                        inv.buyer?.companyName ||
                        inv.buyer?.contactPerson ||
                        inv.buyer?.name ||
                        "Client";
                      const isOverdue =
                        status !== "Paid" && inv.dueDate && inv.dueDate < todayStr;

                      return (
                        <div
                          key={inv.id}
                          className="dash-recent-item clickable"
                          onClick={() => onOpenDraft?.(inv)}
                          title="Click to open invoice in editor"
                        >
                          <div className="dash-recent-left">
                            <div className="dash-recent-num-row">
                              <span className="dash-recent-num">{inv.invoiceNumber || "--"}</span>
                              {copiedId === inv.invoiceNumber ? (
                                <span className="dash-copied-badge">Copied</span>
                              ) : (
                                <button
                                  type="button"
                                  className="dash-icon-link"
                                  onClick={(e) => handleCopyNum(e, inv.invoiceNumber)}
                                  title="Copy invoice number"
                                >
                                  <Copy size={11} />
                                </button>
                              )}
                            </div>
                            <div className="dash-recent-buyer" title={buyerName}>
                              {buyerName.length > 22 ? buyerName.slice(0, 21) + "…" : buyerName}
                            </div>
                            <div className="dash-recent-date">
                              {inv.invoiceDate
                                ? new Date(inv.invoiceDate).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                  })
                                : "—"}
                            </div>
                          </div>

                          <div className="dash-recent-right">
                            <div className="dash-recent-amount">
                              {fmtNative(totals.total ?? totals.totalInr, cur)}
                            </div>
                            <div className="dash-recent-tags">
                              <span className={`dash-status-badge ${statusClass}`}>{status}</span>
                              {isOverdue && <span className="dash-overdue-tag">Overdue</span>}
                              {onWhatsApp && (
                                <button
                                  type="button"
                                  className="dash-wa-quick-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onWhatsApp(inv);
                                  }}
                                  title="Share on WhatsApp"
                                >
                                  <Share2 size={11} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════════
                MONTH-MODE DAILY DRILLDOWN (Visible in Month View)
                ═══════════════════════════════════════════════════════════════════ */}
            {dashMode === "month" && (
              <div className="dash-daily-grid">
                {/* Daily Revenue Bar Chart */}
                <div className="dash-chart-card dash-span-full">
                  <div className="dash-card-header">
                    <div>
                      <div className="dash-section-title">Daily Revenue Breakdown</div>
                      <div className="dash-card-sub">{displayMonthLabel} · INR (₹)</div>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={210}>
                    <BarChart data={dailyRevenue} barSize={18} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 10, fill: "var(--muted)" }}
                        axisLine={false}
                        tickLine={false}
                        interval={Math.floor(dailyRevenue.length / 12)}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "var(--muted)" }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => fmtCompact(v, "INR")}
                        width={54}
                      />
                      <Tooltip content={<ModernBarTooltip />} cursor={{ fill: "var(--surface3)" }} />
                      <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} name="Revenue" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Daily Invoice Count */}
                <div className="dash-chart-card">
                  <div className="dash-card-header">
                    <div className="dash-section-title">Daily Invoices Issued</div>
                  </div>
                  <ResponsiveContainer width="100%" height={165}>
                    <BarChart data={dailyRevenue} barSize={13} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 10, fill: "var(--muted)" }}
                        axisLine={false}
                        tickLine={false}
                        interval={Math.floor(dailyRevenue.length / 10)}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: "var(--muted)" }}
                        axisLine={false}
                        tickLine={false}
                        width={28}
                      />
                      <Tooltip cursor={{ fill: "var(--surface3)" }} formatter={(v) => [v, "Invoices"]} />
                      <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Month Invoices Quick Ledger Table */}
                {filteredDrafts.length > 0 && (
                  <div className="dash-chart-card dash-span-2">
                    <div className="dash-card-header">
                      <div>
                        <div className="dash-section-title">Invoices in {displayMonthLabel}</div>
                        <div className="dash-card-sub">Transaction audit ledger</div>
                      </div>
                      <button
                        type="button"
                        className="dash-view-all-btn"
                        onClick={() => onNavigate?.("invoices")}
                      >
                        All Invoices
                      </button>
                    </div>
                    <div className="month-invoice-table">
                      <div className="month-invoice-table-head">
                        <span>Invoice #</span>
                        <span>Buyer</span>
                        <span>Date</span>
                        <span style={{ textAlign: "right" }}>Amount</span>
                      </div>
                      <div className="month-invoice-table-body">
                        {filteredDrafts.slice(0, 8).map((d) => {
                          const totals = calculateInvoiceTotals(d);
                          return (
                            <div
                              key={d.id}
                              className="month-invoice-row clickable"
                              onClick={() => onOpenDraft?.(d)}
                              title="Click to open invoice"
                            >
                              <span className="month-inv-num">{d.invoiceNumber || "--"}</span>
                              <span className="month-inv-buyer">
                                {(d.buyer?.customerName || d.buyer?.companyName || "Unknown").slice(0, 20)}
                              </span>
                              <span className="month-inv-date">
                                {d.invoiceDate
                                  ? new Date(d.invoiceDate).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                    })
                                  : "--"}
                              </span>
                              <span className="month-inv-amt">
                                {fmtNative(totals.total ?? totals.totalInr, d.currency || "INR")}
                              </span>
                            </div>
                          );
                        })}
                        {filteredDrafts.length > 8 && (
                          <div
                            className="month-invoice-more clickable"
                            onClick={() => onNavigate?.("invoices")}
                          >
                            +{filteredDrafts.length - 8} more invoices · Click to view all
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════════
                ACTIVITY PULSE & WHATSAPP ROW
                ═══════════════════════════════════════════════════════════════════ */}
            <div className="dash-activity-grid">
              {/* Monthly Invoices Count */}
              {dashMode !== "month" && (
                <div className="dash-chart-card">
                  <div className="dash-card-header">
                    <div>
                      <div className="dash-section-title">Invoice Output</div>
                      <div className="dash-card-sub">Volumes per month</div>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={145}>
                    <BarChart data={monthlyInvoices} barSize={20} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={26} />
                      <Tooltip cursor={{ fill: "var(--surface3)" }} formatter={(v) => [v, "Invoices"]} />
                      <Bar dataKey="count" fill="#6366f1" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Monthly Receipts (Paid Invoices) */}
              <div className="dash-chart-card">
                <div className="dash-card-header">
                  <div>
                    <div className="dash-section-title">Receipts Collected</div>
                    <div className="dash-card-sub">Paid invoices volume</div>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={145}>
                  <BarChart data={monthlyReceipts} barSize={20} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={26} />
                    <Tooltip cursor={{ fill: "var(--surface3)" }} formatter={(v) => [v, "Paid Invoices"]} />
                    <Bar dataKey="count" fill="#10b981" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Monthly Credit Notes */}
              <div className="dash-chart-card">
                <div className="dash-card-header">
                  <div>
                    <div className="dash-section-title">Credit Notes Issued</div>
                    <div className="dash-card-sub">Returns & Adjustments</div>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      className="dash-icon-link"
                      onClick={() => onNavigate("credit-notes")}
                      title="Manage Credit Notes"
                    >
                      <ExternalLink size={12} />
                    </button>
                  )}
                </div>
                <ResponsiveContainer width="100%" height={145}>
                  <BarChart data={monthlyCNs} barSize={20} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={26} />
                    <Tooltip cursor={{ fill: "var(--surface3)" }} formatter={(v) => [v, "Credit Notes"]} />
                    <Bar dataKey="count" fill="#ef4444" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* WhatsApp Delivery Pulse Widget */}
              <div className="dash-chart-card dash-wa-card">
                <div className="dash-card-header">
                  <div className="dash-wa-title">
                    <div className="dash-wa-icon">
                      <MessageCircle size={15} color="#fff" />
                    </div>
                    <span>WhatsApp Delivery Pulse</span>
                  </div>
                  <span className="dash-wa-live-badge">Live</span>
                </div>

                <div className="dash-wa-stats">
                  <div className="dash-wa-stat">
                    <div className="dash-wa-val">{waActivity.today}</div>
                    <div className="dash-wa-label">Sent Today</div>
                  </div>
                  <div className="dash-wa-divider" />
                  <div className="dash-wa-stat">
                    <div className="dash-wa-val">{waActivity.thisMonth}</div>
                    <div className="dash-wa-label">This Month</div>
                  </div>
                </div>

                <div className="dash-wa-last">
                  <div className="dash-wa-last-label">Last Shared Record</div>
                  {waActivity.lastShared ? (
                    <div className="dash-wa-last-row">
                      <MessageCircle size={13} style={{ color: "#25D366", flexShrink: 0 }} />
                      <span className="dash-wa-inv">
                        {waActivity.lastShared.invoice_number || "Invoice"}
                      </span>
                      <span className="dash-wa-date">
                        {new Date(waActivity.lastShared.shared_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </div>
                  ) : (
                    <div className="dash-wa-none">No WhatsApp dispatches yet</div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
