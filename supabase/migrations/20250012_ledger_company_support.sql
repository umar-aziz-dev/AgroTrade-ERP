-- Allow ledger entries to belong to a Company (in addition to a Party)
-- Existing rows all have party_id set — making it nullable is safe.
alter table ledger_entries
  alter column party_id drop not null,
  add column company_id uuid references companies(id),
  add constraint ledger_source_check
    check (num_nonnulls(party_id, company_id) = 1);
