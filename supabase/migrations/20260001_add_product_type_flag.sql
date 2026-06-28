alter table products
  add column if not exists is_cotton_based boolean not null default false;
