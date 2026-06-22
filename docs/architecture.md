# Architecture & Database Schema

This is the shared technical reference. Update it as decisions are made — don't let it go stale.

---

## Core Tables (Draft — refine as we build each story)

### companies
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | text | |
| contact_person | text | nullable |
| phone | text | nullable |
| address | text | nullable |
| notes | text | nullable |
| is_active | boolean | default true |
| created_at / updated_at | timestamptz | |

### parties
*(Suppliers, Customers, or Both — and also covers individual "dealers" as a product source)*

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | text | |
| type | text | enum: 'supplier' \| 'customer' \| 'both' |
| phone | text | nullable |
| address | text | nullable |
| ntn | text | nullable |
| opening_balance | numeric(12,2) | positive = they owe you (Dr), negative = you owe them (Cr) |
| opening_balance_date | date | |
| is_active | boolean | default true |

### products
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | text | |
| source_type | text | enum: 'company' \| 'dealer' |
| company_id | uuid | nullable FK → companies, set if source_type = 'company' |
| dealer_party_id | uuid | nullable FK → parties, set if source_type = 'dealer' |
| unit | text | e.g. 'bag', 'litre', 'kg' |
| default_purchase_price | numeric(12,2) | |
| default_sale_price | numeric(12,2) | |
| current_stock | numeric(12,2) | maintained via triggers or app logic — decide in story 01 |
| is_active | boolean | default true |

### purchases / purchase_items
*(header + line items pattern)*

**purchases**: id, purchase_date, supplier_party_id, bill_reference, total_amount, payment_type, amount_paid, notes, created_at

**purchase_items**: id, purchase_id (FK), product_id (FK), quantity, unit_price, line_total

### sales / sale_items
*(mirror of purchases)*

**sales**: id, sale_date, invoice_number (auto-sequential, unique), customer_party_id, total_amount, payment_type, amount_received, notes, created_at

**sale_items**: id, sale_id (FK), product_id (FK), quantity, unit_price, line_total

### purchase_returns / purchase_return_items
**sale_returns / sale_return_items**
*(mirror structure of purchases/sales, plus a `reason` field and `original_purchase_id` / `original_sale_id` nullable FK)*

### ledger_entries
*(the single source of truth for all party balances — every purchase, sale, payment, and return writes here)*

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| party_id | uuid | FK → parties |
| entry_date | date | |
| description | text | e.g. "Sale INV-0001" |
| debit | numeric(12,2) | default 0 |
| credit | numeric(12,2) | default 0 |
| reference_type | text | 'purchase' \| 'sale' \| 'payment' \| 'purchase_return' \| 'sale_return' \| 'opening' |
| reference_id | uuid | nullable — points to the source record |
| running_balance | numeric(12,2) | computed at insert time, or via view — decide in story 05 |

### payments
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| party_id | uuid | FK |
| payment_date | date | |
| amount | numeric(12,2) | |
| direction | text | 'in' \| 'out' |
| method | text | 'cash' \| 'bank' |
| bank_account_id | uuid | nullable FK → bank_accounts |
| notes | text | nullable |

### bank_accounts
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| bank_name | text | |
| account_title | text | |
| opening_balance | numeric(12,2) | |
| current_balance | numeric(12,2) | maintained via triggers or app logic |

### cash_register
*(tracks cash-in-hand as a running ledger, similar pattern to ledger_entries)*

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| entry_date | date | |
| description | text | |
| cash_in | numeric(12,2) | default 0 |
| cash_out | numeric(12,2) | default 0 |
| reference_type | text | |
| reference_id | uuid | nullable |

### stock_adjustments
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| product_id | uuid | FK |
| adjustment_date | date | |
| quantity_change | numeric(12,2) | positive or negative |
| reason | text | required |

---

## Open Decisions (resolve these in the relevant story, not upfront)

- [x] `current_stock`: **Decision: app-layer update.** Every Server Action that writes a purchase, sale, return, or adjustment also updates `products.current_stock` directly in the same operation. No Postgres trigger. Reason: single-user MVP, one write path, easier to trace in TypeScript. If drift becomes a concern, add a trigger or a periodic reconciliation query. (Decided in Story 01.)
- [x] `running_balance`: **Decision: computed live via SQL window function** (`SUM(debit - credit) OVER (ORDER BY entry_date, created_at)`). The opening balance from `parties.opening_balance` is synthesized as a virtual first row inside the `get_party_ledger()` RPC so it seeds the accumulation. A `party_current_balances` view gives the closing balance for all parties in one query (used on the /parties list). Reason: single-user MVP, performance not a concern, live computation means the balance can never drift from reality. (Decided in Story 05.)
- [x] **Voided transaction display in party ledger**: **Decision: show both the original entry AND the reversal/offset entry** (transparent audit trail). The owner sees exactly what happened; the net running balance is correct either way since both entries cancel out. (Decided in Story 05.)
- [x] Atomic transaction for purchases (and future sales): **Decision: Postgres RPC function.** `create_purchase()` and `void_purchase()` are PL/pgSQL functions that run all steps (insert header, insert items, update stock, write ledger, write cash/bank) inside a single implicit transaction. Any raised exception rolls the whole thing back. Called via `supabase.rpc()` from a Next.js Server Action. The Server Action is only a thin wrapper — zero business logic lives there. (Decided in Story 02.)
- [x] Invoice numbering: **Decision: dedicated `counters` table with per-year sequencing.** The `counters(counter_name, year, current_value)` table uses an atomic `INSERT … ON CONFLICT DO UPDATE SET current_value = current_value + 1 RETURNING current_value` inside the `create_sale()` RPC — this is race-safe even under concurrent writes (single SQL statement, no separate SELECT). Numbers format as `INV-YYYY-NNNN` (e.g. `INV-2026-0001`). Voided invoice numbers are **never reissued** — the counter is never decremented. (Decided in Story 03.)
- [x] RLS policies: **Decision: Skip RLS for now.** All tables will have RLS disabled during the single-admin MVP phase. The app layer enforces auth via Supabase Auth + the proxy route guard — only authenticated sessions can reach any data. RLS must be enabled before adding any second user or exposing the app beyond a private network. Track this as a prerequisite for the first multi-user story.

---

## Naming Conventions

- DB tables/columns: `snake_case`
- TypeScript types/interfaces: `PascalCase`
- React components: `PascalCase.tsx`
- Utility functions: `camelCase`
- Route folders: `kebab-case`