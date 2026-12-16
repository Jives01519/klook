import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, MessageCircle, Send, Paperclip, Trash2, Check, CheckCheck, Image, FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import ChatImage from '@/components/ChatImage';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { hasSuperAdminAccess } from '@/lib/userStore';
import {
  getConversationList,
  getConversationMessages,
  sendMessage,
  markMessagesAsRead,
  deleteMessageForAll,
  deleteConversation,
  fileToBase64,
  loadChatMessages,
  loadChatConversationSummaries,
  ChatMessage,
} from '@/lib/chatStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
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
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleteConvTarget, setDeleteConvTarget] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSuper = hasSuperAdminAccess(user?.email, user?.role);

  // Clear conv param after consuming it
  useEffect(() => {
    if (searchParams.has('conv')) {
      setSearchParams({}, { replace: true });
    }
  }, []);

  // Realtime updates with a slow safety refresh keep chat current without hammering auth/database.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const summaries = await loadChatConversationSummaries();
      if (activeConv) {
        await loadChatMessages(activeConv);
      }
      if (cancelled) return;
      setConversations(summaries);
      if (activeConv) {
        setMessages(getConversationMessages(activeConv));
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
        activeConv
          ? { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `conversation_id=eq.${activeConv}` }
          : { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: 'sender_id=neq.admin' },
        scheduleLoad
      )
      .subscribe();
    const interval = setInterval(load, 60000);
    const handleVisibility = () => {
      if (!document.hidden) load();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
      clearInterval(interval);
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
    if (!text.trim() || !activeConv) return;
    const sent = await sendMessage({
      conversationId: activeConv,
      senderId: 'admin',
      senderName: user?.name || 'Admin',
      text: text.trim(),
    });
    if (!sent) {
      toast.error('Message could not be sent.');
      return;
    }
    setText('');
    await loadChatMessages(activeConv);
    setMessages(getConversationMessages(activeConv));
    setConversations(await loadChatConversationSummaries());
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
    await loadChatMessages(activeConv);
    setMessages(getConversationMessages(activeConv));
    setConversations(await loadChatConversationSummaries());
    e.target.value = '';
    toast.success('Attachment sent.');
  };

  const handleDeleteMsg = async () => {
    if (deleteTarget) {
      if (!await deleteMessageForAll(deleteTarget)) {
        toast.error('Message could not be deleted.');
        return;
      }
      setDeleteTarget(null);
      if (activeConv) setMessages(getConversationMessages(activeConv));
      setConversations(await loadChatConversationSummaries());
      toast.success('Message deleted.');
    }
  };

  const handleDeleteConv = async () => {
    if (deleteConvTarget) {
      if (!await deleteConversation(deleteConvTarget)) {
        toast.error('Conversation could not be deleted.');
        return;
      }
      setDeleteConvTarget(null);
      setActiveConv(null);
      setConversations(await loadChatConversationSummaries());
      toast.success('Conversation deleted.');
    }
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
        {activeConv && isSuper && (
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto text-destructive"
            onClick={() => setDeleteConvTarget(activeConv)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      {!activeConv ? (
        /* Conversation List */
        <div className="space-y-2">
          {conversations.length === 0 ? (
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
            {messages.length === 0 && (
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
                      {msg.text && <p className="text-sm break-words">{msg.text}</p>}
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
                      {/* Delete button for super admin */}
                      {isSuper && (
                        <button
                          onClick={() => setDeleteTarget(msg.id)}
                          className="absolute -top-2 -right-2 hidden group-hover:flex items-center justify-center h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t p-3 flex items-center gap-2 bg-background">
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
            <Textarea
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Type a message... (press Enter for a new line)"
              className="flex-1 min-h-[40px] max-h-32 resize-none"
              rows={1}
            />
            <Button size="icon" onClick={handleSend} disabled={!text.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delete message confirm */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Delete Message</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Delete this message for everyone?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteMsg}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete conversation confirm */}
      <Dialog open={!!deleteConvTarget} onOpenChange={() => setDeleteConvTarget(null)}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Delete Conversation</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Delete all messages in this conversation?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConvTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteConv}>Delete All</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
