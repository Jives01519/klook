export interface AuthProfile {
  user_id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  membership: string;
  joined_at: string | null;
  avatar_url: string | null;
  status: string;
}

interface ProfileRequestError {
  message: string;
  status: number;
  code?: string;
}

function profileFromPayload(payload: unknown): AuthProfile | null {
  if (!Array.isArray(payload) || payload.length === 0) return null;
  const row: unknown = payload[0];
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const profile = row as Record<string, unknown>;
  if (
    typeof profile.user_id !== 'string' ||
    typeof profile.name !== 'string' ||
    typeof profile.username !== 'string' ||
    typeof profile.email !== 'string' ||
    typeof profile.role !== 'string' ||
    typeof profile.membership !== 'string' ||
    (profile.joined_at !== null && typeof profile.joined_at !== 'string') ||
    (profile.avatar_url !== null && typeof profile.avatar_url !== 'string') ||
    typeof profile.status !== 'string'
  ) {
    return null;
  }
  return {
    user_id: profile.user_id,
    name: profile.name,
    username: profile.username,
    email: profile.email,
    role: profile.role,
    membership: profile.membership,
    joined_at: profile.joined_at,
    avatar_url: profile.avatar_url,
    status: profile.status,
  };
}

export async function fetchOrCreateAuthProfile(
  userId: string,
  accessToken: string,
  authenticatedEmail: string,
  userMetadata: Record<string, unknown> | undefined,
  supabaseUrl: string | null | undefined,
  publishableKey: string | null | undefined,
  request: typeof fetch,
): Promise<{ profile: AuthProfile | null; error: ProfileRequestError | null }> {
  const baseUrl = (supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!baseUrl || !publishableKey?.trim()) {
    return {
      profile: null,
      error: {
        message: 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
        status: 0,
        code: 'supabase_config_missing',
      },
    };
  }
  const url = new URL(`${baseUrl}/rest/v1/profiles`);
  url.searchParams.set('select', 'user_id,name,username,email,role,membership,joined_at,avatar_url,status');
  url.searchParams.set('user_id', `eq.${userId}`);
  url.searchParams.set('limit', '1');

  const readProfile = async () => {
    const response = await request(url.toString(), {
      method: 'GET',
      headers: {
        apikey: publishableKey.trim(),
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const details = payload as { message?: string; error?: string; code?: string } | null;
      return {
        profile: null,
        error: {
          message: details?.message || details?.error || `Profile lookup failed (${response.status}).`,
          status: response.status,
          code: details?.code,
        } satisfies ProfileRequestError,
      };
    }
    return { profile: profileFromPayload(payload), error: null };
  };

  const existing = await readProfile();
  if (existing.error || existing.profile) return existing;

  const localPart = authenticatedEmail.split('@')[0] || 'Guest';
  const metadataName = userMetadata?.name;
  const metadataUsername = userMetadata?.username;
  const profileToInsert = {
    user_id: userId,
    name: typeof metadataName === 'string' && metadataName.trim() ? metadataName.trim() : localPart,
    username: typeof metadataUsername === 'string' && metadataUsername.trim()
      ? metadataUsername.trim()
      : localPart,
    email: authenticatedEmail.trim().toLowerCase(),
  };
  const createResponse = await request(url.toString(), {
    method: 'POST',
    headers: {
      apikey: publishableKey.trim(),
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(profileToInsert),
  });
  const createdPayload: unknown = await createResponse.json().catch(() => null);

  if (!createResponse.ok && createResponse.status !== 409) {
    const details = createdPayload as { message?: string; error?: string; code?: string } | null;
    return {
      profile: null,
      error: {
        message: details?.message || details?.error || `Profile initialization failed (${createResponse.status}).`,
        status: createResponse.status,
        code: details?.code,
      },
    };
  }

  const createdProfile = profileFromPayload(createdPayload);
  if (createdProfile) return { profile: createdProfile, error: null };

  return readProfile();
}
