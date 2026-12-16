import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getConversationMessages, loadChatMessages } from '@/lib/chatStore';

const mocks = vi.hoisted(() => {
  const state: { pages: unknown[][]; pageIndex: number } = { pages: [], pageIndex: 0 };
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    range: vi.fn(),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.range.mockImplementation(() => {
    const data = state.pages[state.pageIndex] || [];
    state.pageIndex += 1;
    return Promise.resolve({ data, error: null });
  });
  return { state, query, from: vi.fn(() => query) };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from },
}));

const chatRow = (index: number) => ({
  id: `message-${index}`,
  conversation_id: 'user-1',
  sender_id: 'user-1',
  sender_name: 'User',
  text: `Message ${index}`,
  file_url: '',
  file_name: '',
  file_type: '',
  timestamp: new Date(index * 1000).toISOString(),
  created_at: new Date(index * 1000).toISOString(),
  read: false,
  deleted_for_all: index === 0,
});

describe('chat history loading', () => {
  beforeEach(() => {
    mocks.state.pages = [];
    mocks.state.pageIndex = 0;
    vi.clearAllMocks();
  });

  it('loads every page in created_at order and includes legacy hidden messages', async () => {
    mocks.state.pages = [
      Array.from({ length: 1000 }, (_, index) => chatRow(index)),
      [chatRow(1000)],
    ];

    await loadChatMessages('user-1');
    const messages = getConversationMessages('user-1');

    expect(messages).toHaveLength(1001);
    expect(messages[0].text).toBe('Message 0');
    expect(messages[0].deletedForAll).toBe(true);
    expect(messages[1000].text).toBe('Message 1000');
    expect(mocks.query.order).toHaveBeenCalledWith('created_at', { ascending: true });
    expect(mocks.query.range.mock.calls).toEqual([[0, 999], [1000, 1999]]);
  });
});
