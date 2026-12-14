# SmartBillingDesk: India + UAE Expansion. Phase 1 Audit and Implementation Plan

Date of audit: 2026-11-25. The audit was carried out on the working copy at `Smart Billing Desk/`.

---

## 1. Current architecture

| Layer | What's there |
|---|---|
| Frontend | React 18 + Vite 5 SPA. A single 131 KB `src/App.jsx` holds the shell, sidebar, router (`PAGE_ROUTES`), the Invoices and Receipts pages, and all company state. Feature pages live in `src/components/`. |
| Data access | **The browser talks to Supabase directly**, through `src/utils/api.js`, `creditNotes.js` and `financialYearApi.js`, protected by RLS (`auth.uid() = user_id`). |
| Backend | Express (`server.js`) with `backend/routes/*` as a parallel REST API (`/api/rest/v1/...`). Expenses, employees, approvals, dashboard and notifications go through it. Email, GST lookup, Razorpay, the OpenAI invoice extractor and Google Drive are also served here. |
| Auth | Supabase Auth with JWTs. The backend uses `requireAuth`, which validates the bearer token. The admin user is whoever has `VITE_ADMIN_EMAIL`. Employees have a separate auth (`employeeAuth`). |
| PDF | Client-side: `html2canvas` → `jsPDF` (`utils/invoice.js`). `pdfkit` is also installed. |
| Tenancy | Per **user**, then per **company profile**. Each row carries `user_id` plus `company_id` (TEXT). |
| Tests | **None.** There is no test runner and no CI. |
| Version control | `.git` exists but **git is not installed on this machine**, so no branch could be created (see §10). |

### Company/workspace model
- Company profiles are **not a table**. They are a JSON array stored in `user_settings` under key `company_profiles_list`, with the shape `[{ id: "profile-<uuid>" | "default", profile_data: {...} }]`.
- `profile_data` already has a free-text `country: "India"` field, plus services, bank accounts and email templates.
- The workspace switcher (`Sidebar` in App.jsx) sets `activeProfileId`, which is persisted in localStorage. `loadCompanyData()` then reloads invoices, credit notes, customers, projects and settings.
- The number of profiles is limited by plan: starter 1, growth 3, pro 5.

## 2. Existing modules (all preserved)
Dashboard · New Invoice (General / PO / Milestone) · All Invoices · Bulk CSV Import · Import Invoice (AI extraction) · Receipts · Credit Notes · Customers · Projects + milestones · Expenses (dashboard, expenses, approvals, reports, employees, categories) · Financial Years · Email Templates · Settings (plan, company profiles, services, bank accounts, Google Drive) · WhatsApp sharing · invoice share links · notifications (realtime + push) · Razorpay plans · Admin · public GST and EMI calculators · landing page.

## 3. Database overview

| Table | Key columns | Notes |
|---|---|---|
| `invoices` | `user_id, invoice_id (unique), invoice_data JSONB, company_id TEXT, financial_year_id, saved_at` | **The whole invoice is a JSON document.** |
| `credit_notes` | `user_id, note_id, note_data JSONB, company_id, financial_year_id` | JSON document. |
| `customers` | typed columns: `customer_name, company_name, gstin, state, state_code, country, ...`, plus `company_id` | Base `CREATE TABLE` is **not in the repo**. |
| `projects` | `id, project_data JSONB, company_id` | |
| `user_settings` | `(user_id, key) → value JSONB` | Holds company profiles. |
| `financial_years` (+ audit log) | `company_id TEXT, start_date, end_date, is_active, is_closed` | The backfill hardcodes an **April–March** year. |
| `expenses`, `employees`, `expense_categories`, ... | `company_id **UUID**`, `currency DEFAULT 'INR'`, `gst_included`, `tax_pct`, `base_amount`, `tax_amount` | See risk R6. |
| `user_plans`, `google_drive_tokens`, `invoice_shares`, `notifications` | | |

Because invoices and credit notes are JSONB, **UAE fields can be added to the documents without any table migration**, and historical rows are never rewritten.

## 4. Existing tax implementation
- `src/utils/gst.js` handles `determineTaxType` (intra-state vs inter-state, by state code) and `calculateGSTAmounts`. Any odd paisa goes to SGST.
- `src/utils/invoice.js → calculateInvoiceTotals` applies **one GST rate per invoice** (`invoice.gstRate`) to the sum of taxable amounts, then splits it into CGST/SGST or IGST. It uses float maths with `round2`.
- **Amounts are stored in INR**: the field is `item.rateInr`, and `formatMoney(amountInr, cur)` converts with **static rates** (USD 83.1, EUR 90.4) taken from `data/defaults.js`.
- India-specific UI includes the GSTIN lookup (`/api/gst-verify`), the Indian states list, HSN/SAC, LUT/export invoice types, a declaration that defaults to the IGST Act, CGST/SGST/IGST columns in the preview and PDF, and amount in words.
- Credit notes (`utils/creditNotes.js`) use a per-line `taxPct` with float maths, and number `CN-NNN-YYYY/YY` on the Indian financial year.
- Invoice numbering is `PREFIX-NNN-YYYY/YY` (Indian FY), counted per service among the drafts that have been loaded.
- **E-Way Bill**: there is only a free-text `ewayBillNumber` field on the invoice, which is printed on the PDF. **No E-Way Bill module exists.**

**194 hardcoded INR / `en-IN` / ₹ occurrences across 33 files**, concentrated in DashboardPage (37), GSTCalculator, FinancialYears and Expenses.

## 5. Risks

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| R1 | **Data isolation:** every fetch uses `company_id.eq.X OR company_id IS NULL`. A new UAE company would show the legacy (Indian) rows that have a NULL company. | High | Only India companies include NULL rows (`src/country/companyScope.js`, built and tested). |
| R2 | Amounts are stored as INR (`rateInr`) and converted at static rates. Running AED through `formatMoney` would convert INR→AED with a wrong rate. | High | UAE documents store native AED amounts and use the new `formatCurrency` (no conversion). Indian code paths are untouched. |
| R3 | `handleOpenDraft` **rewrites the FY suffix of the invoice number** whenever an old invoice is opened (existing behaviour). Under UAE invoice rules, issued numbers must never change. | High for UAE | UAE invoices use their own numbering service and are locked once issued. India behaviour is left unchanged, and the issue is flagged to you separately. |
| R4 | Issued invoices can be hard-deleted (`deleteInvoice`). UAE needs a credit-note workflow and an audit trail. | High for UAE | For UAE, issued invoices can only be cancelled or credited, never deleted. Drafts stay deletable. |
| R5 | Invoice numbers are generated client-side by counting the drafts that are loaded. Two tabs can produce duplicate numbers. | Medium | UAE numbering uses a DB sequence or RPC with a unique constraint per company. |
| R6 | `expenses.company_id` is **UUID**, but company IDs are `profile-<uuid>` or `"default"` (TEXT everywhere else). | Unknown | **Check the live DB.** If inserts of `profile-...` succeed, the column was already altered. |
| R7 | The `customers` base schema is not in the repo, so adding typed columns blindly could break inserts. | Medium | Additive `ADD COLUMN IF NOT EXISTS` with defaults. The UI sends new fields only for UAE companies. |
| R8 | App.jsx is 131 KB with no tests, so editing it has a high blast radius. | Medium | Make small wiring edits only. New screens go in new components, and the characterization tests guard the GST maths. |
| R9 | The FY migration hardcodes April–March, and `getFinancialYear()` in App.jsx assumes the Indian FY. | Medium | UAE companies use a configurable FY via the country config. Indian code is untouched. |
| R10 | Float maths in GST. | Low (existing behaviour) | **Not changed**, because changing it could alter historical totals. The new engine uses exact decimals. |
| R11 | No git on this machine, and the working copy is inside OneDrive. | High (process) | See §10. |

## 6. Files that will need modification (later phases, small additive edits)
- `src/App.jsx`: add sidebar items gated by country, routes for new pages, a country badge in the switcher, and country-aware `createNewInvoice`.
- `src/utils/api.js`, `src/utils/creditNotes.js`, `src/utils/expenseApi.js`: use `companyRowFilter` (R1).
- `src/components/CompanyProfileCard.jsx`: add a country selector, then UAE fields (emirate, TRN, VAT registration, PO Box, trade name).
- `src/components/CustomersPage.jsx`: conditional UAE fields.
- `src/components/AddExpenseModal.jsx` / `ExpensesPage.jsx`: UAE input VAT fields.
- `src/components/DashboardPage.jsx`: currency from company, and a VAT widget for UAE (existing cards kept).
- `backend/routes/*`: new routes only (eInvoice, e-way bill, delivery notes). Existing routes are not changed.

New UAE screens (invoice editor/preview, VAT dashboard, eInvoicing, delivery notes) and the India E-Way Bill module will be **new components**. The existing Indian `InvoiceEditor`/`InvoicePreview` stay as they are.

## 7. Proposed architecture

```
src/country/
  countries.js          Country registry (currency, tax system, registration, FY, feature flags)  ✅ built
  decimal.js            Exact fixed-point money arithmetic (BigInt), half-up rounding             ✅ built
  currency.js           formatCurrency (no conversion), explicit-rate convert                      ✅ built
  companyScope.js       Company isolation rule (R1)                                                ✅ built
  tax/
    taxEngine.js        getTaxProvider(companyProfile)                                             ✅ built
    IndiaGSTProvider.js Adapter over the existing GST code (no re-implementation)                  ✅ built
    UAEVATProvider.js   UAE VAT engine                                                             ✅ built
  einvoice/             (Phase 6) ElectronicInvoiceProvider interface, PINT AE builder, validator,
                        MockProvider, NotConnectedProvider
  logistics/            (Phase 7/8) E-Way Bill (IN) and Delivery Note (AE) models + validation
```

Rules:
- Country is set by an **explicit** `profile_data.countryCode`. If it's absent, the company is India, so all existing companies are unaffected. The free-text `country` address field never switches the tax system.
- Components call `getTaxProvider(companyProfile)`. They never branch on country for tax maths.
- UAE invoice documents carry `countryCode: "AE"`, `currency`, `pricesIncludeVat`, `items[].unitPrice` (native AED, not `rateInr`), `items[].taxCategory`, a frozen `taxSnapshot` (calculation result at issue time), `status` (`draft | issued | cancelled`), and `issuedAt`.
- Changing a company's country is only allowed while the company has no documents, and the change is audit-logged.

## 8. Database migration strategy
All migrations are additive: `ADD COLUMN IF NOT EXISTS` / `CREATE TABLE IF NOT EXISTS`, each with a documented rollback, and none touching existing rows.

| Migration | Contents |
|---|---|
| `mc_001_country_columns.sql` | Nullable `country_code TEXT` and `currency TEXT` on `invoices`, `credit_notes`, `customers`, `expenses` (for filtering and reporting only; the JSON stays the source of truth). **No backfill**: NULL means India. Customers also get `trn`, `vat_registered`, `tax_treatment`, `emirate`, `customer_type`, `shipping_address`. |
| `mc_002_document_sequences.sql` | `document_sequences(user_id, company_id, doc_type, prefix, year, next_value)` plus a `next_document_number()` RPC, and a unique index on `(company_id, document_number)` for new UAE documents. |
| `mc_003_compliance_audit_log.sql` | `compliance_audit_logs`, append-only (RLS with no update or delete). Covers tax config changes, issuance, credit notes, eInvoice submission, e-way bill, and country/currency changes. |
| `mc_004_expenses_vat.sql` | On expenses: `supplier_trn`, `tax_treatment`, `recoverable_pct`, `recoverable_vat`, `non_recoverable_vat`, `invoice_reference`. |
| `mc_005_einvoicing.sql` | `einvoice_settings` (credential **references only**; secrets stay in server env or a vault), `einvoice_submissions`, `einvoice_events`. All backend-only, with RLS denying the client. |
| `mc_006_eway_bills.sql` | `eway_bills` (India). |
| `mc_007_delivery_documents.sql` | `delivery_documents` (UAE and India). |

## 9. Compliance research (verified 2026-11-25; **legal review still required**)
- **UAE eInvoicing:** Peppol-based **PINT AE** through Ministry of Finance-Accredited Service Providers (5-corner model). Voluntary pilot from 1 Jul 2026. For businesses with revenue of AED 50m or more, the deadline to appoint an ASP was moved to 30 Oct 2026 and go-live is **1 Jan 2027**. Other businesses must appoint by 31 Mar 2027 and go live **1 Jul 2027**. Ministerial Decision No. 168 of 2026 (ASP accreditation) has applied since 1 Oct 2026. Most of these sources are secondary, so dates must be confirmed on mof.gov.ae.
  → A PDF is not an eInvoice. SmartBillingDesk will **generate and validate PINT AE data and hand it to an ASP**. It cannot submit directly to the government. Live submission requires a contract with an ASP and that ASP's API.
- **UAE tax invoice / credit note:** Tax invoices and tax credit notes are governed by Articles 59 and 60 of the VAT Executive Regulation. Format rules changed recently (per an Alvarez & Marsal note from Sep 2025). A simplified tax invoice is allowed when the recipient is unregistered or the consideration is AED 10,000 or less. Sources disagree on whether that figure includes VAT; the engine treats it as **VAT-inclusive** (configurable). Corrections are made by tax credit note, not by editing.
- **UAE transport documents:** no UAE equivalent of India's e-way bill was identified. The plan is to offer *optional* Delivery Notes and Transport Documents, clearly labelled as non-government documents.
- **India E-Way Bill:** CGST Rule 138 applies. The inter-state threshold is ₹50,000; intra-state thresholds vary by state notification. Validity is 1 day per 200 km (20 km for over-dimensional cargo). These values will be **configuration, not hardcoded logic**. The NIC e-way bill API needs GSP/registered-API credentials, which are not available, so the module will support manual entry and recording externally generated EWBs, marked "API not connected".

## 10. Process blocker: no git
`git` is not on PATH, so I could not create `feature/multi-country-india-uae`. The project folder sits in OneDrive, which syncs every change immediately. Before any **existing** file is modified, you should either install Git for Windows (I will then create the branch and commit per phase) or explicitly accept working without a branch. Phase 2 so far added **only new files**, none of which are imported by the app.

## 11. Implementation roadmap

| Phase | Scope | Touches existing files? |
|---|---|---|
| 2a ✅ | Country registry, decimal maths, currency, tax provider interface, India adapter, isolation rule, tests | No |
| 3a ✅ | UAE VAT engine: categories S/Z/E/O/AE, inclusive/exclusive pricing, line and invoice discounts, rounding modes, FX to AED, input VAT recoverability, simplified-invoice check, credit-note validation | No |
| 2b | Wire in: country selector on company setup, switcher badge, `companyRowFilter` in fetches, migration `mc_001` | Yes, small |
| 3b | UAE company settings (emirate, TRN, VAT registration, filing period), UAE customer fields | Yes, small |
| 4 | UAE invoice editor, preview and PDF (Tax / Simplified / Proforma / Commercial), numbering sequences, issue lock, UAE tax credit notes | New components + routing |
| 5 | VAT dashboard and reports (summary, output/input, transactions, credit notes, customers) with PDF/Excel/CSV export (`xlsx` already installed) | New components |
| 6 | eInvoicing: PINT AE builder and validator, provider interface, mock and not-connected providers, settings, submission tracking, logs (backend only for credentials) | New files + backend routes |
| 7 | India E-Way Bill module (manual/recorded, NIC-ready adapter) | New components |
| 8 | UAE delivery notes and transport documents | New components |
| 9 | Full regression, plus manual checks of the existing India flows | |
| 10 | Deployment notes and migration runbook. **No production deploy without your approval.** | |

## 12. Status (end of this session)

| Item | Status |
|---|---|
| Codebase audit | Implemented |
| Country config, decimal, currency, isolation helper | Implemented, tested (not wired into UI yet) |
| UAE VAT engine | Implemented, tested |
| India GST characterization tests | Implemented, passing against the **unmodified** existing code |
| Build | Passes (`vite build`; the chunk-size warning was already there) |
| Phase 2b: country selector, switcher badge, data isolation, UAE company fields | Implemented, build passes; **not yet clicked through in a browser** |
| Migrations `mc_001`, `mc_003` | Written, **not yet run** (run them in Supabase, see below) |
| eInvoicing, E-Way Bill, delivery notes, VAT reports | Not implemented |
| Live ASP / NIC integrations | Requires external credentials and an official provider |
| VAT invoice field list, thresholds, eInvoicing dates | Requires legal/compliance verification |

## 13. Phase 2b change log

Git is unavailable, so every existing file was copied to `.multicountry-backups/phase-2b/` before it was edited. To undo the phase, copy those files back.

| File | Change |
|---|---|
| `src/utils/api.js` | `fetchInvoices`, `fetchCustomers` and `fetchProjects` take an optional `{ includeLegacy }`, which defaults to `true` (the previous behaviour). |
| `src/utils/creditNotes.js` | `fetchCreditNotes` gets the same option. |
| `src/App.jsx` | Country badge in the workspace switcher. `loadCompanyData` keeps legacy NULL-company rows for India companies only. **Add Company** asks India or UAE. New country-change handler. **New Invoice** is blocked for UAE companies until Phase 4. |
| `src/components/CompanyProfileCard.jsx` | New "Country & Tax Jurisdiction" section. For UAE companies: UAE address fields, a UAE VAT section in place of the GST fields, and IBAN in place of IFSC. Indian companies render exactly as before. |
| New | `src/country/countryChange.js`, `src/country/countryApi.js`, `src/components/country/UAECompanyFields.jsx`, `tests/country/country-change.test.mjs`, `docs/multi-country/migrations/mc_001…`, `mc_003…` |

**One intentional behaviour change (all countries):** after **Add Company**, the app now loads the new company's own (empty) data. Previously the old company's invoices stayed on screen under the new company until the page was refreshed.

### Applying the migrations
Run these in the Supabase SQL editor, in this order. Both are additive and have a rollback documented at the top of the file.
1. `docs/multi-country/migrations/mc_003_compliance_audit_log.sql`. Until this has run, audit events only produce a console warning; nothing is blocked.
2. `docs/multi-country/migrations/mc_001_customers_country_fields.sql`. Needed before the UAE customer fields (Phase 3b) are used.

### Running the tests
```
node --import ./tests/support/register.mjs --test "tests/country/*.test.mjs"
```
`tests/support/register.mjs` resolves Vite-style extensionless imports so that the existing source can be tested without changing it.
