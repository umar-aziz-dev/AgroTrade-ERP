import { createClient } from '@/lib/supabase/server'
import SalesClient from './SalesClient'
import type { SaleWithRelations } from '@/lib/types'

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  const { from, to } = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('sales')
    .select('*, parties(name), bank_accounts(bank_name, account_title)')
    .order('sale_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (from) query = query.gte('sale_date', from)
  if (to)   query = query.lte('sale_date', to)

  const { data, error } = await query
  if (error) throw error

  return (
    <SalesClient
      sales={(data as SaleWithRelations[]) ?? []}
      from={from}
      to={to}
    />
  )
}
