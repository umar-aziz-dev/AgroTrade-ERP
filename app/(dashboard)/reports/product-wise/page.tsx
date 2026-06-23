import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import DateRangeFilter from '@/components/DateRangeFilter'
import ProductWiseReportClient from './ProductWiseReportClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

export default async function ProductWiseReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from   = params.from ?? firstOfMonth()
  const to     = params.to   ?? todayStr()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_top_products_by_sales', {
    from_date: from,
    to_date:   to,
    limit_n:   100,
  })
  if (error) throw error

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a href="/reports" className="text-sm text-gray-500 hover:text-gray-700">← Reports</a>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">Product-Wise Report</h1>
        </div>
      </div>
      <div className="mb-4">
        <Suspense><DateRangeFilter from={from} to={to} /></Suspense>
      </div>
      <ProductWiseReportClient rows={(data ?? []) as Parameters<typeof ProductWiseReportClient>[0]['rows']} from={from} to={to} />
    </div>
  )
}
