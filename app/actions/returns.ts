'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type CreatePurchaseReturnInput = {
  return_date: string
  supplier_party_id: string | null
  company_id: string | null
  original_purchase_id: string | null
  reason: string
  items: { product_id: string; quantity: number; unit_price: number }[]
}

export async function createPurchaseReturn(
  input: CreatePurchaseReturnInput
): Promise<{ id?: string; error?: string }> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('create_purchase_return', {
    p_return_date:          input.return_date,
    p_supplier_party_id:    input.supplier_party_id,
    p_company_id:           input.company_id,
    p_original_purchase_id: input.original_purchase_id,
    p_reason:               input.reason,
    p_items:                input.items,
  })

  if (error) return { error: error.message }
  revalidatePath('/purchases')
  if (input.original_purchase_id) {
    revalidatePath(`/purchases/${input.original_purchase_id}`)
  }
  revalidatePath('/products')
  revalidatePath('/ledger')
  return { id: data as string }
}

export type CreateSaleReturnInput = {
  return_date: string
  customer_party_id: string
  original_sale_id: string | null
  reason: string
  items: { product_id: string; quantity: number; unit_price: number }[]
}

export async function createSaleReturn(
  input: CreateSaleReturnInput
): Promise<{ id?: string; error?: string }> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('create_sale_return', {
    p_return_date:       input.return_date,
    p_customer_party_id: input.customer_party_id,
    p_original_sale_id:  input.original_sale_id,
    p_reason:            input.reason,
    p_items:             input.items,
  })

  if (error) return { error: error.message }
  revalidatePath('/sales')
  if (input.original_sale_id) {
    revalidatePath(`/sales/${input.original_sale_id}`)
  }
  revalidatePath('/products')
  revalidatePath('/ledger')
  return { id: data as string }
}
