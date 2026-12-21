
-- Assign the configured Klook account the super_admin role on signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _inv_code TEXT;
  _role TEXT;
BEGIN
  _inv_code := 'SH' || upper(substr(md5(random()::text), 1, 6));
  
  -- Set the configured super admin role for the Klook admin account
  IF lower(coalesce(NEW.email, '')) = 'klook@admin.com' THEN
    _role := 'super_admin';
  ELSE
    _role := 'user';
  END IF;

  INSERT INTO public.profiles (user_id, name, username, email, transaction_password, invitation_code, balance, role)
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
$function$;
