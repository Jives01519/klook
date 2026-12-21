export interface LoginLookupError {
  message: string;
  status?: number;
  code?: string;
}

export async function resolveLoginEmail(
  identifier: string,
  supabaseUrl: string | null | undefined,
  publishableKey: string | null | undefined,
  request: typeof fetch,
): Promise<{ email: string | null; error: LoginLookupError | null }> {
  const baseUrl = (supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!baseUrl || !publishableKey?.trim()) {
    return {
      email: null,
      error: {
        message: 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
        code: 'supabase_config_missing',
      },
    };
  }

  const response = await request(
    `${baseUrl}/rest/v1/rpc/get_login_email`,
    {
      method: 'POST',
      headers: {
        apikey: publishableKey.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ _identifier: identifier.trim() }),
    },
  );
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const details = payload as { message?: string; msg?: string; error?: string; code?: string } | null;
    return {
      email: null,
      error: {
        message: details?.message || details?.msg || details?.error || `Username lookup failed (${response.status}).`,
        status: response.status,
        code: details?.code || details?.error,
      },
    };
  }

  const email = typeof payload === 'string' ? payload.trim().toLowerCase() : '';
  return { email: email || null, error: null };
}

export function getLoginFailureMessage(error: unknown): string {
  const details = error as { message?: string; code?: string } | null;
  const message = String(details?.message || error || '').trim();
  const code = String(details?.code || '').toLowerCase();

  if (
    code === 'email_not_confirmed' ||
    code === 'email_not_verified' ||
    /email (is )?not confirmed|confirm your email|email confirmation required/i.test(message)
  ) {
    return 'Please confirm your email before signing in. Check your inbox for the confirmation link.';
  }

  if (
    code === 'invalid_credentials' ||
    /invalid login credentials|invalid credentials|invalid email or password|wrong password/i.test(message)
  ) {
    return 'Wrong email/username or password.';
  }

  return message || 'Sign in could not be completed. Please try again.';
}
