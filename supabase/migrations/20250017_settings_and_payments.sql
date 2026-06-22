-- ─────────────────────────────────────────────────────────────────
-- Story 06: Settings table + Payments table
-- ─────────────────────────────────────────────────────────────────

-- Global key-value settings. Reusable for future config beyond cash balance.
create table settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

-- Seed cash opening balance at zero — owner updates via the Cash & Bank screen.
insert into settings (key, value) values ('cash_opening_balance', '0');

-- ─────────────────────────────────────────────────────────────────
-- Standalone payments: money received from or sent to a party,
-- not tied to a specific purchase/sale at the moment of recording.
-- ─────────────────────────────────────────────────────────────────
create table payments (
  id              uuid primary key default gen_random_uuid(),
  party_id        uuid not null references parties(id),
  payment_date    date not null,
  amount          numeric(12,2) not null check (amount > 0),
  direction       text not null check (direction in ('in', 'out')),
  method          text not null check (method in ('cash', 'bank')),
  bank_account_id uuid references bank_accounts(id),
  notes           text,
  created_at      timestamptz not null default now(),
  -- bank method requires a bank account; cash method must not have one
  constraint payments_bank_check check (
    (method = 'bank') = (bank_account_id is not null)
  )
);
