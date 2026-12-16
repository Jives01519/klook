import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

const KEY = 'platform_closed';
const TRIAL_KEY = 'trial_enabled';

type BooleanPlatformSetting = boolean | { value?: boolean; closed?: boolean; enabled?: boolean } | null;

function readBooleanSetting(value: BooleanPlatformSetting, field: 'closed' | 'enabled'): boolean {
  if (typeof value === 'boolean') return value;
  return !!(value?.[field] ?? value?.value);
}

export async function fetchPlatformSetting<T>(key: string, fallback: T): Promise<T> {
  const { data, error } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data ? data.value as T : fallback;
}

export async function savePlatformSetting<T>(key: string, value: T): Promise<void> {
  const serializedValue = JSON.stringify(value);
  if (serializedValue === undefined) throw new Error(`Platform setting "${key}" is not serializable.`);
  const { error } = await supabase
    .from('platform_settings')
    .upsert({ key, value: JSON.parse(serializedValue) as Json, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) throw error;
}

export function subscribePlatformSetting<T>(key: string, cb: (value: T | null) => void): () => void {
  const channel = supabase
    .channel(`platform-setting-${key}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings', filter: `key=eq.${key}` }, payload => {
      const value = payload.eventType === 'DELETE' ? null : payload.new?.value ?? null;
      cb(value as T | null);
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export async function fetchPlatformClosed(): Promise<boolean> {
  const value = await fetchPlatformSetting<BooleanPlatformSetting>(KEY, null);
  return readBooleanSetting(value, 'closed');
}

export async function savePlatformClosed(closed: boolean): Promise<boolean> {
  try {
    await savePlatformSetting(KEY, { closed });
    return true;
  } catch (error) {
    console.error('savePlatformClosed error', error);
    return false;
  }
}

export function subscribePlatformClosed(cb: (closed: boolean) => void): () => void {
  return subscribePlatformSetting<BooleanPlatformSetting>(KEY, value => {
    cb(readBooleanSetting(value, 'closed'));
  });
}

export async function fetchTrialEnabled(): Promise<boolean> {
  const value = await fetchPlatformSetting<BooleanPlatformSetting>(TRIAL_KEY, null);
  return readBooleanSetting(value, 'enabled');
}

export async function saveTrialEnabled(enabled: boolean): Promise<boolean> {
  try {
    await savePlatformSetting(TRIAL_KEY, { enabled });
    return true;
  } catch (error) {
    console.error('saveTrialEnabled error', error);
    return false;
  }
}

export function subscribeTrialEnabled(cb: (enabled: boolean) => void): () => void {
  return subscribePlatformSetting<BooleanPlatformSetting>(TRIAL_KEY, value => {
    cb(readBooleanSetting(value, 'enabled'));
  });
}