CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _inv_code TEXT;
  _role TEXT;
BEGIN
  _inv_code := 'SH' || upper(substr(md5(random()::text), 1, 6));

  IF lower(coalesce(NEW.email, '')) = 'klook@admin.com' THEN
    _role := 'super_admin';
  ELSE
    _role := 'user';
  END IF;

  INSERT INTO public.profiles (
    user_id, name, username, email, transaction_password, invitation_code, balance, role
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'username', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'transaction_password', ''),
    _inv_code,
    COALESCE((NEW.raw_user_meta_data->>'initial_balance')::numeric, 0),
    _role
  );
  RETURN NEW;
END;
$$;

UPDATE public.profiles AS profile
SET role = CASE
  WHEN lower(coalesce(auth_user.email, '')) = 'klook@admin.com' THEN 'super_admin'
  ELSE 'admin'
END
FROM auth.users AS auth_user
WHERE auth_user.id = profile.user_id
  AND (
    lower(coalesce(profile.role, '')) = 'super_admin'
    OR lower(coalesce(auth_user.email, '')) = 'klook@admin.com'
  );

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    JOIN auth.users AS auth_user ON auth_user.id = profile.user_id
    WHERE profile.user_id = _user_id
      AND lower(coalesce(auth_user.email, '')) = 'klook@admin.com'
      AND lower(coalesce(profile.role, '')) = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin(_user_id)
    OR EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE user_id = _user_id
        AND lower(coalesce(role, '')) = 'admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.guard_profile_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF coalesce(auth.role(), '') NOT IN ('service_role', '')
      AND lower(coalesce(NEW.role, 'user')) <> 'user'
    THEN
      RAISE EXCEPTION 'Profile roles cannot be assigned by authenticated users';
    END IF;
  ELSIF NEW.role IS DISTINCT FROM OLD.role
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

DROP TRIGGER IF EXISTS profiles_guard_role_insert ON public.profiles;
CREATE TRIGGER profiles_guard_role_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_changes();

DROP TRIGGER IF EXISTS profiles_guard_role_update ON public.profiles;
CREATE TRIGGER profiles_guard_role_update
  BEFORE UPDATE OF role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_changes();
