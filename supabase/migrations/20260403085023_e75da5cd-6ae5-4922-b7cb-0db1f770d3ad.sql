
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
