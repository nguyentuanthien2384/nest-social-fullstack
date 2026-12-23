import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import * as multerHelper from '@/shared/helpers/multer.helper';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  let service: PostsService;

  const mockPrisma = {
    post: {
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
  });

  describe('findOne', () => {
    it('should throw NotFoundException when post does not exist', async () => {
      mockPrisma.post.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should throw ForbiddenException when caller is not the author', async () => {
      mockPrisma.post.findUnique.mockResolvedValue({
        id: 1,
        authorId: 10,
        title: 'Original',
        content: 'Body',
      });

      await expect(service.update(1, 20, { title: 'Hacked' })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should update post when caller is the author', async () => {
      mockPrisma.post.findUnique.mockResolvedValue({
        id: 1,
        authorId: 10,
        title: 'Original',
        content: 'Body',
      });
      mockPrisma.post.update.mockResolvedValue({
        id: 1,
        authorId: 10,
        title: 'Updated',
        content: 'Body',
      });

      await expect(
        service.update(1, 10, { title: 'Updated' }),
      ).resolves.toMatchObject({ id: 1, title: 'Updated' });
    });
  });

  describe('remove', () => {
    it('should allow author to delete post and clean up local uploaded images', async () => {
      const deleteSpy = jest
        .spyOn(multerHelper, 'deleteLocalUpload')
        .mockResolvedValue(undefined);
      mockPrisma.post.findUnique.mockResolvedValue({
        id: 5,
        authorId: 10,
        content:
          'Hello ![a](/uploads/posts/pic1.png) ![ext](https://example.com/x.png)',
      });
      mockPrisma.post.delete.mockResolvedValue({ id: 5 });

      await expect(service.remove(5, 10, Role.USER)).resolves.toEqual({
        id: 5,
      });
      expect(mockPrisma.post.delete).toHaveBeenCalledWith({ where: { id: 5 } });
      expect(deleteSpy).toHaveBeenCalledTimes(1);
      expect(deleteSpy).toHaveBeenCalledWith('/uploads/posts/pic1.png');
    });

    it('should allow ADMIN to delete another user post', async () => {
      mockPrisma.post.findUnique.mockResolvedValue({
        id: 6,
        authorId: 10,
        content: 'No images',
      });
      mockPrisma.post.delete.mockResolvedValue({ id: 6 });

      await expect(service.remove(6, 99, Role.ADMIN)).resolves.toEqual({
        id: 6,
      });
    });

    it('should throw ForbiddenException when non-admin non-author deletes post', async () => {
      mockPrisma.post.findUnique.mockResolvedValue({
        id: 7,
        authorId: 10,
        content: 'Protected post',
      });

      await expect(service.remove(7, 20, Role.USER)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockPrisma.post.delete).not.toHaveBeenCalled();
    });
  });
});
