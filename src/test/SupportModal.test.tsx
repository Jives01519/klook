import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FloatingSupport from '@/components/FloatingSupport';

const mocks = vi.hoisted(() => {
  const channel = {
    on: vi.fn(),
    subscribe: vi.fn(),
  };
  channel.on.mockReturnValue(channel);
  channel.subscribe.mockReturnValue(channel);

  return {
    channel,
    getOrCreateGuestChatId: vi.fn(() => 'guest_support-test'),
    loadGuestMessages: vi.fn(),
    sendMessage: vi.fn(),
  };
});

vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: vi.fn(() => mocks.channel),
    removeChannel: vi.fn(),
  },
}));
vi.mock('@/lib/chatStore', () => ({
  fileToBase64: vi.fn(),
  getConversationMessages: vi.fn(() => []),
  getOrCreateGuestChatId: mocks.getOrCreateGuestChatId,
  loadChatMessages: vi.fn(),
  loadGuestMessages: mocks.loadGuestMessages,
  markMessagesAsRead: vi.fn(),
  sendMessage: mocks.sendMessage,
}));
vi.mock('@/lib/userStore', () => ({
  fetchWhatsAppNumberFromCloud: vi.fn().mockResolvedValue(''),
  subscribeWhatsAppNumber: vi.fn(() => () => {}),
}));

describe('floating support chat', () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    mocks.getOrCreateGuestChatId.mockReturnValue('guest_support-test');
    mocks.loadGuestMessages.mockReset().mockResolvedValue([]);
    mocks.sendMessage.mockReset().mockResolvedValue({
      id: 'message-1',
      conversationId: 'guest_support-test',
      senderId: 'guest_support-test',
      senderName: 'Website visitor',
      text: 'I would like to talk to a person.',
      timestamp: new Date().toISOString(),
      read: false,
    });
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    vi.stubGlobal('scrollTo', vi.fn());
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requires consent, then sends a guest message to the admin chat service', async () => {
    render(<FloatingSupport />);
    fireEvent.click(screen.getByRole('button', { name: 'Customer Support' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('BlueTuskr Marketplaces')).toBeInTheDocument();
    expect(screen.getByText(/uses a cookie to interact with you/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'I agree' }));
    expect(storage.get('bluetuskr_support_chat_consent')).toBe('true');

    fireEvent.change(screen.getByRole('textbox', { name: 'Type a message' }), {
      target: { value: 'I would like to talk to a person.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    await waitFor(() => {
      expect(mocks.sendMessage).toHaveBeenCalledWith({
        conversationId: 'guest_support-test',
        senderId: 'guest_support-test',
        senderName: 'Website visitor',
        text: 'I would like to talk to a person.',
      });
    });
    expect(await screen.findByText('I would like to talk to a person.')).toBeInTheDocument();
  });
});
