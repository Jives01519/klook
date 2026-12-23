import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarCheck, CalendarDays, Gift, Loader2, Lock, LockOpen, Sparkles, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useActivity } from '@/context/ActivityContext';
import {
  fetchEventConfigs, fetchUserAssignments, fetchUserClaims, recordClaim, segmentAmount,
  readPlayedKeys, markAssignmentPlayed,
  type EventConfig, type EventAssignment, type EventClaim, type SpinConfig, type CheckinConfig,
} from '@/lib/rewardsStore';
import { addToBalance, getBalance } from '@/lib/profileStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { recordRewardReceipt } from '@/lib/rewardReceipts';
import SpinWheel from '@/components/events/SpinWheel';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import KlookLogo from '@/components/KlookLogo';
import './Rewards.css';

export default function Rewards() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: activityData } = useActivity();
  const [configs, setConfigs] = useState<EventConfig[]>([]);
  const [assignments, setAssignments] = useState<EventAssignment[]>([]);
  const [claims, setClaims] = useState<EventClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [spinAngle, setSpinAngle] = useState(0);
  const [claimedNow, setClaimedNow] = useState(false);
  const [payout, setPayout] = useState<{ label: string; amount: number; before: number; tax: number | null; assignmentId?: string } | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [doneKeys, setDoneKeys] = useState<string[]>([]);

  const markDone = (eventType: string, assignmentId: string) => {
    if (!user) return;
    setDoneKeys(markAssignmentPlayed(user.id, eventType, assignmentId));
  };

  const reload = useCallback(async () => {
    if (!user) return;
    const [c, a, cl] = await Promise.all([fetchEventConfigs(), fetchUserAssignments(user.id), fetchUserClaims(user.id)]);
    setConfigs(c); setAssignments(a); setClaims(cl); setDoneKeys(readPlayedKeys(user.id)); setLoading(false);
    // Restore the pending withdrawal card: it stays until the admin disables the
    // withdraw option or deletes the event assignment.
    try {
      const raw = localStorage.getItem(`dm_event_payout_${user.id}`);
      const saved = raw ? JSON.parse(raw) : null;
      const owner = saved ? a.find(x => x.id === saved.assignmentId) : undefined;
      if (saved && !String(saved.label || '').startsWith('Magic Box') && owner && owner.withdraw_enabled !== false) setPayout(saved);
      else { setPayout(null); if (saved) localStorage.removeItem(`dm_event_payout_${user.id}`); }
    } catch { /* ignore */ }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void reload();
    const channel = supabase
      .channel(`user-rewards-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_configs' }, () => { void reload(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_assignments', filter: `user_id=eq.${user.id}` }, () => { void reload(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_claims', filter: `user_id=eq.${user.id}` }, () => { void reload(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [reload, user]);

  const savePayout = (p: { label: string; amount: number; before: number; tax: number | null; assignmentId: string }) => {
    setPayout(p);
    if (user) { try { localStorage.setItem(`dm_event_payout_${user.id}`, JSON.stringify(p)); } catch { /* ignore */ } }
  };

  const cfgFor = (t: EventConfig['event_type']) => configs.find(c => c.event_type === t);
  const rawAssignedFor = (t: EventConfig['event_type']) => assignments.find(a => a.event_type === t);
  /** True once the current assignment has been played — the card stays visible
   *  (only an admin deleting the assignment removes it) but controls are dead. */
  const playedFor = (t: EventConfig['event_type']) => {
    const a = rawAssignedFor(t);
    return !!a && doneKeys.includes(`${t}:${a.id}`);
  };
  /** Assignment that is still playable. */
  const assignedFor = (t: EventConfig['event_type']) => (playedFor(t) ? undefined : rawAssignedFor(t));

  if (!user) return null;
  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  // ----- Check-in -----
  const checkinCfg = cfgFor('checkin');
  const checkinConf = (checkinCfg?.config || {}) as CheckinConfig;
  const checkinAssigned = !!rawAssignedFor('checkin');
  const checkinPlayed = playedFor('checkin');
  const checkinEnabled = !!checkinCfg?.enabled;

  const handleCheckin = async () => {
    const a = assignedFor('checkin');
    if (!user || !a) return;
    markDone('checkin', a.id);
    const reward = Number(checkinConf.reward || 0);
    const before = await getBalance(user.id);
    await recordClaim(user.id, 'checkin', reward, `+$${reward}`);
    if (reward > 0) await addToBalance(user.id, reward);
    await recordRewardReceipt(user.id, user.name, 'checkin', reward);
    toast.success(`Check-in success! +$${reward.toFixed(2)}`);
    savePayout({ label: 'Daily Check-in', amount: reward, before, tax: a.tax_amount ?? null, assignmentId: a.id });
    setClaimedNow(true);
    reload();
  };

  // ----- Spin -----
  const spinCfg = cfgFor('spin');
  const spinConf = (spinCfg?.config || { segments: [] }) as SpinConfig;
  const segments = spinConf.segments || [];
  // stays visible while the current spin animation plays, then locks for good
  const spinAssigned = !!rawAssignedFor('spin') || spinning;
  const spinPlayed = playedFor('spin');
  const spinEnabled = !!spinCfg?.enabled;

  const handleSpin = async () => {
    const spinAssignment = assignedFor('spin');
    if (!user || !spinAssignment || spinning || segments.length === 0) return;
    setSpinning(true);
    const before = await getBalance(user.id);
    const taxSet = spinAssignment.tax_amount ?? null;
    const forcedIdx = segments.findIndex(s => s.label === spinAssignment.forced_outcome);
    const idx = forcedIdx >= 0 ? forcedIdx : Math.floor(Math.random() * segments.length);
    const seg = segments[idx];
    const segAmt = segmentAmount(seg.label);
    const segDeg = 360 / segments.length;
    const jitter = (Math.random() - 0.5) * segDeg * 0.6;
    const target = 360 * 7 + (360 - (idx * segDeg + segDeg / 2)) + jitter;
    setSpinAngle(target);
    markDone('spin', spinAssignment.id);
    setTimeout(async () => {
      await recordClaim(user.id, 'spin', segAmt, seg.label);
      if (segAmt > 0) await addToBalance(user.id, segAmt);
      await recordRewardReceipt(user.id, user.name, 'spin', segAmt);
      toast[segAmt > 0 ? 'success' : 'error'](segAmt > 0 ? `You won ${seg.label}!` : 'Better luck next time!');
      savePayout({ label: `Spin & Win — ${seg.label}`, amount: segAmt, before, tax: taxSet, assignmentId: spinAssignment.id });
      setSpinning(false);
      setClaimedNow(true);
      reload();
    }, 5300);
  };

  const UNAVAILABLE_MSG: Record<string, string> = {
    checkin: 'Daily Check-in is currently unavailable',
    spin: 'Spin & Win currently unavailable',
  };
  const notifyUnavailable = (type: 'checkin' | 'spin') => {
    toast.error(UNAVAILABLE_MSG[type], { description: 'Please check back later.' });
  };
  const LockBadge = ({ open }: { open: boolean }) => (
    <div
      className={`h-8 w-8 rounded-full flex items-center justify-center ${
        open ? 'bg-emerald-500/15 text-emerald-600' : 'bg-muted text-muted-foreground'
      }`}
      title={open ? 'Unlocked' : 'Locked'}
    >
      {open ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
    </div>
  );

  return (
    <div className="daily-events-page animate-fade-in">
      <header className="daily-events-page__header">
        <Button type="button" variant="outline" onClick={() => navigate('/dashboard')} className="daily-events-page__back">
          <ArrowLeft aria-hidden="true" />
          <span>Go Back</span>
        </Button>
        <div className="daily-events-page__brand">
          <KlookLogo imageClassName="h-10" />
          <span className="daily-events-page__separator" aria-hidden="true" />
          <div>
            <h1>Daily Events</h1>
            <p>Check in daily and claim your rewards</p>
          </div>
        </div>
      </header>

      <main className="daily-events-page__content">
        <section className="daily-events-surface">
          <div className="daily-events-page__title">
            <span><CalendarDays aria-hidden="true" /></span>
            <div>
              <h2>Daily Events</h2>
              <p>Complete your daily check-in, earn hospitality rewards, and unlock more benefits for your hotel stay activities.</p>
            </div>
          </div>

      {/* Check-in */}
      {payout && (
        <div className="daily-events-payout rounded-2xl border bg-card p-5 shadow-sm space-y-3 animate-fade-in">
          <h3 className="font-display font-bold">{payout.label}</h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Account balance</span>
              <span className="font-semibold">${payout.before.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">+ Reward amount</span>
              <span className="font-semibold text-emerald-600">+${payout.amount.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between border-t pt-2">
              <span className="font-medium">Total balance</span>
              <span className="font-display text-lg font-black">${(payout.before + payout.amount).toFixed(2)}</span>
            </div>
          </div>
          <Button className="w-full" onClick={() => setWithdrawOpen(true)}>Withdraw</Button>
        </div>
      )}

      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Withdraw funds</DialogTitle>
          </DialogHeader>
          {payout && (
            <div className="space-y-4">
              <div className="rounded-xl border bg-muted/30 p-4 text-center">
                <p className="text-xs text-muted-foreground">Total withdrawable amount</p>
                <p className="font-display text-3xl font-black">${(payout.before + payout.amount).toFixed(2)}</p>
              </div>
              {payout.tax !== null && payout.tax > 0 ? (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
                    <span className="font-medium">Withdrawal tax due</span>
                    <span className="font-display font-black text-amber-600">${payout.tax.toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Pay the withdrawal tax to release your funds. Taxes are paid from your deposit wallet.
                  </p>
                  <Button className="w-full" onClick={() => { setWithdrawOpen(false); navigate('/dashboard/wallet/deposit'); }}>
                    Pay tax ${payout.tax.toFixed(2)}
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground text-center">No tax is required for this withdrawal.</p>
                  <Button className="w-full" onClick={() => { setWithdrawOpen(false); navigate('/dashboard/wallet/withdraw'); }}>
                    Continue to withdrawal
                  </Button>
                </>
              )}
              <Button variant="ghost" className="w-full" onClick={() => setWithdrawOpen(false)}>Not now</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {claimedNow && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center justify-between gap-3 animate-fade-in">
          <p className="text-sm font-medium">Reward claimed — this event is now closed.</p>
          <Button size="sm" onClick={() => navigate('/dashboard/submit')}>Continue hotel stay review</Button>
        </div>
      )}
      <section className="daily-events-checkin">
        <div className="daily-events-checkin__illustration">
          <Gift aria-hidden="true" />
          <span aria-hidden="true" />
        </div>
        <span className="daily-events-checkin__divider" aria-hidden="true" />
        <div className="daily-events-checkin__copy">
          <h2>Daily Check-in</h2>
          <p>Claim your daily reward</p>
        </div>
        <Button
          className="daily-events-checkin__button"
          onClick={() => {
            if (!checkinEnabled || !checkinAssigned) {
              notifyUnavailable('checkin');
              return;
            }
            void handleCheckin();
          }}
          disabled={checkinPlayed}
        >
          <CalendarCheck aria-hidden="true" />
          {checkinPlayed ? 'Checked In' : 'Check In Now'}
        </Button>
      </section>

      <section className="daily-events-salary">
        <h2><span><Star aria-hidden="true" /></span>Hospitality Rewards</h2>
        <div className="daily-events-salary__list">
          {activityData.salaryMilestones.map(milestone => (
            <article key={milestone.day} className="daily-events-salary__row">
              <span className="daily-events-salary__icon"><CalendarCheck aria-hidden="true" /></span>
              <div className="daily-events-salary__copy">
                <h3>Day {milestone.day}</h3>
                <p>Hospitality reward for Day {milestone.day}</p>
              </div>
              <div className="daily-events-salary__amount">
                <Gift aria-hidden="true" />
                <strong>{milestone.reward}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Spin */}
      <div
        className={`rounded-2xl border bg-card p-5 shadow-sm ${
          !spinEnabled || !spinAssigned || segments.length === 0 ? 'cursor-pointer hover:bg-muted/30 transition-colors' : ''
        }`}
        onClick={() => { if (!spinEnabled || !spinAssigned || segments.length === 0) notifyUnavailable('spin'); }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-violet-500" />
          </div>
          <div className="flex-1">
            <h2 className="font-display font-bold">Spin & Win</h2>
            <p className="text-xs text-muted-foreground">Spin the wheel for a chance to win</p>
          </div>
          <LockBadge open={spinEnabled && spinAssigned && !spinPlayed && segments.length > 0} />
        </div>
        {spinEnabled && spinAssigned && segments.length > 0 && (
            <div className="space-y-4">
              <SpinWheel segments={segments} angle={spinAngle} spinning={spinning} />
              <Button className="w-full" onClick={handleSpin} disabled={spinning || spinPlayed}>
                {spinning ? 'Spinning…' : spinPlayed ? 'Already spun' : 'Spin'}
              </Button>
            </div>
          )}
      </div>

      {/* History */}
      {claims.some(claim => claim.event_type !== 'magic_box') && (
        <div className="rounded-2xl border bg-card p-5">
          <h3 className="font-display font-bold mb-3">Recent Rewards</h3>
          <div className="space-y-2">
            {claims.filter(claim => claim.event_type !== 'magic_box').slice(0, 8).map(c => (
              <div key={c.id} className="flex items-center justify-between text-sm py-2 border-b last:border-0">
                <span className="capitalize">{c.event_type.replace('_',' ')}</span>
                <span className="text-muted-foreground text-xs">{new Date(c.claimed_at).toLocaleString()}</span>
                <span className={`font-semibold ${c.amount > 0 ? 'text-green-600' : 'text-muted-foreground'}`}>{c.amount > 0 ? `+$${c.amount.toFixed(2)}` : c.result}</span>
              </div>
            ))}
          </div>
        </div>
      )}
        </section>
      </main>
    </div>
  );
}