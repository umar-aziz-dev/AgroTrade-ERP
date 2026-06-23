'use client'

import ReportShell from '@/components/ReportShell'

type Row = { company_id: string; company_name: string; total_purchases: number; total_sales: number }
type Props = { rows: Row[]; from: string; to: string }

const fmt = (n: number) => `Rs. ${Number(n).toLocaleString()}`

const columns = [
  { header: 'Company',              dataKey: 'company_name' },
  { header: 'Purchases',            dataKey: 'total_purchases', type: 'number' as const },
  { header: 'Sales Revenue',        dataKey: 'total_sales',     type: 'number' as const },
  { header: 'Net (Sales−Purchases)',dataKey: 'net',             type: 'number' as const },
]

export default function CompanyWiseReportClient({ rows, from, to }: Props) {
  const exportRows = rows.map((r) => ({
    company_name:    r.company_name,
    total_purchases: Number(r.total_purchases),
    total_sales:     Number(r.total_sales),
    net:             Number(r.total_sales) - Number(r.total_purchases),
  }))

  const totPurch = exportRows.reduce((s, r) => s + r.total_purchases, 0)
  const totSales = exportRows.reduce((s, r) => s + r.total_sales,     0)
  const totNet   = totSales - totPurch

  return (
    <ReportShell title="Company-Wise Report" dateRange={{ from, to }} columns={columns} rows={exportRows}>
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
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No data for this period.</td></tr>
            )}
            {exportRows.map((r, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{r.company_name}</td>
                <td className="px-4 py-3 text-right text-red-600">{fmt(r.total_purchases)}</td>
                <td className="px-4 py-3 text-right text-green-700">{fmt(r.total_sales)}</td>
                <td className={`px-4 py-3 text-right font-medium ${r.net >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {fmt(Math.abs(r.net))} {r.net >= 0 ? '▲' : '▼'}
                </td>
              </tr>
            ))}
          </tbody>
          {exportRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td className="px-4 py-3 text-gray-700">Total</td>
                <td className="px-4 py-3 text-right text-red-600">{fmt(totPurch)}</td>
                <td className="px-4 py-3 text-right text-green-700">{fmt(totSales)}</td>
                <td className={`px-4 py-3 text-right ${totNet >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {fmt(Math.abs(totNet))} {totNet >= 0 ? '▲' : '▼'}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ReportShell>
  )
}
