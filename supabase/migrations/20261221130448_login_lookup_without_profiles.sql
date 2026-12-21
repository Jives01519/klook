CREATE OR REPLACE FUNCTION public.get_login_email(_identifier text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(auth_user.email, profile.email)
  FROM auth.users AS auth_user
  LEFT JOIN public.profiles AS profile ON profile.user_id = auth_user.id
  WHERE lower(trim(coalesce(profile.username, ''))) = lower(trim(_identifier))
     OR lower(trim(coalesce(auth_user.raw_user_meta_data->>'username', ''))) = lower(trim(_identifier))
     OR lower(trim(coalesce(profile.email, ''))) = lower(trim(_identifier))
     OR lower(trim(coalesce(auth_user.email, ''))) = lower(trim(_identifier))
  ORDER BY
    CASE
      WHEN lower(trim(coalesce(profile.username, ''))) = lower(trim(_identifier)) THEN 0
      WHEN lower(trim(coalesce(auth_user.raw_user_meta_data->>'username', ''))) = lower(trim(_identifier)) THEN 1
      WHEN lower(trim(coalesce(profile.email, ''))) = lower(trim(_identifier)) THEN 2
      ELSE 3
    END
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_login_email(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_profile_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND coalesce(auth.role(), '') NOT IN ('service_role', '') THEN
    IF NEW.user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Users can only initialize their own profile';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = NEW.user_id
        AND lower(coalesce(email, '')) = 'klook@admin.com'
    ) THEN
      NEW.role := 'super_admin';
    ELSE
      NEW.role := 'user';
    END IF;
  ELSIF TG_OP = 'UPDATE'
    AND NEW.role IS DISTINCT FROM OLD.role
    AND coalesce(auth.role(), '') NOT IN ('service_role', '')
    AND NOT public.is_super_admin(auth.uid())
  THEN
    RAISE EXCEPTION 'Only the configured Super Admin can change profile roles';
  END IF;

  IF lower(coalesce(NEW.role, '')) = 'super_admin'
    AND NOT EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = NEW.user_id
        AND lower(coalesce(email, '')) = 'klook@admin.com'
    )
  THEN
    RAISE EXCEPTION 'Only klook@admin.com can have the super_admin role';
  END IF;

  RETURN NEW;
END;
$$;

INSERT INTO public.profiles (user_id, name, username, email, invitation_code, role)
SELECT
  auth_user.id,
  COALESCE(NULLIF(auth_user.raw_user_meta_data->>'name', ''), split_part(auth_user.email, '@', 1), ''),
  COALESCE(NULLIF(auth_user.raw_user_meta_data->>'username', ''), split_part(auth_user.email, '@', 1), ''),
  COALESCE(auth_user.email, ''),
  'SH' || upper(substr(md5(auth_user.id::text), 1, 6)),
  CASE
    WHEN lower(coalesce(auth_user.email, '')) = 'klook@admin.com' THEN 'super_admin'
    ELSE 'user'
  END
FROM auth.users AS auth_user
WHERE NOT EXISTS (
  SELECT 1
  FROM public.profiles AS profile
  WHERE profile.user_id = auth_user.id
)
ON CONFLICT (user_id) DO NOTHING;
