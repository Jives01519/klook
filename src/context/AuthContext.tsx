import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { User } from '@/types/membership';
import { supabase } from '@/integrations/supabase/client';
import { canAccessLoginPortal, getSuperAdmin, getRegistrationBonus, fetchRegistrationBonusFromCloud, isSuperAdminEmail, resolveUserRole, SUPER_ADMIN_EMAIL, type LoginPortal } from '@/lib/userStore';
import { detectAndUpdateLocation } from '@/lib/geoLocation';
import { fetchPlatformSetting, fetchTrialEnabled } from '@/lib/platformStateStore';
import { getLoginFailureMessage, resolveLoginEmail } from '@/lib/loginHelpers';
import { fetchOrCreateAuthProfile, type AuthProfile } from '@/lib/authProfile';

const PROFILE_TIMEOUT_MS = 15_000;
const AUTH_TIMEOUT_MS = 45_000;
const LOGIN_RETRY_DELAYS_MS = [0, 750];
const TEMPORARY_LOGIN_ERROR = 'Unable to sign in right now. Please tap Sign In again.';

function withTimeout<T>(promise: PromiseLike<T> | Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => {
      window.setTimeout(() => reject(new Error(message)), ms);
    }),
  ]);
}

function isServiceBusyError(error: unknown): boolean {
  const err = error as { message?: string; name?: string; status?: number } | null;
  const message = String(err?.message || error || '').toLowerCase();
  return (
    err?.name === 'AuthRetryableFetchError' ||
    err?.name === 'AbortError' ||
    message.includes('failed to fetch') ||
    message.includes('timeout') ||
    message.includes('abort') ||
    message.includes('network') ||
    message.includes('temporarily unavailable') ||
    [500, 502, 503, 504, 521, 522, 523, 524, 525].includes(Number(err?.status))
  );
}

function delay(ms: number) {
  return new Promise(resolve => window.setTimeout(resolve, ms));
}

interface AuthUserSnapshot {
  id: string;
  email?: string;
  created_at?: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
}

async function clearSdkSession() {
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
}

function profileToUser(profile: AuthProfile, authenticatedEmail: string): User {
  const email = authenticatedEmail.trim().toLowerCase();
  return {
    id: profile.user_id,
    name: profile.name,
    username: profile.username,
    email,
    role: resolveUserRole(email, profile.role),
    membership: profile.membership as User['membership'],
    joinedAt: profile.joined_at?.split('T')[0] || '',
    avatar: profile.avatar_url || undefined,
  };
}

function provisionalAdminUser(authUser: AuthUserSnapshot): User | null {
  const email = authUser.email?.trim() || '';
  const appRole = typeof authUser.app_metadata?.role === 'string' ? authUser.app_metadata.role : null;
  if (isSuperAdminEmail(email) || appRole?.toLowerCase() !== 'admin') return null;

  const role = 'admin';
  const localPart = email.split('@')[0] || 'Admin';
  const metadataName = authUser.user_metadata?.name;
  const metadataUsername = authUser.user_metadata?.username;
  return {
    id: authUser.id,
    name: typeof metadataName === 'string' ? metadataName : localPart,
    username: typeof metadataUsername === 'string' ? metadataUsername : localPart,
    email,
    role,
    membership: 'normal',
    joinedAt: authUser.created_at?.split('T')[0] || '',
  };
}

function readImpersonatedUser(): User | null {
  try {
    if (sessionStorage.getItem('dm_impersonating') !== 'true') return null;
    const raw = sessionStorage.getItem('dm_impersonated_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function fetchWithAbort(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function directPasswordSignIn(email: string, password: string) {
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  if (!supabaseUrl || !publishableKey) {
    return {
      data: { user: null, session: null },
      error: {
        message: 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
        code: 'supabase_config_missing',
      },
    };
  }

  const response = await fetchWithAbort(
    `${supabaseUrl}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: {
        apikey: publishableKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    },
    AUTH_TIMEOUT_MS
  );

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    return {
      data: { user: null, session: null },
      error: {
        message: payload?.msg || payload?.message || payload?.error_description || payload?.error
          || `Password sign-in request failed (HTTP ${response.status}).`,
        status: response.status,
        code: payload?.code || payload?.error,
      },
    };
  }

  const accessToken = payload?.access_token;
  const refreshToken = payload?.refresh_token;
  if (!accessToken || !refreshToken) {
    return {
      data: { user: null, session: null },
      error: { message: 'Login response incomplete', status: response.status },
    };
  }

  return supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  isProfileLoading: boolean;
  login: (identifier: string, password: string, portal?: LoginPortal) => Promise<{ success: boolean; error?: string }>;
  signup: (data: { name: string; username: string; email: string; password: string; transactionPassword: string; referralCode?: string; phone?: string }) => Promise<{ success: boolean; error?: string; emailConfirmationRequired?: boolean }>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const loginInProgress = useRef(false);
  const profileLoadCount = useRef(0);

  // Wrap setUser to persist to localStorage so reloads don't appear as logout
  const setUser = useCallback((u: User | null | ((prev: User | null) => User | null)) => {
    setUserState(prev => {
      const next = typeof u === 'function' ? (u as (p: User | null) => User | null)(prev) : u;
      try {
        if (next) localStorage.setItem('dm_user', JSON.stringify(next));
        else localStorage.removeItem('dm_user');
      } catch {}
      return next;
    });
  }, []);

  const withProfileLoading = useCallback(async <T,>(load: () => Promise<T>): Promise<T> => {
    profileLoadCount.current += 1;
    setIsProfileLoading(true);
    try {
      return await load();
    } finally {
      profileLoadCount.current -= 1;
      setIsProfileLoading(profileLoadCount.current > 0);
    }
  }, []);

  // Load profile without asking the Supabase SDK for another session while an
  // auth event is still finishing. This prevents orphaned Web Lock auth calls.
  const loadProfile = useCallback(async (
    userId: string,
    accessToken?: string,
    authenticatedEmail?: string,
    userMetadata?: Record<string, unknown>,
  ) => {
    return withProfileLoading(async () => {
      let token = accessToken;
      let email = authenticatedEmail?.trim().toLowerCase() || '';
      if (!token || !email) {
        const { data: { session } } = await supabase.auth.getSession();
        token = token || session?.access_token;
        email = email || session?.user.email?.trim().toLowerCase() || '';
        userMetadata = userMetadata || session?.user.user_metadata;
      }

      if (!token) {
        throw new Error('No active session');
      }
      if (!email) {
        throw new Error('Authenticated email is unavailable');
      }

      const { profile, error } = await fetchOrCreateAuthProfile(
        userId,
        token,
        email,
        userMetadata,
        import.meta.env.VITE_SUPABASE_URL,
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        (url, init) => fetchWithAbort(url.toString(), init || {}, PROFILE_TIMEOUT_MS),
      );

      if (error) {
        throw error;
      }

      if (!profile) {
        throw new Error('Profile could not be initialized');
      }
      if (profile.status === 'suspended') {
        await clearSdkSession();
        setUser(null);
        return { suspended: true };
      }
      setUser(profileToUser(profile, email));
      return { suspended: false };
    });
  }, [setUser, withProfileLoading]);

  // Restore session on app load
  useEffect(() => {
    let cancelled = false;

    const impersonated = readImpersonatedUser();
    if (impersonated) {
      setUser(impersonated);
    }

    const handleImpersonationChange = () => {
      const next = readImpersonatedUser();
      if (next) {
        setUser(next);
        return;
      }

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          loadProfile(session.user.id, session.access_token, session.user.email, session.user.user_metadata).catch((error) => console.warn('Profile sync delayed:', error));
        } else {
          setUser(null);
        }
      });
    };

    window.addEventListener('dm_impersonation_changed', handleImpersonationChange);

    // Restore persisted session on load (auto-login)
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (cancelled) return;
      if (session?.user) {
        const { data: verified, error: verifyError } = await supabase.auth.getUser();
        if (cancelled) return;
        if (verifyError || !verified.user) {
          await clearSdkSession();
          try { localStorage.removeItem('dm_user'); } catch {}
          setUserState(null);
          return;
        }
        if (sessionStorage.getItem('dm_impersonating') !== 'true') {
          const provisionalUser = provisionalAdminUser(verified.user);
          if (provisionalUser) setUser(provisionalUser);
          await loadProfile(verified.user.id, session.access_token, verified.user.email, verified.user.user_metadata).catch((error) => console.warn('Profile restore delayed:', error));
        }
      } else {
        // No Supabase session. If a super admin is cached locally, drop the
        // cache — they must sign in again with the CURRENT password (Supabase
        // auth is the source of truth, not localStorage).
        const superAdmin = getSuperAdmin();
        const cachedRaw = (() => { try { return localStorage.getItem('dm_user'); } catch { return null; } })();
        const cached = cachedRaw ? JSON.parse(cachedRaw) : null;
        if (cached && cached.id === superAdmin.id) {
          try { localStorage.removeItem('dm_user'); } catch {}
          setUserState(null);
        }
      }
      // If no session but we have a cached super admin, keep them signed in
    }).catch((error) => {
      console.warn('Session restore delayed:', error);
    }).finally(() => {
      if (!cancelled) setIsAuthReady(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        sessionStorage.removeItem('dm_impersonating');
        sessionStorage.removeItem('dm_impersonated_user');
        try { localStorage.removeItem('dm_user'); } catch {}
        setUserState(null);
      } else if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session?.user) {
        if (loginInProgress.current) return;
        const userId = session.user.id;
        const accessToken = session.access_token;
        const provisionalUser = provisionalAdminUser(session.user);
        if (provisionalUser) setUser(provisionalUser);
        if (sessionStorage.getItem('dm_impersonating') !== 'true') {
          loadProfile(userId, accessToken, session.user.email, session.user.user_metadata).catch((error) => console.warn('Profile sync delayed:', error));
        }
      }
    });

    return () => {
      cancelled = true;
      window.removeEventListener('dm_impersonation_changed', handleImpersonationChange);
      subscription.unsubscribe();
    };
  }, [loadProfile, setUser]);

  // Realtime: keep current user's membership / profile in sync across the app
  useEffect(() => {
    if (!user || user.id === getSuperAdmin().id) return;
    const channel = supabase
      .channel(`profile-self-${user.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `user_id=eq.${user.id}` }, (payload) => {
        const p: any = payload.new;
        if (!p) return;
        setUser(prev => prev ? {
          ...prev,
          name: p.name ?? prev.name,
          username: p.username ?? prev.username,
          role: resolveUserRole(prev.email, p.role),
          membership: (p.membership as User['membership']) ?? prev.membership,
          avatar: p.avatar_url || prev.avatar,
        } : prev);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const login = useCallback(async (identifier: string, password: string, portal?: LoginPortal): Promise<{ success: boolean; error?: string }> => {
    loginInProgress.current = true;
    try {
      sessionStorage.removeItem('dm_impersonating');
      sessionStorage.removeItem('dm_impersonated_user');
      const trimmedIdentifier = (identifier ?? '').trim();
      const normalizedIdentifier = trimmedIdentifier.toLowerCase();

      setUser(null);
      const signInWithRetry = async (email: string) => {
        let lastError: unknown = null;
        for (const waitMs of LOGIN_RETRY_DELAYS_MS) {
          if (waitMs) await delay(waitMs);
          const result = await directPasswordSignIn(email, password).catch((error) => ({
            data: { user: null, session: null },
            error,
          }));
          if (!result.error) return result;
          lastError = result.error;
          if (!isServiceBusyError(result.error)) return result;
        }
        return { data: { user: null, session: null }, error: lastError as any };
      };

      const finishLogin = async (authUserId: string, accessToken: string, authUser?: AuthUserSnapshot) => {
        return withProfileLoading(async () => {
          const { profile, error: profileError } = await fetchOrCreateAuthProfile(
            authUserId,
            accessToken,
            authUser?.email || '',
            authUser?.user_metadata,
            import.meta.env.VITE_SUPABASE_URL,
            import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            (url, init) => fetchWithAbort(url.toString(), init || {}, PROFILE_TIMEOUT_MS),
          );
          if (profileError || !profile) {
            throw profileError || new Error('Profile could not be initialized');
          }
          if (profile.status === 'suspended') {
            await clearSdkSession();
            setUser(null);
            return { suspended: true, accessDenied: false };
          }
          const authenticatedEmail = authUser?.email?.trim().toLowerCase() || '';
          if (!authenticatedEmail) throw new Error('Authenticated email is unavailable');
          if (portal && !canAccessLoginPortal(authenticatedEmail, profile.role, portal)) {
            await clearSdkSession();
            setUser(null);
            return { suspended: false, accessDenied: true };
          }
          setUser(profileToUser(profile, authenticatedEmail));
          return { suspended: false, accessDenied: false };
        });
      };

      if (normalizedIdentifier === SUPER_ADMIN_EMAIL || normalizedIdentifier === 'superadmin') {
        const adminEmail = SUPER_ADMIN_EMAIL;
        const { data: signInData, error: signInError } = await signInWithRetry(adminEmail);
        if (signInError) {
          return { success: false, error: isServiceBusyError(signInError) ? TEMPORARY_LOGIN_ERROR : getLoginFailureMessage(signInError) };
        }
        if (signInData.user?.id && signInData.session?.access_token) {
          const result = await finishLogin(signInData.user.id, signInData.session.access_token, signInData.user);
          if (result.suspended) {
            return { success: false, error: 'Your account has been suspended. Please contact support.' };
          }
          if (result.accessDenied) return { success: false, error: 'Admin accounts must sign in at /admin.html.' };
        } else {
          return { success: false, error: TEMPORARY_LOGIN_ERROR };
        }
        return { success: true };
      }

      // Resolve email/username through the profile + auth sync helper so updated credentials work immediately
      let email = trimmedIdentifier.toLowerCase();
      // Only resolve via RPC when identifier is not an email (saves a roundtrip)
      if (!trimmedIdentifier.includes('@')) {
        const { email: resolvedEmail, error: resolveError } = await resolveLoginEmail(
          trimmedIdentifier,
          import.meta.env.VITE_SUPABASE_URL,
          import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          (url, init) => fetchWithAbort(url.toString(), init || {}, PROFILE_TIMEOUT_MS),
        );
        if (resolveError) {
          return {
            success: false,
            error: isServiceBusyError(resolveError)
              ? TEMPORARY_LOGIN_ERROR
              : resolveError.code === 'supabase_config_missing'
                ? resolveError.message
              : 'Username lookup is unavailable. Try signing in with your email address.',
          };
        }
        if (!resolvedEmail) {
          return { success: false, error: 'No account was found for that username. Check it or try your email address.' };
        }
        email = resolvedEmail;
      }

      const { data, error } = await signInWithRetry(email);
      if (error) {
        return { success: false, error: isServiceBusyError(error) ? TEMPORARY_LOGIN_ERROR : getLoginFailureMessage(error) };
      }

      if (data.user && data.session?.access_token) {
        const result = await finishLogin(data.user.id, data.session.access_token, data.user);
        if (result?.suspended) {
          return { success: false, error: 'Your account has been suspended. Please contact support.' };
        }
        if (result?.accessDenied) {
          return {
            success: false,
            error: portal === 'admin'
              ? 'Only admin accounts can sign in at /admin.html.'
              : 'Admin accounts must sign in at /admin.html.',
          };
        }
        // Fire-and-forget — do not block login on geo lookup
        detectAndUpdateLocation(data.user.id);
      } else {
        return { success: false, error: TEMPORARY_LOGIN_ERROR };
      }

      return { success: true };
    } catch (error) {
      console.error('Login failed:', error);
      return { success: false, error: isServiceBusyError(error) ? TEMPORARY_LOGIN_ERROR : getLoginFailureMessage(error) };
    } finally {
      loginInProgress.current = false;
    }
  }, [loadProfile, setUser, withProfileLoading]);

  const signup = useCallback(async (data: { name: string; username: string; email: string; password: string; transactionPassword: string; referralCode?: string; phone?: string }): Promise<{ success: boolean; error?: string; emailConfirmationRequired?: boolean }> => {
    let registrationsAllowed: boolean;
    let bonus: ReturnType<typeof getRegistrationBonus>;
    let trialEnabled: boolean;
    try {
      const [registrationSetting, currentBonus, trialSetting] = await Promise.all([
        fetchPlatformSetting('registrations_allowed', { enabled: true }),
        fetchRegistrationBonusFromCloud(),
        fetchTrialEnabled(),
      ]);
      registrationsAllowed = registrationSetting.enabled;
      bonus = currentBonus;
      trialEnabled = trialSetting;
    } catch (error) {
      console.error('Unable to load registration settings:', error);
      return { success: false, error: 'Registration is temporarily unavailable. Please try again later.' };
    }

    if (!registrationsAllowed) {
      return { success: false, error: 'New registrations are currently disabled.' };
    }

    const startingBalance = trialEnabled ? 25 : (bonus.enabled ? bonus.amount : 0);

    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email.trim(),
      password: data.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          name: data.name.trim(),
          username: data.username.trim(),
          transaction_password: data.transactionPassword,
          initial_balance: startingBalance,
        },
      },
    });

    if (error) return { success: false, error: error.message };
    if (!authData.user) return { success: false, error: 'Signup failed' };

    // Update profile with additional fields (phone, referral)
    const updates: Record<string, any> = {};
    if (data.phone) updates.phone = data.phone;
    if (data.referralCode) updates.referred_by = data.referralCode;
    if (trialEnabled) {
      updates.balance = 25;
      updates.membership = 'trial';
    } else if (bonus.enabled) {
      updates.balance = bonus.amount;
    }

    if (Object.keys(updates).length > 0) {
      await supabase
        .from('profiles')
        .update(updates as any)
        .eq('user_id', authData.user.id);
    }

    // Registration does not auto-login; users must sign in manually with their password.
    await clearSdkSession();

    return { success: true, emailConfirmationRequired: !authData.session };
  }, [loadProfile]);

  const logout = useCallback(async () => {
    setUser(null);
    localStorage.removeItem('dm_user');
    await clearSdkSession();
  }, [user]);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };

      // If not super admin, update in Supabase
      if (prev.id !== getSuperAdmin().id) {
        const profileUpdates: Record<string, any> = {};
        if (updates.name) profileUpdates.name = updates.name;
        if (updates.username) profileUpdates.username = updates.username;
        if (updates.email) profileUpdates.email = updates.email;
        if (updates.membership) profileUpdates.membership = updates.membership;
        if (updates.avatar !== undefined) profileUpdates.avatar_url = updates.avatar;
        if (Object.keys(profileUpdates).length > 0) {
          supabase.from('profiles').update(profileUpdates as any).eq('user_id', prev.id).then();
        }
      }
      return updated;
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user || user.id === getSuperAdmin().id) return;
    await loadProfile(user.id);
  }, [user, loadProfile]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isAuthReady, isProfileLoading, login, signup, logout, updateUser, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Safe fallback for components that may render outside the provider
    // (e.g. transient HMR boundaries). Treat as unauthenticated guest.
    return {
      user: null,
      isAuthenticated: false,
      isAuthReady: true,
      isProfileLoading: false,
      login: async () => ({ success: false, error: 'Wrong password' }),
      signup: async () => ({ success: false, error: 'Wrong password' }),
      logout: async () => {},
      updateUser: () => {},
      refreshProfile: async () => {},
    } as AuthContextType;
  }
  return ctx;
}
