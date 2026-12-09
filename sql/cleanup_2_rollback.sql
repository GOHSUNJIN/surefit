-- ═══════════════════════════════════════════════════════════════════════
-- SureFit cleanup: ROLLBACK. Puts back every user and row that
-- cleanup_1_backup_and_wipe.sql removed, from the backup_20261209 schema.
-- Rows still present are skipped, so it is safe to run more than once.
-- Removed users can sign in again with their old passwords.
-- ═══════════════════════════════════════════════════════════════════════

begin;

do $$
declare
  t text; cols text;
  -- parents first
  tables text[] := array['profiles','subscriptions','body_twins','products','blog_posts','discount_codes',
    'activity_logs','reports','orders','notifications','product_flags','stock_notifications','saved_items',
    'cart_items','cart_reservations','reviews','return_requests'];
begin
  if not exists (select 1 from pg_namespace where nspname = 'backup_20261209') then
    raise exception 'No backup_20261209 schema found: nothing to restore';
  end if;

  -- Users first (skipping generated columns, which the database fills in).
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns where table_schema = 'auth' and table_name = 'users' and is_generated = 'NEVER'
    and column_name in (select column_name from information_schema.columns where table_schema = 'backup_20261209' and table_name = 'auth_users');
  execute format('insert into auth.users (%s) select %s from backup_20261209.auth_users on conflict do nothing', cols, cols);

  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns where table_schema = 'auth' and table_name = 'identities' and is_generated = 'NEVER'
    and column_name in (select column_name from information_schema.columns where table_schema = 'backup_20261209' and table_name = 'auth_identities');
  execute format('insert into auth.identities (%s) select %s from backup_20261209.auth_identities on conflict do nothing', cols, cols);

  -- Signing a user back in creates a fresh free profile and plan (handle_new_user).
  -- Swap those for the backed-up ones so plans and details come back as they were.
  delete from public.subscriptions where user_id in (select id from backup_20261209.auth_users);
  delete from public.profiles where user_id in (select id from backup_20261209.auth_users);

  -- Your own brand bio and cover.
  update public.profiles p set brand_bio = b.brand_bio, brand_cover_url = b.brand_cover_url
    from backup_20261209.profiles b where b.user_id = p.user_id and b.user_id = (select id from backup_20261209.kept_user);

  foreach t in array tables loop
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
      from information_schema.columns where table_schema = 'public' and table_name = t and is_generated = 'NEVER'
      and column_name in (select column_name from information_schema.columns where table_schema = 'backup_20261209' and table_name = t);
    execute format('insert into public.%I (%s) select %s from backup_20261209.%I on conflict do nothing', t, cols, cols, t);
  end loop;
end $$;

commit;

-- Check: users and products should be back.
select (select count(*) from auth.users) as users, (select count(*) from public.products) as products,
       (select count(*) from public.orders) as orders;
