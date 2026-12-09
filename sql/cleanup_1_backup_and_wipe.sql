-- ═══════════════════════════════════════════════════════════════════════
-- SureFit cleanup: remove every user except gohsunjin@gmail.com, plus all
-- test content, so the live site starts clean.
--
-- STEP A (inside the same run) copies everything it removes into a private
-- schema called backup_20261209, so cleanup_2_rollback.sql can put it all
-- back. That schema is not reachable from the website. Drop it with
-- cleanup_3_drop_backup.sql once you're happy (it holds old emails).
--
-- Removed:
--   - all users except gohsunjin@gmail.com (with their profiles, plans,
--     fit profiles and sign-in records)
--   - all products (all 12 are "Test Label" items), orders, reviews,
--     return requests, carts, saved items and stock alerts
--   - all reports, product flags, notifications and activity logs
--   - all discount codes and blog posts
--   - your own brand bio and brand cover (currently a code screenshot)
-- Kept: your account, plan, display name and avatar, site settings.
-- Not touched: uploaded image files in Storage (remove those from the
-- Storage page if you want; they don't show anywhere once products are gone).
--
-- If anything fails, nothing is removed (it all runs as one transaction).
-- ═══════════════════════════════════════════════════════════════════════

begin;

do $$
declare
  me uuid;
  t text;
  tables text[] := array['return_requests','reviews','cart_reservations','cart_items','saved_items',
    'stock_notifications','product_flags','notifications','orders','reports','activity_logs',
    'discount_codes','blog_posts','products','body_twins','subscriptions','profiles'];
begin
  select id into me from auth.users where email = 'gohsunjin@gmail.com';
  if me is null then raise exception 'gohsunjin@gmail.com not found: nothing changed'; end if;

  -- STEP A: full backup of every table this touches.
  if exists (select 1 from pg_namespace where nspname = 'backup_20261209') then
    raise exception 'backup_20261209 already exists: run cleanup_3_drop_backup.sql first, or the old backup would be lost';
  end if;
  create schema backup_20261209;
  revoke all on schema backup_20261209 from public, anon, authenticated;
  foreach t in array tables loop
    execute format('create table backup_20261209.%I as table public.%I', t, t);
  end loop;
  create table backup_20261209.auth_users as select * from auth.users where id <> me;
  create table backup_20261209.auth_identities as select * from auth.identities where user_id <> me;
  create table backup_20261209.kept_user as select me as id;

  -- STEP B: remove test content (children first).
  delete from public.return_requests;
  delete from public.reviews;
  delete from public.cart_reservations;
  delete from public.cart_items;
  delete from public.saved_items;
  delete from public.stock_notifications;
  delete from public.product_flags;
  delete from public.notifications;
  delete from public.orders;
  delete from public.reports;
  delete from public.activity_logs;
  delete from public.discount_codes;
  delete from public.blog_posts;
  delete from public.products;

  -- STEP C: remove every other user.
  delete from public.body_twins where user_id <> me;
  delete from public.subscriptions where user_id <> me;
  delete from public.profiles where user_id <> me;
  delete from auth.users where id <> me;   -- also removes their sign-in records

  -- STEP D: clear your test brand bio and cover.
  update public.profiles set brand_bio = null, brand_cover_url = null where user_id = me;
end $$;

commit;

-- Check: expect users 1 (you), products 0, orders 0, and backup tables 20.
select
  (select string_agg(email, ', ') from auth.users) as users_left,
  (select count(*) from public.products) as products,
  (select count(*) from public.orders) as orders,
  (select count(*) from public.blog_posts) as blog_posts,
  (select count(*) from information_schema.tables where table_schema = 'backup_20261209') as backup_tables;
