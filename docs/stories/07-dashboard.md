# Story 07 — Dashboard & Analytics

## Goal
After this story, the owner's first screen on login is a full dashboard: KPI cards, charts, a global date range filter, and drill-down views by company/supplier/customer/product/payment method — all reading from data that Stories 02–06 have already been writing.

## Depends On
Stories 00–06 (this story is almost entirely read-only aggregation across everything built so far — `getPartyBalance` from Story 05, cash/bank logic from Story 06, stock from Story 01/02/03/04)

## Scope (What to Build)

### 1. Global date range filter component
- Quick filters: Today, Yesterday, This Week, This Month, Last Month, This Year
- Custom From–To date picker
- This filter state should drive every card/chart on the dashboard — build it once as a shared component/context, don't duplicate the filter logic per-widget

### 2. KPI Cards (top of dashboard)
| Card | Computation |
|---|---|
| Cash in Hand | From Story 06's cash register calculation (NOT date-filtered — always "right now") |
| Bank Balance | From Story 06 (NOT date-filtered — always "right now") |
| Total Receivable | Sum of positive/Dr party balances via getPartyBalance (NOT date-filtered) |
| Total Payable | Sum of negative/Cr party balances (NOT date-filtered) |
| Net Position | Receivable minus Payable (NOT date-filtered) |
| Sales (Period) | Sum of sales.total_amount where sale_date falls in the selected filter range, excluding voided |
| Purchases (Period) | Sum of purchases.total_amount in range, excluding voided |
| Gross Profit (Period) | Sales (Period) minus Purchases (Period) — a simplified P&L, not true COGS-matched profit. Label clearly as "Gross Profit (Simplified)" so the owner doesn't mistake it for full accounting profit |

**Important distinction to get right:** the first 5 cards represent the business's *current state* and must NOT change when the date filter changes. The last 3 represent *activity during the selected period* and SHOULD change with the filter. Don't let the date filter accidentally apply to all 8 cards uniformly — that would misrepresent the business's actual current position.

### 3. Charts (respect the date filter, except where noted)
- **Sales vs Purchases bar chart** — monthly buckets within the selected range (or last 6 months if range is broad/unset)
- **Daily cash flow line graph** — reuses Story 06's daily cash flow data, for the selected range
- **Top 5 selling products** — by total sale value, within selected range
- **Top 5 customers by purchase amount** — within selected range
- **Outstanding receivables by customer** (bar chart) — current state, NOT date-filtered
- **Outstanding payables by supplier** (bar chart) — current state, NOT date-filtered

### 4. Drill-down views (separate pages or expandable sections, linked from the dashboard)
| View | Route (suggested) | Content |
|---|---|---|
| Company-wise | /analytics/companies | Per company: total sales value of its products, total purchase value, for selected date range |
| Supplier-wise | /analytics/suppliers | Per supplier: total purchased from them (in range) + current outstanding payable (always current) |
| Customer-wise | /analytics/customers | Per customer: total sold to them (in range) + current outstanding receivable (always current) |
| Product-wise | /analytics/products | Per product: quantity sold/bought (in range), current stock (always current), optionally filterable further by company |
| Payment-wise | /analytics/payments | All payments in range, grouped by method (cash/bank) and direction (in/out) |

Each drill-down table should be sortable by its key numeric column and should respect the same global date filter pattern as the main dashboard.

### 5. Quick Actions section
- Buttons: New Sale, New Purchase, Record Payment — link directly to the respective /new forms from earlier stories
- "View Pending Receivables" / "View Pending Payables" — link to filtered views (could reuse the Customer-wise / Supplier-wise drill-downs, filtered to balance not equal to zero)
- Low Stock Alerts — needs a "minimum stock threshold" concept. **This wasn't defined in earlier stories — ask me whether to add a minimum_stock_level field to products now (small migration) or skip this widget for v1.**

## Business Rules / Edge Cases
- **Voided purchases/sales must be excluded from all period calculations** (Sales/Purchases/Profit cards, charts) — confirm this filtering is applied consistently everywhere, not just in one card.
- **Current-state metrics must never be affected by the date filter** — this is the most important distinction in this story; get it wrong and the dashboard becomes actively misleading to a non-technical owner.
- **All aggregation should reuse existing utilities** (getPartyBalance from Story 05, cash/bank calculations from Story 06) rather than writing parallel, possibly-inconsistent queries. If a new aggregation utility is needed (e.g. company-wise rollups), build it once and make it reusable for Story 08's reports too, since reports will need overlapping calculations.
- **Performance note:** for MVP single-user scale, simple queries on each dashboard load are fine — don't over-engineer caching or materialized views unless data volume becomes a real problem later.

## Out of Scope (Do Not Build Yet)
- PDF/Excel export of any dashboard data (Story 08 owns formal reports; dashboard is on-screen viewing only)
- Low Stock Alerts, if we decide to defer the minimum_stock_level field (see flagged question above)
- Any settings/configuration screen beyond what's already been built

## Acceptance Criteria
- [ ] Date filter changes correctly update period-based cards/charts but leave current-state cards/charts unchanged
- [ ] Voided sales/purchases are excluded from all period totals (verify by voiding one and confirming the numbers shift correctly)
- [ ] Sales vs Purchases chart, daily cash flow chart, and top-5 lists all render correctly with real data
- [ ] All 5 drill-down views work, are sortable, and respect the date filter appropriately
- [ ] Quick action buttons correctly link to existing forms from earlier stories
- [ ] Gross Profit card is clearly labeled as simplified, not full accounting profit

## Questions to Ask Me Before Starting
- Low Stock Alerts: add minimum_stock_level to products now, or skip this widget entirely for v1? Need a decision before touching the Quick Actions section.
- Any preference on chart library defaults (colors etc.) or should this follow whatever design system already exists in the project?

## My Review Checklist (for myself)
- [ ] I changed the date filter and confirmed Cash/Bank/Receivable/Payable cards did NOT change, while Sales/Purchases/Profit did
- [ ] I voided a sale and confirmed it disappeared from the period totals but the dashboard didn't break
- [ ] I checked at least one drill-down view's numbers against a manual spot-check
- [ ] I confirmed no aggregation logic was duplicated when it should have reused Story 05/06 utilities
