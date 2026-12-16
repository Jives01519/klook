import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { ArrowLeft, Plus, Trash2, Pencil, Save, X, Megaphone, Bell, Star, RefreshCw, CalendarIcon, Loader2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

type ContentType = 'announcement' | 'notification' | 'review' | 'update';

interface ContentItem {
  id: string;
  type: ContentType;
  title: string;
  message: string;
  created_at: string;
  active: boolean;
  expires_at?: string | null;
}

const typeConfig: Record<ContentType, { label: string; icon: typeof Megaphone; color: string }> = {
  announcement: { label: 'Announcements', icon: Megaphone, color: 'bg-primary/10 text-primary' },
  notification: { label: 'Notifications', icon: Bell, color: 'bg-destructive/10 text-destructive' },
  review: { label: 'Reviews', icon: Star, color: 'bg-amber-500/10 text-amber-600' },
  update: { label: 'Updates', icon: RefreshCw, color: 'bg-emerald-500/10 text-emerald-600' },
};

const CONTENT_ITEM_COLUMNS = 'id,type,title,message,created_at,active,expires_at';

export default function Announcements() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<ContentType>('announcement');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [form, setForm] = useState({ title: '', message: '', type: 'announcement' as ContentType, expiresAt: undefined as Date | undefined });

  const fetchItems = async () => {
    const { data, error } = await supabase
      .from('content_items')
      .select(CONTENT_ITEM_COLUMNS)
      .order('created_at', { ascending: false });
    if (error) { toast.error('Failed to load content'); setLoading(false); return; }
    setItems((data || []).map(d => ({
      id: d.id,
      type: d.type as ContentType,
      title: d.title,
      message: d.message,
      created_at: d.created_at,
      active: d.active,
      expires_at: d.expires_at,
    })));
    setLoading(false);
  };

  useEffect(() => {
    void fetchItems();
    const channel = supabase
      .channel('admin-content-items')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'content_items' }, () => {
        void fetchItems();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = items.filter(i => i.type === activeTab);

  const openCreate = () => {
    setEditingItem(null);
    setForm({ title: '', message: '', type: activeTab, expiresAt: undefined });
    setDialogOpen(true);
  };

  const openEdit = (item: ContentItem) => {
    setEditingItem(item);
    setForm({ title: item.title, message: item.message, type: item.type, expiresAt: item.expires_at ? new Date(item.expires_at) : undefined });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.message.trim()) { toast.error('Title and message are required'); return; }
    setSaving(true);
    const expiresAtStr = form.expiresAt ? form.expiresAt.toISOString().split('T')[0] : null;

    if (editingItem) {
      const { error } = await supabase
        .from('content_items')
        .update({ title: form.title, message: form.message, type: form.type, expires_at: expiresAtStr })
        .eq('id', editingItem.id);
      if (error) { toast.error('Failed to update'); setSaving(false); return; }
      toast.success('Item updated');
    } else {
      const { error } = await supabase
        .from('content_items')
        .insert({ title: form.title, message: form.message, type: form.type, expires_at: expiresAtStr });
      if (error) { toast.error('Failed to create'); setSaving(false); return; }
      toast.success('Item created');
    }
    setSaving(false);
    setDialogOpen(false);
    fetchItems();
  };

  const handleDelete = async (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
    const { error } = await supabase.from('content_items').delete().eq('id', id);
    if (error) { toast.error('Failed to delete'); fetchItems(); return; }
    toast.success('Item deleted');
  };

  const toggleActive = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    setItems(prev => prev.map(i => i.id === id ? { ...i, active: !i.active } : i));
    const { error } = await supabase.from('content_items').update({ active: !item.active }).eq('id', id);
    if (error) { toast.error('Failed to update'); fetchItems(); }
    else toast.success(item.active ? 'Item deactivated' : 'Item activated');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}><ArrowLeft className="h-5 w-5" /></Button>
        <h1 className="font-display text-xl font-bold">Content Management</h1>
      </div>
      <p className="text-sm text-muted-foreground">Create and manage announcements, notifications, reviews, and updates shown to users.</p>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <Tabs value={activeTab} onValueChange={v => setActiveTab(v as ContentType)}>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <TabsList>
              {(Object.keys(typeConfig) as ContentType[]).map(key => {
                const cfg = typeConfig[key];
                const count = items.filter(i => i.type === key).length;
                return (
                  <TabsTrigger key={key} value={key} className="gap-1.5">
                    <cfg.icon className="h-3.5 w-3.5" />
                    {cfg.label}
                    <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1.5">{count}</Badge>
                  </TabsTrigger>
                );
              })}
            </TabsList>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 mr-1" />Create</Button>
          </div>

          {(Object.keys(typeConfig) as ContentType[]).map(key => (
            <TabsContent key={key} value={key} className="space-y-2 mt-4">
              {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No {typeConfig[key].label.toLowerCase()} yet.</p>}
              {filtered.map(item => {
                const cfg = typeConfig[item.type];
                return (
                  <div key={item.id} className={`rounded-xl border bg-card p-4 flex items-start justify-between gap-3 transition-opacity ${!item.active ? 'opacity-50' : ''}`}>
                    <div className="flex gap-3 flex-1 min-w-0">
                      <div className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${cfg.color}`}>
                        <cfg.icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold truncate">{item.title}</p>
                          {!item.active && <Badge variant="outline" className="text-[10px]">Inactive</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">{item.message}</p>
                        <p className="text-[11px] text-muted-foreground/60 mt-1">
                          {item.created_at.split('T')[0]}
                          {item.expires_at && <span className="ml-2 text-amber-600">· Expires {item.expires_at}</span>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleActive(item.id)} title={item.active ? 'Deactivate' : 'Activate'}>
                        <span className={`w-2 h-2 rounded-full ${item.active ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </TabsContent>
          ))}
        </Tabs>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit' : 'Create'} Content</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v as ContentType }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(typeConfig) as ContentType[]).map(k => (
                  <SelectItem key={k} value={k}>{typeConfig[k].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <Textarea placeholder="Message" value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} rows={3} />
            <div className="space-y-1">
              <label className="text-sm font-medium">Expiry Date <span className="text-muted-foreground font-normal">(optional)</span></label>
              <div className="flex items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !form.expiresAt && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {form.expiresAt ? format(form.expiresAt, 'PPP') : 'No expiry date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={form.expiresAt} onSelect={(d) => setForm(f => ({ ...f, expiresAt: d || undefined }))} disabled={(date) => date < new Date()} initialFocus className={cn("p-3 pointer-events-auto")} />
                  </PopoverContent>
                </Popover>
                {form.expiresAt && <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setForm(f => ({ ...f, expiresAt: undefined }))}><X className="h-4 w-4" /></Button>}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              {editingItem ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
