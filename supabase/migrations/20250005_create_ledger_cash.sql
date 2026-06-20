create table ledger_entries (
  id               uuid primary key default gen_random_uuid(),
  party_id         uuid not null references parties(id),
  entry_date       date not null,
  description      text not null,
  debit            numeric(12,2) not null default 0,
  credit           numeric(12,2) not null default 0,
  -- null until Story 05 wires running_balance computation
  running_balance  numeric(12,2),
  reference_type   text not null check (reference_type in (
    'purchase', 'sale', 'payment', 'purchase_return', 'sale_return', 'opening'
  )),
  reference_id     uuid,
  created_at       timestamptz not null default now()
);

create table cash_register (
  id               uuid primary key default gen_random_uuid(),
  entry_date       date not null,
  description      text not null,
  cash_in          numeric(12,2) not null default 0,
  cash_out         numeric(12,2) not null default 0,
  reference_type   text not null,
  reference_id     uuid,
  created_at       timestamptz not null default now()
);
