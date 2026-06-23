'use client'

import ReportShell from '@/components/ReportShell'

type Day = { entry_date: string; cash_in: number; cash_out: number; net: number; closing: number }
type Props = { days: Day[]; balanceBF: number; from: string; to: string }

const fmt = (n: number) => `Rs. ${n.toLocaleString()}`

const columns = [
  { header: 'Date',            dataKey: 'entry_date' },
  { header: 'Cash In',         dataKey: 'cash_in',  type: 'number' as const },
  { header: 'Cash Out',        dataKey: 'cash_out', type: 'number' as const },
  { header: 'Net',             dataKey: 'net',      type: 'number' as const },
  { header: 'Closing Balance', dataKey: 'closing',  type: 'number' as const },
]

export default function CashFlowReportClient({ days, balanceBF, from, to }: Props) {
  const closingBalance = days.length > 0 ? days[days.length - 1].closing : balanceBF
  const totalIn  = days.reduce((s, d) => s + d.cash_in,  0)
  const totalOut = days.reduce((s, d) => s + d.cash_out, 0)

  const exportRows = days.map((d) => ({
    entry_date: d.entry_date,
    cash_in:    d.cash_in,
    cash_out:   d.cash_out,
    net:        d.net,
    closing:    d.closing,
  }))

  return (
    <ReportShell title="Cash Flow Report" dateRange={{ from, to }} columns={columns} rows={exportRows}>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Cash In</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Cash Out</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Net</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Closing Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {/* B/F row */}
            <tr className="bg-blue-50">
              <td className="px-4 py-3 font-medium text-gray-700">Opening (B/F)</td>
              <td colSpan={3} className="px-4 py-3 text-center text-gray-400">—</td>
              <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(balanceBF)}</td>
            </tr>

            {days.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No cash transactions in this period.</td></tr>
            )}
            {days.map((d) => (
              <tr key={d.entry_date} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{d.entry_date}</td>
                <td className="px-4 py-3 text-right text-green-700">{d.cash_in > 0 ? fmt(d.cash_in) : '—'}</td>
                <td className="px-4 py-3 text-right text-red-600">{d.cash_out > 0 ? fmt(d.cash_out) : '—'}</td>
                <td className={`px-4 py-3 text-right font-medium ${d.net >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {d.net >= 0 ? fmt(d.net) : `(${fmt(Math.abs(d.net))})`}
                </td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(d.closing)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
              <td className="px-4 py-3 text-gray-700">Total / Closing</td>
              <td className="px-4 py-3 text-right text-green-700">{fmt(totalIn)}</td>
              <td className="px-4 py-3 text-right text-red-600">{fmt(totalOut)}</td>
              <td className={`px-4 py-3 text-right ${totalIn - totalOut >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                {fmt(totalIn - totalOut)}
              </td>
              <td className="px-4 py-3 text-right text-gray-900">{fmt(closingBalance)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </ReportShell>
  )
}
