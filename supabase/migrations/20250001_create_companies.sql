create table companies (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  contact_person text,
  phone        text,
  address      text,
  notes        text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
