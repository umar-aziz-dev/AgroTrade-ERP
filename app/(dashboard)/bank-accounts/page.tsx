import { createClient } from '@/lib/supabase/server'
import BankAccountsClient from './BankAccountsClient'
import type { BankAccount } from '@/lib/types'

export default async function BankAccountsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('bank_accounts')
    .select('*')
    .order('created_at')

  if (error) throw error

  return <BankAccountsClient accounts={(data as BankAccount[]) ?? []} />
}
