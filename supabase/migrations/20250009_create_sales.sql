create table sales (
  id                   uuid primary key default gen_random_uuid(),
  sale_date            date not null,
  invoice_number       text not null unique,
  customer_party_id    uuid not null references parties(id),
  total_amount         numeric(12,2) not null check (total_amount >= 0),
  payment_type         text not null check (payment_type in ('cash', 'bank', 'credit')),
  amount_received      numeric(12,2) not null default 0 check (amount_received >= 0),
  bank_account_id      uuid references bank_accounts(id),
  notes                text,
  is_voided            boolean not null default false,
  void_reason          text,
  created_at           timestamptz not null default now()
);

create table sale_items (
  id           uuid primary key default gen_random_uuid(),
  sale_id      uuid not null references sales(id) on delete cascade,
  product_id   uuid not null references products(id),
  quantity     numeric(12,2) not null check (quantity > 0),
  unit_price   numeric(12,2) not null check (unit_price >= 0),
  line_total   numeric(12,2) not null check (line_total >= 0),
  created_at   timestamptz not null default now()
);
