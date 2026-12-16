import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Landing from '@/pages/Landing';

const chatStore = vi.hoisted(() => ({
  getOrCreateGuestChatId: vi.fn(() => 'guest_contact-form'),
  sendMessage: vi.fn(),
}));

vi.mock('@/lib/chatStore', () => chatStore);
vi.mock('@/components/FloatingSupport', () => ({ default: () => null }));

function renderLanding() {
  return render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  );
}

function fillContactForm() {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Jamie Example' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'jamie@example.com' } });
  fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '555-0100' } });
  fireEvent.change(screen.getByLabelText('Company website'), { target: { value: 'https://example.com' } });
  fireEvent.change(screen.getByLabelText('What would you like to focus on?'), {
    target: { value: 'Improve online sales' },
  });
}

describe('landing contact form', () => {
  beforeEach(() => {
    chatStore.getOrCreateGuestChatId.mockReturnValue('guest_contact-form');
    chatStore.sendMessage.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('delivers contact details and the message to the guest live-chat conversation', async () => {
    chatStore.sendMessage.mockResolvedValue({ id: 'message-1' });
    renderLanding();
    fillContactForm();
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(chatStore.sendMessage).toHaveBeenCalledWith({
        conversationId: 'guest_contact-form',
        senderId: 'guest_contact-form',
        senderName: 'Jamie Example',
        text: expect.stringContaining('Email: jamie@example.com'),
      });
    });
    expect(chatStore.sendMessage.mock.calls[0][0].text).toContain('Improve online sales');
    expect(chatStore.sendMessage.mock.calls[0][0].text).toContain('Source:');
    expect(screen.getByRole('status')).toHaveTextContent('Your message has been sent to our team');
    expect(screen.getAllByRole('link', { name: 'support@bluetuskr-work.com' }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/info@/)).not.toBeInTheDocument();
  });

  it('reports a delivery failure without showing a success message', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    chatStore.sendMessage.mockResolvedValue(null);
    renderLanding();
    fillContactForm();
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('We could not send your message');
    expect(screen.getByRole('status')).toHaveTextContent('support@bluetuskr-work.com');
  });
});
