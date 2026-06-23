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

export default async function CustomersAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from = params.from ?? firstOfMonth()
  const to   = params.to   ?? todayStr()

  const supabase = await createClient()

  const [salesRes, balancesRes] = await Promise.all([
    supabase
      .from('sales')
      .select('customer_party_id, total_amount, amount_received, parties!customer_party_id(name, id)')
      .eq('is_voided', false)
      .gte('sale_date', from)
      .lte('sale_date', to),
    supabase.from('party_current_balances').select('party_id, current_balance'),
  ])

  if (salesRes.error) throw salesRes.error

  // Aggregate by customer
  const map: Record<string, { name: string; total_sales: number; amount_received: number }> = {}
  for (const row of salesRes.data ?? []) {
    const id = row.customer_party_id
    const name = (row.parties as unknown as { name: string } | null)?.name ?? 'Unknown'
    if (!map[id]) map[id] = { name, total_sales: 0, amount_received: 0 }
    map[id].total_sales     += Number(row.total_amount)
    map[id].amount_received += Number(row.amount_received)
  }

  const balanceMap: Record<string, number> = {}
  for (const r of balancesRes.data ?? []) {
    balanceMap[r.party_id] = Number(r.current_balance)
  }

  const rows = Object.entries(map)
    .map(([id, v]) => ({ id, ...v, outstanding: balanceMap[id] ?? 0 }))
    .sort((a, b) => b.total_sales - a.total_sales)

  const grandTotal = rows.reduce((s, r) => s + r.total_sales, 0)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Customers Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Sales by customer in the selected period.</p>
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Customer</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Total Sales</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Received</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Current Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No data for this period.</td></tr>
            )}
            {rows.map((r, i) => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  <Link href={`/parties/${r.id}/ledger`} className="text-blue-600 hover:underline">
                    {r.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right text-green-600">{fmt(r.total_sales)}</td>
                <td className="px-4 py-3 text-right text-gray-700">{fmt(r.amount_received)}</td>
                <td className={`px-4 py-3 text-right font-medium ${r.outstanding > 0 ? 'text-green-600' : r.outstanding < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                  {r.outstanding === 0 ? '—' : fmt(Math.abs(r.outstanding))}
                  {r.outstanding > 0 ? ' Dr' : r.outstanding < 0 ? ' Cr' : ''}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={2} className="px-4 py-3 text-gray-700">Total</td>
                <td className="px-4 py-3 text-right text-green-600">{fmt(grandTotal)}</td>
                <td className="px-4 py-3 text-right text-gray-700">
                  {fmt(rows.reduce((s, r) => s + r.amount_received, 0))}
                </td>
                <td className="px-4 py-3 text-right text-gray-500">—</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
