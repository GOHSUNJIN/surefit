-- ═══════════════════════════════════════════════════════════════════════
-- SureFit security guards: ROLLBACK. Removes everything file 8 added.
-- Your original row rules were never touched, so nothing needs restoring
-- except browser write access to subscriptions (only if step 1, part B,
-- showed it before). The once_per_user column is kept so no code settings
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
drop function if exists public.sf_is_seller();
drop function if exists public.sf_is_staff();
drop function if exists public.sf_trusted();

-- Only if step 1, part B, listed these before:
-- grant insert, update, delete on public.subscriptions to authenticated;

commit;

-- Optional, removes the "once per shopper" setting from every code:
-- alter table public.discount_codes drop column if exists once_per_user;

-- Check: expect 0 rows.
select tgname from pg_trigger where tgname like 'sf_guard_%';
