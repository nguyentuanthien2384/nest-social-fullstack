import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../types';

vi.mock('../api/chat.api', () => ({
  chatApi: {
    getConversations: vi.fn().mockResolvedValue([]),
    getMessages: vi.fn().mockResolvedValue([]),
    markAsRead: vi.fn().mockResolvedValue({ updatedCount: 0 }),
  },
}));

vi.mock('../services/socket', () => ({
  getChatSocket: vi.fn(() => null),
  isSocketConnected: vi.fn(() => false),
  connectChatSocket: vi.fn(),
  disconnectChatSocket: vi.fn(),
}));

import { getConversationRoomId, useChatStore } from './chat.store';

describe('chat.store', () => {
  beforeEach(() => {
    useChatStore.setState({
      conversations: [],
      activePartner: null,
      activeRoomId: null,
      messages: [],
      isLoadingConversations: false,
      isLoadingMessages: false,
      isWsConnected: false,
      unreadTotal: 0,
      onlineUserIds: [],
      typingUsers: {},
    });
  });

  it('builds deterministic conversation room IDs', () => {
    expect(getConversationRoomId(5, 2)).toBe('conversation:2_5');
    expect(getConversationRoomId(2, 5)).toBe('conversation:2_5');
  });

  it('appends message to active conversation, prevents duplicates, and clears typing indicator', () => {
    useChatStore.setState({
      activePartner: { id: 2, name: 'Bob', email: 'bob@example.com' },
      typingUsers: {
        'conversation:1_2': [{ userId: 2, name: 'bob', email: 'bob@example.com' }],
      },
    });

    const msg: ChatMessage = {
      id: 101,
      content: 'Chào Alice!',
      senderId: 2,
      receiverId: 1,
      roomId: 'conversation:1_2',
      createdAt: '2026-12-22T03:00:00.000Z',
    };

    useChatStore.getState().addMessage(msg, 1);
    useChatStore.getState().addMessage(msg, 1);

    const state = useChatStore.getState();
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0].content).toBe('Chào Alice!');
    expect(state.typingUsers['conversation:1_2']).toEqual([]);
    expect(state.unreadTotal).toBe(0);
  });

  it('increments unread count for non-active conversations', () => {
    useChatStore.setState({
      activePartner: { id: 9, name: 'Other', email: 'other@example.com' },
    });

    useChatStore.getState().addMessage(
      {
        id: 202,
        content: 'Tin nhắn chưa đọc',
        senderId: 3,
        receiverId: 1,
        roomId: 'conversation:1_3',
        createdAt: '2026-12-22T03:05:00.000Z',
      },
      1,
    );

    const state = useChatStore.getState();
    expect(state.messages).toHaveLength(0);
    expect(state.unreadTotal).toBe(1);
    expect(state.conversations[0].unreadCount).toBe(1);
  });
});

