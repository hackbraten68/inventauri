import { supabase } from '../lib/supabase'

export async function revenueSince(sinceISO: string) {
  const { data, error } = await supabase
    .from('sales_view')
    .select('revenue')
    .gte('created_at', sinceISO)
  if (error) throw error
  return (data as {revenue:number}[]).reduce((a,b)=> a + Number(b.revenue||0), 0)
}

export async function salesByItem(limit = 10) {
  const { data, error } = await supabase
    .from('sales_by_item')
    .select('*')
    .order('total_revenue', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

export async function salesSeries(days = 30) {
  const since = new Date(Date.now() - days*24*3600*1000).toISOString()
  const { data, error } = await supabase
    .from('sales_view')
    .select('created_at,revenue')
    .gte('created_at', since)
  if (error) throw error
  const map = new Map<string, number>()
  for (const r of (data as any[])) {
    const d = new Date(r.created_at)
    const key = d.toISOString().slice(0,10)
    map.set(key, (map.get(key)||0) + Number(r.revenue||0))
  }
  return Array.from(map.entries())
    .sort(([a],[b])=> a.localeCompare(b))
    .map(([date, revenue])=> ({ date, revenue }))
}

export type AbcRow = { item_id:string, sku:string, name:string, total_qty:number, total_revenue:number, share:number, cum:number, cls:'A'|'B'|'C' }
export function computeAbc(rows: { item_id:string, sku:string, name:string, total_qty:number, total_revenue:number }[]): AbcRow[] {
  const total = rows.reduce((a,b)=> a + Number(b.total_revenue||0), 0)
  const sorted = [...rows].sort((a,b)=> Number(b.total_revenue) - Number(a.total_revenue))
  let cum = 0
  return sorted.map(r => {
    const share = total>0 ? Number(r.total_revenue)/total : 0
    cum += share
    const cls = cum <= 0.8 ? 'A' : cum <= 0.95 ? 'B' : 'C'
    return { ...r, share, cum, cls }
  })
}
