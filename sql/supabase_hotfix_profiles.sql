-- ═══════════════════════════════════════════════════════════════════════
-- SureFit hotfix: profile saves fail after the security guards.
-- The guard clamps low_stock_threshold, but that column was never added to
-- your live profiles table, so every profile save stopped with an error.
-- This adds the column (the app already expects it, default 3).
-- Safe to run more than once.
-- Rollback: alter table public.profiles drop column if exists low_stock_threshold;
--   (then also run: drop trigger if exists sf_guard_profiles on public.profiles;)
-- ═══════════════════════════════════════════════════════════════════════

alter table public.profiles add column if not exists low_stock_threshold int default 3;

-- Check: expect 1.
select count(*) as has_threshold from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name = 'low_stock_threshold';
