create table bank_accounts (
  id               uuid primary key default gen_random_uuid(),
  bank_name        text not null,
  account_title    text not null,
  opening_balance  numeric(12,2) not null default 0,
  current_balance  numeric(12,2) not null default 0,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now()
);
