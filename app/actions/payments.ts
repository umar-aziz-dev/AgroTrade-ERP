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
