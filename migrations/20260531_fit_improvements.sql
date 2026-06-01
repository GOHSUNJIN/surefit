-- ── Body twins: inseam and shoulder width columns ─────────────────────────
ALTER TABLE public.body_twins
  ADD COLUMN IF NOT EXISTS inseam_cm   float,
  ADD COLUMN IF NOT EXISTS shoulder_cm float;

-- ── Orders: fit feedback columns ───────────────────────────────────────────
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS fit_feedback text CHECK (fit_feedback IN ('up', 'down')),
  ADD COLUMN IF NOT EXISTS fit_note     text;

-- ── Activity logs table ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id          bigserial PRIMARY KEY,
  actor_id    uuid,
  actor_email text,
  actor_plan  text,
  action      text NOT NULL,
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

-- Admins and masters can read all logs
CREATE POLICY IF NOT EXISTS "admins_can_read_logs" ON public.activity_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions
      WHERE user_id = auth.uid() AND plan IN ('admin', 'master')
    )
  );

-- Any authenticated user can insert logs (actor validated server-side)
CREATE POLICY IF NOT EXISTS "authenticated_can_insert_logs" ON public.activity_logs
  FOR INSERT WITH CHECK (true);
