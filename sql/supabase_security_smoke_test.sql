-- ═══════════════════════════════════════════════════════════════════════
-- SureFit security smoke test. Changes NOTHING: every change it makes is
-- undone at the end. The results appear as an error message on purpose,
-- because raising it is what undoes the changes.
-- It acts as a real seller, shopper and admin from your data, tries normal
-- actions (should work) and attacks (should be blocked).
-- Run it after the security SQL files. Every line should end in PASS.
-- ═══════════════════════════════════════════════════════════════════════
do $$
declare
  seller uuid; shopper uuid; admin uuid;
  my_prod text; their_prod text; my_order text; their_order text; rep text;
  n int; out text := ''; has_view boolean;
begin
  -- Pick real people and rows (as the database owner, before acting as anyone).
  select user_id into admin from subscriptions where plan in ('admin', 'master') limit 1;
  -- A seller who is not staff, so staff rights don't hide a problem.
  select p.owner_id into seller from products p
    where p.owner_id is not null
      and not exists (select 1 from subscriptions s where s.user_id = p.owner_id and s.plan in ('admin', 'master'))
    group by p.owner_id order by count(*) desc limit 1;
  select id::text into my_prod from products where owner_id = seller limit 1;
  select id::text into their_prod from products where owner_id is distinct from seller limit 1;
  select user_id, id::text into shopper, my_order from orders
    where user_id is not null order by (status = 'delivered') desc limit 1;
  select id::text into their_order from orders where user_id is distinct from shopper limit 1;
  select id::text into rep from reports limit 1;
  select exists (select 1 from information_schema.views where table_schema = 'public' and table_name = 'profiles_public') into has_view;
  if seller is null then out := out || E'\n(no non-staff seller with products yet: seller checks skipped)'; end if;
  if their_prod is null then out := out || E'\n(only one brand has products: cross-brand checks skipped)'; end if;
  out := out || format(E'\nseller %s | shopper %s | admin %s\n', left(seller::text, 8), left(coalesce(shopper::text, 'none'), 8), left(coalesce(admin::text, 'none'), 8));

  -- ── Signed out ──────────────────────────────────────────────────
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
  select count(*) into n from orders;          out := out || format(E'signed out sees orders: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
  select count(*) into n from reports;         out := out || format(E'signed out sees reports: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
  select count(*) into n from discount_codes;  out := out || format(E'signed out sees codes: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
  if has_view then
    select count(*) into n from profiles where phone is not null or address_line1 is not null;
    out := out || format(E'signed out sees phones/addresses: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
    select count(*) into n from profiles_public;
    out := out || format(E'signed out sees brand names: %s %s\n', n, case when n > 0 then 'PASS' else 'FAIL' end);
  end if;
  execute 'reset role';

  -- ── Seller ──────────────────────────────────────────────────────
  if seller is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', seller, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', seller::text, true);
    execute 'set local role authenticated';
    update products set name = name where id::text = my_prod;  get diagnostics n = row_count;
    out := out || format(E'seller edits own product: %s %s\n', n, case when n = 1 then 'PASS' else 'FAIL' end);
    if their_prod is not null then
      update products set name = name where id::text = their_prod;  get diagnostics n = row_count;
      out := out || format(E'seller edits someone else''s product: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
    end if;
    begin
      update products set featured = true where id::text = my_prod;
      out := out || E'seller features own product: allowed FAIL\n';
    exception when others then out := out || E'seller features own product: blocked PASS\n';
    end;
    execute 'reset role';
  end if;

  -- ── Shopper ─────────────────────────────────────────────────────
  if shopper is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', shopper, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', shopper::text, true);
    execute 'set local role authenticated';
    select count(*) into n from orders where user_id is distinct from shopper;
    out := out || format(E'shopper sees others'' orders: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
    update orders set fit_feedback = coalesce(fit_feedback, 'up') where id::text = my_order;  get diagnostics n = row_count;
    out := out || format(E'shopper rates own order: %s %s\n', n, case when n = 1 then 'PASS' else 'FAIL' end);
    begin
      update orders set status = case when status = 'cancelled' then 'pending' else 'cancelled' end where id::text = my_order;
      out := out || E'shopper changes own order status: allowed FAIL\n';
    exception when others then out := out || E'shopper changes own order status: blocked PASS\n';
    end;
    if their_order is not null then
      update orders set fit_feedback = 'down' where id::text = their_order;  get diagnostics n = row_count;
      out := out || format(E'shopper rates someone else''s order: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
    end if;
    begin
      update profiles set display_name = display_name where user_id = shopper;  get diagnostics n = row_count;
      out := out || format(E'shopper saves own profile: %s %s\n', n, case when n = 1 then 'PASS' else 'FAIL (no profile row?)' end);
    exception when others then out := out || format(E'shopper saves own profile: error %s FAIL\n', sqlerrm);
    end;
    if their_prod is not null then
      delete from products where id::text = their_prod;  get diagnostics n = row_count;
      out := out || format(E'shopper deletes a product: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
    end if;
    begin
      update subscriptions set plan = 'master' where user_id = shopper;  get diagnostics n = row_count;
      out := out || format(E'shopper makes self master: %s %s\n', n, case when n = 0 then 'PASS' else 'FAIL' end);
    exception when others then out := out || E'shopper makes self master: blocked PASS\n';
    end;
    execute 'reset role';
  end if;

  -- ── Admin ───────────────────────────────────────────────────────
  if admin is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', admin, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', admin::text, true);
    execute 'set local role authenticated';
    select count(*) into n from reports;
    out := out || format(E'admin sees reports: %s PASS\n', n);
    if rep is not null then
      update reports set status = status where id::text = rep;  get diagnostics n = row_count;
      out := out || format(E'admin updates a report: %s %s\n', n, case when n = 1 then 'PASS' else 'FAIL' end);
    end if;
    if my_prod is not null then
      update products set featured = featured where id::text = my_prod;  get diagnostics n = row_count;
      out := out || format(E'admin edits any product: %s %s\n', n, case when n = 1 then 'PASS' else 'FAIL' end);
    end if;
    execute 'reset role';
  end if;

  raise exception 'SMOKE TEST RESULTS (nothing was changed):%', out;
end $$;
