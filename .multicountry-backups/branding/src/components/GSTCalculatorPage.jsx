import { useState, useRef, useEffect } from "react";
import { ChevronRight, ChevronDown, RotateCcw, Menu, X } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";

const GST_RATES = [0, 5, 12, 18, 28];
const NAV_LINKS = ["Features", "About", "Services", "Pricing", "Contact"];
const COLORS = {
  base: "#10b981",
  cgst: "#0ea5e9",
  sgst: "#8b5cf6",
  igst: "#f59e0b",
  total: "#ef4444",
};

function CalcNavbar({ onBack, onLogin, onGetStarted, onGSTCalculator, onEMICalculator }) {
  const [calcOpen, setCalcOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileCalcOpen, setMobileCalcOpen] = useState(false);
  const calcDropRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClick(e) {
      if (calcDropRef.current && !calcDropRef.current.contains(e.target)) {
        setCalcOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleScroll(id) {
    onBack();
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }

  return (
    <nav className="lp-nav">
      <div className="lp-nav-inner">
        <div className="lp-brand">
          <img src="/assets/sbdlogo.png" alt="Smart Billing Desk" style={{ height: 42, width: "auto" }} />
        </div>
        <ul className="lp-nav-links">
          {NAV_LINKS.map((l) => (
            <li key={l}>
              <button className="lp-nav-link" onClick={() => handleScroll(l.toLowerCase())}>{l}</button>
            </li>
          ))}
          {/* Calculators dropdown */}
          <li className="lp-nav-dropdown-wrap" ref={calcDropRef}>
            <button
              className={`lp-nav-link lp-nav-link--dropdown lp-nav-link--active-page`}
              onClick={() => setCalcOpen((v) => !v)}
              aria-expanded={calcOpen}
              aria-haspopup="true"
            >
              Calculators
              <ChevronDown size={13} className={`lp-nav-chevron${calcOpen ? " rotated" : ""}`} />
            </button>
            {calcOpen && (
              <div className="lp-nav-dropdown">
                <button
                  className="lp-nav-dropdown-item lp-nav-dropdown-item--active"
                  onClick={() => { setCalcOpen(false); onGSTCalculator && onGSTCalculator(); }}
                >
                  <div className="lp-nav-dropdown-item-icon lp-nav-dd-gst">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                  </div>
                  <div className="lp-nav-dropdown-item-text">
                    <span className="lp-nav-dd-title">GST Calculator</span>
                    <span className="lp-nav-dd-sub">Calculate tax on any amount</span>
                  </div>
                </button>
                <button
                  className="lp-nav-dropdown-item"
                  onClick={() => { setCalcOpen(false); onEMICalculator && onEMICalculator(); }}
                >
                  <div className="lp-nav-dropdown-item-icon lp-nav-dd-emi">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                  </div>
                  <div className="lp-nav-dropdown-item-text">
                    <span className="lp-nav-dd-title">EMI Calculator</span>
                    <span className="lp-nav-dd-sub">Plan your loan repayments</span>
                  </div>
                </button>
              </div>
            )}
          </li>
        </ul>
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button className="lp-outline-btn lp-nav-outline" onClick={onLogin}>Login</button>
          <button className="lp-cta-btn" onClick={onGetStarted}>Get Started <ChevronRight size={15} /></button>
        </div>
        <button className="lp-hamburger" onClick={() => setMenuOpen((v) => !v)} aria-label="Toggle menu">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {menuOpen && (
        <div className="lp-mobile-menu">
          {NAV_LINKS.map((l) => (
            <button key={l} className="lp-mobile-link" onClick={() => { handleScroll(l.toLowerCase()); setMenuOpen(false); }}>{l}</button>
          ))}
          {/* Mobile calculators accordion */}
          <button
            className="lp-mobile-link lp-mobile-link--parent lp-mobile-link--active"
            onClick={() => setMobileCalcOpen((v) => !v)}
          >
            Calculators
            <ChevronDown size={14} className={`lp-mobile-chevron${mobileCalcOpen ? " rotated" : ""}`} />
          </button>
          {mobileCalcOpen && (
            <div className="lp-mobile-subnav">
              <button className="lp-mobile-sublink lp-mobile-sublink--active" onClick={() => { onGSTCalculator(); setMenuOpen(false); }}>
                GST Calculator
              </button>
              <button className="lp-mobile-sublink" onClick={() => { onEMICalculator(); setMenuOpen(false); }}>
                EMI Calculator
              </button>
            </div>
          )}
          <button className="lp-mobile-link" onClick={onLogin}>Login</button>
          <button className="lp-cta-btn" style={{ width: "100%", justifyContent: "center" }} onClick={onGetStarted}>Get Started Free</button>
        </div>
      )}
    </nav>
  );
}

export default function GSTCalculatorPage({ onBack, onLogin, onGetStarted, onEMICalculator }) {
  const [mode, setMode] = useState("exclusive");
  const [amount, setAmount] = useState("10000");
  const [rate, setRate] = useState(18);

  const num = parseFloat(amount) || 0;

  let baseAmount = 0, gstAmount = 0, totalAmount = 0;
  if (mode === "exclusive") {
    baseAmount = num;
    gstAmount = (num * rate) / 100;
    totalAmount = num + gstAmount;
  } else {
    totalAmount = num;
    baseAmount = (num * 100) / (100 + rate);
    gstAmount = totalAmount - baseAmount;
  }

  const cgst = gstAmount / 2;
  const sgst = gstAmount / 2;

  const fmt = (v) =>
    v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function handleReset() {
    setAmount("10000");
    setRate(18);
    setMode("exclusive");
  }

  // Bar chart data for breakdown
  const barData = [
    { name: "Base Amount", value: baseAmount, fill: COLORS.base },
    { name: `CGST (${rate / 2}%)`, value: cgst, fill: COLORS.cgst },
    { name: `SGST (${rate / 2}%)`, value: sgst, fill: COLORS.sgst },
    { name: `IGST (${rate}%)`, value: gstAmount, fill: COLORS.igst },
  ];

  // Pie chart for tax breakdown
  const pieData = gstAmount > 0 ? [
    { name: "Base Amount", value: baseAmount, color: COLORS.base },
    { name: "GST", value: gstAmount, color: COLORS.igst },
  ] : [];

  return (
    <div className="calc-page-root">
      <CalcNavbar
        onBack={onBack}
        onLogin={onLogin}
        onGetStarted={onGetStarted}
        onGSTCalculator={() => {}}
        onEMICalculator={onEMICalculator}
      />

      <div className="calc-page-body calc-page-body--wide">
        {/* Breadcrumb */}
        <div className="calc-breadcrumb">
          <button className="calc-breadcrumb-link" onClick={onBack}>Home</button>
          <span className="calc-breadcrumb-sep">/</span>
          <span className="calc-breadcrumb-current">GST Calculator</span>
        </div>

        {/* Page header */}
        <div className="calc-page-header">
          <h1 className="calc-page-title">GST Calculator</h1>
          <p className="calc-page-sub">
            Instantly calculate Goods &amp; Services Tax on any amount. Supports all GST slabs — add tax on a base price or extract it from a total.
          </p>
        </div>

        <div className="calc-layout-3col">
          {/* Left — Calculator Inputs */}
          <div className="calc-main-card">
            <div className="calc-card-title">Calculation Mode</div>

            {/* Mode tabs */}
            <div className="calc-tabs">
              <button
                className={`calc-tab${mode === "exclusive" ? " active" : ""}`}
                onClick={() => setMode("exclusive")}
              >
                Add GST
                <span>Tax on base amount</span>
              </button>
              <button
                className={`calc-tab${mode === "inclusive" ? " active" : ""}`}
                onClick={() => setMode("inclusive")}
              >
                Extract GST
                <span>Remove tax from total</span>
              </button>
            </div>

            {/* Amount input with slider */}
            <div className="calc-field">
              <label className="calc-field-label">
                {mode === "exclusive" ? "Base Amount" : "Total Amount (incl. GST)"}
                <span className="calc-field-value">₹{fmt(num)}</span>
              </label>
              <input
                type="range"
                min="100"
                max="1000000"
                step="100"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="calc-slider"
              />
              <div className="calc-input-group" style={{ marginTop: 8 }}>
                <span className="calc-input-addon">₹</span>
                <input
                  className="calc-input"
                  type="number"
                  min="0"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>

            {/* Rate selector */}
            <div className="calc-field">
              <label className="calc-field-label">GST Rate</label>
              <div className="calc-rate-group">
                {GST_RATES.map((r) => (
                  <button
                    key={r}
                    className={`calc-rate-pill${rate === r ? " active" : ""}`}
                    onClick={() => setRate(r)}
                  >
                    {r}%
                  </button>
                ))}
              </div>
            </div>

            {/* Reset */}
            <button className="calc-reset-btn" onClick={handleReset} type="button">
              <RotateCcw size={13} />
              Reset to Default
            </button>
          </div>

          {/* Center — Results */}
          <div className="calc-results-card">
            <div className="calc-card-title">Breakdown</div>

            <div className="calc-result-rows">
              <div className="calc-result-row">
                <span className="calc-result-label">Base Amount</span>
                <span className="calc-result-value">₹{fmt(baseAmount)}</span>
              </div>

              <div className="calc-result-divider" />

              <div className="calc-result-row calc-result-row--sub">
                <span className="calc-result-label">
                  CGST
                  <span className="calc-result-rate">{rate / 2}%</span>
                </span>
                <span className="calc-result-value">₹{fmt(cgst)}</span>
              </div>
              <div className="calc-result-row calc-result-row--sub">
                <span className="calc-result-label">
                  SGST
                  <span className="calc-result-rate">{rate / 2}%</span>
                </span>
                <span className="calc-result-value">₹{fmt(sgst)}</span>
              </div>
              <div className="calc-result-row calc-result-row--sub">
                <span className="calc-result-label">
                  IGST
                  <span className="calc-result-rate">{rate}%</span>
                </span>
                <span className="calc-result-value">₹{fmt(gstAmount)}</span>
              </div>

              <div className="calc-result-divider" />

              <div className="calc-result-row calc-result-row--total">
                <span className="calc-result-label">Total GST</span>
                <span className="calc-result-value">₹{fmt(gstAmount)}</span>
              </div>
              <div className="calc-result-row calc-result-row--grand">
                <span className="calc-result-label">Grand Total</span>
                <span className="calc-result-value calc-result-value--accent">₹{fmt(totalAmount)}</span>
              </div>
            </div>

            <p className="calc-results-note">
              CGST + SGST for intra-state &nbsp;·&nbsp; IGST for inter-state
            </p>

            {/* Pie Chart */}
            {pieData.length > 0 && (
              <div className="calc-chart-section">
                <div className="calc-chart-title">Proportion</div>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      label={(entry) => `${((entry.value / totalAmount) * 100).toFixed(1)}%`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `₹${fmt(value)}`}
                      contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="calc-chart-legend">
                  <div className="calc-legend-item">
                    <span className="calc-legend-dot" style={{ background: COLORS.base }} />
                    <span className="calc-legend-label">Base</span>
                    <span className="calc-legend-value">₹{fmt(baseAmount)}</span>
                  </div>
                  <div className="calc-legend-item">
                    <span className="calc-legend-dot" style={{ background: COLORS.igst }} />
                    <span className="calc-legend-label">GST</span>
                    <span className="calc-legend-value">₹{fmt(gstAmount)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right — Tax Component Bar Chart */}
          <div className="calc-chart-card">
            <div className="calc-card-title">Tax Components</div>
            {num > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={barData} margin={{ top: 20, right: 10, left: 10, bottom: 60 }}>
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    tick={{ fill: "var(--muted)", fontSize: 11 }}
                  />
                  <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + "K" : v}`} />
                  <Tooltip
                    formatter={(value) => `₹${fmt(value)}`}
                    contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {barData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="calc-chart-empty">
                <p>Enter an amount to see tax breakdown</p>
              </div>
            )}
          </div>
        </div>

        {/* Info section */}
        <div className="calc-info-section">
          <h2 className="calc-info-heading">About GST in India</h2>
          <div className="calc-info-grid">
            <div className="calc-info-card">
              <div className="calc-info-card-title">GST Slabs</div>
              <table className="calc-info-table">
                <thead>
                  <tr><th>Rate</th><th>Examples</th></tr>
                </thead>
                <tbody>
                  <tr><td>0%</td><td>Milk, eggs, fresh vegetables, grains</td></tr>
                  <tr><td>5%</td><td>Packaged food, footwear under ₹1,000</td></tr>
                  <tr><td>12%</td><td>Computers, processed foods, business travel</td></tr>
                  <tr><td>18%</td><td>Most services, electronics, restaurants</td></tr>
                  <tr><td>28%</td><td>Luxury goods, automobiles, tobacco</td></tr>
                </tbody>
              </table>
            </div>
            <div className="calc-info-card">
              <div className="calc-info-card-title">Which tax applies?</div>
              <div className="calc-info-two-col">
                <div className="calc-info-box calc-info-box--blue">
                  <div className="calc-info-box-title">Intra-State Supply</div>
                  <p>When buyer and seller are in the same state, GST splits equally into CGST (Central) and SGST (State).</p>
                  <div className="calc-info-formula">GST = CGST + SGST</div>
                </div>
                <div className="calc-info-box calc-info-box--violet">
                  <div className="calc-info-box-title">Inter-State Supply</div>
                  <p>When buyer and seller are in different states or for imports/exports, the full GST is charged as IGST.</p>
                  <div className="calc-info-formula">GST = IGST</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <div className="lp-brand">
              <img src="/assets/sbdlogo.png" alt="Smart Billing Desk" style={{ height: 26, width: "auto" }} />
            </div>
            <p className="lp-footer-tagline">Professional invoicing made simple.</p>
          </div>
          <div className="lp-footer-links">
            <button className="lp-footer-link" onClick={onBack}>Home</button>
            <button className="lp-footer-link" onClick={onEMICalculator}>EMI Calculator</button>
            <button className="lp-footer-link" onClick={onLogin}>Login</button>
            <button className="lp-footer-link" onClick={onGetStarted}>Get Started</button>
          </div>
          <p className="lp-footer-copy">© {new Date().getFullYear()} Smart Billing Desk. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
