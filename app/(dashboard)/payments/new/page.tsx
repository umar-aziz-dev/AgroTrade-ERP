import { createClient } from '@/lib/supabase/server'
import NewPaymentClient from './NewPaymentClient'
import type { Party, BankAccount } from '@/lib/types'

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ party_id?: string }>
}) {
  const { party_id } = await searchParams
  const supabase = await createClient()

  const [partiesRes, bankRes] = await Promise.all([
    supabase.from('parties').select('id, name, type').eq('is_active', true).order('name'),
    supabase.from('bank_accounts').select('*').eq('is_active', true).order('bank_name'),
  ])

  if (partiesRes.error) throw partiesRes.error
  if (bankRes.error)    throw bankRes.error

  return (
    <NewPaymentClient
      parties={(partiesRes.data as Pick<Party, 'id' | 'name' | 'type'>[]) ?? []}
      bankAccounts={(bankRes.data as BankAccount[]) ?? []}
      defaultPartyId={party_id ?? null}
    />
  )
}
