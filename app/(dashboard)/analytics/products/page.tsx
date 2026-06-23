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

export default async function ProductsAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from = params.from ?? firstOfMonth()
  const to   = params.to   ?? todayStr()

  const supabase = await createClient()

  const [topSalesRes, allProductsRes] = await Promise.all([
    supabase.rpc('get_top_products_by_sales', { from_date: from, to_date: to, limit_n: 50 }),
    supabase
      .from('products')
      .select('id, name, unit, current_stock, minimum_stock_level, default_sale_price')
      .eq('is_active', true)
      .order('name'),
  ])

  if (topSalesRes.error) throw topSalesRes.error
  if (allProductsRes.error) throw allProductsRes.error

  const salesMap: Record<string, { total_qty: number; total_revenue: number }> = {}
  for (const r of topSalesRes.data ?? []) {
    salesMap[r.product_id] = {
      total_qty:     Number(r.total_qty),
      total_revenue: Number(r.total_revenue),
    }
  }

  const rows = (allProductsRes.data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    unit: p.unit,
    current_stock: Number(p.current_stock),
    minimum_stock_level: p.minimum_stock_level !== null ? Number(p.minimum_stock_level) : null,
    default_sale_price: Number(p.default_sale_price),
    ...(salesMap[p.id] ?? { total_qty: 0, total_revenue: 0 }),
  }))
  .sort((a, b) => b.total_revenue - a.total_revenue)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Products Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Sales performance and current stock for all products.</p>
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Product</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Sold (Qty)</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Revenue</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Stock</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Min Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No products found.</td></tr>
            )}
            {rows.map((r, i) => {
              const lowStock = r.minimum_stock_level !== null && r.current_stock <= r.minimum_stock_level
              return (
                <tr key={r.id} className={`hover:bg-gray-50 ${lowStock ? 'bg-red-50' : ''}`}>
                  <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {r.name}
                    {lowStock && (
                      <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-600">Low Stock</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">
                    {r.total_qty > 0 ? `${r.total_qty.toLocaleString()} ${r.unit}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-green-600">
                    {r.total_revenue > 0 ? fmt(r.total_revenue) : '—'}
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${lowStock ? 'text-red-600' : 'text-gray-900'}`}>
                    {r.current_stock.toLocaleString()} {r.unit}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">
                    {r.minimum_stock_level !== null ? `${r.minimum_stock_level} ${r.unit}` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
