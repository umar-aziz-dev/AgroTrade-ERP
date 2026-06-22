import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getPartyLedger } from '@/lib/utils/ledger'
import LedgerClient from './LedgerClient'
import type { Party } from '@/lib/types'

export default async function PartyLedgerPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: party, error } = await supabase
    .from('parties')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !party) notFound()

  const rows = await getPartyLedger(id)

  return <LedgerClient party={party as Party} rows={rows} />
}
