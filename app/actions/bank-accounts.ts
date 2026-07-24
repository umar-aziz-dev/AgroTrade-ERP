'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type BankAccountFormState = { error?: string } | undefined

export async function createBankAccount(
  _prev: BankAccountFormState,
  formData: FormData
): Promise<BankAccountFormState> {
  const bank_name     = (formData.get('bank_name') as string).trim()
  const account_title = (formData.get('account_title') as string).trim()
  const opening_raw   = formData.get('opening_balance') as string

  if (!bank_name)     return { error: 'Bank name is required.' }
  if (!account_title) return { error: 'Account title is required.' }

  const opening_balance = parseFloat(opening_raw) || 0

  const supabase = await createClient()
  const { error } = await supabase.from('bank_accounts').insert({
    bank_name,
    account_title,
    opening_balance,
    current_balance: opening_balance,  // starts equal to opening
  })

  if (error) return { error: error.message }
  revalidatePath('/bank-accounts')
  revalidatePath('/cash-bank')
}

export async function updateBankAccount(
  _prev: BankAccountFormState,
  formData: FormData
): Promise<BankAccountFormState> {
  const id            = formData.get('id') as string
  const bank_name     = (formData.get('bank_name') as string).trim()
  const account_title = (formData.get('account_title') as string).trim()

  if (!bank_name)     return { error: 'Bank name is required.' }
  if (!account_title) return { error: 'Account title is required.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('bank_accounts')
    .update({ bank_name, account_title })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/bank-accounts')
  revalidatePath('/cash-bank')
}

export async function deactivateBankAccount(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('bank_accounts')
    .update({ is_active: false })
    .eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/bank-accounts')
  revalidatePath('/cash-bank')
  return {}
}

export async function reactivateBankAccount(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('bank_accounts')
    .update({ is_active: true })
    .eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/bank-accounts')
  revalidatePath('/cash-bank')
  return {}
}

export async function deleteBankAccount(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('delete_bank_account', { p_bank_account_id: id })
  if (error) return { error: error.message }
  revalidatePath('/bank-accounts')
  revalidatePath('/cash-bank')
  revalidatePath('/sales')
  revalidatePath('/purchases')
  revalidatePath('/dashboard')
  return {}
}
