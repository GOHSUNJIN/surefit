-- ═══════════════════════════════════════════════════════════════════════
-- SureFit security, round 2. Run AFTER supabase_hotfix_profiles.sql.
-- Safe to run more than once. Undo with supabase_security_round2_2_rollback.sql.
--
-- What it fixes:
--   1. Profiles: anyone, even signed out, could read every user's full name,
--      phone and home address. Now only you, staff, or a seller you bought
--      from can see those. Brand names, photos, bios and size guides stay
--      public through a new "profiles_public" view.
--   2. Product photos: any signed-in shopper could replace or delete any
--      product photo. Now only sellers and staff can upload, and only the
--      uploader or staff can replace or delete a photo.
--   3. Review photos and return photos: anyone signed in could upload into
--      any folder. Now each person can only write their own files. This
--      also fixes replacing your own review photo, which never worked.
--   4. Avatars: a leftover upload rule with no bucket check is removed.
--   5. Reviews: a reviewer could write a fake seller reply on their own
--      review. Seller replies now only come through the reply button.
--   6. Return requests: shoppers could create one straight from the browser,
--      skipping the 14-day window. They now go through the server only.
-- ═══════════════════════════════════════════════════════════════════════

begin;

-- 1. Profiles ─────────────────────────────────────────────────────
-- Has the signed-in seller received an order from this buyer?
create or replace function public.sf_is_my_buyer(buyer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.orders where owner_id = auth.uid() and user_id = buyer)
$$;
grant execute on function public.sf_is_my_buyer(uuid) to anon, authenticated;

drop policy if exists "Public profiles viewable by everyone" on public.profiles;
drop policy if exists "sf_profiles_read" on public.profiles;
create policy "sf_profiles_read" on public.profiles for select
  using (user_id = auth.uid() or public.sf_is_staff() or public.sf_is_my_buyer(user_id));

-- The public part of every profile, for brand pages, reviews and the catalog.
create or replace view public.profiles_public as
  select user_id, display_name, avatar_url, brand_bio, brand_cover_url,
         social_links, delivery_fee, default_size_guide
  from public.profiles;
grant select on public.profiles_public to anon, authenticated;

-- 2. Product photos ───────────────────────────────────────────────
drop policy if exists "Authenticated upload" on storage.objects;
drop policy if exists "Authenticated update storage" on storage.objects;
drop policy if exists "Authenticated delete storage" on storage.objects;
drop policy if exists "sf_product_images_insert" on storage.objects;
drop policy if exists "sf_product_images_update" on storage.objects;
drop policy if exists "sf_product_images_delete" on storage.objects;
create policy "sf_product_images_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.sf_is_seller());
create policy "sf_product_images_update" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (owner_id = auth.uid()::text or public.sf_is_staff()))
  with check (bucket_id = 'product-images' and (owner_id = auth.uid()::text or public.sf_is_staff()));
create policy "sf_product_images_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (owner_id = auth.uid()::text or public.sf_is_staff()));

-- 3. Review photos (saved as <product>/<user id>.<ext>) ───────────
drop policy if exists "Users can upload review images" on storage.objects;
drop policy if exists "Users can update own review images" on storage.objects;
drop policy if exists "Users can delete own review images" on storage.objects;
drop policy if exists "sf_review_images_insert" on storage.objects;
drop policy if exists "sf_review_images_update" on storage.objects;
drop policy if exists "sf_review_images_delete" on storage.objects;
create policy "sf_review_images_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'review-images' and split_part(storage.filename(name), '.', 1) = auth.uid()::text);
create policy "sf_review_images_update" on storage.objects for update to authenticated
  using (bucket_id = 'review-images' and split_part(storage.filename(name), '.', 1) = auth.uid()::text)
  with check (bucket_id = 'review-images' and split_part(storage.filename(name), '.', 1) = auth.uid()::text);
create policy "sf_review_images_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'review-images' and split_part(storage.filename(name), '.', 1) = auth.uid()::text);

--    Return photos (saved as returns/<user id>/<file>)
drop policy if exists "auth_upload_return_images" on storage.objects;
drop policy if exists "sf_return_images_insert" on storage.objects;
create policy "sf_return_images_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'return-images' and (storage.foldername(name))[2] = auth.uid()::text);

-- 4. Avatars: "avatar upload" already covers this, with a bucket check.
drop policy if exists "Users can upload their own avatar 1oj01fe_0" on storage.objects;

-- 5. Reviews: only the reply button (set_review_reply) sets a seller reply.
create or replace function public.sf_guard_reviews() returns trigger
language plpgsql as $$
begin
  if public.sf_trusted() then return new; end if;
  if tg_op = 'INSERT' then
    new.reply := null; new.replied_at := null;
  else
    new.reply := old.reply; new.replied_at := old.replied_at;
  end if;
  return new;
end $$;
drop trigger if exists sf_guard_reviews on public.reviews;
create trigger sf_guard_reviews before insert or update on public.reviews
  for each row execute function public.sf_guard_reviews();

-- 6. Return requests: the server creates them.
drop policy if exists "rr_insert_own" on public.return_requests;

commit;

-- Check: expect profiles_rules = sf_profiles_read (plus your own-profile rules),
-- has_view = 1, old_open_rules = 0.
select
  (select string_agg(policyname, ', ') from pg_policies where tablename = 'profiles' and cmd = 'SELECT') as profiles_rules,
  (select count(*) from information_schema.views where table_schema = 'public' and table_name = 'profiles_public') as has_view,
  (select count(*) from pg_policies where policyname in ('Public profiles viewable by everyone', 'Authenticated upload',
     'Authenticated update storage', 'Authenticated delete storage', 'rr_insert_own',
     'Users can upload their own avatar 1oj01fe_0')) as old_open_rules;
