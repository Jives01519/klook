
-- Upgrade targets table
CREATE TABLE public.upgrade_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL UNIQUE,
  target_level TEXT NOT NULL,
  set_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.upgrade_targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read upgrade_targets" ON public.upgrade_targets
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert upgrade_targets" ON public.upgrade_targets
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update upgrade_targets" ON public.upgrade_targets
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete upgrade_targets" ON public.upgrade_targets
  FOR DELETE TO authenticated USING (true);

-- Upgrade requests table
CREATE TABLE public.upgrade_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL DEFAULT '',
  current_level TEXT NOT NULL,
  target_level TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.upgrade_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read upgrade_requests" ON public.upgrade_requests
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert upgrade_requests" ON public.upgrade_requests
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update upgrade_requests" ON public.upgrade_requests
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete upgrade_requests" ON public.upgrade_requests
  FOR DELETE TO authenticated USING (true);
