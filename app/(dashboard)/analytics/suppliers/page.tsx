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

export default async function SuppliersAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from = params.from ?? firstOfMonth()
  const to   = params.to   ?? todayStr()

  const supabase = await createClient()

  // Purchases from dealer/party suppliers in date range
  const { data: purchaseRows, error } = await supabase
    .from('purchases')
    .select('supplier_party_id, total_amount, parties!supplier_party_id(name)')
    .eq('is_voided', false)
    .gte('purchase_date', from)
    .lte('purchase_date', to)
    .not('supplier_party_id', 'is', null)

  if (error) throw error

  // Aggregate by supplier
  const map: Record<string, { name: string; total: number }> = {}
  for (const row of purchaseRows ?? []) {
    const id = row.supplier_party_id!
    const name = (row.parties as unknown as { name: string } | null)?.name ?? 'Unknown'
    if (!map[id]) map[id] = { name, total: 0 }
    map[id].total += Number(row.total_amount)
  }
  const rows = Object.entries(map)
    .map(([id, { name, total }]) => ({ id, name, total }))
    .sort((a, b) => b.total - a.total)

  const grandTotal = rows.reduce((s, r) => s + r.total, 0)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Suppliers Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Purchase totals by supplier in the selected period.</p>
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Supplier</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Total Purchased</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">% of Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No data for this period.</td></tr>
            )}
            {rows.map((r, i) => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  <Link href={`/parties/${r.id}/ledger`} className="text-blue-600 hover:underline">
                    {r.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right text-red-600">{fmt(r.total)}</td>
                <td className="px-4 py-3 text-right text-gray-500">
                  {grandTotal > 0 ? `${((r.total / grandTotal) * 100).toFixed(1)}%` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={2} className="px-4 py-3 text-gray-700">Total</td>
                <td className="px-4 py-3 text-right text-red-600">{fmt(grandTotal)}</td>
                <td className="px-4 py-3 text-right text-gray-500">100%</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
