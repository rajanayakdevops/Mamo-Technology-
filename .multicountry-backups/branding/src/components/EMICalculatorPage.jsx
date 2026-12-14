import { useState, useRef, useEffect } from "react";
import { ChevronRight, ChevronDown, RotateCcw, Menu, X } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from "recharts";

const NAV_LINKS = ["Features", "About", "Services", "Pricing", "Contact"];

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
                  className="lp-nav-dropdown-item"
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
                  className="lp-nav-dropdown-item lp-nav-dropdown-item--active"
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
              <button className="lp-mobile-sublink" onClick={() => { onGSTCalculator(); setMenuOpen(false); }}>
                GST Calculator
              </button>
              <button className="lp-mobile-sublink lp-mobile-sublink--active" onClick={() => { onEMICalculator(); setMenuOpen(false); }}>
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

const COLORS = {
  principal: "#0ea5e9",
  interest: "#f59e0b",
};

export default function EMICalculatorPage({ onBack, onLogin, onGetStarted, onGSTCalculator }) {
  const [principal, setPrincipal] = useState("1000000");
  const [rate, setRate] = useState("8.5");
  const [tenure, setTenure] = useState("20");
  const [tenureUnit, setTenureUnit] = useState("years");

  const P = parseFloat(principal) || 0;
  const R = (parseFloat(rate) || 0) / 100 / 12;
  const N = tenureUnit === "years" ? (parseFloat(tenure) || 0) * 12 : parseFloat(tenure) || 0;

  let emi = 0, totalAmount = 0, totalInterest = 0;
  if (P > 0 && R > 0 && N > 0) {
    emi = (P * R * Math.pow(1 + R, N)) / (Math.pow(1 + R, N) - 1);
    totalAmount = emi * N;
    totalInterest = totalAmount - P;
  }

  const fmt = (v) =>
    v.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  function handleReset() {
    setPrincipal("1000000");
    setRate("8.5");
    setTenure("20");
    setTenureUnit("years");
  }

  // Pie chart data
  const pieData = P > 0 && totalInterest > 0 ? [
    { name: "Principal", value: P, color: COLORS.principal },
    { name: "Interest", value: totalInterest, color: COLORS.interest },
  ] : [];

  // Year-wise breakdown for bar chart
  const yearlyData = [];
  if (P > 0 && emi > 0 && N > 0) {
    let balance = P;
    const years = Math.ceil(N / 12);
    for (let year = 1; year <= Math.min(years, 30); year++) {
      let yearPrincipal = 0;
      let yearInterest = 0;
      const monthsInYear = year === years ? N % 12 || 12 : 12;
      for (let m = 0; m < monthsInYear; m++) {
        if (balance <= 0) break;
        const interest = balance * R;
        const principalPaid = emi - interest;
        yearInterest += interest;
        yearPrincipal += principalPaid;
        balance -= principalPaid;
      }
      if (yearPrincipal > 0 || yearInterest > 0) {
        yearlyData.push({
          year: `Year ${year}`,
          Principal: Math.round(yearPrincipal),
          Interest: Math.round(yearInterest),
        });
      }
    }
  }

  return (
    <div className="calc-page-root">
      <CalcNavbar
        onBack={onBack}
        onLogin={onLogin}
        onGetStarted={onGetStarted}
        onGSTCalculator={onGSTCalculator}
        onEMICalculator={() => {}}
      />

      <div className="calc-page-body calc-page-body--wide">
        {/* Breadcrumb */}
        <div className="calc-breadcrumb">
          <button className="calc-breadcrumb-link" onClick={onBack}>Home</button>
          <span className="calc-breadcrumb-sep">/</span>
          <span className="calc-breadcrumb-current">EMI Calculator</span>
        </div>

        {/* Page header */}
        <div className="calc-page-header">
          <h1 className="calc-page-title">EMI Calculator</h1>
          <p className="calc-page-sub">
            Calculate your Equated Monthly Installment (EMI) for home loans, car loans, personal loans, or any other loan type. Plan your repayments accurately.
          </p>
        </div>

        <div className="calc-layout-3col">
          {/* Left — Calculator Inputs */}
          <div className="calc-main-card">
            <div className="calc-card-title">Loan Details</div>

            {/* Loan Amount with Slider */}
            <div className="calc-field">
              <label className="calc-field-label">
                Loan Amount (Principal)
                <span className="calc-field-value">₹{fmt(P)}</span>
              </label>
              <input
                type="range"
                min="100000"
                max="50000000"
                step="100000"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                className="calc-slider"
              />
              <div className="calc-input-group" style={{ marginTop: 8 }}>
                <span className="calc-input-addon">₹</span>
                <input
                  className="calc-input"
                  type="number"
                  min="0"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                />
              </div>
            </div>

            {/* Interest Rate with Slider */}
            <div className="calc-field">
              <label className="calc-field-label">
                Annual Interest Rate
                <span className="calc-field-value">{rate}%</span>
              </label>
              <input
                type="range"
                min="1"
                max="30"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="calc-slider"
              />
              <div className="calc-input-group" style={{ marginTop: 8 }}>
                <input
                  className="calc-input"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                />
                <span className="calc-input-addon">%</span>
              </div>
            </div>

            {/* Loan Tenure with Slider */}
            <div className="calc-field">
              <label className="calc-field-label">
                Loan Tenure
                <span className="calc-field-value">{tenure} {tenureUnit}</span>
              </label>
              <input
                type="range"
                min="1"
                max={tenureUnit === "years" ? "30" : "360"}
                step="1"
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                className="calc-slider"
              />
              <div className="calc-tenure-row" style={{ marginTop: 8 }}>
                <input
                  className="calc-input"
                  type="number"
                  min="1"
                  value={tenure}
                  onChange={(e) => setTenure(e.target.value)}
                />
                <div className="calc-tenure-toggle">
                  <button
                    className={`calc-tenure-btn${tenureUnit === "months" ? " active" : ""}`}
                    onClick={() => setTenureUnit("months")}
                  >
                    Months
                  </button>
                  <button
                    className={`calc-tenure-btn${tenureUnit === "years" ? " active" : ""}`}
                    onClick={() => setTenureUnit("years")}
                  >
                    Years
                  </button>
                </div>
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
            <div className="calc-card-title">Payment Summary</div>

            <div className="calc-result-rows">
              <div className="calc-result-row calc-result-row--highlight">
                <span className="calc-result-label">Monthly EMI</span>
                <span className="calc-result-value calc-result-value--accent calc-result-value--large">₹{fmt(emi)}</span>
              </div>

              <div className="calc-result-divider" />

              <div className="calc-result-row">
                <span className="calc-result-label">Principal Amount</span>
                <span className="calc-result-value">₹{fmt(P)}</span>
              </div>
              <div className="calc-result-row">
                <span className="calc-result-label">Total Interest</span>
                <span className="calc-result-value" style={{ color: COLORS.interest }}>₹{fmt(totalInterest)}</span>
              </div>

              <div className="calc-result-divider" />

              <div className="calc-result-row calc-result-row--grand">
                <span className="calc-result-label">Total Payment</span>
                <span className="calc-result-value">₹{fmt(totalAmount)}</span>
              </div>
            </div>

            {/* Pie Chart */}
            {pieData.length > 0 && (
              <div className="calc-chart-section">
                <div className="calc-chart-title">Breakdown</div>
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
                    <span className="calc-legend-dot" style={{ background: COLORS.principal }} />
                    <span className="calc-legend-label">Principal</span>
                    <span className="calc-legend-value">₹{fmt(P)}</span>
                  </div>
                  <div className="calc-legend-item">
                    <span className="calc-legend-dot" style={{ background: COLORS.interest }} />
                    <span className="calc-legend-label">Interest</span>
                    <span className="calc-legend-value">₹{fmt(totalInterest)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right — Year-wise Breakdown Chart */}
          <div className="calc-chart-card">
            <div className="calc-card-title">Year-wise Breakdown</div>
            {yearlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={yearlyData} margin={{ top: 20, right: 10, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="year" tick={{ fill: "var(--muted)", fontSize: 11 }} />
                  <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
                  <Tooltip
                    formatter={(value) => `₹${fmt(value)}`}
                    contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 13, color: "var(--text)" }} />
                  <Bar dataKey="Principal" stackId="a" fill={COLORS.principal} radius={[0, 0, 4, 4]} />
                  <Bar dataKey="Interest" stackId="a" fill={COLORS.interest} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="calc-chart-empty">
                <p>Enter loan details to see year-wise breakdown</p>
              </div>
            )}
          </div>
        </div>

        {/* Info section */}
        <div className="calc-info-section">
          <h2 className="calc-info-heading">About EMI</h2>
          <div className="calc-info-grid">
            <div className="calc-info-card">
              <div className="calc-info-card-title">What is EMI?</div>
              <p className="calc-info-text">
                <strong>EMI (Equated Monthly Installment)</strong> is a fixed payment amount made by a borrower to a lender at a specified date each month. EMIs consist of both principal and interest components, and are used to pay off loans over time.
              </p>
              <div className="calc-info-formula-box">
                <div className="calc-info-formula-label">Formula</div>
                <div className="calc-info-formula">
                  EMI = [P × R × (1+R)^N] / [(1+R)^N - 1]
                </div>
                <p className="calc-info-formula-legend">
                  P = Principal loan amount &nbsp;·&nbsp; R = Monthly interest rate &nbsp;·&nbsp; N = Loan tenure in months
                </p>
              </div>
            </div>
            <div className="calc-info-card">
              <div className="calc-info-card-title">Common Loan Types</div>
              <table className="calc-info-table">
                <thead>
                  <tr><th>Loan Type</th><th>Typical Rate Range</th></tr>
                </thead>
                <tbody>
                  <tr><td>Home Loan</td><td>8.5% – 10%</td></tr>
                  <tr><td>Car Loan</td><td>7% – 9%</td></tr>
                  <tr><td>Personal Loan</td><td>10% – 18%</td></tr>
                  <tr><td>Education Loan</td><td>8% – 12%</td></tr>
                  <tr><td>Business Loan</td><td>12% – 20%</td></tr>
                </tbody>
              </table>
              <p className="calc-info-note">
                * Rates vary by lender, credit score, and market conditions.
              </p>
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
            <button className="lp-footer-link" onClick={onGSTCalculator}>GST Calculator</button>
            <button className="lp-footer-link" onClick={onLogin}>Login</button>
            <button className="lp-footer-link" onClick={onGetStarted}>Get Started</button>
          </div>
          <p className="lp-footer-copy">© {new Date().getFullYear()} Smart Billing Desk. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
