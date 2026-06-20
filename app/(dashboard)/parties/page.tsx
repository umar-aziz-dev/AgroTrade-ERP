import { createClient } from '@/lib/supabase/server'
import PartiesClient from './PartiesClient'
import type { Party } from '@/lib/types'

export default async function PartiesPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('parties')
    .select('*')
    .order('name')

  if (error) throw error

  return <PartiesClient parties={(data as Party[]) ?? []} />
}
