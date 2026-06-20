create table purchases (
  id                  uuid primary key default gen_random_uuid(),
  purchase_date       date not null,
  supplier_party_id   uuid not null references parties(id),
  bill_reference      text,
  total_amount        numeric(12,2) not null check (total_amount >= 0),
  payment_type        text not null check (payment_type in ('cash', 'bank', 'credit')),
  amount_paid         numeric(12,2) not null default 0 check (amount_paid >= 0),
  bank_account_id     uuid references bank_accounts(id),
  notes               text,
  is_voided           boolean not null default false,
  void_reason         text,
  created_at          timestamptz not null default now()
);

create table purchase_items (
  id           uuid primary key default gen_random_uuid(),
  purchase_id  uuid not null references purchases(id) on delete cascade,
  product_id   uuid not null references products(id),
  quantity     numeric(12,2) not null check (quantity > 0),
  unit_price   numeric(12,2) not null check (unit_price >= 0),
  line_total   numeric(12,2) not null check (line_total >= 0),
  created_at   timestamptz not null default now()
);
