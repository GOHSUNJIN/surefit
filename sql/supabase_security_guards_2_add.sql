-- ═══════════════════════════════════════════════════════════════════════
-- SureFit security guards, step 2 of 2: ADD. Run only after step 1.
-- What this does:
--   1. Shoppers can only change the fit rating and note on their own orders.
--      Everything else on an order goes through the server.
--   2. Only staff can feature a product. Nobody can move a product to another
--      seller. Only sellers and staff can create products.
--   3. Nobody can change a plan from the browser (only the server can).
--   4. People can only send notifications to themselves.
--   5. Only staff can close or reopen product flags and reports.
--   6. Delivery fees can't go below 0. Low-stock alerts stay between 0 and 99.
--   7. Discount codes: a "once per shopper" option, a way to give a use back
--      if an order fails, and no writes from the browser.
--   8. Row rules that were wide open today:
--      orders "portal access" let anyone, even signed out, read and change
--      every order (with buyer emails); products let any signed-in person
--      edit or delete any product; reports and discount codes could be read
--      by anyone. These are replaced with owner-or-staff rules. Product pages
--      get fit ratings and verified buyers through two read-only functions.
-- Rollback: file 9 removes everything this adds.
-- ═══════════════════════════════════════════════════════════════════════

begin;

-- The server (service role) and the SQL editor (postgres) are trusted.
create or replace function public.sf_trusted() returns boolean
language sql stable as $$
  select current_user in ('service_role', 'postgres', 'supabase_admin')
      or coalesce(auth.role(), '') = 'service_role'
$$;

-- Is the signed-in person staff (admin or master)?
create or replace function public.sf_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.subscriptions where user_id = auth.uid() and plan in ('admin', 'master'))
$$;

create or replace function public.sf_is_seller() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.subscriptions where user_id = auth.uid() and plan in ('business', 'admin', 'master'))
$$;

-- 1. Orders ─────────────────────────────────────────────────────
create or replace function public.sf_guard_orders() returns trigger
language plpgsql as $$
begin
  if public.sf_trusted() then return coalesce(new, old); end if;
  if tg_op <> 'UPDATE' then
    raise exception 'Orders can only be placed or removed through SureFit' using errcode = '42501';
  end if;
  if old.user_id is distinct from auth.uid() then
    raise exception 'You can only rate your own orders' using errcode = '42501';
  end if;
  if (to_jsonb(new) - array['fit_feedback', 'fit_note', 'fit_feedback_submitted', 'updated_at'])
     is distinct from (to_jsonb(old) - array['fit_feedback', 'fit_note', 'fit_feedback_submitted', 'updated_at']) then
    raise exception 'Only the fit rating can be changed here' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists sf_guard_orders on public.orders;
create trigger sf_guard_orders before insert or update or delete on public.orders
  for each row execute function public.sf_guard_orders();

-- 2. Products ───────────────────────────────────────────────────
create or replace function public.sf_guard_products() returns trigger
language plpgsql as $$
begin
  if public.sf_trusted() or public.sf_is_staff() then return new; end if;
  if tg_op = 'INSERT' then
    if not public.sf_is_seller() then
      raise exception 'Only sellers can list products' using errcode = '42501';
    end if;
    new.owner_id := auth.uid();
    new.featured := false;
  else
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Products cannot be moved to another seller' using errcode = '42501';
    end if;
    if new.featured is distinct from old.featured then
      raise exception 'Only staff can feature products' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists sf_guard_products on public.products;
create trigger sf_guard_products before insert or update on public.products
  for each row execute function public.sf_guard_products();

-- 3. Subscriptions (plans) ──────────────────────────────────────
create or replace function public.sf_guard_server_only() returns trigger
language plpgsql as $$
begin
  if public.sf_trusted() then return coalesce(new, old); end if;
  raise exception 'This can only be changed by SureFit' using errcode = '42501';
end $$;
drop trigger if exists sf_guard_subscriptions on public.subscriptions;
create trigger sf_guard_subscriptions before insert or update or delete on public.subscriptions
  for each row execute function public.sf_guard_server_only();
revoke insert, update, delete on public.subscriptions from anon, authenticated;

-- 4. Notifications ──────────────────────────────────────────────
create or replace function public.sf_guard_notifications() returns trigger
language plpgsql as $$
begin
  if public.sf_trusted() then return new; end if;
  if new.user_id is distinct from auth.uid() then
    raise exception 'You can only create notifications for yourself' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists sf_guard_notifications on public.notifications;
create trigger sf_guard_notifications before insert on public.notifications
  for each row execute function public.sf_guard_notifications();

-- 5. Product flags and reports ──────────────────────────────────
create or replace function public.sf_guard_staff_update() returns trigger
language plpgsql as $$
begin
  if public.sf_trusted() or public.sf_is_staff() then return new; end if;
  raise exception 'Only staff can change this' using errcode = '42501';
end $$;
drop trigger if exists sf_guard_product_flags on public.product_flags;
create trigger sf_guard_product_flags before update on public.product_flags
  for each row execute function public.sf_guard_staff_update();
drop trigger if exists sf_guard_reports on public.reports;
create trigger sf_guard_reports before update on public.reports
  for each row execute function public.sf_guard_staff_update();

-- 6. Seller settings stay in range ──────────────────────────────
update public.profiles set delivery_fee = 0 where delivery_fee < 0;
alter table public.profiles add column if not exists low_stock_threshold int default 3;

create or replace function public.sf_guard_profiles() returns trigger
language plpgsql as $$
begin
  if new.delivery_fee is not null then new.delivery_fee := greatest(0, least(new.delivery_fee, 100)); end if;
  if new.low_stock_threshold is not null then new.low_stock_threshold := greatest(0, least(new.low_stock_threshold, 99)); end if;
  return new;
end $$;
drop trigger if exists sf_guard_profiles on public.profiles;
create trigger sf_guard_profiles before insert or update on public.profiles
  for each row execute function public.sf_guard_profiles();

-- 7. Discount codes ─────────────────────────────────────────────
alter table public.discount_codes add column if not exists once_per_user boolean not null default false;

drop trigger if exists sf_guard_discount_codes on public.discount_codes;
create trigger sf_guard_discount_codes before insert or update or delete on public.discount_codes
  for each row execute function public.sf_guard_server_only();

-- Gives one use back when an order could not be saved.
create or replace function public.release_discount_code(code_id uuid) returns void
language sql as $$
  update public.discount_codes set used_count = greatest(0, used_count - 1) where id = code_id
$$;
revoke execute on function public.release_discount_code(uuid) from public, anon, authenticated;
grant execute on function public.release_discount_code(uuid) to service_role;

-- 8. Row rules ─────────────────────────────────────────────────
-- Orders: people read and rate their own; sellers and staff use the server.
drop policy if exists "portal access" on public.orders;
drop policy if exists "sf_orders_rate_own" on public.orders;
create policy "sf_orders_rate_own" on public.orders for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Fit ratings and verified buyers for product pages, without exposing orders.
create or replace function public.product_fit_feedback(p_ids text[])
returns table (product_id text, fit_feedback text, fit_note text)
language sql stable security definer set search_path = public as $$
  select o.product_id::text, o.fit_feedback::text, o.fit_note::text from public.orders o
  where o.product_id::text = any(p_ids) and o.fit_feedback is not null
$$;
create or replace function public.product_verified_buyers(p_id text)
returns table (user_id uuid)
language sql stable security definer set search_path = public as $$
  select distinct o.user_id from public.orders o where o.product_id::text = p_id and o.status = 'delivered'
$$;
grant execute on function public.product_fit_feedback(text[]) to anon, authenticated;
grant execute on function public.product_verified_buyers(text) to anon, authenticated;

-- Products: sellers change their own, staff change any.
drop policy if exists "Authenticated insert" on public.products;
drop policy if exists "Authenticated update" on public.products;
drop policy if exists "Authenticated delete" on public.products;
drop policy if exists "sf_products_insert" on public.products;
drop policy if exists "sf_products_update" on public.products;
drop policy if exists "sf_products_delete" on public.products;
create policy "sf_products_insert" on public.products for insert to authenticated
  with check (public.sf_is_seller());
create policy "sf_products_update" on public.products for update to authenticated
  using (owner_id = auth.uid() or public.sf_is_staff()) with check (owner_id = auth.uid() or public.sf_is_staff());
create policy "sf_products_delete" on public.products for delete to authenticated
  using (owner_id = auth.uid() or public.sf_is_staff());

-- Reports: people see their own, staff see and close all.
drop policy if exists "Admins can read all reports" on public.reports;
drop policy if exists "Admins can update reports" on public.reports;
drop policy if exists "sf_reports_read" on public.reports;
drop policy if exists "sf_reports_update" on public.reports;
create policy "sf_reports_read" on public.reports for select
  using (user_id = auth.uid() or public.sf_is_staff());
create policy "sf_reports_update" on public.reports for update to authenticated
  using (public.sf_is_staff()) with check (public.sf_is_staff());

-- Discount codes: only the server reads and writes them, so codes stay secret.
drop policy if exists "Public read active" on public.discount_codes;
drop policy if exists "Owner write" on public.discount_codes;

commit;

-- Check: expect 8 guard triggers and the new column.
select tgname from pg_trigger where tgname like 'sf_guard_%' order by tgname;
select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'discount_codes' and column_name = 'once_per_user';
