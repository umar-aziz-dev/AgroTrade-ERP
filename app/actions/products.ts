'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type ProductFormState = { error?: string } | undefined

export async function createProduct(
  _prev: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const name = (formData.get('name') as string).trim()
  const source_type = formData.get('source_type') as string
  const unit = (formData.get('unit') as string).trim()
  const default_purchase_price = parseFloat(formData.get('default_purchase_price') as string)
  const default_sale_price = parseFloat(formData.get('default_sale_price') as string)
  const opening_stock = parseFloat(formData.get('opening_stock') as string)

  if (!name) return { error: 'Product name is required.' }
  if (!['company', 'dealer'].includes(source_type)) return { error: 'Source type is required.' }
  if (!unit) return { error: 'Unit is required.' }
  if (isNaN(default_purchase_price) || default_purchase_price < 0) return { error: 'Purchase price must be 0 or greater.' }
  if (isNaN(default_sale_price) || default_sale_price < 0) return { error: 'Sale price must be 0 or greater.' }
  if (isNaN(opening_stock) || opening_stock < 0) return { error: 'Opening stock must be 0 or greater.' }

  const company_id = source_type === 'company' ? (formData.get('company_id') as string) : null
  const dealer_party_id = source_type === 'dealer' ? (formData.get('dealer_party_id') as string) : null

  if (source_type === 'company' && !company_id) return { error: 'Please select a company.' }
  if (source_type === 'dealer' && !dealer_party_id) return { error: 'Please select a dealer.' }

  const supabase = await createClient()
  const { error } = await supabase.from('products').insert({
    name,
    source_type,
    company_id,
    dealer_party_id,
    unit,
    default_purchase_price,
    default_sale_price,
    current_stock: opening_stock,
  })

  if (error) return { error: error.message }
  revalidatePath('/products')
}

export async function updateProduct(
  _prev: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const id = formData.get('id') as string
  const name = (formData.get('name') as string).trim()
  const source_type = formData.get('source_type') as string
  const unit = (formData.get('unit') as string).trim()
  const default_purchase_price = parseFloat(formData.get('default_purchase_price') as string)
  const default_sale_price = parseFloat(formData.get('default_sale_price') as string)

  if (!name) return { error: 'Product name is required.' }
  if (!unit) return { error: 'Unit is required.' }
  if (isNaN(default_purchase_price) || default_purchase_price < 0) return { error: 'Purchase price must be 0 or greater.' }
  if (isNaN(default_sale_price) || default_sale_price < 0) return { error: 'Sale price must be 0 or greater.' }

  const company_id = source_type === 'company' ? (formData.get('company_id') as string) : null
  const dealer_party_id = source_type === 'dealer' ? (formData.get('dealer_party_id') as string) : null

  if (source_type === 'company' && !company_id) return { error: 'Please select a company.' }
  if (source_type === 'dealer' && !dealer_party_id) return { error: 'Please select a dealer.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('products')
    .update({
      name,
      source_type,
      company_id,
      dealer_party_id,
      unit,
      default_purchase_price,
      default_sale_price,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/products')
}

export async function deactivateProduct(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  // Future stories will check purchase/sale history here; no-op for now.
  const { error } = await supabase
    .from('products')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/products')
  return {}
}

export async function reactivateProduct(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('products')
    .update({ is_active: true, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/products')
  return {}
}

export type CreateStockAdjustmentInput = {
  adjustment_date: string
  product_id: string
  quantity_change: number
  reason: string
}

export async function createStockAdjustment(
  input: CreateStockAdjustmentInput
): Promise<{ id?: string; error?: string }> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('create_stock_adjustment', {
    p_adjustment_date: input.adjustment_date,
    p_product_id:      input.product_id,
    p_quantity_change: input.quantity_change,
    p_reason:          input.reason,
  })

  if (error) return { error: error.message }
  revalidatePath('/products')
  return { id: data as string }
}

