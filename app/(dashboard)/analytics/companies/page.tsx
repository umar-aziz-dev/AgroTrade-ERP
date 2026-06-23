import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import Link from 'next/link'
import DateRangeFilter from '@/components/DateRangeFilter'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

const fmt = (n: number) => `Rs. ${Number(n).toLocaleString(undefined, { minimumFractionDigits: 0 })}`

export default async function CompaniesAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from = params.from ?? firstOfMonth()
  const to   = params.to   ?? todayStr()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_company_analytics', {
    from_date: from,
    to_date: to,
  })
  if (error) throw error

  const rows = (data ?? []) as {
    company_id: string
    company_name: string
    total_purchases: number
    total_sales: number
  }[]

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Companies Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Purchases and sales by company in the selected period.</p>
        </div>
        <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">← Dashboard</Link>
      </div>

      <div className="mb-6">
        <Suspense>
          <DateRangeFilter from={from} to={to} />
        </Suspense>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Company</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Purchases</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Sales Revenue</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Net (Sales − Purchases)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No data for this period.</td></tr>
            )}
            {rows.map((r) => {
              const net = Number(r.total_sales) - Number(r.total_purchases)
              return (
                <tr key={r.company_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <Link href={`/companies/${r.company_id}/ledger`} className="text-blue-600 hover:underline">
                      {r.company_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right text-red-600">{fmt(Number(r.total_purchases))}</td>
                  <td className="px-4 py-3 text-right text-green-600">{fmt(Number(r.total_sales))}</td>
                  <td className={`px-4 py-3 text-right font-medium ${net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {fmt(Math.abs(net))} {net >= 0 ? '▲' : '▼'}
                  </td>
                </tr>
              )
            })}
          </tbody>
          {rows.length > 0 && (() => {
            const totPurch = rows.reduce((s, r) => s + Number(r.total_purchases), 0)
            const totSales = rows.reduce((s, r) => s + Number(r.total_sales), 0)
            const totNet   = totSales - totPurch
            return (
              <tfoot>
                <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                  <td className="px-4 py-3 text-gray-700">Total</td>
                  <td className="px-4 py-3 text-right text-red-600">{fmt(totPurch)}</td>
                  <td className="px-4 py-3 text-right text-green-600">{fmt(totSales)}</td>
                  <td className={`px-4 py-3 text-right ${totNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {fmt(Math.abs(totNet))} {totNet >= 0 ? '▲' : '▼'}
                  </td>
                </tr>
              </tfoot>
            )
          })()}
        </table>
      </div>
    </div>
  )
}
