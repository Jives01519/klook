import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, MessageCircle, Send, Paperclip, Check, CheckCheck, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import ChatImage from '@/components/ChatImage';
import ChatMessageContent from '@/components/chat/ChatMessageContent';
import ChatRichTextEditor from '@/components/chat/ChatRichTextEditor';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { hasSuperAdminAccess } from '@/lib/userStore';
import {
  getConversationMessages,
  sendMessage,
  markMessagesAsRead,
  fileToBase64,
  loadChatMessages,
  loadChatConversationSummaries,
  ChatMessage,
} from '@/lib/chatStore';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export default function LiveChat() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [conversations, setConversations] = useState<{ userId: string; userName: string; lastMessage: string; lastTime: string; unreadCount: number }[]>([]);
  const [activeConv, setActiveConv] = useState<string | null>(searchParams.get('conv'));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [richText, setRichText] = useState('');
  const [editorVersion, setEditorVersion] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSuper = hasSuperAdminAccess(user?.email, user?.role);

  useEffect(() => {
    setText('');
    setRichText('');
    setEditorVersion(version => version + 1);
    setMessages([]);
    setHistoryLoaded(false);
  }, [activeConv]);

  // Clear conv param after consuming it
  useEffect(() => {
    if (searchParams.has('conv')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Keep the thread list and open conversation synchronized with all chat row changes.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const summaries = await loadChatConversationSummaries();
        if (activeConv) await loadChatMessages(activeConv);
        if (cancelled) return;
        setLoadError('');
        setConversations(summaries);
        if (activeConv) setMessages(getConversationMessages(activeConv));
        setHistoryLoaded(true);
      } catch (error) {
        console.error('Unable to load live chat history:', error);
        if (!cancelled) {
          setLoadError('Chat history could not be loaded. Please try again.');
          setHistoryLoaded(true);
        }
      }
    };

    const scheduleLoad = () => {
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
      reloadTimerRef.current = setTimeout(load, 500);
    };

    load();
    const channel = supabase
      .channel(`admin-live-chat-${activeConv || 'list'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_messages', ...(activeConv ? { filter: `conversation_id=eq.${activeConv}` } : {}) },
        scheduleLoad
      )
      .subscribe();
    const handleVisibility = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [activeConv]);

  useEffect(() => {
    if (activeConv) {
      markMessagesAsRead(activeConv, 'admin').then(saved => {
        if (!saved) {
          toast.error('Chat read status could not be updated.');
          return;
        }
        setMessages(getConversationMessages(activeConv));
      });
    }
  }, [activeConv]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const messageText = isSuper && richText ? richText : text.trim();
    if (!messageText.trim() || !activeConv) return;
    const sent = await sendMessage({
      conversationId: activeConv,
      senderId: 'admin',
      senderName: user?.name || 'Admin',
      text: messageText,
    });
    if (!sent) {
      toast.error('Message could not be sent.');
      return;
    }
    setText('');
    setRichText('');
    setEditorVersion(version => version + 1);
    try {
      await loadChatMessages(activeConv);
      setMessages(getConversationMessages(activeConv));
      setConversations(await loadChatConversationSummaries());
    } catch (error) {
      console.error('Unable to refresh chat after sending:', error);
      setLoadError('Your message was sent, but chat history could not be refreshed.');
    }
    toast.success('Message sent.');
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeConv) return;
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (!isImage && !isPdf) return;
    const base64 = await fileToBase64(file);
    const sent = await sendMessage({
      conversationId: activeConv,
      senderId: 'admin',
      senderName: user?.name || 'Admin',
      text: '',
      fileUrl: base64,
      fileName: file.name,
      fileType: isImage ? 'image' : 'pdf',
    });
    if (!sent) {
      toast.error('Attachment could not be sent.');
      return;
    }
    try {
      await loadChatMessages(activeConv);
      setMessages(getConversationMessages(activeConv));
      setConversations(await loadChatConversationSummaries());
    } catch (error) {
      console.error('Unable to refresh chat after sending an attachment:', error);
      setLoadError('Your attachment was sent, but chat history could not be refreshed.');
    }
    e.target.value = '';
    toast.success('Attachment sent.');
  };

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (ts: string) => {
    const d = new Date(ts);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return 'Today';
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString();
  };

  return (
    <div className="space-y-4 animate-fade-in h-[calc(100vh-120px)]">
      <div className="flex items-center gap-3">
        {activeConv ? (
          <Button variant="ghost" size="icon" onClick={() => setActiveConv(null)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        ) : (
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <h1 className="font-display text-xl font-bold">
          {activeConv
            ? conversations.find(c => c.userId === activeConv)?.userName || 'Chat'
            : 'Live Chat'}
        </h1>
      </div>

      {loadError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{loadError}</p>}
      {!activeConv ? (
        /* Conversation List */
        <div className="space-y-2">
          {!historyLoaded ? (
            <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">Loading support history…</p>
          ) : loadError ? null : conversations.length === 0 ? (
            <div className="rounded-xl border bg-card p-8 text-center">
              <MessageCircle className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No support messages yet</p>
            </div>
          ) : (
            conversations.map(conv => (
              <button
                key={conv.userId}
                onClick={() => setActiveConv(conv.userId)}
                className="w-full flex items-center gap-3 rounded-xl border bg-card p-4 hover:bg-accent/30 transition-colors text-left"
              >
                <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10 shrink-0">
                  <MessageCircle className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-foreground">{conv.userName}</p>
                    <span className="text-xs text-muted-foreground">{formatTime(conv.lastTime)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
                </div>
                {conv.unreadCount > 0 && (
                  <span className="flex items-center justify-center h-5 min-w-[20px] rounded-full bg-primary text-primary-foreground text-xs font-bold px-1">
                    {conv.unreadCount}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      ) : (
        /* Active Chat */
        <div className="flex flex-col h-[calc(100%-60px)] rounded-xl border bg-card overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {!historyLoaded ? (
              <p className="text-center text-sm text-muted-foreground py-8">Loading conversation…</p>
            ) : messages.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-8">No messages yet</p>
            )}
            {messages.map((msg, i) => {
              const isAdmin = msg.senderId === 'admin';
              const showDate = i === 0 || formatDate(messages[i - 1].timestamp) !== formatDate(msg.timestamp);
              return (
                <div key={msg.id}>
                  {showDate && (
                    <div className="text-center my-2">
                      <span className="text-xs bg-muted text-muted-foreground px-3 py-1 rounded-full">
                        {formatDate(msg.timestamp)}
                      </span>
                    </div>
                  )}
                  <div className={`flex ${isAdmin ? 'justify-end' : 'justify-start'} group`}>
                    <div
                      className={`relative max-w-[75%] rounded-2xl px-4 py-2 ${
                        isAdmin
                          ? 'bg-primary text-primary-foreground rounded-br-md'
                          : 'bg-muted text-foreground rounded-bl-md'
                      }`}
                    >
                      {!isAdmin && (
                        <p className="text-xs font-semibold mb-1 opacity-70">{msg.senderName}</p>
                      )}
                      {msg.fileUrl && msg.fileType === 'image' && (
                        <ChatImage
                          src={msg.fileUrl}
                          alt={msg.fileName}
                          className="max-w-full rounded-lg mb-1 max-h-48 object-cover"
                        />
                      )}
                      {msg.fileUrl && msg.fileType === 'pdf' && (
                        <a
                          href={msg.fileUrl}
                          download={msg.fileName}
                          className={`flex items-center gap-2 mb-1 text-xs underline ${isAdmin ? 'text-primary-foreground/80' : 'text-primary'}`}
                        >
                          <FileText className="h-4 w-4" />
                          {msg.fileName}
                        </a>
                      )}
                      {msg.text && <ChatMessageContent text={msg.text} />}
                      <div className={`flex items-center gap-1 mt-1 ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                        <span className={`text-[10px] ${isAdmin ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                          {formatTime(msg.timestamp)}
                        </span>
                        {isAdmin && (
                          msg.read
                            ? <CheckCheck className="h-3 w-3 text-blue-300" />
                            : <Check className="h-3 w-3 text-primary-foreground/50" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t p-3 flex items-end gap-2 bg-background">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={handleFile}
            />
            <Button variant="ghost" size="icon" onClick={() => fileRef.current?.click()}>
              <Paperclip className="h-4 w-4" />
            </Button>
            {isSuper ? (
              <ChatRichTextEditor
                key={editorVersion}
                onChange={(storedText, plainText) => {
                  setRichText(storedText);
                  setText(plainText);
                }}
              />
            ) : (
              <Textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 min-h-[40px] max-h-32 resize-none"
                rows={1}
              />
            )}
            <Button aria-label="Send message" onClick={handleSend} disabled={!text.trim()} className="shrink-0">
              <Send className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
