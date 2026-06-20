import { createClient } from '@/lib/supabase/server'
import NewPurchaseClient from './NewPurchaseClient'
import type { BankAccount, Company, Party, Product } from '@/lib/types'

export default async function NewPurchasePage() {
  const supabase = await createClient()

  const [suppliersRes, companiesRes, productsRes, bankRes] = await Promise.all([
    supabase
      .from('parties')
      .select('*')
      .in('type', ['supplier', 'both'])
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('companies')
      .select('*')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('bank_accounts')
      .select('*')
      .eq('is_active', true)
      .order('bank_name'),
  ])

  if (suppliersRes.error)  throw suppliersRes.error
  if (companiesRes.error)  throw companiesRes.error
  if (productsRes.error)   throw productsRes.error
  if (bankRes.error)       throw bankRes.error

  return (
    <NewPurchaseClient
      suppliers={(suppliersRes.data as Party[]) ?? []}
      companies={(companiesRes.data as Company[]) ?? []}
      products={(productsRes.data as Product[]) ?? []}
      bankAccounts={(bankRes.data as BankAccount[]) ?? []}
    />
  )
}
