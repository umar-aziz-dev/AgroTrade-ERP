import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PurchaseDetailClient from './PurchaseDetailClient'
import type { PurchaseDetail } from '@/lib/types'

export default async function PurchaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('purchases')
    .select(`
      *,
      parties ( name ),
      companies ( name ),
      bank_accounts ( bank_name, account_title ),
      purchase_items (
        *,
        products ( name, unit )
      )
    `)
    .eq('id', id)
    .single()

  if (error || !data) notFound()

  return <PurchaseDetailClient purchase={data as PurchaseDetail} />
}
