create table if not exists public.product_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.products
  add column if not exists category_id uuid references public.product_categories(id),
  add column if not exists batch_number text,
  add column if not exists brand_name text,
  add column if not exists generic_name text,
  add column if not exists pack_size text,
  add column if not exists pack_unit text,
  add column if not exists packs_per_ctn numeric(12,2) not null default 1 check (packs_per_ctn > 0);

grant select, insert, update, delete on public.product_categories to authenticated;

alter table public.product_categories enable row level security;

create policy "authenticated full access" on public.product_categories
  for all to authenticated using (true) with check (true);
