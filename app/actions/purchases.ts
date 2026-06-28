'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type CreatePurchaseInput = {
  purchase_date: string
  supplier_party_id: string | null
  company_id: string | null
  bill_reference: string | null
  notes: string | null
  payment_type: string
  amount_paid: number
  bank_account_id: string | null
  items: { product_id: string; quantity: number; ctn_qty: number; loose_qty: number; unit_price: number }[]
}

export async function createPurchase(
  input: CreatePurchaseInput
): Promise<{ id?: string; error?: string }> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('create_purchase', {
    p_purchase_date:     input.purchase_date,
    p_supplier_party_id: input.supplier_party_id,
    p_company_id:        input.company_id,
    p_bill_reference:    input.bill_reference,
    p_notes:             input.notes,
    p_payment_type:      input.payment_type,
    p_amount_paid:       input.amount_paid,
    p_bank_account_id:   input.bank_account_id,
    p_items:             input.items,
  })

  if (error) return { error: error.message }
  revalidatePath('/purchases')
  return { id: data as string }
}

export async function voidPurchase(
  purchase_id: string,
  reason: string
): Promise<{ error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase.rpc('void_purchase', {
    p_purchase_id: purchase_id,
    p_reason:      reason,
  })

  if (error) return { error: error.message }
  revalidatePath('/purchases')
  revalidatePath(`/purchases/${purchase_id}`)
  return {}
}
