-- Updated create_purchase: accepts either a supplier party OR a company as source.
-- Both p_supplier_party_id and p_company_id default to null; exactly one must be provided.
-- The same value is threaded into ledger_entries(party_id / company_id) so the constraint there is satisfied.
create or replace function create_purchase(
  p_purchase_date      date,
  p_bill_reference     text,
  p_notes              text,
  p_payment_type       text,
  p_amount_paid        numeric,
  p_bank_account_id    uuid,
  p_items              jsonb,
  p_supplier_party_id  uuid default null,
  p_company_id         uuid default null
)
returns uuid
language plpgsql
as $$
declare
  v_purchase_id  uuid;
  v_total        numeric := 0;
  v_item         jsonb;
  v_line_total   numeric;
  v_ref          text;
begin
  if num_nonnulls(p_supplier_party_id, p_company_id) != 1 then
    raise exception 'Exactly one of supplier_party_id or company_id must be provided';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Purchase must have at least one line item';
  end if;

  -- Compute total from items
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_total := v_total + (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;
  end loop;

  if p_amount_paid > v_total then
    raise exception 'Amount paid (%) exceeds total amount (%)', p_amount_paid, v_total;
  end if;

  -- Step 1: Insert purchase header
  insert into purchases (
    purchase_date, supplier_party_id, company_id, bill_reference,
    total_amount, payment_type, amount_paid, bank_account_id, notes
  )
  values (
    p_purchase_date, p_supplier_party_id, p_company_id,
    nullif(trim(coalesce(p_bill_reference, '')), ''),
    v_total, p_payment_type, p_amount_paid, p_bank_account_id,
    nullif(trim(coalesce(p_notes, '')), '')
  )
  returning id into v_purchase_id;

  v_ref := case
    when p_bill_reference is not null and trim(p_bill_reference) != ''
    then '#' || trim(p_bill_reference)
    else 'ID:' || left(v_purchase_id::text, 8)
  end;

  -- Steps 2 & 3: Insert line items + increase stock
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_line_total := (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;

    insert into purchase_items (purchase_id, product_id, quantity, unit_price, line_total)
    values (
      v_purchase_id,
      (v_item->>'product_id')::uuid,
      (v_item->>'quantity')::numeric,
      (v_item->>'unit_price')::numeric,
      v_line_total
    );

    update products
    set current_stock = current_stock + (v_item->>'quantity')::numeric,
        updated_at    = now()
    where id = (v_item->>'product_id')::uuid;
  end loop;

  -- Step 4: Ledger debit — exactly one of party_id/company_id will be non-null,
  -- satisfying the ledger_source_check constraint automatically.
  insert into ledger_entries (party_id, company_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (p_supplier_party_id, p_company_id, p_purchase_date, 'Purchase ' || v_ref, v_total, 0, 'purchase', v_purchase_id);

  -- Step 5: If amount was paid now
  if p_amount_paid > 0 then
    insert into ledger_entries (party_id, company_id, entry_date, description, debit, credit, reference_type, reference_id)
    values (p_supplier_party_id, p_company_id, p_purchase_date, 'Payment on Purchase ' || v_ref, 0, p_amount_paid, 'payment', v_purchase_id);

    if p_payment_type = 'cash' then
      insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
      values (p_purchase_date, 'Payment on Purchase ' || v_ref, 0, p_amount_paid, 'purchase', v_purchase_id);
    end if;

    if p_payment_type = 'bank' and p_bank_account_id is not null then
      update bank_accounts
      set current_balance = current_balance - p_amount_paid
      where id = p_bank_account_id;
    end if;
  end if;

  return v_purchase_id;
end;
$$;


-- Updated void_purchase: reads company_id from the purchase and passes it through to
-- the reversal ledger entries, mirroring whatever the original create used.
create or replace function void_purchase(
  p_purchase_id  uuid,
  p_reason       text
)
returns void
language plpgsql
as $$
declare
  v_p     purchases%rowtype;
  v_item  purchase_items%rowtype;
  v_ref   text;
  v_desc  text;
begin
  select * into v_p from purchases where id = p_purchase_id for update;

  if not found then
    raise exception 'Purchase not found';
  end if;

  if v_p.is_voided then
    raise exception 'Purchase is already voided';
  end if;

  v_ref  := case
    when v_p.bill_reference is not null and trim(v_p.bill_reference) != ''
    then '#' || trim(v_p.bill_reference)
    else 'ID:' || left(p_purchase_id::text, 8)
  end;
  v_desc := 'VOID ' || v_ref || ': ' || p_reason;

  update purchases set is_voided = true, void_reason = p_reason where id = p_purchase_id;

  for v_item in select * from purchase_items where purchase_id = p_purchase_id loop
    update products
    set current_stock = current_stock - v_item.quantity,
        updated_at    = now()
    where id = v_item.product_id;
  end loop;

  -- Pass v_p.supplier_party_id and v_p.company_id directly — exactly one is non-null,
  -- which is all the ledger constraint requires.
  insert into ledger_entries (party_id, company_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (v_p.supplier_party_id, v_p.company_id, current_date, v_desc, 0, v_p.total_amount, 'purchase_return', p_purchase_id);

  if v_p.amount_paid > 0 then
    insert into ledger_entries (party_id, company_id, entry_date, description, debit, credit, reference_type, reference_id)
    values (v_p.supplier_party_id, v_p.company_id, current_date, v_desc, v_p.amount_paid, 0, 'payment', p_purchase_id);

    if v_p.payment_type = 'cash' then
      insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
      values (current_date, v_desc, v_p.amount_paid, 0, 'purchase', p_purchase_id);
    end if;

    if v_p.payment_type = 'bank' and v_p.bank_account_id is not null then
      update bank_accounts
      set current_balance = current_balance + v_p.amount_paid
      where id = v_p.bank_account_id;
    end if;
  end if;
end;
$$;
