// ─────────────────────────────────────────────
// VATReportsPage — UAE VAT dashboard & reports with filters and exports.
// Data: this company's UAE invoices / tax credit notes / expenses only.
// ─────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from "react";
import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import * as XLSX from "xlsx";
import { PageTopbar, Card, Table, Kpi, KpiGrid, Notice, money, fmtDate, downloadText } from "./ui";
import { buildVATReport, vatPeriods, toCSV } from "../../country/uae/uaeReports";
import { fetchCompanyExpenses } from "../../country/uae/uaeData";
import { VAT_CATEGORIES } from "../../country/tax/UAEVATProvider";
import { buildInvoicePdf } from "../../utils/invoice";

const TABS = [
  { id: "summary", label: "VAT Summary" },
  { id: "sales", label: "Sales / Output VAT" },
  { id: "purchases", label: "Purchase / Input VAT" },
  { id: "transactions", label: "VAT Transactions" },
  { id: "creditnotes", label: "Credit Notes" },
  { id: "customers", label: "Customer Tax Report" },
];

const COLS = {
  sales: [
    { key: "date", label: "Date", render: (r) => fmtDate(r.date) }, { key: "type", label: "Type" }, { key: "document", label: "Document" },
    { key: "party", label: "Customer" }, { key: "trn", label: "TRN" }, { key: "category", label: "VAT category", render: (r) => VAT_CATEGORIES[r.category]?.label || r.category },
    { key: "rate", label: "Rate %", align: "right" }, { key: "taxable", label: "Taxable (AED)", align: "right", render: (r) => money(r.taxable) },
    { key: "vat", label: "VAT (AED)", align: "right", render: (r) => money(r.vat) },
  ],
  purchases: [
    { key: "date", label: "Date", render: (r) => fmtDate(r.date) }, { key: "supplier", label: "Supplier" }, { key: "trn", label: "Supplier TRN" },
    { key: "reference", label: "Invoice ref." }, { key: "category", label: "Treatment", render: (r) => VAT_CATEGORIES[r.category]?.label || r.category },
    { key: "amountExclVat", label: "Excl. VAT", align: "right", render: (r) => money(r.amountExclVat) },
    { key: "vat", label: "Input VAT", align: "right", render: (r) => money(r.vat) },
    { key: "recoverable", label: "Recoverable", align: "right", render: (r) => r.pending ? <i style={{ color: "#b45309" }}>Not classified</i> : money(r.recoverable) },
    { key: "nonRecoverable", label: "Non-recoverable", align: "right", render: (r) => r.pending ? "—" : money(r.nonRecoverable) },
  ],
  creditnotes: [
    { key: "date", label: "Date", render: (r) => fmtDate(r.date) }, { key: "number", label: "Credit note" }, { key: "originalInvoice", label: "Original invoice" },
    { key: "customer", label: "Customer" }, { key: "reason", label: "Reason", wrap: true },
    { key: "taxable", label: "Taxable", align: "right", render: (r) => money(r.taxable) }, { key: "vat", label: "VAT reversed", align: "right", render: (r) => money(r.vat) },
    { key: "total", label: "Total", align: "right", render: (r) => money(r.total) },
  ],
  customers: [
    { key: "customer", label: "Customer" }, { key: "trn", label: "TRN" }, { key: "invoices", label: "Invoices", align: "right" },
    { key: "taxable", label: "Net taxable", align: "right", render: (r) => money(r.taxable) }, { key: "vat", label: "Net VAT", align: "right", render: (r) => money(r.vat) },
    { key: "credited", label: "Credited", align: "right", render: (r) => money(r.credited) }, { key: "total", label: "Invoiced", align: "right", render: (r) => money(r.total) },
  ],
};

function summaryRows(k) {
  return [
    { line: "Standard-rated supplies (5%)", amount: k.taxableSales, vat: k.outputVatOnSales },
    { line: "Zero-rated supplies", amount: k.zeroRatedSales, vat: 0 },
    { line: "Exempt supplies", amount: k.exemptSales, vat: 0 },
    { line: "Out-of-scope supplies", amount: k.outOfScopeSales, vat: 0 },
    { line: "Supplies subject to reverse charge (issued)", amount: k.reverseChargeSales, vat: 0 },
    { line: "Less: VAT on tax credit notes", amount: null, vat: -k.vatCredits },
    { line: "Reverse charge on purchases (self-assessed)", amount: null, vat: k.reverseChargeOutputVat },
    { line: "Total output VAT", amount: null, vat: k.outputVat, bold: true },
    { line: "Input VAT on purchases (total)", amount: k.totalPurchasesExclVat, vat: k.inputVat },
    { line: "  of which recoverable", amount: null, vat: k.recoverableVat },
    { line: "  of which non-recoverable", amount: null, vat: k.nonRecoverableVat },
    { line: "  of which not yet classified", amount: null, vat: k.inputVatPendingClassification },
    { line: "Net VAT payable / (refundable)", amount: null, vat: k.netVatPayable, bold: true },
  ];
}

export default function VATReportsPage({ invoices, creditNotes, customers = [], companyProfile, companyId, onMenuToggle, initialTab = "summary", title = "VAT Reports" }) {
  const year = new Date().getFullYear();
  const periods = useMemo(() => [...vatPeriods(companyProfile, year - 1), ...vatPeriods(companyProfile, year)], [companyProfile, year]);
  const [tab, setTab] = useState(initialTab);
  const [from, setFrom] = useState(`${year}-01-01`);
  const [to, setTo] = useState(`${year}-12-31`);
  const [customerKey, setCustomerKey] = useState("");
  const [category, setCategory] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [warning, setWarning] = useState(null);
  const printRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchCompanyExpenses(companyId).then(({ rows, warning: w }) => { if (alive) { setExpenses(rows); setWarning(w); } });
    return () => { alive = false; };
  }, [companyId]);

  const report = useMemo(() => buildVATReport({ invoices, creditNotes, expenses, from, to, customerKey: customerKey || undefined, category: category || undefined }),
    [invoices, creditNotes, expenses, from, to, customerKey, category]);
  const k = report.kpis;

  const tableFor = (t) => {
    if (t === "summary") return { rows: summaryRows(k), cols: [
      { key: "line", label: "VAT return line", render: (r) => r.bold ? <b>{r.line}</b> : r.line },
      { key: "amount", label: "Amount (AED)", align: "right", render: (r) => (r.amount === null ? "" : money(r.amount)) },
      { key: "vat", label: "VAT (AED)", align: "right", render: (r) => r.bold ? <b>{money(r.vat)}</b> : money(r.vat) },
    ] };
    if (t === "sales") return { rows: report.salesRows, cols: COLS.sales };
    if (t === "transactions") return { rows: report.transactions, cols: COLS.sales };
    if (t === "purchases") return { rows: report.purchaseRows, cols: COLS.purchases };
    if (t === "creditnotes") return { rows: report.creditNoteRows, cols: COLS.creditnotes };
    return { rows: report.customerRows, cols: COLS.customers };
  };
  const { rows, cols } = tableFor(tab);
  const exportCols = cols.map((c) => ({ key: c.key, label: c.label }));
  const fileBase = `VAT_${TABS.find((t) => t.id === tab).label.replace(/\W+/g, "_")}_${from}_${to}`;

  const customerOptions = useMemo(() => {
    const seen = new Map();
    invoices.filter((i) => i.countryCode === "AE").forEach((i) => {
      const key = i.buyer?.customerId || i.buyer?.companyName || i.buyer?.name;
      if (key && !seen.has(key)) seen.set(key, i.buyer?.companyName || i.buyer?.name);
    });
    return [...seen.entries()];
  }, [invoices]);

  return (
    <>
      <PageTopbar title={title} subtitle={`${companyProfile?.name || ""} · TRN ${companyProfile?.trn || "not set"} · AED`} onMenuToggle={onMenuToggle}
        actions={<>
          <button type="button" className="secondary-button" onClick={() => downloadText(`${fileBase}.csv`, toCSV(rows, exportCols), "text/csv")}><FileDown size={15} /> CSV</button>
          <button type="button" className="secondary-button" onClick={() => {
            const ws = XLSX.utils.json_to_sheet(rows.map((r) => Object.fromEntries(exportCols.map((c) => [c.label, r[c.key] ?? ""]))));
            const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Report"); XLSX.writeFile(wb, `${fileBase}.xlsx`);
          }}><FileSpreadsheet size={15} /> Excel</button>
          <button type="button" className="secondary-button" onClick={() => printRef.current && buildInvoicePdf(printRef.current, `${fileBase}.pdf`)}><FileText size={15} /> PDF</button>
        </>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {warning && <Notice tone="warn">{warning}</Notice>}
        <Card>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
            <label className="field"><span>VAT period</span>
              <select value="" onChange={(e) => { const p = periods[Number(e.target.value)]; if (p) { setFrom(p.from); setTo(p.to); } }}>
                <option value="">Choose period…</option>
                {periods.map((p, i) => <option key={p.from} value={i}>{p.label}</option>)}
              </select>
            </label>
            <label className="field"><span>Financial year</span>
              <select value="" onChange={(e) => {
                const y = Number(e.target.value); if (!y) return;
                const m = Number(companyProfile?.financialYearStartMonth || 1);
                const start = new Date(Date.UTC(y, m - 1, 1)); const end = new Date(Date.UTC(y + 1, m - 1, 0));
                setFrom(start.toISOString().slice(0, 10)); setTo(end.toISOString().slice(0, 10));
              }}>
                <option value="">Choose…</option>{[year - 2, year - 1, year].map((y) => <option key={y} value={y}>FY starting {y}</option>)}
              </select>
            </label>
            <label className="field"><span>From</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="field"><span>To</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            <label className="field"><span>Customer</span>
              <select value={customerKey} onChange={(e) => setCustomerKey(e.target.value)}>
                <option value="">All customers</option>{customerOptions.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </label>
            <label className="field"><span>Tax category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All</option>{Object.values(VAT_CATEGORIES).map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </label>
          </div>
        </Card>

        <KpiGrid min={170}>
          <Kpi label="Total sales" value={money(k.totalSales)} />
          <Kpi label="Taxable sales" value={money(k.taxableSales)} />
          <Kpi label="Zero-rated" value={money(k.zeroRatedSales)} />
          <Kpi label="Exempt" value={money(k.exemptSales)} />
          <Kpi label="Out of scope" value={money(k.outOfScopeSales)} />
          <Kpi label="Output VAT" value={money(k.outputVat)} tone="accent" />
          <Kpi label="Input VAT" value={money(k.inputVat)} />
          <Kpi label="Recoverable VAT" value={money(k.recoverableVat)} tone="good" />
          <Kpi label="Non-recoverable" value={money(k.nonRecoverableVat)} />
          <Kpi label="VAT credits" value={money(k.vatCredits)} />
          <Kpi label="Net VAT payable" value={money(k.netVatPayable)} tone={k.netVatPayable > 0 ? "bad" : "good"} hint={k.inputVatPendingClassification > 0 ? `${money(k.inputVatPendingClassification)} input VAT not classified` : undefined} />
        </KpiGrid>

        <Card bodyStyle={{ padding: 0 }}>
          <div style={{ display: "flex", gap: 4, padding: "10px 12px", borderBottom: "1px solid var(--border)", flexWrap: "wrap" }}>
            {TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)}
                className={tab === t.id ? "primary-button" : "ghost-button"} style={{ fontSize: "0.8rem", padding: "6px 12px" }}>{t.label}</button>
            ))}
          </div>
          <div ref={printRef} style={{ background: "#fff", padding: 12 }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>{TABS.find((t) => t.id === tab).label} — {fmtDate(from)} to {fmtDate(to)}</div>
            <Table rows={rows} columns={cols} empty="No transactions in this period." />
          </div>
        </Card>
        <div style={{ fontSize: "0.74rem", color: "var(--muted)" }}>
          Figures are prepared from documents issued in SmartBillingDesk to help complete the FTA VAT return. They are not a filed return; review with your tax adviser.
          Foreign-currency documents are converted at the AED rate stored on each document.
        </div>
      </div>
    </>
  );
}
