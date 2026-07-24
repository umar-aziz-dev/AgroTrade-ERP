create table if not exists public.product_phases (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.products
  add column if not exists phase_id uuid references public.product_phases(id);

grant select, insert, update, delete on public.product_phases to authenticated;

alter table public.product_phases enable row level security;

create policy "authenticated full access" on public.product_phases
  for all to authenticated using (true) with check (true);
