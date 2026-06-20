# Story 08 — Reports & Exports (PDF + Excel)

## Goal
After this story, the owner can generate all 12 report types from the PRD, each filterable by date range, each exportable as both PDF and Excel.

## Depends On
Stories 00–07 (every report is a formatted view over data and aggregation logic already built — Story 05's ledger/balance utilities, Story 06's cash/bank, Story 07's drill-down aggregations)

## Scope (What to Build)

### 1. Shared PDF and Excel export utilities
- Decide on libraries with me before installing anything (per CLAUDE.md rule — no silent dependency installs). Propose options and trade-offs, I'll confirm.
- Build one reusable "export to PDF" function and one reusable "export to Excel" function that take a report's tabular data, headers, and title, so all 12 reports share the same export mechanism rather than each reinventing it.

### 2. Reports landing page (/reports)
- A simple list/menu of all 12 report types, each linking to its own report view with a date range filter built in.

### 3. The 12 reports (each gets its own route/view, e.g. /reports/party-ledger)

| # | Report | Data Source | Notes |
|---|---|---|---|
| 1 | Party Ledger | Story 05's ledger query, parameterized to pick any party first | Needs a party selector at the top |
| 2 | Purchase Register | purchases + purchase_items, date range | Exclude voided by default, toggle to include |
| 3 | Sales Register | sales + sale_items, date range | Same pattern |
| 4 | Stock Report | products.current_stock times price | Not date-filtered — current state snapshot |
| 5 | Receivables Report | Customers with non-zero Dr balance via getPartyBalance | Simple aging — confirm complexity with me |
| 6 | Payables Report | Suppliers with non-zero Cr balance | Same aging approach |
| 7 | Cash Flow Report | Story 06's daily cash flow logic | Date range required |
| 8 | Company-Wise Report | Story 07's company drill-down | Date range |
| 9 | Product-Wise Report | Story 07's product drill-down | Date range |
| 10 | Profit and Loss (Basic) | Sales (period) minus Purchases (period) | Same simplified definition as Story 07, label clearly |
| 11 | Payment History | payments table, date range, filterable by method | |
| 12 | Return Register | purchase_returns + sale_returns, date range | Include reason column |

### 4. Per-report UI pattern (consistent across all 12)
- Date range picker at top (where applicable — Stock Report and Receivables/Payables are current-state, no date filter needed)
- On-screen table preview before export
- "Export PDF" and "Export Excel" buttons
- PDF should include: report title, date range (if applicable), generation timestamp, clean tabular layout — not a screenshot of the HTML table
- Excel should be genuinely usable (proper column headers, numeric cells as numbers not text)

## Business Rules / Edge Cases
- **Voided transactions:** Purchase Register and Sales Register exclude voided records by default, with an explicit toggle to include them. Don't silently include or exclude without an option.
- **Aging calculation (Receivables/Payables):** keep simple for v1 — e.g. days since oldest unpaid transaction, or a basic 0-30/31-60/60+ bucket. If it gets complex (FIFO-matching specific invoices to payments), stop and ask me — that's bigger than this story intends.
- **Every report's totals must match what the Dashboard and Ledger already show for the same date range** — a mismatch is a bug, not a "different calculation method." Flag any temptation to write a new calculation instead of reusing an existing utility.
- **Excel export must use real numeric types** for money/quantity columns, not strings.

## Out of Scope (Do Not Build Yet)
- Scheduled/automated report generation or emailing — on-demand only
- Saved report templates or custom report builder — the 12 reports are fixed for v1
- Invoice PDF (Story 09 — a different document type from these tabular reports)

## Acceptance Criteria
- [ ] All 12 reports are accessible from /reports and render correctly with real data
- [ ] Each report's date filter (where applicable) works correctly
- [ ] PDF export produces a clean, readable document
- [ ] Excel export opens correctly with proper numeric formatting
- [ ] Purchase/Sales Register correctly excludes voided records by default, with working toggle
- [ ] At least one report's totals were cross-checked against the Dashboard for the same date range and matched exactly
- [ ] No report duplicates a calculation that already exists in Story 05/06/07 utilities

## Questions to Ask Me Before Starting
- PDF library choice: propose 1-2 options with trade-offs before installing.
- Excel library choice: same — propose before installing.
- Aging buckets: simple "days since oldest unpaid" number, or proper bucketed columns? Confirm before building.

## My Review Checklist (for myself)
- [ ] I generated each of the 12 reports at least once and visually confirmed the data looks right
- [ ] I exported at least 3 reports to PDF and opened them — checked formatting is clean
- [ ] I exported at least 3 reports to Excel and opened them — checked numbers are real numbers, not text
- [ ] I cross-checked one report's total against the Dashboard for the same period
- [ ] I toggled "include voided" on Purchase/Sales Register and confirmed it changes the result correctly
