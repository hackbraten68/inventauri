import { supabase } from '../lib/supabase'
import { POSLocation, StockTransfer, StockByLocation } from '../lib/types'

// POS Location Management
export async function listPOSLocations() {
  const { data, error } = await supabase
    .from('pos_locations')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as POSLocation[]
}

export async function createPOSLocation(location: Omit<POSLocation, 'id' | 'created_at' | 'created_by'>) {
  const { data, error } = await supabase
    .from('pos_locations')
    .insert([location])
    .select()
    .single()
  if (error) throw error
  return data as POSLocation
}

export async function updatePOSLocation(id: string, updates: Partial<POSLocation>) {
  const { data, error } = await supabase
    .from('pos_locations')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data as POSLocation
}

export async function deletePOSLocation(id: string) {
  const { error } = await supabase
    .from('pos_locations')
    .delete()
    .eq('id', id)
  if (error) throw error
}

// Stock by Location
export async function getStockByLocation() {
  const { data, error } = await supabase
    .from('stock_by_location')
    .select('*')
    .order('location_name', { ascending: true })
  if (error) throw error
  return data as StockByLocation[]
}

export async function getStockByLocationAndItem(locationId: string, itemId?: string) {
  let query = supabase
    .from('stock_by_location')
    .select('*')
    .eq('location_id', locationId)
  
  if (itemId) {
    query = query.eq('item_id', itemId)
  }
  
  const { data, error } = await query.order('name', { ascending: true })
  if (error) throw error
  return data as StockByLocation[]
}

// Stock Transfers
export async function transferStock(transfer: {
  item_id: string
  from_location_id?: string
  to_location_id: string
  quantity: number
  reason?: 'transfer' | 'initial' | 'adjustment'
  notes?: string
}) {
  const { data, error } = await supabase.rpc('transfer_stock', {
    p_item_id: transfer.item_id,
    p_from_location_id: transfer.from_location_id || null,
    p_to_location_id: transfer.to_location_id,
    p_quantity: transfer.quantity,
    p_reason: transfer.reason || 'transfer',
    p_notes: transfer.notes || null
  })
  if (error) throw error
  return data
}

export async function getStockTransfers(limit = 50) {
  const { data, error } = await supabase
    .from('stock_transfers')
    .select(`
      *,
      items(sku, name),
      from_location:pos_locations!from_location_id(name),
      to_location:pos_locations!to_location_id(name)
    `)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

// Update location stock directly (for adjustments)
export async function updateLocationStock(locationId: string, itemId: string, newStock: number, minStock?: number) {
  const updates: any = { stock: newStock }
  if (minStock !== undefined) {
    updates.min_stock = minStock
  }
  
  const { data, error } = await supabase
    .from('location_stock')
    .upsert({
      item_id: itemId,
      location_id: locationId,
      ...updates
    })
    .select()
  if (error) throw error
  return data
}
