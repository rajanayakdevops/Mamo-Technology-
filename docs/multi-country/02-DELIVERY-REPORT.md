# SmartBillingDesk: India + UAE. Delivery report (all phases)

Date: 2026-11-26. This report follows Phase 1 (`01-AUDIT-AND-PLAN.md`).

## Status

| Area | Status |
|---|---|
| Country architecture: company country, currency, tax provider, data isolation | Implemented, tested |
| UAE VAT engine: S / Z / E / O / reverse charge, inclusive and exclusive pricing, discounts, rounding, FX to AED | Implemented, tested |
| UAE company setup and UAE customers | Implemented. Customers need migration **mc_001** |
| UAE Tax Invoice, Simplified Tax Invoice, Invoice (unregistered companies), Proforma, Commercial: editor, PDF, numbering, issue lock, payments | Implemented, tested (logic) |
| UAE tax credit notes: VAT reversal, over-credit block, PDF | Implemented, tested (logic) |
| UAE dashboard, VAT reports (6 reports, filters, CSV / Excel / PDF) | Implemented, tested (calculations) |
| UAE expenses: input VAT, supplier TRN, recoverable split | Implemented. Needs migration **mc_004** |
| UAE eInvoicing: PINT AE XML, validation, settings, submission tracking, logs, provider layer | Implemented. **Live integration NOT CONNECTED** (requires an ASP) |
| India E-Way Bill module | Implemented. **NIC API NOT CONNECTED**: manual entry and recording of the portal-generated EWB |
| UAE delivery notes, dispatch notes, shipment and transport documents | Implemented |
| Existing India GST behaviour | Unchanged; locked in by characterization tests |
| Browser click-through with a logged-in account | **Not done by the developer.** Use the checklist below |

## How each country works

- **Choosing the country.** Each company profile carries `countryCode`. If it is missing, the company is India, so every existing company stays on GST. The country is chosen when a company is added, or later in Settings → Country & Tax Jurisdiction. A company can only change country while it has no documents, and every change is audit-logged.
- **What a UAE company sees.** Dashboard, All Invoices, Receipts and Credit Notes show the UAE versions. A **UAE VAT & Compliance** menu group adds VAT Reports, eInvoicing and Delivery Notes.
- **What an Indian company sees.** Every existing page is unchanged, plus a **GST Compliance → E-Way Bills** menu item.
- **Data isolation.** UAE companies only load rows with their own `company_id`. Indian companies keep the existing behaviour, which includes legacy rows that have no company.
- **Where documents are stored.** UAE invoices and credit notes go into the existing `invoices` and `credit_notes` tables as JSON with `countryCode: "AE"`, so no migration is needed. E-way bills, delivery documents and eInvoice logs go into `user_settings` under the key `mc:<kind>:<companyId>`, also with no migration.

## Database migrations
Run them in the Supabase SQL editor. All are additive, and each file starts with its rollback.

| File | Needed for |
|---|---|
| `migrations/mc_003_compliance_audit_log.sql` | The audit trail. Without it, events are skipped with a console warning |
| `migrations/mc_001_customers_country_fields.sql` | UAE customers (TRN, emirate, VAT status) |
| `migrations/mc_004_expenses_vat.sql` | UAE expenses (input VAT). The file also checks audit risk R6: whether `expenses.company_id` is a UUID column |

## Environment variables (server only)
`EINVOICE_PROVIDER` (`none` | `mock`), `EINVOICE_ENVIRONMENT` (`test` | `production`), `EINVOICE_ASP_ENDPOINT`, `EINVOICE_ASP_API_KEY`, `EINVOICE_ASP_CLIENT_SECRET`. See `.env.example`. The mock provider is refused in production. It never reports "Accepted" and never transmits anything.

## API changes (additive)
- `GET /api/rest/v1/einvoice/status`, `POST /validate`, `POST /submit`, `GET /submissions/:id` (all require authentication) and `POST /webhook/:provider`.
- `POST/PUT /api/rest/v1/expenses` accept optional `supplier_trn`, `tax_treatment`, `recoverable_pct` and `invoice_reference`. Indian requests are unchanged.

## Tests
Run `npm test`. That gives 60 tests across 7 files: India GST characterization, the UAE VAT engine, decimal arithmetic, countries and isolation, country change rules, UAE documents and reports, PINT AE, e-way bills, delivery documents, and the eInvoice provider safety rules. The production build (`vite build`) passes.

## Manual test checklist (please run on a test account)
1. Settings → Add Company → **UAE**. Fill in the Tax section (VAT registered, TRN), emirate and address, then **Save Changes**.
2. Customers → New Customer, using the UAE form. This requires mc_001.
3. New Invoice → add lines with different VAT categories → **Issue**. Confirm the number `UAE-INV-YYYY-00001`, that the invoice is locked, and that the PDF shows TRN, VAT and the AED totals.
4. Record a payment. Check Receipts and the Dashboard KPIs.
5. Credit note against the invoice → **Issue**. Confirm the VAT reversal, and that crediting more than the invoice total is refused.
6. VAT Reports: change the period, export CSV, Excel and PDF.
7. eInvoicing: validate a document and view or download the XML. Submit should show **NOT CONNECTED**. With `EINVOICE_PROVIDER=mock`, it should show **Submitted (TEST)**.
8. Delivery Notes: create one from an invoice, set it to Delivered with a receiver, then download the PDF.
9. Switch to the Indian company. Confirm the GST dashboard, invoices, credit notes and receipts are unchanged. E-Way Bills → New → pick a goods invoice → fill in PIN codes, distance and vehicle → Save → **Record portal EWB** (12 digits) → check validity.
10. Add an expense in the UAE company (requires mc_004) and leave Recoverable % blank. Confirm VAT Reports shows the VAT as "not classified".

## Known limitations
- **Legal verification.** These still need checking: the invoice field list against the current Executive Regulation (Articles 59 and 60), the AED 10,000 simplified-invoice threshold, the PINT AE rule set, the transaction-type flags, the CountrySubentity format, and the e-way bill validity and cancellation windows.
- **No live connections.** A live ASP adapter and NIC API access both need contracts and credentials.
- **Numbering.** UAE invoice numbers are generated client-side from the highest existing number. Two people issuing at the same moment could collide. A database sequence would close this gap and is planned as a follow-up (an `mc_002` migration).
- **Concurrent edits.** E-way bill and delivery document lists use last-write-wins if the same list is edited in two tabs at once.
- **Financial Years page.** It still uses Indian FY titles. UAE reports use the company's configured financial-year start month instead.
- **Bulk CSV import.** It remains India-only.
- **Existing Indian behaviours left as they were** (flagged in the audit): Indian customers are created without a `company_id`, and opening an Indian invoice rewrites the financial-year suffix of its number.

## Backups
Each phase's original files are in `.multicountry-backups/phase-2b`, `phase-2c` and `phase-4-8`. Git is still not installed. Please install it and commit before deploying.

## Deployment
1. Install Git and commit to `feature/multi-country-india-uae`.
2. Run the migrations on a staging database first.
3. Set the environment variables on the server.
4. Run `npm test` and `npm run build`.
5. Deploy to staging and run the manual checklist.
6. **Deploy to production only with your approval.**
