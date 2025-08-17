export type Item = {
  id: string
  sku: string
  name: string
  purchase_price: number
  sale_price: number
  tax_rate: number
  min_stock: number
  tags: string[]
  stock: number // computed via view, mirrored in RPC for speed
  created_at: string
}

export type Movement = {
  id: string
  item_id: string
  delta: number // +in / -out
  reason: 'inbound' | 'sale' | 'adjust'
  ref: string | null
  created_at: string
  user_id: string
  location_id?: string
}

export type POSLocation = {
  id: string
  name: string
  address?: string
  phone?: string
  email?: string
  is_active: boolean
  is_warehouse: boolean
  created_at: string
  created_by: string
}

export type LocationStock = {
  id: string
  item_id: string
  location_id: string
  stock: number
  min_stock: number
  created_at: string
}

export type StockTransfer = {
  id: string
  item_id: string
  from_location_id?: string
  to_location_id: string
  quantity: number
  reason: 'transfer' | 'initial' | 'adjustment'
  notes?: string
  created_at: string
  user_id: string
}

export type StockByLocation = {
  item_id: string
  sku: string
  name: string
  location_id: string
  location_name: string
  is_warehouse: boolean
  stock: number
  min_stock: number
}
