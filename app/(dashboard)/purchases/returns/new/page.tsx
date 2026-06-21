import { createClient } from '@/lib/supabase/server'
import NewPurchaseReturnClient from './NewPurchaseReturnClient'

export default async function NewPurchaseReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ purchase_id?: string }>
}) {
  const params = await searchParams
  const purchaseId = params.purchase_id

  const supabase = await createClient()

  // Fetch active products
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('name')

  // Fetch active parties (suppliers)
  const { data: suppliers } = await supabase
    .from('parties')
    .select('*')
    .eq('is_active', true)
    .in('type', ['supplier', 'both'])
    .order('name')

  // Fetch active companies
  const { data: companies } = await supabase
    .from('companies')
    .select('*')
    .eq('is_active', true)
    .order('name')

  // If purchase_id is provided, fetch the purchase details to pre-fill
  let originalPurchase = null
  if (purchaseId) {
    const { data: purchaseData } = await supabase
      .from('purchases')
      .select(`
        *,
        parties (id, name),
        companies (id, name),
        purchase_items (
          id,
          product_id,
          quantity,
          unit_price,
          line_total,
          products (id, name, unit)
        )
      `)
      .eq('id', purchaseId)
      .single()

    originalPurchase = purchaseData
  }

  return (
    <NewPurchaseReturnClient
      suppliers={suppliers || []}
      companies={companies || []}
      products={products || []}
      originalPurchase={originalPurchase}
    />
  )
}
