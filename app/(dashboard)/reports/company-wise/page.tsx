import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import DateRangeFilter from '@/components/DateRangeFilter'
import CompanyWiseReportClient from './CompanyWiseReportClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

export default async function CompanyWiseReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from   = params.from ?? firstOfMonth()
  const to     = params.to   ?? todayStr()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_company_analytics', { from_date: from, to_date: to })
  if (error) throw error

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a href="/reports" className="text-sm text-gray-500 hover:text-gray-700">← Reports</a>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">Company-Wise Report</h1>
        </div>
      </div>
      <div className="mb-4">
        <Suspense><DateRangeFilter from={from} to={to} /></Suspense>
      </div>
      <CompanyWiseReportClient rows={(data ?? []) as Parameters<typeof CompanyWiseReportClient>[0]['rows']} from={from} to={to} />
    </div>
  )
}
