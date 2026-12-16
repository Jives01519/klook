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