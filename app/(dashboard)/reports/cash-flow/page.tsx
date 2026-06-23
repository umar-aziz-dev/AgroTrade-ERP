import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import DateRangeFilter from '@/components/DateRangeFilter'
import CashFlowReportClient from './CashFlowReportClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

export default async function CashFlowReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from   = params.from ?? firstOfMonth()
  const to     = params.to   ?? todayStr()

  const supabase = await createClient()
  const [settingsRes, cashRes] = await Promise.all([
    supabase.from('settings').select('key, value'),
    supabase
      .from('cash_register')
      .select('entry_date, cash_in, cash_out')
      .order('entry_date'),
  ])
  if (settingsRes.error) throw settingsRes.error
  if (cashRes.error)     throw cashRes.error

  const openingBalance = Number(
    settingsRes.data?.find((s) => s.key === 'cash_opening_balance')?.value ?? 0
  )

  // Compute running balance up to (but not including) from date
  const allRows = cashRes.data ?? []
  let balanceBF = openingBalance
  for (const r of allRows) {
    if (r.entry_date >= from) break
    balanceBF += Number(r.cash_in) - Number(r.cash_out)
  }

  // Filter to date range
  const filteredRows = allRows.filter((r) => r.entry_date >= from && r.entry_date <= to)

  // Group by date
  const flowMap: Record<string, { cash_in: number; cash_out: number }> = {}
  for (const r of filteredRows) {
    if (!flowMap[r.entry_date]) flowMap[r.entry_date] = { cash_in: 0, cash_out: 0 }
    flowMap[r.entry_date].cash_in  += Number(r.cash_in)
    flowMap[r.entry_date].cash_out += Number(r.cash_out)
  }

  let running = balanceBF
  const days = Object.entries(flowMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([entry_date, { cash_in, cash_out }]) => {
      running += cash_in - cash_out
      return { entry_date, cash_in, cash_out, net: cash_in - cash_out, closing: running }
    })

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a href="/reports" className="text-sm text-gray-500 hover:text-gray-700">← Reports</a>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">Cash Flow Report</h1>
        </div>
      </div>
      <div className="mb-4">
        <Suspense><DateRangeFilter from={from} to={to} /></Suspense>
      </div>
      <CashFlowReportClient days={days} balanceBF={balanceBF} from={from} to={to} />
    </div>
  )
}
