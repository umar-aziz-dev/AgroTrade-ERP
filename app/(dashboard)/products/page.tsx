import { createClient } from '@/lib/supabase/server'
import ProductsClient from './ProductsClient'
import type { Company, Party, Product } from '@/lib/types'

export default async function ProductsPage() {
  const supabase = await createClient()

  const [productsRes, companiesRes, dealersRes] = await Promise.all([
    supabase
      .from('products')
      .select(`
        *,
        companies ( name ),
        parties ( name )
      `)
      .order('name'),
    supabase.from('companies').select('*').order('name'),
    supabase.from('parties').select('*').in('type', ['supplier', 'both']).order('name'),
  ])

  if (productsRes.error) throw productsRes.error
  if (companiesRes.error) throw companiesRes.error
  if (dealersRes.error) throw dealersRes.error

  // Flatten joined names for the client
  const products = (productsRes.data ?? []).map((p: any) => ({
    ...p,
    company_name: p.companies?.name ?? null,
    dealer_name: p.parties?.name ?? null,
    companies: undefined,
    parties: undefined,
  }))

  return (
    <ProductsClient
      products={products}
      companies={(companiesRes.data as Company[]) ?? []}
      dealers={(dealersRes.data as Party[]) ?? []}
    />
  )
}
