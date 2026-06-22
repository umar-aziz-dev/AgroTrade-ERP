import { createClient } from '@/lib/supabase/server'
import CompaniesClient from './CompaniesClient'
import type { Company } from '@/lib/types'

export default async function CompaniesPage() {
  const supabase = await createClient()

  const [companiesRes, balancesRes] = await Promise.all([
    supabase.from('companies').select('*').order('name'),
    supabase.from('company_current_balances').select('company_id, current_balance'),
  ])

  if (companiesRes.error) throw companiesRes.error
  if (balancesRes.error)  throw balancesRes.error

  const balanceMap: Record<string, number> = {}
  for (const b of balancesRes.data ?? []) {
    balanceMap[b.company_id] = Number(b.current_balance)
  }

  return (
    <CompaniesClient
      companies={(companiesRes.data as Company[]) ?? []}
      balances={balanceMap}
    />
  )
}
