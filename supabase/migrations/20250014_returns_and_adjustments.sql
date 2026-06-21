-- Create purchase returns tables
create table purchase_returns (
  id                   uuid primary key default gen_random_uuid(),
  return_date          date not null,
  supplier_party_id    uuid references parties(id),
  company_id           uuid references companies(id),
  original_purchase_id uuid references purchases(id),
  reason               text not null check (trim(reason) != ''),
  total_amount         numeric(12,2) not null check (total_amount >= 0),
  created_at           timestamptz not null default now(),
  constraint purchase_returns_source_check
    check (num_nonnulls(supplier_party_id, company_id) = 1)
);

create table purchase_return_items (
  id                 uuid primary key default gen_random_uuid(),
  purchase_return_id uuid not null references purchase_returns(id) on delete cascade,
  product_id         uuid not null references products(id),
  quantity           numeric(12,2) not null check (quantity > 0),
  unit_price         numeric(12,2) not null check (unit_price >= 0),
  line_total         numeric(12,2) not null check (line_total >= 0),
  created_at         timestamptz not null default now()
);

-- Create sale returns tables
create table sale_returns (
  id                uuid primary key default gen_random_uuid(),
  return_date       date not null,
  customer_party_id uuid not null references parties(id),
  original_sale_id  uuid references sales(id),
  reason            text not null check (trim(reason) != ''),
  total_amount      numeric(12,2) not null check (total_amount >= 0),
  created_at        timestamptz not null default now()
);

create table sale_return_items (
  id             uuid primary key default gen_random_uuid(),
  sale_return_id uuid not null references sale_returns(id) on delete cascade,
  product_id     uuid not null references products(id),
  quantity       numeric(12,2) not null check (quantity > 0),
  unit_price     numeric(12,2) not null check (unit_price >= 0),
  line_total     numeric(12,2) not null check (line_total >= 0),
  created_at     timestamptz not null default now()
);

-- Create stock adjustments table
create table stock_adjustments (
  id              uuid primary key default gen_random_uuid(),
  adjustment_date date not null,
  product_id      uuid not null references products(id),
  quantity_change numeric(12,2) not null check (quantity_change != 0),
  reason          text not null check (trim(reason) != ''),
  created_at      timestamptz not null default now()
);

-- Create purchase return RPC
create or replace function create_purchase_return(
  p_return_date          date,
  p_supplier_party_id    uuid,
  p_company_id           uuid,
  p_original_purchase_id uuid,
  p_reason               text,
  p_items                jsonb
)
returns uuid
language plpgsql
as $$
declare
  v_return_id uuid;
  v_total     numeric := 0;
  v_item      jsonb;
  v_line_total numeric;
begin
  if num_nonnulls(p_supplier_party_id, p_company_id) != 1 then
    raise exception 'Exactly one of supplier_party_id or company_id must be provided';
  end if;

  if trim(coalesce(p_reason, '')) = '' then
    raise exception 'Reason is required';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Return must have at least one line item';
  end if;

  -- Compute total from items
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_total := v_total + (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;
  end loop;

  -- Step 1: Insert return header
  insert into purchase_returns (
    return_date, supplier_party_id, company_id, original_purchase_id, reason, total_amount
  )
  values (
    p_return_date, p_supplier_party_id, p_company_id, p_original_purchase_id, trim(p_reason), v_total
  )
  returning id into v_return_id;

  -- Step 2: Insert line items + decrease stock
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_line_total := (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;

    insert into purchase_return_items (purchase_return_id, product_id, quantity, unit_price, line_total)
    values (
      v_return_id,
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

  -- Step 3: Ledger entry (Supplier gets a credit reducing what we owe them)
  insert into ledger_entries (
    party_id, company_id, entry_date, description, debit, credit, reference_type, reference_id
  )
  values (
    p_supplier_party_id,
    p_company_id,
    p_return_date,
    'Purchase Return (Credit Note): ' || trim(p_reason),
    0,
    v_total,
    'purchase_return',
    v_return_id
  );

  return v_return_id;
end;
$$;

-- Create sale return RPC
create or replace function create_sale_return(
  p_return_date       date,
  p_customer_party_id uuid,
  p_original_sale_id  uuid,
  p_reason            text,
  p_items             jsonb
)
returns uuid
language plpgsql
as $$
declare
  v_return_id uuid;
  v_total     numeric := 0;
  v_item      jsonb;
  v_line_total numeric;
begin
  if p_customer_party_id is null then
    raise exception 'Customer is required';
  end if;

  if trim(coalesce(p_reason, '')) = '' then
    raise exception 'Reason is required';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Return must have at least one line item';
  end if;

  -- Compute total from items
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_total := v_total + (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;
  end loop;

  -- Step 1: Insert return header
  insert into sale_returns (
    return_date, customer_party_id, original_sale_id, reason, total_amount
  )
  values (
    p_return_date, p_customer_party_id, p_original_sale_id, trim(p_reason), v_total
  )
  returning id into v_return_id;

  -- Step 2: Insert line items + increase stock
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_line_total := (v_item->>'quantity')::numeric * (v_item->>'unit_price')::numeric;

    insert into sale_return_items (sale_return_id, product_id, quantity, unit_price, line_total)
    values (
      v_return_id,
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

  -- Step 3: Ledger entry (Customer gets a credit reducing what they owe us)
  insert into ledger_entries (
    party_id, entry_date, description, debit, credit, reference_type, reference_id
  )
  values (
    p_customer_party_id,
    p_return_date,
    'Sale Return (Debit Note): ' || trim(p_reason),
    0,
    v_total,
    'sale_return',
    v_return_id
  );

  return v_return_id;
end;
$$;

-- Create stock adjustment RPC
create or replace function create_stock_adjustment(
  p_adjustment_date date,
  p_product_id      uuid,
  p_quantity_change numeric,
  p_reason          text
)
returns uuid
language plpgsql
as $$
declare
  v_adjustment_id uuid;
begin
  if p_quantity_change = 0 then
    raise exception 'Quantity change cannot be zero';
  end if;

  if trim(coalesce(p_reason, '')) = '' then
    raise exception 'Reason is required';
  end if;

  insert into stock_adjustments (adjustment_date, product_id, quantity_change, reason)
  values (p_adjustment_date, p_product_id, p_quantity_change, trim(p_reason))
  returning id into v_adjustment_id;

  update products
  set current_stock = current_stock + p_quantity_change,
      updated_at    = now()
  where id = p_product_id;

  return v_adjustment_id;
end;
$$;
