'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import ReportShell from '@/components/ReportShell'

type Row = {
  id: string
  payment_date: string
  amount: number
  direction: 'in' | 'out'
  method: 'cash' | 'bank'
  notes: string | null
  parties: { name: string; id: string } | null
}

type Props = { rows: Row[]; from: string; to: string; method: string }

const fmt = (n: number) => `Rs. ${Number(n).toLocaleString()}`

const columns = [
  { header: 'Date',      dataKey: 'payment_date' },
  { header: 'Party',     dataKey: 'party' },
  { header: 'Method',    dataKey: 'method' },
  { header: 'Direction', dataKey: 'direction' },
  { header: 'Amount',    dataKey: 'amount', type: 'number' as const },
  { header: 'Notes',     dataKey: 'notes' },
]

export default function PaymentHistoryReportClient({ rows, from, to, method }: Props) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()

  function setMethod(val: string) {
    const p = new URLSearchParams(searchParams.toString())
    if (val === 'all') p.delete('method')
    else p.set('method', val)
    router.push(`${pathname}?${p.toString()}`)
  }

  const typedRows = rows as unknown as Row[]
  const exportRows = typedRows.map((r) => ({
    payment_date: r.payment_date,
    party:        (r.parties as unknown as { name: string } | null)?.name ?? '—',
    method:       r.method,
    direction:    r.direction === 'in' ? 'Received' : 'Paid Out',
    amount:       Number(r.amount),
    notes:        r.notes ?? '—',
  }))

  const totalIn  = typedRows.filter((r) => r.direction === 'in').reduce((s, r)  => s + Number(r.amount), 0)
  const totalOut = typedRows.filter((r) => r.direction === 'out').reduce((s, r) => s + Number(r.amount), 0)

  return (
    <ReportShell
      title="Payment History"
      dateRange={{ from, to }}
      columns={columns}
      rows={exportRows}
      actions={
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          <option value="all">All methods</option>
          <option value="cash">Cash only</option>
          <option value="bank">Bank only</option>
        </select>
      }
    >
      {/* Summary */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Received</p>
          <p className="text-lg font-bold text-green-700">{fmt(totalIn)}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Paid Out</p>
          <p className="text-lg font-bold text-red-600">{fmt(totalOut)}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Net</p>
          <p className={`text-lg font-bold ${totalIn - totalOut >= 0 ? 'text-green-700' : 'text-red-600'}`}>
            {fmt(Math.abs(totalIn - totalOut))}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((c) => (
                <th key={c.dataKey} className={`px-4 py-3 font-medium text-gray-600 ${c.type === 'number' ? 'text-right' : 'text-left'}`}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {exportRows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No payments in this period.</td></tr>
            )}
            {exportRows.map((r, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{r.payment_date}</td>
                <td className="px-4 py-3 text-gray-900">{r.party}</td>
                <td className="px-4 py-3 capitalize text-gray-600">{r.method}</td>
                <td className="px-4 py-3">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${
                    r.direction === 'Received' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>{r.direction}</span>
                </td>
                <td className={`px-4 py-3 text-right font-medium ${r.direction === 'Received' ? 'text-green-700' : 'text-red-600'}`}>
                  {fmt(r.amount)}
                </td>
                <td className="px-4 py-3 text-gray-500">{r.notes}</td>
              </tr>
            ))}
          </tbody>
          {exportRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={5} className="px-4 py-3 text-right text-gray-700">{exportRows.length} records</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ReportShell>
  )
}
