-- ═══════════════════════════════════════════════════════════════════════
-- SureFit: remove test products from live (December 2026)
-- Do not run until the product list is approved.
--
-- Run the three parts in order in the Supabase SQL editor:
--   PART 1  Backup     copies every row that will change into backup_20261208
--   PART 2  Delete     removes the products and the rows that point at them
--   PART 3  Rollback   only if you need everything back (restores from the backup)
--
-- Edit the id list in PART 1 and PART 2 if you approve only some products.
-- Orders are kept by default (they store the product name, brand and image
-- themselves). To delete the test orders as well, uncomment the marked lines.
-- Product photos live in Storage and are not touched by SQL; delete those
-- folders in Storage > product-images afterwards (listed at the bottom).
-- ═══════════════════════════════════════════════════════════════════════


-- ── PART 1  Backup ─────────────────────────────────────────────────────
begin;

create schema if not exists backup_20261208;

create table backup_20261208.ids as
select unnest(array[
  'pgils0',                                -- SunJin Daddy, S$6,767
  'p00if6',                                -- Welson, S$67
  'pwcc7w',                                -- mum (draft), S$11
  'pgzzum',                                -- kimichi, S$111
  'pbwqcp',                                -- samuel, S$1,111
  '8d516947-0c95-4b33-86bc-f9d7a159af11',  -- Welson (Copy), S$67
  'pfgak0'                                 -- punk, S$1
]) as id;

create table backup_20261208.products            as select * from products            where id::text in (select id from backup_20261208.ids);
create table backup_20261208.reviews             as select * from reviews             where product_id::text in (select id from backup_20261208.ids);
create table backup_20261208.saved_items         as select * from saved_items         where product_id in (select id from backup_20261208.ids);
create table backup_20261208.cart_items          as select * from cart_items          where product_id in (select id from backup_20261208.ids);
create table backup_20261208.cart_reservations   as select * from cart_reservations   where product_id in (select id from backup_20261208.ids);
create table backup_20261208.stock_notifications as select * from stock_notifications where product_id in (select id from backup_20261208.ids);
create table backup_20261208.product_flags       as select * from product_flags       where product_id in (select id from backup_20261208.ids);
create table backup_20261208.orders              as select * from orders              where product_id in (select id from backup_20261208.ids);

-- Check: expect 7 products, 3 reviews, 3 saved, 2 cart, 0 holds, 0 alerts, 0 flags, 10 orders
select 'products' t, count(*) from backup_20261208.products
union all select 'reviews', count(*) from backup_20261208.reviews
union all select 'saved_items', count(*) from backup_20261208.saved_items
union all select 'cart_items', count(*) from backup_20261208.cart_items
union all select 'cart_reservations', count(*) from backup_20261208.cart_reservations
union all select 'stock_notifications', count(*) from backup_20261208.stock_notifications
union all select 'product_flags', count(*) from backup_20261208.product_flags
union all select 'orders', count(*) from backup_20261208.orders;

commit;


-- ── PART 2  Delete ─────────────────────────────────────────────────────
begin;

delete from saved_items         where product_id in (select id from backup_20261208.ids);
delete from cart_items          where product_id in (select id from backup_20261208.ids);
delete from cart_reservations   where product_id in (select id from backup_20261208.ids);
delete from stock_notifications where product_id in (select id from backup_20261208.ids);
delete from product_flags       where product_id in (select id from backup_20261208.ids);
-- reviews go with their product (on delete cascade)
-- Optional: delete the test orders too
-- delete from orders           where product_id in (select id from backup_20261208.ids);
delete from products            where id::text in (select id from backup_20261208.ids);

-- Check: expect 0
select count(*) as test_products_left from products where id::text in (select id from backup_20261208.ids);

commit;


-- ── PART 3  Rollback (only if needed) ──────────────────────────────────
-- begin;
-- insert into products            select * from backup_20261208.products            on conflict do nothing;
-- insert into reviews             select * from backup_20261208.reviews             on conflict do nothing;
-- insert into saved_items         select * from backup_20261208.saved_items         on conflict do nothing;
-- insert into cart_items          select * from backup_20261208.cart_items          on conflict do nothing;
-- insert into cart_reservations   select * from backup_20261208.cart_reservations   on conflict do nothing;
-- insert into stock_notifications select * from backup_20261208.stock_notifications on conflict do nothing;
-- insert into product_flags       select * from backup_20261208.product_flags       on conflict do nothing;
-- insert into orders              select * from backup_20261208.orders              on conflict do nothing;
-- select count(*) as restored from products where id::text in (select id from backup_20261208.ids);  -- expect 7
-- commit;

-- When you are sure you will not need the backup:
-- drop schema backup_20261208 cascade;


-- ── Storage folders to delete by hand (Storage > product-images) ──────
-- pgils0/   p00if6/   pwcc7w/   pgzzum/   pbwqcp/   pfgak0/
-- (Welson (Copy) uses the p00if6 photo, so it has no folder of its own.)
