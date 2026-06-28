'use client'

import ReportShell from '@/components/ReportShell'

type Row = {
  id: string
  name: string
  unit: string
  current_stock: number
  minimum_stock_level: number | null
  default_purchase_price: number
  default_sale_price: number
  avg_cost: number | null
  companies: { name: string } | null
}

type Props = { rows: Row[] }

const fmt  = (n: number) => `Rs. ${Number(n).toLocaleString()}`
const fmtQ = (n: number, unit: string) => `${Number(n).toLocaleString()} ${unit}`

const columns = [
  { header: 'Product',        dataKey: 'name' },
  { header: 'Company',        dataKey: 'company' },
  { header: 'Unit',           dataKey: 'unit' },
  { header: 'Stock Qty',      dataKey: 'current_stock',       type: 'number' as const },
  { header: 'Min Stock',      dataKey: 'minimum_stock_level', type: 'number' as const },
  { header: 'Avg Cost',       dataKey: 'avg_cost',            type: 'number' as const },
  { header: 'Sale Price',     dataKey: 'default_sale_price',  type: 'number' as const },
  { header: 'Stock Value',    dataKey: 'stock_value',         type: 'number' as const },
]

export default function StockReportClient({ rows }: Props) {
  const exportRows = rows.map((r) => {
    const avgCost   = r.avg_cost !== null ? Number(r.avg_cost) : Number(r.default_purchase_price)
    const stockVal  = Number(r.current_stock) * avgCost
    return {
      name:                   r.name,
      company:                (r.companies as unknown as { name: string } | null)?.name ?? '—',
      unit:                   r.unit,
      current_stock:          Number(r.current_stock),
      minimum_stock_level:    r.minimum_stock_level !== null ? Number(r.minimum_stock_level) : '',
      avg_cost:               avgCost,
      default_sale_price:     Number(r.default_sale_price),
      stock_value:            stockVal,
    }
  })

  const totalValue    = exportRows.reduce((s, r) => s + (Number(r.stock_value) || 0), 0)
  const lowStockCount = rows.filter(
    (r) => r.minimum_stock_level !== null && Number(r.current_stock) <= Number(r.minimum_stock_level)
  ).length

  return (
    <ReportShell title="Stock Report" columns={columns} rows={exportRows}>
      {lowStockCount > 0 && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {lowStockCount} product{lowStockCount > 1 ? 's' : ''} at or below minimum stock level.
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((c) => (
                <th key={c.dataKey}
                  className={`px-4 py-3 font-medium text-gray-600 ${c.type === 'number' ? 'text-right' : 'text-left'}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No products found.</td></tr>
            )}
            {rows.map((r) => {
              const lowStock  = r.minimum_stock_level !== null && Number(r.current_stock) <= Number(r.minimum_stock_level)
              const avgCost   = r.avg_cost !== null ? Number(r.avg_cost) : Number(r.default_purchase_price)
              const stockVal  = Number(r.current_stock) * avgCost
              const isDefault = r.avg_cost === null
              return (
                <tr key={r.id} className={`hover:bg-gray-50 ${lowStock ? 'bg-red-50' : ''}`}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {r.name}
                    {lowStock && <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-600">Low</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {(r.companies as unknown as { name: string } | null)?.name ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{r.unit}</td>
                  <td className={`px-4 py-3 text-right font-medium ${lowStock ? 'text-red-600' : 'text-gray-900'}`}>
                    {fmtQ(Number(r.current_stock), r.unit)}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">
                    {r.minimum_stock_level !== null ? fmtQ(Number(r.minimum_stock_level), r.unit) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">
                    {fmt(avgCost)}
                    {isDefault && <span className="ml-1 text-xs text-gray-400">(default)</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{fmt(Number(r.default_sale_price))}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(stockVal)}</td>
                </tr>
              )
            })}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={7} className="px-4 py-3 text-right text-gray-700">Total Stock Value ({rows.length} products)</td>
                <td className="px-4 py-3 text-right text-gray-900">{fmt(totalValue)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ReportShell>
  )
}
