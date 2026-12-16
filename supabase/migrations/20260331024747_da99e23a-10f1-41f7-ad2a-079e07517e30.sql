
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
