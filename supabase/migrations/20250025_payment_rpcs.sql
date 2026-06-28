-- ─────────────────────────────────────────────────────────────────
-- pay_sale
-- Records a partial or full payment against a specific sale.
-- Updates sales.amount_received and creates ledger + cash/bank entries.
-- ─────────────────────────────────────────────────────────────────
create or replace function pay_sale(
  p_sale_id         uuid,
  p_amount          numeric,
  p_payment_date    date,
  p_method          text,          -- 'cash' | 'bank'
  p_bank_account_id uuid default null,
  p_notes           text default null
)
returns void
language plpgsql
as $$
declare
  v_s         sales%rowtype;
  v_remaining numeric;
  v_desc      text;
begin
  select * into v_s from sales where id = p_sale_id for update;
  if not found         then raise exception 'Sale not found'; end if;
  if v_s.is_voided     then raise exception 'Sale is voided'; end if;

  v_remaining := v_s.total_amount - v_s.amount_received;
  if p_amount <= 0               then raise exception 'Amount must be positive'; end if;
  if p_amount > v_remaining      then raise exception 'Payment (%) exceeds remaining balance (%)', p_amount, v_remaining; end if;
  if p_method not in ('cash','bank') then raise exception 'method must be cash or bank'; end if;
  if p_method = 'bank' and p_bank_account_id is null then raise exception 'bank_account_id required'; end if;

  v_desc := 'Payment on Sale ' || v_s.invoice_number;
  if p_notes is not null and trim(p_notes) != '' then
    v_desc := v_desc || ': ' || trim(p_notes);
  end if;

  -- Update the sale record
  update sales set amount_received = amount_received + p_amount where id = p_sale_id;

  -- Ledger credit — reduces customer's outstanding Dr balance
  insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (v_s.customer_party_id, p_payment_date, v_desc, 0, p_amount, 'payment', p_sale_id);

  if p_method = 'cash' then
    insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
    values (p_payment_date, v_desc, p_amount, 0, 'sale', p_sale_id);
  else
    update bank_accounts set current_balance = current_balance + p_amount where id = p_bank_account_id;
  end if;
end;
$$;


-- ─────────────────────────────────────────────────────────────────
-- pay_purchase
-- Records a partial or full payment against a specific purchase.
-- Works for both supplier-party and company purchases.
-- ─────────────────────────────────────────────────────────────────
create or replace function pay_purchase(
  p_purchase_id     uuid,
  p_amount          numeric,
  p_payment_date    date,
  p_method          text,
  p_bank_account_id uuid default null,
  p_notes           text default null
)
returns void
language plpgsql
as $$
declare
  v_p         purchases%rowtype;
  v_remaining numeric;
  v_ref       text;
  v_desc      text;
begin
  select * into v_p from purchases where id = p_purchase_id for update;
  if not found         then raise exception 'Purchase not found'; end if;
  if v_p.is_voided     then raise exception 'Purchase is voided'; end if;

  v_remaining := v_p.total_amount - v_p.amount_paid;
  if p_amount <= 0               then raise exception 'Amount must be positive'; end if;
  if p_amount > v_remaining      then raise exception 'Payment (%) exceeds remaining balance (%)', p_amount, v_remaining; end if;
  if p_method not in ('cash','bank') then raise exception 'method must be cash or bank'; end if;
  if p_method = 'bank' and p_bank_account_id is null then raise exception 'bank_account_id required'; end if;

  v_ref := case
    when v_p.bill_reference is not null and trim(v_p.bill_reference) != ''
    then '#' || trim(v_p.bill_reference)
    else 'ID:' || left(p_purchase_id::text, 8)
  end;

  v_desc := 'Payment on Purchase ' || v_ref;
  if p_notes is not null and trim(p_notes) != '' then
    v_desc := v_desc || ': ' || trim(p_notes);
  end if;

  -- Update the purchase record
  update purchases set amount_paid = amount_paid + p_amount where id = p_purchase_id;

  -- Ledger credit — exactly one of party_id/company_id will be non-null (constraint satisfied)
  insert into ledger_entries (party_id, company_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (v_p.supplier_party_id, v_p.company_id, p_payment_date, v_desc, 0, p_amount, 'payment', p_purchase_id);

  if p_method = 'cash' then
    insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
    values (p_payment_date, v_desc, 0, p_amount, 'purchase', p_purchase_id);
  else
    update bank_accounts set current_balance = current_balance - p_amount where id = p_bank_account_id;
  end if;
end;
$$;


-- ─────────────────────────────────────────────────────────────────
-- create_company_payment
-- General payment to/from a company (not tied to a specific purchase).
-- ─────────────────────────────────────────────────────────────────
create or replace function create_company_payment(
  p_company_id      uuid,
  p_payment_date    date,
  p_direction       text,    -- 'in' | 'out'
  p_amount          numeric,
  p_method          text,    -- 'cash' | 'bank'
  p_bank_account_id uuid default null,
  p_notes           text default null
)
returns void
language plpgsql
as $$
declare
  v_desc text;
begin
  if p_direction not in ('in','out') then raise exception 'direction must be in or out'; end if;
  if p_method not in ('cash','bank')  then raise exception 'method must be cash or bank'; end if;
  if p_method = 'bank' and p_bank_account_id is null then raise exception 'bank_account_id required'; end if;
  if p_amount <= 0 then raise exception 'amount must be positive'; end if;

  v_desc := case p_direction when 'in' then 'Payment Received' else 'Payment Made' end;
  if p_notes is not null and trim(p_notes) != '' then
    v_desc := v_desc || ': ' || trim(p_notes);
  end if;

  -- Credit reduces the outstanding Cr balance (same sign convention as create_payment)
  insert into ledger_entries (company_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (p_company_id, p_payment_date, v_desc, 0, p_amount, 'payment', null);

  if p_method = 'cash' then
    insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
    values (
      p_payment_date, v_desc,
      case when p_direction = 'in' then p_amount else 0 end,
      case when p_direction = 'out' then p_amount else 0 end,
      'payment', null
    );
  else
    update bank_accounts
    set current_balance = current_balance + (case when p_direction = 'in' then p_amount else -p_amount end)
    where id = p_bank_account_id;
  end if;
end;
$$;
