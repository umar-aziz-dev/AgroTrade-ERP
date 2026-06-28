import { createClient } from '@/lib/supabase/server'
import StockReportClient from './StockReportClient'

export default async function StockReportPage() {
  const supabase = await createClient()

  const [productsRes, avgCostRes] = await Promise.all([
    supabase
      .from('products')
      .select('id, name, unit, current_stock, minimum_stock_level, default_purchase_price, default_sale_price, companies(name)')
      .eq('is_active', true)
      .order('name'),

    // Weighted average cost per product across all non-voided purchases
    supabase
      .from('purchase_items')
      .select('product_id, quantity, line_total, purchases!inner(is_voided)')
      .eq('purchases.is_voided', false),
  ])

  if (productsRes.error) throw productsRes.error
  if (avgCostRes.error)  throw avgCostRes.error

  // Aggregate into a map: product_id → weighted avg cost
  const costMap: Record<string, number> = {}
  const sumQty:   Record<string, number> = {}
  const sumTotal: Record<string, number> = {}

  for (const row of avgCostRes.data ?? []) {
    const pid = row.product_id
    sumQty[pid]   = (sumQty[pid]   ?? 0) + Number(row.quantity)
    sumTotal[pid] = (sumTotal[pid] ?? 0) + Number(row.line_total)
  }
  for (const pid of Object.keys(sumQty)) {
    costMap[pid] = sumQty[pid] > 0 ? sumTotal[pid] / sumQty[pid] : 0
  }

  const rows = (productsRes.data ?? []).map((r) => ({
    ...r,
    avg_cost: costMap[r.id] ?? null,
  }))

  return <StockReportClient rows={rows as unknown as Parameters<typeof StockReportClient>[0]['rows']} />
}
