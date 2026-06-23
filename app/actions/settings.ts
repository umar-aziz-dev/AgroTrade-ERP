'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function saveBusinessSettings(formData: FormData) {
  const supabase = await createClient()

  const fields = ['business_name', 'business_address', 'business_phone'] as const

  for (const key of fields) {
    const value = (formData.get(key) as string ?? '').trim()
    const { error } = await supabase
      .from('settings')
      .upsert({ key, value }, { onConflict: 'key' })
    if (error) return { error: error.message }
  }

  revalidatePath('/settings/business')
  return { error: null }
}

export async function saveLogoUrl(url: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('settings')
    .upsert({ key: 'business_logo_url', value: url }, { onConflict: 'key' })
  if (error) return { error: error.message }
  revalidatePath('/settings/business')
  return { error: null }
}
