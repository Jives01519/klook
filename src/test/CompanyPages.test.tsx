import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import About from '@/pages/About';
import Blog from '@/pages/Blog';
import Newsroom from '@/pages/Newsroom';
import Partner from '@/pages/Partner';

describe('Klook company pages', () => {
  it('shows the hotel-focused About page and local company navigation', () => {
    render(<MemoryRouter initialEntries={['/about']}><About /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Looking for joy?' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Thoughtful details make a better stay.' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Company pages' })).toBeInTheDocument();
  });

  it('shows the hotel partnership sections and adapts the contact path to the selected business', () => {
    render(<MemoryRouter initialEntries={['/partner']}><Partner /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Why Partner with Us' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Local hospitality, connected worldwide' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Hospitality partners collaborating around a meeting table' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(5);
    const contactLink = screen.getByRole('link', { name: /Join our hotel network/ });
    expect(contactLink).toHaveAttribute(
      'href',
      'mailto:support@klook.com?subject=Hotel%20partnership%20inquiry%20-%20Independent%20hotel',
    );

    fireEvent.click(screen.getByRole('radio', { name: /Hotel group/ }));

    expect(contactLink).toHaveAttribute(
      'href',
      'mailto:support@klook.com?subject=Hotel%20partnership%20inquiry%20-%20Hotel%20group',
    );
  });

  it('filters and paginates hotel-focused newsroom stories', () => {
    render(<MemoryRouter initialEntries={['/newsroom']}><Newsroom /></MemoryRouter>);
    expect(screen.getAllByRole('img', { name: 'Audience listening to a presenter at a travel industry conference' })).toHaveLength(2);
    expect(screen.getAllByRole('heading', { name: 'From inspiration to check-in: what travelers value in a hotel stay' })).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Read this article' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Email our team' })).toHaveAttribute(
      'href',
      'mailto:support@klook.com?subject=Newsroom%20inquiry',
    );
    const latest = screen.getByRole('region', { name: 'Newsroom updates' });
    expect(within(latest).getAllByRole('article')).toHaveLength(6);

    fireEvent.click(within(latest).getByRole('button', { name: 'Page 2' }));

    expect(within(latest).getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(within(latest).getAllByRole('article')).toHaveLength(6);

    fireEvent.click(within(latest).getByRole('button', { name: 'Hotel partnerships' }));

    expect(within(latest).getAllByRole('article')).toHaveLength(3);
    expect(within(latest).getByRole('heading', { name: 'Independent hotels share the welcome only they can offer' })).toBeInTheDocument();
  });

  it('shows featured hotel stories and filters the blog by destination', () => {
    render(<MemoryRouter initialEntries={['/blog']}><Blog /></MemoryRouter>);
    expect(screen.getByText('Blog', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search destinations or hotel stories' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your guide to everywhere' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Featured posts' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'App' })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Choose a destination' }), { target: { value: 'Kyoto' } });

    const allStories = screen.getByRole('heading', { name: 'Explore all stories' }).closest('section');
    if (!allStories) throw new Error('All stories section is missing');
    expect(within(allStories).getAllByRole('article')).toHaveLength(1);
    expect(within(allStories).getByRole('heading', { name: 'Where to stay in Kyoto: find a neighborhood that feels like you' })).toBeInTheDocument();
  });
});
