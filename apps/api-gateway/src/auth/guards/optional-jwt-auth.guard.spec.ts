import { ExecutionContext } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { of, throwError } from 'rxjs';
import { AUTH_PATTERNS, Role } from '@app/common';
import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard';

describe('OptionalJwtAuthGuard', () => {
  const createHttpContext = (request: {
    headers?: { authorization?: string };
    user?: unknown;
  }): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    }) as unknown as ExecutionContext;

  let authClient: jest.Mocked<Pick<ClientProxy, 'send'>>;
  let guard: OptionalJwtAuthGuard;

  beforeEach(() => {
    authClient = {
      send: jest.fn(),
    };
    guard = new OptionalJwtAuthGuard(authClient as unknown as ClientProxy);
  });

  it('allows anonymous requests without Authorization header', async () => {
    const req: { headers?: { authorization?: string }; user?: unknown } = {
      headers: {},
    };
    await expect(guard.canActivate(createHttpContext(req))).resolves.toBe(true);
    expect(req.user).toBeUndefined();
    expect(authClient.send).not.toHaveBeenCalled();
  });

  it('attaches request.user when a valid Bearer token is present', async () => {
    const payload = {
      sub: 'user-9',
      email: 'member@fremnatos.org',
      role: Role.MEMBER,
    };
    authClient.send.mockReturnValue(of(payload));

    const req: { headers?: { authorization?: string }; user?: unknown } = {
      headers: { authorization: 'Bearer good-token' },
    };

    await expect(guard.canActivate(createHttpContext(req))).resolves.toBe(true);
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.VERIFY_TOKEN, {
      token: 'good-token',
    });
    expect(req.user).toEqual(payload);
  });

  it('still allows request cleanly if optional token verification fails', async () => {
    authClient.send.mockReturnValue(throwError(() => new Error('Expired')));

    const req: { headers?: { authorization?: string }; user?: unknown } = {
      headers: { authorization: 'Bearer stale-token' },
    };

    await expect(guard.canActivate(createHttpContext(req))).resolves.toBe(true);
    expect(req.user).toBeUndefined();
  });
});
