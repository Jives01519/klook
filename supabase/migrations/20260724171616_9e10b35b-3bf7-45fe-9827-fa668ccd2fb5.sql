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