# Story 06 — Cash & Bank Tracking

## Goal
After this story, the owner has a proper Bank Accounts management screen (deferred from Story 02), can record standalone payments (not tied to any specific purchase/sale — e.g. paying down an old balance), and can see Cash in Hand, Bank Balances, and a Daily Cash Flow view, all correctly fed by everything Stories 02–04 have already been writing to `cash_register` and `bank_accounts`.

## Depends On
Story 00, 01, 02 (cash_register/bank_accounts tables created, bank account selector used in purchase form), 03 (same, for sales), 04 (returns don't move cash directly but should be reviewed for consistency), 05 (the `getPartyBalance` utility — standalone payments will use the same ledger-writing pattern)

## Scope (What to Build)

### 1. Bank Accounts screen (`/bank-accounts` or `/settings/bank-accounts`)
- This was explicitly deferred from Story 02 — build the real screen now.
- List view: bank name, account title, opening balance, current balance
- Add/Edit form: Bank Name, Account Title, Opening Balance (only editable at creation, same pattern as product opening stock — read-only after)
- Soft delete pattern (is_active), consistent with Story 01.

### 2. Standalone Payment screen (`/payments/new`, accessible from a party's detail page or a global "Record Payment" action)
- Fields: Party (dropdown — any party, supplier or customer), Payment Date, Direction (**In** = we received money, e.g. customer paying down their balance — or **Out** = we paid money, e.g. paying a supplier), Amount, Method (Cash / Bank — Bank shows account selector), Notes (optional)
- This is explicitly for payments **not** tied to a specific purchase or sale at the moment of recording — e.g. "customer dropped off Rs. 20,000 today against their running balance" with no specific invoice referenced.
- On submit:
  1. Insert a `payments` row (see `architecture.md` for fields).
  2. Insert a `ledger_entries` row for the party. **The exact debit/credit mapping for each direction needs to be confirmed with me before implementing** — payment direction vs. ledger debit/credit is easy to get backwards. Walk through it together: a customer paying down what they owe should reduce their Dr balance (a credit entry); a payment we make to a supplier should reduce what we owe them (also effectively a credit entry from their perspective). Don't assume — verify against Story 05's ledger display before wiring this up.
  3. If Method = Cash: insert `cash_register` row (`cash_in` if Direction=In, `cash_out` if Direction=Out).
  4. If Method = Bank: update the selected bank account's `current_balance` accordingly (increase if In, decrease if Out).
- This must use the same atomic transaction pattern as Stories 02/03 — no new mechanism.

### 3. Cash & Bank Dashboard view (`/cash-bank` or as a tab/section, separate from the main Story 07 dashboard)
- **Cash in Hand card**: current balance, computed as opening cash balance + total cash_in − total cash_out from `cash_register`
- **Bank Balance card(s)**: one per bank account, plus a total across all accounts
- **Financial Position summary** (reuses `getPartyBalance` aggregated across all parties from Story 05): Total Receivable (sum of all positive/Dr party balances), Total Payable (sum of all negative/Cr party balances), Net Position
- **Daily Cash Flow view**: date range picker, table or simple chart showing per-day cash_in, cash_out, net movement, with opening balance at the start of the range and closing balance at the end

### 4. Manual cash adjustment (deposit/withdrawal not tied to any transaction)
- Small form: Date, Amount, Direction (In/Out), Notes (e.g. "Owner withdrew cash for personal use", "Owner added personal cash to register")
- Inserts directly into `cash_register` only — no ledger entry (no party involved), similar in spirit to Story 04's stock adjustments (financial equivalent: a "balance adjustment" with no business-transaction backing)

## Business Rules / Edge Cases
- **Resolve the payment-direction-to-ledger-entry mapping explicitly with me before building** (see the flagged note in section 2 above) — this is the one piece of logic in this story most likely to get the sign backwards if rushed.
- **Bank account opening balance is set once, then read-only** — consistent with the Story 01 pattern for opening stock.
- **Cash in Hand opening balance** — decide where this lives: a single global setting (e.g. a one-row config table or a constant), since there's only one cash register for one location (per PRD: single location, single user). Don't over-engineer this into a multi-register system.
- **Manual cash adjustments and stock adjustments are conceptually the same pattern** (correction with no business-transaction backing, mandatory reason) — reuse the UI/logic approach from Story 04 where it makes sense, don't reinvent.
- **The Financial Position summary must use the exact same `getPartyBalance` logic from Story 05** — if this story ends up writing a separate balance-calculation query, that's a bug; flag it to me.

## Out of Scope (Do Not Build Yet)
- The main Dashboard with KPI cards and charts spanning the whole business (Story 07) — this story's "Cash & Bank Dashboard" is narrower, focused specifically on cash/bank, not company-wide analytics
- Reports/export of cash flow (Story 08 — Cash Flow Report)
- Any drill-down by company/product (Story 07)

## Acceptance Criteria
- [ ] Can add, edit, and soft-delete a bank account, with opening balance read-only after creation
- [ ] Can record a standalone payment in either direction, via Cash or Bank, correctly updating the party's ledger AND the cash/bank balance
- [ ] Payment direction → ledger debit/credit mapping verified explicitly against Story 05's display logic (test: pay down a customer's receivable and confirm their ledger balance decreases correctly; pay a supplier and confirm the same)
- [ ] Cash in Hand card shows correct running total reflecting all purchases/sales/payments/manual adjustments to date
- [ ] Bank balance per account correctly reflects all bank-method transactions
- [ ] Financial Position summary matches manually-calculated totals for at least 2-3 test parties
- [ ] Daily Cash Flow view shows correct per-day in/out/net and correct opening/closing for a selected range
- [ ] Manual cash adjustment works and does NOT create a ledger entry

## Questions to Ask Me Before Starting
- Confirm the payment direction → ledger sign mapping before building (flagged above) — walk through it together, don't guess.
- Where should "Cash in Hand opening balance" be configured — a dedicated single-row settings table, or a simple constant/config value set once during initial setup? (My lean: a tiny `settings` table with key-value rows, reusable for other future global settings too — confirm.)

## My Review Checklist (for myself)
- [ ] I walked through the payment direction → ledger mapping with Claude before it built anything, and I understand why each direction maps the way it does
- [ ] I recorded a standalone payment from a customer and confirmed: their ledger balance decreased, AND cash/bank increased
- [ ] I recorded a standalone payment to a supplier and confirmed: their ledger balance decreased (less owed), AND cash/bank decreased
- [ ] I compared the Cash in Hand card's number against a manual sum of all cash_register rows
- [ ] I confirmed the Financial Position summary reuses getPartyBalance and isn't a separate, possibly-inconsistent calculation
