import { supabase } from '@/integrations/supabase/client';

const KEY = 'platform_closed';
const TRIAL_KEY = 'trial_enabled';

export async function fetchPlatformClosed(): Promise<boolean> {
  const { data, error } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', KEY)
    .maybeSingle();
  if (error || !data) return false;
  const v: any = (data as any).value;
  return !!(v?.closed ?? v?.value ?? v);
}

export async function savePlatformClosed(closed: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('platform_settings')
    .upsert({ key: KEY, value: { closed }, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) { console.error('savePlatformClosed error', error); return false; }
  return true;
}

export function subscribePlatformClosed(cb: (closed: boolean) => void): () => void {
  const channel = supabase
    .channel('platform-closed-' + Math.random().toString(36).slice(2))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings', filter: `key=eq.${KEY}` }, (payload: any) => {
      const v = payload.new?.value;
      cb(!!(v?.closed ?? v?.value ?? v));
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export async function fetchTrialEnabled(): Promise<boolean> {
  const { data, error } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', TRIAL_KEY)
    .maybeSingle();
  if (error || !data) return false;
  const v: any = (data as any).value;
  return !!(v?.enabled ?? v?.value ?? v);
}

export async function saveTrialEnabled(enabled: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('platform_settings')
    .upsert({ key: TRIAL_KEY, value: { enabled }, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) { console.error('saveTrialEnabled error', error); return false; }
  return true;
}

export function subscribeTrialEnabled(cb: (enabled: boolean) => void): () => void {
  const channel = supabase
    .channel('trial-enabled-' + Math.random().toString(36).slice(2))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings', filter: `key=eq.${TRIAL_KEY}` }, (payload: any) => {
      const v = payload.new?.value;
      cb(!!(v?.enabled ?? v?.value ?? v));
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}