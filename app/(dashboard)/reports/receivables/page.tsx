import { createClient } from '@/lib/supabase/server'
import ReceivablesReportClient from './ReceivablesReportClient'

export default async function ReceivablesReportPage() {
  const supabase = await createClient()

  // Get all Dr balances (positive = party owes us)
  const { data: balances, error: bErr } = await supabase
    .from('party_current_balances')
    .select('party_id, current_balance')
    .gt('current_balance', 0)
    .order('current_balance', { ascending: false })

  if (bErr) throw bErr

  const partyIds = (balances ?? []).map((b) => b.party_id)

  // Fetch party names and oldest Dr entries in parallel
  const [namesRes, oldestRes] = await Promise.all([
    partyIds.length > 0
      ? supabase.from('parties').select('id, name').in('id', partyIds)
      : Promise.resolve({ data: [], error: null }),
    partyIds.length > 0
      ? supabase
          .from('ledger_entries')
          .select('party_id, entry_date')
          .in('party_id', partyIds)
          .gt('debit', 0)
          .order('entry_date', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ])

  if (namesRes.error)   throw namesRes.error
  if (oldestRes.error)  throw oldestRes.error

  const nameMap: Record<string, string> = {}
  for (const p of namesRes.data ?? []) nameMap[p.id] = p.name

  const oldestMap: Record<string, string> = {}
  for (const e of oldestRes.data ?? []) {
    if (!oldestMap[e.party_id]) oldestMap[e.party_id] = e.entry_date
  }

  const today = new Date()
  const rows = (balances ?? []).map((b) => {
    const oldest = oldestMap[b.party_id]
    const daysOutstanding = oldest
      ? Math.floor((today.getTime() - new Date(oldest).getTime()) / 86400000)
      : null
    return {
      party_id:        b.party_id,
      party_name:      nameMap[b.party_id] ?? 'Unknown',
      balance:         Number(b.current_balance),
      daysOutstanding,
    }
  })

  return <ReceivablesReportClient rows={rows} />
}
