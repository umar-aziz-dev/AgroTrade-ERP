import { createClient } from '@/lib/supabase/server'
import type { LedgerRow } from '@/lib/types'

// ── Party ledger ─────────────────────────────────────────────────

/**
 * Returns the net balance for a party (opening_balance + all ledger entries).
 * Pass asOfDate to compute the balance as of a specific date.
 * Reused in Stories 06, 07, 08.
 */
export async function getPartyBalance(
  partyId: string,
  asOfDate?: string
): Promise<number> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_party_balance', {
    p_party_id: partyId,
    p_as_of_date: asOfDate ?? null,
  })
  if (error) throw error
  return (data as number) ?? 0
}

/**
 * Returns all ledger rows for a party with running_balance pre-computed
 * via a SQL window function. The opening balance row (row_type='opening')
 * is always first. All voided entry + reversal pairs are included.
 */
export async function getPartyLedger(partyId: string): Promise<LedgerRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_party_ledger', {
    p_party_id: partyId,
  })
  if (error) throw error
  return (data as LedgerRow[]) ?? []
}

// ── Company ledger ────────────────────────────────────────────────

/**
 * Returns the net balance for a company (sum of all ledger entries — no opening balance).
 * Pass asOfDate to compute the balance as of a specific date.
 */
export async function getCompanyBalance(
  companyId: string,
  asOfDate?: string
): Promise<number> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_company_balance', {
    p_company_id: companyId,
    p_as_of_date: asOfDate ?? null,
  })
  if (error) throw error
  return (data as number) ?? 0
}

/**
 * Returns all ledger rows for a company with running_balance pre-computed.
 * No opening balance row (companies have no opening_balance field).
 */
export async function getCompanyLedger(companyId: string): Promise<LedgerRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_company_ledger', {
    p_company_id: companyId,
  })
  if (error) throw error
  return (data as LedgerRow[]) ?? []
}
