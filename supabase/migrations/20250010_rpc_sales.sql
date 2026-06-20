-- ─────────────────────────────────────────────────────────────────
-- RPC: create_sale
-- Same atomic pattern as create_purchase. All steps succeed or
-- the entire transaction rolls back — no partial state possible.
-- ─────────────────────────────────────────────────────────────────
create or replace function create_sale(
  p_sale_date           date,
  p_customer_party_id   uuid,
  p_notes               text,
  p_payment_type        text,
  p_amount_received     numeric,
  p_bank_account_id     uuid,
  p_items               jsonb
)
returns jsonb
language plpgsql
as $$
declare
  v_sale_id        uuid;
  v_total          numeric := 0;
  v_item           jsonb;
  v_line_total     numeric;
  v_year           int;
  v_invoice_seq    int;
  v_invoice_number text;
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Sale must have at least one line item';
  end if;

  -- Compute total
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_total := v_total + (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;
  end loop;

  if p_amount_received > v_total then
    raise exception 'Amount received (%) exceeds total amount (%)', p_amount_received, v_total;
  end if;

  -- Step 1: Atomically increment the per-year invoice counter
  v_year := extract(year from p_sale_date)::int;

  insert into counters (counter_name, year, current_value)
  values ('invoice', v_year, 1)
  on conflict (counter_name, year)
  do update set current_value = counters.current_value + 1
  returning current_value into v_invoice_seq;

  v_invoice_number := 'INV-' || v_year::text || '-' || lpad(v_invoice_seq::text, 4, '0');

  -- Step 2: Insert sales header
  insert into sales (
    sale_date, invoice_number, customer_party_id,
    total_amount, payment_type, amount_received, bank_account_id, notes
  )
  values (
    p_sale_date, v_invoice_number, p_customer_party_id,
    v_total, p_payment_type, p_amount_received, p_bank_account_id,
    nullif(trim(coalesce(p_notes, '')), '')
  )
  returning id into v_sale_id;

  -- Steps 3 & 4: Insert line items + decrease stock (may go negative — allowed)
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_line_total := (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;

    insert into sale_items (sale_id, product_id, quantity, unit_price, line_total)
    values (
      v_sale_id,
      (v_item->>'product_id')::uuid,
      (v_item->>'quantity')::numeric,
      (v_item->>'unit_price')::numeric,
      v_line_total
    );

    update products
    set current_stock = current_stock - (v_item->>'quantity')::numeric,
        updated_at    = now()
    where id = (v_item->>'product_id')::uuid;
  end loop;

  -- Step 5: Ledger debit — customer owes us for the sale
  insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (p_customer_party_id, p_sale_date, 'Sale ' || v_invoice_number, v_total, 0, 'sale', v_sale_id);

  -- Step 6: If payment received now
  if p_amount_received > 0 then
    insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
    values (p_customer_party_id, p_sale_date, 'Payment on Sale ' || v_invoice_number, 0, p_amount_received, 'payment', v_sale_id);

    if p_payment_type = 'cash' then
      insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
      values (p_sale_date, 'Payment on Sale ' || v_invoice_number, p_amount_received, 0, 'sale', v_sale_id);
    end if;

    if p_payment_type = 'bank' and p_bank_account_id is not null then
      -- Sale payment INCREASES bank balance (opposite of purchase payments)
      update bank_accounts
      set current_balance = current_balance + p_amount_received
      where id = p_bank_account_id;
    end if;
  end if;

  -- Return both id and invoice_number so the client can redirect and display
  return jsonb_build_object('id', v_sale_id, 'invoice_number', v_invoice_number);
end;
$$;


-- ─────────────────────────────────────────────────────────────────
-- RPC: void_sale
-- Reverses everything. Invoice number is NEVER reused.
-- The counter is not decremented — voided numbers are retired.
-- ─────────────────────────────────────────────────────────────────
create or replace function void_sale(
  p_sale_id  uuid,
  p_reason   text
)
returns void
language plpgsql
as $$
declare
  v_s     sales%rowtype;
  v_item  sale_items%rowtype;
  v_desc  text;
begin
  select * into v_s from sales where id = p_sale_id for update;

  if not found then
    raise exception 'Sale not found';
  end if;

  if v_s.is_voided then
    raise exception 'Sale is already voided';
  end if;

  v_desc := 'VOID ' || v_s.invoice_number || ': ' || p_reason;

  -- Mark voided
  update sales set is_voided = true, void_reason = p_reason where id = p_sale_id;

  -- Reverse stock (add back what was sold)
  for v_item in select * from sale_items where sale_id = p_sale_id loop
    update products
    set current_stock = current_stock + v_item.quantity,
        updated_at    = now()
    where id = v_item.product_id;
  end loop;

  -- Reverse ledger: offset the original debit (sale) with a credit
  insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (v_s.customer_party_id, current_date, v_desc, 0, v_s.total_amount, 'sale_return', p_sale_id);

  -- If payment was received, reverse it
  if v_s.amount_received > 0 then
    insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
    values (v_s.customer_party_id, current_date, v_desc, v_s.amount_received, 0, 'payment', p_sale_id);

    if v_s.payment_type = 'cash' then
      insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
      values (current_date, v_desc, 0, v_s.amount_received, 'sale', p_sale_id);
    end if;

    if v_s.payment_type = 'bank' and v_s.bank_account_id is not null then
      update bank_accounts
      set current_balance = current_balance - v_s.amount_received
      where id = v_s.bank_account_id;
    end if;
  end if;
end;
$$;
