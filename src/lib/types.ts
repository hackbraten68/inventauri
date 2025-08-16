export type Item = {
  id: string
  sku: string
  name: string
  purchase_price: number
  sale_price: number
  tax_rate: number
  location: string | null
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
}
