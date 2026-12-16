CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read platform_settings" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "Admins can insert platform_settings" ON public.platform_settings FOR INSERT TO authenticated WITH CHECK (is_admin(auth.uid()));
CREATE POLICY "Admins can update platform_settings" ON public.platform_settings FOR UPDATE TO authenticated USING (is_admin(auth.uid()));
CREATE POLICY "Admins can delete platform_settings" ON public.platform_settings FOR DELETE TO authenticated USING (is_admin(auth.uid()));

-- Seed wallet addresses with current defaults
INSERT INTO public.platform_settings (key, value) VALUES (
  'wallet_addresses',
  '{"btc":"bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh","eth":"0x71C7656EC7ab88b098defB751B7401B5f6d8976F","usdt_trc":"TN2YqU6VPnMBKbp6GbZKpNcAqJx7ZwGh9A","usdt_erc":"0x71C7656EC7ab88b098defB751B7401B5f6d8976F","bnb":"bnb1grpf0955h0ykzq3ar5nmum7y6gdfl6lxfn46h2"}'::jsonb
) ON CONFLICT (key) DO NOTHING;

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.platform_settings;