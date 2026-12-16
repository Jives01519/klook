CREATE INDEX IF NOT EXISTS chat_messages_conversation_unread_idx
ON public.chat_messages (conversation_id, read, sender_id)
WHERE read = false;