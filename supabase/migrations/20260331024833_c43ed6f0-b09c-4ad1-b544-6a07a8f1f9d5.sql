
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
