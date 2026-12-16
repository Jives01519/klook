import { supabase } from '@/integrations/supabase/client';
import type { MembershipLevel } from '@/types/membership';

export interface ProfileData {
  id: string;
  user_id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  membership: MembershipLevel;
  balance: number;
  credit_score: number;
  referred_by: string;
  invitation_code: string;
  location: string;
  status: 'active' | 'suspended';
  transaction_password: string;
  avatar_url: string;
  login_password: string;
  is_training: boolean;
  joined_at: string;
  on_hold_balance: number;
  negative_cleared: boolean;
  role: string;
  referral_commission_enabled: boolean;
  lifetime_submissions: number;
}

export interface AdminFundsAdjustmentResult {
  balance: number;
  on_hold_balance: number;
  negative_cleared: boolean;
  applied_to_negative: number;
  moved_to_on_hold: number;
}

// Cache to prevent data disappearing on transient errors
let _profilesCache: ProfileData[] = [];

const PROFILE_COLUMNS = 'id,user_id,name,username,email,phone,membership,balance,credit_score,referred_by,invitation_code,location,status,transaction_password,avatar_url,login_password,is_training,joined_at,on_hold_balance,negative_cleared,role,referral_commission_enabled,lifetime_submissions';

// Fetch all profiles from Supabase
export function mapProfileRow(p: any): ProfileData {
  return {
    id: p.id,
    user_id: p.user_id,
    name: p.name,
    username: p.username,
    email: p.email,
    phone: p.phone || '',
    membership: p.membership as MembershipLevel,
    balance: Number(p.balance),
    credit_score: p.credit_score,
    referred_by: p.referred_by || '',
    invitation_code: p.invitation_code,
    location: p.location || '',
    status: p.status as 'active' | 'suspended',
    transaction_password: p.transaction_password,
    avatar_url: p.avatar_url || '',
    login_password: p.login_password || '',
    is_training: p.is_training,
    joined_at: p.joined_at,
    on_hold_balance: Number(p.on_hold_balance ?? 0),
    negative_cleared: !!p.negative_cleared,
    role: p.role || 'user',
    referral_commission_enabled: !!p.referral_commission_enabled,
    lifetime_submissions: Number(p.lifetime_submissions ?? 0),
  };
}

export async function fetchAllProfiles(): Promise<ProfileData[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('joined_at', { ascending: false });

  if (error) {
    console.error('Error fetching profiles:', error);
    // Return cached data instead of empty array
    return _profilesCache;
  }

  const profiles = (data || []).map(mapProfileRow);

  _profilesCache = profiles;
  return profiles;
}

// Fetch a single profile by user_id
export async function fetchProfile(userId: string): Promise<ProfileData | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;

  return mapProfileRow(data);
}

// Update a profile in Supabase (client-side - works for own profile only due to RLS)
export async function updateProfile(userId: string, updates: Partial<ProfileData>): Promise<boolean> {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('user_id', userId);

  if (error) {
    console.error('Error updating profile:', error);
    return false;
  }
  return true;
}

// Admin-privileged profile update (uses direct update - admin RLS policies allow this)
export async function adminUpdateProfile(userId: string, updates: Record<string, any>): Promise<boolean> {
  const { error } = await supabase
    .from('profiles')
    .update(updates as any)
    .eq('user_id', userId);

  if (error) {
    console.error('Error in admin profile update:', error);
    return false;
  }
  return true;
}

// Update balance directly in Supabase
export async function updateBalance(userId: string, newBalance: number): Promise<boolean> {
  const { error } = await supabase
    .from('profiles')
    .update({ balance: newBalance })
    .eq('user_id', userId);

  if (error) {
    console.error('Error updating balance:', error);
    return false;
  }
  return true;
}

export async function clearNegativeBalance(userId: string): Promise<boolean> {
  const profile = await fetchProfile(userId);
  if (!profile) return false;
  if (profile.balance >= 0) return true;

  // Clear negative balance to 0 and return on-hold funds to balance
  const newBalance = profile.on_hold_balance;
  const { error } = await supabase
    .from('profiles')
    .update({ balance: newBalance, on_hold_balance: 0, negative_cleared: true })
    .eq('user_id', userId);

  if (error) {
    console.error('Error clearing negative balance:', error);
    return false;
  }
  return true;
}

export async function applyAdminFundsAdjustment(
  userId: string,
  amount: number,
  mode: 'add' | 'deduct'
): Promise<AdminFundsAdjustmentResult | null> {
  const profile = await fetchProfile(userId);
  if (!profile || amount <= 0) return null;

  let updates: Record<string, unknown>;
  let result: AdminFundsAdjustmentResult;

  if (mode === 'deduct') {
    const nextBalance = profile.balance - amount;
    updates = {
      balance: nextBalance,
      negative_cleared: nextBalance < 0 ? false : profile.negative_cleared,
    };
    result = {
      balance: nextBalance,
      on_hold_balance: profile.on_hold_balance,
      negative_cleared: nextBalance < 0 ? false : profile.negative_cleared,
      applied_to_negative: 0,
      moved_to_on_hold: 0,
    };
  } else if (profile.balance < 0) {
    const negativeAmount = Math.abs(profile.balance);

    if (amount < negativeAmount) {
      const nextBalance = profile.balance + amount;
      updates = { balance: nextBalance, negative_cleared: false };
      result = {
        balance: nextBalance,
        on_hold_balance: profile.on_hold_balance,
        negative_cleared: false,
        applied_to_negative: amount,
        moved_to_on_hold: 0,
      };
    } else {
      const remainder = amount - negativeAmount;
      const nextOnHold = profile.on_hold_balance + remainder;
      updates = { balance: 0, on_hold_balance: nextOnHold, negative_cleared: true };
      result = {
        balance: 0,
        on_hold_balance: nextOnHold,
        negative_cleared: true,
        applied_to_negative: negativeAmount,
        moved_to_on_hold: remainder,
      };
    }
  } else {
    const nextBalance = profile.balance + amount;
    updates = { balance: nextBalance };
    result = {
      balance: nextBalance,
      on_hold_balance: profile.on_hold_balance,
      negative_cleared: profile.negative_cleared,
      applied_to_negative: 0,
      moved_to_on_hold: 0,
    };
  }

  // Use privileged backend to bypass RLS
  const success = await adminUpdateProfile(userId, updates);
  if (!success) return null;

  return result;
}

export async function holdFundsForTask(userId: string, amount: number): Promise<boolean> {
  const profile = await fetchProfile(userId);
  if (!profile || amount <= 0) return false;

  return updateProfile(userId, {
    balance: profile.balance - amount,
    on_hold_balance: profile.on_hold_balance + amount,
    negative_cleared: false,
  });
}

export async function releaseOnHoldFundsToBalance(userId: string, profitAmount: number): Promise<boolean> {
  const profile = await fetchProfile(userId);
  if (!profile) return false;

  return updateProfile(userId, {
    balance: Math.max(profile.balance, 0) + profile.on_hold_balance + profitAmount,
    on_hold_balance: 0,
    negative_cleared: false,
  });
}

// Add to balance (atomic-like via fetch + update)
export async function addToBalance(userId: string, amount: number): Promise<boolean> {
  const profile = await fetchProfile(userId);
  if (!profile) return false;
  return updateBalance(userId, profile.balance + amount);
}

// Deduct from balance
export async function deductFromBalance(userId: string, amount: number): Promise<boolean> {
  const profile = await fetchProfile(userId);
  if (!profile) return false;
  return updateBalance(userId, profile.balance - amount);
}

// Get balance
export async function getBalance(userId: string): Promise<number> {
  const profile = await fetchProfile(userId);
  return profile?.balance ?? 0;
}

// Resolve referrer by invitation code
export async function resolveReferrerCloud(code: string): Promise<string | null> {
  if (!code) return null;
  const { data } = await supabase
    .from('profiles')
    .select('name')
    .eq('invitation_code', code)
    .single();
  return data?.name || null;
}

// Credit referrer commission
export async function creditReferrerCloud(referralCode: string, profitAmount: number): Promise<void> {
  if (!referralCode || profitAmount <= 0) return;
  
  const { error } = await supabase.functions.invoke('credit-referral-commission', {
    body: { referralCode, profitAmount },
  });

  if (error) {
    console.error('Error crediting referral commission:', error);
  }
}
