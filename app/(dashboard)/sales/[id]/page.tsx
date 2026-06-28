import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import SaleDetailClient from './SaleDetailClient'
import type { BankAccount, SaleDetail } from '@/lib/types'
import type { BusinessSettings } from '@/lib/utils/export-invoice-pdf'

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data, error }, { data: settingsRows }, { data: bankData }] = await Promise.all([
    supabase
      .from('sales')
      .select(`*, parties(name, address, phone), bank_accounts(bank_name, account_title), sale_items(*, products(name, unit, pack_size, pack_unit, packs_per_ctn, batch_number), companies(name))`)
      .eq('id', id)
      .single(),
    supabase
      .from('settings')
      .select('key, value')
      .in('key', ['business_name', 'business_address', 'business_phone', 'business_logo_url']),
    supabase.from('bank_accounts').select('*').eq('is_active', true).order('bank_name'),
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

  return (
    <SaleDetailClient
      sale={data as SaleDetail}
      business={business}
      bankAccounts={(bankData as BankAccount[]) ?? []}
    />
  )
}
