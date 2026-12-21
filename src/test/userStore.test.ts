import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canAccessLoginPortal,
  getSuperAdmin,
  hasSuperAdminAccess,
  isSuperAdminEmail,
  resolveUserRole,
  SUPER_ADMIN_EMAIL,
} from '@/lib/userStore';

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
    expect(SUPER_ADMIN_EMAIL).toBe('klook@admin.com');
    expect(isSuperAdminEmail(SUPER_ADMIN_EMAIL)).toBe(true);
    expect(isSuperAdminEmail(SUPER_ADMIN_EMAIL.toUpperCase())).toBe(true);
    expect(isSuperAdminEmail('admin@another-domain.com')).toBe(false);
    expect(isSuperAdminEmail(null)).toBe(false);
    expect(resolveUserRole(SUPER_ADMIN_EMAIL, 'user')).toBe('user');
    expect(resolveUserRole(SUPER_ADMIN_EMAIL, 'super_admin')).toBe('super_admin');
    expect(resolveUserRole('owner@example.com', 'super_admin')).toBe('admin');
    expect(resolveUserRole('staff@example.com', 'admin')).toBe('admin');
    expect(hasSuperAdminAccess('owner@example.com', 'super_admin')).toBe(false);
    expect(hasSuperAdminAccess(SUPER_ADMIN_EMAIL, 'user')).toBe(false);
    expect(hasSuperAdminAccess(SUPER_ADMIN_EMAIL, 'super_admin')).toBe(true);
    expect(hasSuperAdminAccess('staff@example.com', 'admin')).toBe(false);
  });

  it('restricts each login portal to its matching account roles', () => {
    expect(canAccessLoginPortal('member@example.com', 'user', 'user')).toBe(true);
    expect(canAccessLoginPortal('member@example.com', 'user', 'admin')).toBe(false);
    expect(canAccessLoginPortal('staff@example.com', 'admin', 'admin')).toBe(true);
    expect(canAccessLoginPortal('staff@example.com', 'admin', 'user')).toBe(false);
    expect(canAccessLoginPortal('owner@example.com', 'super_admin', 'admin')).toBe(true);
    expect(canAccessLoginPortal('owner@example.com', 'super_admin', 'user')).toBe(false);
    expect(canAccessLoginPortal(SUPER_ADMIN_EMAIL, 'super_admin', 'admin')).toBe(true);
    expect(canAccessLoginPortal(SUPER_ADMIN_EMAIL, 'admin', 'user')).toBe(false);
  });

  it('does not allow persisted overrides to change the super admin identity or role', () => {
    localStorage.setItem('dm_super_admin', JSON.stringify({
      email: 'admin@another-domain.com',
      role: 'user',
    }));

    expect(getSuperAdmin()).toMatchObject({
      email: SUPER_ADMIN_EMAIL,
      role: 'super_admin',
    });
  });
});
