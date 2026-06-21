import { createClient } from '@/lib/supabase/server'
import NewSaleReturnClient from './NewSaleReturnClient'

export default async function NewSaleReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ sale_id?: string }>
}) {
  const params = await searchParams
  const saleId = params.sale_id

  const supabase = await createClient()

  // Fetch active products
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('name')

  // Fetch active parties (customers)
  const { data: customers } = await supabase
    .from('parties')
    .select('*')
    .eq('is_active', true)
    .in('type', ['customer', 'both'])
    .order('name')

  // If sale_id is provided, fetch the sale details to pre-fill
  let originalSale = null
  if (saleId) {
    const { data: saleData } = await supabase
      .from('sales')
      .select(`
        *,
        parties (id, name),
        sale_items (
          id,
          product_id,
          quantity,
          unit_price,
          line_total,
          products (id, name, unit)
        )
      `)
      .eq('id', saleId)
      .single()

    originalSale = saleData
  }

  return (
    <NewSaleReturnClient
      customers={customers || []}
      products={products || []}
      originalSale={originalSale}
    />
  )
}
