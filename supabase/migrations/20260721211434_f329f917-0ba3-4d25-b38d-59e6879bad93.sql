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