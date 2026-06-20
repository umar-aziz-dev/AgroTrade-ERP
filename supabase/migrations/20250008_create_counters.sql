-- One row per (counter_name, year). Atomic upsert inside the RPC
-- guarantees sequential, gap-free numbers even under concurrent writes.
create table counters (
  counter_name   text not null,
  year           int  not null,
  current_value  int  not null default 0,
  primary key (counter_name, year)
);
