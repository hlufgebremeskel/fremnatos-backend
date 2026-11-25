import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@app/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController (auth-service)', () => {
  let controller: AuthController;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
    logout: jest.Mock;
    verifyToken: jest.Mock;
    refreshToken: jest.Mock;
    verifyEmail: jest.Mock;
    getUserById: jest.Mock;
    updateRole: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      logout: jest.fn(),
      verifyToken: jest.fn(),
      refreshToken: jest.fn(),
      verifyEmail: jest.fn(),
      getUserById: jest.fn(),
      updateRole: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates auth RPC patterns to AuthService', async () => {
    authService.register.mockResolvedValue({ user: { id: 'u1' } });
    authService.login.mockResolvedValue({ user: { id: 'u1' } });
    authService.logout.mockResolvedValue({ message: 'Logged out successfully' });
    authService.verifyToken.mockResolvedValue({ sub: 'u1' });
    authService.refreshToken.mockResolvedValue({ user: { id: 'u1' } });
    authService.verifyEmail.mockResolvedValue({ message: 'ok' });
    authService.getUserById.mockResolvedValue({ id: 'u1' });
    authService.updateRole.mockResolvedValue({ message: 'ok' });

    await expect(controller.register({ email: 'a@b.com' } as any)).resolves.toEqual({
      user: { id: 'u1' },
    });
    await expect(controller.login({ email: 'a@b.com' } as any)).resolves.toEqual({
      user: { id: 'u1' },
    });
    await expect(controller.logout({ userId: 'u1' })).resolves.toEqual({
      message: 'Logged out successfully',
    });
    await expect(controller.verifyToken({ token: 'tok' })).resolves.toEqual({
      sub: 'u1',
    });
    await expect(controller.refreshToken({ refreshToken: 'ref' })).resolves.toEqual({
      user: { id: 'u1' },
    });
    await expect(controller.verifyEmail({ token: 'ver' })).resolves.toEqual({
      message: 'ok',
    });
    await expect(controller.getUserById({ userId: 'u1' })).resolves.toEqual({
      id: 'u1',
    });
    await expect(
      controller.updateRole({ userId: 'u1', role: Role.ADMIN }),
    ).resolves.toEqual({ message: 'ok' });
  });
});
