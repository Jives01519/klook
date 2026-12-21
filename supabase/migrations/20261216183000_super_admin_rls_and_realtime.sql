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
