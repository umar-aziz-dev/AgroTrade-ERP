# Story 03 — Sales Management (Stock Out)

## Goal
After this story, the owner can record a sale (one or more products, to a Customer, with custom per-line pricing and flexible payment), get an auto-generated sequential invoice number, and the system correctly updates stock, the customer's ledger, and cash/bank balances — atomically, mirroring Story 02's pattern.

## Depends On
Story 00, Story 01 (parties/products), Story 02 (the transaction/RPC pattern for atomic stock+ledger+cash updates should already exist — reuse it, don't reinvent it)

## Scope (What to Build)

### 1. Database migrations
- `sales` table (header): id, sale_date, invoice_number (text, **unique**, auto-generated), customer_party_id (FK → parties), total_amount, payment_type, amount_received, notes, is_voided (boolean, default false), created_at
- `sale_items` table (line items): id, sale_id (FK), product_id (FK), quantity, unit_price, line_total, created_at
- Invoice numbering mechanism — resolve the "Open Decision" from `architecture.md`: a dedicated `counters` table (recommended, race-condition-safe even for future multi-user) vs. `MAX(invoice_number)+1` query. Decide with me before implementing, then update `architecture.md`.

### 2. Sales list screen (`/sales`)
- Table view: invoice number, date, customer name, total amount, amount received, balance (total − received), payment type
- Basic date range filter (same simple from/to as Story 02 — full analytics is Story 07)
- Click a row → view full sale detail (read-only), including the invoice number prominently

### 3. New Sale form (`/sales/new`)
- Header fields: Sale Date (defaults to today), Customer (searchable dropdown of parties where type is `customer` or `both`), Notes (optional)
- **Invoice number is NOT a form field** — it's generated server-side on save and shown only after success. Do not let the user type or edit it.
- Line items (repeatable rows): Product (searchable dropdown, active products only), Quantity (numeric, > 0), Unit Price (pre-filled from `default_sale_price`, always editable — same custom pricing requirement as purchases), Line Total (auto-calculated, read-only)
- **Stock check:** as each line item's quantity is entered, show the product's current available stock next to it. If quantity > current_stock, show a clear **warning** (not a hard block) — e.g. "Only 40 bags in stock, you're selling 60." Require an explicit confirmation checkbox or second click to proceed if any line exceeds stock.
- Footer: Total Amount (auto-sum, read-only)
- Payment section: Payment Type (Cash / Bank / Credit — Bank shows the bank account selector from Story 02), Amount Received Now (numeric, ≥ 0, must not exceed Total Amount)
- Submit button: "Save Sale & Generate Invoice"

### 4. What happens on submit (core logic)
Same atomic pattern as Story 02, mirrored:

1. Generate the next invoice number (via the counters mechanism decided above).
2. Insert the `sales` header row with that invoice number.
3. Insert each `sale_items` row.
4. For each line item: **decrease** `products.current_stock` by the sold quantity (even if it goes negative, per the override-allowed rule below — don't clamp to zero).
5. Insert a `ledger_entries` row for the customer: `debit = total_amount`, `reference_type = 'sale'`, `reference_id = <sale id>`, `description = "Sale <invoice_number>"`.
6. If `amount_received > 0`:
   - Insert a `ledger_entries` credit row for the customer for that amount, `reference_type = 'payment'`.
   - If Cash: `cash_register` row with `cash_in = amount_received`.
   - If Bank: increase the selected `bank_accounts.current_balance`.
7. Redirect to the sale detail/invoice view on success.

### 5. Void a Sale
- Same pattern as Story 02's void: confirmation + required reason, reverses stock (increase back), reverses ledger (offsetting entries, never delete originals), reverses cash/bank.
- **Critical:** the invoice number of a voided sale must never be reused for a future sale. Confirm this is true given whichever counter mechanism was chosen — flag to me if voiding could accidentally free up a number for reuse.
- Voided sales stay visible (greyed out / badge), never hard-deleted.

## Business Rules / Edge Cases
- **Stock insufficiency is a warning, not a block.** The PRD explicitly allows the owner to override and sell more than current stock shows (real-world businesses sometimes sell ahead of a delivery, or stock counts are slightly off). Make the warning clearly visible, but don't prevent the sale.
- **Invoice numbers are permanent and sequential** — once assigned, never reassigned, reused, or edited, even on void.
- **No full editing of a saved sale** — same as purchases, void-and-reenter is the only correction path. Don't build a shortcut edit feature.
- **Unit price always defaults from product but is always editable** — same hard requirement as purchases.
- **Amount received cannot exceed total amount** — reject with validation message, don't silently cap.
- **A sale must have at least one line item.**
- **Atomicity is mandatory** — reuse the exact RPC/transaction pattern from Story 02. If you're building a second, slightly different mechanism here, stop and flag it to me — there should be one shared, tested pattern for "atomic stock+ledger+cash movement," not two similar-but-different ones.

## Out of Scope (Do Not Build Yet)
- Sale Returns (Story 04) — voiding a whole sale is not the same as a partial return
- Ledger viewing UI (Story 05)
- PDF invoice generation (Story 09) — this story produces the *data* for an invoice (the invoice_number, line items, totals); the actual printable PDF comes later. The detail view in this story can be a plain on-screen summary, not a styled invoice.
- Analytics/dashboard reflection of sales (Story 07)

## Acceptance Criteria
- [ ] Can create a sale with multiple line items and custom (non-default) prices
- [ ] Invoice number is auto-generated, sequential, and not editable by the user
- [ ] Stock decreases correctly for every product sold
- [ ] Selling more than available stock shows a clear warning and requires confirmation, but is allowed
- [ ] Customer's ledger gets a debit entry for the full sale amount
- [ ] Partial/full payment correctly creates a credit ledger entry and moves cash/bank accordingly
- [ ] Zero payment (full credit) only creates the debit entry, no cash/bank movement
- [ ] Cannot submit amount_received greater than total_amount
- [ ] Cannot submit a sale with zero line items
- [ ] Voiding a sale reverses stock, ledger, and cash/bank correctly, and the invoice number is never reissued
- [ ] Reused the same atomic transaction pattern from Story 02 (confirm in review, don't let a second pattern emerge)
- [ ] architecture.md updated with the final invoice numbering mechanism

## Questions to Ask Me Before Starting
- Confirm: should the stock warning be a soft inline message, or a modal that requires an explicit "Yes, sell anyway" click? (My lean: modal, since it's an irreversible-feeling action — confirm before building.)
- For the counters table (if that's the chosen approach): one global counter, or should it be designed to support per-year resets later (e.g. INV-2026-0001)? Not required now, but worth deciding the schema shape upfront so we don't migrate painfully later.

## My Review Checklist (for myself)
- [ ] I created a sale exceeding available stock and confirmed the warning actually appears and the override works
- [ ] I checked that two sales created back-to-back get sequential, non-colliding invoice numbers
- [ ] I voided a sale and tried creating a new one — confirmed the voided invoice number was not reissued
- [ ] I compared the Story 02 and Story 03 transaction code side by side and confirmed they share the same underlying mechanism, not two divergent ones
