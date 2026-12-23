-- One-time bootstrap for a fresh Supabase project.
-- Combines the migration files below in chronological filename order.
-- Do not run against a database where these migrations have already been applied.

-- -----------------------------------------------------------------------------
-- Migration: 20260331024747_da99e23a-10f1-41f7-ad2a-079e07517e30.sql
-- -----------------------------------------------------------------------------

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  username TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  membership TEXT NOT NULL DEFAULT 'normal',
  balance NUMERIC NOT NULL DEFAULT 0,
  credit_score INTEGER NOT NULL DEFAULT 0,
  referred_by TEXT DEFAULT '',
  invitation_code TEXT NOT NULL DEFAULT '',
  location TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  transaction_password TEXT NOT NULL DEFAULT '',
  avatar_url TEXT DEFAULT '',
  is_training BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  on_hold_balance NUMERIC NOT NULL DEFAULT 0,
  negative_cleared BOOLEAN NOT NULL DEFAULT false,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Allow insert for authenticated" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _inv_code TEXT;
BEGIN
  _inv_code := 'SH' || upper(substr(md5(random()::text), 1, 6));
  INSERT INTO public.profiles (user_id, name, username, email, transaction_password, invitation_code, balance)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'username', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'transaction_password', ''),
    _inv_code,
    COALESCE((NEW.raw_user_meta_data->>'initial_balance')::numeric, 0)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Transactions table
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  crypto TEXT NOT NULL DEFAULT '',
  amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  tracking TEXT DEFAULT '',
  date TEXT DEFAULT '',
  tx_hash TEXT DEFAULT '',
  proof_image TEXT DEFAULT '',
  wallet_address TEXT DEFAULT '',
  upgrade_to TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read transactions" ON public.transactions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert transactions" ON public.transactions
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update transactions" ON public.transactions
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete transactions" ON public.transactions
  FOR DELETE TO authenticated USING (true);

-- Submissions table
CREATE TABLE public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  product_name TEXT NOT NULL DEFAULT '',
  product_image TEXT DEFAULT '',
  cost NUMERIC NOT NULL DEFAULT 0,
  commission NUMERIC NOT NULL DEFAULT 0,
  profit NUMERIC NOT NULL DEFAULT 0,
  rating INTEGER,
  review TEXT DEFAULT '',
  submitted_at TEXT DEFAULT '',
  "group" TEXT DEFAULT '',
  is_premium BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read submissions" ON public.submissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert submissions" ON public.submissions
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can delete submissions" ON public.submissions
  FOR DELETE TO authenticated USING (true);

-- Task assignments table
CREATE TABLE public.task_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL UNIQUE,
  user_name TEXT NOT NULL DEFAULT '',
  membership TEXT NOT NULL DEFAULT 'normal',
  max_submissions INTEGER NOT NULL DEFAULT 0,
  premium_tasks INTEGER NOT NULL DEFAULT 0,
  assigned_group TEXT DEFAULT '',
  premium_product JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.task_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read task_assignments" ON public.task_assignments
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert task_assignments" ON public.task_assignments
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update task_assignments" ON public.task_assignments
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete task_assignments" ON public.task_assignments
  FOR DELETE TO authenticated USING (true);

-- Chat messages table
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT '',
  text TEXT DEFAULT '',
  file_url TEXT DEFAULT '',
  file_name TEXT DEFAULT '',
  file_type TEXT DEFAULT '',
  "timestamp" TIMESTAMPTZ NOT NULL DEFAULT now(),
  read BOOLEAN NOT NULL DEFAULT false,
  deleted_for_all BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read chat_messages" ON public.chat_messages
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert chat_messages" ON public.chat_messages
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update chat_messages" ON public.chat_messages
  FOR UPDATE TO authenticated USING (true);

-- Enable realtime for chat
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

-- -----------------------------------------------------------------------------
-- Migration: 20260331024812_0d7a0011-3a20-4ae2-b9da-35d1e416e981.sql
-- -----------------------------------------------------------------------------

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

-- -----------------------------------------------------------------------------
-- Migration: 20260331024833_c43ed6f0-b09c-4ad1-b544-6a07a8f1f9d5.sql
-- -----------------------------------------------------------------------------

-- Carousel products table
CREATE TABLE public.carousel_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT '',
  price NUMERIC NOT NULL DEFAULT 0,
  image TEXT DEFAULT '',
  brand TEXT DEFAULT '',
  tag TEXT DEFAULT '',
  rating NUMERIC DEFAULT 0,
  reviews INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  sold INTEGER DEFAULT 0,
  level TEXT DEFAULT 'normal',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.carousel_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read carousel_products" ON public.carousel_products
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert carousel_products" ON public.carousel_products
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update carousel_products" ON public.carousel_products
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete carousel_products" ON public.carousel_products
  FOR DELETE TO authenticated USING (true);

-- Warehouse edits table
CREATE TABLE public.warehouse_edits (
  id TEXT PRIMARY KEY,
  level TEXT NOT NULL DEFAULT '',
  day TEXT NOT NULL DEFAULT '',
  grp TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  image TEXT DEFAULT '',
  price NUMERIC NOT NULL DEFAULT 0,
  description TEXT DEFAULT '',
  commission NUMERIC NOT NULL DEFAULT 0,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  is_added BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.warehouse_edits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read warehouse_edits" ON public.warehouse_edits
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert warehouse_edits" ON public.warehouse_edits
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update warehouse_edits" ON public.warehouse_edits
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete warehouse_edits" ON public.warehouse_edits
  FOR DELETE TO authenticated USING (true);

-- -----------------------------------------------------------------------------
-- Migration: 20260331031104_683f8e13-6484-4b58-ad70-4c6f04c4709b.sql
-- -----------------------------------------------------------------------------

-- Allow admin users to read all profiles
CREATE POLICY "Admins can read all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

-- Allow admin users to update all profiles
CREATE POLICY "Admins can update all profiles"
ON public.profiles FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

-- Allow admin users to delete profiles
CREATE POLICY "Admins can delete profiles"
ON public.profiles FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

-- Enable realtime for profiles table
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

-- -----------------------------------------------------------------------------
-- Migration: 20260331031119_a5fe346d-3873-4759-93c8-68cc86ca8b32.sql
-- -----------------------------------------------------------------------------

-- Create a security definer function to check admin role (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = _user_id AND role = 'admin'
  )
$$;

-- Drop the recursive policies
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;

-- Re-create using the security definer function
CREATE POLICY "Admins can read all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can update all profiles"
ON public.profiles FOR UPDATE
TO authenticated
USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can delete profiles"
ON public.profiles FOR DELETE
TO authenticated
USING (public.is_admin(auth.uid()));

-- -----------------------------------------------------------------------------
-- Migration: 20260331031153_a6ad53b0-b57f-4955-a0fd-0516c25e0645.sql
-- -----------------------------------------------------------------------------

-- Assign the configured Klook account the super_admin role on signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _inv_code TEXT;
  _role TEXT;
BEGIN
  _inv_code := 'SH' || upper(substr(md5(random()::text), 1, 6));
  
  -- Set the configured super admin role for the Klook admin account
  IF lower(coalesce(NEW.email, '')) = 'klook@admin.com' THEN
    _role := 'super_admin';
  ELSE
    _role := 'user';
  END IF;

  INSERT INTO public.profiles (user_id, name, username, email, transaction_password, invitation_code, balance, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'username', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'transaction_password', ''),
    _inv_code,
    COALESCE((NEW.raw_user_meta_data->>'initial_balance')::numeric, 0),
    _role
  );
  RETURN NEW;
END;
$function$;

-- -----------------------------------------------------------------------------
-- Migration: 20260331103218_50373e46-12dc-4e16-be25-953e4be73729.sql
-- -----------------------------------------------------------------------------
-- Create storage bucket for hero videos
INSERT INTO storage.buckets (id, name, public)
VALUES ('hero-videos', 'hero-videos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to read hero videos
CREATE POLICY "Public can read hero videos"
ON storage.objects FOR SELECT
USING (bucket_id = 'hero-videos');

-- Allow authenticated users to upload hero videos
CREATE POLICY "Authenticated can upload hero videos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hero-videos');

-- Allow authenticated users to delete hero videos
CREATE POLICY "Authenticated can delete hero videos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'hero-videos');

-- -----------------------------------------------------------------------------
-- Migration: 20260331113206_c385c6d3-dd71-42a9-a3ee-a73a2fbfb038.sql
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_email_by_username(_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email FROM public.profiles WHERE username = _username LIMIT 1;
$$;

-- -----------------------------------------------------------------------------
-- Migration: 20260403053430_2d9ed4f0-1924-467a-847b-6cfad4fe80de.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ALTER COLUMN credit_score SET DEFAULT 100;

-- -----------------------------------------------------------------------------
-- Migration: 20260403061505_b6801760-cee4-4afa-b57c-883ad954441f.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_commission_enabled boolean NOT NULL DEFAULT false;

-- -----------------------------------------------------------------------------
-- Migration: 20260403071347_7a4bd851-62f0-4583-be86-f63810352996.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.task_assignments ADD COLUMN IF NOT EXISTS is_manual boolean NOT NULL DEFAULT false;

-- -----------------------------------------------------------------------------
-- Migration: 20260403085023_e75da5cd-6ae5-4922-b7cb-0db1f770d3ad.sql
-- -----------------------------------------------------------------------------

CREATE TABLE public.content_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL DEFAULT 'announcement',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  expires_at DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;

-- Anyone can read active content
CREATE POLICY "Anyone can read active content"
  ON public.content_items FOR SELECT
  USING (true);

-- Only admins can insert
CREATE POLICY "Admins can insert content"
  ON public.content_items FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

-- Only admins can update
CREATE POLICY "Admins can update content"
  ON public.content_items FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- Only admins can delete
CREATE POLICY "Admins can delete content"
  ON public.content_items FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- Seed default content
INSERT INTO public.content_items (type, title, message) VALUES
  ('announcement', 'Priority Hotel Stay Reviews', '🎉 Diamond members now get priority review for their hotel stay activities!'),
  ('announcement', 'Maintenance', '📢 System maintenance scheduled for April 2nd, 2026.'),
  ('announcement', 'Hotel Stay Reviews', 'Submit your hotel stay reviews early to receive activity approval updates.'),
  ('notification', 'Scheduled Maintenance', 'System maintenance is scheduled for April 2nd, 2026. Expect brief downtime between 2:00–4:00 AM UTC.'),
  ('notification', 'Hotel Stay Review Approved', 'Your review for "Marina Bay Sands - Premier Suite" has been approved.'),
  ('review', 'Guest Stay Review', 'The hotel stay review process was clear and easy to follow.'),
  ('update', 'New Hotel Destinations', 'Explore new city stays and resort listings in our hotel review activities.');

-- -----------------------------------------------------------------------------
-- Migration: 20260507092710_bf815183-ab4c-4bb4-b8ee-4bbb56b5248d.sql
-- -----------------------------------------------------------------------------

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

-- -----------------------------------------------------------------------------
-- Migration: 20260508111726_000c1c7b-0ebf-41d1-b262-8fb0b9c10a13.sql
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS lifetime_submissions integer NOT NULL DEFAULT 0;

UPDATE public.profiles p
SET lifetime_submissions = COALESCE(s.cnt, 0)
FROM (
  SELECT user_id::text AS uid, COUNT(*)::int AS cnt FROM public.submissions GROUP BY user_id
) s
WHERE p.user_id::text = s.uid;

CREATE OR REPLACE FUNCTION public.increment_lifetime_submissions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
    SET lifetime_submissions = COALESCE(lifetime_submissions, 0) + 1
    WHERE user_id::text = NEW.user_id::text;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_lifetime_submissions ON public.submissions;
CREATE TRIGGER trg_increment_lifetime_submissions
AFTER INSERT ON public.submissions
FOR EACH ROW EXECUTE FUNCTION public.increment_lifetime_submissions();

CREATE OR REPLACE FUNCTION public.reset_lifetime_on_membership_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.membership IS DISTINCT FROM OLD.membership THEN
    NEW.lifetime_submissions := 0;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reset_lifetime_on_membership_change ON public.profiles;
CREATE TRIGGER trg_reset_lifetime_on_membership_change
BEFORE UPDATE OF membership ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.reset_lifetime_on_membership_change();

-- -----------------------------------------------------------------------------
-- Migration: 20260508121835_3e6f9ca9-6d5f-4d98-8b8e-0877d89408d6.sql
-- -----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('certificates', 'certificates', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Certificates are publicly viewable" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload certificates" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update certificates" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete certificates" ON storage.objects;

CREATE POLICY "Certificates are publicly viewable"
ON storage.objects FOR SELECT
USING (bucket_id = 'certificates');

CREATE POLICY "Authenticated users can upload certificates"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'certificates');

CREATE POLICY "Authenticated users can update certificates"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'certificates');

CREATE POLICY "Authenticated users can delete certificates"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'certificates');

-- -----------------------------------------------------------------------------
-- Migration: 20260509214608_7bc7bd45-d1ae-4857-9aea-646b216fbd06.sql
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- Migration: 20260509222437_a8b4af4b-4746-424d-817a-56e42ce199a1.sql
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- Migration: 20260510131926_5b2e0484-3feb-4f6d-b268-c6f892080645.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS login_password text NOT NULL DEFAULT '';

-- -----------------------------------------------------------------------------
-- Migration: 20260511005058_622b0e45-c383-4351-a49f-86b9d73a72dc.sql
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_login_email(_identifier text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(au.email, p.email)
  FROM public.profiles p
  LEFT JOIN auth.users au ON au.id = p.user_id
  WHERE lower(p.username) = lower(_identifier)
     OR lower(p.email) = lower(_identifier)
     OR lower(au.email) = lower(_identifier)
  ORDER BY
    CASE
      WHEN lower(p.username) = lower(_identifier) THEN 0
      WHEN lower(p.email) = lower(_identifier) THEN 1
      ELSE 2
    END
  LIMIT 1;
$$;

-- -----------------------------------------------------------------------------
-- Migration: 20260512065054_e9ae7dcf-a2c3-456f-b1fe-71883b092821.sql
-- -----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('warehouse-products', 'warehouse-products', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read warehouse-products" ON storage.objects;
CREATE POLICY "Public read warehouse-products"
ON storage.objects FOR SELECT
USING (bucket_id = 'warehouse-products');

DROP POLICY IF EXISTS "Admins insert warehouse-products" ON storage.objects;
CREATE POLICY "Admins insert warehouse-products"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'warehouse-products' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins update warehouse-products" ON storage.objects;
CREATE POLICY "Admins update warehouse-products"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'warehouse-products' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins delete warehouse-products" ON storage.objects;
CREATE POLICY "Admins delete warehouse-products"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'warehouse-products' AND public.is_admin(auth.uid()));

-- -----------------------------------------------------------------------------
-- Migration: 20260517020359_2b0de5d5-db98-47eb-9c40-8c3a23fe7173.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.submissions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.submissions;

-- -----------------------------------------------------------------------------
-- Migration: 20260720115224_625756da-7513-41b0-9e53-885e91aeb60c.sql
-- -----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.submissions TO authenticated;
GRANT ALL ON public.submissions TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_assignments TO authenticated;
GRANT ALL ON public.task_assignments TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.upgrade_requests TO authenticated;
GRANT ALL ON public.upgrade_requests TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.upgrade_targets TO authenticated;
GRANT ALL ON public.upgrade_targets TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_wallets TO authenticated;
GRANT ALL ON public.user_wallets TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.warehouse_edits TO authenticated;
GRANT ALL ON public.warehouse_edits TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.carousel_products TO authenticated;
GRANT ALL ON public.carousel_products TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_items TO authenticated;
GRANT ALL ON public.content_items TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_assignments TO authenticated;
GRANT ALL ON public.event_assignments TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_claims TO authenticated;
GRANT ALL ON public.event_claims TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_configs TO authenticated;
GRANT ALL ON public.event_configs TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;

CREATE OR REPLACE FUNCTION public.get_login_email(_identifier text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(au.email, p.email)
  FROM public.profiles p
  LEFT JOIN auth.users au ON au.id = p.user_id
  WHERE lower(p.username) = lower(_identifier)
     OR lower(p.email) = lower(_identifier)
     OR lower(au.email) = lower(_identifier)
  ORDER BY
    CASE
      WHEN lower(p.username) = lower(_identifier) THEN 0
      WHEN lower(p.email) = lower(_identifier) THEN 1
      ELSE 2
    END
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_login_email(text) TO authenticated, anon, service_role;

-- -----------------------------------------------------------------------------
-- Migration: 20260721211220_aa75be46-3fee-42ad-bdb1-0459f16df0f9.sql
-- -----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT EXECUTE ON FUNCTION public.get_login_email(text) TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Migration: 20260721211434_f329f917-0ba3-4d25-b38d-59e6879bad93.sql
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  tbl record;
BEGIN
  FOR tbl IN
    SELECT c.relname AS table_name
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'r'
      AND n.nspname = 'public'
      AND c.relname IN (
        'transactions',
        'submissions',
        'task_assignments',
        'upgrade_requests',
        'upgrade_targets',
        'user_wallets',
        'warehouse_edits',
        'carousel_products',
        'chat_messages',
        'content_items',
        'event_assignments',
        'event_claims',
        'event_configs',
        'platform_settings'
      )
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl.table_name);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', tbl.table_name);
  END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- Migration: 20260724171616_9e10b35b-3bf7-45fe-9827-fa668ccd2fb5.sql
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS profiles_lower_username_idx ON public.profiles (lower(username));
CREATE INDEX IF NOT EXISTS profiles_lower_email_idx ON public.profiles (lower(email));

CREATE OR REPLACE FUNCTION public.get_login_email(_identifier text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
  WITH matched_profile AS (
    SELECT p.user_id, p.email
    FROM public.profiles p
    WHERE lower(p.username) = lower(_identifier)
       OR lower(p.email) = lower(_identifier)
    ORDER BY
      CASE
        WHEN lower(p.username) = lower(_identifier) THEN 0
        WHEN lower(p.email) = lower(_identifier) THEN 1
        ELSE 2
      END
    LIMIT 1
  )
  SELECT COALESCE(au.email, mp.email)
  FROM matched_profile mp
  LEFT JOIN auth.users au ON au.id = mp.user_id
  LIMIT 1;
$function$;

-- -----------------------------------------------------------------------------
-- Migration: 20260724173141_bc422626-2b17-426e-9294-eccf0a2b7228.sql
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS chat_messages_timestamp_idx ON public.chat_messages (timestamp);
CREATE INDEX IF NOT EXISTS chat_messages_conversation_timestamp_idx ON public.chat_messages (conversation_id, timestamp);
CREATE INDEX IF NOT EXISTS chat_messages_unread_admin_idx ON public.chat_messages (read, deleted_for_all, sender_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS submissions_submitted_at_idx ON public.submissions (submitted_at DESC);
CREATE INDEX IF NOT EXISTS submissions_user_group_idx ON public.submissions (user_id, "group", submitted_at DESC);
CREATE INDEX IF NOT EXISTS submissions_user_submitted_at_idx ON public.submissions (user_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS profiles_joined_at_idx ON public.profiles (joined_at DESC);
CREATE INDEX IF NOT EXISTS warehouse_edits_level_day_grp_idx ON public.warehouse_edits (level, day, grp);
CREATE INDEX IF NOT EXISTS warehouse_edits_updated_at_idx ON public.warehouse_edits (updated_at DESC);

-- -----------------------------------------------------------------------------
-- Migration: 20260724181629_d8baef5d-33d1-49bb-910e-e22c476819ef.sql
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS profiles_training_created_at_idx ON public.profiles (is_training, created_at DESC);
CREATE INDEX IF NOT EXISTS profiles_invitation_code_idx ON public.profiles (invitation_code);
CREATE INDEX IF NOT EXISTS content_items_created_at_idx ON public.content_items (created_at DESC);
CREATE INDEX IF NOT EXISTS content_items_type_created_at_idx ON public.content_items (type, created_at DESC);
CREATE INDEX IF NOT EXISTS event_assignments_user_event_idx ON public.event_assignments (user_id, event_type);
CREATE INDEX IF NOT EXISTS event_claims_user_claimed_at_idx ON public.event_claims (user_id, claimed_at DESC);
CREATE INDEX IF NOT EXISTS user_wallets_user_crypto_idx ON public.user_wallets (user_id, crypto);

-- -----------------------------------------------------------------------------
-- Migration: 20260724182041_7caa6387-817d-454a-9475-21b38ff703f7.sql
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS chat_messages_conversation_timestamp_idx
  ON public.chat_messages (conversation_id, timestamp DESC)
  WHERE deleted_for_all = false;

CREATE INDEX IF NOT EXISTS chat_messages_unread_admin_idx
  ON public.chat_messages (read, timestamp DESC)
  WHERE deleted_for_all = false AND sender_id <> 'admin';

CREATE INDEX IF NOT EXISTS submissions_submitted_at_idx
  ON public.submissions (submitted_at DESC);

CREATE INDEX IF NOT EXISTS submissions_user_submitted_at_idx
  ON public.submissions (user_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS warehouse_edits_level_idx
  ON public.warehouse_edits (level);

CREATE INDEX IF NOT EXISTS warehouse_edits_updated_at_idx
  ON public.warehouse_edits (updated_at DESC);

CREATE INDEX IF NOT EXISTS profiles_training_created_at_idx
  ON public.profiles (is_training, joined_at DESC);

CREATE INDEX IF NOT EXISTS user_wallets_user_crypto_idx
  ON public.user_wallets (user_id, crypto);

CREATE INDEX IF NOT EXISTS content_items_type_active_created_idx
  ON public.content_items (type, active, created_at DESC);

CREATE OR REPLACE FUNCTION public.get_chat_conversation_summaries()
RETURNS TABLE (
  user_id text,
  user_name text,
  last_message text,
  last_time timestamp with time zone,
  unread_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH permitted AS (
    SELECT COALESCE(public.is_admin(auth.uid()), false) AS ok
  ),
  latest AS (
    SELECT DISTINCT ON (cm.conversation_id)
      cm.conversation_id,
      cm.sender_name,
      COALESCE(NULLIF(cm.text, ''), CASE WHEN cm.file_name IS NOT NULL AND cm.file_name <> '' THEN '📎 ' || cm.file_name ELSE '' END) AS message_text,
      cm.timestamp
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.deleted_for_all = false
    ORDER BY cm.conversation_id, cm.timestamp DESC
  ),
  latest_user AS (
    SELECT DISTINCT ON (cm.conversation_id)
      cm.conversation_id,
      cm.sender_name
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.deleted_for_all = false
      AND cm.sender_id <> 'admin'
    ORDER BY cm.conversation_id, cm.timestamp DESC
  ),
  unread AS (
    SELECT
      cm.conversation_id,
      count(*) AS unread_count
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.deleted_for_all = false
      AND cm.read = false
      AND cm.sender_id <> 'admin'
    GROUP BY cm.conversation_id
  )
  SELECT
    latest.conversation_id AS user_id,
    COALESCE(latest_user.sender_name, latest.sender_name, 'User') AS user_name,
    latest.message_text AS last_message,
    latest.timestamp AS last_time,
    COALESCE(unread.unread_count, 0) AS unread_count
  FROM latest
  LEFT JOIN latest_user ON latest_user.conversation_id = latest.conversation_id
  LEFT JOIN unread ON unread.conversation_id = latest.conversation_id
  ORDER BY latest.timestamp DESC
  LIMIT 250;
$$;

GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO service_role;

-- -----------------------------------------------------------------------------
-- Migration: 20260724212638_f13056ea-675c-47eb-b8d4-bc787a9201cb.sql
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS chat_messages_conversation_unread_idx
ON public.chat_messages (conversation_id, read, sender_id)
WHERE read = false;

-- -----------------------------------------------------------------------------
-- Migration: 20260729230626_321d121c-e144-4d0d-af97-4482876b2da8.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.event_assignments ADD COLUMN IF NOT EXISTS position integer;

-- -----------------------------------------------------------------------------
-- Migration: 20260730095153_960b5108-faff-4076-9068-7af64939bfd2.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.event_assignments ADD COLUMN IF NOT EXISTS tax_amount numeric;

-- -----------------------------------------------------------------------------
-- Migration: 20260730102708_dd020aa7-95cb-4024-accf-9cb0c17c7e08.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.event_assignments ADD COLUMN IF NOT EXISTS withdraw_enabled boolean NOT NULL DEFAULT true;

-- -----------------------------------------------------------------------------
-- Migration: 20261216183000_super_admin_rls_and_realtime.sql
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    JOIN auth.users AS auth_user ON auth_user.id = profile.user_id
    WHERE profile.user_id = _user_id
      AND (
        lower(coalesce(profile.role, '')) = 'admin'
        OR (
          lower(coalesce(profile.role, '')) = 'super_admin'
          AND lower(coalesce(auth_user.email, '')) = 'klook@admin.com'
        )
      )
  )
$$;

DO $$
DECLARE
  table_name text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH table_name IN ARRAY ARRAY[
      'task_assignments',
      'transactions',
      'content_items',
      'event_configs',
      'event_assignments',
      'event_claims',
      'warehouse_edits',
      'user_wallets'
    ]
    LOOP
      IF to_regclass(format('public.%I', table_name)) IS NOT NULL
        AND NOT EXISTS (
          SELECT 1
          FROM pg_publication_tables
          WHERE pubname = 'supabase_realtime'
            AND schemaname = 'public'
            AND tablename = table_name
        )
      THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', table_name);
      END IF;
    END LOOP;
  END IF;
END
$$;

-- -----------------------------------------------------------------------------
-- Migration: 20261217000000_persistent_chat_history_and_access.sql
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can read chat_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Authenticated users can insert chat_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Authenticated users can update chat_messages" ON public.chat_messages;

CREATE POLICY "Users and admins can read chat messages"
ON public.chat_messages
FOR SELECT TO authenticated
USING (
  conversation_id = auth.uid()::text
  OR public.is_admin(auth.uid())
);

CREATE POLICY "Users and admins can send chat messages"
ON public.chat_messages
FOR INSERT TO authenticated
WITH CHECK (
  (conversation_id = auth.uid()::text AND sender_id = auth.uid()::text)
  OR (public.is_admin(auth.uid()) AND sender_id = 'admin')
);

CREATE POLICY "Users and admins can update chat messages"
ON public.chat_messages
FOR UPDATE TO authenticated
USING (
  conversation_id = auth.uid()::text
  OR public.is_admin(auth.uid())
)
WITH CHECK (
  conversation_id = auth.uid()::text
  OR public.is_admin(auth.uid())
);

REVOKE UPDATE ON public.chat_messages FROM authenticated;
GRANT UPDATE (read) ON public.chat_messages TO authenticated;

CREATE INDEX IF NOT EXISTS chat_messages_conversation_created_at_idx
  ON public.chat_messages (conversation_id, created_at, id);

CREATE OR REPLACE FUNCTION public.get_chat_conversation_summaries()
RETURNS TABLE (
  user_id text,
  user_name text,
  last_message text,
  last_time timestamp with time zone,
  unread_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH permitted AS (
    SELECT COALESCE(public.is_admin(auth.uid()), false) AS ok
  ),
  latest AS (
    SELECT DISTINCT ON (cm.conversation_id)
      cm.conversation_id,
      cm.sender_name,
      COALESCE(NULLIF(cm.text, ''), CASE WHEN cm.file_name IS NOT NULL AND cm.file_name <> '' THEN '📎 ' || cm.file_name ELSE '' END) AS message_text,
      cm.created_at
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
    ORDER BY cm.conversation_id, cm.created_at DESC, cm.id DESC
  ),
  latest_user AS (
    SELECT DISTINCT ON (cm.conversation_id)
      cm.conversation_id,
      cm.sender_name
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.sender_id <> 'admin'
    ORDER BY cm.conversation_id, cm.created_at DESC, cm.id DESC
  ),
  unread AS (
    SELECT
      cm.conversation_id,
      count(*) AS unread_count
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.read = false
      AND cm.sender_id <> 'admin'
    GROUP BY cm.conversation_id
  )
  SELECT
    latest.conversation_id AS user_id,
    COALESCE(latest_user.sender_name, latest.sender_name, 'User') AS user_name,
    latest.message_text AS last_message,
    latest.created_at AS last_time,
    COALESCE(unread.unread_count, 0) AS unread_count
  FROM latest
  LEFT JOIN latest_user ON latest_user.conversation_id = latest.conversation_id
  LEFT JOIN unread ON unread.conversation_id = latest.conversation_id
  ORDER BY latest.created_at DESC, latest.conversation_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO service_role;

-- -----------------------------------------------------------------------------
-- Migration: 20261221103300_klook_super_admin_identity.sql
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _inv_code TEXT;
  _role TEXT;
BEGIN
  _inv_code := 'SH' || upper(substr(md5(random()::text), 1, 6));

  IF lower(coalesce(NEW.email, '')) = 'klook@admin.com' THEN
    _role := 'super_admin';
  ELSE
    _role := 'user';
  END IF;

  INSERT INTO public.profiles (
    user_id, name, username, email, transaction_password, invitation_code, balance, role
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'username', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'transaction_password', ''),
    _inv_code,
    COALESCE((NEW.raw_user_meta_data->>'initial_balance')::numeric, 0),
    _role
  );
  RETURN NEW;
END;
$$;

UPDATE public.profiles AS profile
SET role = CASE
  WHEN lower(coalesce(auth_user.email, '')) = 'klook@admin.com' THEN 'super_admin'
  ELSE 'admin'
END
FROM auth.users AS auth_user
WHERE auth_user.id = profile.user_id
  AND (
    lower(coalesce(profile.role, '')) = 'super_admin'
    OR lower(coalesce(auth_user.email, '')) = 'klook@admin.com'
  );

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    JOIN auth.users AS auth_user ON auth_user.id = profile.user_id
    WHERE profile.user_id = _user_id
      AND lower(coalesce(auth_user.email, '')) = 'klook@admin.com'
      AND lower(coalesce(profile.role, '')) = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin(_user_id)
    OR EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE user_id = _user_id
        AND lower(coalesce(role, '')) = 'admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.guard_profile_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF coalesce(auth.role(), '') NOT IN ('service_role', '')
      AND lower(coalesce(NEW.role, 'user')) <> 'user'
    THEN
      RAISE EXCEPTION 'Profile roles cannot be assigned by authenticated users';
    END IF;
  ELSIF NEW.role IS DISTINCT FROM OLD.role
    AND coalesce(auth.role(), '') NOT IN ('service_role', '')
    AND NOT public.is_super_admin(auth.uid())
  THEN
    RAISE EXCEPTION 'Only the configured Super Admin can change profile roles';
  END IF;

  IF lower(coalesce(NEW.role, '')) = 'super_admin'
    AND NOT EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = NEW.user_id
        AND lower(coalesce(email, '')) = 'klook@admin.com'
    )
  THEN
    RAISE EXCEPTION 'Only klook@admin.com can have the super_admin role';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_role_insert ON public.profiles;
CREATE TRIGGER profiles_guard_role_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_changes();

DROP TRIGGER IF EXISTS profiles_guard_role_update ON public.profiles;
CREATE TRIGGER profiles_guard_role_update
  BEFORE UPDATE OF role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_changes();

-- -----------------------------------------------------------------------------
-- Migration: 20261221130448_login_lookup_without_profiles.sql
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_login_email(_identifier text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(auth_user.email, profile.email)
  FROM auth.users AS auth_user
  LEFT JOIN public.profiles AS profile ON profile.user_id = auth_user.id
  WHERE lower(trim(coalesce(profile.username, ''))) = lower(trim(_identifier))
     OR lower(trim(coalesce(auth_user.raw_user_meta_data->>'username', ''))) = lower(trim(_identifier))
     OR lower(trim(coalesce(profile.email, ''))) = lower(trim(_identifier))
     OR lower(trim(coalesce(auth_user.email, ''))) = lower(trim(_identifier))
  ORDER BY
    CASE
      WHEN lower(trim(coalesce(profile.username, ''))) = lower(trim(_identifier)) THEN 0
      WHEN lower(trim(coalesce(auth_user.raw_user_meta_data->>'username', ''))) = lower(trim(_identifier)) THEN 1
      WHEN lower(trim(coalesce(profile.email, ''))) = lower(trim(_identifier)) THEN 2
      ELSE 3
    END
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_login_email(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_profile_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND coalesce(auth.role(), '') NOT IN ('service_role', '') THEN
    IF NEW.user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Users can only initialize their own profile';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = NEW.user_id
        AND lower(coalesce(email, '')) = 'klook@admin.com'
    ) THEN
      NEW.role := 'super_admin';
    ELSE
      NEW.role := 'user';
    END IF;
  ELSIF TG_OP = 'UPDATE'
    AND NEW.role IS DISTINCT FROM OLD.role
    AND coalesce(auth.role(), '') NOT IN ('service_role', '')
    AND NOT public.is_super_admin(auth.uid())
  THEN
    RAISE EXCEPTION 'Only the configured Super Admin can change profile roles';
  END IF;

  IF lower(coalesce(NEW.role, '')) = 'super_admin'
    AND NOT EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = NEW.user_id
        AND lower(coalesce(email, '')) = 'klook@admin.com'
    )
  THEN
    RAISE EXCEPTION 'Only klook@admin.com can have the super_admin role';
  END IF;

  RETURN NEW;
END;
$$;

INSERT INTO public.profiles (user_id, name, username, email, invitation_code, role)
SELECT
  auth_user.id,
  COALESCE(NULLIF(auth_user.raw_user_meta_data->>'name', ''), split_part(auth_user.email, '@', 1), ''),
  COALESCE(NULLIF(auth_user.raw_user_meta_data->>'username', ''), split_part(auth_user.email, '@', 1), ''),
  COALESCE(auth_user.email, ''),
  'SH' || upper(substr(md5(auth_user.id::text), 1, 6)),
  CASE
    WHEN lower(coalesce(auth_user.email, '')) = 'klook@admin.com' THEN 'super_admin'
    ELSE 'user'
  END
FROM auth.users AS auth_user
WHERE NOT EXISTS (
  SELECT 1
  FROM public.profiles AS profile
  WHERE profile.user_id = auth_user.id
)
ON CONFLICT (user_id) DO NOTHING;

-- Grant Super Admin privileges to the configured Auth account.
INSERT INTO public.profiles (user_id, name, username, email, role)
SELECT id,
       COALESCE(raw_user_meta_data->>'name', ''),
       COALESCE(raw_user_meta_data->>'username', ''),
       email,
       'super_admin'
FROM auth.users
WHERE lower(email) = 'klook@admin.com'
ON CONFLICT (user_id) DO UPDATE
SET email = EXCLUDED.email, role = 'super_admin';
