CREATE INDEX IF NOT EXISTS chat_messages_conversation_timestamp_idx
  ON public.chat_messages (conversation_id, timestamp DESC)
  WHERE deleted_for_all = false;

CREATE INDEX IF NOT EXISTS chat_messages_unread_admin_idx
  ON public.chat_messages (read, timestamp DESC)
  WHERE deleted_for_all = false AND sender_id <> 'admin';

CREATE INDEX IF NOT EXISTS submissions_submitted_at_idx
  ON public.submissions (submitted_at DESC);

CREATE INDEX IF NOT EXISTS submissions_user_submitted_at_idx
  ON public.submissions (user_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS warehouse_edits_level_idx
  ON public.warehouse_edits (level);

CREATE INDEX IF NOT EXISTS warehouse_edits_updated_at_idx
  ON public.warehouse_edits (updated_at DESC);

CREATE INDEX IF NOT EXISTS profiles_training_created_at_idx
  ON public.profiles (is_training, joined_at DESC);

CREATE INDEX IF NOT EXISTS user_wallets_user_crypto_idx
  ON public.user_wallets (user_id, crypto);

CREATE INDEX IF NOT EXISTS content_items_type_active_created_idx
  ON public.content_items (type, active, created_at DESC);

CREATE OR REPLACE FUNCTION public.get_chat_conversation_summaries()
RETURNS TABLE (
  user_id text,
  user_name text,
  last_message text,
  last_time timestamp with time zone,
  unread_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH permitted AS (
    SELECT COALESCE(public.is_admin(auth.uid()), false) AS ok
  ),
  latest AS (
    SELECT DISTINCT ON (cm.conversation_id)
      cm.conversation_id,
      cm.sender_name,
      COALESCE(NULLIF(cm.text, ''), CASE WHEN cm.file_name IS NOT NULL AND cm.file_name <> '' THEN '📎 ' || cm.file_name ELSE '' END) AS message_text,
      cm.timestamp
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.deleted_for_all = false
    ORDER BY cm.conversation_id, cm.timestamp DESC
  ),
  latest_user AS (
    SELECT DISTINCT ON (cm.conversation_id)
      cm.conversation_id,
      cm.sender_name
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.deleted_for_all = false
      AND cm.sender_id <> 'admin'
    ORDER BY cm.conversation_id, cm.timestamp DESC
  ),
  unread AS (
    SELECT
      cm.conversation_id,
      count(*) AS unread_count
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.deleted_for_all = false
      AND cm.read = false
      AND cm.sender_id <> 'admin'
    GROUP BY cm.conversation_id
  )
  SELECT
    latest.conversation_id AS user_id,
    COALESCE(latest_user.sender_name, latest.sender_name, 'User') AS user_name,
    latest.message_text AS last_message,
    latest.timestamp AS last_time,
    COALESCE(unread.unread_count, 0) AS unread_count
  FROM latest
  LEFT JOIN latest_user ON latest_user.conversation_id = latest.conversation_id
  LEFT JOIN unread ON unread.conversation_id = latest.conversation_id
  ORDER BY latest.timestamp DESC
  LIMIT 250;
$$;

GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO service_role;