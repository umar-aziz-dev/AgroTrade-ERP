'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type CompanyFormState = { error?: string } | undefined

export async function createCompany(
  _prev: CompanyFormState,
  formData: FormData
): Promise<CompanyFormState> {
  const name = (formData.get('name') as string).trim()
  if (!name) return { error: 'Name is required.' }

  const supabase = await createClient()
  const { error } = await supabase.from('companies').insert({
    name,
    contact_person: (formData.get('contact_person') as string).trim() || null,
    phone: (formData.get('phone') as string).trim() || null,
    address: (formData.get('address') as string).trim() || null,
    notes: (formData.get('notes') as string).trim() || null,
  })

  if (error) return { error: error.message }
  revalidatePath('/companies')
}

export async function updateCompany(
  _prev: CompanyFormState,
  formData: FormData
): Promise<CompanyFormState> {
  const id = formData.get('id') as string
  const name = (formData.get('name') as string).trim()
  if (!name) return { error: 'Name is required.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('companies')
    .update({
      name,
      contact_person: (formData.get('contact_person') as string).trim() || null,
      phone: (formData.get('phone') as string).trim() || null,
      address: (formData.get('address') as string).trim() || null,
      notes: (formData.get('notes') as string).trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/companies')
}

export async function deactivateCompany(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()

  // Block deactivation if the company has active products
  const { count } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', id)
    .eq('is_active', true)

  if (count && count > 0) {
    return {
      error: `Cannot deactivate: this company has ${count} active product${count === 1 ? '' : 's'} linked to it. Deactivate those products first.`,
    }
  }

  const { error } = await supabase
    .from('companies')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/companies')
  return {}
}

export async function reactivateCompany(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('companies')
    .update({ is_active: true, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/companies')
  return {}
}
