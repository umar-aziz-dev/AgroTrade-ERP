import { createClient } from '@/lib/supabase/server'
import StockReportClient from './StockReportClient'

export default async function StockReportPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select('id, name, unit, current_stock, minimum_stock_level, default_purchase_price, default_sale_price, companies(name)')
    .eq('is_active', true)
    .order('name')

  if (error) throw error
  return <StockReportClient rows={(data ?? []) as unknown as Parameters<typeof StockReportClient>[0]['rows']} />
}
