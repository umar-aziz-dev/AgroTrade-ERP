'use client'

import ReportShell from '@/components/ReportShell'

type Props = { totalSales: number; totalPurchases: number; from: string; to: string }

const fmt = (n: number) => `Rs. ${n.toLocaleString()}`

export default function ProfitLossReportClient({ totalSales, totalPurchases, from, to }: Props) {
  const grossProfit = totalSales - totalPurchases
  const margin      = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0

  const columns = [
    { header: 'Item',   dataKey: 'item' },
    { header: 'Amount', dataKey: 'amount', type: 'number' as const },
  ]
  const exportRows = [
    { item: 'Total Sales',     amount: totalSales },
    { item: 'Total Purchases', amount: totalPurchases },
    { item: 'Gross Profit',    amount: grossProfit },
    { item: 'Gross Margin %',  amount: Math.round(margin * 100) / 100 },
  ]

  return (
    <ReportShell title="Profit & Loss (Simplified)" dateRange={{ from, to }} columns={columns} rows={exportRows}>
      <div className="mx-auto max-w-lg space-y-3">
        <div className="rounded-lg border border-gray-200 bg-white divide-y divide-gray-100">
          <div className="flex items-center justify-between px-6 py-4">
            <span className="text-sm font-medium text-gray-600">Total Sales</span>
            <span className="text-base font-semibold text-green-700">{fmt(totalSales)}</span>
          </div>
          <div className="flex items-center justify-between px-6 py-4">
            <span className="text-sm font-medium text-gray-600">Total Purchases (Cost)</span>
            <span className="text-base font-semibold text-red-600">({fmt(totalPurchases)})</span>
          </div>
          <div className={`flex items-center justify-between px-6 py-5 ${grossProfit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
            <div>
              <span className="text-base font-bold text-gray-900">Gross {grossProfit >= 0 ? 'Profit' : 'Loss'}</span>
              <p className="text-xs text-gray-400 mt-0.5">Simplified — does not include overheads</p>
            </div>
            <span className={`text-2xl font-bold ${grossProfit >= 0 ? 'text-green-700' : 'text-red-600'}`}>
              {fmt(Math.abs(grossProfit))}
            </span>
          </div>
          <div className="flex items-center justify-between px-6 py-4">
            <span className="text-sm font-medium text-gray-600">Gross Margin</span>
            <span className={`text-sm font-semibold ${margin >= 0 ? 'text-green-700' : 'text-red-600'}`}>
              {margin.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </ReportShell>
  )
}
