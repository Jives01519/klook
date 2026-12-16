DROP POLICY IF EXISTS "Authenticated users can read chat_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Authenticated users can insert chat_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Authenticated users can update chat_messages" ON public.chat_messages;

CREATE POLICY "Users and admins can read chat messages"
ON public.chat_messages
FOR SELECT TO authenticated
USING (
  conversation_id = auth.uid()::text
  OR public.is_admin(auth.uid())
);

CREATE POLICY "Users and admins can send chat messages"
ON public.chat_messages
FOR INSERT TO authenticated
WITH CHECK (
  (conversation_id = auth.uid()::text AND sender_id = auth.uid()::text)
  OR (public.is_admin(auth.uid()) AND sender_id = 'admin')
);

CREATE POLICY "Users and admins can update chat messages"
ON public.chat_messages
FOR UPDATE TO authenticated
USING (
  conversation_id = auth.uid()::text
  OR public.is_admin(auth.uid())
)
WITH CHECK (
  conversation_id = auth.uid()::text
  OR public.is_admin(auth.uid())
);

REVOKE UPDATE ON public.chat_messages FROM authenticated;
GRANT UPDATE (read) ON public.chat_messages TO authenticated;

CREATE INDEX IF NOT EXISTS chat_messages_conversation_created_at_idx
  ON public.chat_messages (conversation_id, created_at, id);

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
      cm.created_at
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
    ORDER BY cm.conversation_id, cm.created_at DESC, cm.id DESC
  ),
  latest_user AS (
    SELECT DISTINCT ON (cm.conversation_id)
      cm.conversation_id,
      cm.sender_name
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.sender_id <> 'admin'
    ORDER BY cm.conversation_id, cm.created_at DESC, cm.id DESC
  ),
  unread AS (
    SELECT
      cm.conversation_id,
      count(*) AS unread_count
    FROM public.chat_messages cm
    CROSS JOIN permitted p
    WHERE p.ok = true
      AND cm.read = false
      AND cm.sender_id <> 'admin'
    GROUP BY cm.conversation_id
  )
  SELECT
    latest.conversation_id AS user_id,
    COALESCE(latest_user.sender_name, latest.sender_name, 'User') AS user_name,
    latest.message_text AS last_message,
    latest.created_at AS last_time,
    COALESCE(unread.unread_count, 0) AS unread_count
  FROM latest
  LEFT JOIN latest_user ON latest_user.conversation_id = latest.conversation_id
  LEFT JOIN unread ON unread.conversation_id = latest.conversation_id
  ORDER BY latest.created_at DESC, latest.conversation_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_conversation_summaries() TO service_role;
