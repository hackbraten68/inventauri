-- Enable extensions if needed
create extension if not exists "uuid-ossp";

-- Auth is managed by Supabase (auth schema). We'll reference auth.users via uid.

create table if not exists public.items (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamp with time zone default now(),
  sku text unique not null,
  name text not null,
  purchase_price numeric not null default 0,
  sale_price numeric not null default 0,
  tax_rate numeric not null default 0.19,
  location text,
  min_stock integer not null default 0,
  tags text[] not null default '{}',
  created_by uuid not null default auth.uid()
);

create table if not exists public.stock_movements (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamp with time zone default now(),
  item_id uuid references public.items(id) on delete cascade not null,
  delta integer not null,
  reason text not null check (reason in ('inbound','sale','adjust')),
  ref text,
  user_id uuid not null default auth.uid()
);

-- Fast stock view
create or replace view public.items_with_stock as
  select i.*, coalesce(sum(m.delta),0) as stock
  from items i
  left join stock_movements m on m.item_id = i.id
  group by i.id;

-- Movements joined
create or replace view public.stock_movements_view as
  select m.*, i.sku as item_sku, i.name as item_name
  from stock_movements m
  join items i on i.id = m.item_id
  order by m.created_at desc;

-- Verkäufe (delta < 0, reason='sale') -> Umsatzbasis
create or replace view public.sales_view as
  select 
    m.id,
    m.created_at,
    m.item_id,
    i.sku,
    i.name,
    i.sale_price,
    (-m.delta) as qty,
    (-m.delta * i.sale_price) as revenue,
    i.tax_rate,
    i.created_by
  from stock_movements m
  join items i on i.id = m.item_id
  where m.reason = 'sale' and m.delta < 0;

-- Aggregation für Most Sold / Umsatz pro Artikel
create or replace view public.sales_by_item as
  select 
    s.created_by,
    s.item_id,
    s.sku,
    s.name,
    sum(s.qty) as total_qty,
    sum(s.revenue) as total_revenue
  from sales_view s
  group by s.created_by, s.item_id, s.sku, s.name
  order by total_revenue desc;
