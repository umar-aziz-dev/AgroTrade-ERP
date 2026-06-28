alter table public.products
  add column if not exists category_id uuid references public.product_categories(id),
  add column if not exists batch_number text,
  add column if not exists brand_name text,
  add column if not exists generic_name text,
  add column if not exists pack_size text,
  add column if not exists pack_unit text,
  add column if not exists packs_per_ctn numeric(12,2) not null default 1 check (packs_per_ctn > 0),
  add column if not exists is_cotton_based boolean not null default false;
