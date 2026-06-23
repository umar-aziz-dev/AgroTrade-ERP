import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import DateRangeFilter from '@/components/DateRangeFilter'
import ReturnRegisterClient from './ReturnRegisterClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

export default async function ReturnRegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from   = params.from ?? firstOfMonth()
  const to     = params.to   ?? todayStr()

  const supabase = await createClient()
  const [purchRetRes, saleRetRes] = await Promise.all([
    supabase
      .from('purchase_returns')
      .select('id, return_date, total_amount, reason, parties!supplier_party_id(name), companies(name)')
      .gte('return_date', from)
      .lte('return_date', to)
      .order('return_date'),
    supabase
      .from('sale_returns')
      .select('id, return_date, total_amount, reason, parties!customer_party_id(name)')
      .gte('return_date', from)
      .lte('return_date', to)
      .order('return_date'),
  ])
  if (purchRetRes.error) throw purchRetRes.error
  if (saleRetRes.error)  throw saleRetRes.error

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a href="/reports" className="text-sm text-gray-500 hover:text-gray-700">← Reports</a>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">Return Register</h1>
        </div>
      </div>
      <div className="mb-4">
        <Suspense><DateRangeFilter from={from} to={to} /></Suspense>
      </div>
      <ReturnRegisterClient
        purchaseReturns={(purchRetRes.data ?? []) as unknown as Parameters<typeof ReturnRegisterClient>[0]['purchaseReturns']}
        saleReturns={(saleRetRes.data ?? []) as unknown as Parameters<typeof ReturnRegisterClient>[0]['saleReturns']}
        from={from}
        to={to}
      />
    </div>
  )
}
