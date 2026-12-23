import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  let service: ChatService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
    message: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  describe('getConversationRoomId', () => {
    it('should generate deterministic sorted room ID', () => {
      expect(service.getConversationRoomId(7, 2)).toBe('conversation:2_7');
      expect(service.getConversationRoomId(2, 7)).toBe('conversation:2_7');
    });
  });

  describe('canAccessRoom', () => {
    it('should allow participants and block outsiders on conversation rooms', () => {
      expect(service.canAccessRoom('conversation:2_7', 2)).toBe(true);
      expect(service.canAccessRoom('conversation:2_7', 7)).toBe(true);
      expect(service.canAccessRoom('conversation:2_7', 9)).toBe(false);
      expect(service.canAccessRoom('conversation:abc_2', 2)).toBe(false);
    });

    it('should restrict user notification rooms to the matching user', () => {
      expect(service.canAccessRoom('user:2', 2)).toBe(true);
      expect(service.canAccessRoom('user:7', 2)).toBe(false);
    });

    it('should allow general group chat rooms', () => {
      expect(service.canAccessRoom('room:general', 2)).toBe(true);
    });
  });

  describe('processRoomMessage', () => {
    const sender = {
      userId: 1,
      email: 'alice@example.com',
      role: Role.USER,
    };

    it('should throw BadRequestException when neither roomId nor receiverId is provided', async () => {
      await expect(
        service.processRoomMessage(sender, { content: 'Hello' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should save direct message and target sorted conversation room', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 2,
        name: 'Bob',
        email: 'bob@example.com',
      });
      mockPrisma.message.create.mockResolvedValue({
        id: 50,
        senderId: 1,
        receiverId: 2,
        content: 'Hi Bob',
        createdAt: new Date('2026-12-22T00:00:00.000Z'),
        sender: {
          id: 1,
          name: 'Alice',
          email: 'alice@example.com',
          profile: { avatarUrl: null },
        },
        receiver: {
          id: 2,
          name: 'Bob',
          email: 'bob@example.com',
        },
      });

      const result = await service.processRoomMessage(sender, {
        receiverId: 2,
        content: 'Hi Bob',
      });

      expect(result.targetRoom).toBe('conversation:1_2');
      expect(result.broadcastPayload.content).toBe('Hi Bob');
      expect(result.broadcastPayload.id).toBe(50);
    });
  });
});

