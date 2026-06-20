# Story 09 — Invoice, Credit Note & Debit Note Generation

## Goal
After this story, every sale produces a proper printable PDF invoice, every purchase return produces a PDF credit note, and every sale return produces a PDF debit note — using the PDF utility built in Story 08.

## Depends On
Story 03 (sales data + invoice numbers), Story 04 (return data), Story 08 (the shared PDF export utility — reuse it, don't build a second PDF mechanism)

## Scope (What to Build)

### 1. Sale Invoice PDF (/sales/[id]/invoice or a "Print Invoice" button on sale detail)
Per the PRD, the invoice must include:
- Business name (and logo, if the owner uploads one — see Business Settings note below)
- Invoice number (from Story 03, already generated)
- Sale date
- Customer name and address (from the linked party)
- Itemized product list: product name, quantity, unit, unit price, line subtotal
- Total amount, amount received, balance due
- Payment method used
- Notes/terms section (optional, can be blank)
- Signature/stamp space (just visual layout — blank space with a label)

### 2. Business Settings (small addition needed here)
- The PRD assumes the invoice shows "business name and logo" — this requires a tiny settings concept that hasn't been built yet. Add a simple /settings/business screen: Business Name (required), Address (optional), Phone (optional), Logo upload (optional — store in Supabase Storage if we go this route, confirm with me before setting up storage buckets).
- This is a small, focused addition — don't expand it into a general settings page covering unrelated things.

### 3. Purchase Return to Credit Note PDF (/purchases/returns/[id]/credit-note)
- Business name/logo (reuse Business Settings)
- "Credit Note" clearly labeled as the document type
- Date, Supplier name, linked original purchase reference (if any), reason for return
- Itemized returned products: product, quantity, unit price, line subtotal
- Total credited amount
- Note: this document represents a reduction in what the business owes the supplier

### 4. Sale Return to Debit Note PDF (/sales/returns/[id]/debit-note)
- Mirrors the Credit Note: Business name/logo, "Debit Note" label, date, Customer name, linked original sale reference (if any), reason
- Itemized returned products
- Total debited amount
- Note: this document represents a reduction in what the customer owes the business

### 5. Print / Download actions
- On each relevant detail page (sale detail, purchase return detail, sale return detail), add a button to view/download the PDF
- PDFs should open in a new tab/preview or trigger a direct download — confirm which UX you prefer before building

## Business Rules / Edge Cases
- **Reuse the Story 08 PDF utility.** If invoice layout needs are different enough that the Story 08 utility doesn't fit well (fixed visual template vs. generic report tables), that's fine — but flag it to me and explain why a separate PDF path is justified, rather than silently building a second one.
- **Voided sales should not be invoiceable** — if a sale is voided, the "Print Invoice" action should be disabled or show a clear "This sale was voided" notice instead of generating a misleading invoice.
- **Documents are generated on-demand from current data**, not stored as static snapshots. If the party's address changes after the sale, the invoice reflects the current address when reprinted. (Flag to me if you think historical snapshotting is needed — reasonable future consideration, but confirm before building it into v1.)
- **Logo upload is optional** — invoices must render correctly and look professional even with no logo set.

## Out of Scope (Do Not Build Yet)
- Emailing or WhatsApp-sending invoices directly from the system (explicitly out of scope per PRD section 14)
- A general business settings page beyond name/address/phone/logo
- Editing/customizing the invoice template itself (fixed layout for v1)
- Purchase "invoices" — the PRD treats purchases as needing only an internal record/summary, not a formal invoice document; don't build a purchase invoice PDF unless asked

## Acceptance Criteria
- [ ] Every non-voided sale can generate a correctly formatted PDF invoice with all required fields
- [ ] A voided sale's invoice action is disabled or clearly marked, not silently generating a normal-looking invoice
- [ ] Every purchase return can generate a correctly formatted Credit Note PDF
- [ ] Every sale return can generate a correctly formatted Debit Note PDF
- [ ] Business Settings screen works: name/address/phone save correctly, logo upload works if implemented, invoices reflect these settings
- [ ] All three document types render correctly with no logo set
- [ ] PDF generation reuses Story 08's utility, or any deviation is explicitly justified and confirmed with me

## Questions to Ask Me Before Starting
- Should "Download PDF" trigger an immediate file download, or open a preview in a new tab first with a download option there?
- Logo storage: comfortable setting up a Supabase Storage bucket now, or skip logo upload for now (text-only invoice for v1)? Either is reasonable — your call.

## My Review Checklist (for myself)
- [ ] I generated an invoice for a real sale and checked every required field is present and correct
- [ ] I tried generating an invoice for a voided sale and confirmed it's handled correctly
- [ ] I generated a Credit Note and a Debit Note and checked they look distinct and correctly labeled
- [ ] I set up Business Settings and confirmed the invoice actually reflects the business name/logo I entered
- [ ] I confirmed there's only one PDF generation mechanism in the codebase, not two competing ones
