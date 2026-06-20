# PRD — AgroTrade ERP
*Cloud-based business management system for a fertilizer & pesticides distribution business.*

> This is the dev-facing version of the PRD, trimmed for engineering use (no cover page / sign-off pages — those live in the client-facing Word doc). This file is the source of truth for *what* to build. `architecture.md` covers *how*. Story files in `docs/stories/` break this into buildable units.

---

## 1. Project Overview

The client buys products (fertilizers, pesticides, chemicals) from:
- **Companies** (brands/manufacturers), or
- **Individual dealers/suppliers** (no brand attached)

...and sells/supplies those products to other dealers and companies.

Core need: full financial visibility — cash in hand, bank balance, who owes the business money, who the business owes, and complete transaction history at any point in time. Prices are negotiated per deal, not fixed.

**MVP scope:** single user (the business owner). No multi-user roles in v1.

---

## 2. Goals

| # | Problem | Solution |
|---|---|---|
| 1 | Stock managed manually / on paper | Real-time digital stock for all products |
| 2 | No clear picture of who owes money | Complete ledger per party (Dr/Cr/Balance) |
| 3 | Prices vary per deal | Custom price per transaction, full history kept |
| 4 | No proper invoices for dealers | Auto-generated professional PDF invoices |
| 5 | Business performance hard to see | Filterable dashboard with date-range analytics |
| 6 | Returns cause confusion in accounts | Proper return flows updating stock + ledger |
| 7 | Partial payments not tracked clearly | Full installment/payment history per party |
| 8 | No visibility on cash/bank position | Cash in hand & bank balance tracking module |
| 9 | Cannot filter data by company/party | Company-wise, party-wise, product-wise drill-downs |

---

## 3. Users & Access

- Single Admin/Owner login (email + password via Supabase Auth).
- Full access to all modules. No role-based permissions in v1.
- *Future (v2):* multi-user with role-based access (accountant, salesperson).

---

## 4. Master Data

### 4.1 Companies (Brands / Manufacturers)
- Name, Contact Person, Phone, Address, Notes/Category

### 4.2 Products
A product's source is **either** a Company **or** a Dealer/Supplier (a Party) — never both, never neither.

| Field | Description |
|---|---|
| Product Name | |
| Source Type | `company` or `dealer` |
| Linked To | the specific company_id OR dealer party_id, matching source_type |
| Unit | bag, litre, kg, bottle, drum, etc. |
| Default Purchase Price | overridable per transaction |
| Default Sale Price | overridable per transaction |
| Opening Stock | stock on hand at first system entry |

### 4.3 Parties (Suppliers & Customers / Dealers)
A Party can be a **Supplier**, a **Customer**, or **Both**. The same party may also be the source for one or more Products (see 4.2).

| Field | Description |
|---|---|
| Name | |
| Type | `supplier` \| `customer` \| `both` |
| Phone, Address, NTN | optional |
| Opening Balance | amount they owe you (Dr, positive) or you owe them (Cr, negative), as of a chosen date |

Opening balances let the system reflect real current state from Day 1 without needing historical transaction data.

---

## 5. Purchase Management (Stock In)

A Purchase = buying products from a Company-linked dealer or any individual Supplier.

**Fields:** Purchase Date, Supplier (Party), Bill/Reference No. (optional), Product line items (product, qty, unit price — defaults to product's default price but is editable per line), Total Amount (auto), Payment Type (Cash / Bank / Credit), Amount Paid Now, Notes.

**Effects on save:**
- Stock increases for each purchased product.
- Supplier ledger: **debit** entry for full purchase amount (you owe more).
- If `amount_paid_now > 0`: ledger **credit** entry for that amount (you owe less), and the corresponding cash/bank balance decreases.
- Unpaid remainder stays as outstanding payable.

---

## 6. Sales Management (Stock Out)

A Sale = selling products to a dealer or customer.

**Fields:** Sale Date, Invoice Number (**auto-sequential**, e.g. `INV-0001`, system-generated, not editable), Customer (Party), Product line items (product, qty, unit price — editable per line), Total Amount (auto), Payment Type (Cash / Bank / Credit), Amount Received Now, Notes.

**Effects on save:**
- Stock decreases for each sold product.
- If stock is insufficient: **warn** the owner, but allow override/continue if they confirm.
- Customer ledger: **debit** entry for full sale amount (they owe more).
- If `amount_received_now > 0`: ledger **credit** entry for that amount (they owe less), and the corresponding cash/bank balance increases.
- Unpaid remainder stays as outstanding receivable.
- A PDF invoice is generated and downloadable/printable.

---

## 7. Returns & Adjustments

### 7.1 Purchase Returns (goods returned to a supplier)
- Select product(s) + quantity returned (optionally linked to an original purchase).
- Stock **decreases** by the returned quantity.
- A **Credit Note** is created — reduces what you owe the supplier (ledger credit).
- Requires a reason.

### 7.2 Sale Returns (customer returns goods to you)
- Select product(s) + quantity returned (optionally linked to an original sale).
- Stock **increases** by the returned quantity.
- A **Debit Note** is created — reduces what the customer owes you (ledger debit reduction, i.e. a credit entry against their balance).
- Requires a reason.

### 7.3 Manual Stock Adjustments
- For damage, breakage, counting corrections, etc.
- Quantity change can be positive or negative.
- **Reason is required.** Logged for audit trail — never silently editable/deletable.

---

## 8. Payment & Ledger Management

### 8.1 Payment Types
| Type | Description | Ledger Effect |
|---|---|---|
| Cash | Physical cash paid/received | Immediate settlement, updates cash in hand |
| Bank Transfer / Cheque | Bank-based payment | Immediate settlement, updates bank balance |
| Credit (Full) | No payment now | Balance stays fully outstanding |
| Partial Payment | Some now, rest later | Partial settlement, remainder outstanding |
| Standalone Payment | Payment recorded separately from any purchase/sale, against an existing balance | Reduces outstanding balance |

### 8.2 Party Ledger
Every party has a running ledger:
- Opening Balance (manually entered)
- Every purchase / sale / payment / return, dated
- Running Dr/Cr balance after every entry
- Closing Balance = current outstanding amount

**Example structure:**

| Date | Description | Debit (Dr) | Credit (Cr) | Balance | Type |
|---|---|---|---|---|---|
| 01 Jun | Opening Balance | — | — | Rs. 15,000 Dr | Opening |
| 03 Jun | Sale INV-0001 | Rs. 50,000 | — | Rs. 65,000 Dr | Sale |
| 05 Jun | Payment Received | — | Rs. 30,000 | Rs. 35,000 Dr | Payment |
| 08 Jun | Sale Return | — | Rs. 5,000 | Rs. 30,000 Dr | Return |
| | **Closing Balance** | | | **Rs. 30,000 Dr** | |

> Convention: Dr balance = party owes the business. Cr balance = business owes the party.

---

## 9. Cash & Bank Tracking

### 9.1 Cash in Hand
- Increases: cash received from sales/payments.
- Decreases: cash paid for purchases/payments to suppliers.
- Manual entries allowed (deposits/withdrawals).
- Opening cash balance set once, on Day 1.

### 9.2 Bank Account(s)
- One or more accounts: Bank Name, Account Title, Opening Balance.
- All bank-method transactions auto-update the relevant account's running balance.

### 9.3 Financial Position Summary
At any moment, show: Cash in Hand, Bank Balance (per account + total), Total Receivable, Total Payable, Net Position (Receivable − Payable).

### 9.4 Daily Cash Flow View
For any selected date/range: total cash in, total cash out, net movement, opening and closing balance for the period.

---

## 10. Dashboard & Analytics

### 10.1 Date Range Filter
Applies to every card/chart on the dashboard. Quick filters: Today, Yesterday, This Week, This Month, Last Month, This Year. Plus a custom From–To range picker.

### 10.2 KPI Cards
Cash in Hand · Bank Balance · Total Receivable · Total Payable · Net Position · Sales (period) · Purchases (period) · Gross Profit (period) = sales − purchase cost for the period.

### 10.3 Charts
- Sales vs Purchases (monthly bar chart, selected range)
- Daily cash flow (line graph, cash in vs out)
- Top 5 selling products (selected period)
- Top 5 customers by purchase amount
- Outstanding receivables by customer (bar)
- Outstanding payables by supplier (bar)

### 10.4 Drill-Down Views
All filterable by date range:
- **Company-wise:** sales/purchases by brand/company
- **Supplier-wise:** purchase totals + outstanding payable per supplier
- **Customer-wise:** sale totals + outstanding receivable per customer
- **Product-wise:** sales qty/value, stock movement (filterable by company too)
- **Payment-wise:** payments in/out grouped by method (cash/bank)

### 10.5 Quick Actions
New Sale · New Purchase · Record Payment · View Pending Receivables · View Pending Payables · Low Stock Alerts

---

## 11. Reports & Exports

All reports: date-range filterable, exportable as **PDF and Excel**.

| Report | Contents |
|---|---|
| Party Ledger | Full Dr/Cr history for any party — opening, transactions, closing |
| Purchase Register | All purchases in period — supplier, products, amounts, payment status |
| Sales Register | All sales in period — customer, products, amounts, payment status |
| Stock Report | Current stock level + value, all products |
| Receivables Report | Outstanding customer balances + aging |
| Payables Report | Outstanding supplier balances + aging |
| Cash Flow Report | Daily cash in/out, opening/closing balance for period |
| Company-Wise Report | Sales & purchases grouped by company/brand |
| Product-Wise Report | Stock movement, qty sold/bought per product |
| Profit & Loss (Basic) | Total sales − total purchase cost for period |
| Payment History | All payments, by type (cash/bank) |
| Return Register | All purchase/sale returns with reasons |

---

## 12. Invoice Management

### 12.1 Sale Invoice (PDF, auto-generated)
Business name/logo · Auto invoice number · Sale date + customer details · Itemized products (qty, unit, price, subtotal) · Total, amount paid, balance due · Payment method · Notes/terms · Signature/stamp space.

### 12.2 Purchase Record
Stored in full detail; printable summary for internal record-keeping (no formal "invoice" needed since it's an internal record of an external bill).

### 12.3 Credit Note / Debit Note
- **Credit Note** — issued on purchase return, reduces amount owed to supplier. PDF.
- **Debit Note** — issued on sale return, reduces amount owed by customer. PDF.

---

## 13. Screens Summary

| # | Screen | Priority |
|---|---|---|
| 1 | Dashboard | Must Have |
| 2 | Companies | Must Have |
| 3 | Products | Must Have |
| 4 | Parties | Must Have |
| 5 | Purchases | Must Have |
| 6 | Sales | Must Have |
| 7 | Purchase Returns | Must Have |
| 8 | Sale Returns | Must Have |
| 9 | Payments | Must Have |
| 10 | Party Ledger | Must Have |
| 11 | Cash & Bank | Must Have |
| 12 | Stock View | Must Have |
| 13 | Analytics (drill-downs) | Must Have |
| 14 | Reports | Must Have |
| 15 | Invoice Print | Must Have |
| 16 | Stock Adjustment | Must Have |

---

## 14. Out of Scope (v1 / MVP)

Do **not** build these unless explicitly re-scoped:
- Multiple user logins / role-based permissions
- SMS / WhatsApp invoice delivery
- Multi-branch / multi-warehouse support
- Barcode / QR scanning
- FBR / tax filing integration
- Mobile app (Android/iOS)
- Automated low-stock email alerts
- Customer self-service portal

---

## 15. Key Conventions for Engineering (cross-reference with `architecture.md`)

- Dr balance on a party = they owe the business. Cr balance = business owes them. This sign convention must be consistent everywhere (ledger, reports, dashboard).
- Every stock-affecting action (purchase, sale, return, adjustment) must be traceable back to its source record — never adjust `current_stock` without a corresponding row in the relevant transaction table.
- Every money-affecting action must write a ledger entry AND, if cash/bank was involved, a cash_register or bank_accounts movement. These two should never drift out of sync — if they can, that's a bug.
- Invoice numbers must never repeat or be reused, even if a sale is later deleted/voided (prefer a `void` flag over hard delete, per `CLAUDE.md` soft-delete convention).