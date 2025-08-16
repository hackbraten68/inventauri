-- Row Level Security
alter table public.items enable row level security;
alter table public.stock_movements enable row level security;

-- Simple multi-tenant-by-user demo (all rows owned by creator). If you want team orgs later, add org_id.

-- Policies: logged-in users can CRUD only their own items and movements
create policy "items_select_own" on public.items for select
  using (created_by = auth.uid());
create policy "items_insert_own" on public.items for insert
  with check (created_by = auth.uid());
create policy "items_update_own" on public.items for update
  using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "items_delete_own" on public.items for delete using (created_by = auth.uid());

-- Movements: must reference an item owned by user; user_id is enforced to auth.uid()
create policy "movements_select_own" on public.stock_movements for select
  using (exists (select 1 from items i where i.id = stock_movements.item_id and i.created_by = auth.uid()));
create policy "movements_insert_own" on public.stock_movements for insert
  with check (
    user_id = auth.uid()
    and exists (select 1 from items i where i.id = stock_movements.item_id and i.created_by = auth.uid())
  );

-- Grant for anon/auth roles
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Views use underlying table policies; allow select so queries work
grant select on all views in schema public to authenticated;
