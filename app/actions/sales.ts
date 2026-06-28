'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export type CreateSaleInput = {
  sale_date: string
  customer_party_id: string
  notes: string
  payment_type: string
  amount_received: number
  bank_account_id: string | null
  items: { product_id: string; quantity: number; ctn_qty: number; loose_qty: number; unit_price: number; company_id: string | null }[]
}

export async function createSale(
  input: CreateSaleInput
): Promise<{ id?: string; invoice_number?: string; error?: string }> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_sale', {
    p_sale_date: input.sale_date,
    p_customer_party_id: input.customer_party_id,
    p_notes: input.notes,
    p_payment_type: input.payment_type,
    p_amount_received: input.amount_received,
    p_bank_account_id: input.bank_account_id,
    p_items: input.items,
  })
  if (error) return { error: error.message }
  revalidatePath('/sales')
  return { id: data.id, invoice_number: data.invoice_number }
}

export async function voidSale(
  sale_id: string,
  reason: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('void_sale', {
    p_sale_id: sale_id,
    p_reason: reason,
  })
  if (error) return { error: error.message }
  revalidatePath('/sales')
  return {}
}
