import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import SaleDetailClient from './SaleDetailClient'
import type { SaleDetail } from '@/lib/types'

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('sales')
    .select(`
      *,
      parties(name),
      bank_accounts(bank_name, account_title),
      sale_items(*, products(name, unit))
    `)
    .eq('id', id)
    .single()

  if (error || !data) notFound()

  return <SaleDetailClient sale={data as SaleDetail} />
}
