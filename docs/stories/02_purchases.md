# Story 02 — Purchase Management (Stock In)

## Goal
After this story, the owner can record a purchase (one or more products, from a Supplier, with custom per-line pricing and flexible payment), and the system correctly updates stock, the supplier's ledger, and cash/bank balances — all in one atomic action.

## Depends On
Story 00 (setup, auth) and Story 01 (companies, products, parties must exist and be selectable)

## Scope (What to Build)

### 1. Database migrations
- `purchases` table (header) — see `architecture.md`: id, purchase_date, supplier_party_id (FK → parties), bill_reference (nullable), total_amount, payment_type, amount_paid, notes, is_voided (boolean, default false), created_at
- `purchase_items` table (line items): id, purchase_id (FK), product_id (FK), quantity, unit_price, line_total, created_at
- Decide with me: does `total_amount` get computed and stored at save time (denormalized), or always computed on read from `purchase_items`? My instinct: store it denormalized for fast list views, but it must always match the sum of line items — flag if you see a cleaner approach.
- This story also needs to touch `ledger_entries`, `cash_register`, and `bank_accounts` (or however we finalized cash/bank in Story 00) — confirm those tables/columns exist before building on them; if not yet created, create them here as part of this story's migrations.

### 2. Purchases list screen (`/purchases`)
- Table view: date, supplier name, bill reference, total amount, amount paid, balance (total − paid), payment type
- Filter by date range (basic — full analytics filtering is Story 07, just a simple from/to here)
- Click a row → view full purchase detail (read-only) showing all line items

### 3. New Purchase form (`/purchases/new`)
- Header fields: Purchase Date (defaults to today), Supplier (searchable dropdown of parties where type is `supplier` or `both`), Bill/Reference Number (optional), Notes (optional)
- Line items (repeatable rows): Product (searchable dropdown, all active products), Quantity (numeric, > 0), Unit Price (numeric, ≥ 0 — **pre-filled from the product's `default_purchase_price` but always editable** — this is the custom pricing requirement from the PRD), Line Total (auto-calculated, read-only: quantity × unit_price)
- Footer: Total Amount (auto-sum of all line totals, read-only)
- Payment section: Payment Type (Cash / Bank / Credit — if Bank, show a bank account selector), Amount Paid Now (numeric, ≥ 0, **must not exceed Total Amount** — validate this)
- Submit button: "Save Purchase"

### 4. What happens on submit (the core logic — read carefully)
All of the following must happen together, as a single atomic transaction (all succeed or all roll back — do not leave partial state if any step fails):

1. Insert the `purchases` header row.
2. Insert each `purchase_items` row.
3. For each line item: **increase** `products.current_stock` by the purchased quantity.
4. Insert a `ledger_entries` row for the supplier: `debit = total_amount`, `reference_type = 'purchase'`, `reference_id = <purchase id>`, `description = "Purchase #<id or bill ref>"`.
5. If `amount_paid > 0`:
   - Insert a second `ledger_entries` row for the supplier: `credit = amount_paid`, `reference_type = 'payment'`, `reference_id = <purchase id>`, `description = "Payment on Purchase #<id>"`.
   - If payment type is Cash: insert a `cash_register` row with `cash_out = amount_paid`.
   - If payment type is Bank: decrease the selected `bank_accounts.current_balance` by `amount_paid`.
6. Redirect to the purchase detail view on success, showing a confirmation.

### 5. Void / Cancel a Purchase (not full edit — see Business Rules below)
- A "Void" action on the purchase detail view, with a confirmation dialog and required reason text.
- Voiding must reverse everything: decrease stock back, reverse the ledger entries (insert offsetting entries — do not delete the originals), reverse cash/bank movement. Set `is_voided = true` on the purchase header.
- Voided purchases stay visible in the list (greyed out / badge) for audit trail — never hard-deleted.

## Business Rules / Edge Cases
- **No full editing of a saved purchase.** Once saved, a purchase's line items, prices, and payment cannot be edited directly — only **voided** (which reverses everything) and re-entered as a new purchase if there was a mistake. This avoids silent drift between stock/ledger and what's on screen. If you think partial editing (e.g. fixing a typo in notes) should be allowed, ask me — don't just build full edit.
- **Unit price always defaults from the product but is always editable** — this is a hard requirement from the PRD (custom pricing), not optional.
- **Amount paid now cannot exceed total amount.** If it does, reject with a clear validation message — don't silently cap it.
- **Stock can go up freely** — there's no "maximum stock" validation needed (unlike sales, where stock can run out).
- **A purchase must have at least one line item.** Reject submission of an empty purchase.
- **Voiding is the only path to "undo."** There is no separate edit flow in this story — keep this constraint, don't add a shortcut edit feature even if it seems convenient.
- **The atomic transaction requirement is not optional.** If stock updates but the ledger entry fails (or vice versa), that's a data integrity bug per the rule in PRD section 15 ("ledger and cash must never drift apart"). Use a Postgres function/RPC or a proper transaction wrapper — tell me which approach you're using and why before implementing.

## Out of Scope (Do Not Build Yet)
- Sales (Story 03)
- Purchase Returns (Story 04) — voiding a whole purchase is NOT the same as a partial return; don't conflate them
- Standalone payments not tied to a specific purchase (Story 06 territory, partially — flag if this story's payment logic should be reused there)
- Ledger *viewing* UI (Story 05) — this story only *writes* to ledger_entries, it doesn't need to display the ledger itself
- Any analytics/dashboard reflection of purchases (Story 07)
- PDF generation for purchase records (Story 09, if needed at all — PRD says purchases just need an internal printable summary, lower priority than sale invoices)

## Acceptance Criteria
- [ ] Can create a purchase with multiple line items and custom (non-default) prices
- [ ] Stock increases correctly for every product in the purchase
- [ ] Supplier's ledger gets a debit entry for the full amount
- [ ] If partial payment made: ledger gets a credit entry, AND cash or bank balance decreases accordingly
- [ ] If zero payment (full credit): only the debit entry exists, no cash/bank movement
- [ ] Cannot submit amount_paid greater than total_amount
- [ ] Cannot submit a purchase with zero line items
- [ ] Voiding a purchase correctly reverses stock, ledger, and cash/bank — verified by checking actual balances before and after
- [ ] If any step in the save fails, nothing partial is left behind (test by intentionally breaking something, e.g. an invalid product_id, and confirming no orphan rows exist)
- [ ] architecture.md updated with the final decision on transaction handling (RPC vs. app-level transaction)

## Questions to Ask Me Before Starting
- For the atomic transaction: do we have a preference between a Postgres RPC function (`supabase.rpc(...)`) versus handling it in a Next.js Server Action with manual rollback logic? (My lean: Postgres RPC is safer for true atomicity — confirm before building.)
- Should the Supplier dropdown allow creating a new party inline (quick-add), or must the owner always go to `/parties` first? (My lean: out of scope for now, keep it simple — confirm.)

## My Review Checklist (for myself)
- [ ] I read the transaction/RPC code and understand exactly what happens on success and on failure
- [ ] I manually created a purchase with partial cash payment and verified: stock, ledger_entries, and cash_register all updated correctly by checking the actual DB rows, not just the UI
- [ ] I manually voided a purchase and verified everything reversed correctly
- [ ] I tried to break it (e.g., submit amount_paid > total, submit with no line items) and confirmed proper rejection