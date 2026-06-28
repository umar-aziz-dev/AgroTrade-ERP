import { createClient } from '@/lib/supabase/server'
import NewPaymentClient from './NewPaymentClient'
import type { BankAccount, Company, Party } from '@/lib/types'

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ party_id?: string; company_id?: string }>
}) {
  const { party_id, company_id } = await searchParams
  const supabase = await createClient()

  const [partiesRes, bankRes, companiesRes] = await Promise.all([
    supabase.from('parties').select('id, name, type').eq('is_active', true).order('name'),
    supabase.from('bank_accounts').select('*').eq('is_active', true).order('bank_name'),
    supabase.from('companies').select('id, name').eq('is_active', true).order('name'),
  ])

  if (partiesRes.error)   throw partiesRes.error
  if (bankRes.error)      throw bankRes.error
  if (companiesRes.error) throw companiesRes.error

  return (
    <NewPaymentClient
      parties={(partiesRes.data as Pick<Party, 'id' | 'name' | 'type'>[]) ?? []}
      bankAccounts={(bankRes.data as BankAccount[]) ?? []}
      companies={(companiesRes.data as Pick<Company, 'id' | 'name'>[]) ?? []}
      defaultPartyId={party_id ?? null}
      defaultCompanyId={company_id ?? null}
    />
  )
}
