import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import KlookHeader from '@/components/KlookHeader';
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

function CurrentPath() {
  return <output data-testid="current-path">{useLocation().pathname}</output>;
}

describe('Klook header profile navigation', () => {
  it('opens the profile page when the avatar is selected', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <KlookHeader user={user} />
        <CurrentPath />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open profile' }));

    expect(screen.getByTestId('current-path')).toHaveTextContent('/dashboard/profile');
  });
});
