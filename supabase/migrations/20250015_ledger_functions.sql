-- ─────────────────────────────────────────────────────────────────
-- Story 05: Party Ledger
--
-- Three objects:
--   1. party_current_balances  – view, used on /parties list
--   2. get_party_balance()     – reusable utility called from lib/utils/ledger.ts
--   3. get_party_ledger()      – full ledger rows with running balance (window fn)
--
-- Running balance decision (Story 05): computed LIVE via SQL window function.
-- Reason: single-user MVP; avoids any risk of stored value drifting from reality.
-- ─────────────────────────────────────────────────────────────────

-- 1. View: live closing balance for every party in one query
--    opening_balance + sum of all ledger_entries for that party.
create or replace view party_current_balances as
select
  p.id                                                          as party_id,
  p.opening_balance + coalesce(sum(le.debit - le.credit), 0)   as current_balance
from parties p
left join ledger_entries le on le.party_id = p.id
group by p.id, p.opening_balance;

-- ─────────────────────────────────────────────────────────────────
-- 2. get_party_balance(party_id, as_of_date?)
--    Returns a single numeric: the net balance for one party,
--    optionally capped at a specific date.
--    Reused in Stories 06, 07, 08 via lib/utils/ledger.ts.
-- ─────────────────────────────────────────────────────────────────
create or replace function get_party_balance(
  p_party_id   uuid,
  p_as_of_date date default null
)
returns numeric
language sql
stable
as $$
  select
    coalesce(p.opening_balance, 0) +
    coalesce(
      (select sum(le.debit - le.credit)
       from ledger_entries le
       where le.party_id = p_party_id
         and (p_as_of_date is null or le.entry_date <= p_as_of_date)
      ), 0
    )
  from parties p
  where p.id = p_party_id;
$$;

-- ─────────────────────────────────────────────────────────────────
-- 3. get_party_ledger(party_id)
--    Returns all ledger rows for a party, with running_balance
--    computed via a window function over (entry_date, created_at).
--
--    The opening balance from parties.opening_balance is synthesized
--    as the first row (row_type = 'opening') so it seeds the window.
--    It sorts before all real entries via a 0/1 key.
--
--    Voided entries ARE included (both original + reversal offset).
--    Decision: show both for full audit transparency (Story 05).
-- ─────────────────────────────────────────────────────────────────
create or replace function get_party_ledger(
  p_party_id uuid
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
  with
  opening_row as (
    select
      'opening'::text                          as row_type,
      p.opening_balance_date                   as entry_date,
      'Opening Balance'::text                  as description,
      greatest(p.opening_balance, 0::numeric)  as debit,
      greatest(-p.opening_balance, 0::numeric) as credit,
      'opening'::text                          as reference_type,
      null::uuid                               as reference_id,
      -- epoch timestamp forces this row to sort before any real entry
      '1900-01-01 00:00:00+00'::timestamptz    as created_at
    from parties p
    where p.id = p_party_id
  ),
  entry_rows as (
    select
      'entry'::text   as row_type,
      le.entry_date,
      le.description,
      le.debit,
      le.credit,
      le.reference_type,
      le.reference_id,
      le.created_at
    from ledger_entries le
    where le.party_id = p_party_id
  ),
  all_rows as (
    select * from opening_row
    union all
    select * from entry_rows
  ),
  with_balance as (
    select
      row_type,
      entry_date,
      description,
      debit,
      credit,
      reference_type,
      reference_id,
      created_at,
      sum(debit - credit) over (
        order by
          -- opening row always comes first, then chronological
          case when row_type = 'opening' then 0 else 1 end,
          entry_date,
          created_at
        rows between unbounded preceding and current row
      ) as running_balance
    from all_rows
  )
  select
    row_type,
    entry_date,
    description,
    debit,
    credit,
    running_balance,
    reference_type,
    reference_id,
    created_at
  from with_balance
  order by
    case when row_type = 'opening' then 0 else 1 end,
    entry_date,
    created_at;
$$;
