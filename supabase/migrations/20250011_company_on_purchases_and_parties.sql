-- Allow purchases to come from a Company directly (in addition to a Supplier party)
alter table purchases
  add column company_id uuid references companies(id),
  alter column supplier_party_id drop not null,
  -- Exactly one of the two source columns must be set
  add constraint purchases_source_check
    check (num_nonnulls(supplier_party_id, company_id) = 1);

-- Allow a supplier/both party to be optionally linked to a Company
alter table parties
  add column company_id uuid references companies(id);
