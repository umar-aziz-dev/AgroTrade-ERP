export type Company = {
  id: string
  name: string
  contact_person: string | null
  phone: string | null
  address: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type PartyType = 'supplier' | 'customer' | 'both'

export type Party = {
  id: string
  name: string
  type: PartyType
  phone: string | null
  address: string | null
  ntn: string | null
  opening_balance: number
  opening_balance_date: string
  company_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type SourceType = 'company' | 'dealer'

export type ProductCategory = {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

export type ProductPhase = {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

export type BankAccount = {
  id: string
  bank_name: string
  account_title: string
  opening_balance: number
  current_balance: number
  is_active: boolean
  created_at: string
}

export type PaymentDirection = 'in' | 'out'
export type PaymentMethod = 'cash' | 'bank'

export type Payment = {
  id: string
  party_id: string
  payment_date: string
  amount: number
  direction: PaymentDirection
  method: PaymentMethod
  bank_account_id: string | null
  notes: string | null
  created_at: string
}

export type PaymentType = 'cash' | 'bank' | 'credit'

export type Purchase = {
  id: string
  purchase_date: string
  supplier_party_id: string | null
  company_id: string | null
  bill_reference: string | null
  total_amount: number
  payment_type: PaymentType
  amount_paid: number
  bank_account_id: string | null
  notes: string | null
  is_voided: boolean
  void_reason: string | null
  created_at: string
}

export type PurchaseItem = {
  id: string
  purchase_id: string
  product_id: string
  quantity: number
  ctn_qty: number
  loose_qty: number
  unit_price: number
  line_total: number
  created_at: string
}

export type PurchaseWithRelations = Purchase & {
  parties: { name: string } | null
  companies: { name: string } | null
  bank_accounts: { bank_name: string; account_title: string } | null
}

export type PurchaseDetail = Purchase & {
  parties: { name: string } | null
  companies: { name: string } | null
  bank_accounts: { bank_name: string; account_title: string } | null
  purchase_items: (PurchaseItem & { products: { name: string; unit: string } | null })[]
}

export type Sale = {
  id: string
  sale_date: string
  invoice_number: string
  customer_party_id: string
  total_amount: number
  payment_type: PaymentType
  amount_received: number
  bank_account_id: string | null
  notes: string | null
  is_voided: boolean
  void_reason: string | null
  created_at: string
}

export type SaleItem = {
  id: string
  sale_id: string
  product_id: string
  company_id: string | null
  quantity: number
  ctn_qty: number
  loose_qty: number
  unit_price: number
  line_total: number
  created_at: string
}

export type SaleWithRelations = Sale & {
  parties: { name: string } | null
  bank_accounts: { bank_name: string; account_title: string } | null
}

export type SaleDetail = Sale & {
  parties: { name: string; address: string | null; phone: string | null } | null
  bank_accounts: { bank_name: string; account_title: string } | null
  sale_items: (SaleItem & {
    products: {
      name: string
      unit: string
      pack_size: string | null
      pack_unit: string | null
      packs_per_ctn: number
      batch_number: string | null
    } | null
    companies: { name: string } | null
  })[]
}

export type Product = {
  id: string
  name: string
  category_id: string | null
  phase_id: string | null
  batch_number: string | null
  brand_name: string | null
  generic_name: string | null
  pack_size: string | null
  pack_unit: string | null
  packs_per_ctn: number
  is_cotton_based: boolean
  source_type: SourceType
  company_id: string | null
  dealer_party_id: string | null
  unit: string
  default_purchase_price: number
  default_sale_price: number
  current_stock: number
  minimum_stock_level: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type PurchaseReturn = {
  id: string
  return_date: string
  supplier_party_id: string | null
  company_id: string | null
  original_purchase_id: string | null
  reason: string
  total_amount: number
  created_at: string
}

export type PurchaseReturnItem = {
  id: string
  purchase_return_id: string
  product_id: string
  quantity: number
  unit_price: number
  line_total: number
  created_at: string
}

export type SaleReturn = {
  id: string
  return_date: string
  customer_party_id: string
  original_sale_id: string | null
  reason: string
  total_amount: number
  created_at: string
}

export type SaleReturnItem = {
  id: string
  sale_return_id: string
  product_id: string
  quantity: number
  unit_price: number
  line_total: number
  created_at: string
}

export type StockAdjustment = {
  id: string
  adjustment_date: string
  product_id: string
  quantity_change: number
  reason: string
  created_at: string
}

export type LedgerRowType = 'opening' | 'entry'

export type LedgerRow = {
  row_type: LedgerRowType
  entry_date: string
  description: string
  debit: number
  credit: number
  running_balance: number
  reference_type: string
  reference_id: string | null
  created_at: string
}
