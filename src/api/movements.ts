import { supabase } from '../lib/supabase'

export async function listMovements(limit = 50) {
  const { data, error } = await supabase
    .from('stock_movements_view')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}
