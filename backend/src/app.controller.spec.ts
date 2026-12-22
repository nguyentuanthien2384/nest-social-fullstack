import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';

describe('AppController', () => {
  let appController: AppController;

  const mockPrismaService = {
    user: {
      count: jest.fn().mockResolvedValue(5),
    },
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const map: Record<string, string | number> = {
        NODE_ENV: 'test',
        DATABASE_URL: 'postgresql://localhost:5432/social_chat_db',
        PORT: 3000,
      };
      return map[key];
    }),
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return greeting with total user count', async () => {
      await expect(appController.getHello()).resolves.toBe(
        'Xin chào! Social Chat App có tổng cộng 5 người dùng trong CSDL.',
      );
      expect(mockPrismaService.user.count).toHaveBeenCalled();
    });

    it('should return runtime config summary', () => {
      expect(appController.getConfig()).toEqual({
        nodeEnv: 'test',
        dbUrl: 'postgresql://localhost:5432/social_chat_db',
        port: 3000,
      });
    });
  });
});
