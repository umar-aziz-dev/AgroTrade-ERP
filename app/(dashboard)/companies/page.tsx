import { createClient } from '@/lib/supabase/server'
import CompaniesClient from './CompaniesClient'
import type { Company } from '@/lib/types'

export default async function CompaniesPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .order('name')

  if (error) throw error

  return <CompaniesClient companies={(data as Company[]) ?? []} />
}
