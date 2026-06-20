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
  is_active: boolean
  created_at: string
  updated_at: string
}

export type SourceType = 'company' | 'dealer'

export type Product = {
  id: string
  name: string
  source_type: SourceType
  company_id: string | null
  dealer_party_id: string | null
  unit: string
  default_purchase_price: number
  default_sale_price: number
  current_stock: number
  is_active: boolean
  created_at: string
  updated_at: string
}
