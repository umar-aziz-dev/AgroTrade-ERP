import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import StockAdjustmentClient from './StockAdjustmentClient' // Client component for stock adjustment form

export default async function StockAdjustmentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const supabase = await createClient()

  // Fetch product
  const { data: product } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single()

  if (!product) {
    notFound()
  }

  return <StockAdjustmentClient product={product} />
}
