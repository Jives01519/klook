import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/types/membership';

const user: User = {
  id: 'user-1',
  name: 'Klook Guest',
  username: 'guest',
  email: 'guest@example.com',
  role: 'user',
  membership: 'normal',
  joinedAt: '2026-01-01',
};

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user, logout: vi.fn() }),
}));

vi.mock('@/hooks/use-mobile', () => ({
  useIsMobile: () => false,
  useIsTablet: () => false,
}));

vi.mock('@/components/FloatingSupport', () => ({ default: () => null }));

import DashboardLayout from '@/components/DashboardLayout';

function renderDashboard(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<p>Dashboard home</p>} />
          <Route path="profile" element={<p>Profile page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('dashboard side navigation visibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keeps the side navigation hidden on the dashboard home page', () => {
    renderDashboard('/dashboard');

    expect(screen.getByText('Dashboard home')).toBeInTheDocument();
    expect(screen.queryByText('Your account')).not.toBeInTheDocument();
  });

  it('shows the side navigation on the profile page', () => {
    renderDashboard('/dashboard/profile');

    expect(screen.getByText('Profile page')).toBeInTheDocument();
    expect(screen.getByText('Your account')).toBeInTheDocument();
  });
});
