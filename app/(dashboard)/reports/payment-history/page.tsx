import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import DateRangeFilter from '@/components/DateRangeFilter'
import PaymentHistoryReportClient from './PaymentHistoryReportClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

export default async function PaymentHistoryReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from   = params.from   ?? firstOfMonth()
  const to     = params.to     ?? todayStr()
  const method = params.method ?? 'all'

  const supabase = await createClient()
  let query = supabase
    .from('payments')
    .select('id, payment_date, amount, direction, method, notes, parties(name, id)')
    .gte('payment_date', from)
    .lte('payment_date', to)
    .order('payment_date')

  if (method !== 'all') query = query.eq('method', method)

  const { data, error } = await query
  if (error) throw error

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a href="/reports" className="text-sm text-gray-500 hover:text-gray-700">← Reports</a>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">Payment History</h1>
        </div>
      </div>
      <div className="mb-4">
        <Suspense><DateRangeFilter from={from} to={to} /></Suspense>
      </div>
      <PaymentHistoryReportClient
        rows={(data ?? []) as unknown as Parameters<typeof PaymentHistoryReportClient>[0]['rows']}
        from={from}
        to={to}
        method={method}
      />
    </div>
  )
}
