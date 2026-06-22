import { createClient } from '@/lib/supabase/server'
import CashBankClient from './CashBankClient'
import type { BankAccount } from '@/lib/types'

export type CashFlowDay = {
  entry_date: string
  cash_in: number
  cash_out: number
  net: number
}

export default async function CashBankPage() {
  const supabase = await createClient()

  const [settingsRes, cashRes, bankRes, partyBalRes] = await Promise.all([
    supabase.from('settings').select('key, value'),
    supabase.from('cash_register').select('entry_date, cash_in, cash_out').order('entry_date'),
    supabase.from('bank_accounts').select('*').order('bank_name'),
    supabase.from('party_current_balances').select('current_balance'),
  ])

  if (settingsRes.error) throw settingsRes.error
  if (cashRes.error)     throw cashRes.error
  if (bankRes.error)     throw bankRes.error
  if (partyBalRes.error) throw partyBalRes.error

  const cashOpeningBalance = Number(
    settingsRes.data?.find((s) => s.key === 'cash_opening_balance')?.value ?? 0
  )

  // Daily cash flow: group cash_register rows by entry_date
  const flowMap: Record<string, { cash_in: number; cash_out: number }> = {}
  for (const row of cashRes.data ?? []) {
    if (!flowMap[row.entry_date]) flowMap[row.entry_date] = { cash_in: 0, cash_out: 0 }
    flowMap[row.entry_date].cash_in  += Number(row.cash_in)
    flowMap[row.entry_date].cash_out += Number(row.cash_out)
  }
  const cashFlowDays: CashFlowDay[] = Object.entries(flowMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([entry_date, { cash_in, cash_out }]) => ({
      entry_date,
      cash_in,
      cash_out,
      net: cash_in - cash_out,
    }))

  const totalCashIn  = cashFlowDays.reduce((s, d) => s + d.cash_in,  0)
  const totalCashOut = cashFlowDays.reduce((s, d) => s + d.cash_out, 0)
  const cashBalance  = cashOpeningBalance + totalCashIn - totalCashOut

  // Financial position from party_current_balances view
  const allPartyBalances = (partyBalRes.data ?? []).map((r) => Number(r.current_balance))
  const totalReceivable  = allPartyBalances.filter((b) => b > 0).reduce((s, b) => s + b, 0)
  const totalPayable     = allPartyBalances.filter((b) => b < 0).reduce((s, b) => s + Math.abs(b), 0)

  return (
    <CashBankClient
      cashOpeningBalance={cashOpeningBalance}
      cashBalance={cashBalance}
      bankAccounts={(bankRes.data as BankAccount[]) ?? []}
      cashFlowDays={cashFlowDays}
      totalReceivable={totalReceivable}
      totalPayable={totalPayable}
    />
  )
}
