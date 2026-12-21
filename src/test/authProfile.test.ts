import { describe, expect, it, vi } from 'vitest';
import { fetchOrCreateAuthProfile } from '@/lib/authProfile';

const profile = {
  user_id: 'user-id',
  name: 'Joe Boy',
  username: 'Joeboy123',
  email: 'joe@example.com',
  role: 'user',
  membership: 'normal',
  joined_at: '2026-01-01T00:00:00Z',
  avatar_url: null,
  status: 'active',
};

describe('fetchOrCreateAuthProfile', () => {
  it('initializes a missing profile from the authenticated user metadata', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(new Response('[]', { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([profile]), { status: 201 }));

    const result = await fetchOrCreateAuthProfile(
      'user-id',
      'access-token',
      'joe@example.com',
      { name: ' Joe Boy ', username: ' Joeboy123 ' },
      'https://project.supabase.co',
      'publishable-key',
      request,
    );

    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[0][1]).toMatchObject({ method: 'GET' });
    expect(request.mock.calls[1][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({
        user_id: 'user-id',
        name: 'Joe Boy',
        username: 'Joeboy123',
        email: 'joe@example.com',
      }),
    });
    expect(result).toEqual({ profile, error: null });
  });

  it('does not insert or overwrite an existing profile', async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify([profile]), { status: 200 }));

    const result = await fetchOrCreateAuthProfile(
      'user-id',
      'access-token',
      'joe@example.com',
      undefined,
      'https://project.supabase.co',
      'publishable-key',
      request,
    );

    expect(request).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ profile, error: null });
  });

  it('re-reads after a concurrent profile insert', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(new Response('[]', { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: '23505' }), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([profile]), { status: 200 }));

    const result = await fetchOrCreateAuthProfile(
      'user-id',
      'access-token',
      'joe@example.com',
      undefined,
      'https://project.supabase.co',
      'publishable-key',
      request,
    );

    expect(request).toHaveBeenCalledTimes(3);
    expect(result).toEqual({ profile, error: null });
  });

  it('returns RLS or permission errors instead of claiming the profile was created', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(new Response('[]', { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'new row violates row-level security policy' }), { status: 403 }),
      );

    const result = await fetchOrCreateAuthProfile(
      'user-id',
      'access-token',
      'joe@example.com',
      undefined,
      'https://project.supabase.co',
      'publishable-key',
      request,
    );

    expect(result).toMatchObject({
      profile: null,
      error: { status: 403, message: 'new row violates row-level security policy' },
    });
  });

  it('reports missing Supabase configuration without issuing a profile request', async () => {
    const request = vi.fn();

    const result = await fetchOrCreateAuthProfile(
      'user-id',
      'access-token',
      'joe@example.com',
      undefined,
      undefined,
      undefined,
      request,
    );

    expect(request).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      profile: null,
      error: { code: 'supabase_config_missing' },
    });
  });
});
