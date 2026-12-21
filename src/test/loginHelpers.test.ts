import { describe, expect, it, vi } from 'vitest';
import { getLoginFailureMessage, resolveLoginEmail } from '@/lib/loginHelpers';

describe('resolveLoginEmail', () => {
  it('uses the case-insensitive login RPC with a trimmed username', async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(JSON.stringify('joeboy@example.com'), { status: 200 }),
    );

    const result = await resolveLoginEmail(
      ' Joeboy123 ',
      'https://project.supabase.co/',
      'publishable-key',
      request,
    );

    expect(request).toHaveBeenCalledWith(
      'https://project.supabase.co/rest/v1/rpc/get_login_email',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ _identifier: 'Joeboy123' }),
      }),
    );
    expect(result).toEqual({ email: 'joeboy@example.com', error: null });
  });

  it('returns RPC failures instead of falling back to an RLS-protected profiles query', async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'function not found', code: 'PGRST202' }), { status: 404 }),
    );

    const result = await resolveLoginEmail('Joeboy123', 'https://project.supabase.co', 'key', request);

    expect(request).toHaveBeenCalledTimes(1);
    expect(result.email).toBeNull();
    expect(result.error).toMatchObject({ message: 'function not found', code: 'PGRST202', status: 404 });
  });

  it('returns null when the RPC finds no matching username', async () => {
    const request = vi.fn().mockResolvedValue(new Response('null', { status: 200 }));

    await expect(resolveLoginEmail('unknown', 'https://project.supabase.co', 'key', request))
      .resolves.toEqual({ email: null, error: null });
  });

  it('handles a missing Supabase URL or key without calling replace on undefined', async () => {
    const request = vi.fn();

    const result = await resolveLoginEmail('Joeboy123', undefined, undefined, request);

    expect(request).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      email: null,
      error: { code: 'supabase_config_missing' },
    });
  });
});

describe('getLoginFailureMessage', () => {
  it('explains that email confirmation is required', () => {
    expect(getLoginFailureMessage({ code: 'email_not_confirmed', message: 'Email not confirmed' }))
      .toContain('confirm your email');
  });

  it('keeps invalid credentials distinct from email confirmation', () => {
    expect(getLoginFailureMessage({ code: 'invalid_credentials', message: 'Invalid login credentials' }))
      .toBe('Wrong email/username or password.');
  });

  it('preserves useful non-credential errors', () => {
    expect(getLoginFailureMessage({ message: 'Profile lookup failed' })).toBe('Profile lookup failed');
  });
});
