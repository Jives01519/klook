import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSuperAdmin, isSuperAdminEmail, SUPER_ADMIN_EMAIL } from '@/lib/userStore';

describe('super admin identity', () => {
  const storedValues = new Map<string, string>();

  beforeEach(() => {
    storedValues.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storedValues.get(key) ?? null,
      setItem: (key: string, value: string) => storedValues.set(key, value),
      removeItem: (key: string) => storedValues.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('recognizes only the canonical email, case-insensitively', () => {
    expect(isSuperAdminEmail(SUPER_ADMIN_EMAIL)).toBe(true);
    expect(isSuperAdminEmail(SUPER_ADMIN_EMAIL.toUpperCase())).toBe(true);
    expect(isSuperAdminEmail('admin@another-domain.com')).toBe(false);
    expect(isSuperAdminEmail(null)).toBe(false);
  });

  it('does not allow persisted overrides to change the super admin identity or role', () => {
    localStorage.setItem('dm_super_admin', JSON.stringify({
      email: 'admin@another-domain.com',
      role: 'user',
    }));

    expect(getSuperAdmin()).toMatchObject({
      email: SUPER_ADMIN_EMAIL,
      role: 'admin',
    });
  });
});
