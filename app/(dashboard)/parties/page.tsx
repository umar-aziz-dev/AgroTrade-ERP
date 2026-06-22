import { createClient } from '@/lib/supabase/server'
import PartiesClient from './PartiesClient'
import type { Company, Party } from '@/lib/types'

export default async function PartiesPage() {
  const supabase = await createClient()

  const [partiesRes, companiesRes, balancesRes] = await Promise.all([
    supabase.from('parties').select('*, companies(name)').order('name'),
    supabase.from('companies').select('*').eq('is_active', true).order('name'),
    supabase.from('party_current_balances').select('party_id, current_balance'),
  ])

  if (partiesRes.error)   throw partiesRes.error
  if (companiesRes.error) throw companiesRes.error
  if (balancesRes.error)  throw balancesRes.error

  const balanceMap: Record<string, number> = {}
  for (const b of balancesRes.data ?? []) {
    balanceMap[b.party_id] = Number(b.current_balance)
  }

  return (
    <PartiesClient
      parties={(partiesRes.data as (Party & { companies: { name: string } | null })[]) ?? []}
      companies={(companiesRes.data as Company[]) ?? []}
      balances={balanceMap}
    />
  )
}
