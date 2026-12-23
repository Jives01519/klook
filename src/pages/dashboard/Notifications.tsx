import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Bell, Megaphone, Star, RefreshCw, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface ContentItem {
  id: string;
  type: 'announcement' | 'notification' | 'review' | 'update';
  title: string;
  message: string;
  date: string;
  active: boolean;
  expiresAt?: string;
}

const DELETED_KEY = 'dm_deleted_notifications';

const typeIcons: Record<string, typeof Megaphone> = {
  announcement: Megaphone,
  notification: Bell,
  review: Star,
  update: RefreshCw,
};

const typeColors: Record<string, string> = {
  announcement: 'bg-primary/10 text-primary',
  notification: 'bg-destructive/10 text-destructive',
  review: 'bg-amber-500/10 text-amber-600',
  update: 'bg-emerald-500/10 text-emerald-600',
};

export default function Notifications() {
  const { user } = useAuth();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(DELETED_KEY) || '[]')); } catch { return new Set(); }
  });
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('dm_read_notifications') || '[]')); } catch { return new Set(); }
  });

  useEffect(() => {
    let active = true;
    const loadItems = async () => {
      const { data, error } = await supabase
        .from('content_items')
        .select('id,type,title,message,created_at,active,expires_at')
        .eq('active', true)
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Unable to load notifications:', error);
        toast.error('Unable to load announcements. Please try again later.');
        return;
      }

      const announcements = (data || []).map(item => ({
        id: item.id,
        type: item.type as ContentItem['type'],
        title: item.title,
        message: item.message,
        date: item.created_at.split('T')[0],
        active: item.active,
        expiresAt: item.expires_at || undefined,
      }));

      let userItems: ContentItem[] = [];
      if (user?.id) {
        try {
          const raw = localStorage.getItem(`dm_user_notifications_${user.id}`);
          if (raw) userItems = JSON.parse(raw).filter((item: ContentItem) => item.active);
        } catch (error) {
          console.error('Unable to load local user notifications:', error);
        }
      }
      const allItems = new Map<string, ContentItem>();
      announcements.forEach(item => allItems.set(item.id, item));
      userItems.forEach(item => allItems.set(item.id, item));
      if (active) setItems(Array.from(allItems.values()));
    };

    void loadItems();
    const channel = supabase
      .channel(`user-notifications-${user?.id || 'guest'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'content_items' }, () => {
        void loadItems();
      })
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    localStorage.setItem('dm_read_notifications', JSON.stringify([...readIds]));
  }, [readIds]);

  useEffect(() => {
    localStorage.setItem(DELETED_KEY, JSON.stringify([...deletedIds]));
  }, [deletedIds]);

  const markRead = (id: string) => setReadIds(prev => new Set(prev).add(id));

  const deleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletedIds(prev => new Set(prev).add(id));
    toast.success('Notification removed');
  };

  const clearAll = () => {
    const allIds = new Set(sorted.map(n => n.id));
    setDeletedIds(prev => new Set([...prev, ...allIds]));
    toast.success('All notifications cleared');
  };

  const today = new Date().toISOString().split('T')[0];
  const visible = items.filter(n => !deletedIds.has(n.id) && (!n.expiresAt || n.expiresAt >= today));
  const sorted = [...visible].sort((a, b) => b.date.localeCompare(a.date));
  const unreadCount = sorted.filter(n => !readIds.has(n.id)).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground text-sm mt-1">Stay updated with hotel partnership news, stay review announcements, and hospitality rewards</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && <Badge className="bg-primary text-primary-foreground">{unreadCount} unread</Badge>}
          {sorted.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearAll} className="gap-1.5">
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {sorted.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No notifications yet.</p>}
        {sorted.map(notif => {
          const Icon = typeIcons[notif.type] || Bell;
          const isUnread = !readIds.has(notif.id);
          return (
            <Card key={notif.id} className={`card-elevated transition-all cursor-pointer ${isUnread ? 'border-primary/30 bg-primary/[0.02]' : ''}`} onClick={() => markRead(notif.id)}>
              <CardContent className="flex gap-4 py-4">
                <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${typeColors[notif.type] || 'bg-muted text-muted-foreground'}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm font-semibold ${isUnread ? 'text-foreground' : 'text-foreground/80'}`}>
                      {notif.title}
                      {isUnread && <span className="inline-block w-2 h-2 bg-primary rounded-full ml-2 align-middle" />}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-xs text-muted-foreground">{notif.date}</span>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => deleteNotification(notif.id, e)}>
                        <X className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{notif.message}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
