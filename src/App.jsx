import { useEffect, useRef, useState, useCallback, lazy, Suspense } from "react";
import { flushSync } from "react-dom";
import { createRoot as ReactDOM_createRoot } from "react-dom/client";
import {
  LayoutDashboard, FilePlus, Settings, LogOut, Plus, Search,
  Download, ChevronLeft, FileText, DollarSign, CalendarDays,
  Activity, Send, Trash2, FolderOpen, Building2, Menu, Mail, MessageCircle, Users, CheckCircle, ReceiptText, ChevronDown, Copy, Calendar, Lock,
  TrendingUp, TrendingDown, AlertCircle, Clock, Receipt, Tag, UserCheck, BarChart2,
  FileSpreadsheet
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area, LineChart, Line,
} from "recharts";
import CompanyProfileCard from "./components/CompanyProfileCard";
import ServicesCard from "./components/ServicesCard";
import InvoiceEditor from "./components/InvoiceEditor";
import InvoicePreview from "./components/InvoicePreview";
import TemplatePlaceholder from "./components/InvoiceTemplates/TemplatePlaceholder";
import MinimalInvoice from "./components/InvoiceTemplates/MinimalInvoice";
import CorporateInvoice from "./components/InvoiceTemplates/CorporateInvoice";
import RetailInvoice from "./components/InvoiceTemplates/RetailInvoice";
import ContractorInvoice from "./components/InvoiceTemplates/ContractorInvoice";
import ExportInvoice from "./components/InvoiceTemplates/ExportInvoice";
import LoginPage from "./components/LoginPage";
import RegisterPage from "./components/RegisterPage";
import EmailTemplatesCard from "./components/EmailTemplatesCard";
import SendInvoiceModal from "./components/SendInvoiceModal";
import WhatsAppModal from "./components/WhatsAppModal";
import { fetchWhatsAppActivity } from "./utils/whatsappService";
import ReceiptModal from "./components/ReceiptModal";
import { defaultCompanyProfile, defaultInvoice } from "./data/defaults";
import { getAuthenticatedUser, loginUser, logoutUser, registerUser, sendPasswordResetEmail, updatePassword, loginWithGoogle } from "./utils/auth";
import { supabase } from "./utils/supabaseClient";
import { blobToBase64, buildInvoicePdf, buildInvoicePdfFast, calculateInvoiceTotals, formatMoney, convertInrToCurrency } from "./utils/invoice";
import LandingPage from "./components/LandingPage";
import ForgotPasswordPage from "./components/ForgotPasswordPage";
import ResetPasswordPage from "./components/ResetPasswordPage";
import OnboardingPricingPage from "./components/OnboardingPricingPage";
import GSTCalculatorPage from "./components/GSTCalculatorPage";
import EMICalculatorPage from "./components/EMICalculatorPage";
import {
  fetchCompanyProfile, saveCompanyProfile,
  fetchInvoices, saveInvoice, deleteInvoice,
  fetchServices, saveServices,
  fetchEmailTemplates, saveEmailTemplates,
  fetchAllCompanyProfiles, saveAllCompanyProfiles,
  fetchBankAccounts, saveBankAccounts,
  fetchCompanySettings, extractCompanySettings,
  migrateGlobalSettingsToFirstProfile,
} from "./utils/api";
import { getDashboardData } from "./utils/dashboardApi";
import BankAccountsCard from "./components/BankAccountsCard";
import GoogleDriveCard from "./components/GoogleDriveCard";
import ImportInvoicePage from "./components/ImportInvoicePage";
import AIInvoiceImport from "./components/AIInvoiceImport";
import DashboardPage from "./components/DashboardPage";
import PlanCard from "./components/PlanCard";
import { fetchUserPlan, activatePlan } from "./utils/plan";
import AdminPage from "./components/AdminPage";
import CreditNotePage from "./components/CreditNotePage";
import EmployeeDashboard from "./components/EmployeeDashboard";
import { fetchCreditNotes, saveCreditNote, deleteCreditNote } from "./utils/creditNotes";
import CombinedPdfModal from "./components/CombinedPdfModal";
import CustomersPage from "./components/CustomersPage";
import ProjectsPage from "./components/ProjectsPage";
import { fetchCustomers, fetchProjects, saveProject, deleteProject } from "./utils/api";
import FinancialYearsPage from "./components/FinancialYearsPage";
import CsvBulkInvoicePage from "./components/CsvBulkInvoicePage";
import FYSelector from "./components/FYSelector";
import NewFYPopup from "./components/NewFYPopup";
import { FYProvider, useFY, getCurrentFYTitle } from "./utils/financialYearContext";
// Multi-country (India + UAE) — see docs/multi-country/01-AUDIT-AND-PLAN.md
import { resolveCompanyCountry } from "./country/countries";
import CountryChip from "./components/country/CountryChip";
import BrandLogo from "./components/BrandLogo";
import MarketingSite from "./components/site/MarketingSite";
import { createUAEInvoice } from "./country/uae/uaeDocuments";
import UAEInvoicePreview from "./components/country/UAEInvoicePreview";
import { backupDocumentElement, uploadBlobToDrive, backupMetaFor, driveErrorMessage } from "./utils/googleDrive";
import { PageTopbar, Notice } from "./components/country/ui";
const UAEInvoiceWorkspace = lazy(() => import("./components/country/UAEInvoiceWorkspace"));
const UAEInvoicesPage = lazy(() => import("./components/country/UAEInvoicesPage"));
const UAEReceiptsPage = lazy(() => import("./components/country/UAEInvoicesPage").then((m) => ({ default: m.UAEReceiptsPage })));
const UAECreditNotesPage = lazy(() => import("./components/country/UAECreditNotesPage"));
const UAEDashboardPage = lazy(() => import("./components/country/UAEDashboardPage"));
const VATReportsPage = lazy(() => import("./components/country/VATReportsPage"));
const EInvoicingPage = lazy(() => import("./components/country/EInvoicingPage"));
const EWayBillPage = lazy(() => import("./components/country/EWayBillPage"));
const DeliveryDocsPage = lazy(() => import("./components/country/DeliveryDocsPage"));
import { includesLegacyUnscopedRows } from "./country/companyScope";
import { countryDefaultsPatch } from "./country/countryChange";
import { countCompanyDocuments, evaluateCountryChange, logComplianceEvent } from "./country/countryApi";
import { fetchFinancialYears, createFinancialYear, validateFYForWrite, countInvoicesInFY } from "./utils/financialYearApi";

// Lazy imports for expense management components
const EmployeesPage = lazy(() => import("./components/EmployeesPage"));
const ExpenseCategoriesPage = lazy(() => import("./components/ExpenseCategoriesPage"));
const ExpensesPage = lazy(() => import("./components/ExpensesPage"));
const ExpenseApprovalsPage = lazy(() => import("./components/ExpenseApprovalsPage"));
const ExpenseDashboardPage = lazy(() => import("./components/ExpenseDashboardPage"));
const ExpenseReportsPage = lazy(() => import("./components/ExpenseReportsPage"));

// Notification system imports
import ToastContainer from "./components/ToastNotification";
import NotificationCenter from "./components/NotificationCenter";
import { useToast } from "./hooks/useToast";
import { notificationService } from "./utils/notificationService";
import { useRealtimeDashboard } from "./hooks/useRealtimeDashboard";
import { requestPushPermission } from "./utils/pushNotifications";
import AIAssistant from "./components/AIAssistant";

function getFinancialYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1-indexed
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}/${String(startYear + 1).slice(-2)}`;
}

/**
 * Generate an invoice number using simple sequential format.
 * Format: PREFIX-NNN-YYYY/YY (e.g. DD-009-2026/27)
 */
function generateInvoiceNumber(service, drafts, activeFY = null) {
  if (!service) return defaultInvoice.invoiceNumber;

  // Count all invoices for this service prefix (across all FYs)
  const existing = drafts.filter((d) => d.serviceId === service.id);
  const next = existing.length + 1;
  const fy = getFinancialYear();
  return `${service.prefix}-${String(next).padStart(3, "0")}-${fy}`;
}
function createNewInvoice(service, drafts, invoiceType = "standard", companyProfile = {}, activeFY = null) {
  return {
    ...defaultInvoice,
    id: `INV-${Date.now()}`,
    invoiceType,
    invoiceNumber: generateInvoiceNumber(service, drafts || [], activeFY),
    serviceId: service?.id || null,
    serviceName: service?.name || null,
    financial_year_id: activeFY?.id || null,
    declaration: companyProfile.defaultDeclaration || defaultInvoice.declaration,
    buyer: { ...defaultInvoice.buyer },
    consignee: { ...defaultInvoice.consignee },
    items: defaultInvoice.items.map((item) => ({ ...item, id: `item-${crypto.randomUUID()}` })),
  };
}
function getInitials(name = "") {
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

function Sidebar({ activePage, onNavigate, onCreateInvoice, authUser, onLogout, isOpen, onClose, userPlan, companyProfiles, activeProfileId, onSwitchCompany }) {
  const isAdmin = authUser?.email === import.meta.env.VITE_ADMIN_EMAIL;
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  // Multi-country: extra compliance menu group for the active company's country (existing items unchanged)
  const sidebarCountry = resolveCompanyCountry(companyProfiles?.find(p => p.id === activeProfileId)?.profile_data);
  const complianceGroup = sidebarCountry === "AE"
    ? {
        label: "UAE VAT & Compliance",
        items: [
          { id: "vat-reports",   label: "VAT Reports",    icon: <BarChart2 size={16} /> },
          { id: "einvoicing",    label: "eInvoicing",     icon: <Send size={16} /> },
          { id: "delivery-docs", label: "Delivery Notes", icon: <FileText size={16} /> },
        ],
      }
    : {
        label: "GST Compliance",
        items: [
          { id: "eway-bills", label: "E-Way Bills", icon: <FileText size={16} /> },
        ],
      };

  // Admin-only navigation - show only Users & Plans
  const navGroups = isAdmin ? [
    {
      label: "Administration",
      items: [
        { id: "admin", label: "Users & Plans", icon: <Users size={16} /> },
      ],
    },
  ] : [
    {
      label: "Overview",
      items: [
        { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} /> },
      ],
    },
    {
      label: "Billing",
      items: [
        { id: "create",        label: "New Invoice",   icon: <FilePlus size={16} /> },
        { id: "invoices",      label: "All Invoices",  icon: <FileText size={16} /> },
        { id: "csv-import",    label: "Bulk CSV Import", icon: <FileSpreadsheet size={16} /> },
        { id: "receipts",      label: "Receipts",      icon: <Receipt size={16} /> },
        { id: "credit-notes",  label: "Credit Notes",  icon: <ReceiptText size={16} /> },
        { id: "customers",     label: "Customers",     icon: <Users size={16} /> },
        { id: "projects",      label: "Projects",      icon: <FolderOpen size={16} /> },
      ],
    },
    complianceGroup,
    {
      label: "Expenses",
      items: [
        { id: "expense-dashboard", label: "Dashboard",     icon: <BarChart2 size={16} /> },
        { id: "expenses",          label: "Expenses",      icon: <Receipt size={16} /> },
        { id: "expense-approvals", label: "Approvals",     icon: <UserCheck size={16} /> },
        { id: "expense-reports",   label: "Reports",       icon: <BarChart2 size={16} /> },
        { id: "employees",         label: "Employees",     icon: <Users size={16} /> },
        { id: "expense-categories", label: "Categories",   icon: <Tag size={16} /> },
      ],
    },
    {
      label: "Financial Years",
      items: [
        { id: "financial-years",        label: "Financial Years",    icon: <Calendar size={16} /> },
      ],
    },
    {
      label: "Manage",
      items: [
        { id: "templates", label: "Email Templates",  icon: <Mail size={16} /> },
        { id: "settings",  label: "Settings",         icon: <Settings size={16} /> },
      ],
    },
  ];

  function handleNav(e, id) {
    // Middle-click or Ctrl/Cmd+click → let the browser open in a new tab naturally
    if (e.ctrlKey || e.metaKey || e.button === 1) return;
    e.preventDefault();
    if (id === "create") { onCreateInvoice(); onClose(); return; }
    onNavigate(id); onClose();
  }

  const planId = userPlan?.planId || "starter";
  const planName = planId === "starter" ? "Starter" : planId === "growth" ? "Growth" : "Pro";
  const planColor = planId === "starter" ? "#818cf8" : planId === "growth" ? "#38bdf8" : "#a78bfa";
  const isTrialExpired = userPlan?.status === "trial" && userPlan?.expiresAt && new Date(userPlan.expiresAt) < new Date();
  const daysLeft = userPlan?.expiresAt ? Math.max(0, Math.ceil((new Date(userPlan.expiresAt) - new Date()) / (1000 * 60 * 60 * 24))) : null;

  const activeCompany = companyProfiles?.find(p => p.id === activeProfileId);
  const companyName = activeCompany?.profile_data?.name || "My Company";
  const companyLogo = activeCompany?.profile_data?.logo || "";
  const companyInitials = companyName.slice(0, 2).toUpperCase();

  function getInitialsColor(name = "") {
    const colors = ["#6366f1","#0ea5e9","#10b981","#f59e0b","#ef4444","#8b5cf6","#ec4899"];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }

  // Renders either a logo image or a colored initials badge
  function CompanyAvatar({ logo, name, className = "ws-avatar", style = {} }) {
    const initials = name.slice(0, 2).toUpperCase();
    if (logo) {
      return (
        <img
          src={logo}
          alt={name}
          className={className + " ws-avatar-img"}
          style={style}
          onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.nextSibling.style.display = "flex"; }}
        />
      );
    }
    return (
      <div className={className} style={{ background: getInitialsColor(name), ...style }}>
        {initials}
      </div>
    );
  }

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? "open" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>

        {/* Brand */}
        <div className="sidebar-brand">
          <div className="brand-logo">
            <BrandLogo variant="light" height={30} style={{ maxWidth: "100%" }} />
          </div>
        </div>

        {/* Company switcher — custom dropdown (hide for admin) */}
        {!isAdmin && companyProfiles && companyProfiles.length > 0 && (
          <div className="sidebar-workspace">
            <div className="workspace-label">Workspace</div>
            <div className="ws-dropdown">
              <button
                type="button"
                className={`ws-trigger ${workspaceOpen ? "open" : ""}`}
                onClick={() => setWorkspaceOpen(o => !o)}
              >
                <CompanyAvatar logo={companyLogo} name={companyName} />
                <span className="ws-name" style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.25 }}>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{companyName}</span>
                  <CountryChip profile={activeCompany?.profile_data} size={12} dark
                    style={{ fontSize: "0.66rem", opacity: 0.8, fontWeight: 500, whiteSpace: "nowrap", marginTop: 2 }} />
                </span>
                <ChevronDown size={13} className={`ws-chevron ${workspaceOpen ? "rotated" : ""}`} />
              </button>

              {workspaceOpen && (
                <>
                  <div className="ws-backdrop" onClick={() => setWorkspaceOpen(false)} />
                  <div className="ws-menu">
                    <div className="ws-menu-label">Switch workspace</div>
                    {companyProfiles.map((p) => {
                      const name = p.profile_data?.name || "Unnamed";
                      const logo = p.profile_data?.logo || "";
                      const isActive = p.id === activeProfileId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`ws-option ${isActive ? "active" : ""}`}
                          onClick={() => { onSwitchCompany(p.id); setWorkspaceOpen(false); }}
                        >
                          <CompanyAvatar logo={logo} name={name} className="ws-option-avatar" />
                          <span className="ws-option-name" style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.25 }}>
                            <span>{name}</span>
                            <CountryChip profile={p.profile_data} size={12} dark
                              style={{ fontSize: "0.66rem", opacity: 0.8, fontWeight: 500, marginTop: 2 }} />
                          </span>
                          {isActive && (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="ws-option-check">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="sidebar-nav">
          {navGroups.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => (
                <a
                  key={item.id}
                  href={PAGE_ROUTES[item.id] || "#"}
                  className={`nav-item ${activePage === item.id ? "active" : ""}`}
                  onClick={(e) => handleNav(e, item.id)}
                >
                  <span className="nav-item-icon">{item.icon}</span>
                  <span className="nav-item-label">{item.label}</span>
                  {item.id === "create" && <span className="nav-item-badge">+</span>}
                </a>
              ))}
            </div>
          ))}
        </nav>

        {/* Plan pill (hide for admin) */}
        {!isAdmin && (
        <div className="sidebar-plan">
          <a
            href={PAGE_ROUTES["settings"]}
            className="plan-pill"
            onClick={(e) => { e.preventDefault(); onNavigate("settings"); onClose(); }}
          >
            <div className="plan-pill-dot" style={{ background: planColor }} />
            <span className="plan-pill-name" style={{ color: planColor }}>{planName}</span>
            {isTrialExpired ? (
              <span className="plan-pill-badge expired">Expired</span>
            ) : userPlan?.status === "trial" && daysLeft !== null ? (
              <span className="plan-pill-badge trial">{daysLeft}d left</span>
            ) : userPlan?.status === "active" ? (
              <span className="plan-pill-badge active">Active</span>
            ) : null}
          </a>
        </div>
        )}

        {/* User footer */}
        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{getInitials(authUser.name)}</div>
            <div className="user-info">
              <div className="user-name">{authUser.name}</div>
              <div className="user-role">{authUser.email}</div>
            </div>
            <button className="logout-btn" onClick={onLogout} title="Logout" type="button">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function Topbar({ title, subtitle, actions, onMenuToggle, showFYSelector = false, showNotifications = false, authUser, companyId }) {
  const [notificationOpen, setNotificationOpen] = useState(false);
  
  return (
    <div className="topbar">
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
        {onMenuToggle && (
          <button className="mobile-menu-btn" type="button" onClick={onMenuToggle} aria-label="Open menu">
            <Menu size={18} />
          </button>
        )}
        <div className="topbar-left-block">
          <div className="topbar-title">{title}</div>
          {subtitle && <div className="topbar-subtitle">{subtitle}</div>}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {showFYSelector && <FYSelector />}
        {showNotifications && authUser && companyId && (
          <NotificationCenter
            authUser={authUser}
            companyId={companyId}
            isOpen={notificationOpen}
            onClose={() => setNotificationOpen(false)}
            onToggle={() => setNotificationOpen(!notificationOpen)}
          />
        )}
        {actions && <div className="topbar-actions">{actions}</div>}
      </div>
    </div>
  );
}

// ── Chart helpers ─────────────────────────────────────────────────────────────
const CHART_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

function ChartCard({ title, subtitle, children, style }) {
  return (
    <div className="chart-card" style={style}>
      <div className="chart-card-header">
        <div className="chart-card-title">{title}</div>
        {subtitle && <div className="chart-card-sub">{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}
function CustomBarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color }}>
          {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(p.value)}
        </div>
      ))}
    </div>
  );
}
function CustomPieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0];
  return (
    <div className="chart-tooltip">
      <span style={{ fontWeight: 700 }}>{name}</span>: {value}
    </div>
  );
}

function DashboardSkeleton({ onMenuToggle }) {
  return (
    <>
      <Topbar title="Dashboard" subtitle="Loading metrics…" onMenuToggle={onMenuToggle} />
      <div className="page-body dash-enhanced-body">
        <div className="dash-kpi-grid">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="dash-kpi-card" style={{ minHeight: 140 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                <div className="skeleton" style={{ width: 38, height: 38, borderRadius: 11 }} />
                <div className="skeleton" style={{ width: 60, height: 18, borderRadius: 10 }} />
              </div>
              <div className="skeleton" style={{ width: 90, height: 12, borderRadius: 6, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: 130, height: 28, borderRadius: 6, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: 100, height: 10, borderRadius: 5 }} />
            </div>
          ))}
        </div>
        <div className="dash-main-grid">
          <div className="dash-chart-card dash-span-2">
            <div className="skeleton" style={{ width: 150, height: 14, borderRadius: 6, marginBottom: 16 }} />
            <div className="skeleton" style={{ width: "100%", height: 240, borderRadius: 10 }} />
          </div>
          <div className="dash-chart-card">
            <div className="skeleton" style={{ width: 120, height: 14, borderRadius: 6, marginBottom: 16 }} />
            <div className="skeleton" style={{ width: "100%", height: 240, borderRadius: 10 }} />
          </div>
        </div>
      </div>
    </>
  );
}

function ReceiptsPage({ drafts, companyProfile, onMenuToggle, onSaveInvoice }) {
  const [search, setSearch] = useState("");
  const [receiptInvoice, setReceiptInvoice] = useState(null);
  const [editInvoice, setEditInvoice] = useState(null);   // invoice being edited
  const [editFields, setEditFields] = useState({});        // staged edits
  const [saving, setSaving] = useState(false);

  const paidInvoices = drafts.filter(d => (d.paymentStatus || "").toLowerCase() === "paid");

  const filtered = paidInvoices.filter(d => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [d.invoiceNumber, d.buyer?.companyName, d.buyer?.customerName, d.invoiceDate, d.serviceName]
      .filter(Boolean).join(" ").toLowerCase().includes(q);
  });

  function openEdit(draft) {
    setEditInvoice(draft);
    setEditFields({
      paymentMode:  draft.paymentMode  || "",
      paymentDate:  draft.paymentDate  || draft.invoiceDate || "",
      paymentNotes: draft.paymentNotes || "",
    });
  }

  async function handleSaveEdit() {
    if (!editInvoice) return;
    setSaving(true);
    try {
      await onSaveInvoice({ ...editInvoice, ...editFields });
      setEditInvoice(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Topbar title="Receipts" subtitle={`${paidInvoices.length} paid invoice${paidInvoices.length !== 1 ? "s" : ""}`} onMenuToggle={onMenuToggle} />
      <div className="page-body">
        <div className="table-card">
          <div className="table-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="table-card-title">Receipts</span>
              <span className="table-card-count">{filtered.length}</span>
            </div>
            <div className="dashboard-toolbar">
              <div className="search-wrap dashboard-toolbar-search">
                <span className="search-icon"><Search size={14} /></span>
                <input className="search-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by invoice, buyer…" />
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🧾</div>
              <h3>No receipts yet</h3>
              <p>Receipts appear here for all invoices marked as Paid.</p>
            </div>
          ) : (
            <div className="table-scroll-wrapper">
              <table className="invoice-list-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Service</th>
                    <th>Buyer</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Payment Mode</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(draft => {
                    const totals = calculateInvoiceTotals(draft);
                    const cur = draft.currency || "INR";
                    return (
                      <tr key={draft.id}>
                        <td><span className="invoice-number-cell">{draft.invoiceNumber || "—"}</span></td>
                        <td>
                          {draft.serviceName
                            ? <span className="status-badge saved" style={{ background: "var(--surface3)", color: "var(--text)", fontSize: "0.7rem" }}>{draft.serviceName}</span>
                            : <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>—</span>}
                        </td>
                        <td><span className="buyer-cell" title={draft.buyer?.customerName || draft.buyer?.companyName}>{draft.buyer?.customerName || draft.buyer?.companyName || "—"}</span></td>
                        <td style={{ fontSize: "0.8rem" }}>{draft.invoiceDate || "—"}</td>
                        <td><span className="amount-cell" style={{ color: "#16a34a", fontWeight: 700 }}>{formatMoney(totals.totalInr, cur)}</span></td>
                        <td>
                          {draft.paymentMode
                            ? <span className="status-badge saved" style={{ background: "#dbeafe", color: "#2563eb", fontSize: "0.7rem" }}>{draft.paymentMode}</span>
                            : <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>—</span>}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button className="table-icon-btn" title="View Receipt" type="button" onClick={() => setReceiptInvoice(draft)}>
                              <Receipt size={15} />
                            </button>
                            <button className="table-icon-btn table-icon-btn--copy" title="Edit Receipt" type="button" onClick={() => openEdit(draft)}>
                              <Activity size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* View Receipt */}
      {receiptInvoice && (
        <ReceiptModal invoice={receiptInvoice} companyProfile={companyProfile} onClose={() => setReceiptInvoice(null)} />
      )}

      {/* Edit Receipt Modal */}
      {editInvoice && (
        <div className="modal-overlay" onClick={() => setEditInvoice(null)}>
          <div className="modal-container" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">Edit Receipt</div>
                <div className="modal-subtitle">{editInvoice.invoiceNumber}</div>
              </div>
              <button className="modal-close" type="button" onClick={() => setEditInvoice(null)}>✕</button>
            </div>

            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Payment Mode */}
              <div>
                <label className="field-label">Payment Mode</label>
                <select
                  className="field-input"
                  value={editFields.paymentMode}
                  onChange={e => setEditFields(f => ({ ...f, paymentMode: e.target.value }))}
                >
                  <option value="">— Select —</option>
                  {["Cash", "Bank Transfer", "UPI", "Cheque", "Credit Card", "Debit Card", "NEFT", "RTGS", "IMPS", "Other"].map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Payment Date */}
              <div>
                <label className="field-label">Payment Date</label>
                <input
                  type="date"
                  className="field-input"
                  value={editFields.paymentDate}
                  onChange={e => setEditFields(f => ({ ...f, paymentDate: e.target.value }))}
                />
              </div>

              {/* Notes */}
              <div>
                <label className="field-label">Payment Notes <span style={{ color: "var(--muted)", fontWeight: 400 }}>(optional)</span></label>
                <textarea
                  className="field-input"
                  rows={3}
                  style={{ resize: "vertical", minHeight: 72 }}
                  placeholder="e.g. UTR number, cheque number, reference…"
                  value={editFields.paymentNotes}
                  onChange={e => setEditFields(f => ({ ...f, paymentNotes: e.target.value }))}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="secondary-button" type="button" onClick={() => setEditInvoice(null)}>Cancel</button>
              <button className="primary-button" type="button" disabled={saving} onClick={handleSaveEdit}>
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function InvoicesPage({ drafts, services, creditNotes, searchValue, onSearchChange, onCreateInvoice, onOpenDraft, onDeleteDraft, onBulkDeleteDrafts, onWhatsApp, onCopyInvoice, onMenuToggle, companyProfile, bankAccounts, customers }) {
  const [serviceFilter, setServiceFilter] = useState("all");
  const [taxTypeFilter, setTaxTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // ── Bulk selection state ──────────────────────────────────────────────────
  const [bulkMode, setBulkMode] = useState(false);   // toggled by "Bulk Actions" button
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [zipLoading, setZipLoading] = useState(false);
  const [zipProgress, setZipProgress] = useState({ done: 0, total: 0 });
  const [bulkDeleting, setBulkDeleting] = useState(false);

  async function handleBulkDelete() {
    const ids = filteredDrafts.filter(d => selectedIds.has(d.id)).map(d => d.id);
    setBulkDeleting(true);
    try {
      if (await onBulkDeleteDrafts(ids)) exitBulkMode();
    } finally {
      setBulkDeleting(false);
    }
  }

  function exitBulkMode() {
    setBulkMode(false);
    setSelectedIds(new Set());
  }

  // Sticky scrollbar refs
  const tableWrapperRef = useRef(null);
  const stickyScrollRef = useRef(null);
  const stickyScrollContentRef = useRef(null);

  const filteredDrafts = drafts.filter((draft) => {
    const query = searchValue.trim().toLowerCase();
    const matchesSearch = !query || [
      draft.invoiceNumber, draft.buyer?.companyName, draft.buyer?.customerName,
      draft.invoiceDate, draft.serviceName, draft.poNumber, draft.placeOfSupply, draft.buyer?.country,
    ].filter(Boolean).join(" ").toLowerCase().includes(query);
    const matchesService = serviceFilter === "all" || (serviceFilter === "none" ? !draft.serviceId : String(draft.serviceId) === String(serviceFilter));
    const effectiveTaxType = draft.taxType || (draft.taxMode === "intra" ? "INTRA_STATE" : draft.taxMode === "inter" ? "INTER_STATE" : "");
    const matchesTaxType = taxTypeFilter === "all" || effectiveTaxType === taxTypeFilter;
    const matchesStatus = statusFilter === "all" || (draft.paymentStatus || "Unpaid") === statusFilter;
    const matchesType = typeFilter === "all" || (draft.invoiceType || "standard") === typeFilter;
    const buyerName = (draft.buyer?.customerName || draft.buyer?.companyName || "").trim();
    const matchesCustomer = customerFilter === "all" || buyerName === customerFilter;
    return matchesSearch && matchesService && matchesTaxType && matchesStatus && matchesType && matchesCustomer;
  }).sort((a, b) => {
    // Primary sort: invoice date (stable — editing never changes the date)
    const da = a.invoiceDate || "";
    const db = b.invoiceDate || "";
    const dateCmp = sortOrder === "asc" ? da.localeCompare(db) : db.localeCompare(da);
    if (dateCmp !== 0) return dateCmp;

    // Secondary sort: numeric sequence extracted from invoice number
    // Handles formats like DD-021-2026/27, SS-002-2026/27, DD-FY26-27/0001, 9762162
    const extractSeq = (num) => {
      if (!num) return 0;
      // Pure numeric invoice number (e.g. "9762162") → use full value
      if (/^\d+$/.test(num)) return parseInt(num, 10);
      // PREFIX-NNN-YYYY/YY → capture the NNN part (last number before year suffix)
      const m = num.match(/[^\d](\d{1,6})(?:[\/\-]\d{2,4}[\/\-]?\d{0,4})?$/);
      return m ? parseInt(m[1], 10) : 0;
    };
    const seqA = extractSeq(a.invoiceNumber);
    const seqB = extractSeq(b.invoiceNumber);
    if (seqA !== seqB) return sortOrder === "asc" ? seqA - seqB : seqB - seqA;

    // Tertiary: creation time as final tiebreaker (never changes on edit)
    const ca = a._rowId || a.id || "";
    const cb = b._rowId || b.id || "";
    return sortOrder === "asc" ? ca.localeCompare(cb) : cb.localeCompare(ca);
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredDrafts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedDrafts = filteredDrafts.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [serviceFilter, taxTypeFilter, statusFilter, typeFilter, customerFilter, searchValue]);

  // Sync sticky scrollbar with table scroll
  // Fixed-position sticky scrollbar — always visible at bottom of viewport
  useEffect(() => {
    const tableWrapper = tableWrapperRef.current;
    const stickyScroll = stickyScrollRef.current;
    const stickyContent = stickyScrollContentRef.current;

    if (!tableWrapper || !stickyScroll || !stickyContent) return;

    let ticking = false;

    // Align the fixed bar to sit exactly under the table wrapper
    const reposition = () => {
      const rect = tableWrapper.getBoundingClientRect();
      stickyScroll.style.left   = `${rect.left}px`;
      stickyScroll.style.width  = `${rect.width}px`;
      stickyContent.style.width = `${tableWrapper.scrollWidth}px`;

      // Only show when table overflows horizontally
      const overflows = tableWrapper.scrollWidth > tableWrapper.clientWidth;
      stickyScroll.style.display = overflows ? "block" : "none";
    };

    reposition();

    // Two-way scroll sync — guard against infinite loop
    let syncingFromTable   = false;
    let syncingFromSticky  = false;

    const onTableScroll = () => {
      if (syncingFromSticky) return;
      syncingFromTable = true;
      stickyScroll.scrollLeft = tableWrapper.scrollLeft;
      syncingFromTable = false;
    };
    const onStickyScroll = () => {
      if (syncingFromTable) return;
      syncingFromSticky = true;
      tableWrapper.scrollLeft = stickyScroll.scrollLeft;
      syncingFromSticky = false;
    };

    // Reposition on scroll/resize (throttled with rAF)
    const onViewportChange = () => {
      if (!ticking) {
        requestAnimationFrame(() => { reposition(); ticking = false; });
        ticking = true;
      }
    };

    tableWrapper.addEventListener("scroll", onTableScroll);
    stickyScroll.addEventListener("scroll", onStickyScroll);
    window.addEventListener("scroll", onViewportChange, true);
    window.addEventListener("resize", onViewportChange);

    return () => {
      tableWrapper.removeEventListener("scroll", onTableScroll);
      stickyScroll.removeEventListener("scroll", onStickyScroll);
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
    };
  }, [filteredDrafts]);

  // Build unique sorted buyer list from all drafts for the customer filter dropdown
  const uniqueBuyers = Array.from(
    new Set(
      drafts
        .map(d => (d.buyer?.customerName || d.buyer?.companyName || "").trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  function exportCsv(rows, filename) {
    const headers = [
      "Invoice #",
      "Invoice Date",
      "Service",
      "Buyer Name",
      "Buyer Company",
      "Buyer GST",
      "PO Number",
      "Place of Supply",
      "Tax Type",
      "GST Rate (%)",
      "Currency",
      // Amounts — always in the invoice's own currency
      "Subtotal",
      "Total Discount",
      "Taxable Amount",
      "CGST",
      "SGST",
      "IGST",
      "Total Tax",
      "Additional Charges",
      "Round Off",
      "Grand Total",
      // Payment
      "Payment Status",
      "Payment Mode",
      "Payment Terms",
      // Credit Note
      "Credit Note #",
      "Credit Deducted",
      "Net Payable",
    ];

    const lines = rows.map((d) => {
      const totals = calculateInvoiceTotals(d);
      const code = d.currency || "INR";

      // Convert an INR amount to the invoice's native currency
      const toNative = (inrAmt) =>
        code === "INR" ? inrAmt : convertInrToCurrency(inrAmt, code);

      const nativeTotal  = totals.total ?? totals.totalInr;
      const linkedCN     = (creditNotes || []).find(cn => cn.linkedInvoiceId === d.id && cn.status === "Applied");
      const deductedInr  = linkedCN ? (linkedCN.applications || []).reduce((s, a) => s + Number(a.appliedAmount || 0), 0) : 0;
      const deducted     = toNative(deductedInr);
      const net          = Math.max(0, nativeTotal - deducted);

      const taxTypeLabel =
        totals.taxType === "INTRA_STATE" ? "Intra-State (CGST + SGST)" :
        totals.taxType === "INTER_STATE" ? "Inter-State (IGST)" :
        d.taxType || "";

      return [
        d.invoiceNumber || "",
        d.invoiceDate || "",
        d.serviceName || "",
        d.buyer?.customerName || "",
        d.buyer?.companyName || "",
        d.buyer?.gstin || "",
        d.poNumber || "",
        d.placeOfSupply ? `${d.placeOfSupply}${d.placeOfSupplyCode ? ` (${d.placeOfSupplyCode})` : ""}` : "",
        taxTypeLabel,
        d.gstRate || "0",
        code,
        // Amounts in native currency
        toNative(totals.subtotalInr).toFixed(2),
        toNative(totals.totalDiscount).toFixed(2),
        toNative(totals.taxableTotal).toFixed(2),
        toNative(totals.cgstInr).toFixed(2),
        toNative(totals.sgstInr).toFixed(2),
        toNative(totals.igstInr).toFixed(2),
        toNative(totals.gstValueInr).toFixed(2),
        toNative(totals.additionalCharges).toFixed(2),
        toNative(totals.roundOff).toFixed(2),
        nativeTotal.toFixed(2),
        // Payment
        d.paymentStatus || "Unpaid",
        d.paymentMode || "",
        d.paymentTerms || "",
        // Credit Note
        linkedCN?.creditNoteNumber || "",
        deducted ? deducted.toFixed(2) : "0.00",
        deducted ? net.toFixed(2) : nativeTotal.toFixed(2),
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",");
    });

    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  // ── Selection helpers ─────────────────────────────────────────────────────
  const allPageIds   = paginatedDrafts.map(d => d.id);
  const allFilterIds = filteredDrafts.map(d => d.id);

  const pageAllSelected = allPageIds.length > 0 && allPageIds.every(id => selectedIds.has(id));
  const pageIndeterminate = !pageAllSelected && allPageIds.some(id => selectedIds.has(id));

  function toggleRow(id) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function togglePageAll(checked) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      allPageIds.forEach(id => checked ? next.add(id) : next.delete(id));
      return next;
    });
  }

  function selectAllFiltered() {
    setSelectedIds(new Set(allFilterIds));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  // ── Bulk PDF → ZIP download ────────────────────────────────────────────────
  async function handleDownloadZip() {
    const JSZip = (await import("jszip")).default;
    const invoicesToExport = filteredDrafts.filter(d => selectedIds.has(d.id));
    if (!invoicesToExport.length) return;

    setZipLoading(true);
    setZipProgress({ done: 0, total: invoicesToExport.length });

    const company = (companyProfile?.name || "").trim().replace(/[^a-zA-Z0-9\s\-_]/g, "").replace(/\s+/g, "_");
    const zip = new JSZip();

    // One persistent host — reused across all invoices, never recreated
    const host = document.createElement("div");
    Object.assign(host.style, {
      position: "fixed", top: "0", left: "0",
      width: "794px", opacity: "0",
      pointerEvents: "none", zIndex: "-9999",
      background: "#ffffff", overflow: "visible",
    });
    document.body.appendChild(host);
    const hostRoot = ReactDOM_createRoot(host);

    try {
      for (let i = 0; i < invoicesToExport.length; i++) {
        const invoice = invoicesToExport[i];
        const fakeRef = { current: null };

        // flushSync: synchronous render — ref is set before next line, no polling
        flushSync(() => {
          hostRoot.render(
            <InvoicePreview
              invoice={invoice}
              companyProfile={companyProfile || {}}
              bankAccounts={bankAccounts || []}
              invoiceRef={fakeRef}
              staticMode={true}
            />
          );
        });

        const el = fakeRef.current;
        if (!el) continue;

        // Wait only for images that haven't loaded yet (logo, QR, signature)
        const imgs = Array.from(el.querySelectorAll("img"));
        const pending = imgs.filter(img => !img.complete);
        if (pending.length) {
          await Promise.all(
            pending.map(img => new Promise(res => { img.onload = res; img.onerror = res; }))
          );
        }

        // Optimized capture: scale 1.5, JPEG 0.83, FAST compression, no extra delays
        const { blob } = await buildInvoicePdfFast(el);

        const invoiceNum = (invoice.invoiceNumber || `invoice-${i + 1}`).replace(/[/\\:*?"<>|]/g, "-");
        const fileName = company ? `${invoiceNum}_${company}.pdf` : `${invoiceNum}.pdf`;
        zip.file(fileName, blob);

        setZipProgress({ done: i + 1, total: invoicesToExport.length });

        // Yield once per invoice so React can repaint the progress counter
        await new Promise(r => setTimeout(r, 0));
      }

      // PDFs are JPEG-based — already compressed. STORE avoids wasting CPU on DEFLATE.
      const zipBlob = await zip.generateAsync({ type: "blob", compression: "STORE" });

      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoices-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

    } finally {
      try { hostRoot.unmount(); } catch {}
      try { document.body.removeChild(host); } catch {}
      setZipLoading(false);
      setZipProgress({ done: 0, total: 0 });
    }
  }

  return (
    <>
      <Topbar title="All Invoices" subtitle="Browse and manage your invoices" onMenuToggle={onMenuToggle}
        actions={<button className="primary-button" type="button" onClick={onCreateInvoice}><Plus size={15} /> New Invoice</button>} />
      <div className="page-body">
        <div className="table-card">
          <div className="table-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="table-card-title">All Invoices</span>
              <span className="table-card-count">{filteredDrafts.length}</span>
            </div>

            {/* ── Filter bar ── */}
            <div className="inv-filter-bar">

              {/* Dropdowns group */}
              <div className="inv-filter-selects">
                {services.length > 0 && (
                  <div className={`inv-filter-pill${serviceFilter !== "all" ? " inv-filter-pill--active" : ""}`}>
                    <select value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}>
                      <option value="all">All services</option>
                      <option value="none">No service</option>
                      {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <ChevronDown size={13} className="inv-filter-chevron" />
                  </div>
                )}

                {uniqueBuyers.length > 0 && (
                  <div className={`inv-filter-pill${customerFilter !== "all" ? " inv-filter-pill--active" : ""}`}>
                    <select value={customerFilter} onChange={e => setCustomerFilter(e.target.value)}>
                      <option value="all">All customers</option>
                      {uniqueBuyers.map(name => <option key={name} value={name}>{name}</option>)}
                    </select>
                    <ChevronDown size={13} className="inv-filter-chevron" />
                  </div>
                )}

                <div className={`inv-filter-pill${taxTypeFilter !== "all" ? " inv-filter-pill--active" : ""}`}>
                  <select value={taxTypeFilter} onChange={e => setTaxTypeFilter(e.target.value)}>
                    <option value="all">All tax types</option>
                    <option value="INTRA_STATE">Intra-State (CGST+SGST)</option>
                    <option value="INTER_STATE">Inter-State (IGST)</option>
                  </select>
                  <ChevronDown size={13} className="inv-filter-chevron" />
                </div>

                <div className={`inv-filter-pill${typeFilter !== "all" ? " inv-filter-pill--active" : ""}`}>
                  <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                    <option value="all">All types</option>
                    <option value="standard">General</option>
                    <option value="po">PO</option>
                  </select>
                  <ChevronDown size={13} className="inv-filter-chevron" />
                </div>

                <div className={`inv-filter-pill${statusFilter !== "all" ? " inv-filter-pill--active" : ""}`}>
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                    <option value="all">All statuses</option>
                    <option value="Paid">Paid</option>
                    <option value="Unpaid">Unpaid</option>
                    <option value="Partial">Partial</option>
                  </select>
                  <ChevronDown size={13} className="inv-filter-chevron" />
                </div>

                <div className="inv-filter-pill inv-filter-pill--sort">
                  <select value={sortOrder} onChange={e => setSortOrder(e.target.value)}>
                    <option value="desc">Newest first</option>
                    <option value="asc">Oldest first</option>
                  </select>
                  <ChevronDown size={13} className="inv-filter-chevron" />
                </div>
              </div>

              {/* Search + action buttons */}
              <div className="inv-filter-right">
                <div className="inv-filter-search">
                  <Search size={14} className="inv-filter-search-icon" />
                  <input
                    className="inv-filter-search-input"
                    value={searchValue}
                    onChange={e => onSearchChange(e.target.value)}
                    placeholder="Search invoices, PO…"
                  />
                  {searchValue && (
                    <button type="button" className="inv-filter-search-clear" onClick={() => onSearchChange("")} aria-label="Clear search">✕</button>
                  )}
                </div>

                {filteredDrafts.length > 0 && (
                  <button
                    className="inv-action-btn"
                    type="button"
                    title="Export CSV"
                    onClick={() => {
                      const label = serviceFilter === "all" ? "all-invoices" : serviceFilter === "none" ? "no-service" : (services.find(s => s.id === serviceFilter)?.name || "filtered");
                      exportCsv(filteredDrafts, `invoices-${label}.csv`);
                    }}
                  >
                    <Download size={14} /> <span>Export CSV</span>
                  </button>
                )}

                {filteredDrafts.length > 0 && (
                  <button
                    type="button"
                    className={`inv-action-btn${bulkMode ? " inv-action-btn--active" : ""}`}
                    onClick={() => bulkMode ? exitBulkMode() : setBulkMode(true)}
                  >
                    <CheckCircle size={14} /> <span>{bulkMode ? "Cancel" : "Bulk Actions"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bulk selection action bar — shown only in bulk mode */}
          {bulkMode && (
            <div style={{
              display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
              background: "linear-gradient(90deg, #eff6ff 0%, #f0f9ff 100%)",
              borderBottom: "2px solid #bfdbfe",
              padding: "10px 16px",
            }}>
              {/* Selection count badge */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {selectedIds.size === 0 ? (
                  <span style={{ fontSize: "0.82rem", color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: "1rem" }}>☑</span>
                    Click rows or checkboxes to select invoices
                  </span>
                ) : (
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    background: "#2563eb", color: "#fff",
                    borderRadius: 20, padding: "3px 12px 3px 8px",
                    fontSize: "0.82rem", fontWeight: 700,
                  }}>
                    <span style={{
                      background: "#fff", color: "#2563eb",
                      borderRadius: "50%", width: 20, height: 20,
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      fontSize: "0.78rem", fontWeight: 800,
                    }}>{selectedIds.size}</span>
                    invoice{selectedIds.size !== 1 ? "s" : ""} selected
                  </span>
                )}
              </div>

              {/* Select all filtered */}
              {selectedIds.size > 0 && selectedIds.size < filteredDrafts.length && (
                <button
                  type="button"
                  style={{
                    fontSize: "0.8rem", color: "#2563eb", background: "none",
                    border: "1px solid #bfdbfe", borderRadius: 6,
                    cursor: "pointer", padding: "3px 10px", fontWeight: 500,
                  }}
                  onClick={selectAllFiltered}
                >
                  Select all {filteredDrafts.length}
                </button>
              )}

              {/* Deselect all */}
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  style={{
                    fontSize: "0.8rem", color: "#64748b", background: "none",
                    border: "1px solid #e2e8f0", borderRadius: 6,
                    cursor: "pointer", padding: "3px 10px",
                  }}
                  onClick={() => setSelectedIds(new Set())}
                  disabled={zipLoading || bulkDeleting}
                >
                  Deselect all
                </button>
              )}

              {/* Delete button — pushed to the right */}
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  disabled={zipLoading || bulkDeleting}
                  style={{
                    marginLeft: "auto", display: "flex", alignItems: "center", gap: 7,
                    background: "#fff", color: "#dc2626",
                    border: "1px solid #fecaca", borderRadius: 8,
                    padding: "7px 14px", fontSize: "0.85rem", fontWeight: 600,
                    cursor: zipLoading || bulkDeleting ? "not-allowed" : "pointer",
                    opacity: zipLoading || bulkDeleting ? 0.6 : 1,
                  }}
                  onClick={handleBulkDelete}
                >
                  <Trash2 size={14} />
                  {bulkDeleting ? "Deleting…" : `Delete (${selectedIds.size})`}
                </button>
              )}

              {/* Download button */}
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  className="primary-button"
                  disabled={zipLoading || bulkDeleting}
                  style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 160 }}
                  onClick={handleDownloadZip}
                >
                  <Download size={14} />
                  {zipLoading ? (
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{
                        width: 14, height: 14, border: "2px solid #ffffff44",
                        borderTopColor: "#fff", borderRadius: "50%",
                        display: "inline-block", animation: "spin 0.8s linear infinite",
                      }} />
                      {zipProgress.done}/{zipProgress.total}
                    </span>
                  ) : `Download ZIP (${selectedIds.size})`}
                </button>
              )}
            </div>
          )}

          {filteredDrafts.length ? (
            <>
              <div className="table-scroll-wrapper" ref={tableWrapperRef}>
                <table className="invoice-list-table">
                  <thead><tr>
                    {bulkMode && (
                      <th style={{ width: 44, textAlign: "center", background: "#f8fafc" }}>
                        <label style={{ display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: "4px" }}>
                          <input
                            type="checkbox"
                            aria-label="Select all on this page"
                            checked={pageAllSelected}
                            ref={el => { if (el) el.indeterminate = pageIndeterminate; }}
                            onChange={e => togglePageAll(e.target.checked)}
                            style={{ width: 16, height: 16, cursor: "pointer", accentColor: "#2563eb" }}
                          />
                        </label>
                      </th>
                    )}
                    <th>Invoice #</th><th>Service</th><th>Buyer</th><th>Date</th><th>Tax Type</th><th>Amount</th><th>Credit Note</th><th>Net Amount</th><th>Payment Status</th><th>Actions</th>
                  </tr></thead>
                  <tbody>
                    {paginatedDrafts.map((draft) => {
                    const totals = calculateInvoiceTotals(draft);
                    const cur = draft.currency || "INR";
                    const linkedCN = (creditNotes || []).find(cn => cn.linkedInvoiceId === draft.id && cn.status === "Applied");
                    const deductedInr = linkedCN
                      ? (linkedCN.applications || []).reduce((s, a) => s + Number(a.appliedAmount || 0), 0)
                      : 0;
                    const netInr = Math.max(0, totals.totalInr - deductedInr);
                    return (
                      <tr
                        key={draft.id}
                        onClick={bulkMode ? () => toggleRow(draft.id) : undefined}
                        className={bulkMode
                          ? selectedIds.has(draft.id) ? "bulk-row bulk-row-selected" : "bulk-row"
                          : ""}
                      >
                        {bulkMode && (
                          <td style={{ textAlign: "center", width: 44 }}
                            onClick={e => e.stopPropagation()}
                          >
                            <label style={{ display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: "6px" }}>
                              <input
                                type="checkbox"
                                aria-label={`Select invoice ${draft.invoiceNumber || draft.id}`}
                                checked={selectedIds.has(draft.id)}
                                onChange={() => toggleRow(draft.id)}
                                style={{ width: 16, height: 16, cursor: "pointer", accentColor: "#2563eb" }}
                              />
                            </label>
                          </td>
                        )}
                        <td>
                          <span className="invoice-number-cell" title={draft.invoiceNumber}>{draft.invoiceNumber || "-"}</span>
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                            {draft.serviceName ? (
                              <span className="status-badge saved" style={{ background: "var(--surface3)", color: "var(--text)", fontSize: "0.7rem" }}>
                                {draft.serviceName}
                              </span>
                            ) : (
                              <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>-</span>
                            )}
                            {draft.invoiceType === "milestone" && (
                              <span className="status-badge saved" style={{ background: "#dbeafe", color: "#2563eb", fontSize: "0.65rem", padding: "2px 6px" }} title={`Project: ${draft.projectName || "Unknown"}`}>
                                <CheckCircle size={9} />Milestone
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="buyer-cell" title={draft.buyer?.customerName || draft.buyer?.companyName || "-"}>
                            {draft.buyer?.customerName || draft.buyer?.companyName || "-"}
                          </span>
                        </td>
                        <td style={{ fontSize: "0.8rem" }}>{draft.invoiceDate || "-"}</td>
                        <td>
                          {draft.taxType === "INTRA_STATE" && (
                            <span className="status-badge saved" style={{ background: "#dcfce7", color: "#16a34a", fontSize: "0.7rem" }}>Intra</span>
                          )}
                          {draft.taxType === "INTER_STATE" && (
                            <span className="status-badge saved" style={{ background: "#dbeafe", color: "#2563eb", fontSize: "0.7rem" }}>Inter</span>
                          )}
                          {draft.taxType === "EXPORT" && (
                            <span className="status-badge saved" style={{ background: "#fef3c7", color: "#d97706", fontSize: "0.7rem" }}>Export</span>
                          )}
                          {!draft.taxType && <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>-</span>}
                        </td>
                        <td>
                          <span className="amount-cell" title={`${formatMoney(totals.totalInr, cur)}`}>
                            {formatMoney(totals.totalInr, cur)}
                          </span>
                        </td>
                        <td>
                          {linkedCN ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 1, alignItems: "flex-start" }}>
                              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#dc2626", background: "#fff1f2", border: "1px solid #fca5a5", borderRadius: 4, padding: "1px 5px", whiteSpace: "nowrap", lineHeight: 1.4 }}>
                                {linkedCN.creditNoteNumber}
                              </span>
                              <span style={{ fontSize: "0.7rem", color: "#dc2626", fontWeight: 600 }}>
                                − {formatMoney(deductedInr, cur)}
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>-</span>
                          )}
                        </td>
                        <td>
                          {linkedCN ? (
                            <span className="amount-cell" style={{ color: "#16a34a", fontWeight: 700 }}>
                              {formatMoney(netInr, cur)}
                            </span>
                          ) : (
                            <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>-</span>
                          )}
                        </td>
                        <td>
                          {(() => {
                            const ps = draft.paymentStatus;
                            if (!ps) return <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>-</span>;
                            const styles = {
                              Paid:       { background: "#dcfce7", color: "#16a34a" },
                              Unpaid:     { background: "#fff1f2", color: "#dc2626" },
                              Partial:    { background: "#fef9c3", color: "#ca8a04" },
                              Overdue:    { background: "#fee2e2", color: "#b91c1c" },
                            };
                            const s = styles[ps] || { background: "var(--surface3)", color: "var(--text)" };
                            return <span className="status-badge saved" style={{ ...s, fontWeight: 700, fontSize: "0.7rem" }}>{ps}</span>;
                          })()}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button className="table-icon-btn" type="button" title="Open" onClick={() => onOpenDraft(draft)}>
                              <FolderOpen size={15} />
                            </button>
                            <button className="table-icon-btn table-icon-btn--copy" type="button" title="Copy" onClick={() => onCopyInvoice(draft)}>
                              <Copy size={15} />
                            </button>
                            <button className="table-icon-btn table-icon-btn--whatsapp" type="button" title="WhatsApp" onClick={() => onWhatsApp(draft)}>
                              <MessageCircle size={15} />
                            </button>
                            <button className="table-icon-btn table-icon-btn--danger" type="button" title="Delete" onClick={() => onDeleteDraft(draft.id)}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            {/* Sticky Horizontal Scrollbar — rendered inside table-card but positioned fixed via CSS */}
            <div className="sticky-scroll-wrapper" ref={stickyScrollRef} style={{ display: "none" }}>
              <div className="sticky-scroll-content" ref={stickyScrollContentRef}></div>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pagination-container">
                <div className="pagination-info">
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredDrafts.length)} of {filteredDrafts.length} invoices
                </div>
                <div className="pagination-controls">
                  <button 
                    className="pagination-button" 
                    onClick={() => setCurrentPage(1)} 
                    disabled={currentPage === 1}
                    title="First page"
                  >
                    «
                  </button>
                  <button 
                    className="pagination-button" 
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} 
                    disabled={currentPage === 1}
                    title="Previous page"
                  >
                    ‹
                  </button>
                  
                  {/* Page numbers */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => {
                      // Show first page, last page, current page, and pages around current
                      return page === 1 || 
                             page === totalPages || 
                             Math.abs(page - currentPage) <= 1;
                    })
                    .map((page, idx, arr) => {
                      // Add ellipsis if there's a gap
                      const prevPage = arr[idx - 1];
                      const showEllipsis = prevPage && page - prevPage > 1;
                      
                      return (
                        <div key={page} style={{ display: "flex", gap: 4 }}>
                          {showEllipsis && <span className="pagination-ellipsis">...</span>}
                          <button
                            className={`pagination-button ${currentPage === page ? 'active' : ''}`}
                            onClick={() => setCurrentPage(page)}
                          >
                            {page}
                          </button>
                        </div>
                      );
                    })}
                  
                  <button 
                    className="pagination-button" 
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} 
                    disabled={currentPage === totalPages}
                    title="Next page"
                  >
                    ›
                  </button>
                  <button 
                    className="pagination-button" 
                    onClick={() => setCurrentPage(totalPages)} 
                    disabled={currentPage === totalPages}
                    title="Last page"
                  >
                    »
                  </button>
                </div>
                <div className="pagination-per-page">
                  <label style={{ fontSize: "0.875rem", color: "var(--muted)", marginRight: 8 }}>Per page:</label>
                  <select 
                    className="pagination-select" 
                    value={itemsPerPage} 
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>
            )}
          </>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon"><FileText size={40} strokeWidth={1} /></div>
              <h3>{searchValue ? "No results found" : "No invoices yet"}</h3>
              <p>{searchValue ? "Try a different search term." : "Create your first invoice to get started."}</p>
              {!searchValue && <button className="primary-button" type="button" onClick={onCreateInvoice}><Plus size={15} /> Create Invoice</button>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const INVOICE_TEMPLATE_OPTIONS = [
  { id: "classic",    label: "Classic GST",      desc: "Standard Indian GST invoice" },
  { id: "minimal",    label: "Modern Minimal",   desc: "Clean, distraction-free layout" },
  { id: "corporate",  label: "Corporate",        desc: "Professional enterprise style" },
  { id: "retail",     label: "Retail / Compact", desc: "Compact layout for retail billing" },
  { id: "contractor", label: "Contractor",        desc: "Project & milestone invoices" },
  { id: "export",     label: "Export / Intl",    desc: "Multi-currency export invoices" },
];

function CreateInvoicePage({ invoice, companyProfile, invoiceRef, onSave, onBack, onCopy, onMenuToggle, bankAccounts, children }) {
  const previewRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("classic");
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const templatePickerRef = useRef(null);

  useEffect(() => {
    if (!templatePickerOpen) return;
    function handleClick(e) {
      if (templatePickerRef.current && !templatePickerRef.current.contains(e.target)) {
        setTemplatePickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [templatePickerOpen]);

  useEffect(() => {
    const previewEl = previewRef.current;
    if (!previewEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show button when preview is NOT in view (user is above it)
        setShowScrollBtn(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(previewEl);
    return () => observer.disconnect();
  }, []);

  function scrollToPreview() {
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <Topbar title="Invoice Editor" subtitle={invoice.invoiceNumber || "New Invoice"} onMenuToggle={onMenuToggle}
        actions={
          <>
            <button className="secondary-button" type="button" onClick={onBack}><ChevronLeft size={15} /> Back</button>
            {onCopy && invoice.savedAt && (
              <button className="secondary-button" type="button" onClick={onCopy} title="Create a copy of this invoice">
                <Copy size={15} /> Copy
              </button>
            )}
            <button className="primary-button" type="button" onClick={onSave}>Save Invoice</button>
          </>
        } />
      <div className="page-body">
        <div className="workspace-stack">
          <div className="workspace-column">{children}</div>
          <div className="workspace-preview-card workspace-preview-bottom" ref={previewRef}>
            <div className="workspace-card-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h2>Live Preview</h2>
              <div ref={templatePickerRef} style={{ position: "relative" }}>
                <button
                  type="button"
                  onClick={() => setTemplatePickerOpen(o => !o)}
                  style={{
                    display: "flex", alignItems: "center", gap: 7,
                    padding: "6px 12px", borderRadius: 8,
                    border: "1.5px solid var(--border)",
                    background: templatePickerOpen ? "var(--surface3)" : "var(--surface2)",
                    color: "var(--text)", cursor: "pointer", fontSize: 13, fontWeight: 500,
                    transition: "background 0.15s",
                  }}
                >
                  <span>{INVOICE_TEMPLATE_OPTIONS.find(t => t.id === selectedTemplate)?.label}</span>
                  <ChevronDown size={13} style={{ opacity: 0.6, transform: templatePickerOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
                </button>

                {templatePickerOpen && (
                  <div style={{
                    position: "absolute", top: "calc(100% + 8px)", right: 0,
                    background: "var(--surface1, #fff)",
                    border: "1.5px solid var(--border)",
                    borderRadius: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.13)",
                    padding: 10, zIndex: 200,
                    display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8,
                    width: 340,
                  }}>
                    {INVOICE_TEMPLATE_OPTIONS.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => { setSelectedTemplate(t.id); setTemplatePickerOpen(false); }}
                        style={{
                          display: "flex", flexDirection: "column", alignItems: "flex-start",
                          gap: 4, padding: "10px 12px", borderRadius: 9, cursor: "pointer",
                          border: selectedTemplate === t.id ? "2px solid var(--accent, #6366f1)" : "1.5px solid var(--border)",
                          background: selectedTemplate === t.id ? "var(--accent-light, #eef2ff)" : "var(--surface2)",
                          textAlign: "left", transition: "border-color 0.15s, background 0.15s",
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>{t.label}</span>
                        <span style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.3 }}>{t.desc}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="preview-frame">
              {selectedTemplate === "classic" && <InvoicePreview invoice={invoice} companyProfile={companyProfile} invoiceRef={invoiceRef} bankAccounts={bankAccounts} />}
              {selectedTemplate === "minimal" && <MinimalInvoice invoice={invoice} companyProfile={companyProfile} invoiceRef={invoiceRef} bankAccounts={bankAccounts} />}
              {selectedTemplate === "corporate" && <CorporateInvoice invoice={invoice} companyProfile={companyProfile} invoiceRef={invoiceRef} bankAccounts={bankAccounts} />}
              {selectedTemplate === "retail" && <RetailInvoice invoice={invoice} companyProfile={companyProfile} invoiceRef={invoiceRef} bankAccounts={bankAccounts} />}
              {selectedTemplate === "contractor" && <ContractorInvoice invoice={invoice} companyProfile={companyProfile} invoiceRef={invoiceRef} bankAccounts={bankAccounts} />}
              {selectedTemplate === "export" && <ExportInvoice invoice={invoice} companyProfile={companyProfile} invoiceRef={invoiceRef} bankAccounts={bankAccounts} />}
            </div>
          </div>
        </div>
      </div>
      {showScrollBtn && (
        <button className="scroll-to-preview-btn" type="button" onClick={scrollToPreview}>
          ↓ Scroll to Preview
        </button>
      )}
    </>
  );
}

function CompanySettingsPage({ onSaveSettings, saveMessage, onMenuToggle, children }) {
  return (
    <>
      <Topbar
        title="Company Settings"
        subtitle="Manage your brand, tax info and bank details"
        onMenuToggle={onMenuToggle}
        actions={
          <button className="primary-button" type="button" onClick={onSaveSettings}>
            Save Changes
          </button>
        }
      />
      <div className="page-body">
        <div className="settings-page">
          {children}
          <div className="settings-footer">
            {saveMessage && <p className="settings-feedback">{saveMessage}</p>}
            <button className="primary-button" type="button" onClick={onSaveSettings}>Save Changes</button>
          </div>
        </div>
      </div>
    </>
  );
}

function EmailTemplatesPage({ templates, onTemplatesChange, onMenuToggle }) {
  return (
    <>
      <Topbar title="Email Templates" subtitle="Create reusable email formats for invoices" onMenuToggle={onMenuToggle} />
      <div className="page-body">
        <div className="settings-page">
          <EmailTemplatesCard templates={templates} onTemplatesChange={onTemplatesChange} />
        </div>
      </div>
    </>
  );
}

const PAGE_ROUTES = { 
  dashboard: "/dashboard", 
  create: "/create-invoice", 
  invoices: "/invoices",
  receipts: "/receipts",
  import: "/import-invoice", 
  templates: "/email-templates", 
  settings: "/settings", 
  "credit-notes": "/credit-notes", 
  customers: "/customers", 
  admin: "/admin", 
  projects: "/projects", 
  "financial-years": "/financial-years",
  "expense-dashboard": "/expense-dashboard",
  expenses: "/expenses",
  "expense-approvals": "/expense-approvals", 
  "expense-reports": "/expense-reports",
  employees: "/employees",
  "expense-categories": "/expense-categories",
  "csv-import": "/csv-import",
  // Multi-country
  "vat-reports": "/vat-reports",
  einvoicing: "/einvoicing",
  "delivery-docs": "/delivery-notes",
  "eway-bills": "/eway-bills",
};
function pageToPath(page) { return PAGE_ROUTES[page] || "/dashboard"; }
function pathToPage(pathname) {
  const entry = Object.entries(PAGE_ROUTES).find(([, path]) => path === pathname);
  return entry ? entry[0] : "dashboard";
}

function InvoiceTypePicker({ onSelect, onClose, onAIImport }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center"
    }}>
      <div style={{
        background: "var(--surface1, #fff)", borderRadius: 16, padding: "32px 28px",
        width: 440, maxWidth: "90vw", boxShadow: "0 8px 40px rgba(0,0,0,0.18)"
      }}>
        <h2 style={{ margin: "0 0 6px", fontSize: "1.15rem" }}>Create Invoice</h2>
        <p style={{ margin: "0 0 24px", fontSize: "0.85rem", color: "var(--muted)" }}>Choose how you want to create this invoice.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <button type="button" onClick={() => onSelect("standard")} style={{
            textAlign: "left", padding: "16px 18px", borderRadius: 10, border: "1.5px solid var(--border)",
            background: "var(--surface2)", cursor: "pointer", transition: "border-color 0.15s"
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent)"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
          >
            <div style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: 4 }}>General Invoice</div>
            <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Standard invoice without Purchase Order fields.</div>
          </button>
          <button type="button" onClick={() => onSelect("po")} style={{
            textAlign: "left", padding: "16px 18px", borderRadius: 10, border: "1.5px solid var(--border)",
            background: "var(--surface2)", cursor: "pointer", transition: "border-color 0.15s"
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent)"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
          >
            <div style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: 4 }}>PO Invoice</div>
            <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Invoice linked to a Purchase Order — includes PO Number, PO Date and PO Amount fields.</div>
          </button>
          <button type="button" onClick={onAIImport} style={{
            textAlign: "left", padding: "16px 18px", borderRadius: 10,
            border: "1.5px solid #6366f1",
            background: "linear-gradient(135deg, #eef2ff 0%, #f5f3ff 100%)",
            cursor: "pointer", transition: "border-color 0.15s"
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "#4f46e5"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "#6366f1"}
          >
            <div style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: 4, color: "#4f46e5" }}> Import from PDF / Image</div>
            <div style={{ fontSize: "0.8rem", color: "#6366f1" }}>Upload an existing invoice — AI will extract and fill the form automatically.</div>
          </button>
        </div>
        <button type="button" onClick={onClose} style={{
          marginTop: 20, width: "100%", padding: "10px", borderRadius: 8,
          border: "1px solid var(--border)", background: "transparent", cursor: "pointer",
          fontSize: "0.85rem", color: "var(--muted)"
        }}>Cancel</button>
      </div>
    </div>
  );
}
/** Syncs the activeFY from context into a ref so non-reactive code can access it */
function FYConsumer({ activeFYRef }) {
  const { activeFY } = useFY();
  activeFYRef.current = activeFY;
  return null;
}

/** Renders the April 1 new FY popup when context says to show it */
function FYNewFYPopupWrapper({ companyId, onNavigate }) {
  const { showNewFYPopup } = useFY();
  if (!showNewFYPopup) return null;
  return <NewFYPopup companyId={companyId} onNavigateToFY={() => onNavigate("financial-years")} />;
}

function InvoiceStudio({ authUser, onLogout }) {
  const [authToken, setAuthToken] = useState(null);

  // Keep authToken fresh — refresh on mount and whenever session changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthToken(session?.access_token || null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setAuthToken(session?.access_token || null);
    });
    return () => subscription.unsubscribe();
  }, []);
  const isAdmin = authUser?.email === import.meta.env.VITE_ADMIN_EMAIL;
  
  // Admin users start on admin page and can only access admin page
  const [activePage, setActivePage] = useState(() => {
    if (isAdmin) return "admin";
    return pathToPage(window.location.pathname);
  });
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [services, setServices] = useState([]);
  const [companyProfiles, setCompanyProfiles] = useState([{ id: "default", profile_data: defaultCompanyProfile }]);
  const [activeProfileId, setActiveProfileId] = useState("default");

  // Notification system state
  const toast = useToast();

  // ── Real-time notification service connection ─────────────────────
  // Connect to Supabase Realtime channels when we know the user + company.
  // Disconnects automatically on logout / component unmount.
  useEffect(() => {
    const companyId = activeProfileId !== "default" ? activeProfileId : null;
    if (!authUser?.id || !companyId) return;

    notificationService.connect(companyId, authUser.id);

    // Request browser push permission (only asks once; subsequent calls are no-ops)
    requestPushPermission().catch(() => {});

    return () => {
      notificationService.disconnect();
    };
  }, [authUser?.id, activeProfileId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Forward real-time toast events from the notification service
  useEffect(() => {
    const unsub = notificationService.on("toast:show", ({ type, title, message }) => {
      toast[type]?.(title, message) ?? toast.info(title, message);
    });
    return unsub;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist active company selection across refreshes
  function persistActiveProfile(id) {
    setActiveProfileId(id);
    try { localStorage.setItem("activeProfileId", id); } catch {}
  }
  const [emailTemplates, setEmailTemplates] = useState([]);
  const [currentInvoice, setCurrentInvoice] = useState(null);
  const invoiceRef = useRef(null);
  const [searchValue, setSearchValue] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  const [sendFeedback, setSendFeedback] = useState("");
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappMode, setWhatsappMode] = useState("invoice"); // "invoice" | "reminder"
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [combinedPdfOpen, setCombinedPdfOpen] = useState(false);
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [aiImportOpen, setAIImportOpen] = useState(false);
  const [userPlan, setUserPlan] = useState(null);
  const [creditNotes, setCreditNotes] = useState([]);
  const [pendingCNInvoice, setPendingCNInvoice] = useState(null);
  const [pendingMilestoneLink, setPendingMilestoneLink] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fyError, setFYError] = useState(""); // FY closed error message
  const activeFYRef = useRef(null); // ref so handlePickInvoiceType can access it without stale closure
  const previousPage = useRef("invoices"); // track where the user came from before entering the editor

  // Derived: active company profile object (for all existing consumers)
  const companyProfile = companyProfiles.find(p => p.id === activeProfileId)?.profile_data ?? defaultCompanyProfile;
  const isUAECompany = resolveCompanyCountry(companyProfile) === "AE";
  function setCompanyProfile(updater) {
    setCompanyProfiles(prev => prev.map(p =>
      p.id === activeProfileId
        ? { ...p, profile_data: typeof updater === "function" ? updater(p.profile_data) : updater }
        : p
    ));
  }

  // Load all company-scoped data for the active company — all in parallel.
  // Pass prefetchedProfiles to skip a redundant fetchAllCompanyProfiles() call.
  // Latest profiles list, readable from callbacks without stale closures
  const companyProfilesRef = useRef(companyProfiles);
  companyProfilesRef.current = companyProfiles;

  const loadCompanyData = useCallback((companyId, prefetchedProfiles = null) => {
    const settingsPromise = prefetchedProfiles
      ? Promise.resolve(extractCompanySettings(prefetchedProfiles, companyId))
      : fetchCompanySettings(companyId);

    // India companies keep seeing legacy rows with no company_id (existing behaviour);
    // UAE companies only ever see their own rows (data isolation).
    const profileData = (prefetchedProfiles || companyProfilesRef.current || [])
      .find(p => p.id === companyId)?.profile_data;
    const scope = { includeLegacy: includesLegacyUnscopedRows(profileData) };

    Promise.all([
      fetchInvoices(companyId, scope),
      fetchCreditNotes(companyId, scope),
      fetchCustomers(companyId, scope),
      fetchProjects(companyId, scope).catch(() => []),   // isolated — table may not exist yet
      settingsPromise,
    ]).then(([invoices, cns, custs, projs, settings]) => {
      setDrafts(invoices.map(inv => inv.countryCode === "AE"
        ? inv // UAE documents are kept exactly as stored (no Indian GST defaults merged in)
        : {
            ...defaultInvoice,
            ...inv,
            buyer: { ...defaultInvoice.buyer, ...(inv.buyer || {}) },
            consignee: { ...defaultInvoice.consignee, ...(inv.consignee || {}) },
          }));
      setCreditNotes(cns);
      setCustomers(custs);
      setProjects(projs);
      setServices(settings.services);
      setEmailTemplates(settings.emailTemplates);
      setBankAccounts(settings.bankAccounts);
    }).catch(err => { console.error("loadCompanyData failed:", err); });
  }, []);

  // Switch active company and reload all company-scoped data
  function handleSwitchCompany(profileId) {
    persistActiveProfile(profileId);
    setCurrentInvoice(null);
    // Clear stale data immediately so the UI doesn't flash old company's data
    setDrafts([]);
    setCreditNotes([]);
    setCustomers([]);
    setProjects([]);
    setServices([]);
    setEmailTemplates([]);
    setBankAccounts([]);
    loadCompanyData(profileId);
  }

  useEffect(() => {
    // Run migration in background (fast-path: localStorage flag skips all DB queries after first run)
    // Run all independent fetches in parallel — don't wait for migration to finish
    const migrationPromise = migrateGlobalSettingsToFirstProfile().catch(() => {});

    Promise.all([
      fetchAllCompanyProfiles(),
      fetchUserPlan(),
    ]).then(([profileList, plan]) => {
      if (plan) {
        setUserPlan(plan);
      } else {
        activatePlan("starter").then(setUserPlan).catch(() => {});
      }

      if (profileList && profileList.length > 0) {
        setCompanyProfiles(profileList);
        const saved = (() => { try { return localStorage.getItem("activeProfileId"); } catch { return null; } })();
        const restoredId = saved && profileList.find(p => p.id === saved) ? saved : profileList[0].id;
        persistActiveProfile(restoredId);
        // Pass profileList so loadCompanyData skips a redundant fetchAllCompanyProfiles() call
        loadCompanyData(restoredId, profileList);
      } else {
        // First-time user: migrate legacy single profile
        fetchCompanyProfile().then((p) => {
          const migrated = [{ id: "default", profile_data: { ...defaultCompanyProfile, ...(p || {}) } }];
          setCompanyProfiles(migrated);
          persistActiveProfile("default");
          saveAllCompanyProfiles(migrated).catch(() => {});
          loadCompanyData("default", migrated);
        }).catch(() => {});
      }
    }).catch(() => {}).finally(() => {
      setIsLoading(false);
    });

    // Keep migration promise referenced to avoid unhandled rejection warnings
    migrationPromise.catch(() => {});
  }, [loadCompanyData]);

  // Track whether the current activePage change was triggered by popstate (back/forward)
  // so we don't re-push the same URL onto history and cancel the navigation.
  const isPopNavigating = useRef(false);

  useEffect(() => {
    if (isPopNavigating.current) {
      isPopNavigating.current = false;
      return; // came from back/forward — URL is already correct, don't push again
    }
    // Admin users should always stay on admin page
    if (isAdmin) {
      window.history.pushState({}, "", "/admin");
    } else {
      window.history.pushState({}, "", pageToPath(activePage));
    }
  }, [activePage, isAdmin]);

  useEffect(() => {
    function handlePopState() {
      const pathname = window.location.pathname;
      const isAppRoute = Object.values(PAGE_ROUTES).includes(pathname);
      if (!isAppRoute) {
        // Back landed on a non-app route (e.g. "/") — redirect to dashboard instead of logging out
        window.history.replaceState({}, "", "/dashboard");
        isPopNavigating.current = true;
        setActivePage("dashboard");
        setCurrentInvoice(null);
        return;
      }
      const page = pathToPage(pathname);
      isPopNavigating.current = true; // signal: don't pushState for this change
      // If popping back from the create page, go to wherever the user came from
      const resolvedPage = page === "create" ? (previousPage.current || "invoices") : page;
      setActivePage(resolvedPage);
      if (resolvedPage !== "create") setCurrentInvoice(null);
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function navigate(page) { 
    // Admin can only navigate to admin page
    if (isAdmin && page !== "admin") return;
    setActivePage(page); 
    if (page !== "create") setCurrentInvoice(null); 
  }
  function handleCreateInvoice() {
    // UAE companies use the UAE VAT invoice workspace; India keeps the existing GST flow.
    if (isUAECompany) {
      setCurrentInvoice(createUAEInvoice(companyProfile));
      previousPage.current = activePage === "create" ? "invoices" : activePage;
      setActivePage("create");
      return;
    }
    setTypePickerOpen(true);
  }

  // ── UAE documents (invoices & tax credit notes) ───────────────────────────
  async function handleSaveUAEInvoice(doc, { issued = false } = {}) {
    const toSave = { ...doc, savedAt: new Date().toISOString() };
    await saveInvoice(toSave, activeProfileId);
    setDrafts(prev => {
      const idx = prev.findIndex(d => d.id === toSave.id);
      return idx >= 0 ? prev.map(d => (d.id === toSave.id ? toSave : d)) : [toSave, ...prev];
    });
    setCurrentInvoice(cur => (cur?.id === toSave.id ? toSave : cur));
    // Link a milestone invoice back to its project (same behaviour as the India flow)
    if (pendingMilestoneLink && pendingMilestoneLink.invoiceId === toSave.id) {
      const { projectId, milestoneId } = pendingMilestoneLink;
      setPendingMilestoneLink(null);
      setProjects(prev => prev.map(p => {
        if (p.id !== projectId) return p;
        const updatedProject = { ...p, milestones: (p.milestones || []).map(ms => (ms.id === milestoneId ? { ...ms, invoiceId: toSave.id } : ms)) };
        saveProject(updatedProject, activeProfileId).catch(() => {});
        return updatedProject;
      }));
    }
    if (issued) {
      logComplianceEvent({ companyId: activeProfileId, action: "invoice.issued", entityType: "invoice", entityId: toSave.id,
        details: { number: toSave.invoiceNumber, kind: toSave.invoiceKind, totalVat: toSave.taxSnapshot?.totalVat, total: toSave.taxSnapshot?.totalInclVat, currency: toSave.currency } });
    }
    return toSave;
  }

  async function handleSaveUAECreditNote(note, { issued = false } = {}) {
    await handleSaveCreditNote(note);
    if (issued) {
      logComplianceEvent({ companyId: activeProfileId, action: "credit_note.issued", entityType: "credit_note", entityId: note.id,
        details: { number: note.creditNoteNumber, originalInvoice: note.originalInvoiceNumber, vatAdjustment: note.vatAdjustment } });
    }
  }

  async function handleSaveEInvoiceSettings(settings) {
    const updated = companyProfiles.map(p => p.id === activeProfileId ? { ...p, profile_data: { ...p.profile_data, einvoice: settings } } : p);
    setCompanyProfiles(updated);
    await saveAllCompanyProfiles(updated);
    logComplianceEvent({ companyId: activeProfileId, action: "einvoice.settings_changed", entityType: "company", entityId: activeProfileId,
      details: { enabled: settings.enabled, environment: settings.environment, aspName: settings.aspName } });
  }

  const notify = (type, title, message) => (toast[type] ? toast[type](title, message) : toast.info(title, message));

  // ── Google Drive backup ───────────────────────────────────────────────────
  const driveAutoBackup = Boolean(companyProfile.googleDriveAutoBackup);

  /** Upload one rendered document (its preview element) to Google Drive. */
  async function backupToDrive(el, doc, kind = "Invoices", { automatic = false } = {}) {
    try {
      const f = await backupDocumentElement(el, { doc, companyName: companyProfile.name, companyId: activeProfileId, kind });
      toast[automatic ? "info" : "success"](automatic ? "Backed up to Google Drive" : "Saved to Google Drive",
        `${f.name}${f.updated ? " (updated)" : ""}`);
      return f;
    } catch (err) {
      toast.error("Google Drive backup failed", driveErrorMessage(err));
      return null;
    }
  }

  /** Automatic backup after save/issue (no-op unless enabled for this company). Waits for the preview to re-render. */
  function autoBackupToDrive(getEl, doc, kind = "Invoices") {
    if (!driveAutoBackup) return;
    setTimeout(() => { const el = getEl(); if (el) backupToDrive(el, doc, kind, { automatic: true }); }, 500);
  }

  async function handleDriveAutoBackupChange(enabled) {
    const updated = companyProfiles.map(p => p.id === activeProfileId ? { ...p, profile_data: { ...p.profile_data, googleDriveAutoBackup: enabled } } : p);
    setCompanyProfiles(updated);
    try { await saveAllCompanyProfiles(updated); } catch { toast.error("Could not save the auto-backup setting"); }
  }

  // Documents included in "Back up all": India = saved invoices; UAE = issued invoices + issued credit notes
  const driveBackupCandidates = isUAECompany
    ? [
        ...drafts.filter(d => d.countryCode === "AE" && d.status === "issued").map(doc => ({ doc, kind: "Invoices" })),
        ...creditNotes.filter(c => c.countryCode === "AE" && c.status === "issued").map(doc => ({ doc, kind: "Credit Notes" })),
      ]
    : drafts.filter(d => d.countryCode !== "AE" && d.invoiceNumber).map(doc => ({ doc, kind: "Invoices" }));

  /** Render every document off-screen, convert to PDF and upload (same renderer as the ZIP export). */
  async function handleBackupAllToDrive(onProgress) {
    const list = driveBackupCandidates;
    let ok = 0, failed = 0, firstError = null;
    const host = document.createElement("div");
    Object.assign(host.style, { position: "fixed", top: "0", left: "0", width: "794px", opacity: "0",
      pointerEvents: "none", zIndex: "-9999", background: "#ffffff", overflow: "visible" });
    document.body.appendChild(host);
    const root = ReactDOM_createRoot(host);
    try {
      for (let i = 0; i < list.length; i++) {
        const { doc, kind } = list[i];
        const ref = { current: null };
        flushSync(() => {
          root.render(doc.countryCode === "AE"
            ? <UAEInvoicePreview doc={doc} companyProfile={companyProfile} bankAccounts={bankAccounts} previewRef={ref} />
            : <InvoicePreview invoice={doc} companyProfile={companyProfile} bankAccounts={bankAccounts} invoiceRef={ref} staticMode={true} />);
        });
        const el = ref.current;
        try {
          if (!el) throw new Error("Could not render document");
          const pending = Array.from(el.querySelectorAll("img")).filter(img => !img.complete);
          if (pending.length) await Promise.all(pending.map(img => new Promise(res => { img.onload = res; img.onerror = res; })));
          const { blob } = await buildInvoicePdfFast(el);
          await uploadBlobToDrive({ blob, companyId: activeProfileId, ...backupMetaFor(doc, companyProfile.name, kind) });
          ok += 1;
        } catch (err) {
          failed += 1;
          if (!firstError) firstError = driveErrorMessage(err);
          // Stop early on connection problems — every remaining upload would fail the same way
          if (["GOOGLE_NOT_CONNECTED", "GOOGLE_TOKEN_EXPIRED", "GOOGLE_NOT_CONFIGURED"].includes(err?.code)) {
            failed += list.length - i - 1;
            onProgress?.(list.length, list.length, failed);
            break;
          }
        }
        onProgress?.(i + 1, list.length, failed);
        await new Promise(r => setTimeout(r, 0));
      }
    } finally {
      try { root.unmount(); } catch {}
      host.remove();
    }
    return { ok, failed, firstError };
  }
  function handlePickInvoiceType(type) {
    setTypePickerOpen(false);
    setCurrentInvoice(createNewInvoice(services[0] || null, drafts, type, companyProfile, activeFYRef.current));
    previousPage.current = activePage;
    setActivePage("create");
  }

  function handleAIImportApply(extractedData) {
    setAIImportOpen(false);
    setTypePickerOpen(false);
    const base = createNewInvoice(services[0] || null, drafts, "standard", companyProfile, activeFYRef.current);
    setCurrentInvoice({
      ...base,
      ...extractedData,
      id: base.id,
      invoiceNumber: extractedData.invoiceNumber || base.invoiceNumber,
      serviceId: base.serviceId,
      serviceName: base.serviceName,
      financial_year_id: base.financial_year_id,
      buyer: { ...base.buyer, ...extractedData.buyer },
      consignee: { ...base.consignee, ...extractedData.consignee },
      items: extractedData.items?.length ? extractedData.items : base.items,
    });
    previousPage.current = activePage;
    setActivePage("create");
  }
  function handleOpenDraft(draft) {
    // UAE documents keep their number exactly as issued (never rewritten).
    if (draft.countryCode === "AE") {
      setCurrentInvoice(draft);
      previousPage.current = activePage;
      setActivePage("create");
      return;
    }
    const fy = getFinancialYear();
    // Replace any FY postfix like -2025/26 or -2024/25 at the end
    const updatedNumber = (draft.invoiceNumber || "").replace(/-\d{4}\/\d{2}$/, `-${fy}`);
    setCurrentInvoice({ ...draft, invoiceNumber: updatedNumber });
    previousPage.current = activePage;
    setActivePage("create");
  }

  function handleCopyInvoice(sourceDraft) {
    // Build next sequential number for the same service
    const service = services.find(s => s.id === sourceDraft.serviceId) || null;
    const today = new Date().toISOString().slice(0, 10);
    const projectCurrency = sourceDraft.currency || "INR";
    const copied = {
      ...sourceDraft,
      id: `INV-${Date.now()}`,
      invoiceNumber: generateInvoiceNumber(service, drafts, activeFYRef.current),
      invoiceDate: today,
      dueDate: "",
      paymentStatus: "Unpaid",
      savedAt: null,
      financial_year_id: activeFYRef.current?.id || sourceDraft.financial_year_id || null,
      buyer: { ...sourceDraft.buyer },
      consignee: { ...sourceDraft.consignee },
      items: (sourceDraft.items || []).map(it => ({ ...it, id: `item-${crypto.randomUUID()}` })),
    };
    setCurrentInvoice(copied);
    previousPage.current = activePage;
    setActivePage("create");
  }

  async function handleSaveInvoice() {
    if (!currentInvoice) return;
    // Attach financial_year_id if not already set
    const fyId = currentInvoice.financial_year_id || activeFYRef.current?.id || null;
    const updated = { ...currentInvoice, financial_year_id: fyId, savedAt: new Date().toISOString() };
    try {
      await saveInvoice(updated, activeProfileId);
      setDrafts((prev) => { const idx = prev.findIndex((d) => d.id === updated.id); return idx >= 0 ? prev.map((d) => (d.id === updated.id ? updated : d)) : [updated, ...prev]; });
      setCurrentInvoice(updated);
      setSaveMessage("Invoice saved."); setTimeout(() => setSaveMessage(""), 3000);
      autoBackupToDrive(() => invoiceRef.current, updated, "Invoices");

      // If this invoice was created from a milestone, link it back to the project
      if (pendingMilestoneLink && pendingMilestoneLink.invoiceId === updated.id) {
        const { projectId, milestoneId } = pendingMilestoneLink;
        setPendingMilestoneLink(null);
        setProjects(prev => prev.map(p => {
          if (p.id !== projectId) return p;
          const updatedProject = {
            ...p,
            milestones: (p.milestones || []).map(ms =>
              ms.id === milestoneId ? { ...ms, invoiceId: updated.id } : ms
            ),
          };
          // Persist the updated project (fire-and-forget)
          saveProject(updatedProject, activeProfileId).catch(() => {});
          return updatedProject;
        }));
      }
    } catch { setSaveMessage("Failed to save."); setTimeout(() => setSaveMessage(""), 3000); }
  }

  // Used by ReceiptsPage to save payment details (mode, date, notes) for a paid invoice
  async function handleSaveReceiptEdit(updatedInvoice) {
    const toSave = { ...updatedInvoice, savedAt: new Date().toISOString() };
    await saveInvoice(toSave, activeProfileId);
    setDrafts(prev => {
      const idx = prev.findIndex(d => d.id === toSave.id);
      return idx >= 0 ? prev.map(d => d.id === toSave.id ? toSave : d) : [toSave, ...prev];
    });
  }

  async function handleDeleteDraft(invoiceId) {
    // UAE: issued tax documents are never deleted — corrections use tax credit notes.
    const target = drafts.find(d => d.id === invoiceId);
    if (target?.countryCode === "AE" && target.status === "issued") {
      alert("Issued invoices cannot be deleted. Issue a tax credit note to correct or cancel it.");
      return;
    }
    if (!window.confirm("Delete this invoice?")) return;
    try {
      // Check if this is a milestone invoice
      const invoice = drafts.find(d => d.id === invoiceId);
      const isMilestoneInvoice = invoice?.invoiceType === "milestone";
      
      // Delete the invoice
      await deleteInvoice(invoiceId);
      setDrafts((prev) => prev.filter((d) => d.id !== invoiceId));
      
      // If it was a milestone invoice, unlink it from the project
      if (isMilestoneInvoice && invoice.projectId && invoice.milestoneId) {
        setProjects(prev => prev.map(p => {
          if (p.id !== invoice.projectId) return p;
          const updatedProject = {
            ...p,
            milestones: (p.milestones || []).map(ms =>
              ms.id === invoice.milestoneId ? { ...ms, invoiceId: null } : ms
            ),
          };
          // Persist the updated project (fire-and-forget)
          saveProject(updatedProject, activeProfileId).catch(() => {});
          return updatedProject;
        }));
      }
    }
    catch { alert("Failed to delete invoice."); }
  }

  // Returns true if anything was deleted (so the caller can clear its selection)
  async function handleBulkDeleteDrafts(invoiceIds) {
    if (!invoiceIds.length) return false;
    if (!window.confirm(`Delete ${invoiceIds.length} invoice${invoiceIds.length !== 1 ? "s" : ""}? This cannot be undone.`)) return false;

    const results = await Promise.allSettled(invoiceIds.map(id => deleteInvoice(id)));
    const deletedIds = new Set(invoiceIds.filter((_, i) => results[i].status === "fulfilled"));
    const failedCount = invoiceIds.length - deletedIds.size;

    // Unlink deleted milestone invoices from their projects
    const unlinks = drafts.filter(d => deletedIds.has(d.id) && d.invoiceType === "milestone" && d.projectId && d.milestoneId);
    if (unlinks.length) {
      setProjects(prev => prev.map(p => {
        const msIds = new Set(unlinks.filter(inv => inv.projectId === p.id).map(inv => inv.milestoneId));
        if (!msIds.size) return p;
        const updatedProject = {
          ...p,
          milestones: (p.milestones || []).map(ms => msIds.has(ms.id) ? { ...ms, invoiceId: null } : ms),
        };
        saveProject(updatedProject, activeProfileId).catch(() => {});
        return updatedProject;
      }));
    }

    setDrafts(prev => prev.filter(d => !deletedIds.has(d.id)));
    if (failedCount) alert(`Failed to delete ${failedCount} invoice${failedCount !== 1 ? "s" : ""}.`);
    return deletedIds.size > 0;
  }

  async function handleDownloadPdf() {
    if (!invoiceRef.current) return;
    const invNum = currentInvoice?.invoiceNumber || "invoice";
    const company = (companyProfile?.name || "").trim().replace(/[^a-zA-Z0-9\s\-_]/g, "").replace(/\s+/g, "_");
    const fileName = company ? `${invNum}_${company}.pdf` : `${invNum}.pdf`;
    await buildInvoicePdf(invoiceRef.current, fileName);
  }

  async function handleSendInvoice({ to, subject, body }) {
    if (!invoiceRef.current) return;
    setSendLoading(true); setSendFeedback("");
    try {
      // Refresh session to get a fresh token
      console.log("[Send Invoice] Refreshing session...");
      const { data: { session }, error: sessionError } = await supabase.auth.refreshSession();
      
      if (sessionError || !session) {
        console.error("[Send Invoice] Session refresh failed:", sessionError);
        throw new Error("Session expired. Please log in again.");
      }
      
      console.log("[Send Invoice] Session refreshed, token valid");
      console.log("[Send Invoice] Generating PDF...");
      const { blob } = await buildInvoicePdf(invoiceRef.current, null);
      if (!blob) throw new Error("Failed to generate PDF");
      
      console.log("[Send Invoice] Converting to base64...");
      const base64 = await blobToBase64(blob);
      if (!base64) throw new Error("Failed to convert PDF to base64");
      
      console.log("[Send Invoice] Sending to API...");
      const res = await fetch(`/api/send-invoice`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ 
          to, 
          subject, 
          message: body, 
          attachmentName: `${currentInvoice?.invoiceNumber || "invoice"}_${(companyProfile?.name || "").trim().replace(/[^a-zA-Z0-9\s\-_]/g, "").replace(/\s+/g, "_") || "invoice"}.pdf`,
          attachmentContent: base64 
        }),
      });
      
      const data = await res.json();
      console.log("[Send Invoice] API Response:", { status: res.status, data });
      
      if (!res.ok) {
        // If 401, suggest re-login
        if (res.status === 401) {
          throw new Error("Session expired. Please refresh the page and log in again.");
        }
        throw new Error(data.message || `Server error: ${res.status}`);
      }
      
      setSendFeedback("✓ Invoice sent successfully!");
      setTimeout(() => { setSendModalOpen(false); setSendFeedback(""); }, 2000);
    } catch (err) { 
      console.error("[Send Invoice] Error:", err);
      setSendFeedback(err.message || "Failed to send invoice. Please try again."); 
    }
    finally { setSendLoading(false); }
  }

  async function handleWhatsAppDownloadPdf() {
    if (!invoiceRef.current) throw new Error("Invoice not ready.");
    const { blob } = await buildInvoicePdf(invoiceRef.current, null);
    return blob;
  }

  async function handleSaveSettings() {
    try {
      const limit = { starter: 1, growth: 3, pro: 5 }[userPlan?.planId || "starter"] ?? 1;
      // Merge current services/templates/bankAccounts into the active profile before saving
      // so they are persisted as part of the company profile (company-scoped)
      const merged = companyProfiles.map(p =>
        p.id === activeProfileId
          ? { ...p, profile_data: { ...p.profile_data, services, emailTemplates, bankAccounts } }
          : p
      );
      const trimmed = merged.slice(0, limit);
      if (trimmed.length < companyProfiles.length) {
        setCompanyProfiles(trimmed);
        if (!trimmed.find(p => p.id === activeProfileId)) setActiveProfileId(trimmed[0].id);
      } else {
        setCompanyProfiles(trimmed);
      }
      await saveAllCompanyProfiles(trimmed);
      setSaveMessage("Settings saved."); setTimeout(() => setSaveMessage(""), 3000);
    }
    catch { setSaveMessage("Failed to save settings."); setTimeout(() => setSaveMessage(""), 3000); }
  }

  /**
   * Change the active company's country (India ⇄ UAE).
   * Allowed only while the company has no documents; persisted immediately and audit-logged.
   * @returns {Promise<{allowed: boolean, reason?: string}>}
   */
  async function handleCompanyCountryChange(toCode) {
    const current = companyProfiles.find(p => p.id === activeProfileId);
    if (!current) return { allowed: false, reason: "No active company." };
    const fromCode = resolveCompanyCountry(current.profile_data);
    if (fromCode === toCode) return { allowed: true };

    const counts = await countCompanyDocuments(activeProfileId);
    const indiaCompanies = companyProfiles.filter(p => resolveCompanyCountry(p.profile_data) === "IN");
    const verdict = evaluateCountryChange({
      counts, fromCode, toCode,
      isOnlyIndiaCompany: fromCode === "IN" && indiaCompanies.length === 1,
    });
    if (!verdict.allowed) return verdict;

    const patch = countryDefaultsPatch(toCode, current.profile_data);
    const updated = companyProfiles.map(p =>
      p.id === activeProfileId ? { ...p, profile_data: { ...p.profile_data, ...patch } } : p
    );
    await saveAllCompanyProfiles(updated);
    setCompanyProfiles(updated);
    await logComplianceEvent({
      companyId: activeProfileId, action: "company.country_changed", entityType: "company",
      entityId: activeProfileId, details: { from: fromCode, to: toCode, currency: patch.defaultCurrency },
    });
    // Re-scope the data (UAE companies must not see legacy unscoped rows)
    setCurrentInvoice(null);
    loadCompanyData(activeProfileId, updated);
    return { allowed: true };
  }

  async function handleServicesChange(updated) {
    setServices(updated);
    try { await saveServices(updated, activeProfileId); } catch {}
    // Keep profile_data in sync so switching company reflects latest services
    setCompanyProfiles(prev => prev.map(p =>
      p.id === activeProfileId ? { ...p, profile_data: { ...p.profile_data, services: updated } } : p
    ));
  }

  async function handleTemplatesChange(updated) {
    setEmailTemplates(updated);
    try { await saveEmailTemplates(updated, activeProfileId); } catch {}
    setCompanyProfiles(prev => prev.map(p =>
      p.id === activeProfileId ? { ...p, profile_data: { ...p.profile_data, emailTemplates: updated } } : p
    ));
  }

  async function handleBankAccountsChange(updated) { setBankAccounts(updated); }

  async function handleSaveBankAccounts(accounts) {
    await saveBankAccounts(accounts, activeProfileId);
    setCompanyProfiles(prev => prev.map(p =>
      p.id === activeProfileId ? { ...p, profile_data: { ...p.profile_data, bankAccounts: accounts } } : p
    ));
  }

  async function handleImportInvoice(invoice) {
    await saveInvoice(invoice, activeProfileId);
    setDrafts((prev) => [invoice, ...prev]);
  }

  async function handleBulkSaveInvoices(invoices, onProgress) {
    // Save each invoice sequentially; a failure on one doesn't stop the rest.
    // Returns per-invoice results so the caller can retry only the failed ones.
    const saved = [];
    const results = [];
    for (let i = 0; i < invoices.length; i++) {
      const inv = invoices[i];
      try {
        await saveInvoice(inv, activeProfileId);
        saved.push(inv);
        results.push({ id: inv.id, status: "saved" });
      } catch (err) {
        results.push({ id: inv.id, status: "error", error: err?.message || "Save failed" });
      }
      onProgress?.(i + 1, invoices.length);
    }
    setDrafts((prev) => {
      const existingIds = new Set(prev.map((d) => d.id));
      const newOnes = saved.filter((s) => !existingIds.has(s.id));
      return [...newOnes, ...prev];
    });
    return results;
  }

  async function handleSaveCreditNote(note) {
    await saveCreditNote(note, activeProfileId);
    setCreditNotes(prev => { const idx = prev.findIndex(n => n.id === note.id); return idx >= 0 ? prev.map(n => n.id === note.id ? note : n) : [note, ...prev]; });
  }
  async function handleDeleteCreditNote(id) {
    await deleteCreditNote(id);
    setCreditNotes(prev => prev.filter(n => n.id !== id));
  }

  // ── Supabase Realtime: auto-refresh projects on any DB change ──────────────
  useEffect(() => {
    if (!authUser?.id) return;
    const companyId = activeProfileId !== "default" ? activeProfileId : null;
    const refresh = () => { fetchProjects(companyId).then(setProjects).catch(() => {}); };
    const channel = supabase
      .channel(`projects-${activeProfileId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "projects", filter: `user_id=eq.${authUser.id}` }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "projects", filter: `user_id=eq.${authUser.id}` }, refresh)
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "projects" }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [authUser?.id, activeProfileId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Supabase Realtime: auto-refresh customers on any DB change ────────────
  useEffect(() => {
    if (!authUser?.id) return;
    const companyId = activeProfileId !== "default" ? activeProfileId : null;
    const refresh = () => { fetchCustomers(companyId).then(setCustomers).catch(() => {}); };
    const channel = supabase
      .channel(`customers-${activeProfileId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "customers", filter: `user_id=eq.${authUser.id}` }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "customers", filter: `user_id=eq.${authUser.id}` }, refresh)
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "customers" }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [authUser?.id, activeProfileId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Projects ──────────────────────────────────────────────────────────────
  async function handleSaveProject(project) {
    await saveProject(project, activeProfileId);
    setProjects(prev => {
      const idx = prev.findIndex(p => p.id === project.id);
      return idx >= 0 ? prev.map(p => p.id === project.id ? project : p) : [project, ...prev];
    });
  }

  async function handleDeleteProject(projectId) {
    await deleteProject(projectId);
    setProjects(prev => prev.filter(p => p.id !== projectId));
  }

  /**
   * Create a new invoice pre-filled for a milestone.
   * The invoice gets invoiceType="milestone" and carries project/milestone metadata.
   * After saving, the milestone's invoiceId is updated to link them.
   */
  function handleCreateMilestoneInvoice(project, milestone) {
    if (isUAECompany) {
      const base = createUAEInvoice(companyProfile);
      const doc = { ...base, currency: project.currency && project.currency !== "INR" ? project.currency : "AED",
        projectId: project.id, projectName: project.name, milestoneId: milestone.id, milestoneName: milestone.name,
        items: [{ ...base.items[0], description: milestone.name, details: project.name ? `Project: ${project.name}` : "", unitPrice: milestone.amount || 0, unit: "Service" }] };
      setCurrentInvoice(doc);
      previousPage.current = activePage;
      setActivePage("create");
      setPendingMilestoneLink({ projectId: project.id, milestoneId: milestone.id, invoiceId: doc.id });
      return;
    }
    const service = services[0] || null;
    const today = new Date().toISOString().slice(0, 10);
    const projectCurrency = project.currency || "INR";
    const newInv = {
      ...defaultInvoice,
      id: `INV-${Date.now()}`,
      invoiceType: "milestone",
      invoiceNumber: generateInvoiceNumber(service, drafts, activeFYRef.current),
      serviceId: service?.id || null,
      serviceName: service?.name || null,
      financial_year_id: activeFYRef.current?.id || null,
      declaration: companyProfile.defaultDeclaration || defaultInvoice.declaration,
      buyer: { ...defaultInvoice.buyer },
      consignee: { ...defaultInvoice.consignee },
      invoiceDate: today,
      currency: projectCurrency,
      projectId: project.id,
      projectName: project.name,
      milestoneId: milestone.id,
      milestoneName: milestone.name,
      milestoneAmount: milestone.amount,
      items: [{
        id: `item-${crypto.randomUUID()}`,
        description: milestone.name,
        details: project.name ? `Project: ${project.name}` : "",
        sac: "",
        hsn: "",
        quantity: 1,
        unit: "Service",
        rateInr: milestone.amount || 0,
      }],
    };
    setCurrentInvoice(newInv);
    previousPage.current = activePage;
    setActivePage("create");
    setPendingMilestoneLink({ projectId: project.id, milestoneId: milestone.id, invoiceId: newInv.id });
  }

  return (
    <FYProvider userId={authUser?.id} companyId={activeProfileId !== "default" ? activeProfileId : null}>
      <FYConsumer activeFYRef={activeFYRef} />
      <div className="app-shell">
        {typePickerOpen && <InvoiceTypePicker onSelect={handlePickInvoiceType} onClose={() => setTypePickerOpen(false)} onAIImport={() => { setTypePickerOpen(false); setAIImportOpen(true); }} />}
        {aiImportOpen && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ background: "var(--surface1, #fff)", borderRadius: 16, width: 600, maxWidth: "95vw", boxShadow: "0 8px 40px rgba(0,0,0,0.18)", overflow: "hidden" }}>
              <AIInvoiceImport onApply={handleAIImportApply} onCancel={() => setAIImportOpen(false)} />
            </div>
          </div>
        )}
        <Sidebar activePage={activePage} onNavigate={navigate} onCreateInvoice={handleCreateInvoice} authUser={authUser} onLogout={onLogout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userPlan={userPlan} companyProfiles={companyProfiles} activeProfileId={activeProfileId} onSwitchCompany={handleSwitchCompany} />
        <main className="main-content">
          {/* Admin-only view - show only admin page */}
          {isAdmin ? (
            <AdminPage onMenuToggle={() => setSidebarOpen(true)} />
          ) : (
            <>
          {(activePage === "dashboard" || (activePage === "create" && !currentInvoice)) && isUAECompany && !isLoading && (
            <Suspense fallback={<div className="page-body">Loading…</div>}>
              <UAEDashboardPage invoices={drafts} creditNotes={creditNotes} companyProfile={companyProfile}
                companyId={activeProfileId} onCreateInvoice={handleCreateInvoice} onOpenInvoice={handleOpenDraft}
                onNavigate={navigate} onMenuToggle={() => setSidebarOpen(true)} />
            </Suspense>
          )}
          {(activePage === "dashboard" || (activePage === "create" && !currentInvoice)) && (!isUAECompany || isLoading) && (
            isLoading
              ? <DashboardSkeleton onMenuToggle={() => setSidebarOpen(true)} />
              : <DashboardPage drafts={drafts} services={services} creditNotes={creditNotes}
                  onCreateInvoice={handleCreateInvoice} onMenuToggle={() => setSidebarOpen(true)} authUser={authUser}
                  onWhatsApp={(draft) => { setCurrentInvoice(draft); setWhatsappMode("invoice"); setWhatsappModalOpen(true); }}
                  companyId={activeProfileId !== "default" ? activeProfileId : null}
                  companyProfile={companyProfile} onOpenSettings={() => navigate("settings")} />
          )}
          {activePage === "invoices" && isUAECompany && (
            <Suspense fallback={<div className="page-body">Loading…</div>}>
              <UAEInvoicesPage invoices={drafts} creditNotes={creditNotes} onCreate={handleCreateInvoice} onOpen={handleOpenDraft}
                onDeleteDraft={handleDeleteDraft} onMenuToggle={() => setSidebarOpen(true)} />
            </Suspense>
          )}
          {activePage === "receipts" && isUAECompany && (
            <Suspense fallback={<div className="page-body">Loading…</div>}>
              <UAEReceiptsPage invoices={drafts} onOpen={handleOpenDraft} onMenuToggle={() => setSidebarOpen(true)} />
            </Suspense>
          )}
          {activePage === "create" && currentInvoice?.countryCode === "AE" && (
            <Suspense fallback={<div className="page-body">Loading…</div>}>
              <UAEInvoiceWorkspace
                invoice={currentInvoice} companyProfile={companyProfile} customers={customers} bankAccounts={bankAccounts}
                allInvoices={drafts} creditNotes={creditNotes}
                onChange={setCurrentInvoice} onSave={handleSaveUAEInvoice}
                onBack={() => navigate(previousPage.current && previousPage.current !== "create" ? previousPage.current : "invoices")}
                onCreateCreditNote={(inv) => { setPendingCNInvoice(inv); navigate("credit-notes"); }}
                onBackupToDrive={(el, doc) => backupToDrive(el, doc, "Invoices")}
                onAutoBackup={(getEl, doc) => autoBackupToDrive(getEl, doc, "Invoices")}
                onMenuToggle={() => setSidebarOpen(true)} notify={notify} />
            </Suspense>
          )}
          {activePage === "invoices" && !isUAECompany && (
            <InvoicesPage drafts={drafts} services={services} creditNotes={creditNotes} searchValue={searchValue} onSearchChange={setSearchValue}
              onCreateInvoice={handleCreateInvoice} onOpenDraft={handleOpenDraft} onDeleteDraft={handleDeleteDraft} onBulkDeleteDrafts={handleBulkDeleteDrafts}
              onWhatsApp={(draft) => { setCurrentInvoice(draft); setWhatsappMode("invoice"); setWhatsappModalOpen(true); }}
              onCopyInvoice={handleCopyInvoice} onMenuToggle={() => setSidebarOpen(true)}
              companyProfile={companyProfile} bankAccounts={bankAccounts} customers={customers} />
          )}
          {activePage === "receipts" && !isUAECompany && (
            <ReceiptsPage drafts={drafts} companyProfile={companyProfile} onMenuToggle={() => setSidebarOpen(true)} onSaveInvoice={handleSaveReceiptEdit} />
          )}
          {activePage === "financial-years" && (
            <FinancialYearsPage
              onMenuToggle={() => setSidebarOpen(true)}
              authUser={authUser}
              companyId={activeProfileId !== "default" ? activeProfileId : null}
              drafts={drafts}
              onNavigate={navigate}
            />
          )}
          {activePage === "create" && currentInvoice && currentInvoice.countryCode !== "AE" && (
            <>
            {/* FY closed warning banner */}
            {(() => {
              const invFY = activeFYRef.current;
              const isClosed = invFY?.is_closed || false;
              return isClosed ? (
                <div className="fy-closed-banner">
                  <Lock size={14} />
                  <strong>This financial year ({invFY.title}) is closed.</strong>
                  {" "}Invoice creation and editing are disabled. Switch to an active FY to create invoices.
                </div>
              ) : null;
            })()}
            <CreateInvoicePage invoice={currentInvoice} companyProfile={companyProfile} invoiceRef={invoiceRef}
              onSave={handleSaveInvoice} onBack={() => navigate(previousPage.current || "invoices")} onCopy={() => handleCopyInvoice(currentInvoice)} onMenuToggle={() => setSidebarOpen(true)} bankAccounts={bankAccounts}>
              <InvoiceEditor
                invoice={currentInvoice}
                services={services}
                companyProfile={companyProfile}
                customers={customers}
                bankAccounts={bankAccounts}
                drafts={drafts}
                authToken={authToken}
                onInvoiceUpdated={(updated) => {
                  setCurrentInvoice(updated);
                  setDrafts(prev => prev.map(d => d.id === updated.id ? updated : d));
                }}
                onServiceChange={(service) => {
                  const newNumber = generateInvoiceNumber(service, drafts, activeFYRef.current);
                  setCurrentInvoice((prev) => ({ ...prev, serviceId: service?.id || null, serviceName: service?.name || null, invoiceNumber: newNumber }));
                }}
                onInvoiceChange={(field, value) => {
                  setCurrentInvoice((prev) => {
                    const updated = { ...prev, [field]: value };
                    // Auto-save when payment status changes
                    if (field === "paymentStatus") {
                      setTimeout(async () => {
                        try {
                          const savedInvoice = { ...updated, savedAt: new Date().toISOString() };
                          await saveInvoice(savedInvoice, activeProfileId);
                          setDrafts((prevDrafts) => {
                            const idx = prevDrafts.findIndex((d) => d.id === savedInvoice.id);
                            return idx >= 0 ? prevDrafts.map((d) => (d.id === savedInvoice.id ? savedInvoice : d)) : [savedInvoice, ...prevDrafts];
                          });
                          setSaveMessage("Payment status saved."); 
                          setTimeout(() => setSaveMessage(""), 2000);
                        } catch (err) {
                          console.error("Auto-save failed:", err);
                        }
                      }, 100);
                      if (value === "Paid") {
                        setReceiptModalOpen(true);
                      }
                    }
                    return updated;
                  });
                }}
                onBuyerChange={(field, value) => setCurrentInvoice((prev) => ({ ...prev, buyer: { ...prev.buyer, [field]: value } }))}
                onConsigneeChange={(field, value) => setCurrentInvoice((prev) => ({ ...prev, consignee: { ...prev.consignee, [field]: value } }))}
                onItemChange={(id, field, value) => setCurrentInvoice((prev) => ({ ...prev, items: prev.items.map((it) => it.id === id ? { ...it, [field]: value } : it) }))}
                onAddItem={() => setCurrentInvoice((prev) => ({ ...prev, items: [...prev.items, { id: `item-${crypto.randomUUID()}`, description: "", details: "", sac: "", hsn: "", quantity: 1, unit: "Service", rateInr: 0 }] }))}
                onRemoveItem={(id) => setCurrentInvoice((prev) => ({ ...prev, items: prev.items.filter((it) => it.id !== id) }))}
              />
            </CreateInvoicePage>
            <div className="invoice-action-bar">
              {saveMessage && <span className="settings-feedback">{saveMessage}</span>}
              <button className="secondary-button" type="button" onClick={handleDownloadPdf}><Download size={15} /> Download PDF</button>
              <button className="secondary-button" type="button" title="Upload this invoice PDF to Google Drive"
                onClick={() => backupToDrive(invoiceRef.current, currentInvoice, "Invoices")}>
                <FolderOpen size={15} /> Save to Drive
              </button>
              {currentInvoice?.paymentStatus === "Paid" && (
                <button className="secondary-button" type="button" onClick={() => setReceiptModalOpen(true)} style={{ color: "#16a34a", borderColor: "#16a34a" }}>
                  <CheckCircle size={15} /> View Receipt
                </button>
              )}
              {(() => {
                const linkedCN = creditNotes.find(cn =>
                  cn.linkedInvoiceId === currentInvoice?.id && cn.status === "Applied"
                );
                return linkedCN ? (
                  <button className="secondary-button" type="button"
                    style={{ color: "#0ea5e9", borderColor: "#0ea5e9" }}
                    onClick={() => setCombinedPdfOpen(true)}>
                    <Download size={15} /> Download Package
                  </button>
                ) : null;
              })()}
              <button className="secondary-button" type="button" style={{ color: "#dc2626", borderColor: "#dc2626" }}
                onClick={() => { setPendingCNInvoice(currentInvoice); navigate("credit-notes"); }}>
                <ReceiptText size={15} /> Credit Note
              </button>
              <button className="primary-button" type="button" onClick={() => { setSendFeedback(""); setSendModalOpen(true); }}><Send size={15} /> Send Invoice</button>
              <button className="secondary-button" type="button" style={{ color: "#16a34a", borderColor: "#25D366" }} onClick={() => { setWhatsappMode("invoice"); setWhatsappModalOpen(true); }}>
                <MessageCircle size={15} /> WhatsApp
              </button>
            </div>
            {receiptModalOpen && <ReceiptModal invoice={currentInvoice} companyProfile={companyProfile}
              onClose={() => setReceiptModalOpen(false)} />}
            {sendModalOpen && <SendInvoiceModal 
              invoice={currentInvoice} 
              companyProfile={companyProfile} 
              templates={emailTemplates}
              onClose={() => setSendModalOpen(false)} 
              onSend={handleSendInvoice}
              loading={sendLoading}
              feedback={sendFeedback}
            />}
            {combinedPdfOpen && (() => {
              const linkedCN = creditNotes.find(cn => cn.linkedInvoiceId === currentInvoice?.id && cn.status === "Applied");
              return linkedCN ? (
                <CombinedPdfModal
                  invoice={currentInvoice}
                  creditNote={linkedCN}
                  companyProfile={companyProfile}
                  invoiceRef={invoiceRef}
                  onClose={() => setCombinedPdfOpen(false)}
                />
              ) : null;
            })()}
          </>
        )}
        {activePage === "settings" && (
          <CompanySettingsPage onSaveSettings={handleSaveSettings} saveMessage={saveMessage} onMenuToggle={() => setSidebarOpen(true)}>
            <PlanCard userPlan={userPlan} onPlanChange={setUserPlan} authUser={authUser} />
            <CompanyProfileCard
              companyProfile={companyProfile}
              companyProfiles={companyProfiles}
              activeProfileId={activeProfileId}
              userPlan={userPlan}
              onSwitchProfile={(id) => setActiveProfileId(id)}
              onAddProfile={(countryCode = "IN") => {
                const limit = { starter: 1, growth: 3, pro: 5 }[userPlan?.planId || "starter"] ?? 1;
                if (companyProfiles.length >= limit) return; // already blocked by UI, double-guard
                const newId = `profile-${crypto.randomUUID()}`;
                const base = { ...defaultCompanyProfile, name: "New Company" };
                // India keeps the exact previous defaults; other countries get their country patch
                // and none of the sample Indian address/bank values.
                const profile_data = countryCode === "IN"
                  ? base
                  : {
                      ...base,
                      addressLine1: "", addressLine2: "", email: "", phone: "", city: "", state: "",
                      bankName: "", accountNumber: "", branch: "", ifsc: "", swiftCode: "", accountType: "",
                      ...countryDefaultsPatch(countryCode, base),
                    };
                const nextProfiles = [...companyProfiles, { id: newId, profile_data }];
                setCompanyProfiles(nextProfiles);
                persistActiveProfile(newId);
                // Load the new company's (empty) data the same way a workspace switch does,
                // so the previous company's invoices are not shown under the new company.
                setCurrentInvoice(null);
                setDrafts([]); setCreditNotes([]); setCustomers([]); setProjects([]);
                loadCompanyData(newId, nextProfiles);
                logComplianceEvent({ companyId: newId, action: "company.created", entityType: "company",
                  entityId: newId, details: { countryCode } });
              }}
              onCountryChange={handleCompanyCountryChange}
              onDeleteProfile={(id) => {
                if (companyProfiles.length <= 1) return;
                const remaining = companyProfiles.filter(p => p.id !== id);
                setCompanyProfiles(remaining);
                persistActiveProfile(remaining[0].id);
              }}
              onCompanyChange={(field, value) => setCompanyProfile((prev) => ({ ...prev, [field]: value }))}
              onLogoUpload={(e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = () => setCompanyProfile((prev) => ({ ...prev, logo: reader.result }));
                reader.readAsDataURL(file);
              }}
              onQrUpload={(e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = () => setCompanyProfile((prev) => ({ ...prev, qrCode: reader.result }));
                reader.readAsDataURL(file);
              }}
              onSignatureUpload={(e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = () => setCompanyProfile((prev) => ({ ...prev, signatureImage: reader.result }));
                reader.readAsDataURL(file);
              }}
              onStampUpload={(e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = () => setCompanyProfile((prev) => ({ ...prev, stampImage: reader.result }));
                reader.readAsDataURL(file);
              }}
              onReset={() => setCompanyProfile(defaultCompanyProfile)}
            />
            <ServicesCard services={services} onServicesChange={handleServicesChange} />
            <BankAccountsCard bankAccounts={bankAccounts} onBankAccountsChange={handleBankAccountsChange} onSave={handleSaveBankAccounts} />
            <GoogleDriveCard
              companyId={activeProfileId}
              companyName={companyProfile.name}
              autoBackup={driveAutoBackup}
              onAutoBackupChange={handleDriveAutoBackupChange}
              onBackupAll={handleBackupAllToDrive}
              documentCount={driveBackupCandidates.length}
            />
          </CompanySettingsPage>
        )}
        {activePage === "templates" && (
          <EmailTemplatesPage templates={emailTemplates} onTemplatesChange={handleTemplatesChange} onMenuToggle={() => setSidebarOpen(true)} />
        )}
        {activePage === "import" && (
          <ImportInvoicePage onSave={handleImportInvoice} onMenuToggle={() => setSidebarOpen(true)} />
        )}
        {activePage === "csv-import" && isUAECompany && (
          <>
            <PageTopbar title="Bulk CSV Import" onMenuToggle={() => setSidebarOpen(true)} />
            <div className="page-body"><Notice tone="warn">Bulk CSV import creates Indian GST invoices and is available for Indian companies. For this UAE company, create invoices from <b>New Invoice</b>.</Notice></div>
          </>
        )}
        {activePage === "csv-import" && !isUAECompany && (
          <CsvBulkInvoicePage
            onBulkSave={handleBulkSaveInvoices}
            onMenuToggle={() => setSidebarOpen(true)}
            companyProfile={companyProfile}
            bankAccounts={bankAccounts}
            services={services}
            activeFY={activeFYRef.current}
            drafts={drafts}
          />
        )}
        {activePage === "customers" && (
          <CustomersPage customers={customers} onCustomersChange={setCustomers} onMenuToggle={() => setSidebarOpen(true)}
            companyProfile={companyProfile} companyId={activeProfileId} />
        )}
        {activePage === "projects" && (
          <ProjectsPage
            projects={projects}
            invoices={drafts}
            onSave={handleSaveProject}
            onDelete={handleDeleteProject}
            onCreateMilestoneInvoice={handleCreateMilestoneInvoice}
            onMenuToggle={() => setSidebarOpen(true)}
            Topbar={Topbar}
          />
        )}
        {activePage === "credit-notes" && isUAECompany && (
          <Suspense fallback={<div className="page-body">Loading…</div>}>
            <UAECreditNotesPage creditNotes={creditNotes} invoices={drafts} companyProfile={companyProfile} bankAccounts={bankAccounts}
              pendingInvoice={pendingCNInvoice} onPendingConsumed={() => setPendingCNInvoice(null)}
              onSave={handleSaveUAECreditNote} onDelete={handleDeleteCreditNote} onMenuToggle={() => setSidebarOpen(true)} notify={notify}
              onBackupToDrive={(el, doc) => backupToDrive(el, doc, "Credit Notes")}
              onAutoBackup={(getEl, doc) => autoBackupToDrive(getEl, doc, "Credit Notes")} />
          </Suspense>
        )}
        {activePage === "credit-notes" && !isUAECompany && (
          <CreditNotePage
            creditNotes={creditNotes}
            invoices={drafts}
            companyProfile={companyProfile}
            pendingInvoice={pendingCNInvoice}
            onPendingConsumed={() => setPendingCNInvoice(null)}
            onSave={handleSaveCreditNote}
            onDelete={handleDeleteCreditNote}
            onMenuToggle={() => setSidebarOpen(true)}
          />
        )}

        {/* Expense Management Pages */}
        {activePage === "expense-dashboard" && (
          <Suspense fallback={<div>Loading...</div>}>
            <ExpenseDashboardPage
              onMenuToggle={() => setSidebarOpen(true)}
              companyId={activeProfileId !== "default" ? activeProfileId : null}
            />
          </Suspense>
        )}
        {activePage === "expenses" && (
          <Suspense fallback={<div>Loading...</div>}>
            <ExpensesPage
              onMenuToggle={() => setSidebarOpen(true)}
              companyId={activeProfileId !== "default" ? activeProfileId : null}
              countryCode={resolveCompanyCountry(companyProfile)}
            />
          </Suspense>
        )}
        {activePage === "expense-approvals" && (
          <Suspense fallback={<div>Loading...</div>}>
            <ExpenseApprovalsPage
              onMenuToggle={() => setSidebarOpen(true)}
              companyId={activeProfileId !== "default" ? activeProfileId : null}
            />
          </Suspense>
        )}
        {activePage === "expense-reports" && (
          <Suspense fallback={<div>Loading...</div>}>
            <ExpenseReportsPage
              onMenuToggle={() => setSidebarOpen(true)}
              companyId={activeProfileId !== "default" ? activeProfileId : null}
            />
          </Suspense>
        )}
        {activePage === "employees" && (
          <Suspense fallback={<div>Loading...</div>}>
            <EmployeesPage
              onMenuToggle={() => setSidebarOpen(true)}
              companyId={activeProfileId !== "default" ? activeProfileId : null}
            />
          </Suspense>
        )}
        {/* ── Multi-country compliance pages ── */}
        {["vat-reports", "einvoicing", "delivery-docs"].includes(activePage) && !isUAECompany && (
          <>
            <PageTopbar title="Not available for this company" onMenuToggle={() => setSidebarOpen(true)} />
            <div className="page-body"><Notice>This page is for UAE companies. Switch to a UAE workspace to use VAT reports, eInvoicing and delivery notes.</Notice></div>
          </>
        )}
        {activePage === "eway-bills" && isUAECompany && (
          <>
            <PageTopbar title="Not available for this company" onMenuToggle={() => setSidebarOpen(true)} />
            <div className="page-body"><Notice>E-way bills are an Indian GST requirement. For UAE shipments use Delivery Notes.</Notice></div>
          </>
        )}
        {activePage === "vat-reports" && isUAECompany && (
          <Suspense fallback={<div className="page-body">Loading…</div>}>
            <VATReportsPage invoices={drafts} creditNotes={creditNotes} customers={customers} companyProfile={companyProfile}
              companyId={activeProfileId} onMenuToggle={() => setSidebarOpen(true)} />
          </Suspense>
        )}
        {activePage === "einvoicing" && isUAECompany && (
          <Suspense fallback={<div className="page-body">Loading…</div>}>
            <EInvoicingPage invoices={drafts} creditNotes={creditNotes} companyProfile={companyProfile} companyId={activeProfileId}
              bankAccounts={bankAccounts} onSaveInvoice={(d) => handleSaveUAEInvoice(d)} onSaveCreditNote={(n) => handleSaveUAECreditNote(n)}
              onSaveSettings={handleSaveEInvoiceSettings} onMenuToggle={() => setSidebarOpen(true)} notify={notify} />
          </Suspense>
        )}
        {activePage === "delivery-docs" && isUAECompany && (
          <Suspense fallback={<div className="page-body">Loading…</div>}>
            <DeliveryDocsPage invoices={drafts} companyProfile={companyProfile} companyId={activeProfileId}
              onMenuToggle={() => setSidebarOpen(true)} notify={notify} />
          </Suspense>
        )}
        {activePage === "eway-bills" && !isUAECompany && (
          <Suspense fallback={<div className="page-body">Loading…</div>}>
            <EWayBillPage invoices={drafts} companyProfile={companyProfile} companyId={activeProfileId}
              onMenuToggle={() => setSidebarOpen(true)} notify={notify} />
          </Suspense>
        )}
        {activePage === "expense-categories" && (
          <Suspense fallback={<div>Loading...</div>}>
            <ExpenseCategoriesPage
              onMenuToggle={() => setSidebarOpen(true)}
              companyId={activeProfileId !== "default" ? activeProfileId : null}
            />
          </Suspense>
        )}
        </>
        )}
        </main>
      </div>
      {/* Global WhatsApp modal — accessible from any page */}
      {whatsappModalOpen && currentInvoice && (
        <WhatsAppModal
          invoice={currentInvoice}
          companyProfile={companyProfile}
          onClose={() => setWhatsappModalOpen(false)}
          onGeneratePdf={handleWhatsAppDownloadPdf}
          customers={customers}
          companyId={activeProfileId !== "default" ? activeProfileId : null}
          bankAccounts={bankAccounts}
          mode={whatsappMode}
        />
      )}
      {/* April 1 Indian FY popup — not shown for UAE companies (their FY is configurable) */}
      {!isUAECompany && <FYNewFYPopupWrapper companyId={activeProfileId !== "default" ? activeProfileId : null} onNavigate={navigate} />}

      {/* AI Assistant — floating chat widget */}
      {!isAdmin && <AIAssistant companyId={activeProfileId !== "default" ? activeProfileId : null} />}

      {/* ── Toast notifications (real-time + user actions) ── */}
      <ToastContainer toasts={toast.toasts} removeToast={toast.removeToast} />
    </FYProvider>
  );
}

// Public website pages (MarketingSite). "/" stays the "landing" state.
const SITE_PATHS = {
  "/features": "features",
  "/gst-billing-software": "india",
  "/uae-vat-invoicing": "uae",
  "/plans": "pricing",
  "/about": "about",
  "/contact": "contact",
};

// Map URL paths to auth states (for unauthenticated pages)
const PATH_TO_AUTH_STATE = {
  "/login": "login",
  "/register": "register",
  "/forgot-password": "forgot-password",
  "/reset-password": "reset-password",
  "/pricing": "onboarding",
  "/gst-calculator": "gst-calculator",
  "/emi-calculator": "emi-calculator",
  ...Object.fromEntries(Object.entries(SITE_PATHS).map(([path, page]) => [path, `site:${page}`])),
};

function setAuthRoute(state) {
  const pathMap = {
    landing: "/",
    login: "/login",
    register: "/register",
    "forgot-password": "/forgot-password",
    "reset-password": "/reset-password",
    onboarding: "/pricing",
    "gst-calculator": "/gst-calculator",
    "emi-calculator": "/emi-calculator",
    ...Object.fromEntries(Object.entries(SITE_PATHS).map(([path, page]) => [`site:${page}`, path])),
  };
  const path = pathMap[state];
  if (path && window.location.pathname !== path) {
    window.history.pushState({}, "", path);
  }
}

// Capture the intended app URL before any auth redirect happens.
// Only save it if it's a real app route (not an auth page or root).
const APP_ROUTE_PATHS = new Set(Object.values(PAGE_ROUTES));
const _initialPath = window.location.pathname;
const intendedPath = APP_ROUTE_PATHS.has(_initialPath) ? _initialPath : null;

export default function App() {
  const [authState, setAuthState] = useState(() => {
    // Restore auth page from URL on refresh
    const fromPath = PATH_TO_AUTH_STATE[window.location.pathname];
    return fromPath || "loading";
  });
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authFeedback, setAuthFeedback] = useState("");

  function navigate(state) {
    setAuthFeedback("");
    setAuthState(state);
    setAuthRoute(state);
  }

  useEffect(() => {
    function handlePopState() {
      const pathname = window.location.pathname;
      const authState = PATH_TO_AUTH_STATE[pathname];
      if (authState) {
        setAuthFeedback("");
        setAuthState(authState);
      } else if (pathname === "/") {
        setAuthFeedback("");
        setAuthState("landing");
      }
      // If it's an app route (/dashboard etc.) and we're in auth state, ignore —
      // the user isn't logged in so we stay put; browser will show current auth page.
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    // Track whether we're in a password recovery flow to block SIGNED_IN from auto-logging in
    let inPasswordRecovery = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        inPasswordRecovery = true;
        setAuthState("reset-password");
        window.history.replaceState({}, "", "/reset-password");
        return;
      }
      

      if (event === "SIGNED_IN") {
        // Block auto-login if we're in password recovery flow or on reset-password page
        if (inPasswordRecovery || window.location.pathname === "/reset-password") {
          setAuthState("reset-password");
          return;
        }
        if (session) {
          const user = {
            id: session.user.id,
            name: session.user.user_metadata?.name || session.user.email,
            email: session.user.email,
          };

          // Check if this is an employee login (role set in user_metadata at account creation)
          const isEmployee = session.user.user_metadata?.role === "employee";

          if (isEmployee) {
            // Employee — limited dashboard only
            setAuthUser({ ...user, role: "employee", employee_id: session.user.user_metadata?.employee_id });
            setAuthLoading(false);
            setAuthState("employee");
            window.history.replaceState({}, "", "/employee-dashboard");
            return;
          }

          setAuthUser(user);
          setAuthLoading(false);

          // Check whether this user already has a plan.
          // New users (no plan in DB) → onboarding pricing page.
          // Returning users (plan exists) → dashboard as before.
          fetchUserPlan().then((plan) => {
            if (!plan) {
              // Brand-new user — show the pricing/onboarding page
              setAuthState("onboarding");
              window.history.replaceState({}, "", "/pricing");
            } else {
              setAuthState("app");
              window.history.replaceState({}, "", intendedPath || "/dashboard");
            }
          }).catch(() => {
            // If the plan fetch fails for any reason, fall through to the dashboard
            setAuthState("app");
            window.history.replaceState({}, "", intendedPath || "/dashboard");
          });
        }
        return;
      }

      if (event === "USER_UPDATED") {
        // Password was successfully updated — clear recovery flag, go to login
        inPasswordRecovery = false;
        return;
      }

      if (event === "SIGNED_OUT") {
        inPasswordRecovery = false;
        setAuthUser(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Skip if we're on a known auth page
    if (PATH_TO_AUTH_STATE[window.location.pathname]) return;
    // Skip if URL hash contains a recovery token — onAuthStateChange will handle it
    if (window.location.hash.includes("type=recovery")) return;
    // Skip if URL hash contains an OAuth session token — onAuthStateChange SIGNED_IN will handle it.
    // Without this guard, getAuthenticatedUser() races with the Supabase SDK parsing the hash,
    // and on a cold load (production redirect from Google) the session isn't stored yet,
    // so getAuthenticatedUser() returns null and the user is sent back to the landing page.
    if (window.location.hash.includes("access_token")) return;
    getAuthenticatedUser().then((user) => {
      if (user) {
        setAuthUser(user);
        setAuthState("app");
        if (intendedPath) window.history.replaceState({}, "", intendedPath);
      }
      else { setAuthState("landing"); window.history.replaceState({}, "", "/"); }
    });
  }, []);

  async function handleLogin(credentials) {
    if (authLoading) return; // guard against double-submit (StrictMode / fast clicks)
    setAuthLoading(true); setAuthFeedback("");
    try {
      await loginUser(credentials);
      // Navigation is handled by onAuthStateChange SIGNED_IN — no need to setAuthUser here
    } catch (err) {
      setAuthFeedback(err.message || "Login failed. Check your credentials.");
      setAuthLoading(false);
    }
    // Note: setAuthLoading(false) on success is handled after SIGNED_IN fires
  }

  async function handleRegister(credentials) {
    if (credentials.password !== credentials.confirmPassword) {
      setAuthFeedback("Passwords do not match."); return;
    }
    setAuthLoading(true); setAuthFeedback("");
    try {
      const user = await registerUser(credentials);
      setAuthUser(user);
      // New users go to the onboarding pricing page before the dashboard
      setAuthState("onboarding");
      window.history.replaceState({}, "", "/pricing");
    } catch (err) {
      setAuthFeedback(err.message || "Registration failed. Try again.");
    } finally { setAuthLoading(false); }
  }

  async function handleLogout() { await logoutUser(); setAuthUser(null); navigate("landing"); }

  // Called by OnboardingPricingPage when the user picks a plan or clicks "Skip".
  // planRecord is null if they skipped — the Starter trial auto-activates on first dashboard load.
  function handleOnboardingComplete(planRecord) {
    // planRecord is already saved to the DB by PlanCard/activatePlan — nothing to write here
    setAuthState("app");
    window.history.replaceState({}, "", "/dashboard");
  }

  async function handleGoogleLogin() {
    setAuthLoading(true); setAuthFeedback("");
    try {
      await loginWithGoogle(); // redirects browser, no further action needed
    } catch (err) {
      setAuthFeedback(err.message || "Google sign-in failed.");
      setAuthLoading(false);
    }
  }

  async function handleForgotPassword(email) {
    setAuthLoading(true); setAuthFeedback("");
    try {
      await sendPasswordResetEmail(email);
      setAuthFeedback("Reset link sent. Check your email.");
    } catch (err) {
      setAuthFeedback(err.message || "Failed to send reset email.");
    } finally { setAuthLoading(false); }
  }

  async function handleResetPassword(newPassword) {
    setAuthLoading(true); setAuthFeedback("");
    try {
      await updatePassword(newPassword);
      setAuthFeedback("Password updated successfully.");
      // Sign out after reset so the session doesn't auto-login
      setTimeout(async () => {
        await logoutUser();
        setAuthUser(null);
        navigate("login");
      }, 2000);
    } catch (err) {
      setAuthFeedback(err.message || "Failed to update password.");
    } finally { setAuthLoading(false); }
  }

  if (authState === "loading") {
    return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "var(--bg)" }}><div style={{ color: "var(--muted)", fontSize: "0.9rem" }}>Loading...</div></div>;
  }
  // Public website (multi-page). The previous single-page LandingPage.jsx is kept in the repo, unused.
  if (authState === "landing" || authState.startsWith("site:")) {
    const sitePage = authState === "landing" ? "home" : authState.slice(5);
    return (
      <MarketingSite
        page={sitePage}
        onNavigate={(p) => navigate(p === "home" ? "landing" : `site:${p}`)}
        onLogin={() => navigate("login")}
        onSignUp={() => navigate("register")}
        onGSTCalculator={() => navigate("gst-calculator")}
        onEMICalculator={() => navigate("emi-calculator")}
      />
    );
  }
  if (authState === "gst-calculator") return <GSTCalculatorPage onBack={() => navigate("landing")} onLogin={() => navigate("login")} onGetStarted={() => navigate("register")} onEMICalculator={() => navigate("emi-calculator")} />;
  if (authState === "emi-calculator") return <EMICalculatorPage onBack={() => navigate("landing")} onLogin={() => navigate("login")} onGetStarted={() => navigate("register")} onGSTCalculator={() => navigate("gst-calculator")} />;
  if (authState === "login")   return <LoginPage onLogin={handleLogin} onShowRegister={() => navigate("register")} onShowForgotPassword={() => navigate("forgot-password")} onGoogleLogin={handleGoogleLogin} loading={authLoading} feedback={authFeedback} />;
  if (authState === "register") return <RegisterPage onRegister={handleRegister} onShowLogin={() => navigate("login")} onGoogleLogin={handleGoogleLogin} loading={authLoading} feedback={authFeedback} />;
  if (authState === "forgot-password") return <ForgotPasswordPage onSend={handleForgotPassword} onBackToLogin={() => navigate("login")} loading={authLoading} feedback={authFeedback} />;
  if (authState === "reset-password") return <ResetPasswordPage onReset={handleResetPassword} loading={authLoading} feedback={authFeedback} />;
  if (authState === "onboarding") return <OnboardingPricingPage authUser={authUser} onComplete={handleOnboardingComplete} />;
  if (authState === "employee") return <EmployeeDashboard employee={authUser} onLogout={handleLogout} />;
  return <InvoiceStudio authUser={authUser} onLogout={handleLogout} />;
}