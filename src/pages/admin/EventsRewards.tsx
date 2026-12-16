import { useEffect, useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Users, CalendarCheck, Sparkles, Gift, Loader2, Save } from 'lucide-react';
import {
  fetchEventConfigs, updateEventConfig, fetchEventAssignments, assignEvent, unassignEvent,
  type EventConfig, type EventAssignment, type EventType, type SpinSegment, type MagicTier,
} from '@/lib/rewardsStore';
import { fetchAllProfiles, type ProfileData } from '@/lib/profileStore';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const META: Record<EventType, { label: string; icon: any; color: string; bg: string }> = {
  checkin:   { label: 'Check-in Bonus', icon: CalendarCheck, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  spin:      { label: 'Spin & Win',     icon: Sparkles,      color: 'text-violet-500',  bg: 'bg-violet-500/10' },
  magic_box: { label: 'Magic Box',      icon: Gift,           color: 'text-amber-500',   bg: 'bg-amber-500/10' },
};

export default function EventsRewards() {
  const [configs, setConfigs] = useState<EventConfig[]>([]);
  const [assignments, setAssignments] = useState<EventAssignment[]>([]);
  const [profiles, setProfiles] = useState<ProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignDialog, setAssignDialog] = useState<{ open: boolean; type: EventType | null }>({ open: false, type: null });
  const [search, setSearch] = useState('');
  const [forcedTier, setForcedTier] = useState<Record<string, string>>({});
  const [positions, setPositions] = useState<Record<string, string>>({});

  const reload = async () => {
    const [c, a, p] = await Promise.all([fetchEventConfigs(), fetchEventAssignments(), fetchAllProfiles()]);
    setConfigs(c); setAssignments(a); setProfiles(p); setLoading(false);
  };
  useEffect(() => {
    void reload();
    const channel = supabase
      .channel('admin-events-rewards')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_configs' }, () => { void reload(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_assignments' }, () => { void reload(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => { void reload(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const cfg = (t: EventType) => configs.find(c => c.event_type === t);
  const setCfg = (t: EventType, updater: (c: EventConfig) => EventConfig) =>
    setConfigs(prev => prev.map(c => c.event_type === t ? updater(c) : c));

  const saveConfig = async (t: EventType) => {
    const c = cfg(t); if (!c) return;
    try { await updateEventConfig(t, { enabled: c.enabled, config: c.config }); toast.success('Saved'); }
    catch (e: any) { toast.error(e.message || 'Save failed'); }
  };

  const toggleEnabled = async (t: EventType, enabled: boolean) => {
    setCfg(t, c => ({ ...c, enabled }));
    try { await updateEventConfig(t, { enabled }); toast.success(enabled ? 'Enabled' : 'Disabled'); }
    catch (e: any) { toast.error(e.message); }
  };

  const assignedFor = (t: EventType) => assignments.filter(a => a.event_type === t);

  const handleAssign = async (userId: string, userName: string, t: EventType) => {
    try {
      const forced = t === 'magic_box' ? (forcedTier[userId] || (cfg('magic_box')?.config as any)?.tiers?.[0]?.key) : null;
      const posRaw = positions[userId];
      const pos = posRaw && !isNaN(Number(posRaw)) && Number(posRaw) >= 1 ? Number(posRaw) : null;
      await assignEvent(userId, userName, t, forced, pos);
      toast.success(`Assigned ${userName}`);
      reload();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleUnassign = async (userId: string, t: EventType) => {
    try { await unassignEvent(userId, t); toast.success('Removed'); reload(); }
    catch (e: any) { toast.error(e.message); }
  };

  if (loading) return <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  // ----- Renderers per event type -----
  const renderCheckin = () => {
    const c = cfg('checkin'); if (!c) return null;
    const conf = c.config as any;
    return (
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Interval (hours)</Label>
          <Input type="number" value={conf.interval_hours ?? 24}
            onChange={e => setCfg('checkin', cc => ({ ...cc, config: { ...conf, interval_hours: Number(e.target.value) } }))}
            onBlur={() => saveConfig('checkin')} />
        </div>
        <div>
          <Label className="text-xs">Reward ($)</Label>
          <Input type="number" step="0.01" value={conf.reward ?? 0}
            onChange={e => setCfg('checkin', cc => ({ ...cc, config: { ...conf, reward: Number(e.target.value) } }))}
            onBlur={() => saveConfig('checkin')} />
        </div>
      </div>
    );
  };

  const renderSpin = () => {
    const c = cfg('spin'); if (!c) return null;
    const conf = c.config as any;
    const segs: SpinSegment[] = conf.segments || [];
    const updateSeg = (i: number, patch: Partial<SpinSegment>) => {
      const next = segs.map((s, idx) => idx === i ? { ...s, ...patch } : s);
      setCfg('spin', cc => ({ ...cc, config: { ...conf, segments: next } }));
    };
    return (
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Configure wheel segments — the label is the prize (e.g. "$800"). Labels without a number (e.g. "Lose") pay nothing.</p>
        {segs.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <input type="color" value={s.color} onChange={e => updateSeg(i, { color: e.target.value })} className="h-9 w-9 rounded border cursor-pointer" />
            <Input value={s.label} onChange={e => updateSeg(i, { label: e.target.value })} placeholder="Label" className="flex-1" />
            <Button size="icon" variant="ghost" onClick={() => {
              setCfg('spin', cc => ({ ...cc, config: { ...conf, segments: segs.filter((_, idx) => idx !== i) } }));
            }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={() => {
            setCfg('spin', cc => ({ ...cc, config: { ...conf, segments: [...segs, { label: '$100', amount: 0, color: '#3b82f6' }] } }));
          }}><Plus className="h-4 w-4 mr-1" /> Add Segment</Button>
          <Button size="sm" onClick={() => saveConfig('spin')}><Save className="h-4 w-4 mr-1" />Save</Button>
        </div>
      </div>
    );
  };

  const renderMagicBox = () => {
    const c = cfg('magic_box'); if (!c) return null;
    const conf = c.config as any;
    const tiers: MagicTier[] = conf.tiers || [];
    const updateTier = (i: number, patch: Partial<MagicTier>) => {
      const next = tiers.map((t, idx) => idx === i ? { ...t, ...patch } : t);
      setCfg('magic_box', cc => ({ ...cc, config: { ...conf, tiers: next } }));
    };
    return (
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Configure mystery box tiers (set amount to 0 for "Lose")</p>
        <div className="space-y-1">
          <Label className="text-xs">Custom box image URL (optional)</Label>
          <Input
            type="url"
            value={conf.image_url || ''}
            onChange={e => setCfg('magic_box', cc => ({ ...cc, config: { ...conf, image_url: e.target.value } }))}
            placeholder="https://..."
          />
        </div>
        {tiers.map((t, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input value={t.icon} onChange={e => updateTier(i, { icon: e.target.value })} className="w-14 text-center" />
            <Input value={t.key} onChange={e => updateTier(i, { key: e.target.value })} placeholder="key" className="w-24" />
            <Input value={t.label} onChange={e => updateTier(i, { label: e.target.value })} placeholder="Label" className="flex-1" />
            <Input type="number" step="0.01" value={t.amount} onChange={e => updateTier(i, { amount: Number(e.target.value) })} className="w-24" />
            <Button size="icon" variant="ghost" onClick={() => {
              setCfg('magic_box', cc => ({ ...cc, config: { ...conf, tiers: tiers.filter((_, idx) => idx !== i) } }));
            }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={() => {
            setCfg('magic_box', cc => ({ ...cc, config: { ...conf, tiers: [...tiers, { key: `tier${tiers.length+1}`, label: 'New', amount: 1, icon: '🎁' }] } }));
          }}><Plus className="h-4 w-4 mr-1" /> Add Tier</Button>
          <Button size="sm" onClick={() => saveConfig('magic_box')}><Save className="h-4 w-4 mr-1" />Save</Button>
        </div>
      </div>
    );
  };

  const renderEvent = (t: EventType) => {
    const M = META[t]; const Icon = M.icon;
    const c = cfg(t); if (!c) return null;
    const assigned = assignedFor(t);
    return (
      <div className="rounded-xl border bg-card p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className={`h-9 w-9 rounded-lg ${M.bg} flex items-center justify-center`}><Icon className={`h-5 w-5 ${M.color}`} /></div>
          <div className="flex-1">
            <p className="font-semibold text-sm">{M.label}</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => setAssignDialog({ open: true, type: t })}>
            <Users className="h-4 w-4 mr-1" /> Assign
          </Button>
          <Switch checked={c.enabled} onCheckedChange={v => toggleEnabled(t, v)} />
        </div>

        {c.enabled && (
          <div className="border-t pt-3">
            {t === 'checkin' && renderCheckin()}
            {t === 'spin' && renderSpin()}
            {t === 'magic_box' && renderMagicBox()}
          </div>
        )}

        {assigned.length > 0 ? (
          <div className="border-t pt-3 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground mb-1">Assigned users ({assigned.length})</p>
            {assigned.map(a => (
              <div key={a.id} className="flex items-center justify-between text-xs bg-muted/40 rounded px-2 py-1.5">
                <span>
                  {a.user_name}
                  {t === 'magic_box' && a.forced_outcome ? ` — ${a.forced_outcome}` : ''}
                  {a.position ? ` — pops at task #${a.position}` : ' — available in Rewards page'}
                </span>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleUnassign(a.user_id, t)}>
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        ) : <p className="text-xs italic text-muted-foreground border-t pt-3">No users assigned</p>}
      </div>
    );
  };

  const filtered = profiles.filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.username.toLowerCase().includes(search.toLowerCase())
  );
  const dialogType = assignDialog.type;
  const tiers: MagicTier[] = (cfg('magic_box')?.config as any)?.tiers || [];

  return (
    <div className="space-y-3">
      {(['checkin','spin','magic_box'] as EventType[]).map(t => <div key={t}>{renderEvent(t)}</div>)}

      <Dialog open={assignDialog.open} onOpenChange={(o) => setAssignDialog({ open: o, type: o ? assignDialog.type : null })}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Assign users to {dialogType ? META[dialogType].label : ''}</DialogTitle></DialogHeader>
          <Input placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} />
          <p className="text-xs text-muted-foreground">
            Set a position to make the event pop up automatically at that exact task submission. Leave empty for the Rewards page only.
          </p>
          <div className="max-h-[400px] overflow-y-auto space-y-1">
            {filtered.map(p => {
              const already = dialogType ? assignedFor(dialogType).some(a => a.user_id === p.user_id) : false;
              return (
                <div key={p.id} className="flex items-center gap-2 border rounded p-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground truncate">@{p.username}</p>
                  </div>
                  {dialogType === 'magic_box' && !already && (
                    <Select value={forcedTier[p.user_id] || tiers[0]?.key} onValueChange={v => setForcedTier(s => ({ ...s, [p.user_id]: v }))}>
                      <SelectTrigger className="w-28 h-8 text-xs"><SelectValue placeholder="Tier" /></SelectTrigger>
                      <SelectContent>
                        {tiers.map(t => <SelectItem key={t.key} value={t.key}>{t.icon} {t.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                  {!already && (
                    <Input
                      type="number"
                      min={1}
                      placeholder="Pos"
                      className="w-16 h-8 text-xs"
                      value={positions[p.user_id] || ''}
                      onChange={e => setPositions(s => ({ ...s, [p.user_id]: e.target.value }))}
                    />
                  )}
                  {already
                    ? <Button size="sm" variant="outline" disabled>Assigned</Button>
                    : <Button size="sm" onClick={() => dialogType && handleAssign(p.user_id, p.name, dialogType)}>Assign</Button>}
                </div>
              );
            })}
            {filtered.length === 0 && <p className="text-sm text-center text-muted-foreground py-6">No users found</p>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}