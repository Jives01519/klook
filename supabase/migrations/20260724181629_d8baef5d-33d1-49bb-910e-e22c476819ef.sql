CREATE INDEX IF NOT EXISTS profiles_training_created_at_idx ON public.profiles (is_training, created_at DESC);
CREATE INDEX IF NOT EXISTS profiles_invitation_code_idx ON public.profiles (invitation_code);
CREATE INDEX IF NOT EXISTS content_items_created_at_idx ON public.content_items (created_at DESC);
CREATE INDEX IF NOT EXISTS content_items_type_created_at_idx ON public.content_items (type, created_at DESC);
CREATE INDEX IF NOT EXISTS event_assignments_user_event_idx ON public.event_assignments (user_id, event_type);
CREATE INDEX IF NOT EXISTS event_claims_user_claimed_at_idx ON public.event_claims (user_id, claimed_at DESC);
CREATE INDEX IF NOT EXISTS user_wallets_user_crypto_idx ON public.user_wallets (user_id, crypto);