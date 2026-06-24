-- Grant table-level access to the authenticated role for all business tables.
-- Migrations created via SQL do not auto-grant privileges the way the Supabase
-- dashboard does, so every table needs an explicit GRANT.

grant select, insert, update, delete on public.companies             to authenticated;
grant select, insert, update, delete on public.parties               to authenticated;
grant select, insert, update, delete on public.products              to authenticated;
grant select, insert, update, delete on public.bank_accounts         to authenticated;
grant select, insert, update, delete on public.cash_register         to authenticated;
grant select, insert, update, delete on public.ledger_entries        to authenticated;
grant select, insert, update, delete on public.purchases             to authenticated;
grant select, insert, update, delete on public.purchase_items        to authenticated;
grant select, insert, update, delete on public.purchase_returns      to authenticated;
grant select, insert, update, delete on public.purchase_return_items to authenticated;
grant select, insert, update, delete on public.sales                 to authenticated;
grant select, insert, update, delete on public.sale_items            to authenticated;
grant select, insert, update, delete on public.sale_returns          to authenticated;
grant select, insert, update, delete on public.sale_return_items     to authenticated;
grant select, insert, update, delete on public.payments              to authenticated;
grant select, insert, update, delete on public.counters              to authenticated;
grant select, insert, update, delete on public.settings              to authenticated;
grant select, insert, update, delete on public.stock_adjustments     to authenticated;

-- Enable RLS on every table (required before policies take effect)
alter table public.companies             enable row level security;
alter table public.parties               enable row level security;
alter table public.products              enable row level security;
alter table public.bank_accounts         enable row level security;
alter table public.cash_register         enable row level security;
alter table public.ledger_entries        enable row level security;
alter table public.purchases             enable row level security;
alter table public.purchase_items        enable row level security;
alter table public.purchase_returns      enable row level security;
alter table public.purchase_return_items enable row level security;
alter table public.sales                 enable row level security;
alter table public.sale_items            enable row level security;
alter table public.sale_returns          enable row level security;
alter table public.sale_return_items     enable row level security;
alter table public.payments              enable row level security;
alter table public.counters              enable row level security;
alter table public.settings              enable row level security;
alter table public.stock_adjustments     enable row level security;

-- Single-owner ERP: any authenticated user can read and write all rows
create policy "authenticated full access" on public.companies             for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.parties               for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.products              for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.bank_accounts         for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.cash_register         for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.ledger_entries        for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.purchases             for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.purchase_items        for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.purchase_returns      for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.purchase_return_items for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.sales                 for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.sale_items            for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.sale_returns          for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.sale_return_items     for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.payments              for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.counters              for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.settings              for all to authenticated using (true) with check (true);
create policy "authenticated full access" on public.stock_adjustments     for all to authenticated using (true) with check (true);
