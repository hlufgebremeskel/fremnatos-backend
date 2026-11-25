import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { NOTIFICATION_EVENTS, NOTIFICATION_SERVICE, Role } from '@app/common';
import { AuthCredential } from '../entities/auth-credential.entity';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let authRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    update: jest.Mock;
  };
  let jwtService: { signAsync: jest.Mock; verifyAsync: jest.Mock };
  let configService: { get: jest.Mock; getOrThrow: jest.Mock };
  let notificationClient: { emit: jest.Mock };

  beforeEach(async () => {
    authRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ id: 'user-1', isEmailVerified: false, ...data })),
      save: jest.fn(async (entity) => entity),
      update: jest.fn(async () => ({ affected: 1 })),
    };
    jwtService = {
      signAsync: jest
        .fn()
        .mockResolvedValueOnce('access-jwt')
        .mockResolvedValueOnce('refresh-jwt'),
      verifyAsync: jest.fn(),
    };
    configService = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') return 'access-secret';
        if (key === 'JWT_REFRESH_SECRET') return 'refresh-secret';
        return undefined;
      }),
      getOrThrow: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') return 'access-secret';
        if (key === 'JWT_REFRESH_SECRET') return 'refresh-secret';
        if (key === 'JWT_EXPIRES_IN') return '15m';
        if (key === 'JWT_REFRESH_EXPIRES_IN') return '7d';
        throw new Error(`Missing config ${key}`);
      }),
    };
    notificationClient = { emit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(AuthCredential), useValue: authRepo },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: NOTIFICATION_SERVICE, useValue: notificationClient },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('registers a user, hashes password, emits welcome event, and omits verificationToken from response', async () => {
    authRepo.findOne.mockResolvedValue(null);

    const result = await service.register({
      email: 'member@fremnatos.org',
      password: 'Password123',
      firstName: 'Hanna',
      lastName: 'Gebre',
    });

    expect(result.accessToken).toBe('access-jwt');
    expect(result.refreshToken).toBe('refresh-jwt');
    expect(result.user).toEqual({
      id: 'user-1',
      email: 'member@fremnatos.org',
      role: Role.MEMBER,
      isEmailVerified: false,
      firstName: 'Hanna',
      lastName: 'Gebre',
    });
    expect((result.user as Record<string, unknown>).verificationToken).toBeUndefined();
    expect((result.user as Record<string, unknown>).password).toBeUndefined();
    expect(notificationClient.emit).toHaveBeenCalledWith(
      NOTIFICATION_EVENTS.WELCOME,
      expect.objectContaining({
        email: 'member@fremnatos.org',
        firstName: 'Hanna',
        role: Role.MEMBER,
        verificationToken: expect.any(String),
      }),
    );
  });

  it('throws ConflictException when registering an existing email', async () => {
    authRepo.findOne.mockResolvedValue({ id: 'existing-1' });
    await expect(
      service.register({
        email: 'dup@fremnatos.org',
        password: 'Password123',
        firstName: 'Dup',
        lastName: 'User',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('validates password on login and throws UnauthorizedException for bad credentials', async () => {
    const hash = await bcrypt.hash('Password123', 4);
    authRepo.findOne.mockResolvedValue({
      id: 'user-1',
      email: 'member@fremnatos.org',
      password: hash,
      role: Role.MEMBER,
      isEmailVerified: true,
    });

    const ok = await service.login({
      email: 'member@fremnatos.org',
      password: 'Password123',
    });
    expect(ok.user.id).toBe('user-1');

    jwtService.signAsync.mockClear();
    await expect(
      service.login({ email: 'member@fremnatos.org', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('clears refreshToken explicitly with null (not undefined) on logout', async () => {
    authRepo.findOne.mockResolvedValue({ id: 'user-1' });

    const res = await service.logout('user-1');
    expect(authRepo.update).toHaveBeenCalledWith(
      { id: 'user-1' },
      { refreshToken: null },
    );
    expect(res).toEqual({ message: 'Logged out successfully' });
  });

  it('verifies email and clears verificationToken with null', async () => {
    authRepo.findOne.mockResolvedValue({
      id: 'user-1',
      isEmailVerified: false,
      verificationToken: 'tok-123',
    });

    const res = await service.verifyEmail('tok-123');
    expect(authRepo.update).toHaveBeenCalledWith(
      { id: 'user-1' },
      { isEmailVerified: true, verificationToken: null },
    );
    expect(res).toEqual({ message: 'Email verified successfully' });
  });

  it('throws BadRequestException on unknown email verification token', async () => {
    authRepo.findOne.mockResolvedValue(null);
    await expect(service.verifyEmail('missing')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('strips sensitive fields in getUserById and throws NotFoundException if absent', async () => {
    authRepo.findOne.mockResolvedValue({
      id: 'user-1',
      email: 'member@fremnatos.org',
      role: Role.MEMBER,
      password: 'secret',
      refreshToken: 'ref',
      verificationToken: 'ver',
      passwordResetToken: 'rst',
    });

    const user = await service.getUserById('user-1');
    expect(user).toEqual({
      id: 'user-1',
      email: 'member@fremnatos.org',
      role: Role.MEMBER,
    });

    authRepo.findOne.mockResolvedValue(null);
    await expect(service.getUserById('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('updates role in database', async () => {
    authRepo.findOne.mockResolvedValue({ id: 'user-1', role: Role.MEMBER });
    const res = await service.updateRole('user-1', Role.ADMIN);
    expect(authRepo.update).toHaveBeenCalledWith(
      { id: 'user-1' },
      { role: Role.ADMIN },
    );
    expect(res).toEqual({ message: 'Role updated to admin successfully' });
  });
});
