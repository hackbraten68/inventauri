-- Enable extensions if needed
create extension if not exists "uuid-ossp";

-- === Basis-Tabellen ===
create table if not exists public.items (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  sku text unique not null,
  name text not null,
  purchase_price numeric not null default 0,
  sale_price numeric not null default 0,
  tax_rate numeric not null default 0.19,
  min_stock integer not null default 0,
  tags text[] not null default '{}',
  created_by uuid not null default auth.uid()
);

create table if not exists public.stock_movements (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  item_id uuid references public.items(id) on delete cascade not null,
  delta integer not null,
  reason text not null check (reason in ('inbound','sale','adjust')),
  ref text,
  user_id uuid not null default auth.uid()
);

-- === POS-Locations zuerst anlegen ===
create table if not exists public.pos_locations (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  name text not null,
  address text,
  phone text,
  email text,
  is_active boolean not null default true,
  is_warehouse boolean not null default false,
  created_by uuid not null default auth.uid()
);

-- FK-Spalte nachträglich hinzufügen
alter table public.stock_movements
  add column if not exists location_id uuid references public.pos_locations(id);

-- === Location-basiertes Tracking ===
create table if not exists public.location_stock (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  item_id uuid references public.items(id) on delete cascade not null,
  location_id uuid references public.pos_locations(id) on delete cascade not null,
  stock integer not null default 0,
  min_stock integer not null default 0,
  unique(item_id, location_id)
);

create table if not exists public.stock_transfers (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  item_id uuid references public.items(id) on delete cascade not null,
  from_location_id uuid references public.pos_locations(id) on delete cascade,
  to_location_id uuid references public.pos_locations(id) on delete cascade not null,
  quantity integer not null check (quantity > 0),
  reason text not null check (reason in ('transfer','initial','adjustment')),
  notes text,
  user_id uuid not null default auth.uid()
);

-- === Views ===
create or replace view public.items_with_stock as
  select i.*, coalesce(sum(m.delta),0) as stock
  from items i
  left join stock_movements m on m.item_id = i.id
  group by i.id;

create or replace view public.stock_movements_view as
  select 
    m.id,
    m.created_at,
    m.item_id,
    m.delta,
    m.reason,
    m.ref,
    m.user_id,
    m.location_id,
    i.sku as item_sku,
    i.name as item_name
  from stock_movements m
  join items i on i.id = m.item_id
  order by m.created_at desc;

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

create or replace view public.stock_by_location as
  select 
    i.id as item_id,
    i.sku,
    i.name,
    l.id as location_id,
    l.name as location_name,
    l.is_warehouse,
    coalesce(ls.stock, 0) as stock,
    coalesce(ls.min_stock, i.min_stock) as min_stock
  from items i
  cross join pos_locations l
  left join location_stock ls on ls.item_id = i.id and ls.location_id = l.id
  where l.is_active = true;

-- === Funktionen ===
create or replace function transfer_stock(
  p_item_id uuid,
  p_from_location_id uuid,
  p_to_location_id uuid,
  p_quantity integer,
  p_reason text default 'transfer',
  p_notes text default null
) returns void as $$
begin
  if p_from_location_id is not null then
    if (select coalesce(stock, 0) from location_stock 
        where item_id = p_item_id and location_id = p_from_location_id) < p_quantity then
      raise exception 'Insufficient stock at source location';
    end if;

    insert into location_stock (item_id, location_id, stock)
    values (p_item_id, p_from_location_id, -p_quantity)
    on conflict (item_id, location_id)
    do update set stock = location_stock.stock - p_quantity;
  end if;

  insert into location_stock (item_id, location_id, stock)
  values (p_item_id, p_to_location_id, p_quantity)
  on conflict (item_id, location_id)
  do update set stock = location_stock.stock + p_quantity;

  insert into stock_transfers (item_id, from_location_id, to_location_id, quantity, reason, notes)
  values (p_item_id, p_from_location_id, p_to_location_id, p_quantity, p_reason, p_notes);

  if p_from_location_id is null then
    insert into stock_movements (item_id, delta, reason, ref)
    values (p_item_id, p_quantity, 'inbound', 'transfer_stock initial inbound');
  end if;
end;
$$ language plpgsql;
