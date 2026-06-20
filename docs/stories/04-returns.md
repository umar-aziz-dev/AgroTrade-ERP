# Story 04 — Returns & Adjustments

## Goal
After this story, the owner can record a Purchase Return (goods sent back to a supplier), a Sale Return (customer sends goods back), and a Manual Stock Adjustment (damage/breakage/correction) — each correctly updating stock and ledger, distinct from the "void" mechanism built in Stories 02/03.

## Depends On
Story 00, 01, 02 (purchases must exist to optionally link a return to one), 03 (sales must exist to optionally link a return to one)

## Scope (What to Build)

### 1. Database migrations
- `purchase_returns` table: id, return_date, supplier_party_id (FK), original_purchase_id (nullable FK → purchases), reason (text, required), total_amount, created_at
- `purchase_return_items` table: id, purchase_return_id (FK), product_id (FK), quantity, unit_price, line_total
- `sale_returns` table: id, return_date, customer_party_id (FK), original_sale_id (nullable FK → sales), reason (text, required), total_amount, created_at
- `sale_return_items` table: id, sale_return_id (FK), product_id (FK), quantity, unit_price, line_total
- `stock_adjustments` table: id, adjustment_date, product_id (FK), quantity_change (numeric, can be positive or negative), reason (text, required), created_at

### 2. Purchase Return screen (`/purchases/returns/new`, or a "Return" action from purchase detail view)
- Optional: start from an existing purchase's detail view → "Create Return" button pre-fills supplier and offers that purchase's line items to select from (with max quantity = originally purchased qty, though don't hard-block exceeding it — just don't pre-fill more than what was bought)
- Or: standalone return entry — pick Supplier directly, then product line items manually (for returns not tied to a specific purchase, e.g. an old purchase from before the system existed)
- Fields: Return Date, Supplier, **Reason (required, free text)**, line items (product, quantity, unit price — pre-fill from original purchase's price if linked, otherwise from product default), Total Amount (auto)

### 3. Sale Return screen (`/sales/returns/new`, or "Return" action from sale detail view)
- Mirrors Purchase Return: optional link to original sale, or standalone entry by Customer
- Fields: Return Date, Customer, **Reason (required)**, line items, Total Amount (auto)

### 4. What happens on submitting a Purchase Return
1. Insert `purchase_returns` header + `purchase_return_items` rows.
2. For each line item: **decrease** `products.current_stock` (goods are leaving, going back to supplier).
3. Insert a `ledger_entries` row for the supplier: `credit = total_amount`, `reference_type = 'purchase_return'`, `reference_id = <return id>`, `description = "Purchase Return (Credit Note)"`.
   - This reduces what you owe the supplier — confirm this matches the Dr/Cr convention in PRD section 15 (Dr = they're owed, Cr = you're owed / owe less).
4. This is effectively the "Credit Note" referenced in the PRD — no separate document table needed, the ledger entry + return record together represent it. PDF generation for the credit note itself is Story 09.

### 5. What happens on submitting a Sale Return
1. Insert `sale_returns` header + `sale_return_items` rows.
2. For each line item: **increase** `products.current_stock` (goods are coming back in).
3. Insert a `ledger_entries` row for the customer: `credit = total_amount`, `reference_type = 'sale_return'`, `reference_id = <return id>`, `description = "Sale Return (Debit Note)"`.
   - This reduces what the customer owes you.
4. This represents the "Debit Note" from the PRD. PDF generation is Story 09.

### 6. Manual Stock Adjustment screen (`/products/[id]/adjust` or a dedicated `/stock-adjustments` screen with a product picker)
- Fields: Product (dropdown), Adjustment Date, Quantity Change (numeric — can be entered as "+15" or "-15", or use a separate "increase/decrease" toggle plus a positive number, whichever is clearer in the UI), **Reason (required, free text)**
- No ledger entry — this is a stock-only action (no money is changing hands, no party is involved)
- Insert `stock_adjustments` row, then apply `quantity_change` to `products.current_stock`

## Business Rules / Edge Cases
- **Returns are NOT the same as voiding.** Voiding (Stories 02/03) undoes an entire transaction because it was a mistake. A Return is a legitimate, separate business event — partial or full goods physically coming back after a valid original transaction. Keep these as clearly separate flows; don't let Claude merge them into one "reversal" mechanism.
- **A return can exist without a linked original transaction.** The PRD allows standalone returns (e.g., historical data, or goods bought before the system existed). Don't make `original_purchase_id` / `original_sale_id` required.
- **Reason is mandatory on every return and every stock adjustment** — no exceptions, this is the audit trail the PRD calls for.
- **Returned quantity is not validated against original purchased/sold quantity as a hard block** — if linked to an original transaction, use its quantities as a sensible default/max suggestion in the UI, but don't prevent submission if the owner overrides it (real-world messiness: maybe two partial returns happen over time).
- **Stock adjustments never touch the ledger** — this is purely a stock-count correction tool, separate from financial transactions. If you find yourself wanting to add a ledger entry here, stop and ask me — that would mean the requirement was misunderstood.
- **Atomicity still applies** — each return's stock + ledger update must be wrapped in the same transaction pattern from Stories 02/03. Stock adjustments are simpler (single table write) but should still be wrapped for consistency.

## Out of Scope (Do Not Build Yet)
- Ledger viewing UI (Story 05)
- PDF Credit Note / Debit Note documents (Story 09) — this story only creates the underlying data
- Voiding a return itself (if a return was entered by mistake) — not in the PRD explicitly; flag to me if you think this is needed, don't build it silently
- Return Register report (Story 08)

## Acceptance Criteria
- [ ] Can create a Purchase Return linked to an existing purchase, with stock decreasing and supplier ledger getting a credit entry
- [ ] Can create a standalone Purchase Return not linked to any purchase
- [ ] Can create a Sale Return linked to an existing sale, with stock increasing and customer ledger getting a credit entry
- [ ] Can create a standalone Sale Return
- [ ] Cannot submit any return without a reason
- [ ] Can create a Manual Stock Adjustment (both positive and negative) with a required reason, and confirm it does NOT create any ledger entry
- [ ] All return/adjustment actions are wrapped in atomic transactions consistent with Stories 02/03's pattern

## Questions to Ask Me Before Starting
- For the Manual Stock Adjustment UI: prefer a single signed-number input ("-15" or "+15"), or a toggle (Increase/Decrease) + always-positive number field? (My lean: toggle + positive number is less error-prone for a non-technical-feeling daily-use action — confirm.)
- Should returns linked to an original purchase/sale show the remaining "returnable quantity" as a hint, or just show the original quantity as context with no calculation? (Lower priority — can default to "just show original quantity as a hint, no enforcement" if not specified.)

## My Review Checklist (for myself)
- [ ] I created a purchase, then a partial return against it, and verified stock decreased correctly and the supplier ledger shows a credit reducing what I owe
- [ ] I created a sale, then a partial return against it, and verified stock increased correctly and the customer ledger shows a credit reducing what they owe
- [ ] I created a stock adjustment and confirmed in the DB that no ledger_entries row was created
- [ ] I confirmed a return can be submitted without linking to any original purchase/sale
