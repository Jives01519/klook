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