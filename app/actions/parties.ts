'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type PartyFormState = { error?: string } | undefined

export async function createParty(
  _prev: PartyFormState,
  formData: FormData
): Promise<PartyFormState> {
  const name = (formData.get('name') as string).trim()
  const type = formData.get('type') as string
  if (!name) return { error: 'Name is required.' }
  if (!['supplier', 'customer', 'both'].includes(type)) return { error: 'Type is required.' }

  const supabase = await createClient()
  const company_id = (formData.get('company_id') as string) || null
  const { error } = await supabase.from('parties').insert({
    name,
    type,
    phone: (formData.get('phone') as string).trim() || null,
    address: (formData.get('address') as string).trim() || null,
    ntn: (formData.get('ntn') as string).trim() || null,
    opening_balance: parseFloat(formData.get('opening_balance') as string) || 0,
    opening_balance_date: (formData.get('opening_balance_date') as string) || new Date().toISOString().slice(0, 10),
    company_id: (type === 'supplier' || type === 'both') ? company_id : null,
  })

  if (error) return { error: error.message }
  revalidatePath('/parties')
}

export async function updateParty(
  _prev: PartyFormState,
  formData: FormData
): Promise<PartyFormState> {
  const id = formData.get('id') as string
  const name = (formData.get('name') as string).trim()
  const type = formData.get('type') as string
  if (!name) return { error: 'Name is required.' }
  if (!['supplier', 'customer', 'both'].includes(type)) return { error: 'Type is required.' }

  const supabase = await createClient()
  const company_id = (formData.get('company_id') as string) || null
  const { error } = await supabase
    .from('parties')
    .update({
      name,
      type,
      phone: (formData.get('phone') as string).trim() || null,
      address: (formData.get('address') as string).trim() || null,
      ntn: (formData.get('ntn') as string).trim() || null,
      opening_balance: parseFloat(formData.get('opening_balance') as string) || 0,
      opening_balance_date: formData.get('opening_balance_date') as string,
      company_id: (type === 'supplier' || type === 'both') ? company_id : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/parties')
}

export async function deactivateParty(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()

  // Block if party has active products linked as dealer
  const { count } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('dealer_party_id', id)
    .eq('is_active', true)

  if (count && count > 0) {
    return {
      error: `Cannot deactivate: this party has ${count} active product${count === 1 ? '' : 's'} linked to it as a dealer. Deactivate those products first.`,
    }
  }

  const { error } = await supabase
    .from('parties')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/parties')
  return {}
}

export async function reactivateParty(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('parties')
    .update({ is_active: true, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/parties')
  return {}
}

export async function deleteParty(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('delete_party', { p_party_id: id })
  if (error) return { error: error.message }
  revalidatePath('/parties')
  revalidatePath('/ledger')
  revalidatePath('/sales')
  revalidatePath('/purchases')
  revalidatePath('/products')
  revalidatePath('/cash-bank')
  revalidatePath('/dashboard')
  return {}
}
