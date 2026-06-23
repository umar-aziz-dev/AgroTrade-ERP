'use client'

import ReportShell from '@/components/ReportShell'

type Row = { product_id: string; product_name: string; total_qty: number; total_revenue: number }
type Props = { rows: Row[]; from: string; to: string }

const fmt = (n: number) => `Rs. ${Number(n).toLocaleString()}`

const columns = [
  { header: '#',            dataKey: 'idx' },
  { header: 'Product',      dataKey: 'product_name' },
  { header: 'Qty Sold',     dataKey: 'total_qty',     type: 'number' as const },
  { header: 'Revenue',      dataKey: 'total_revenue', type: 'number' as const },
]

export default function ProductWiseReportClient({ rows, from, to }: Props) {
  const exportRows = rows.map((r, i) => ({
    idx:           i + 1,
    product_name:  r.product_name,
    total_qty:     Number(r.total_qty),
    total_revenue: Number(r.total_revenue),
  }))

  const grandRevenue = exportRows.reduce((s, r) => s + r.total_revenue, 0)
  const grandQty     = exportRows.reduce((s, r) => s + r.total_qty,     0)

  return (
    <ReportShell title="Product-Wise Report" dateRange={{ from, to }} columns={columns} rows={exportRows}>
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
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No sales in this period.</td></tr>
            )}
            {exportRows.map((r) => (
              <tr key={r.product_name} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400">{r.idx}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{r.product_name}</td>
                <td className="px-4 py-3 text-right text-gray-700">{r.total_qty.toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-green-700">{fmt(r.total_revenue)}</td>
              </tr>
            ))}
          </tbody>
          {exportRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={2} className="px-4 py-3 text-right text-gray-700">Total ({exportRows.length} products)</td>
                <td className="px-4 py-3 text-right text-gray-700">{grandQty.toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-green-700">{fmt(grandRevenue)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ReportShell>
  )
}
