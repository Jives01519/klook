import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Landing from '@/pages/Landing';
import KlookHomeContent from '@/components/KlookHomeContent';

function renderLanding() {
  return render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  );
}

describe('Klook hotel homepage', () => {
  it('renders the public hotel marketplace without user-panel navigation or membership levels', () => {
    renderLanding();

    expect(screen.getAllByRole('link', { name: 'Klook home' })).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Your world of joy' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Offers for you' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Popular regions & destinations' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Popular landmarks & stays' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'More to explore' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Why choose Klook' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'User panel quick links' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Membership Levels' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin');
    expect(screen.getByRole('link', { name: 'Sign in' }).querySelector('img')).toHaveAttribute('src', '/profile-avatar.png');
    expect(screen.getByRole('textbox', { name: 'Destination' })).toBeInTheDocument();
    expect(screen.getByLabelText('Check-in date')).toBeInTheDocument();
    expect(screen.getByLabelText('Check-out date')).toBeInTheDocument();
    expect(screen.getByLabelText('Guests & rooms')).toBeInTheDocument();
  });

  it('renders quick links and membership levels when shown in the user panel', () => {
    render(
      <MemoryRouter>
        <KlookHomeContent isAuthenticated showUserPanelSections showMembershipLevels />
      </MemoryRouter>,
    );

    expect(screen.getByRole('navigation', { name: 'User panel quick links' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Starting/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Membership Levels' })).toBeInTheDocument();
  });

  it('shows full membership benefits and upgrade links on the homepage', () => {
    render(
      <MemoryRouter>
        <KlookHomeContent showMembershipLevels />
      </MemoryRouter>,
    );

    const heading = screen.getByRole('heading', { name: 'Membership Levels' });
    const section = heading.closest('section');
    expect(section).not.toBeNull();
    if (!section) throw new Error('Membership section is missing');

    const membership = within(section);
    expect(membership.getAllByRole('listitem')).toHaveLength(20);
    expect(membership.getAllByText('Deposit')).toHaveLength(5);
    expect(membership.getAllByText('Tasks')).toHaveLength(5);
    expect(membership.getAllByText('Profit')).toHaveLength(5);
    for (const taskCount of ['45/day', '50/day', '55/day', '60/day', '65/day']) {
      expect(membership.getByText(taskCount)).toBeInTheDocument();
    }
    expect(membership.getAllByRole('link', { name: /Sign in to upgrade to VIP/ })).toHaveLength(5);
    expect(membership.queryByText(/explore/i)).not.toBeInTheDocument();
  });

  it('filters featured stays and reports the submitted hotel search criteria', () => {
    renderLanding();
    fireEvent.change(screen.getByRole('textbox', { name: 'Destination' }), {
      target: { value: 'Singapore' },
    });
    fireEvent.change(screen.getByLabelText('Check-in date'), { target: { value: '2026-09-10' } });
    fireEvent.change(screen.getByLabelText('Check-out date'), { target: { value: '2026-09-12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search stays' }));

    expect(screen.getByRole('status')).toHaveTextContent('Showing 1 featured stay for “Singapore”');
    expect(screen.getByRole('status')).toHaveTextContent('2026-09-10 to 2026-09-12');
    expect(screen.getByRole('heading', { name: 'Marina Bay Sands' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mount Fuji view stays' })).not.toBeInTheDocument();
  });

  it('rejects a checkout date before check-in', () => {
    renderLanding();
    fireEvent.change(screen.getByLabelText('Check-in date'), { target: { value: '2026-09-12' } });
    fireEvent.change(screen.getByLabelText('Check-out date'), { target: { value: '2026-09-10' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Destination' }), {
      target: { value: 'Singapore' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search stays' }));

    expect(screen.getByRole('status')).toHaveTextContent('Check-out must be after check-in.');
  });
});
