import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import SaleReturnDetailClient from './SaleReturnDetailClient'
import type { BusinessSettings } from '@/lib/utils/export-invoice-pdf'

export default async function SaleReturnDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data, error }, { data: settingsRows }] = await Promise.all([
    supabase
      .from('sale_returns')
      .select(`
        *,
        parties:customer_party_id(name, address, phone),
        original_sale:original_sale_id(id, invoice_number, sale_date),
        sale_return_items(*, products(name, unit))
      `)
      .eq('id', id)
      .single(),
    supabase
      .from('settings')
      .select('key, value')
      .in('key', ['business_name', 'business_address', 'business_phone', 'business_logo_url']),
  ])

  if (error || !data) notFound()

  const settingsMap: Record<string, string> = {}
  for (const row of settingsRows ?? []) settingsMap[row.key] = row.value ?? ''

  const business: BusinessSettings = {
    business_name:     settingsMap['business_name']     ?? '',
    business_address:  settingsMap['business_address']  ?? '',
    business_phone:    settingsMap['business_phone']    ?? '',
    business_logo_url: settingsMap['business_logo_url'] ?? '',
  }

  return <SaleReturnDetailClient ret={data as any} business={business} />
}
