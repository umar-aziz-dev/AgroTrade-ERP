import { createClient } from '@/lib/supabase/server'
import ProductsClient from './ProductsClient'
import type { Company, Party, Product, ProductCategory } from '@/lib/types'

export default async function ProductsPage() {
  const supabase = await createClient()

  const [productsRes, companiesRes, dealersRes, categoriesRes] = await Promise.all([
    supabase
      .from('products')
      .select(`
        *,
        product_categories ( name ),
        companies ( name ),
        parties ( name )
      `)
      .order('name'),
    supabase.from('companies').select('*').order('name'),
    supabase.from('parties').select('*').in('type', ['supplier', 'both']).order('name'),
    supabase.from('product_categories').select('*').eq('is_active', true).order('name'),
  ])

  if (productsRes.error) throw productsRes.error
  if (companiesRes.error) throw companiesRes.error
  if (dealersRes.error) throw dealersRes.error
  if (categoriesRes.error) throw categoriesRes.error

  // Flatten joined names for the client
  const products = (productsRes.data ?? []).map((p: any) => ({
    ...p,
    category_name: p.product_categories?.name ?? null,
    company_name: p.companies?.name ?? null,
    dealer_name: p.parties?.name ?? null,
    product_categories: undefined,
    companies: undefined,
    parties: undefined,
  }))

  return (
    <ProductsClient
      products={products}
      companies={(companiesRes.data as Company[]) ?? []}
      dealers={(dealersRes.data as Party[]) ?? []}
      categories={(categoriesRes.data as ProductCategory[]) ?? []}
    />
  )
}
