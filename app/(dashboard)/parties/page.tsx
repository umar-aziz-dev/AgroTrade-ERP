import { createClient } from '@/lib/supabase/server'
import PartiesClient from './PartiesClient'
import type { Company, Party } from '@/lib/types'

export default async function PartiesPage() {
  const supabase = await createClient()

  const [partiesRes, companiesRes] = await Promise.all([
    supabase.from('parties').select('*, companies(name)').order('name'),
    supabase.from('companies').select('*').eq('is_active', true).order('name'),
  ])

  if (partiesRes.error)   throw partiesRes.error
  if (companiesRes.error) throw companiesRes.error

  return (
    <PartiesClient
      parties={(partiesRes.data as (Party & { companies: { name: string } | null })[]) ?? []}
      companies={(companiesRes.data as Company[]) ?? []}
    />
  )
}
