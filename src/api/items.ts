import { supabase } from '../lib/supabase'
import type { ItemInput } from '../lib/schema'

export async function listItems() {
  const { data, error } = await supabase.from('items_with_stock').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createItem(input: ItemInput) {
  const { data, error } = await supabase.from('items').insert({ ...input, tags: input.tags ?? [] }).select().single()
  if (error) throw error
  return data
}

export async function adjustStock(itemId: string, delta: number, reason: 'inbound'|'sale'|'adjust', ref?: string) {
  const { data, error } = await supabase.from('stock_movements').insert({ item_id: itemId, delta, reason, ref }).select().single()
  if (error) throw error
  return data
}
