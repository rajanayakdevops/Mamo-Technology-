import { useState, useRef, useEffect } from "react";
import { Building2, FileText, Send, Download, Settings, BarChart3, Mail, ChevronRight, Menu, X, CheckCircle, Zap, Shield, Clock, ArrowRight, Star, FolderOpen, Globe, ChevronDown } from "lucide-react";

const NAV_LINKS = ["Features", "About", "Services", "Pricing", "Contact"];

const FEATURES = [
  { icon: <FileText size={22} />, title: "Smart Invoice Editor", desc: "Build professional invoices with live preview, line items, HSN/SAC codes, and multi-currency support." },
  { icon: <Download size={22} />, title: "One-Click PDF Export", desc: "Download pixel-perfect, high-resolution PDF invoices instantly ready to share with clients." },
  { icon: <Send size={22} />, title: "Email Invoices", desc: "Send invoices directly to clients via email with custom templates and PDF attachments." },
  { icon: <BarChart3 size={22} />, title: "Dashboard & Analytics", desc: "Track total revenue across currencies, monthly invoice counts, and last activity — all at a glance." },
  { icon: <Settings size={22} />, title: "Company Branding", desc: "Upload your logo, add bank details, GST/PAN info, and QR code for payments." },
  { icon: <Mail size={22} />, title: "Email Templates", desc: "Create and reuse email templates so every invoice goes out with the right message." },
  { icon: <FolderOpen size={22} />, title: "Invoice Management", desc: "Save, reopen, and edit past invoices. Filter by service, search by client, and export history as CSV." },
  { icon: <Globe size={22} />, title: "Multi-Currency Billing", desc: "Bill clients in INR, USD, or EUR with automatic conversion and INR equivalent tracking." },
];

const SERVICES = [
  { label: "Invoice Generation", desc: "Create GST-compliant invoices with CGST, SGST, and IGST calculations built in." },
  { label: "Multi-Currency Billing", desc: "Bill clients in INR, USD, or EUR with automatic conversion tracking." },
  { label: "Service Categories", desc: "Organize invoices by service type with custom prefixes and auto-incrementing numbers." },
  { label: "CSV Export", desc: "Export your invoice history as CSV for accounting and record-keeping." },
  { label: "Secure Auth", desc: "User accounts with secure login so your data stays private and per-user." },
  { label: "Consignee Support", desc: "Add separate buyer and consignee details for logistics and shipping invoices." },
  { label: "Email Delivery", desc: "Send invoices directly to clients with a professional email template and PDF attachment." },
];

const STEPS = [
  { icon: <Building2 size={24} />, step: "01", title: "Set up your company", desc: "Add your logo, GST/PAN details, bank info, and payment QR code once." },
  { icon: <FileText size={24} />, step: "02", title: "Create an invoice", desc: "Fill in client details, add line items with HSN codes, and watch the live preview update." },
  { icon: <Download size={24} />, step: "03", title: "Download or email", desc: "Export as a pixel-perfect PDF or send directly to your client via email." },
];

const TESTIMONIALS = [
  { name: "Rahul M.", role: "Freelance Developer", text: "Finally an invoicing tool that handles GST properly. Saves me hours every month.", stars: 5 },
  { name: "Priya S.", role: "Design Consultant", text: "The PDF export is pixel-perfect. My clients always comment on how professional the invoices look.", stars: 5 },
  { name: "Arjun K.", role: "Small Business Owner", text: "Multi-currency support was the dealbreaker for me. Works flawlessly for my international clients.", stars: 5 },
];

export default function LandingPage({ onGetStarted, onLogin, onSignUp, onGSTCalculator, onEMICalculator }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [calcDropOpen, setCalcDropOpen] = useState(false);
  const [mobileCalcOpen, setMobileCalcOpen] = useState(false);
  const calcDropRef = useRef(null);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClick(e) {
      if (calcDropRef.current && !calcDropRef.current.contains(e.target)) {
        setCalcDropOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleScroll(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;
    setSending(true);
    setSendError("");
    try {
      const res = await fetch(`/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to send");
      setSubmitted(true);
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      setSendError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="lp-root">
      {/* Navbar */}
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
                className={`lp-nav-link lp-nav-link--dropdown${calcDropOpen ? " active" : ""}`}
                onClick={() => setCalcDropOpen((v) => !v)}
                aria-expanded={calcDropOpen}
                aria-haspopup="true"
              >
                Calculators
                <ChevronDown size={13} className={`lp-nav-chevron${calcDropOpen ? " rotated" : ""}`} />
              </button>
              {calcDropOpen && (
                <div className="lp-nav-dropdown">
                  <button
                    className="lp-nav-dropdown-item"
                    onClick={() => { setCalcDropOpen(false); onGSTCalculator(); }}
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
                    onClick={() => { setCalcDropOpen(false); onEMICalculator(); }}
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
              <button key={l} className="lp-mobile-link" onClick={() => handleScroll(l.toLowerCase())}>{l}</button>
            ))}
            {/* Mobile calculators accordion */}
            <button
              className="lp-mobile-link lp-mobile-link--parent"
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

      {/* Hero */}
      <section className="lp-hero" id="hero">
        <div className="lp-hero-inner">
          <div className="lp-hero-content">
            <div className="lp-hero-badge">
              <Zap size={12} style={{ flexShrink: 0 }} />
              GST-Ready Invoice Studio for Modern Businesses
            </div>
            <h1 className="lp-hero-title">
              Create, Send &amp; Track<br />
              <span className="lp-accent-text">Professional Invoices</span>
            </h1>
            <p className="lp-hero-sub">
              Smart Billing Desk makes billing effortless - GST-ready invoices, PDF export, email delivery, and a clean dashboard to keep your finances in order.
            </p>
            <div className="lp-hero-actions">
              <button className="lp-cta-btn lp-cta-lg" onClick={onSignUp || onGetStarted}>
                Start for Free <ArrowRight size={16} />
              </button>
              <button className="lp-outline-btn" onClick={onLogin}>Sign In</button>
            </div>
            <div className="lp-hero-trust">
              <div className="lp-trust-item"><CheckCircle size={14} style={{ color: "var(--success)" }} /> No credit card required</div>
              <div className="lp-trust-item"><CheckCircle size={14} style={{ color: "var(--success)" }} /> Free plan available</div>
              <div className="lp-trust-item"><CheckCircle size={14} style={{ color: "var(--success)" }} /> GST compliant</div>
            </div>
          </div>

          <div className="lp-hero-visual">
            <div className="lp-invoice-mockup">
              <div className="lp-mockup-header">
                <div className="lp-mockup-dots">
                  <span /><span /><span />
                </div>
                <span className="lp-mockup-title">Invoice #INV-2024-001</span>
              </div>
              <div className="lp-mockup-body">
                <div className="lp-mockup-row lp-mockup-company">
                  <div className="lp-mockup-logo-box"><Building2 size={16} /></div>
                  <div>
                    <div className="lp-mockup-co-name">ABC Pvt. Ltd.</div>
                    <div className="lp-mockup-co-sub">GST: 27AABCU9603R1ZX</div>
                  </div>
                </div>
                <div className="lp-mockup-divider" />
                <div className="lp-mockup-meta">
                  <div><span>Bill To</span><strong>Client Name</strong></div>
                  <div><span>Date</span><strong>20 Mar 2026</strong></div>
                  <div><span>Due</span><strong>19 Apr 2026</strong></div>
                </div>
                <div className="lp-mockup-table">
                  <div className="lp-mockup-th">
                    <span>Description</span><span>Qty</span><span>Amount</span>
                  </div>
                  {[["Web Development", "1", "₹45,000"], ["UI/UX Design", "1", "₹18,000"], ["SEO Setup", "1", "₹8,000"]].map(([d, q, a]) => (
                    <div key={d} className="lp-mockup-tr">
                      <span>{d}</span><span>{q}</span><span>{a}</span>
                    </div>
                  ))}
                </div>
                <div className="lp-mockup-totals">
                  <div><span>Subtotal</span><span>₹71,000</span></div>
                  <div><span>CGST 9%</span><span>₹6,390</span></div>
                  <div><span>SGST 9%</span><span>₹6,390</span></div>
                  <div className="lp-mockup-total-row"><span>Total</span><span>₹83,780</span></div>
                </div>
              </div>
              <div className="lp-mockup-footer">
                <div className="lp-mockup-status">
                  <CheckCircle size={12} /> Invoice Ready
                </div>
                <button className="lp-mockup-btn">Export PDF</button>
              </div>
            </div>
            {/* Floating badges */}
            <div className="lp-float-badge lp-float-1">
              <Download size={14} />
              <span>PDF Downloaded</span>
            </div>
            <div className="lp-float-badge lp-float-2">
              <Send size={14} />
              <span>Email Sent</span>
            </div>
          </div>
        </div>

        <div className="lp-hero-stats">
          {[
            ["GST Ready", "CGST / SGST / IGST"],
            ["Multi-Currency", "INR · USD · EUR"],
            ["PDF Export", "One click"],
            ["Free to Start", "No card needed"],
          ].map(([v, l], i) => (
            <div key={v} className="lp-hero-stat">
              {i > 0 && <div className="lp-stat-divider" />}
              <span className="lp-hero-stat-val">{v}</span>
              <span className="lp-hero-stat-label">{l}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="lp-section lp-section-alt" id="howitworks">
        <div className="lp-section-inner">
          <p className="lp-eyebrow" style={{ textAlign: "center" }}>How It Works</p>
          <h2 className="lp-section-title">Up and running in minutes</h2>
          <p className="lp-section-sub">Three simple steps to send your first professional invoice.</p>
          <div className="lp-steps-grid">
            {STEPS.map((s, i) => (
              <div key={s.step} className="lp-step-card">
                <div className="lp-step-icon">{s.icon}</div>
                <div className="lp-step-num">{s.step}</div>
                <h3 className="lp-step-title">{s.title}</h3>
                <p className="lp-step-desc">{s.desc}</p>
                {i < STEPS.length - 1 && <div className="lp-step-arrow"><ArrowRight size={18} /></div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="lp-section lp-section-alt" id="features">
        <div className="lp-section-inner">
          <p className="lp-eyebrow" style={{ textAlign: "center" }}>Features</p>
          <h2 className="lp-section-title">Everything you need to bill clients</h2>
          <p className="lp-section-sub">Built for freelancers, consultants, and small businesses who want professional invoicing without the complexity.</p>
          <div className="lp-features-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="lp-feature-card">
                <div className="lp-feature-icon">{f.icon}</div>
                <h3 className="lp-feature-title">{f.title}</h3>
                <p className="lp-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section className="lp-section" id="about">
        <div className="lp-section-inner lp-about-grid">
          <div className="lp-about-text">
            <p className="lp-eyebrow">About Us</p>
            <h2 className="lp-section-title" style={{ textAlign: "left" }}>Built for modern businesses</h2>
            <p className="lp-about-desc">Smart Billing Desk is a clean, fast invoicing studio built to take the pain out of billing. Whether you're a freelancer, consultant, or small business — it handles GST, multi-currency, PDF export, and email delivery all in one place.</p>
            <p className="lp-about-desc">Our focus is on simplicity, compliance, and speed. No bloat, no subscriptions — just a clean tool that gets invoices out the door fast.</p>
            <div className="lp-about-checks">
              {["GST & PAN compliant", "Google Drive backup", "Secure per-user data", "Works offline in browser", "No third-party billing"].map((c) => (
                <div key={c} className="lp-check-row"><CheckCircle size={16} className="lp-check-icon" />{c}</div>
              ))}
            </div>
          </div>
          <div className="lp-about-visual">
            <div className="lp-about-card">
              <div className="lp-about-card-logo">
                <img src="/assets/sbdlogo.png" alt="Smart Billing Desk" style={{ height: 40, width: "auto" }} />
              </div>
              <div className="lp-about-card-name">Smart Billing Desk</div>
              <div className="lp-about-card-tag">Invoice Studio</div>
              <div className="lp-about-stats-row">
                <div className="lp-about-stat"><span className="lp-about-stat-val">100%</span><span className="lp-about-stat-lbl">GST Ready</span></div>
                <div className="lp-about-stat-divider" />
                <div className="lp-about-stat"><span className="lp-about-stat-val">3</span><span className="lp-about-stat-lbl">Currencies</span></div>
                <div className="lp-about-stat-divider" />
                <div className="lp-about-stat"><span className="lp-about-stat-val">Free</span><span className="lp-about-stat-lbl">To Start</span></div>
              </div>
              <div className="lp-about-card-loc">Simple · Fast · GST Ready</div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="lp-section lp-section-alt">
        <div className="lp-section-inner">
          <p className="lp-eyebrow" style={{ textAlign: "center" }}>Testimonials</p>
          <h2 className="lp-section-title">Loved by freelancers & businesses</h2>
          <p className="lp-section-sub">Here's what people are saying about Smart Billing Desk.</p>
          <div className="lp-testimonials-grid">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="lp-testimonial-card">
                <div className="lp-testimonial-stars">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" />
                  ))}
                </div>
                <p className="lp-testimonial-text">"{t.text}"</p>
                <div className="lp-testimonial-author">
                  <div className="lp-testimonial-avatar">{t.name[0]}</div>
                  <div>
                    <div className="lp-testimonial-name">{t.name}</div>
                    <div className="lp-testimonial-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="lp-section" id="services">
        <div className="lp-section-inner">
          <p className="lp-eyebrow" style={{ textAlign: "center" }}>Services</p>
          <h2 className="lp-section-title">What Smart Billing Desk handles for you</h2>
          <p className="lp-section-sub">From GST calculations to email delivery, here's what's covered out of the box.</p>
          <div className="lp-services-grid">
            {SERVICES.map((s, i) => (
              <div key={s.label} className="lp-service-card">
                <div className="lp-service-num">0{i + 1}</div>
                <h3 className="lp-service-title">{s.label}</h3>
                <p className="lp-service-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="lp-section lp-section-alt" id="pricing">
        <div className="lp-section-inner">
          <p className="lp-eyebrow" style={{ textAlign: "center" }}>Pricing</p>
          <h2 className="lp-section-title">Simple, transparent pricing</h2>
          <p className="lp-section-sub">No hidden fees. Start free, upgrade when you're ready.</p>
          <div className="lp-pricing-grid lp-pricing-grid-3">

            {/* Free */}
            <div className="lp-pricing-card">
              <div className="lp-pricing-plan-icon lp-plan-icon-free"><Zap size={20} /></div>
              <div className="lp-pricing-badge">Starter</div>
              <div className="lp-pricing-price">₹0<span className="lp-pricing-period">/month</span></div>
              <p className="lp-pricing-desc">Try it free for 30 days. No credit card required.</p>
              <ul className="lp-pricing-features">
                {[
                  "Free for 30 days",
                  "Up to 5 invoices/month",
                  "PDF export",
                  "GST calculations (CGST/SGST/IGST)",
                  "1 company profile",
                  "Basic dashboard",
                  "Signature & stamp on invoice",
                  "Email support",
                ].map((f) => (
                  <li key={f}><CheckCircle size={14} className="lp-check-icon" style={{ flexShrink: 0 }} />{f}</li>
                ))}
              </ul>
              <button className="lp-outline-btn" style={{ width: "100%", justifyContent: "center", marginTop: "auto" }} onClick={onSignUp || onGetStarted}>Start Free Trial</button>
            </div>

            {/* Growth ₹299 */}
            <div className="lp-pricing-card lp-pricing-card-growth">
              <div className="lp-pricing-pro-tag">Most Popular</div>
              <div className="lp-pricing-plan-icon lp-plan-icon-growth"><BarChart3 size={20} /></div>
              <div className="lp-pricing-badge" style={{ color: "#fff" }}>Growth</div>
              <div className="lp-pricing-price" style={{ color: "#fff" }}>₹299<span className="lp-pricing-period" style={{ color: "rgba(255,255,255,0.7)" }}>/month</span></div>
              <p className="lp-pricing-desc" style={{ color: "rgba(255,255,255,0.8)" }}>For growing freelancers and small teams billing regularly.</p>
              <ul className="lp-pricing-features lp-pricing-features-pro">
                {[
                  "Up to 50 invoices/month",
                  "PDF export + email delivery",
                  "Save to Google Drive",
                  "Multi-currency (INR, USD, EUR)",
                  "3 company profiles",
                  "Email templates",
                  "Service categories",
                  "Signature & stamp on invoice",
                  "CSV export",
                  "Priority email support",
                ].map((f) => (
                  <li key={f}><CheckCircle size={14} style={{ color: "#a5f3fc", flexShrink: 0 }} />{f}</li>
                ))}
              </ul>
              <button className="lp-cta-btn" style={{ width: "100%", justifyContent: "center", marginTop: "auto", background: "#fff", color: "#0ea5e9" }} onClick={onSignUp || onGetStarted}>Start Growth Plan</button>
            </div>

            {/* Pro ₹599 */}
            <div className="lp-pricing-card lp-pricing-card-pro">
              <div className="lp-pricing-plan-icon lp-plan-icon-pro"><Shield size={20} /></div>
              <div className="lp-pricing-badge" style={{ color: "#fff" }}>Pro</div>
              <div className="lp-pricing-price" style={{ color: "#fff" }}>₹499<span className="lp-pricing-period" style={{ color: "rgba(255,255,255,0.7)" }}>/month</span></div>
              <p className="lp-pricing-desc" style={{ color: "rgba(255,255,255,0.8)" }}>For businesses that need unlimited power and full control.</p>
              <ul className="lp-pricing-features lp-pricing-features-pro">
                {[
                  "Unlimited invoices",
                  "PDF export + email delivery",
                  "Google Drive (InvoiceNo_Client naming)",
                  "Multi-currency (INR, USD, EUR)",
                  "5 company profiles",
                  "Custom email templates",
                  "Service categories & CSV export",
                  "Signature & stamp on invoice",
                  "WhatsApp invoice sharing",
                  "Import invoices",
                  "Dedicated priority support",
                ].map((f) => (
                  <li key={f}><CheckCircle size={14} style={{ color: "#c4b5fd", flexShrink: 0 }} />{f}</li>
                ))}
              </ul>
              <button className="lp-cta-btn" style={{ width: "100%", justifyContent: "center", marginTop: "auto", background: "#fff", color: "var(--accent)" }} onClick={onSignUp || onGetStarted}>Start Pro Plan</button>
            </div>

          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="lp-cta-banner">
        <div className="lp-cta-banner-inner">
          <div className="lp-cta-banner-text">
            <h2>Ready to send your first invoice?</h2>
            <p>Join thousands of freelancers and businesses using Smart Billing Desk to get paid faster.</p>
          </div>
          <div className="lp-cta-banner-actions">
            <button className="lp-cta-btn lp-cta-lg lp-cta-white" onClick={onSignUp || onGetStarted}>
              Start for Free <ArrowRight size={16} />
            </button>
            <button className="lp-cta-banner-login" onClick={onLogin}>Already have an account?</button>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="lp-section" id="contact">
        <div className="lp-section-inner lp-contact-grid">
          <div className="lp-contact-info">
            <p className="lp-eyebrow">Contact</p>
            <h2 className="lp-section-title" style={{ textAlign: "left" }}>Get in touch</h2>
            <p className="lp-about-desc">Have questions or need help getting set up? Drop us a message and we'll get back to you.</p>
            <div className="lp-contact-details">
              <div className="lp-contact-row"><Mail size={15} /><span>info@smartbillingdesk.com</span></div>
              <div className="lp-contact-row"><Building2 size={15} /><span>Available online - reach us anytime via email.</span></div>
            </div>
            <div className="lp-contact-features">
              {[
                { icon: <Zap size={16} />, label: "Fast replies", sub: "Usually within 24 hours" },
                { icon: <Shield size={16} />, label: "Secure & private", sub: "Your data stays yours" },
                { icon: <Clock size={16} />, label: "Always available", sub: "Support via email" },
              ].map((c) => (
                <div key={c.label} className="lp-contact-feature">
                  <div className="lp-contact-feature-icon">{c.icon}</div>
                  <div>
                    <div className="lp-contact-feature-label">{c.label}</div>
                    <div className="lp-contact-feature-sub">{c.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <form className="lp-contact-form" onSubmit={handleSubmit}>
            {submitted ? (
              <div className="lp-form-success">
                <CheckCircle size={40} />
                <p>Thanks! We'll be in touch soon.</p>
              </div>
            ) : (
              <>
                <div className="lp-contact-form-header">
                  <h3>Send us a message</h3>
                  <p>We'll get back to you as soon as possible.</p>
                </div>
                <label className="lp-field">
                  <span>Your Name</span>
                  <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="John Doe" required />
                </label>
                <label className="lp-field">
                  <span>Email Address</span>
                  <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="you@example.com" required />
                </label>
                <label className="lp-field">
                  <span>Message</span>
                  <textarea rows={4} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} placeholder="How can we help?" required />
                </label>
                <button type="submit" className="lp-cta-btn" style={{ width: "100%", justifyContent: "center" }} disabled={sending}>
                  {sending ? "Sending…" : <> Send Message <ArrowRight size={15} /> </>}
                </button>
                {sendError && <p style={{ color: "var(--danger, #dc2626)", fontSize: "0.82rem", marginTop: 6 }}>{sendError}</p>}
              </>
            )}
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <div className="lp-brand">
              <img src="/assets/sbdlogo.png" alt="Smart Billing Desk" style={{ height: 26, width: "auto" }} />
            </div>
            <p className="lp-footer-tagline">Professional invoicing made simple.</p>
          </div>
          <div className="lp-footer-links">
            {NAV_LINKS.map((l) => (
              <button key={l} className="lp-footer-link" onClick={() => handleScroll(l.toLowerCase())}>{l}</button>
            ))}
          </div>
          <p className="lp-footer-copy">© {new Date().getFullYear()} Smart Billing Desk. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
