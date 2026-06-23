'use client'

import ReportShell from '@/components/ReportShell'

type PurchRet = {
  id: string; return_date: string; total_amount: number; reason: string
  parties: { name: string } | null; companies: { name: string } | null
}
type SaleRet = {
  id: string; return_date: string; total_amount: number; reason: string
  parties: { name: string } | null
}
type Props = { purchaseReturns: PurchRet[]; saleReturns: SaleRet[]; from: string; to: string }

const fmt = (n: number) => `Rs. ${Number(n).toLocaleString()}`

const columns = [
  { header: 'Date',   dataKey: 'return_date' },
  { header: 'Type',   dataKey: 'type' },
  { header: 'Party',  dataKey: 'party' },
  { header: 'Reason', dataKey: 'reason' },
  { header: 'Amount', dataKey: 'total_amount', type: 'number' as const },
]

export default function ReturnRegisterClient({ purchaseReturns, saleReturns, from, to }: Props) {
  const pRows = (purchaseReturns as unknown as PurchRet[]).map((r) => ({
    return_date:  r.return_date,
    type:         'Purchase Return',
    party:        (r.parties as unknown as { name: string } | null)?.name ?? (r.companies as unknown as { name: string } | null)?.name ?? '—',
    reason:       r.reason,
    total_amount: Number(r.total_amount),
  }))

  const sRows = (saleReturns as unknown as SaleRet[]).map((r) => ({
    return_date:  r.return_date,
    type:         'Sale Return',
    party:        (r.parties as unknown as { name: string } | null)?.name ?? '—',
    reason:       r.reason,
    total_amount: Number(r.total_amount),
  }))

  const allRows = [...pRows, ...sRows].sort((a, b) => a.return_date.localeCompare(b.return_date))

  const totalPurchReturns = pRows.reduce((s, r) => s + r.total_amount, 0)
  const totalSaleReturns  = sRows.reduce((s, r) => s + r.total_amount, 0)

  return (
    <ReportShell title="Return Register" dateRange={{ from, to }} columns={columns} rows={allRows}>
      {/* Summary */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Purchase Returns</p>
          <p className="text-lg font-bold text-red-600">{fmt(totalPurchReturns)}</p>
          <p className="text-xs text-gray-500">{pRows.length} records</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Sale Returns</p>
          <p className="text-lg font-bold text-orange-600">{fmt(totalSaleReturns)}</p>
          <p className="text-xs text-gray-500">{sRows.length} records</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Total Returns</p>
          <p className="text-lg font-bold text-gray-900">{fmt(totalPurchReturns + totalSaleReturns)}</p>
          <p className="text-xs text-gray-500">{allRows.length} records</p>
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
            {allRows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No returns in this period.</td></tr>
            )}
            {allRows.map((r, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{r.return_date}</td>
                <td className="px-4 py-3">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${
                    r.type === 'Purchase Return' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                  }`}>{r.type}</span>
                </td>
                <td className="px-4 py-3 text-gray-900">{r.party}</td>
                <td className="px-4 py-3 text-gray-500">{r.reason}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(r.total_amount)}</td>
              </tr>
            ))}
          </tbody>
          {allRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={4} className="px-4 py-3 text-right text-gray-700">Total ({allRows.length} records)</td>
                <td className="px-4 py-3 text-right text-gray-900">{fmt(totalPurchReturns + totalSaleReturns)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ReportShell>
  )
}
