import { supabase } from '@/integrations/supabase/client';

export type EventType = 'checkin' | 'spin' | 'magic_box';

export interface CheckinConfig { interval_hours: number; reward: number }
export interface SpinSegment { label: string; amount: number; color: string }
export interface SpinConfig { interval_hours: number; segments: SpinSegment[] }

/** The prize a segment pays is whatever number is written on the wheel label.
 *  Labels without a number (e.g. "Lose"/"Loose") pay 0. */
export function segmentAmount(label: string): number {
  const m = String(label ?? '').replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : 0;
}
export interface MagicTier { key: string; label: string; amount: number; icon: string }
export interface MagicBoxConfig { interval_hours: number; tiers: MagicTier[]; image_url?: string }

export interface EventConfig {
  id: string;
  event_type: EventType;
  enabled: boolean;
  config: CheckinConfig | SpinConfig | MagicBoxConfig | any;
}

export interface EventAssignment {
  id: string;
  user_id: string;
  user_name: string;
  event_type: EventType;
  forced_outcome: string | null;
  position?: number | null;
  tax_amount?: number | null;
  withdraw_enabled?: boolean;
}

export interface EventClaim {
  id: string;
  user_id: string;
  event_type: EventType;
  amount: number;
  result: string;
  claimed_at: string;
}

const EVENT_CONFIG_COLUMNS = 'id,event_type,enabled,config';
const EVENT_ASSIGNMENT_COLUMNS = 'id,user_id,user_name,event_type,forced_outcome,position,tax_amount,withdraw_enabled';
const EVENT_CLAIM_COLUMNS = 'id,user_id,event_type,amount,result,claimed_at';

export async function fetchEventConfigs(): Promise<EventConfig[]> {
  const { data, error } = await supabase.from('event_configs').select(EVENT_CONFIG_COLUMNS);
  if (error) { console.error(error); return []; }
  return (data || []) as any;
}

export async function updateEventConfig(eventType: EventType, updates: Partial<Pick<EventConfig, 'enabled' | 'config'>>) {
  const { error } = await supabase.from('event_configs').update(updates as any).eq('event_type', eventType);
  if (error) throw error;
}

export async function fetchEventAssignments(): Promise<EventAssignment[]> {
  const { data, error } = await supabase.from('event_assignments').select(EVENT_ASSIGNMENT_COLUMNS);
  if (error) { console.error(error); return []; }
  return (data || []) as any;
}

export async function assignEvent(
  userId: string,
  userName: string,
  eventType: EventType,
  forcedOutcome: string | null = null,
  position: number | null = null,
  taxAmount: number | null = null,
) {
  const { error } = await supabase.from('event_assignments').upsert(
    { user_id: userId, user_name: userName, event_type: eventType, forced_outcome: forcedOutcome, position, tax_amount: taxAmount } as any,
    { onConflict: 'user_id,event_type' }
  );
  if (error) throw error;
}

export async function unassignEvent(userId: string, eventType: EventType) {
  const { error } = await supabase.from('event_assignments').delete().eq('user_id', userId).eq('event_type', eventType);
  if (error) throw error;
}

/** Admin switch: turn the reward Withdraw option on/off for an assigned event. */
export async function setWithdrawEnabled(assignmentId: string, enabled: boolean) {
  const { error } = await supabase
    .from('event_assignments')
    .update({ withdraw_enabled: enabled } as any)
    .eq('id', assignmentId);
  if (error) throw error;
}

export async function fetchUserAssignments(userId: string): Promise<EventAssignment[]> {
  const { data, error } = await supabase.from('event_assignments').select(EVENT_ASSIGNMENT_COLUMNS).eq('user_id', userId);
  if (error) { console.error(error); return []; }
  return (data || []) as any;
}

export async function fetchUserClaims(userId: string): Promise<EventClaim[]> {
  const { data, error } = await supabase.from('event_claims').select(EVENT_CLAIM_COLUMNS).eq('user_id', userId).order('claimed_at', { ascending: false });
  if (error) { console.error(error); return []; }
  return (data || []) as any;
}

export async function recordClaim(userId: string, eventType: EventType, amount: number, result: string) {
  const { error } = await supabase.from('event_claims').insert({ user_id: userId, event_type: eventType, amount, result } as any);
  if (error) throw error;
}

export function getLastClaim(claims: EventClaim[], eventType: EventType): EventClaim | null {
  return claims.find(c => c.event_type === eventType) || null;
}

export function nextAvailableAt(lastClaimAt: string | null, intervalHours: number): number {
  if (!lastClaimAt) return 0;
  const last = new Date(lastClaimAt).getTime();
  return last + intervalHours * 3600 * 1000;
}

/** Locally-persisted record of assignments the user has already played.
 *  The assignment row itself stays in the DB until an admin deletes it,
 *  so the event card remains visible — just not playable again. */
const doneKey = (userId: string) => `dm_event_done_${userId}`;

export function readPlayedKeys(userId: string): string[] {
  if (!userId) return [];
  try { return JSON.parse(localStorage.getItem(doneKey(userId)) || '[]'); } catch { return []; }
}

export function markAssignmentPlayed(userId: string, eventType: string, assignmentId: string): string[] {
  const next = Array.from(new Set([...readPlayedKeys(userId), `${eventType}:${assignmentId}`])).slice(-50);
  try { localStorage.setItem(doneKey(userId), JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function isAssignmentPlayed(userId: string, eventType: string, assignmentId: string): boolean {
  return readPlayedKeys(userId).includes(`${eventType}:${assignmentId}`);
}