// ─────────────────────────────────────────────
// UAEDashboardPage — dashboard for UAE companies (AED, VAT).
// India companies keep the existing DashboardPage unchanged.
// ─────────────────────────────────────────────
import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { PageTopbar, Card, Kpi, KpiGrid, Table, Badge, Notice, money, fmtDate } from "./ui";
import CompanyTaxStrip from "./CompanyTaxStrip";
import { buildVATReport } from "../../country/uae/uaeReports";
import { fetchCompanyExpenses } from "../../country/uae/uaeData";
import { docTotals } from "../../country/uae/uaeDocuments";

function fyRange(profile, mode) {
  const now = new Date();
  if (mode === "month") {
    const s = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
    const e = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 0));
    return { from: s.toISOString().slice(0, 10), to: e.toISOString().slice(0, 10), label: s.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) };
  }
  if (mode === "all") return { from: undefined, to: undefined, label: "All time" };
  const m = Number(profile?.financialYearStartMonth || 1);
  const y = now.getMonth() + 1 >= m ? now.getFullYear() : now.getFullYear() - 1;
  const s = new Date(Date.UTC(y, m - 1, 1)); const e = new Date(Date.UTC(y + 1, m - 1, 0));
  return { from: s.toISOString().slice(0, 10), to: e.toISOString().slice(0, 10), label: `FY ${s.toLocaleDateString("en-GB", { month: "short", year: "numeric" })} – ${e.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}` };
}

export default function UAEDashboardPage({ invoices, creditNotes, companyProfile, companyId, onCreateInvoice, onOpenInvoice, onNavigate, onMenuToggle }) {
  const [mode, setMode] = useState("fy");
  const [expenses, setExpenses] = useState([]);
  const [warning, setWarning] = useState(null);
  useEffect(() => {
    let alive = true;
    fetchCompanyExpenses(companyId).then(({ rows, warning: w }) => { if (alive) { setExpenses(rows); setWarning(w); } });
    return () => { alive = false; };
  }, [companyId]);

  const range = fyRange(companyProfile, mode);
  const r = useMemo(() => buildVATReport({ invoices, creditNotes, expenses, from: range.from, to: range.to }),
    [invoices, creditNotes, expenses, range.from, range.to]);
  const k = r.kpis;

  const monthly = useMemo(() => {
    const map = new Map();
    invoices.filter((i) => i.countryCode === "AE" && i.status === "issued" && (!range.from || i.invoiceDate >= range.from) && (!range.to || i.invoiceDate <= range.to))
      .forEach((i) => {
        const key = i.invoiceDate.slice(0, 7);
        const t = docTotals(i);
        const fx = i.currency === "AED" ? 1 : Number(i.exchangeRateToAED || 0);
        const row = map.get(key) || { month: key, Invoiced: 0, VAT: 0, Collected: 0 };
        row.Invoiced += (t?.amountDue || 0) * fx;
        row.VAT += (t?.totalVat || 0) * fx;
        row.Collected += (i.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0) * fx;
        map.set(key, row);
      });
    return [...map.values()].sort((a, b) => a.month.localeCompare(b.month))
      .map((x) => ({ ...x, month: new Date(`${x.month}-01T00:00:00`).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) }));
  }, [invoices, range.from, range.to]);

  const recent = invoices.filter((i) => i.countryCode === "AE").sort((a, b) => (b.invoiceDate || "").localeCompare(a.invoiceDate || "")).slice(0, 6);

  return (
    <>
      <PageTopbar title="Dashboard" subtitle={`${range.label} · UAE VAT · AED`} onMenuToggle={onMenuToggle}
        actions={<>
          <div className="dash-seg-control">
            {[["fy", "FY View"], ["month", "Month"], ["all", "All Time"]].map(([id, label]) => (
              <button key={id} type="button" className={`dash-seg-btn ${mode === id ? "active" : ""}`} onClick={() => setMode(id)}>{label}</button>
            ))}
          </div>
          <button type="button" className="primary-button" onClick={onCreateInvoice}><Plus size={15} /> New Invoice</button>
        </>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <CompanyTaxStrip companyProfile={companyProfile} onOpenSettings={() => onNavigate("settings")} />
        {warning && <Notice tone="warn">{warning}</Notice>}

        <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--muted)" }}>FINANCIAL</div>
        <KpiGrid>
          <Kpi label="Revenue (excl. VAT)" value={money(k.revenue)} tone="accent" />
          <Kpi label="Total invoiced" value={money(k.totalInvoiced)} hint={`${k.issuedInvoices} issued invoices`} />
          <Kpi label="Total collected" value={money(k.totalCollected)} tone="good" />
          <Kpi label="Outstanding receivables" value={money(k.outstandingReceivables)} tone="warn" />
          <Kpi label="Overdue invoices" value={k.overdueInvoices} hint={money(k.overdueAmount)} tone={k.overdueInvoices ? "bad" : "default"} />
          <Kpi label="VAT collected" value={money(k.outputVatOnSales)} />
        </KpiGrid>

        <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--muted)" }}>VAT</div>
        <KpiGrid>
          <Kpi label="Taxable sales" value={money(k.taxableSales)} />
          <Kpi label="Zero-rated sales" value={money(k.zeroRatedSales)} />
          <Kpi label="Exempt sales" value={money(k.exemptSales)} />
          <Kpi label="Out-of-scope sales" value={money(k.outOfScopeSales)} />
          <Kpi label="Output VAT" value={money(k.outputVat)} tone="accent" />
          <Kpi label="Input VAT" value={money(k.inputVat)} />
          <Kpi label="Recoverable VAT" value={money(k.recoverableVat)} tone="good" />
          <Kpi label="Non-recoverable VAT" value={money(k.nonRecoverableVat)} />
          <Kpi label="VAT credits" value={money(k.vatCredits)} />
          <Kpi label="Net VAT payable" value={money(k.netVatPayable)} tone={k.netVatPayable > 0 ? "bad" : "good"} />
        </KpiGrid>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 3fr) minmax(300px, 2fr)", gap: 14 }}>
          <Card title="Invoiced vs collected (AED)" subtitle="Issued invoices by month">
            {monthly.length === 0 ? <div style={{ color: "var(--muted)", padding: 30, textAlign: "center" }}>No issued invoices in this period.</div> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthly}>
                  <XAxis dataKey="month" fontSize={11} /><YAxis fontSize={11} />
                  <Tooltip formatter={(v) => money(v)} /><Legend />
                  <Bar dataKey="Invoiced" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="VAT" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
          <Card title="Recent invoices" actions={<button type="button" className="ghost-button" onClick={() => onNavigate("invoices")}>View all</button>}>
            <Table rows={recent} onRowClick={onOpenInvoice} empty="No invoices yet."
              columns={[
                { key: "n", label: "Number", render: (i) => i.invoiceNumber || <i>Draft</i> },
                { key: "d", label: "Date", render: (i) => fmtDate(i.invoiceDate) },
                { key: "t", label: "Total", align: "right", render: (i) => money(docTotals(i)?.amountDue, i.currency) },
                { key: "s", label: "", render: (i) => i.status === "issued" ? <Badge>{i.paymentStatus || "Unpaid"}</Badge> : <Badge tone="draft">Draft</Badge> },
              ]} />
          </Card>
        </div>
      </div>
    </>
  );
}
