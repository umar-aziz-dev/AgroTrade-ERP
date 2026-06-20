# Story 05 — Party Ledger (Viewing & Running Balance)

## Goal
After this story, the owner can open any party (supplier or customer) and see their complete financial history — opening balance, every transaction, running balance after each entry, and closing balance — exactly matching the PRD's example table. This story is primarily about **reading and correctly computing** from `ledger_entries`, which Stories 02–04 have already been writing to.

## Depends On
Story 00, 01 (parties), 02 (purchases write to ledger_entries), 03 (sales write to ledger_entries), 04 (returns write to ledger_entries) — all four prior stories must already be correctly writing to `ledger_entries` for this to show accurate data.

## Scope (What to Build)

### 1. Resolve the running balance computation — this is the main technical decision in this story
Per the "Open Decision" flagged in `architecture.md`, decide: is `running_balance` stored on each `ledger_entries` row at insert time (denormalized, fast reads, but requires recalculation logic if an old entry is ever affected — though per our void/return model, entries are never edited, only offset, so this risk is low), OR computed live via a SQL window function (`SUM(debit - credit) OVER (ORDER BY entry_date, created_at)`) every time the ledger is viewed?

**My lean:** compute live via window function for this MVP — given single-user, single-location scale, performance is not a concern, and it avoids any risk of a stored running_balance ever drifting from reality. Confirm with me before building, then update `architecture.md`.

### 2. Party Ledger view (`/parties/[id]/ledger`, or a "Ledger" tab on the party detail page)
- Header: party name, type, current closing balance (prominently displayed, with clear Dr/Cr label per the PRD convention)
- Table: Date | Description | Debit (Dr) | Credit (Cr) | Running Balance | Type — matching the PRD's example structure exactly
- The **first row** is always the Opening Balance (from `parties.opening_balance` / `opening_balance_date`), correctly seeded into the running balance calculation as the starting point
- The **last row** is the Closing Balance (= final running balance) — visually distinguished (bold, or a summary row)
- Basic date range filter (simple from/to — full analytics filtering across the whole system is Story 07's job, but per-party date filtering is reasonable to include here since it's core to "what did this party owe me last month")
- Each row's `description` should be a clear, human-readable label (e.g. "Sale INV-0003", "Purchase Return — Credit Note", "Payment Received") — derived from `reference_type` and any linked record's identifying info (invoice number, etc.), not just a raw enum value
- Each row should be clickable/linkable back to its source record (the actual purchase, sale, return, or payment) where reasonable

### 3. Update the Parties list screen (`/parties`) from Story 01
- Replace the placeholder "opening_balance only" display with the **real computed current balance** for each party (the live closing balance from the ledger calculation), now that the ledger actually has data
- This is a small, explicitly-scoped change to an existing screen — don't expand it further

### 4. Closing balance helper/utility
- Build this as a reusable function (e.g. `getPartyBalance(partyId, asOfDate?)`) since it will be needed again in Story 06 (financial position summary), Story 07 (dashboard receivables/payables cards), and Story 08 (reports). Don't duplicate this logic per-screen — write it once, import it everywhere it's needed later.

## Business Rules / Edge Cases
- **Dr/Cr sign convention must be exactly consistent** with PRD section 15: a positive running balance = Dr = the party owes the business. A negative running balance = Cr = the business owes the party. Display this clearly in the UI (e.g. "Rs. 30,000 Dr" not just "Rs. 30,000" or "-30,000") so the non-technical owner never has to mentally translate a sign.
- **Voided purchases/sales should NOT appear as live ledger entries** if they were fully reversed (per Stories 02/03's void logic, which inserts offsetting entries rather than deleting). The net effect should show correctly — either by showing both the original and the offsetting entry (transparent, audit-friendly) or by filtering out voided pairs entirely. **Ask me which presentation I prefer before building** — this affects how "clean" vs "fully auditable" the ledger reads.
- **Entries must be ordered correctly** — primarily by `entry_date`, with `created_at` as a tiebreaker for same-day entries, so the running balance calculation is deterministic and matches real chronological order.
- **This story does not create any new ledger entries** — it only reads and displays what Stories 02–04 already wrote. If you find yourself wanting to insert a ledger row to "fix" something here, stop — that's a sign something upstream is wrong, not a problem to solve in this story.

## Out of Scope (Do Not Build Yet)
- Standalone payment recording UI (that's Story 06 — this story can display payment-type ledger entries that already exist from Stories 02/03's "amount paid/received" logic, but doesn't add a new way to create them)
- Cash & Bank balances (Story 06)
- Dashboard receivables/payables cards (Story 07) — though the `getPartyBalance` utility built here should be reused there
- PDF/Excel export of the ledger (Story 08 — Party Ledger Report)

## Acceptance Criteria
- [ ] Opening a party's ledger shows the opening balance as the first row
- [ ] Running balance correctly accumulates through every purchase, sale, payment, and return entry, in chronological order
- [ ] Closing balance matches what you'd get by manually adding up all entries by hand (verify this manually for at least one party with several transactions)
- [ ] Dr/Cr labeling is unambiguous throughout
- [ ] Parties list screen now shows live computed balance instead of just opening_balance
- [ ] `getPartyBalance` utility exists and is reusable (confirm by checking it's not duplicated inline anywhere)
- [ ] Voided transaction presentation decision is made explicitly (not accidentally) and documented in architecture.md

## Questions to Ask Me Before Starting
- Voided transactions in the ledger: show both the original + reversal entries (fully transparent/auditable), or hide both since they net to zero (cleaner reading)? Need your decision before building the display logic.
- Should the date filter on this screen support "as of a specific date" (i.e., what was the balance on March 15th specifically), or just a from/to range view of entries? (My lean: from/to range is sufficient for MVP — confirm.)

## My Review Checklist (for myself)
- [ ] I picked a party with at least 4-5 transactions of different types (purchase, sale, payment, return) and manually verified the running balance by hand against what the screen shows
- [ ] I confirmed the Dr/Cr direction is correct — a customer who bought more than they paid shows as Dr (they owe us), a supplier we haven't fully paid shows correctly from our side
- [ ] I checked that a voided transaction displays the way we decided (transparent or hidden) and that the closing balance is correct either way
- [ ] I looked at the getPartyBalance code and understand how it's meant to be reused later
