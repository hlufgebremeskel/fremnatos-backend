import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import {
  AUTH_PATTERNS,
  AUTH_SERVICE,
  Role,
  USER_PATTERNS,
  USER_SERVICE,
} from '@app/common';
import { AuthController } from './auth.controller';

describe('AuthController (Gateway)', () => {
  let controller: AuthController;
  let authClient: { send: jest.Mock };
  let userClient: { send: jest.Mock };

  beforeEach(async () => {
    authClient = { send: jest.fn() };
    userClient = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AUTH_SERVICE, useValue: authClient },
        { provide: USER_SERVICE, useValue: userClient },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('registers credential in auth-service and creates profile in user-service', async () => {
    const dto = {
      email: 'new@fremnatos.org',
      password: 'Password123',
      firstName: 'Abel',
      lastName: 'Tesfaye',
    };
    const authResponse = {
      accessToken: 'acc',
      refreshToken: 'ref',
      user: {
        id: 'uuid-1',
        email: dto.email,
        role: Role.MEMBER,
        isEmailVerified: false,
      },
    };
    authClient.send.mockReturnValue(of(authResponse));
    userClient.send.mockReturnValue(of({ id: 'uuid-1' }));

    const result = await controller.register(dto);

    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.REGISTER, dto);
    expect(userClient.send).toHaveBeenCalledWith(USER_PATTERNS.CREATE_PROFILE, {
      id: 'uuid-1',
      email: dto.email,
      firstName: 'Abel',
      lastName: 'Tesfaye',
    });
    expect(result).toEqual(authResponse);
  });

  it('returns authResponse even if profile creation fails non-fatally', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const dto = {
      email: 'new2@fremnatos.org',
      password: 'Password123',
      firstName: 'Sara',
      lastName: 'Kassa',
    };
    const authResponse = {
      accessToken: 'acc',
      refreshToken: 'ref',
      user: { id: 'uuid-2', email: dto.email, role: Role.MEMBER },
    };
    authClient.send.mockReturnValue(of(authResponse));
    userClient.send.mockReturnValue(
      throwError(() => new Error('User DB down')),
    );

    await expect(controller.register(dto)).resolves.toEqual(authResponse);
    errorSpy.mockRestore();
  });

  it('delegates login, logout, refresh, verifyEmail, and getMe to authClient', async () => {
    authClient.send.mockReturnValue(of({ ok: true }));

    await controller.login({ email: 'a@b.com', password: 'Password123' });
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.LOGIN, {
      email: 'a@b.com',
      password: 'Password123',
    });

    await controller.logout({
      sub: 'user-1',
      email: 'a@b.com',
      role: Role.MEMBER,
    });
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.LOGOUT, {
      userId: 'user-1',
    });

    await controller.refresh({ refreshToken: 'ref-token' });
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.REFRESH_TOKEN, {
      refreshToken: 'ref-token',
    });

    await controller.verifyEmail('verify-123');
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.VERIFY_EMAIL, {
      token: 'verify-123',
    });

    await controller.getMe({
      sub: 'user-1',
      email: 'a@b.com',
      role: Role.MEMBER,
    });
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.GET_USER_BY_ID, {
      userId: 'user-1',
    });
  });
});
