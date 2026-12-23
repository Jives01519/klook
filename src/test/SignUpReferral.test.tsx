import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignUp from '@/pages/SignUp';

const authState = vi.hoisted(() => ({
  signup: vi.fn(),
  isAuthenticated: false,
  user: null,
}));

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => authState,
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('sign-up invitation links', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    authState.signup.mockReset();
    authState.isAuthenticated = false;
    authState.user = null;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prefills the invitation code from the invite link query parameter', () => {
    render(
      <MemoryRouter initialEntries={['/signup?ref=HOTEL123']}>
        <SignUp />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Invitation Code')).toHaveValue('HOTEL123');
  });
});
