import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PurchaseDetailClient from './PurchaseDetailClient'
import type { BankAccount, PurchaseDetail } from '@/lib/types'

export default async function PurchaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data, error }, { data: bankData }] = await Promise.all([
    supabase
      .from('purchases')
      .select(`*, parties(name), companies(name), bank_accounts(bank_name, account_title), purchase_items(*, products(name, unit))`)
      .eq('id', id)
      .single(),
    supabase.from('bank_accounts').select('*').eq('is_active', true).order('bank_name'),
  ])

  if (error || !data) notFound()

  return (
    <PurchaseDetailClient
      purchase={data as PurchaseDetail}
      bankAccounts={(bankData as BankAccount[]) ?? []}
    />
  )
}
