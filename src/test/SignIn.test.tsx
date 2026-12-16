import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignIn from '@/pages/SignIn';

const authState = vi.hoisted(() => ({
  login: vi.fn(),
  logout: vi.fn(),
  isAuthenticated: false,
  isAuthReady: true,
  isProfileLoading: false,
  user: null as null | { email: string; role: 'user' | 'admin' | 'super_admin' },
}));

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => authState,
}));
vi.mock('@/components/FloatingSupport', () => ({ default: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function renderSignIn(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/signin" element={<SignIn portal="user" />} />
        <Route path="/admin.html" element={<SignIn portal="admin" />} />
        <Route path="/admin" element={<p>Admin dashboard</p>} />
        <Route path="/dashboard" element={<p>User dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('sign-in session restoration', () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    authState.login.mockReset();
    authState.logout.mockReset();
    authState.isAuthenticated = false;
    authState.isAuthReady = true;
    authState.isProfileLoading = false;
    authState.user = null;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects a restored admin session without signing it out on /signin', async () => {
    authState.isAuthenticated = true;
    authState.user = { email: 'admin@bluetuskr.com', role: 'super_admin' };

    renderSignIn('/signin');

    expect(await screen.findByText('Admin dashboard')).toBeInTheDocument();
    expect(authState.logout).not.toHaveBeenCalled();
  });

  it('does not redirect or sign out a provisional admin while the profile is loading', () => {
    authState.isAuthenticated = true;
    authState.isProfileLoading = true;
    authState.user = { email: 'admin@bluetuskr.com', role: 'super_admin' };

    renderSignIn('/admin.html');

    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(authState.logout).not.toHaveBeenCalled();
  });

  it('passes the user portal explicitly when submitting the standard sign-in form', async () => {
    authState.login.mockResolvedValue({ success: false, error: 'Admin accounts must sign in at /admin.html.' });
    renderSignIn('/signin');
    fireEvent.change(screen.getByLabelText('Email or Username'), { target: { value: 'admin@bluetuskr.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(authState.login).toHaveBeenCalledWith('admin@bluetuskr.com', 'secret', 'user');
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Admin accounts must sign in at /admin.html.');
  });
});
