-- ─────────────────────────────────────────────────────────────────
-- Story 05 (extension): Company Ledger
--
-- Companies can be direct purchase sources (migration 11/12 added
-- company_id to purchases and ledger_entries). These three objects
-- mirror the party ledger functions but target company_id instead.
--
-- Companies have no opening_balance field, so the ledger starts
-- from zero and accumulates from the first real transaction.
-- ─────────────────────────────────────────────────────────────────

-- 1. View: live closing balance for every company in one query
create or replace view company_current_balances as
select
  c.id                                          as company_id,
  coalesce(sum(le.debit - le.credit), 0)        as current_balance
from companies c
left join ledger_entries le on le.company_id = c.id
group by c.id;

-- ─────────────────────────────────────────────────────────────────
-- 2. get_company_balance(company_id, as_of_date?)
-- ─────────────────────────────────────────────────────────────────
create or replace function get_company_balance(
  p_company_id uuid,
  p_as_of_date date default null
)
returns numeric
language sql
stable
as $$
  select coalesce(
    (select sum(le.debit - le.credit)
     from ledger_entries le
     where le.company_id = p_company_id
       and (p_as_of_date is null or le.entry_date <= p_as_of_date)
    ), 0
  );
$$;

-- ─────────────────────────────────────────────────────────────────
-- 3. get_company_ledger(company_id)
--    Same window-function approach as get_party_ledger.
--    No synthetic opening row (companies have no opening_balance).
-- ─────────────────────────────────────────────────────────────────
create or replace function get_company_ledger(
  p_company_id uuid
)
returns table (
  row_type        text,
  entry_date      date,
  description     text,
  debit           numeric,
  credit          numeric,
  running_balance numeric,
  reference_type  text,
  reference_id    uuid,
  created_at      timestamptz
)
language sql
stable
as $$
  select
    'entry'::text   as row_type,
    le.entry_date,
    le.description,
    le.debit,
    le.credit,
    sum(le.debit - le.credit) over (
      order by le.entry_date, le.created_at
      rows between unbounded preceding and current row
    ) as running_balance,
    le.reference_type,
    le.reference_id,
    le.created_at
  from ledger_entries le
  where le.company_id = p_company_id
  order by le.entry_date, le.created_at;
$$;
