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

export default async function PaymentsAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from = params.from ?? firstOfMonth()
  const to   = params.to   ?? todayStr()

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('payments')
    .select('id, payment_date, amount, direction, method, notes, parties(name, id)')
    .gte('payment_date', from)
    .lte('payment_date', to)
    .order('payment_date', { ascending: false })

  if (error) throw error

  type PaymentRow = {
    id: string
    payment_date: string
    amount: number
    direction: 'in' | 'out'
    method: 'cash' | 'bank'
    notes: string | null
    parties: { name: string; id: string } | null
  }
  const rows = (data ?? []) as unknown as PaymentRow[]

  const totalIn  = rows.filter((r) => r.direction === 'in').reduce((s, r)  => s + Number(r.amount), 0)
  const totalOut = rows.filter((r) => r.direction === 'out').reduce((s, r) => s + Number(r.amount), 0)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Payments Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">All recorded party payments in the selected period.</p>
        </div>
        <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">← Dashboard</Link>
      </div>

      <div className="mb-6">
        <Suspense>
          <DateRangeFilter from={from} to={to} />
        </Suspense>
      </div>

      {/* Summary */}
      <div className="mb-6 grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Cash Received</p>
          <p className="text-xl font-bold text-green-600">{fmt(totalIn)}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Cash Paid Out</p>
          <p className="text-xl font-bold text-red-500">{fmt(totalOut)}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Net</p>
          <p className={`text-xl font-bold ${totalIn - totalOut >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {fmt(Math.abs(totalIn - totalOut))}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Party</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Method</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Direction</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Amount</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No payments in this period.</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{r.payment_date}</td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  {r.parties ? (
                    <Link href={`/parties/${r.parties.id}/ledger`} className="text-blue-600 hover:underline">
                      {r.parties.name}
                    </Link>
                  ) : '—'}
                </td>
                <td className="px-4 py-3 capitalize text-gray-600">{r.method}</td>
                <td className="px-4 py-3">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${
                    r.direction === 'in'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {r.direction === 'in' ? 'Received' : 'Paid Out'}
                  </span>
                </td>
                <td className={`px-4 py-3 text-right font-medium ${r.direction === 'in' ? 'text-green-600' : 'text-red-500'}`}>
                  {fmt(Number(r.amount))}
                </td>
                <td className="px-4 py-3 text-gray-500">{r.notes ?? '—'}</td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={4} className="px-4 py-3 text-right text-gray-700">Total</td>
                <td className="px-4 py-3 text-right text-gray-900">
                  {fmt(totalIn + totalOut)}
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
