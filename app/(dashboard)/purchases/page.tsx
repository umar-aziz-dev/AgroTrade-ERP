import { createClient } from '@/lib/supabase/server'
import PurchasesClient from './PurchasesClient'
import type { PurchaseWithRelations } from '@/lib/types'

export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  const { from, to } = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('purchases')
    .select('*, parties(name), companies(name), bank_accounts(bank_name, account_title)')
    .order('purchase_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (from) query = query.gte('purchase_date', from)
  if (to)   query = query.lte('purchase_date', to)

  const { data, error } = await query
  if (error) throw error

  return (
    <PurchasesClient
      purchases={(data as PurchaseWithRelations[]) ?? []}
      from={from}
      to={to}
    />
  )
}
