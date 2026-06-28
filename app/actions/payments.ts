'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function createPayment(input: {
  party_id: string
  payment_date: string
  direction: 'in' | 'out'
  amount: number
  method: 'cash' | 'bank'
  bank_account_id: string | null
  notes: string | null
}): Promise<{ id?: string; error?: string }> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('create_payment', {
    p_party_id:        input.party_id,
    p_payment_date:    input.payment_date,
    p_direction:       input.direction,
    p_amount:          input.amount,
    p_method:          input.method,
    p_bank_account_id: input.bank_account_id,
    p_notes:           input.notes,
  })

  if (error) return { error: error.message }

  revalidatePath('/cash-bank')
  revalidatePath('/ledger')
  revalidatePath(`/parties/${input.party_id}/ledger`)

  return { id: data as string }
}

export async function createCompanyPayment(input: {
  company_id: string
  payment_date: string
  direction: 'in' | 'out'
  amount: number
  method: 'cash' | 'bank'
  bank_account_id: string | null
  notes: string | null
}): Promise<{ error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase.rpc('create_company_payment', {
    p_company_id:      input.company_id,
    p_payment_date:    input.payment_date,
    p_direction:       input.direction,
    p_amount:          input.amount,
    p_method:          input.method,
    p_bank_account_id: input.bank_account_id,
    p_notes:           input.notes,
  })

  if (error) return { error: error.message }

  revalidatePath('/cash-bank')
  revalidatePath(`/companies/${input.company_id}/ledger`)

  return {}
}

export async function paySale(input: {
  sale_id: string
  amount: number
  payment_date: string
  method: 'cash' | 'bank'
  bank_account_id: string | null
  notes: string | null
}): Promise<{ error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase.rpc('pay_sale', {
    p_sale_id:         input.sale_id,
    p_amount:          input.amount,
    p_payment_date:    input.payment_date,
    p_method:          input.method,
    p_bank_account_id: input.bank_account_id,
    p_notes:           input.notes,
  })

  if (error) return { error: error.message }

  revalidatePath('/sales')
  revalidatePath(`/sales/${input.sale_id}`)
  revalidatePath('/cash-bank')

  return {}
}

export async function payPurchase(input: {
  purchase_id: string
  amount: number
  payment_date: string
  method: 'cash' | 'bank'
  bank_account_id: string | null
  notes: string | null
}): Promise<{ error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase.rpc('pay_purchase', {
    p_purchase_id:     input.purchase_id,
    p_amount:          input.amount,
    p_payment_date:    input.payment_date,
    p_method:          input.method,
    p_bank_account_id: input.bank_account_id,
    p_notes:           input.notes,
  })

  if (error) return { error: error.message }

  revalidatePath('/purchases')
  revalidatePath(`/purchases/${input.purchase_id}`)
  revalidatePath('/cash-bank')

  return {}
}
