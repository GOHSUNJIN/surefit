-- ═══════════════════════════════════════════════════════════════════════
-- SureFit security guards, step 1 of 2: CHECK. Changes nothing.
-- Run this first and keep the results: they are your backup of the current
-- rules. Step 2 adds guards on top and does not delete any of these.
-- ═══════════════════════════════════════════════════════════════════════

-- A. Current row rules (RLS policies) on the tables step 2 guards.
select tablename, policyname, cmd, roles, qual as using_rule, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('orders', 'products', 'subscriptions', 'notifications', 'product_flags', 'reports', 'profiles', 'discount_codes')
order by tablename, policyname;

-- B. Who may write to subscriptions today. Step 2 removes browser write access.
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'subscriptions'
  and grantee in ('anon', 'authenticated')
order by grantee, privilege_type;

-- C. Anything step 2 would create that already exists. Expect 0 rows.
select tgname from pg_trigger where tgname like 'sf_guard_%'
union all
select 'column once_per_user' from information_schema.columns
where table_schema = 'public' and table_name = 'discount_codes' and column_name = 'once_per_user';

-- D. Negative delivery fees today. Step 2 sets these to 0.
select user_id, delivery_fee from public.profiles where delivery_fee < 0;
