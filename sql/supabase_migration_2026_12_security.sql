-- ============================================================
-- SureFit security migration (December 2026)
-- Run this once in the Supabase SQL Editor, after
-- supabase_stock_functions.sql. Safe to run more than once.
--
-- What it does:
--   1. Rejects zero or negative quantities in reserve_stock / release_stock.
--   2. Stops browsers from calling the stock and discount functions.
--      Only the API (service role) can call them now.
--   3. Adds cart_reservations so the server knows exactly how much stock
--      each shopper is holding, and can only give back what they hold.
--   4. Fixes the activity_logs policies (invalid syntax, and anyone
--      could insert fake audit entries).
--   5. Upper-cases discount codes so exact matching works.
-- ============================================================

-- ── 1. Stock functions with a quantity guard ─────────────────
CREATE OR REPLACE FUNCTION reserve_stock(
  p_id    text,
  p_qty   int,
  p_size  text DEFAULT NULL,
  p_color text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_current  integer;
  v_new      integer;
  v_ss       jsonb;
  v_variants jsonb;
  v_variant  jsonb;
BEGIN
  IF p_qty IS NULL OR p_qty <= 0 THEN
    RAISE EXCEPTION 'quantity must be a positive whole number';
  END IF;
  PERFORM 1 FROM products WHERE id::text = p_id FOR UPDATE;

  -- Variant-level stock (colour + size)
  IF p_color IS NOT NULL AND p_size IS NOT NULL THEN
    SELECT COALESCE(variants, '[]'::jsonb)
      INTO v_variants FROM products WHERE id::text = p_id;
    SELECT elem INTO v_variant
      FROM jsonb_array_elements(v_variants) AS t(elem)
      WHERE elem->>'color' = p_color LIMIT 1;
    IF v_variant IS NULL THEN
      RETURN '{"ok":true,"available":null}'::jsonb;
    END IF;
    v_ss := COALESCE(v_variant->'size_stock', '{}'::jsonb);
    IF NOT (v_ss ? p_size) THEN
      RETURN '{"ok":true,"available":null}'::jsonb;
    END IF;
    v_current := COALESCE(CAST(v_ss ->> p_size AS integer), 0);
    IF v_current < p_qty THEN
      RETURN jsonb_build_object('ok', false, 'available', v_current);
    END IF;
    v_new := v_current - p_qty;
    UPDATE products
      SET variants = (
        SELECT jsonb_agg(
          CASE WHEN (elem->>'color') = p_color
            THEN jsonb_set(elem, ARRAY['size_stock', p_size], to_jsonb(v_new))
            ELSE elem END)
        FROM jsonb_array_elements(v_variants) AS t(elem))
      WHERE id::text = p_id;
    RETURN jsonb_build_object('ok', true, 'available', v_new);
  END IF;

  -- Product-level size_stock
  IF p_size IS NOT NULL THEN
    SELECT COALESCE(size_stock, '{}'::jsonb)
      INTO v_ss FROM products WHERE id::text = p_id;
    v_current := COALESCE(CAST(v_ss ->> p_size AS integer), 0);
    IF v_current < p_qty THEN
      RETURN jsonb_build_object('ok', false, 'available', v_current);
    END IF;
    v_new := v_current - p_qty;
    UPDATE products
      SET size_stock = jsonb_set(v_ss, ARRAY[p_size], to_jsonb(v_new))
      WHERE id::text = p_id;
    RETURN jsonb_build_object('ok', true, 'available', v_new);
  END IF;

  -- Product-level qty stock
  SELECT stock_qty INTO v_current FROM products WHERE id::text = p_id;
  IF v_current IS NULL THEN
    RETURN '{"ok":true,"available":null}'::jsonb;
  END IF;
  IF v_current < p_qty THEN
    RETURN jsonb_build_object('ok', false, 'available', v_current);
  END IF;
  v_new := v_current - p_qty;
  UPDATE products SET stock_qty = v_new WHERE id::text = p_id;
  RETURN jsonb_build_object('ok', true, 'available', v_new);
END;
$$;



CREATE OR REPLACE FUNCTION release_stock(
  p_id    text,
  p_qty   int,
  p_size  text DEFAULT NULL,
  p_color text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_ss       jsonb;
  v_qty      integer;
  v_variants jsonb;
BEGIN
  IF p_qty IS NULL OR p_qty <= 0 THEN
    RAISE EXCEPTION 'quantity must be a positive whole number';
  END IF;
  -- Variant-level stock (colour + size)
  IF p_color IS NOT NULL AND p_size IS NOT NULL THEN
    SELECT COALESCE(variants, '[]'::jsonb)
      INTO v_variants FROM products WHERE id::text = p_id;
    UPDATE products
      SET variants = (
        SELECT jsonb_agg(
          CASE WHEN (elem->>'color') = p_color
            THEN jsonb_set(elem, ARRAY['size_stock', p_size],
              to_jsonb(COALESCE(CAST(elem->'size_stock' ->> p_size AS integer), 0) + p_qty))
            ELSE elem END)
        FROM jsonb_array_elements(v_variants) AS t(elem))
      WHERE id::text = p_id;
    RETURN;
  END IF;

  -- Product-level size_stock
  IF p_size IS NOT NULL THEN
    SELECT COALESCE(size_stock, '{}'::jsonb)
      INTO v_ss FROM products WHERE id::text = p_id;
    v_qty := COALESCE(CAST(v_ss ->> p_size AS integer), 0);
    UPDATE products
      SET size_stock = jsonb_set(v_ss, ARRAY[p_size], to_jsonb(v_qty + p_qty))
      WHERE id::text = p_id;
    RETURN;
  END IF;

  -- Product-level qty stock
  UPDATE products
    SET stock_qty = COALESCE(stock_qty, 0) + p_qty
    WHERE id::text = p_id;
END;
$$;


-- ── 2. Only the API may call these ───────────────────────────
-- use_discount_code counts each use of a code and enforces max_uses.
-- (It was missing from some databases, so it's created here.)
CREATE OR REPLACE FUNCTION use_discount_code(code_id uuid)
RETURNS boolean
LANGUAGE plpgsql
AS $$
DECLARE
  updated_rows integer;
BEGIN
  UPDATE discount_codes
  SET used_count = used_count + 1
  WHERE id = code_id
    AND (max_uses IS NULL OR used_count < max_uses);
  GET DIAGNOSTICS updated_rows = ROW_COUNT;
  RETURN updated_rows > 0;
END;
$$;

-- Revoke browser access from every version of these functions, including
-- older overloads such as reserve_stock(uuid, integer) that some databases
-- still have (some of those run as SECURITY DEFINER and skip RLS).
DO $$
DECLARE
  f regprocedure;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname IN ('reserve_stock', 'release_stock', 'use_discount_code')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END;
$$;


-- ── 3. Cart reservations ─────────────────────────────────────
-- One row per cart line. size/color use '' instead of NULL so the
-- unique key works. rpc_size/rpc_color are the arguments that were
-- passed to reserve_stock (they can differ from the cart line, e.g.
-- products that only track a total quantity). tracked = false means
-- the product had unlimited stock for this line, so nothing to give back.
CREATE TABLE IF NOT EXISTS public.cart_reservations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id  text NOT NULL,
  size        text NOT NULL DEFAULT '',
  color       text NOT NULL DEFAULT '',
  qty         int  NOT NULL CHECK (qty > 0),
  tracked     boolean NOT NULL DEFAULT false,
  rpc_size    text,
  rpc_color   text,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id, size, color)
);
CREATE INDEX IF NOT EXISTS cart_reservations_expires_idx ON public.cart_reservations (expires_at);

ALTER TABLE public.cart_reservations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "cart_res_select_own" ON public.cart_reservations;
CREATE POLICY "cart_res_select_own" ON public.cart_reservations
  FOR SELECT USING (auth.uid() = user_id);
-- No insert/update/delete policies: only the API writes this table.


-- Reserve p_qty more units for one cart line.
CREATE OR REPLACE FUNCTION cart_reserve(
  p_user      uuid,
  p_product   text,
  p_size      text,
  p_color     text,
  p_qty       int,
  p_tracked   boolean,
  p_rpc_size  text,
  p_rpc_color text,
  p_ttl_minutes int DEFAULT 20,
  p_max_qty   int DEFAULT 10
)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_held int;
  v_res  jsonb;
BEGIN
  IF p_qty IS NULL OR p_qty <= 0 THEN
    RAISE EXCEPTION 'quantity must be a positive whole number';
  END IF;

  SELECT COALESCE(SUM(qty), 0) INTO v_held
    FROM cart_reservations
   WHERE user_id = p_user AND product_id = p_product
     AND size = COALESCE(p_size, '') AND color = COALESCE(p_color, '');

  IF v_held + p_qty > p_max_qty THEN
    RETURN jsonb_build_object('ok', false, 'error', 'limit', 'held', v_held, 'max', p_max_qty);
  END IF;

  IF p_tracked THEN
    v_res := reserve_stock(p_product, p_qty, p_rpc_size, p_rpc_color);
    IF NOT COALESCE((v_res->>'ok')::boolean, false) THEN
      RETURN v_res;
    END IF;
  ELSE
    v_res := '{"ok":true,"available":null}'::jsonb;
  END IF;

  INSERT INTO cart_reservations
    (user_id, product_id, size, color, qty, tracked, rpc_size, rpc_color, expires_at)
  VALUES
    (p_user, p_product, COALESCE(p_size, ''), COALESCE(p_color, ''), p_qty,
     p_tracked, p_rpc_size, p_rpc_color, now() + make_interval(mins => p_ttl_minutes))
  ON CONFLICT (user_id, product_id, size, color) DO UPDATE
    SET qty = cart_reservations.qty + EXCLUDED.qty,
        expires_at = EXCLUDED.expires_at;

  RETURN v_res;
END;
$$;


-- Give back up to p_qty units for one cart line (NULL = all of it).
-- Returns how many units were released. Never releases more than held.
CREATE OR REPLACE FUNCTION cart_release(
  p_user    uuid,
  p_product text,
  p_size    text,
  p_color   text,
  p_qty     int DEFAULT NULL
)
RETURNS int
LANGUAGE plpgsql
AS $$
DECLARE
  r cart_reservations%ROWTYPE;
  n int;
BEGIN
  SELECT * INTO r FROM cart_reservations
   WHERE user_id = p_user AND product_id = p_product
     AND size = COALESCE(p_size, '') AND color = COALESCE(p_color, '')
   FOR UPDATE;
  IF NOT FOUND THEN RETURN 0; END IF;

  n := LEAST(COALESCE(p_qty, r.qty), r.qty);
  IF n <= 0 THEN RETURN 0; END IF;

  IF r.tracked THEN
    PERFORM release_stock(r.product_id, n, r.rpc_size, r.rpc_color);
  END IF;

  IF n >= r.qty THEN
    DELETE FROM cart_reservations WHERE id = r.id;
  ELSE
    UPDATE cart_reservations SET qty = qty - n WHERE id = r.id;
  END IF;
  RETURN n;
END;
$$;


-- Give back stock for reservations that have timed out.
CREATE OR REPLACE FUNCTION cart_sweep_expired(p_limit int DEFAULT 200)
RETURNS int
LANGUAGE plpgsql
AS $$
DECLARE
  r record;
  n int := 0;
BEGIN
  FOR r IN
    DELETE FROM cart_reservations
     WHERE id IN (
       SELECT id FROM cart_reservations
        WHERE expires_at < now()
        ORDER BY expires_at
        LIMIT p_limit
        FOR UPDATE SKIP LOCKED)
    RETURNING *
  LOOP
    IF r.tracked THEN
      PERFORM release_stock(r.product_id, r.qty, r.rpc_size, r.rpc_color);
    END IF;
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;

REVOKE EXECUTE ON FUNCTION cart_reserve(uuid, text, text, text, int, boolean, text, text, int, int) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION cart_release(uuid, text, text, text, int) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION cart_sweep_expired(int)                   FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION cart_reserve(uuid, text, text, text, int, boolean, text, text, int, int) TO service_role;
GRANT  EXECUTE ON FUNCTION cart_release(uuid, text, text, text, int) TO service_role;
GRANT  EXECUTE ON FUNCTION cart_sweep_expired(int)                   TO service_role;


-- ── 4. activity_logs policies ────────────────────────────────
-- Logs are written by /api/activity-logs with the service role, so
-- browsers never need to insert directly.
DROP POLICY IF EXISTS "authenticated_can_insert_logs" ON public.activity_logs;
DROP POLICY IF EXISTS "admins_can_read_logs" ON public.activity_logs;
CREATE POLICY "admins_can_read_logs" ON public.activity_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions
      WHERE user_id = auth.uid() AND plan IN ('admin', 'master')
    )
  );


-- ── 5. Discount codes are matched exactly, in upper case ─────
-- New codes are already saved in upper case. This fixes any older ones.
-- If this line errors with a duplicate key, two codes differ only by
-- case: rename one of them and run this line again.
UPDATE public.discount_codes SET code = upper(trim(code)) WHERE code <> upper(trim(code));
