import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCompanyLedger } from '@/lib/utils/ledger'
import CompanyLedgerClient from './CompanyLedgerClient'
import type { Company } from '@/lib/types'

export default async function CompanyLedgerPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: company, error } = await supabase
    .from('companies')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !company) notFound()

  const rows = await getCompanyLedger(id)

  return <CompanyLedgerClient company={company as Company} rows={rows} />
}
