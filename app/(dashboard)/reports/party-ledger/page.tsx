import { createClient } from '@/lib/supabase/server'
import { getPartyLedger } from '@/lib/utils/ledger'
import PartyLedgerReportClient from './PartyLedgerReportClient'
import type { Party } from '@/lib/types'

export default async function PartyLedgerReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const partyId = params.party_id ?? ''
  const from    = params.from ?? ''
  const to      = params.to   ?? ''

  const supabase = await createClient()
  const { data: parties, error } = await supabase
    .from('parties')
    .select('id, name, type')
    .eq('is_active', true)
    .order('name')

  if (error) throw error

  const rows = partyId ? await getPartyLedger(partyId) : []
  const party = partyId
    ? (parties as Pick<Party, 'id' | 'name' | 'type'>[]).find((p) => p.id === partyId) ?? null
    : null

  return (
    <PartyLedgerReportClient
      parties={(parties as Pick<Party, 'id' | 'name' | 'type'>[]) ?? []}
      selectedPartyId={partyId}
      party={party}
      rows={rows}
      from={from}
      to={to}
    />
  )
}
