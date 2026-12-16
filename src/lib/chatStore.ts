import { supabase } from '@/integrations/supabase/client';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  fileUrl?: string;
  fileName?: string;
  fileType?: string;
  timestamp: string;
  read: boolean;
  deletedForAll?: boolean;
}

export interface ChatConversationSummary {
  userId: string;
  userName: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
}

function mapRow(row: any): ChatMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    text: row.text,
    fileUrl: row.file_url || undefined,
    fileName: row.file_name || undefined,
    fileType: row.file_type || undefined,
    timestamp: row.timestamp,
    read: row.read,
    deletedForAll: row.deleted_for_all,
  };
}

// In-memory cache
let _cache: ChatMessage[] = [];
let _loaded = false;

const CHAT_COLUMNS = 'id,conversation_id,sender_id,sender_name,text,file_url,file_name,file_type,timestamp,read,deleted_for_all';
const CHAT_SUMMARY_COLUMNS = 'id,conversation_id,sender_id,sender_name,text,file_name,timestamp,read,deleted_for_all';

let _conversationSummaries: ChatConversationSummary[] = [];

export function getOrCreateGuestChatId(): string {
  let id = localStorage.getItem('guest_chat_id');
  if (!id) {
    id = 'guest_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    localStorage.setItem('guest_chat_id', id);
  }
  return id;
}

function sortCache() {
  _cache.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function mergeConversation(conversationId: string, rows: ChatMessage[]) {
  _cache = _cache.filter(m => m.conversationId !== conversationId).concat(rows);
  sortCache();
}

export async function loadChatMessages(conversationId?: string): Promise<ChatMessage[]> {
  let query = supabase
    .from('chat_messages')
    .select(conversationId ? CHAT_COLUMNS : CHAT_SUMMARY_COLUMNS);

  if (conversationId) {
    query = query.eq('conversation_id', conversationId).order('timestamp', { ascending: false }).limit(150);
  } else {
    query = query.order('timestamp', { ascending: false }).limit(250);
  }

  const { data, error } = await query;
  if (error) { console.error('Error fetching chat messages:', error); return _cache; }

  const rows = (data || []).map(mapRow);
  if (conversationId) {
    mergeConversation(conversationId, rows.reverse());
  } else {
    _cache = rows.reverse();
  }
  _loaded = true;
  return conversationId ? getConversationMessages(conversationId) : _cache;
}

export async function loadChatConversationSummaries(): Promise<ChatConversationSummary[]> {
  const { data, error } = await (supabase as any).rpc('get_chat_conversation_summaries');
  if (error) {
    console.error('Error fetching chat conversation summaries:', error);
    return getConversationList();
  }

  _conversationSummaries = (data || []).map((row: any) => ({
    userId: row.user_id,
    userName: row.user_name || 'User',
    lastMessage: row.last_message || '',
    lastTime: row.last_time,
    unreadCount: Number(row.unread_count || 0),
  }));

  return _conversationSummaries;
}

export async function loadGuestMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase.functions.invoke('guest-chat', {
    body: { action: 'load', conversationId },
  });
  if (error) { console.error('Error fetching guest messages:', error); return []; }
  return (data || []).map(mapRow);
}

export function getChatMessages(): ChatMessage[] {
  return _cache;
}

export function saveChatMessages(_msgs: ChatMessage[]): void {
  // No-op
}

export async function sendMessage(msg: Omit<ChatMessage, 'id' | 'timestamp' | 'read' | 'deletedForAll'>): Promise<ChatMessage | null> {
  const isGuest = msg.senderId.startsWith('guest_');
  
  if (isGuest) {
    // Use edge function for guest messages (no auth session)
    const { data: fnData, error: fnError } = await supabase.functions.invoke('guest-chat', {
      body: {
        action: 'send',
        conversationId: msg.conversationId,
        senderId: msg.senderId,
        senderName: msg.senderName,
        text: msg.text,
        fileUrl: msg.fileUrl || '',
        fileName: msg.fileName || '',
        fileType: msg.fileType || '',
      },
    });
    if (fnError) { console.error('Error sending guest message:', fnError); return null; }
    const mapped = mapRow(fnData);
    _cache.push(mapped);
    return mapped;
  }

  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      conversation_id: msg.conversationId,
      sender_id: msg.senderId,
      sender_name: msg.senderName,
      text: msg.text,
      file_url: msg.fileUrl || '',
      file_name: msg.fileName || '',
      file_type: msg.fileType || '',
    })
    .select(CHAT_COLUMNS)
    .single();
  if (error) { console.error('Error sending message:', error); return null; }
  const mapped = mapRow(data);
  _cache.push(mapped);
  return mapped;
}

export function getConversationMessages(conversationId: string): ChatMessage[] {
  return getChatMessages().filter(m => m.conversationId === conversationId && !m.deletedForAll);
}

export async function markMessagesAsRead(conversationId: string, readerId: string): Promise<boolean> {
  const { error } = await supabase
    .from('chat_messages')
    .update({ read: true })
    .eq('conversation_id', conversationId)
    .neq('sender_id', readerId)
    .eq('read', false)
    .limit(100);
  if (error) {
    console.error('Error marking chat messages as read:', error);
    return false;
  }
  // Update cache
  _cache.forEach(m => {
    if (m.conversationId === conversationId && m.senderId !== readerId && !m.read) {
      m.read = true;
    }
  });
  return true;
}

export async function deleteMessageForAll(messageId: string): Promise<boolean> {
  const { error } = await supabase.from('chat_messages').update({ deleted_for_all: true }).eq('id', messageId);
  if (error) {
    console.error('Error deleting chat message:', error);
    return false;
  }
  const idx = _cache.findIndex(m => m.id === messageId);
  if (idx !== -1) _cache[idx].deletedForAll = true;
  return true;
}

export async function deleteConversation(conversationId: string): Promise<boolean> {
  const { error } = await supabase.from('chat_messages').update({ deleted_for_all: true }).eq('conversation_id', conversationId);
  if (error) {
    console.error('Error deleting chat conversation:', error);
    return false;
  }
  _cache.forEach(m => { if (m.conversationId === conversationId) m.deletedForAll = true; });
  return true;
}

export function getConversationList(): { userId: string; userName: string; lastMessage: string; lastTime: string; unreadCount: number }[] {
  if (_conversationSummaries.length > 0) return _conversationSummaries;

  const msgs = getChatMessages().filter(m => !m.deletedForAll);
  const convMap = new Map<string, { userId: string; userName: string; lastMessage: string; lastTime: string; unreadCount: number }>();

  msgs.forEach(m => {
    const existing = convMap.get(m.conversationId);
    const isFromUser = m.senderId !== 'admin';

    if (!existing || new Date(m.timestamp) > new Date(existing.lastTime)) {
      convMap.set(m.conversationId, {
        userId: m.conversationId,
        userName: existing?.userName || (isFromUser ? m.senderName : 'User'),
        lastMessage: m.text || (m.fileName ? `📎 ${m.fileName}` : ''),
        lastTime: m.timestamp,
        unreadCount: (existing?.unreadCount || 0) + (!m.read && isFromUser ? 1 : 0),
      });
    } else {
      if (!m.read && isFromUser) {
        existing.unreadCount += 1;
      }
    }
    if (isFromUser && convMap.has(m.conversationId)) {
      convMap.get(m.conversationId)!.userName = m.senderName;
    }
  });

  return Array.from(convMap.values()).sort((a, b) => new Date(b.lastTime).getTime() - new Date(a.lastTime).getTime());
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export { loadChatMessages as refreshChatMessages };
