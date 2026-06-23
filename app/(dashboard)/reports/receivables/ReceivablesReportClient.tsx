'use client'

import Link from 'next/link'
import ReportShell from '@/components/ReportShell'

type Row = { party_id: string; party_name: string; balance: number; daysOutstanding: number | null }
type Props = { rows: Row[] }

const fmt = (n: number) => `Rs. ${n.toLocaleString()}`

const columns = [
  { header: '#',                dataKey: 'idx' },
  { header: 'Party',            dataKey: 'party_name' },
  { header: 'Receivable (Dr)',  dataKey: 'balance',          type: 'number' as const },
  { header: 'Days Outstanding', dataKey: 'daysOutstanding',  type: 'number' as const },
]

export default function ReceivablesReportClient({ rows }: Props) {
  const total = rows.reduce((s, r) => s + r.balance, 0)

  const exportRows = rows.map((r, i) => ({
    idx:             i + 1,
    party_name:      r.party_name,
    balance:         r.balance,
    daysOutstanding: r.daysOutstanding ?? 0,
  }))

  return (
    <ReportShell title="Receivables Report" columns={columns} rows={exportRows}>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Party</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Receivable (Dr)</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Days Outstanding</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No outstanding receivables.</td></tr>
            )}
            {rows.map((r, i) => {
              const days = r.daysOutstanding
              const daysColor = days === null ? 'text-gray-400'
                : days > 90 ? 'text-red-600 font-semibold'
                : days > 30 ? 'text-yellow-600'
                : 'text-gray-700'
              return (
                <tr key={r.party_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <Link href={`/parties/${r.party_id}/ledger`} className="text-blue-600 hover:underline">
                      {r.party_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-green-700">{fmt(r.balance)}</td>
                  <td className={`px-4 py-3 text-right ${daysColor}`}>
                    {days !== null ? `${days} days` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={2} className="px-4 py-3 text-right text-gray-700">Total ({rows.length} parties)</td>
                <td className="px-4 py-3 text-right text-green-700">{fmt(total)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ReportShell>
  )
}
