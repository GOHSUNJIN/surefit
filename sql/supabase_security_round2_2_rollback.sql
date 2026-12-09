-- ═══════════════════════════════════════════════════════════════════════
-- SureFit security, round 2: ROLLBACK. Puts every rule back exactly as it
-- was on 9 Dec 2026 and removes what round 2 added.
-- Note: the site reads brand names from profiles_public, so after this
-- rollback, also revert the matching app change or brand names go blank.
-- ═══════════════════════════════════════════════════════════════════════

begin;

drop policy if exists "sf_profiles_read" on public.profiles;
drop policy if exists "Public profiles viewable by everyone" on public.profiles;
create policy "Public profiles viewable by everyone" on public.profiles for select using (true);
drop view if exists public.profiles_public;
drop function if exists public.sf_is_my_buyer(uuid);

drop policy if exists "sf_product_images_insert" on storage.objects;
drop policy if exists "sf_product_images_update" on storage.objects;
drop policy if exists "sf_product_images_delete" on storage.objects;
drop policy if exists "Authenticated upload" on storage.objects;
drop policy if exists "Authenticated update storage" on storage.objects;
drop policy if exists "Authenticated delete storage" on storage.objects;
create policy "Authenticated upload" on storage.objects for insert to authenticated with check (bucket_id = 'product-images');
create policy "Authenticated update storage" on storage.objects for update to authenticated using (bucket_id = 'product-images');
create policy "Authenticated delete storage" on storage.objects for delete to authenticated using (bucket_id = 'product-images');

drop policy if exists "sf_review_images_insert" on storage.objects;
drop policy if exists "sf_review_images_update" on storage.objects;
drop policy if exists "sf_review_images_delete" on storage.objects;
drop policy if exists "Users can upload review images" on storage.objects;
drop policy if exists "Users can update own review images" on storage.objects;
drop policy if exists "Users can delete own review images" on storage.objects;
create policy "Users can upload review images" on storage.objects for insert to authenticated with check (bucket_id = 'review-images');
create policy "Users can update own review images" on storage.objects for update to authenticated
  using ((bucket_id = 'review-images') and ((auth.uid())::text = (storage.foldername(name))[2]));
create policy "Users can delete own review images" on storage.objects for delete to authenticated
  using ((bucket_id = 'review-images') and ((auth.uid())::text = (storage.foldername(name))[2]));

drop policy if exists "sf_return_images_insert" on storage.objects;
drop policy if exists "auth_upload_return_images" on storage.objects;
create policy "auth_upload_return_images" on storage.objects for insert to authenticated with check (bucket_id = 'return-images');

drop policy if exists "Users can upload their own avatar 1oj01fe_0" on storage.objects;
create policy "Users can upload their own avatar 1oj01fe_0" on storage.objects for insert to authenticated
  with check ((storage.foldername(name))[1] = (auth.uid())::text);

drop trigger if exists sf_guard_reviews on public.reviews;
drop function if exists public.sf_guard_reviews();

drop policy if exists "rr_insert_own" on public.return_requests;
create policy "rr_insert_own" on public.return_requests for insert with check (auth.uid() = user_id);

commit;
