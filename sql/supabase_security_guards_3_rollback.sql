-- ═══════════════════════════════════════════════════════════════════════
-- SureFit security guards: ROLLBACK. Removes everything file 8 added.
-- It puts back the row rules file 8 replaced, exactly as they were on
-- 9 Dec 2026. Browser write access to subscriptions comes back only if you
-- uncomment that line. The once_per_user column is kept so no code settings
-- are lost; the last line removes it if you really want it gone.
-- ═══════════════════════════════════════════════════════════════════════

begin;

drop trigger if exists sf_guard_orders on public.orders;
drop trigger if exists sf_guard_products on public.products;
drop trigger if exists sf_guard_subscriptions on public.subscriptions;
drop trigger if exists sf_guard_notifications on public.notifications;
drop trigger if exists sf_guard_product_flags on public.product_flags;
drop trigger if exists sf_guard_reports on public.reports;
drop trigger if exists sf_guard_profiles on public.profiles;
drop trigger if exists sf_guard_discount_codes on public.discount_codes;

drop function if exists public.sf_guard_orders();
drop function if exists public.sf_guard_products();
drop function if exists public.sf_guard_server_only();
drop function if exists public.sf_guard_notifications();
drop function if exists public.sf_guard_staff_update();
drop function if exists public.sf_guard_profiles();
drop function if exists public.release_discount_code(uuid);
drop function if exists public.product_fit_feedback(text[]);
drop function if exists public.product_verified_buyers(text);

-- Put back the row rules exactly as they were before file 8.
drop policy if exists "sf_orders_rate_own" on public.orders;
drop policy if exists "portal access" on public.orders;
create policy "portal access" on public.orders for all using (true) with check (true);

drop policy if exists "sf_products_insert" on public.products;
drop policy if exists "sf_products_update" on public.products;
drop policy if exists "sf_products_delete" on public.products;
drop policy if exists "Authenticated insert" on public.products;
drop policy if exists "Authenticated update" on public.products;
drop policy if exists "Authenticated delete" on public.products;
create policy "Authenticated insert" on public.products for insert to authenticated with check (true);
create policy "Authenticated update" on public.products for update to authenticated using (true) with check (true);
create policy "Authenticated delete" on public.products for delete to authenticated using (true);

drop policy if exists "sf_reports_read" on public.reports;
drop policy if exists "sf_reports_update" on public.reports;
drop policy if exists "Admins can read all reports" on public.reports;
drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can read all reports" on public.reports for select using (true);
create policy "Admins can update reports" on public.reports for update using (true);

drop policy if exists "Public read active" on public.discount_codes;
drop policy if exists "Owner write" on public.discount_codes;
create policy "Public read active" on public.discount_codes for select using (active = true);
create policy "Owner write" on public.discount_codes for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop function if exists public.sf_trusted();
-- sf_is_staff and sf_is_seller go last, after the rules that use them are restored.
drop function if exists public.sf_is_seller();
drop function if exists public.sf_is_staff();

-- Only if step 1, part B, listed these before:
-- grant insert, update, delete on public.subscriptions to authenticated;

commit;

-- Optional, removes the "once per shopper" setting from every code:
-- alter table public.discount_codes drop column if exists once_per_user;

-- Check: expect 0 rows.
select tgname from pg_trigger where tgname like 'sf_guard_%';
