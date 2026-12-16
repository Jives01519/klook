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