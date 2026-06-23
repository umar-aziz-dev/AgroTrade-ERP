import { createClient } from '@/lib/supabase/server'
import BusinessSettingsClient from './BusinessSettingsClient'

export default async function BusinessSettingsPage() {
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('settings')
    .select('key, value')
    .in('key', ['business_name', 'business_address', 'business_phone', 'business_logo_url'])

  const settings: Record<string, string> = {}
  for (const row of rows ?? []) {
    settings[row.key] = row.value ?? ''
  }

  return (
    <BusinessSettingsClient
      initialName={settings['business_name'] ?? ''}
      initialAddress={settings['business_address'] ?? ''}
      initialPhone={settings['business_phone'] ?? ''}
      initialLogoUrl={settings['business_logo_url'] ?? ''}
    />
  )
}
