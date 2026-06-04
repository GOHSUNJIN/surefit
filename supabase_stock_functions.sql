-- Paste each block separately into Supabase SQL Editor and run.
-- Contains: reserve_stock, release_stock, schema additions, and storage policies.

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


-- ── storage: return-images upload policy ──────────────────────
CREATE POLICY "auth_upload_return_images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'return-images');
