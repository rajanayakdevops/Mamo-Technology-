// ─────────────────────────────────────────────
// MarketingSite — public website (Home, Features, India GST, UAE VAT,
// Pricing, About, Contact). Routed from App.jsx; each page has its own URL.
// ─────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Check, CheckCircle2, ChevronDown, Menu, X, FileText, Wallet, ReceiptText, Users, CreditCard, BarChart3,
  Building2, Globe2, Truck, Send, ShieldCheck, Cloud, Calculator, Landmark, Mail, Clock, Lock, AlertTriangle, Minus,
  Languages, FileCode2, Layers, Zap, MessageCircle,
} from "lucide-react";
import BrandLogo from "../BrandLogo";
import { CountryCodePill } from "../country/CountryChip";
import { supabase } from "../../utils/supabaseClient";
import { SITE_PAGES, NAV, FEATURE_GROUPS, PLANS, COMPARISON, FAQS } from "./siteContent";
import "./site.css";

const ICONS = {
  file: FileText, wallet: Wallet, receipt: ReceiptText, users: Users, card: CreditCard, chart: BarChart3,
  building: Building2, india: Landmark, uae: Globe2,
};

// ── Shared pieces ────────────────────────────────────────────────

function Header({ page, go, onLogin, onSignUp, onGST, onEMI, signedIn }) {
  const [open, setOpen] = useState(false);
  const [tools, setTools] = useState(false);
  const toolsRef = useRef(null);
  useEffect(() => {
    const close = (e) => { if (toolsRef.current && !toolsRef.current.contains(e.target)) setTools(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const nav = (p) => { setOpen(false); go(p); };

  const actions = signedIn ? (
    <a className="ms-btn ms-btn-primary ms-btn-sm" href="/dashboard">Open dashboard <ArrowRight size={15} /></a>
  ) : (
    <>
      <button type="button" className="ms-btn ms-btn-ghost ms-btn-sm" onClick={onLogin}>Log in</button>
      <button type="button" className="ms-btn ms-btn-primary ms-btn-sm" onClick={onSignUp}>Start free trial</button>
    </>
  );

  return (
    <header className="ms-header">
      <div className="ms-container ms-header-inner">
        <a className="ms-header-logo" href="/" onClick={(e) => { e.preventDefault(); nav("home"); }} aria-label="SmartBillingDesk home">
          <BrandLogo height={34} />
        </a>
        <nav className="ms-nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.page} href={SITE_PAGES[n.page].path} className={`ms-navlink ${page === n.page ? "is-active" : ""}`}
              onClick={(e) => { e.preventDefault(); nav(n.page); }}>{n.label}</a>
          ))}
          <div className="ms-dropdown" ref={toolsRef}>
            <button type="button" className="ms-navlink" aria-expanded={tools} onClick={() => setTools((v) => !v)}>
              Free tools <ChevronDown size={14} />
            </button>
            {tools && (
              <div className="ms-dropdown-menu">
                <button type="button" className="ms-dropdown-item" onClick={() => { setTools(false); onGST(); }}>
                  <span className="ms-icon" style={{ width: 32, height: 32, marginBottom: 0 }}><Calculator size={16} /></span>
                  <span><b>GST Calculator</b><span>Add or remove GST on any amount</span></span>
                </button>
                <button type="button" className="ms-dropdown-item" onClick={() => { setTools(false); onEMI(); }}>
                  <span className="ms-icon ms-icon-teal" style={{ width: 32, height: 32, marginBottom: 0 }}><CreditCard size={16} /></span>
                  <span><b>EMI Calculator</b><span>Plan loan repayments</span></span>
                </button>
              </div>
            )}
          </div>
        </nav>
        <div className="ms-header-actions">{actions}</div>
        <button type="button" className="ms-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <div className={`ms-mobile ${open ? "is-open" : ""}`}>
        {NAV.map((n) => (
          <a key={n.page} href={SITE_PAGES[n.page].path} className={`ms-navlink ${page === n.page ? "is-active" : ""}`}
            onClick={(e) => { e.preventDefault(); nav(n.page); }}>{n.label}</a>
        ))}
        <button type="button" className="ms-navlink" onClick={() => { setOpen(false); onGST(); }}>GST Calculator</button>
        <button type="button" className="ms-navlink" onClick={() => { setOpen(false); onEMI(); }}>EMI Calculator</button>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>{actions}</div>
      </div>
    </header>
  );
}

function Footer({ go, onLogin, onSignUp, onGST, onEMI }) {
  const L = ({ children, onClick }) => <button type="button" className="ms-footer-link" onClick={onClick}>{children}</button>;
  return (
    <footer className="ms-footer">
      <div className="ms-container">
        <div className="ms-footer-grid">
          <div>
            <BrandLogo variant="light" height={32} />
            <p className="ms-footer-about">Billing, tax and compliance software for businesses in India and the UAE.</p>
            <p className="ms-footer-about" style={{ marginTop: 10 }}>
              <a href="mailto:info@smartbillingdesk.com" style={{ color: "#fff" }}>info@smartbillingdesk.com</a>
            </p>
          </div>
          <div><h4>Product</h4><L onClick={() => go("features")}>Features</L><L onClick={() => go("pricing")}>Pricing</L><L onClick={onSignUp}>Start free trial</L><L onClick={onLogin}>Log in</L></div>
          <div><h4>Solutions</h4><L onClick={() => go("india")}>GST billing (India)</L><L onClick={() => go("uae")}>VAT invoicing (UAE)</L><L onClick={() => go("features")}>E-way bills</L><L onClick={() => go("features")}>Expense management</L></div>
          <div><h4>Free tools</h4><L onClick={onGST}>GST Calculator</L><L onClick={onEMI}>EMI Calculator</L></div>
          <div><h4>Company</h4><L onClick={() => go("about")}>About</L><L onClick={() => go("contact")}>Contact</L></div>
        </div>
        <div className="ms-footer-bottom">
          <span>© {new Date().getFullYear()} SmartBillingDesk. All rights reserved.</span>
          <span>India GST · UAE VAT · Made for growing businesses</span>
        </div>
      </div>
    </footer>
  );
}

function PageHero({ crumb, eyebrow, title, lead, children, go }) {
  return (
    <section className="ms-pagehero">
      <div className="ms-container">
        {crumb && <div className="ms-crumb"><button type="button" onClick={() => go("home")}>Home</button> / {crumb}</div>}
        {eyebrow && <div className="ms-eyebrow" style={{ marginTop: 14 }}>{eyebrow}</div>}
        <h1>{title}</h1>
        {lead && <p className="ms-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

function CTA({ onSignUp, go, title = "Start billing the right way today", text = "Free for 30 days. No credit card required." }) {
  return (
    <section className="ms-section-tight">
      <div className="ms-container">
        <div className="ms-cta">
          <div style={{ position: "relative", zIndex: 1 }}>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
          <div className="ms-cta-actions">
            <button type="button" className="ms-btn ms-btn-white ms-btn-lg" onClick={onSignUp}>Start free trial <ArrowRight size={16} /></button>
            <button type="button" className="ms-btn ms-btn-onDark ms-btn-lg" onClick={() => go("contact")}>Talk to us</button>
          </div>
        </div>
      </div>
    </section>
  );
}

const Tick = ({ children }) => <li><CheckCircle2 size={17} />{children}</li>;

function FAQ({ items = FAQS }) {
  return (
    <div className="ms-faq">
      {items.map(([q, a]) => (
        <details key={q}><summary>{q}</summary><p>{a}</p></details>
      ))}
    </div>
  );
}

function PlanCards({ onSignUp }) {
  return (
    <div className="ms-plans">
      {PLANS.map((p) => (
        <div key={p.id} className={`ms-plan ${p.popular ? "ms-plan-popular" : ""}`}>
          {p.popular && <span className="ms-plan-flag">Most popular</span>}
          <h3>{p.name}</h3>
          <p className="ms-plan-tag">{p.tagline}</p>
          <div className="ms-price"><b>₹{p.price}</b><span>{p.period}</span></div>
          <ul className="ms-list">{p.features.map((f) => <Tick key={f}>{f}</Tick>)}</ul>
          <button type="button" className={`ms-btn ${p.popular ? "ms-btn-primary" : "ms-btn-outline"}`} style={{ width: "100%" }} onClick={onSignUp}>{p.cta}</button>
        </div>
      ))}
    </div>
  );
}

// ── Pages ────────────────────────────────────────────────────────

function HomePage({ go, onSignUp }) {
  const highlights = [
    [FileText, "Invoices that look professional", "Live preview, your branding, HSN/SAC codes and one-click PDFs."],
    [Globe2, "India GST and UAE VAT", "CGST/SGST/IGST in India; 5% VAT, TRN and bilingual tax invoices in the UAE."],
    [ReceiptText, "Credit notes done right", "Linked to the invoice, with VAT reversed automatically for UAE."],
    [Truck, "E-way bills", "Prepare, validate and track e-way bills straight from your invoices."],
    [Wallet, "Get paid faster", "Email and WhatsApp sharing, payment tracking, receipts and overdue alerts."],
    [CreditCard, "Expenses & approvals", "Employee expenses with receipts, approvals and reports."],
    [BarChart3, "Clear reports", "Revenue, collections, GST output and full UAE VAT reports."],
    [Cloud, "Google Drive backup", "Invoice PDFs saved to your own Drive, organised by company and year."],
  ];
  return (
    <>
      <section className="ms-hero">
        <div className="ms-container ms-hero-grid">
          <div>
            <span className="ms-badge"><span className="ms-badge-dot" /> Now with UAE VAT &amp; e-way bills</span>
            <h1>Billing, tax and compliance for <span className="ms-grad">India and the UAE</span></h1>
            <p className="ms-hero-sub">
              SmartBillingDesk creates GST and VAT-ready invoices, credit notes and e-way bills, tracks payments and expenses,
              and gives you clear reports — for every company you run, from one login.
            </p>
            <div className="ms-hero-actions">
              <button type="button" className="ms-btn ms-btn-primary ms-btn-lg" onClick={onSignUp}>Start free 30-day trial <ArrowRight size={17} /></button>
              <button type="button" className="ms-btn ms-btn-outline ms-btn-lg" onClick={() => go("features")}>See all features</button>
            </div>
            <div className="ms-trust">
              <span><Check size={15} /> No credit card required</span>
              <span><Check size={15} /> GST &amp; VAT compliant invoices</span>
              <span><Check size={15} /> Up to 5 companies</span>
            </div>
          </div>

          <div className="ms-visual" aria-hidden="true">
            <div className="ms-doc ms-doc-in">
              <div className="ms-doc-head">
                <div><div className="ms-doc-title">TAX INVOICE</div><div className="ms-doc-meta">DD-042-2026/27 · GSTIN 24AABCM…</div></div>
                <span className="ms-doc-tag ms-tag-in">INDIA · GST</span>
              </div>
              <div className="ms-doc-rows">
                <div className="ms-doc-row"><span>Web development</span><b>₹45,000.00</b></div>
                <div className="ms-doc-row"><span>UI/UX design</span><b>₹18,000.00</b></div>
                <div className="ms-doc-row"><span>CGST 9%</span><span>₹5,670.00</span></div>
                <div className="ms-doc-row"><span>SGST 9%</span><span>₹5,670.00</span></div>
              </div>
              <div className="ms-doc-total"><span>Grand Total</span><span>₹74,340.00</span></div>
            </div>
            <div className="ms-doc ms-doc-ae">
              <div className="ms-doc-head">
                <div><div className="ms-doc-title">TAX INVOICE</div><div className="ms-doc-ar" dir="rtl">فاتورة ضريبية</div><div className="ms-doc-meta">UAE-INV-2026-00018 · TRN 100…003</div></div>
                <span className="ms-doc-tag ms-tag-ae">UAE · VAT</span>
              </div>
              <div className="ms-doc-rows">
                <div className="ms-doc-row"><span>IT support retainer</span><b>AED 12,000.00</b></div>
                <div className="ms-doc-row"><span>Total excl. VAT</span><span>AED 12,000.00</span></div>
                <div className="ms-doc-row"><span>VAT 5%</span><span>AED 600.00</span></div>
              </div>
              <div className="ms-doc-total"><span>Total incl. VAT</span><span>AED 12,600.00</span></div>
            </div>
            <div className="ms-float ms-float-1"><span className="ms-float-icon" style={{ background: "#e6f8f6", color: "#0f8f82" }}><CheckCircle2 size={15} /></span>Payment received</div>
            <div className="ms-float ms-float-2"><span className="ms-float-icon" style={{ background: "#eaf2ff", color: "#1769f3" }}><Send size={14} /></span>Invoice emailed</div>
          </div>
        </div>
      </section>

      <div className="ms-strip">
        <div className="ms-container ms-strip-inner">
          {[["India GST", "CGST · SGST · IGST"], ["UAE VAT", "5% · TRN · Arabic / English"], ["Multi-company", "Up to 5 workspaces"], ["Free 30 days", "No card needed"]].map(([b, s]) => (
            <div key={b} className="ms-strip-item"><b>{b}</b><span>{s}</span></div>
          ))}
        </div>
      </div>

      <section className="ms-section">
        <div className="ms-container">
          <div className="ms-section-head ms-center">
            <span className="ms-eyebrow">Two countries, one app</span>
            <h2 className="ms-h2">Built for the tax system you work in</h2>
            <p className="ms-lead">Set each company to India or the UAE. The invoice format, tax, currency and reports follow automatically — and data never mixes between companies.</p>
          </div>
          <div className="ms-grid ms-grid-2">
            <div className="ms-country ms-country-in">
              <div className="ms-country-head"><CountryCodePill code="IN" size={26} /><div><h3>For businesses in India</h3><span>GST · INR</span></div></div>
              <ul className="ms-list">
                <Tick>Automatic CGST / SGST or IGST from place of supply</Tick>
                <Tick>GSTIN verification and customer auto-fill</Tick>
                <Tick>Export invoices under LUT or with IGST</Tick>
                <Tick>E-way bills prepared from your invoices</Tick>
                <Tick>Financial years from April to March</Tick>
              </ul>
              <button type="button" className="ms-link" onClick={() => go("india")}>Explore GST billing <ArrowRight size={15} /></button>
            </div>
            <div className="ms-country ms-country-ae">
              <div className="ms-country-head"><CountryCodePill code="AE" size={26} /><div><h3>For businesses in the UAE</h3><span>VAT · AED</span></div></div>
              <ul className="ms-list">
                <Tick>Bilingual Arabic / English tax invoices with TRN</Tick>
                <Tick>5%, zero-rated, exempt, out of scope and reverse charge</Tick>
                <Tick>Tax credit notes with automatic VAT reversal</Tick>
                <Tick>VAT dashboard and VAT return reports</Tick>
                <Tick>PINT AE e-invoice files, ready for the mandate</Tick>
              </ul>
              <button type="button" className="ms-link" onClick={() => go("uae")}>Explore UAE VAT invoicing <ArrowRight size={15} /></button>
            </div>
          </div>
        </div>
      </section>

      <section className="ms-section ms-section-soft">
        <div className="ms-container">
          <div className="ms-section-head ms-center">
            <span className="ms-eyebrow">Features</span>
            <h2 className="ms-h2">Everything from the first invoice to the tax return</h2>
          </div>
          <div className="ms-grid ms-grid-4">
            {highlights.map(([Icon, t, d], i) => (
              <div key={t} className="ms-card ms-card-hover">
                <div className={`ms-icon ${i % 2 ? "ms-icon-teal" : ""}`}><Icon size={20} /></div>
                <h3>{t}</h3><p>{d}</p>
              </div>
            ))}
          </div>
          <div className="ms-center" style={{ marginTop: 32 }}>
            <button type="button" className="ms-btn ms-btn-outline" onClick={() => go("features")}>View the complete feature list <ArrowRight size={15} /></button>
          </div>
        </div>
      </section>

      <section className="ms-section">
        <div className="ms-container">
          <div className="ms-section-head ms-center">
            <span className="ms-eyebrow">How it works</span>
            <h2 className="ms-h2">Up and running in minutes</h2>
          </div>
          <div className="ms-grid ms-grid-3 ms-steps">
            {[
              ["Set up your company", "Choose India or the UAE, then add your logo, GSTIN or TRN, address and bank details once."],
              ["Create and send invoices", "Pick a customer, add items and send the PDF by email or WhatsApp — the tax is calculated for you."],
              ["Track and report", "Record payments, raise credit notes and see revenue, outstanding and tax on your dashboard."],
            ].map(([t, d], i) => (
              <div key={t} className="ms-card ms-step"><span className="ms-step-num">{i + 1}</span><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
          <div className="ms-modules" style={{ marginTop: 36 }}>
            {[[FileText, "Invoices"], [ReceiptText, "Credit notes"], [Wallet, "Receipts"], [Users, "Customers"], [Layers, "Projects"], [CreditCard, "Expenses"],
              [Truck, "E-way bills"], [FileCode2, "E-invoicing"], [BarChart3, "Reports"], [Cloud, "Drive backup"], [MessageCircle, "WhatsApp"]].map(([Icon, l]) => (
              <span key={l} className="ms-chip"><Icon size={15} />{l}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="ms-section ms-section-soft">
        <div className="ms-container">
          <div className="ms-section-head ms-center">
            <span className="ms-eyebrow">Pricing</span>
            <h2 className="ms-h2">Simple plans that grow with you</h2>
            <p className="ms-lead">Every plan includes India GST and UAE VAT invoicing.</p>
          </div>
          <PlanCards onSignUp={onSignUp} />
          <div className="ms-center" style={{ marginTop: 24 }}>
            <button type="button" className="ms-link" onClick={() => go("pricing")}>Compare plans in detail <ArrowRight size={15} /></button>
          </div>
        </div>
      </section>

      <section className="ms-section">
        <div className="ms-container">
          <div className="ms-section-head ms-center"><span className="ms-eyebrow">FAQ</span><h2 className="ms-h2">Common questions</h2></div>
          <FAQ />
        </div>
      </section>

      <CTA onSignUp={onSignUp} go={go} />
    </>
  );
}

function FeaturesPage({ go, onSignUp }) {
  const jump = (id) => document.getElementById(`fg-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <>
      <PageHero go={go} crumb="Features" eyebrow="Features" title="Everything SmartBillingDesk can do"
        lead="A complete list of what's included today — from invoicing and payments to expenses, reports and country-specific compliance.">
        <div style={{ display: "flex", gap: 10, marginTop: 24, flexWrap: "wrap" }}>
          <button type="button" className="ms-btn ms-btn-primary" onClick={onSignUp}>Start free trial</button>
          <button type="button" className="ms-btn ms-btn-outline" onClick={() => go("pricing")}>See pricing</button>
        </div>
      </PageHero>
      <div className="ms-feature-nav">
        <div className="ms-container">
          {FEATURE_GROUPS.map((g) => <button key={g.id} type="button" onClick={() => jump(g.id)}>{g.title}</button>)}
        </div>
      </div>
      <div className="ms-container">
        {FEATURE_GROUPS.map((g) => {
          const Icon = ICONS[g.icon] || FileText;
          return (
            <section key={g.id} id={`fg-${g.id}`} className="ms-fgroup">
              <div className="ms-fgroup-grid">
                <div>
                  <div className="ms-icon"><Icon size={20} /></div>
                  <h2>{g.title}</h2>
                  <p className="ms-fgroup-intro">{g.intro}</p>
                </div>
                <div className="ms-fitems">
                  {g.items.map(([t, d, status]) => (
                    <div key={t} className="ms-fitem">
                      <b>{status === "connect" ? <Zap size={15} color="#b45309" /> : <CheckCircle2 size={15} color="#12b5a5" />}{t}
                        {status === "connect" && <span className="ms-pill">Needs connection</span>}</b>
                      <p>{d}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <div style={{ paddingTop: 40 }} />
      <CTA onSignUp={onSignUp} go={go} />
    </>
  );
}

function IndiaPage({ go, onSignUp, onGST }) {
  return (
    <>
      <PageHero go={go} crumb="India GST" eyebrow={<><CountryCodePill code="IN" size={16} /> GST billing software</>}
        title="GST invoicing that gets the tax right"
        lead="Create GST invoices with the correct CGST, SGST or IGST every time, manage credit notes and receipts, and prepare e-way bills from the same data.">
        <div style={{ display: "flex", gap: 10, marginTop: 24, flexWrap: "wrap" }}>
          <button type="button" className="ms-btn ms-btn-primary" onClick={onSignUp}>Start free trial</button>
          <button type="button" className="ms-btn ms-btn-outline" onClick={onGST}>Try the GST calculator</button>
        </div>
      </PageHero>
      <section className="ms-section">
        <div className="ms-container ms-grid ms-grid-3">
          {[
            [Landmark, "Right tax, automatically", "The seller state and place of supply decide whether CGST + SGST or IGST applies, and the split is shown with an HSN/SAC summary."],
            [ShieldCheck, "GSTIN verification", "Enter a customer's GSTIN to verify it and fill in their legal name, state and address."],
            [Globe2, "Exports", "Export of services under LUT without IGST, or with IGST, including the declaration and foreign currency."],
            [ReceiptText, "Credit notes & receipts", "Credit notes linked to invoices, payment status, receipts and overdue tracking."],
            [Truck, "E-way bills", "Turn an invoice into an e-way bill: Part A and Part B validation, validity tracking, cancellation and extension."],
            [BarChart3, "GST at a glance", "See GST output, CGST, SGST and IGST on your dashboard by financial year or month."],
          ].map(([Icon, t, d]) => <div key={t} className="ms-card"><div className="ms-icon"><Icon size={20} /></div><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>
      <section className="ms-section ms-section-soft">
        <div className="ms-container ms-grid ms-grid-2" style={{ alignItems: "center", gap: 40 }}>
          <div>
            <span className="ms-eyebrow">E-way bills</span>
            <h2 className="ms-h2">From invoice to e-way bill in one step</h2>
            <p className="ms-lead">SmartBillingDesk fills the e-way bill from your invoice — supplier and recipient GSTIN, HSN, values and tax — and checks the details the portal needs before you generate it.</p>
            <ul className="ms-list">
              <Tick>Consignment value and threshold hint for each invoice</Tick>
              <Tick>Validation of GSTIN, PIN codes, HSN, distance and vehicle</Tick>
              <Tick>Validity worked out from distance (1 day per 200 km)</Tick>
              <Tick>Cancel within 24 hours or extend near expiry, with history</Tick>
              <Tick>Clean printable e-way bill document</Tick>
            </ul>
          </div>
          <div className="ms-note"><AlertTriangle size={18} />
            <div><b>About portal generation.</b> Today you generate the e-way bill on the official portal and record its 12-digit number here.
              Direct generation from SmartBillingDesk needs a connection through a GST Suvidha Provider (GSP).</div>
          </div>
        </div>
      </section>
      <section className="ms-section">
        <div className="ms-container">
          <div className="ms-section-head ms-center"><h2 className="ms-h2">Also included for Indian businesses</h2></div>
          <ul className="ms-list ms-list-2" style={{ maxWidth: 900, margin: "0 auto" }}>
            {["Proforma, PO and project milestone invoices", "Service-wise invoice numbering with FY suffix", "INR, USD and EUR billing", "Logo, signature, stamp and UPI/bank QR",
              "Multiple bank accounts", "Bulk CSV invoice import", "Email and WhatsApp sharing", "Google Drive backup",
              "Expenses with GST and approvals", "Financial year open / close"].map((t) => <Tick key={t}>{t}</Tick>)}
          </ul>
        </div>
      </section>
      <CTA onSignUp={onSignUp} go={go} title="Bill your GST customers properly" />
    </>
  );
}

function UAEPage({ go, onSignUp }) {
  return (
    <>
      <PageHero go={go} crumb="UAE VAT" eyebrow={<><CountryCodePill code="AE" size={16} /> UAE VAT invoicing</>}
        title="UAE tax invoices, VAT reports and e-invoicing readiness"
        lead="Issue bilingual tax invoices with your TRN, apply the right VAT treatment to every line, correct mistakes with tax credit notes, and see your VAT position for any period.">
        <div style={{ display: "flex", gap: 10, marginTop: 24, flexWrap: "wrap" }}>
          <button type="button" className="ms-btn ms-btn-primary" onClick={onSignUp}>Start free trial</button>
          <button type="button" className="ms-btn ms-btn-outline" onClick={() => go("contact")}>Ask about e-invoicing</button>
        </div>
      </PageHero>
      <section className="ms-section">
        <div className="ms-container ms-grid ms-grid-3">
          {[
            [Languages, "Bilingual tax invoices", "English and Arabic headings, seller and customer TRN, date of supply, VAT per line and totals in AED."],
            [FileText, "Every invoice type", "Tax Invoice, Simplified Tax Invoice, Invoice for non-registered suppliers, Proforma and Commercial Invoice."],
            [Landmark, "All VAT treatments", "Standard 5%, zero-rated, exempt, out of scope and reverse charge — inclusive or exclusive pricing."],
            [Lock, "Issued means locked", "Issued invoices get a sequential number and cannot be edited or deleted — corrections use tax credit notes."],
            [ReceiptText, "Tax credit notes", "Linked to the original invoice, with VAT reversed and over-crediting blocked."],
            [BarChart3, "VAT reports", "VAT summary, sales and purchase VAT, transactions, credit notes and customer reports — CSV, Excel or PDF."],
          ].map(([Icon, t, d], i) => <div key={t} className="ms-card"><div className={`ms-icon ${i % 2 ? "ms-icon-teal" : ""}`}><Icon size={20} /></div><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>
      <section className="ms-section ms-section-soft">
        <div className="ms-container">
          <div className="ms-section-head">
            <span className="ms-eyebrow">E-invoicing</span>
            <h2 className="ms-h2">Ready for the UAE e-invoicing mandate</h2>
            <p className="ms-lead">Under the UAE mandate, invoices are exchanged in the structured PINT AE format through an Accredited Service Provider (ASP). A PDF alone is not an e-invoice.</p>
          </div>
          <div className="ms-grid ms-grid-2" style={{ gap: 28 }}>
            <div className="ms-card">
              <h3>What SmartBillingDesk does today</h3>
              <ul className="ms-list">
                <Tick>Generates PINT AE (Peppol UBL) files for tax invoices and credit notes</Tick>
                <Tick>Validates required fields and totals before submission</Tick>
                <Tick>Tracks e-invoice status, history and an integration log per company</Tick>
                <Tick>Keeps provider credentials on the server only</Tick>
              </ul>
            </div>
            <div className="ms-card">
              <h3>Announced timeline</h3>
              <div className="ms-timeline" style={{ marginTop: 14, gridTemplateColumns: "1fr" }}>
                <div className="ms-timeline-item"><b>1 January 2027</b><span>Businesses with revenue of AED 50 million or more</span></div>
                <div className="ms-timeline-item"><b>1 July 2027</b><span>All other businesses</span></div>
                <div className="ms-timeline-item"><b>1 October 2027</b><span>Government entities</span></div>
              </div>
              <p style={{ fontSize: "0.8rem", marginTop: 12 }}>Dates as announced by the UAE Ministry of Finance; please confirm the dates that apply to you with your tax adviser.</p>
            </div>
          </div>
          <div className="ms-note" style={{ marginTop: 22 }}><AlertTriangle size={18} />
            <div>Sending e-invoices to the network requires a connection to your chosen Accredited Service Provider. <button type="button" className="ms-link" style={{ marginTop: 0 }} onClick={() => go("contact")}>Talk to us about connecting your ASP</button></div>
          </div>
        </div>
      </section>
      <section className="ms-section">
        <div className="ms-container">
          <div className="ms-section-head ms-center"><h2 className="ms-h2">Also included for UAE businesses</h2></div>
          <ul className="ms-list ms-list-2" style={{ maxWidth: 900, margin: "0 auto" }}>
            {["Company setup with emirate, trade name and P.O. Box", "TRN validation for you and your customers", "Foreign-currency invoices with VAT stated in AED",
              "Payments and receipts", "Input VAT with recoverable / non-recoverable split", "Delivery notes and transport documents",
              "VAT periods (monthly or quarterly)", "IBAN and SWIFT on invoices", "Google Drive backup", "Separate data from your Indian companies"].map((t) => <Tick key={t}>{t}</Tick>)}
          </ul>
        </div>
      </section>
      <CTA onSignUp={onSignUp} go={go} title="Issue UAE tax invoices with confidence" />
    </>
  );
}

function PricingPage({ go, onSignUp }) {
  const cell = (v) => (v === true ? <CheckCircle2 size={18} className="ms-yes" /> : v === false ? <Minus size={18} className="ms-no" /> : v);
  return (
    <>
      <PageHero go={go} crumb="Pricing" eyebrow="Pricing" title="Simple, transparent pricing"
        lead="Start free for 30 days. Upgrade when you're ready — every plan includes India GST and UAE VAT invoicing." />
      <section className="ms-section">
        <div className="ms-container">
          <PlanCards onSignUp={onSignUp} />
          <div className="ms-section-head ms-center" style={{ marginTop: 72, marginBottom: 24 }}><h2 className="ms-h2">Compare plans</h2></div>
          <div className="ms-table-wrap">
            <table className="ms-table">
              <thead><tr><th>Feature</th><th>Starter</th><th>Growth</th><th>Pro</th></tr></thead>
              <tbody>{COMPARISON.map(([f, ...v]) => <tr key={f}><td>{f}</td>{v.map((x, i) => <td key={i}>{cell(x)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="ms-section ms-section-soft">
        <div className="ms-container">
          <div className="ms-section-head ms-center"><h2 className="ms-h2">Pricing questions</h2></div>
          <FAQ items={[
            ["What happens after the 30-day trial?", "Choose Growth or Pro to keep creating invoices. Your data stays in your account."],
            ["Can I change plans later?", "Yes, you can upgrade from Settings at any time."],
            ["Do UAE features cost extra?", "No. India GST and UAE VAT invoicing are included in every plan."],
            ["How many companies can I manage?", "1 on Starter, 3 on Growth and 5 on Pro. Each company can be in India or the UAE."],
          ]} />
        </div>
      </section>
      <CTA onSignUp={onSignUp} go={go} />
    </>
  );
}

function AboutPage({ go, onSignUp }) {
  return (
    <>
      <PageHero go={go} crumb="About" eyebrow="About us" title="Billing software that respects the rules — and your time"
        lead="SmartBillingDesk is built for small and growing businesses that want invoices, tax and compliance handled properly without enterprise complexity." />
      <section className="ms-section">
        <div className="ms-container ms-grid ms-grid-2" style={{ gap: 48, alignItems: "start" }}>
          <div>
            <span className="ms-eyebrow">Why we built it</span>
            <h2 className="ms-h2">Compliance shouldn't need a spreadsheet and a prayer</h2>
            <p className="ms-lead">Most small businesses juggle invoice templates, tax rules and follow-ups by hand. One wrong tax split or a deleted invoice can mean trouble at filing time.
              SmartBillingDesk puts the rules into the software — the right GST split, the right VAT treatment, locked invoice numbers and proper credit notes — so you can focus on your work.</p>
          </div>
          <div className="ms-grid" style={{ gap: 14 }}>
            {[
              [ShieldCheck, "Accuracy first", "Tax is calculated with exact decimal arithmetic and checked by automated tests."],
              [Landmark, "Compliance by design", "Country rules decide the invoice format, numbering and reports — not manual settings."],
              [Lock, "Your data, your control", "Every record is tied to your account, each company is isolated, and you can back up to your own Google Drive."],
              [Clock, "Honest about limits", "Where a government or provider connection is needed, we say so clearly instead of pretending."],
            ].map(([Icon, t, d]) => (
              <div key={t} className="ms-card" style={{ display: "flex", gap: 16 }}>
                <div className="ms-icon" style={{ marginBottom: 0, flexShrink: 0 }}><Icon size={20} /></div>
                <div><h3>{t}</h3><p>{d}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="ms-section ms-section-soft">
        <div className="ms-container ms-center">
          <h2 className="ms-h2">Who it's for</h2>
          <div className="ms-grid ms-grid-4" style={{ marginTop: 32, textAlign: "left" }}>
            {[["Freelancers & consultants", "Professional invoices and payment tracking."], ["Agencies & service firms", "Projects, milestones and multi-currency billing."],
              ["Traders & distributors", "Goods invoices, HSN codes and e-way bills."], ["Businesses in India & the UAE", "One login for companies in both countries."]].map(([t, d]) => (
              <div key={t} className="ms-card"><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>
      <CTA onSignUp={onSignUp} go={go} />
    </>
  );
}

function ContactPage({ go }) {
  const [form, setForm] = useState({ name: "", email: "", company: "", topic: "Sales", message: "" });
  const [state, setState] = useState({ sending: false, sent: false, error: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) { setState({ sending: false, sent: false, error: "Please fill in your name, email and message." }); return; }
    setState({ sending: true, sent: false, error: "" });
    try {
      const message = `Topic: ${form.topic}${form.company ? `\nCompany: ${form.company}` : ""}\n\n${form.message}`;
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.name, email: form.email, message }) });
      let data = {};
      try { data = await res.json(); } catch { /* ignore */ }
      if (!res.ok) throw new Error(data.message || "Your message could not be sent. Please email us instead.");
      setState({ sending: false, sent: true, error: "" });
    } catch (err) {
      setState({ sending: false, sent: false, error: err.message });
    }
  }

  return (
    <>
      <PageHero go={go} crumb="Contact" eyebrow="Contact" title="Talk to the SmartBillingDesk team"
        lead="Questions about features, pricing, UAE e-invoicing or setting up your company? Send us a message." />
      <section className="ms-section">
        <div className="ms-container ms-contact">
          <div>
            <div className="ms-card">
              <div className="ms-info-row"><div className="ms-icon" style={{ marginBottom: 0 }}><Mail size={18} /></div><div><b>Email</b><span><a href="mailto:info@smartbillingdesk.com">info@smartbillingdesk.com</a></span></div></div>
              <div className="ms-info-row"><div className="ms-icon ms-icon-teal" style={{ marginBottom: 0 }}><Clock size={18} /></div><div><b>Response time</b><span>Usually within 24 hours on business days.</span></div></div>
              <div className="ms-info-row"><div className="ms-icon" style={{ marginBottom: 0 }}><Globe2 size={18} /></div><div><b>Serving</b><span>Businesses in India and the United Arab Emirates.</span></div></div>
            </div>
          </div>
          <div className="ms-card">
            {state.sent ? (
              <div className="ms-success">
                <CheckCircle2 size={44} />
                <h3 style={{ marginTop: 12 }}>Thank you — your message has been sent</h3>
                <p style={{ marginTop: 8 }}>We'll reply to {form.email} soon.</p>
              </div>
            ) : (
              <form className="ms-form" onSubmit={submit} noValidate>
                <div className="ms-field-row">
                  <div className="ms-field"><label htmlFor="c-name">Your name *</label><input id="c-name" value={form.name} onChange={set("name")} autoComplete="name" /></div>
                  <div className="ms-field"><label htmlFor="c-email">Email *</label><input id="c-email" type="email" value={form.email} onChange={set("email")} autoComplete="email" /></div>
                </div>
                <div className="ms-field-row">
                  <div className="ms-field"><label htmlFor="c-company">Company</label><input id="c-company" value={form.company} onChange={set("company")} autoComplete="organization" /></div>
                  <div className="ms-field"><label htmlFor="c-topic">Topic</label>
                    <select id="c-topic" value={form.topic} onChange={set("topic")}>
                      {["Sales", "Support", "Billing", "UAE e-invoicing", "E-way bill API", "Partnership", "Other"].map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
                <div className="ms-field"><label htmlFor="c-msg">Message *</label><textarea id="c-msg" rows={6} value={form.message} onChange={set("message")} /></div>
                {state.error && <p className="ms-error">{state.error}</p>}
                <button type="submit" className="ms-btn ms-btn-primary ms-btn-lg" disabled={state.sending}>{state.sending ? "Sending…" : <>Send message <ArrowRight size={16} /></>}</button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

// ── Site shell ───────────────────────────────────────────────────

export default function MarketingSite({ page = "home", onNavigate, onLogin, onSignUp, onGSTCalculator, onEMICalculator }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data?.session))).catch(() => {});
  }, []);
  useEffect(() => {
    const meta = SITE_PAGES[page] || SITE_PAGES.home;
    document.title = meta.title;
    let tag = document.querySelector('meta[name="description"]');
    if (!tag) { tag = document.createElement("meta"); tag.setAttribute("name", "description"); document.head.appendChild(tag); }
    tag.setAttribute("content", meta.description);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [page]);

  const props = { go: onNavigate, onSignUp, onLogin, onGST: onGSTCalculator };
  const Page = { home: HomePage, features: FeaturesPage, india: IndiaPage, uae: UAEPage, pricing: PricingPage, about: AboutPage, contact: ContactPage }[page] || HomePage;

  return (
    <div className="ms">
      <Header page={page} go={onNavigate} onLogin={onLogin} onSignUp={onSignUp} onGST={onGSTCalculator} onEMI={onEMICalculator} signedIn={signedIn} />
      <main><Page {...props} /></main>
      <Footer go={onNavigate} onLogin={onLogin} onSignUp={onSignUp} onGST={onGSTCalculator} onEMI={onEMICalculator} />
    </div>
  );
}
