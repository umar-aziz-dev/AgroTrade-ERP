-- ─────────────────────────────────────────────────────────────────
-- RPC: delete_party
--
-- Unlike void_sale/void_purchase (which never delete rows, only
-- reverse + flag), this is a genuine hard delete requested for the
-- Parties screen: removing a party removes every trace of it.
--
-- Because current_stock and bank_accounts.current_balance are
-- stored counters (only ever adjusted by create_*/void_* RPCs, no
-- delete trigger exists), we must reverse their effect by hand
-- before removing the rows that caused them — mirroring exactly
-- what void_sale/void_purchase already do — or stock/bank numbers
-- would silently drift wrong after this runs.
-- ─────────────────────────────────────────────────────────────────
create or replace function delete_party(p_party_id uuid)
returns void
language plpgsql
as $$
declare
  v_sale     record;
  v_purchase record;
  v_item     record;
begin
  if not exists (select 1 from parties where id = p_party_id) then
    raise exception 'Party not found';
  end if;

  -- Reverse stock + bank effects of this party's non-voided sales.
  -- (Voided sales already had their stock/bank effect reversed by void_sale.)
  for v_sale in select * from sales where customer_party_id = p_party_id and is_voided = false loop
    for v_item in select * from sale_items where sale_id = v_sale.id loop
      update products
      set current_stock = current_stock + v_item.quantity,
          updated_at    = now()
      where id = v_item.product_id;
    end loop;

    if v_sale.payment_type = 'bank' and v_sale.bank_account_id is not null and v_sale.amount_received > 0 then
      update bank_accounts
      set current_balance = current_balance - v_sale.amount_received
      where id = v_sale.bank_account_id;
    end if;
  end loop;

  -- Reverse stock + bank effects of this party's non-voided purchases.
  for v_purchase in select * from purchases where supplier_party_id = p_party_id and is_voided = false loop
    for v_item in select * from purchase_items where purchase_id = v_purchase.id loop
      update products
      set current_stock = current_stock - v_item.quantity,
          updated_at    = now()
      where id = v_item.product_id;
    end loop;

    if v_purchase.payment_type = 'bank' and v_purchase.bank_account_id is not null and v_purchase.amount_paid > 0 then
      update bank_accounts
      set current_balance = current_balance + v_purchase.amount_paid
      where id = v_purchase.bank_account_id;
    end if;
  end loop;

  -- Reverse stock effect of this party's sale returns (they had added stock back).
  update products pr
  set current_stock = pr.current_stock - sri.quantity,
      updated_at    = now()
  from sale_return_items sri
  join sale_returns sr on sr.id = sri.sale_return_id
  where sr.customer_party_id = p_party_id
    and pr.id = sri.product_id;

  -- Reverse stock effect of this party's purchase returns (they had reduced stock).
  update products pr
  set current_stock = pr.current_stock + pri.quantity,
      updated_at    = now()
  from purchase_return_items pri
  join purchase_returns pret on pret.id = pri.purchase_return_id
  where pret.supplier_party_id = p_party_id
    and pr.id = pri.product_id;

  -- Reverse bank effect of this party's standalone bank payments.
  update bank_accounts b
  set current_balance = current_balance - (case when p.direction = 'in' then p.amount else -p.amount end)
  from payments p
  where p.party_id = p_party_id and p.method = 'bank' and p.bank_account_id = b.id;

  -- Drop cash-register rows tied to this party's sales/purchases/payments.
  delete from cash_register
  where (reference_type = 'sale'     and reference_id in (select id from sales where customer_party_id = p_party_id))
     or (reference_type = 'purchase' and reference_id in (select id from purchases where supplier_party_id = p_party_id))
     or (reference_type = 'payment'  and reference_id in (select id from payments where party_id = p_party_id));

  -- Detach any stray return that references a sale/purchase of this party
  -- but wasn't itself filed under this party (defensive — normally the same party).
  update sale_returns set original_sale_id = null
  where original_sale_id in (select id from sales where customer_party_id = p_party_id)
    and customer_party_id != p_party_id;

  update purchase_returns set original_purchase_id = null
  where original_purchase_id in (select id from purchases where supplier_party_id = p_party_id)
    and (supplier_party_id is distinct from p_party_id);

  delete from payments where party_id = p_party_id;
  delete from ledger_entries where party_id = p_party_id;
  delete from sale_returns where customer_party_id = p_party_id;         -- cascades sale_return_items
  delete from purchase_returns where supplier_party_id = p_party_id;     -- cascades purchase_return_items
  delete from sales where customer_party_id = p_party_id;                -- cascades sale_items
  delete from purchases where supplier_party_id = p_party_id;            -- cascades purchase_items

  -- Products keep existing if this party was only their dealer source.
  update products set dealer_party_id = null, updated_at = now() where dealer_party_id = p_party_id;

  delete from parties where id = p_party_id;
end;
$$;

-- ─────────────────────────────────────────────────────────────────
-- RPC: delete_bank_account
--
-- sales/purchases keep their record and just lose which account they
-- used (bank_account_id has no NOT NULL/check tying it to payment_type
-- on those tables). payments.bank_account_id, however, is required
-- whenever method = 'bank' (payments_bank_check), so those rows can't
-- be nulled — they're deleted. Their ledger effect on the party is
-- left untouched: the money genuinely moved, only the bank-account-
-- specific audit row goes away.
-- ─────────────────────────────────────────────────────────────────
create or replace function delete_bank_account(p_bank_account_id uuid)
returns void
language plpgsql
as $$
begin
  if not exists (select 1 from bank_accounts where id = p_bank_account_id) then
    raise exception 'Bank account not found';
  end if;

  update sales set bank_account_id = null where bank_account_id = p_bank_account_id;
  update purchases set bank_account_id = null where bank_account_id = p_bank_account_id;

  delete from payments where bank_account_id = p_bank_account_id;

  delete from bank_accounts where id = p_bank_account_id;
end;
$$;
