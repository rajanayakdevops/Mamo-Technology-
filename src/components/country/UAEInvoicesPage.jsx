// ─────────────────────────────────────────────
// UAEInvoicesPage — "All Invoices" for a UAE company, plus UAEReceiptsPage.
// ─────────────────────────────────────────────
import { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { PageTopbar, Card, Table, Badge, Kpi, KpiGrid, money, fmtDate } from "./ui";
import { UAE_INVOICE_KINDS, docTotals, outstandingAmount, isDeletable } from "../../country/uae/uaeDocuments";

const kindLabel = (k) => {
  const t = UAE_INVOICE_KINDS[k]?.title || "Invoice";
  return t.charAt(0) + t.slice(1).toLowerCase();
};

export default function UAEInvoicesPage({ invoices, creditNotes, onCreate, onOpen, onDeleteDraft, onMenuToggle }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState("all");

  const rows = useMemo(() => invoices
    .filter((i) => i.countryCode === "AE")
    .filter((i) => status === "all" || (status === "draft" ? i.status !== "issued" : status === "issued" ? i.status === "issued"
      : i.status === "issued" && (i.paymentStatus || "Unpaid").toLowerCase() === status))
    .filter((i) => kind === "all" || i.invoiceKind === kind)
    .filter((i) => !q || [i.invoiceNumber, i.buyer?.companyName, i.buyer?.name, i.buyer?.trn].filter(Boolean).join(" ").toLowerCase().includes(q.toLowerCase()))
    .map((i) => ({ ...i, _t: docTotals(i), _open: i.status === "issued" ? outstandingAmount(i, creditNotes) : null }))
    .sort((a, b) => (b.invoiceDate || "").localeCompare(a.invoiceDate || "")), [invoices, creditNotes, q, status, kind]);

  const issued = rows.filter((r) => r.status === "issued");
  const sum = (arr, f) => arr.reduce((s, r) => s + (f(r) || 0), 0);

  return (
    <>
      <PageTopbar title="All Invoices" subtitle="UAE invoices · AED" onMenuToggle={onMenuToggle}
        actions={<button type="button" className="primary-button" onClick={onCreate}><Plus size={15} /> New Invoice</button>} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <KpiGrid>
          <Kpi label="Issued invoices" value={issued.length} />
          <Kpi label="Total invoiced" value={money(sum(issued.filter((r) => r.currency === "AED"), (r) => r._t?.amountDue))} hint="AED invoices" />
          <Kpi label="VAT charged" value={money(sum(issued.filter((r) => r.currency === "AED"), (r) => r._t?.totalVat))} tone="accent" />
          <Kpi label="Outstanding" value={money(sum(issued.filter((r) => r.currency === "AED"), (r) => r._open))} tone="warn" />
          <Kpi label="Drafts" value={rows.filter((r) => r.status !== "issued").length} />
        </KpiGrid>
        <Card>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            <div style={{ position: "relative", flex: "1 1 220px" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: 11, color: "var(--muted)" }} />
              <input style={{ paddingLeft: 30, width: "100%" }} placeholder="Search number, customer, TRN" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option><option value="draft">Draft</option><option value="issued">Issued</option>
              <option value="unpaid">Unpaid</option><option value="partial">Partial</option><option value="paid">Paid</option>
            </select>
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">All types</option>
              {Object.values(UAE_INVOICE_KINDS).map((k) => <option key={k.value} value={k.value}>{kindLabel(k.value)}</option>)}
            </select>
          </div>
          <Table
            rows={rows}
            onRowClick={onOpen}
            empty="No UAE invoices yet. Click “New Invoice” to create one."
            columns={[
              { key: "invoiceNumber", label: "Number", render: (r) => r.invoiceNumber || <i style={{ color: "var(--muted)" }}>Draft</i> },
              { key: "kind", label: "Type", render: (r) => kindLabel(r.invoiceKind) },
              { key: "invoiceDate", label: "Date", render: (r) => fmtDate(r.invoiceDate) },
              { key: "buyer", label: "Customer", render: (r) => r.buyer?.companyName || r.buyer?.name || "—" },
              { key: "trn", label: "Customer TRN", render: (r) => r.buyer?.trn || "—" },
              { key: "vat", label: "VAT", align: "right", render: (r) => money(r._t?.totalVat, r.currency) },
              { key: "total", label: "Total", align: "right", render: (r) => <b>{money(r._t?.amountDue, r.currency)}</b> },
              { key: "status", label: "Status", render: (r) => r.status === "issued" ? <Badge>{r.paymentStatus || "Unpaid"}</Badge> : <Badge tone="draft">Draft</Badge> },
              { key: "actions", label: "", render: (r) => isDeletable(r) ? (
                <button type="button" className="ghost-button" title="Delete draft"
                  onClick={(e) => { e.stopPropagation(); onDeleteDraft(r.id); }}><Trash2 size={14} /></button>
              ) : null },
            ]}
          />
        </Card>
      </div>
    </>
  );
}

export function UAEReceiptsPage({ invoices, onOpen, onMenuToggle }) {
  const payments = invoices.filter((i) => i.countryCode === "AE" && i.status === "issued")
    .flatMap((i) => (i.payments || []).map((p) => ({ ...p, invoice: i, id: p.id })))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const total = payments.filter((p) => p.invoice.currency === "AED").reduce((s, p) => s + Number(p.amount || 0), 0);
  return (
    <>
      <PageTopbar title="Receipts" subtitle="Payments received against UAE invoices" onMenuToggle={onMenuToggle} />
      <div className="page-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <KpiGrid><Kpi label="Payments" value={payments.length} /><Kpi label="Collected (AED)" value={money(total)} tone="good" /></KpiGrid>
        <Card>
          <Table rows={payments} onRowClick={(p) => onOpen(p.invoice)} empty="No payments recorded yet. Open an issued invoice and click “Record payment”."
            columns={[
              { key: "date", label: "Date", render: (p) => fmtDate(p.date) },
              { key: "invoice", label: "Invoice", render: (p) => p.invoice.invoiceNumber },
              { key: "customer", label: "Customer", render: (p) => p.invoice.buyer?.companyName || p.invoice.buyer?.name },
              { key: "mode", label: "Mode" },
              { key: "reference", label: "Reference" },
              { key: "amount", label: "Amount", align: "right", render: (p) => <b>{money(p.amount, p.invoice.currency)}</b> },
            ]} />
        </Card>
      </div>
    </>
  );
}
