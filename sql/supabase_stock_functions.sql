-- Run this file in your Supabase SQL Editor after supabase_migrations.sql.
-- Contains: reserve_stock, release_stock, all schema additions, and storage policies.

-- ── reserve_stock ──────────────────────────────────────────────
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


-- ── release_stock ──────────────────────────────────────────────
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


-- ── body_twins: shoe size column ───────────────────────────────
ALTER TABLE public.body_twins ADD COLUMN IF NOT EXISTS shoe_size_eu float;


-- ── return_requests table ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.return_requests (
  id                uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id          text        NOT NULL,
  user_id           uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_id          uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  reason_type       text        NOT NULL CHECK (reason_type IN ('wrong_size','defective','changed_mind','not_as_described','other')),
  reason_text       text        NOT NULL,
  image_urls        text[]      DEFAULT '{}',
  status            text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  business_response text,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rr_select_own" ON public.return_requests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "rr_insert_own" ON public.return_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);


-- ── use_discount_code ─────────────────────────────────────────
-- Atomically increments used_count only when still within max_uses.
-- Returns true if the use was accepted, false if the limit was already reached.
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


-- ── body_twins: inseam and shoulder columns ───────────────────
ALTER TABLE public.body_twins
  ADD COLUMN IF NOT EXISTS inseam_cm   float,
  ADD COLUMN IF NOT EXISTS shoulder_cm float;


-- ── orders: fit feedback columns ──────────────────────────────
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS fit_feedback text CHECK (fit_feedback IN ('up', 'down')),
  ADD COLUMN IF NOT EXISTS fit_note     text;


-- ── activity_logs table ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id          bigserial PRIMARY KEY,
  actor_id    uuid,
  actor_email text,
  actor_plan  text,
  action      text        NOT NULL,
  target_type text,
  target_id   text,
  target_name text,
  metadata    jsonb,
  created_at  timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS activity_logs_created_at_idx ON public.activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS activity_logs_actor_id_idx   ON public.activity_logs (actor_id);
CREATE INDEX IF NOT EXISTS activity_logs_action_idx     ON public.activity_logs (action);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_read_logs" ON public.activity_logs;
CREATE POLICY "admins_can_read_logs" ON public.activity_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions
      WHERE user_id = auth.uid() AND plan IN ('admin', 'master')
    )
  );

-- Logs are inserted by /api/activity-logs with the service role, so there is
-- deliberately no INSERT policy for browsers.
DROP POLICY IF EXISTS "authenticated_can_insert_logs" ON public.activity_logs;


-- ── storage: return-images upload policy ──────────────────────
CREATE POLICY "auth_upload_return_images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'return-images');


-- ── profiles: configurable low-stock alert threshold ─────────
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS low_stock_threshold int DEFAULT 3;


-- ── stock_notifications: bell alerts for OOS sizes ────────────
CREATE TABLE IF NOT EXISTS public.stock_notifications (
  id         bigserial PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  size       text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, product_id, size)
);

ALTER TABLE public.stock_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_select_own_stock_notifs" ON public.stock_notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "users_insert_own_stock_notifs" ON public.stock_notifications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users_delete_own_stock_notifs" ON public.stock_notifications
  FOR DELETE USING (auth.uid() = user_id);
