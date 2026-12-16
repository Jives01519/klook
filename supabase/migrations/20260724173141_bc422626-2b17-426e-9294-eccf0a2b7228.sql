CREATE INDEX IF NOT EXISTS chat_messages_timestamp_idx ON public.chat_messages (timestamp);
CREATE INDEX IF NOT EXISTS chat_messages_conversation_timestamp_idx ON public.chat_messages (conversation_id, timestamp);
CREATE INDEX IF NOT EXISTS chat_messages_unread_admin_idx ON public.chat_messages (read, deleted_for_all, sender_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS submissions_submitted_at_idx ON public.submissions (submitted_at DESC);
CREATE INDEX IF NOT EXISTS submissions_user_group_idx ON public.submissions (user_id, "group", submitted_at DESC);
CREATE INDEX IF NOT EXISTS submissions_user_submitted_at_idx ON public.submissions (user_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS profiles_joined_at_idx ON public.profiles (joined_at DESC);
CREATE INDEX IF NOT EXISTS warehouse_edits_level_day_grp_idx ON public.warehouse_edits (level, day, grp);
CREATE INDEX IF NOT EXISTS warehouse_edits_updated_at_idx ON public.warehouse_edits (updated_at DESC);