# Story 01 — Master Data (Companies, Products, Parties)

## Goal
After this story, the owner can add/edit/view Companies, Products, and Parties — the three foundational tables everything else depends on. No purchases/sales yet, just clean CRUD with the right relationships and validation.

## Depends On
Story 00 (setup, auth, nav, Supabase connection must already work)

## Scope (What to Build)

### 1. Database migrations
- `companies` table — see `architecture.md` section "companies"
- `parties` table — see `architecture.md` section "parties"
- `products` table — see `architecture.md` section "products"
  - **Important constraint:** `source_type` must be `'company'` or `'dealer'`. If `'company'`, `company_id` is required and `dealer_party_id` must be null. If `'dealer'`, the reverse. Enforce this with a CHECK constraint at the DB level, not just in the form — discuss the exact constraint syntax with me before applying it.
- Decide (with me) whether `current_stock` is a plain column updated by app code, or trigger-maintained — this is the "Open Decision" flagged in `architecture.md`. Resolve it here and update that file.

### 2. Companies screen (`/companies`)
- List view: table of all companies (name, contact, phone)
- Add/Edit form: name (required), contact_person, phone, address, notes
- Soft delete (set `is_active = false`) instead of hard delete — confirm with a dialog before deactivating, and don't allow deactivating a company that has linked products (warn instead).

### 3. Parties screen (`/parties`)
- List view: table of all parties — show name, type (Supplier/Customer/Both), phone, and **current balance** (computed — even though ledger doesn't exist yet, just show the opening_balance for now; we'll wire in live balance in Story 05)
- Add/Edit form: name (required), type (required, radio/select: Supplier/Customer/Both), phone, address, ntn, opening_balance, opening_balance_date
  - Clarify in the UI: opening_balance positive = they owe us, negative = we owe them. Add a small helper label so the owner doesn't get confused entering it.
- Soft delete pattern same as companies.

### 4. Products screen (`/products`)
- List view: table showing product name, source (company name OR dealer name — resolve and display whichever applies), unit, default purchase price, default sale price, current stock
- Add/Edit form:
  - Product name (required)
  - Source Type: radio/toggle — "From a Company" / "From a Dealer"
  - Conditional field: if Company selected → dropdown of companies; if Dealer selected → dropdown of parties (filtered to type = supplier or both, since a customer-only party can't be a stock source)
  - Unit (required — dropdown with common units: Bag, Litre, Kg, Bottle, Drum, + allow custom text entry)
  - Default Purchase Price, Default Sale Price (both required, numeric, must be ≥ 0)
  - Opening Stock (required for new products, numeric, must be ≥ 0)
  - Soft delete pattern same as above; warn if product has purchase/sale history (won't exist yet in this story, but leave the check in place as a no-op for now)

## Business Rules / Edge Cases
- A product's source must be exactly one of Company or Dealer — never both, never neither. This is enforced at DB level (CHECK constraint) AND at form level (don't let the user submit an invalid combination).
- Opening stock can only be set once, at product creation. After creation, stock changes only happen through purchases/sales/returns/adjustments (future stories) — so the Edit form should show current_stock as read-only once a product exists, not editable directly. Flag this clearly to me if you think there's a legitimate reason to allow manual stock edits later — don't silently make it editable.
- Party `type = 'both'` means the same party can appear in both supplier-facing and customer-facing dropdowns elsewhere in the app (later stories) — just keep that in mind for how you structure queries, no UI impact in this story.
- Deactivating (soft-deleting) a Company or Party that has linked Products should warn, not silently allow — ask me what the exact warning copy should say if it's not obvious from this brief.

## Out of Scope (Do Not Build Yet)
- Purchases, sales, ledger, payments — none of that exists yet
- Live/computed party balances (just show opening_balance as a placeholder for now)
- Stock adjustment screen (Story 09 territory)
- Any reporting/export

## Acceptance Criteria
- [ ] Can create, edit, and soft-delete a Company
- [ ] Can create, edit, and soft-delete a Party, with correct Dr/Cr sign handling on opening balance
- [ ] Can create a Product sourced from a Company
- [ ] Can create a Product sourced from a Dealer (Party)
- [ ] Cannot create a Product with both or neither source — DB constraint blocks it even if UI is bypassed
- [ ] Product list correctly displays the right source name regardless of source_type
- [ ] All forms validate required fields and show clear error messages
- [ ] architecture.md is updated with the current_stock maintenance decision

## Questions to Ask Me Before Starting
- Do you want soft-deleted records to disappear entirely from list views, or show with a "deactivated" badge?
- Any preference on whether the Product dropdown for "Dealer" source shows all parties or only Supplier/Both type parties? (My instinct: only Supplier/Both — confirm before building.)

## My Review Checklist (for myself)
- [ ] I opened the migration file and understand the CHECK constraint
- [ ] I tried to break the source_type validation (e.g. via API directly) and confirmed the DB stops it, not just the UI
- [ ] I created at least one company-sourced and one dealer-sourced product manually and confirmed both display correctly
- [ ] I understand exactly how current_stock will be maintained going forward