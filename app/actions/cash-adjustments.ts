'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function createCashAdjustment(input: {
  date: string
  direction: 'in' | 'out'
  amount: number
  notes: string
}): Promise<{ error?: string }> {
  if (!input.notes.trim()) return { error: 'Notes/reason is required for a manual adjustment.' }
  if (input.amount <= 0)   return { error: 'Amount must be positive.' }

  const supabase = await createClient()
  const { error } = await supabase.from('cash_register').insert({
    entry_date:     input.date,
    description:    `Manual Adjustment: ${input.notes.trim()}`,
    cash_in:        input.direction === 'in'  ? input.amount : 0,
    cash_out:       input.direction === 'out' ? input.amount : 0,
    reference_type: 'adjustment',
    reference_id:   null,
  })

  if (error) return { error: error.message }
  revalidatePath('/cash-bank')
  return {}
}

export async function updateCashOpeningBalance(amount: number): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('settings')
    .update({ value: amount.toString(), updated_at: new Date().toISOString() })
    .eq('key', 'cash_opening_balance')

  if (error) return { error: error.message }
  revalidatePath('/cash-bank')
  return {}
}
