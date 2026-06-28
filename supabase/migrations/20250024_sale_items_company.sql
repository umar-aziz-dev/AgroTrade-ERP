-- Track which company's product was sold on each sale line.
-- Nullable so existing rows remain valid; the app populates it on new sales.

alter table public.sale_items
  add column company_id uuid references public.companies(id);

-- ─────────────────────────────────────────────────────────────────────────────
-- Replace create_sale: each item in p_items may now carry a "company_id" key.
-- All other behaviour is identical to the previous version.
-- ─────────────────────────────────────────────────────────────────────────────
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

    insert into sale_items (sale_id, product_id, quantity, unit_price, line_total, company_id)
    values (
      v_sale_id,
      (v_item->>'product_id')::uuid,
      (v_item->>'quantity')::numeric,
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

-- ─────────────────────────────────────────────────────────────────────────────
-- Update company analytics: attribute sales via sale_items.company_id instead
-- of products.company_id so multi-company products are split correctly.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function get_company_analytics(
  from_date date,
  to_date   date
)
returns table (
  company_id      uuid,
  company_name    text,
  total_purchases numeric,
  total_sales     numeric
)
language sql stable as $$
  select
    c.id as company_id,
    c.name as company_name,
    coalesce(p_agg.total_purchases, 0) as total_purchases,
    coalesce(s_agg.total_sales, 0)     as total_sales
  from companies c
  left join (
    select company_id, sum(total_amount) as total_purchases
    from purchases
    where is_voided = false
      and purchase_date between from_date and to_date
      and company_id is not null
    group by company_id
  ) p_agg on p_agg.company_id = c.id
  left join (
    -- Use sale_items.company_id for accurate per-company attribution
    select si.company_id, sum(si.line_total) as total_sales
    from sale_items si
    join sales s on s.id = si.sale_id
    where s.is_voided = false
      and s.sale_date between from_date and to_date
      and si.company_id is not null
    group by si.company_id
  ) s_agg on s_agg.company_id = c.id
  where c.is_active = true
    and (p_agg.total_purchases is not null or s_agg.total_sales is not null)
  order by (coalesce(p_agg.total_purchases, 0) + coalesce(s_agg.total_sales, 0)) desc;
$$;
