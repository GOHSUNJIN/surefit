-- Paste each block separately into Supabase SQL Editor and run.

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
