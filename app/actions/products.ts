'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type ProductFormState = { error?: string } | undefined

async function resolveCategoryId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  categoryId: string | null,
  newCategoryName: string,
): Promise<{ id: string | null; error?: string }> {
  if (newCategoryName) {
    const { data, error } = await supabase
      .from('product_categories')
      .upsert({ name: newCategoryName }, { onConflict: 'name' })
      .select('id')
      .single()

    if (error) return { id: null, error: error.message }
    return { id: data.id as string }
  }

  return { id: categoryId || null }
}

async function resolvePhaseId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  phaseId: string | null,
  newPhaseName: string,
): Promise<{ id: string | null; error?: string }> {
  if (newPhaseName) {
    const { data, error } = await supabase
      .from('product_phases')
      .upsert({ name: newPhaseName }, { onConflict: 'name' })
      .select('id')
      .single()

    if (error) return { id: null, error: error.message }
    return { id: data.id as string }
  }

  return { id: phaseId || null }
}

export async function createProduct(
  _prev: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const name = (formData.get('name') as string).trim()
  const category_id_raw = (formData.get('category_id') as string | null) ?? ''
  const new_category = ((formData.get('new_category') as string | null) ?? '').trim()
  const phase_id_raw = (formData.get('phase_id') as string | null) ?? ''
  const new_phase = ((formData.get('new_phase') as string | null) ?? '').trim()
  const batch_number = ((formData.get('batch_number') as string | null) ?? '').trim() || null
  const brand_name = ((formData.get('brand_name') as string | null) ?? '').trim() || null
  const generic_name = ((formData.get('generic_name') as string | null) ?? '').trim() || null
  const pack_size = ((formData.get('pack_size') as string | null) ?? '').trim() || null
  const pack_unit = ((formData.get('pack_unit') as string | null) ?? '').trim() || null
  const packs_per_ctn = parseFloat((formData.get('packs_per_ctn') as string | null) ?? '1')
  const source_type = formData.get('source_type') as string
  const unit = (formData.get('unit') as string).trim()
  const is_cotton_based = formData.get('is_cotton_based') === 'true'
  const default_purchase_price = parseFloat(formData.get('default_purchase_price') as string)
  const default_sale_price = parseFloat(formData.get('default_sale_price') as string)
  const opening_ctn_qty = parseFloat((formData.get('opening_ctn_qty') as string | null) ?? '0') || 0
  const opening_loose_qty = parseFloat((formData.get('opening_loose_qty') as string | null) ?? '0') || 0

  if (!name) return { error: 'Product name is required.' }
  if (!category_id_raw && !new_category) return { error: 'Select a category or add a new one.' }
  if (isNaN(packs_per_ctn) || packs_per_ctn <= 0) return { error: 'Packs per CTN must be greater than 0.' }
  if (!['company', 'dealer'].includes(source_type)) return { error: 'Source type is required.' }
  if (!unit) return { error: 'Unit is required.' }
  if (isNaN(default_purchase_price) || default_purchase_price < 0) return { error: 'Purchase price must be 0 or greater.' }
  if (isNaN(default_sale_price) || default_sale_price < 0) return { error: 'Sale price must be 0 or greater.' }
  if (opening_ctn_qty < 0 || opening_loose_qty < 0) return { error: 'Opening stock cannot be negative.' }
  if (!is_cotton_based && packs_per_ctn !== 1) return { error: 'Simple quantity products should use one pack per carton.' }
  if (is_cotton_based && packs_per_ctn <= 1) return { error: 'Cotton-based products must use more than one pack per carton.' }
  if (!is_cotton_based && opening_ctn_qty > 0) return { error: 'Simple quantity products should use loose opening packs only.' }

  const company_id = source_type === 'company' ? (formData.get('company_id') as string) : null
  const dealer_party_id = source_type === 'dealer' ? (formData.get('dealer_party_id') as string) : null

  if (source_type === 'company' && !company_id) return { error: 'Please select a company.' }
  if (source_type === 'dealer' && !dealer_party_id) return { error: 'Please select a dealer.' }

  const supabase = await createClient()
  const category = await resolveCategoryId(supabase, category_id_raw || null, new_category)
  if (category.error) return { error: category.error }
  const phase = await resolvePhaseId(supabase, phase_id_raw || null, new_phase)
  if (phase.error) return { error: phase.error }
  const opening_stock = (opening_ctn_qty * packs_per_ctn) + opening_loose_qty

  const { error } = await supabase.from('products').insert({
    name,
    category_id: category.id,
    phase_id: phase.id,
    batch_number,
    brand_name,
    generic_name,
    pack_size,
    pack_unit,
    packs_per_ctn,
    is_cotton_based,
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
  const category_id_raw = (formData.get('category_id') as string | null) ?? ''
  const new_category = ((formData.get('new_category') as string | null) ?? '').trim()
  const phase_id_raw = (formData.get('phase_id') as string | null) ?? ''
  const new_phase = ((formData.get('new_phase') as string | null) ?? '').trim()
  const batch_number = ((formData.get('batch_number') as string | null) ?? '').trim() || null
  const brand_name = ((formData.get('brand_name') as string | null) ?? '').trim() || null
  const generic_name = ((formData.get('generic_name') as string | null) ?? '').trim() || null
  const pack_size = ((formData.get('pack_size') as string | null) ?? '').trim() || null
  const pack_unit = ((formData.get('pack_unit') as string | null) ?? '').trim() || null
  const packs_per_ctn = parseFloat((formData.get('packs_per_ctn') as string | null) ?? '1')
  const source_type = formData.get('source_type') as string
  const unit = (formData.get('unit') as string).trim()
  const is_cotton_based = formData.get('is_cotton_based') === 'true'
  const default_purchase_price = parseFloat(formData.get('default_purchase_price') as string)
  const default_sale_price = parseFloat(formData.get('default_sale_price') as string)

  if (!name) return { error: 'Product name is required.' }
  if (!category_id_raw && !new_category) return { error: 'Select a category or add a new one.' }
  if (isNaN(packs_per_ctn) || packs_per_ctn <= 0) return { error: 'Packs per CTN must be greater than 0.' }
  if (!unit) return { error: 'Unit is required.' }
  if (isNaN(default_purchase_price) || default_purchase_price < 0) return { error: 'Purchase price must be 0 or greater.' }
  if (isNaN(default_sale_price) || default_sale_price < 0) return { error: 'Sale price must be 0 or greater.' }
  if (!is_cotton_based && packs_per_ctn !== 1) return { error: 'Simple quantity products should use one pack per carton.' }
  if (is_cotton_based && packs_per_ctn <= 1) return { error: 'Cotton-based products must use more than one pack per carton.' }

  const company_id = source_type === 'company' ? (formData.get('company_id') as string) : null
  const dealer_party_id = source_type === 'dealer' ? (formData.get('dealer_party_id') as string) : null

  if (source_type === 'company' && !company_id) return { error: 'Please select a company.' }
  if (source_type === 'dealer' && !dealer_party_id) return { error: 'Please select a dealer.' }

  const supabase = await createClient()
  const category = await resolveCategoryId(supabase, category_id_raw || null, new_category)
  if (category.error) return { error: category.error }
  const phase = await resolvePhaseId(supabase, phase_id_raw || null, new_phase)
  if (phase.error) return { error: phase.error }

  const { error } = await supabase
    .from('products')
    .update({
      name,
      category_id: category.id,
      phase_id: phase.id,
      batch_number,
      brand_name,
      generic_name,
      pack_size,
      pack_unit,
      packs_per_ctn,
      is_cotton_based,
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
