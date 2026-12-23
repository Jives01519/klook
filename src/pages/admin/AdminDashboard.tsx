import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Users, BedDouble, CircleCheck, MessageCircle, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getChatMessagePreview } from '@/lib/chatFormatting';
import { Button } from '@/components/ui/button';

interface IncomingMessage {
  id: string;
  conversationId: string;
  senderName: string;
  text: string;
  timestamp: string;
  fileName?: string;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [incomingMessages, setIncomingMessages] = useState<IncomingMessage[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('admin_dismissed_chat_ids');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  useEffect(() => {
    let prevUsers = 0;
    let prevProducts = 0;

    const fetchUsers = async () => {
      const { count, error } = await supabase.from('profiles').select('id', { count: 'estimated', head: true });
      if (!error && count !== null) {
        prevUsers = count;
        setTotalUsers(count);
      } else {
        console.error('Unable to refresh admin overview user count:', error);
        setTotalUsers(prevUsers);
      }
    };

    const fetchProducts = async () => {
      const { count, error } = await supabase.from('warehouse_edits').select('id', { count: 'estimated', head: true });
      if (!error && count !== null) {
        prevProducts = count;
        setTotalProducts(count);
      } else {
        console.error('Unable to refresh admin overview hotel listing count:', error);
        setTotalProducts(prevProducts);
      }
    };

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('id,conversation_id,sender_name,text,file_name,created_at')
        .neq('sender_id', 'admin')
        .eq('read', false)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Unable to refresh admin overview chat alerts:', error);
        return;
      }
      if (data) {
        const msgs: IncomingMessage[] = data.map((m: any) => ({
          id: m.id,
          conversationId: m.conversation_id,
          senderName: m.sender_name,
          text: getChatMessagePreview(m.text || '') || (m.file_name ? `📎 ${m.file_name}` : ''),
          timestamp: m.created_at,
          fileName: m.file_name || undefined,
        }));
        setIncomingMessages(msgs.filter(m => !dismissedIds.has(m.id)));
      }
    };

    fetchUsers();
    fetchProducts();
    fetchMessages();

    const channel = supabase
      .channel('admin-dashboard-chat-alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: 'sender_id=neq.admin' }, fetchMessages)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchUsers)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'warehouse_edits' }, fetchProducts)
      .subscribe();

    const interval = setInterval(() => {
      fetchUsers();
      fetchProducts();
      fetchMessages();
    }, 300000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [dismissedIds]);

  const dismissMessage = (id: string) => {
    const newDismissed = new Set(dismissedIds);
    newDismissed.add(id);
    setDismissedIds(newDismissed);
    localStorage.setItem('admin_dismissed_chat_ids', JSON.stringify([...newDismissed]));
    setIncomingMessages(prev => prev.filter(m => m.id !== id));
  };

  const openChat = (msg: IncomingMessage) => {
    // Dismiss and navigate to live chat with conversation pre-selected
    dismissMessage(msg.id);
    navigate(`/admin/chat?conv=${msg.conversationId}`);
  };

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border bg-card p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-primary uppercase tracking-wider">Total Users</p>
            <p className="text-2xl font-black font-display text-foreground mt-1">{totalUsers}</p>
          </div>
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Users className="h-5 w-5 text-primary" />
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-primary uppercase tracking-wider">Hotel Listings</p>
            <p className="text-2xl font-black font-display text-foreground mt-1">{totalProducts}</p>
          </div>
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <BedDouble className="h-5 w-5 text-primary" />
          </div>
        </div>
      </div>

      {/* Incoming Messages */}
      <div className="rounded-xl border bg-card shadow-sm">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" />
            Incoming Messages
            {incomingMessages.length > 0 && (
              <span className="bg-destructive text-destructive-foreground text-xs rounded-full px-2 py-0.5 font-bold">
                {incomingMessages.length}
              </span>
            )}
          </h2>
          <button onClick={() => navigate('/admin/chat')} className="text-xs text-primary font-medium hover:underline">
            View All Chats
          </button>
        </div>
        {incomingMessages.length === 0 ? (
          <div className="p-8 flex flex-col items-center justify-center text-center">
            <CircleCheck className="h-10 w-10 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No new messages</p>
          </div>
        ) : (
          <div className="divide-y max-h-80 overflow-y-auto">
            {incomingMessages.slice(0, 10).map(msg => (
              <div key={msg.id} className="px-4 py-3 flex items-center gap-3 hover:bg-accent/30 transition-colors">
                <button onClick={() => openChat(msg)} className="flex-1 text-left min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground truncate">{msg.senderName}</p>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">{formatTime(msg.timestamp)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{msg.text || '📎 Attachment'}</p>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={(e) => { e.stopPropagation(); dismissMessage(msg.id); }}
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Transactions */}
      <div className="rounded-xl border bg-card shadow-sm">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-foreground">Pending Transactions</h2>
          <button onClick={() => navigate('/admin/payments')} className="text-xs text-primary font-medium hover:underline">
            View All
          </button>
        </div>
        <div className="p-8 flex flex-col items-center justify-center text-center">
          <CircleCheck className="h-10 w-10 text-muted-foreground/30 mb-2" />
          <p className="text-sm text-muted-foreground">No pending transactions</p>
        </div>
      </div>
    </div>
  );
}
