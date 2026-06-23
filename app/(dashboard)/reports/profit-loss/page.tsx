import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import DateRangeFilter from '@/components/DateRangeFilter'
import ProfitLossReportClient from './ProfitLossReportClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

export default async function ProfitLossReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from   = params.from ?? firstOfMonth()
  const to     = params.to   ?? todayStr()

  const supabase = await createClient()
  const [salesRes, purchasesRes] = await Promise.all([
    supabase
      .from('sales')
      .select('sale_date, total_amount, parties!customer_party_id(name)')
      .eq('is_voided', false)
      .gte('sale_date', from)
      .lte('sale_date', to)
      .order('sale_date'),
    supabase
      .from('purchases')
      .select('purchase_date, total_amount, parties!supplier_party_id(name), companies(name)')
      .eq('is_voided', false)
      .gte('purchase_date', from)
      .lte('purchase_date', to)
      .order('purchase_date'),
  ])
  if (salesRes.error)     throw salesRes.error
  if (purchasesRes.error) throw purchasesRes.error

  const totalSales     = (salesRes.data     ?? []).reduce((s, r) => s + Number(r.total_amount), 0)
  const totalPurchases = (purchasesRes.data ?? []).reduce((s, r) => s + Number(r.total_amount), 0)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a href="/reports" className="text-sm text-gray-500 hover:text-gray-700">← Reports</a>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">Profit & Loss</h1>
          <p className="text-xs text-gray-400 mt-0.5">Simplified — Sales minus Purchases only</p>
        </div>
      </div>
      <div className="mb-4">
        <Suspense><DateRangeFilter from={from} to={to} /></Suspense>
      </div>
      <ProfitLossReportClient
        totalSales={totalSales}
        totalPurchases={totalPurchases}
        from={from}
        to={to}
      />
    </div>
  )
}
