create table products (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  source_type            text not null check (source_type in ('company', 'dealer')),
  company_id             uuid references companies(id),
  dealer_party_id        uuid references parties(id),
  unit                   text not null,
  default_purchase_price numeric(12,2) not null check (default_purchase_price >= 0),
  default_sale_price     numeric(12,2) not null check (default_sale_price >= 0),
  current_stock          numeric(12,2) not null default 0 check (current_stock >= 0),
  is_active              boolean not null default true,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  constraint products_source_check check (
    (source_type = 'company' and company_id is not null and dealer_party_id is null) or
    (source_type = 'dealer'  and dealer_party_id is not null and company_id is null)
  )
);
