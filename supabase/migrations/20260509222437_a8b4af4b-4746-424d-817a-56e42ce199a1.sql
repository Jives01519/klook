CREATE TABLE public.user_wallets (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL,
  label text NOT NULL DEFAULT '',
  crypto text NOT NULL,
  address text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.user_wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read user_wallets"
  ON public.user_wallets FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert user_wallets"
  ON public.user_wallets FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated can update user_wallets"
  ON public.user_wallets FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Authenticated can delete user_wallets"
  ON public.user_wallets FOR DELETE TO authenticated USING (true);

CREATE INDEX idx_user_wallets_user_id ON public.user_wallets(user_id);