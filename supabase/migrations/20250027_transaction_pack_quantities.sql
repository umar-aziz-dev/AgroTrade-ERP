alter table public.purchase_items
  add column if not exists ctn_qty numeric(12,2) not null default 0 check (ctn_qty >= 0),
  add column if not exists loose_qty numeric(12,2) not null default 0 check (loose_qty >= 0);

alter table public.sale_items
  add column if not exists ctn_qty numeric(12,2) not null default 0 check (ctn_qty >= 0),
  add column if not exists loose_qty numeric(12,2) not null default 0 check (loose_qty >= 0);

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

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_total := v_total + (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;
  end loop;

  if p_amount_paid > v_total then
    raise exception 'Amount paid (%) exceeds total amount (%)', p_amount_paid, v_total;
  end if;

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

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_line_total := (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;

    insert into purchase_items (
      purchase_id, product_id, quantity, ctn_qty, loose_qty, unit_price, line_total
    )
    values (
      v_purchase_id,
      (v_item->>'product_id')::uuid,
      (v_item->>'quantity')::numeric,
      coalesce(nullif(v_item->>'ctn_qty', '')::numeric, 0),
      coalesce(nullif(v_item->>'loose_qty', '')::numeric, 0),
      (v_item->>'unit_price')::numeric,
      v_line_total
    );

    update products
    set current_stock = current_stock + (v_item->>'quantity')::numeric,
        updated_at    = now()
    where id = (v_item->>'product_id')::uuid;
  end loop;

  insert into ledger_entries (party_id, company_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (p_supplier_party_id, p_company_id, p_purchase_date, 'Purchase ' || v_ref, v_total, 0, 'purchase', v_purchase_id);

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

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_total := v_total + (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;
  end loop;

  if p_amount_received > v_total then
    raise exception 'Amount received (%) exceeds total amount (%)', p_amount_received, v_total;
  end if;

  v_year := extract(year from p_sale_date)::int;

  insert into counters (counter_name, year, current_value)
  values ('invoice', v_year, 1)
  on conflict (counter_name, year)
  do update set current_value = counters.current_value + 1
  returning current_value into v_invoice_seq;

  v_invoice_number := 'INV-' || v_year::text || '-' || lpad(v_invoice_seq::text, 4, '0');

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

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_line_total := (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;

    insert into sale_items (
      sale_id, product_id, quantity, ctn_qty, loose_qty, unit_price, line_total, company_id
    )
    values (
      v_sale_id,
      (v_item->>'product_id')::uuid,
      (v_item->>'quantity')::numeric,
      coalesce(nullif(v_item->>'ctn_qty', '')::numeric, 0),
      coalesce(nullif(v_item->>'loose_qty', '')::numeric, 0),
      (v_item->>'unit_price')::numeric,
      v_line_total,
      nullif(v_item->>'company_id', '')::uuid
    );

    update products
    set current_stock = current_stock - (v_item->>'quantity')::numeric,
        updated_at    = now()
    where id = (v_item->>'product_id')::uuid;
  end loop;

  insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
  values (p_customer_party_id, p_sale_date, 'Sale ' || v_invoice_number, v_total, 0, 'sale', v_sale_id);

  if p_amount_received > 0 then
    insert into ledger_entries (party_id, entry_date, description, debit, credit, reference_type, reference_id)
    values (p_customer_party_id, p_sale_date, 'Payment on Sale ' || v_invoice_number, 0, p_amount_received, 'payment', v_sale_id);

    if p_payment_type = 'cash' then
      insert into cash_register (entry_date, description, cash_in, cash_out, reference_type, reference_id)
      values (p_sale_date, 'Payment on Sale ' || v_invoice_number, p_amount_received, 0, 'sale', v_sale_id);
    end if;

    if p_payment_type = 'bank' and p_bank_account_id is not null then
      update bank_accounts
      set current_balance = current_balance + p_amount_received
      where id = p_bank_account_id;
    end if;
  end if;

  return jsonb_build_object('id', v_sale_id, 'invoice_number', v_invoice_number);
end;
$$;
