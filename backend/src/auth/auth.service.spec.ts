import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { EVENT_NAME } from '@/shared/constants/event.constant';
import { HashService } from '@/shared/services/hash.service';
import { AuthService } from './auth.service';
import { UserRegisteredEvent } from './events/user-registered.event';

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockHashService = {
    hashPassword: jest.fn(),
    comparePassword: jest.fn(),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  const mockEventEmitter = {
    emit: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: HashService, useValue: mockHashService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: EventEmitter2, useValue: mockEventEmitter },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('should throw ConflictException when email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'taken@example.com',
      });

      await expect(
        service.register({
          email: 'taken@example.com',
          password: 'Password@123',
          name: 'Taken User',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should hash password, create user, emit event, and return token', async () => {
      const createdAt = new Date();
      const createdUser = {
        id: 10,
        email: 'new@example.com',
        name: 'New User',
        role: Role.USER,
        createdAt,
      };
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockHashService.hashPassword.mockResolvedValue('hashed_pw');
      mockPrisma.user.create.mockResolvedValue(createdUser);
      mockJwtService.signAsync.mockResolvedValue('jwt_token');

      const result = await service.register({
        email: 'new@example.com',
        password: 'Password@123',
        name: 'New User',
      });

      expect(mockHashService.hashPassword).toHaveBeenCalledWith('Password@123');
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'new@example.com',
          password: 'hashed_pw',
          name: 'New User',
        },
        omit: { password: true },
      });
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        EVENT_NAME.USER.REGISTERED,
        expect.any(UserRegisteredEvent),
      );
      expect(result).toEqual({ user: createdUser, accessToken: 'jwt_token' });
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException when email is not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'missing@example.com',
          password: 'Password@123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when password is invalid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@example.com',
        password: 'hashed_pw',
        role: Role.USER,
      });
      mockHashService.comparePassword.mockResolvedValue(false);

      await expect(
        service.login({ email: 'user@example.com', password: 'WrongPassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return accessToken for valid credentials', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'user@example.com',
        password: 'hashed_pw',
        role: Role.USER,
      });
      mockHashService.comparePassword.mockResolvedValue(true);
      mockJwtService.signAsync.mockResolvedValue('signed_jwt');

      await expect(
        service.login({ email: 'user@example.com', password: 'Password@123' }),
      ).resolves.toEqual({ accessToken: 'signed_jwt' });
    });
  });

  describe('socialLogin', () => {
    it('should reuse existing user without creating a duplicate', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 2,
        email: 'google@example.com',
        role: Role.USER,
      });
      mockJwtService.signAsync.mockResolvedValue('google_jwt');

      const result = await service.socialLogin({
        email: 'google@example.com',
        name: 'Google User',
        provider: 'google',
      });

      expect(mockPrisma.user.create).not.toHaveBeenCalled();
      expect(result).toEqual({ accessToken: 'google_jwt' });
    });

    it('should create a new user with avatarUrl when Google user is new', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockHashService.hashPassword.mockResolvedValue('random_hashed');
      mockPrisma.user.create.mockResolvedValue({
        id: 3,
        email: 'newgoogle@example.com',
        role: Role.USER,
      });
      mockJwtService.signAsync.mockResolvedValue('new_google_jwt');

      const result = await service.socialLogin({
        email: 'newgoogle@example.com',
        name: 'New Google',
        avatarUrl: 'https://lh3.googleusercontent.com/avatar.png',
        provider: 'google',
      });

      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'newgoogle@example.com',
          name: 'New Google',
          password: 'random_hashed',
          profile: {
            create: {
              avatarUrl: 'https://lh3.googleusercontent.com/avatar.png',
            },
          },
        },
      });
      expect(result).toEqual({ accessToken: 'new_google_jwt' });
    });
  });
});
