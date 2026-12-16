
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
