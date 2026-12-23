import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { EVENT_NAME } from '@/shared/constants/event.constant';
import { CommentsService } from './comment.service';
import { CommentCreatedEvent } from './events/comment-created.event';

describe('CommentsService', () => {
  let service: CommentsService;

  const mockPrisma = {
    post: {
      findUnique: jest.fn(),
    },
    comment: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockEventEmitter = {
    emit: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: EventEmitter2, useValue: mockEventEmitter },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
  });

  describe('create', () => {
    it('should throw NotFoundException when post does not exist', async () => {
      mockPrisma.post.findUnique.mockResolvedValue(null);

      await expect(service.create(99, 1, { content: 'Hello' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should create comment and emit COMMENT.CREATED event', async () => {
      mockPrisma.post.findUnique.mockResolvedValue({
        id: 1,
        title: 'Post Title',
        authorId: 2,
      });
      mockPrisma.comment.create.mockResolvedValue({
        id: 10,
        postId: 1,
        authorId: 3,
        content: 'Nice post!',
        author: { id: 3, name: 'Bob', email: 'bob@example.com' },
      });

      const result = await service.create(1, 3, { content: 'Nice post!' });

      expect(result.id).toBe(10);
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        EVENT_NAME.COMMENT.CREATED,
        expect.any(CommentCreatedEvent),
      );
    });
  });

  describe('removeComment', () => {
    it('should throw NotFoundException when comment does not exist', async () => {
      mockPrisma.comment.findUnique.mockResolvedValue(null);

      await expect(service.removeComment(404, 1, Role.USER)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should allow comment author to delete', async () => {
      mockPrisma.comment.findUnique.mockResolvedValue({ authorId: 3 });
      mockPrisma.comment.delete.mockResolvedValue({ id: 10 });

      await expect(service.removeComment(10, 3, Role.USER)).resolves.toEqual({
        id: 10,
      });
    });

    it('should allow ADMIN to delete another user comment', async () => {
      mockPrisma.comment.findUnique.mockResolvedValue({ authorId: 3 });
      mockPrisma.comment.delete.mockResolvedValue({ id: 10 });

      await expect(service.removeComment(10, 99, Role.ADMIN)).resolves.toEqual({
        id: 10,
      });
    });

    it('should throw ForbiddenException for non-author non-admin', async () => {
      mockPrisma.comment.findUnique.mockResolvedValue({ authorId: 3 });

      await expect(service.removeComment(10, 4, Role.USER)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockPrisma.comment.delete).not.toHaveBeenCalled();
    });
  });
});
