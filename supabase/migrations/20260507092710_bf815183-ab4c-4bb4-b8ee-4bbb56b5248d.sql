
-- Event configs (singletons keyed by type)
CREATE TABLE public.event_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL UNIQUE CHECK (event_type IN ('checkin','spin','magic_box')),
  enabled boolean NOT NULL DEFAULT true,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can read event_configs"
  ON public.event_configs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert event_configs"
  ON public.event_configs FOR INSERT TO authenticated WITH CHECK (is_admin(auth.uid()));
CREATE POLICY "Admins can update event_configs"
  ON public.event_configs FOR UPDATE TO authenticated USING (is_admin(auth.uid()));
CREATE POLICY "Admins can delete event_configs"
  ON public.event_configs FOR DELETE TO authenticated USING (is_admin(auth.uid()));

-- Event assignments (which users may participate)
CREATE TABLE public.event_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  user_name text NOT NULL DEFAULT '',
  event_type text NOT NULL CHECK (event_type IN ('checkin','spin','magic_box')),
  -- For magic_box: admin pre-picks tier (key from config tiers)
  forced_outcome text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, event_type)
);

ALTER TABLE public.event_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read event_assignments"
  ON public.event_assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert event_assignments"
  ON public.event_assignments FOR INSERT TO authenticated WITH CHECK (is_admin(auth.uid()));
CREATE POLICY "Admins can update event_assignments"
  ON public.event_assignments FOR UPDATE TO authenticated USING (is_admin(auth.uid()));
CREATE POLICY "Admins can delete event_assignments"
  ON public.event_assignments FOR DELETE TO authenticated USING (is_admin(auth.uid()));

-- Event claims (history)
CREATE TABLE public.event_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  event_type text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  result text NOT NULL DEFAULT '',
  claimed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read event_claims"
  ON public.event_claims FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert event_claims"
  ON public.event_claims FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admins can delete event_claims"
  ON public.event_claims FOR DELETE TO authenticated USING (is_admin(auth.uid()));

-- Seed defaults
INSERT INTO public.event_configs (event_type, enabled, config) VALUES
('checkin', false, '{"interval_hours": 24, "reward": 1}'::jsonb),
('spin', false, '{"interval_hours": 24, "segments": [
  {"label":"$0.50","amount":0.5,"color":"#f59e0b"},
  {"label":"$1","amount":1,"color":"#10b981"},
  {"label":"Lose","amount":0,"color":"#ef4444"},
  {"label":"$2","amount":2,"color":"#8b5cf6"},
  {"label":"$0.25","amount":0.25,"color":"#3b82f6"},
  {"label":"Lose","amount":0,"color":"#ef4444"}
]}'::jsonb),
('magic_box', false, '{"interval_hours": 24, "tiers": [
  {"key":"bronze","label":"Bronze","amount":0.5,"icon":"🥉"},
  {"key":"silver","label":"Silver","amount":1.5,"icon":"🥈"},
  {"key":"gold","label":"Gold","amount":3,"icon":"🥇"}
]}'::jsonb);
