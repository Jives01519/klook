
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS lifetime_submissions integer NOT NULL DEFAULT 0;

UPDATE public.profiles p
SET lifetime_submissions = COALESCE(s.cnt, 0)
FROM (
  SELECT user_id::text AS uid, COUNT(*)::int AS cnt FROM public.submissions GROUP BY user_id
) s
WHERE p.user_id::text = s.uid;

CREATE OR REPLACE FUNCTION public.increment_lifetime_submissions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
    SET lifetime_submissions = COALESCE(lifetime_submissions, 0) + 1
    WHERE user_id::text = NEW.user_id::text;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_lifetime_submissions ON public.submissions;
CREATE TRIGGER trg_increment_lifetime_submissions
AFTER INSERT ON public.submissions
FOR EACH ROW EXECUTE FUNCTION public.increment_lifetime_submissions();

CREATE OR REPLACE FUNCTION public.reset_lifetime_on_membership_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.membership IS DISTINCT FROM OLD.membership THEN
    NEW.lifetime_submissions := 0;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reset_lifetime_on_membership_change ON public.profiles;
CREATE TRIGGER trg_reset_lifetime_on_membership_change
BEFORE UPDATE OF membership ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.reset_lifetime_on_membership_change();
