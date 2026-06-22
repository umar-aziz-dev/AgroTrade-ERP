-- ─────────────────────────────────────────────────────────────────
-- RPC: create_payment
--
-- Records a standalone payment (not tied to a specific purchase/sale).
-- All 4 steps run atomically — any failure rolls everything back.
--
-- Ledger sign: BOTH directions write a credit entry.
--   Direction 'in'  (received from party): credit reduces their Dr balance (they owe us less).
--   Direction 'out' (paid to party):       credit reduces the outstanding balance (we owe them less).
-- This is exactly consistent with how inline payments in create_purchase/create_sale work.
-- The direction only controls whether cash/bank goes up or down.
-- ─────────────────────────────────────────────────────────────────
create or replace function create_payment(
  p_party_id        uuid,
  p_payment_date    date,
  p_direction       text,    -- 'in' | 'out'
  p_amount          numeric,
  p_method          text,    -- 'cash' | 'bank'
  p_bank_account_id uuid default null,
  p_notes           text default null
)
returns uuid
language plpgsql
as $$
declare
  v_payment_id uuid;
  v_desc       text;
begin
  -- Validate direction and method
  if p_direction not in ('in', 'out') then
    raise exception 'direction must be ''in'' or ''out''';
  end if;
  if p_method not in ('cash', 'bank') then
    raise exception 'method must be ''cash'' or ''bank''';
  end if;
  if p_method = 'bank' and p_bank_account_id is null then
    raise exception 'bank_account_id is required when method is ''bank''';
  end if;
  if p_amount <= 0 then
    raise exception 'amount must be positive';
  end if;

  v_desc := case p_direction
    when 'in'  then 'Payment Received'
    when 'out' then 'Payment Made'
  end;

  if p_notes is not null and trim(p_notes) != '' then
    v_desc := v_desc || ': ' || trim(p_notes);
  end if;

  -- Step 1: Insert payment record
  insert into payments (party_id, payment_date, amount, direction, method, bank_account_id, notes)
  values (p_party_id, p_payment_date, p_amount, p_direction, p_method, p_bank_account_id,
          nullif(trim(coalesce(p_notes, '')), ''))
  returning id into v_payment_id;

  -- Step 2: Credit ledger entry — reduces the outstanding balance for both directions
  insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (p_party_id, p_payment_date, v_desc, 0, p_amount, 'payment', v_payment_id);

  -- Step 3 & 4: Update cash or bank
  if p_method = 'cash' then
    insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
    values (
      p_payment_date,
      v_desc,
      case when p_direction = 'in'  then p_amount else 0 end,
      case when p_direction = 'out' then p_amount else 0 end,
      'payment',
      v_payment_id
    );
  else
    -- bank: increase balance on 'in', decrease on 'out'
    update bank_accounts
    set current_balance = current_balance + (case when p_direction = 'in' then p_amount else -p_amount end)
    where id = p_bank_account_id;
  end if;

  return v_payment_id;
end;
$$;
