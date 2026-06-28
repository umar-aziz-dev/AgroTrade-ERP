import { createClient } from '@/lib/supabase/server'
import NewSaleClient from './NewSaleClient'
import type { BankAccount, Company, Party, Product } from '@/lib/types'

export default async function NewSalePage() {
  const supabase = await createClient()

  const [customersRes, productsRes, bankRes, companiesRes] = await Promise.all([
    supabase.from('parties').select('*').eq('is_active', true).order('name'),
    supabase.from('products').select('*').eq('is_active', true).order('name'),
    supabase.from('bank_accounts').select('*').eq('is_active', true).order('bank_name'),
    supabase.from('companies').select('id, name').eq('is_active', true).order('name'),
  ])

  if (customersRes.error)  throw customersRes.error
  if (productsRes.error)   throw productsRes.error
  if (bankRes.error)       throw bankRes.error
  if (companiesRes.error)  throw companiesRes.error

  return (
    <NewSaleClient
      customers={(customersRes.data as Party[]) ?? []}
      products={(productsRes.data as Product[]) ?? []}
      bankAccounts={(bankRes.data as BankAccount[]) ?? []}
      companies={(companiesRes.data as Pick<Company, 'id' | 'name'>[]) ?? []}
    />
  )
}
