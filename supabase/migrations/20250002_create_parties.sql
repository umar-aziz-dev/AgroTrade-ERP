create table parties (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  type                 text not null check (type in ('supplier', 'customer', 'both')),
  phone                text,
  address              text,
  ntn                  text,
  opening_balance      numeric(12,2) not null default 0,
  opening_balance_date date not null default current_date,
  is_active            boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
