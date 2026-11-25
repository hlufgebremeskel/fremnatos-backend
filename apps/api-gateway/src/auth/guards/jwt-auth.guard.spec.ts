import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { of, throwError } from 'rxjs';
import { AUTH_PATTERNS, Role } from '@app/common';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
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
  let guard: JwtAuthGuard;

  beforeEach(() => {
    authClient = {
      send: jest.fn(),
    };
    guard = new JwtAuthGuard(authClient as unknown as ClientProxy);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('throws UnauthorizedException if Authorization header is missing', async () => {
    const ctx = createHttpContext({ headers: {} });
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException if token scheme is not Bearer', async () => {
    const ctx = createHttpContext({
      headers: { authorization: 'Basic abc123' },
    });
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('verifies valid Bearer token via authClient and attaches request.user', async () => {
    const payload = {
      sub: 'user-1',
      email: 'admin@fremnatos.org',
      role: Role.ADMIN,
    };
    authClient.send.mockReturnValue(of(payload));

    const req: { headers?: { authorization?: string }; user?: unknown } = {
      headers: { authorization: 'Bearer valid-jwt-token' },
    };
    const result = await guard.canActivate(createHttpContext(req));

    expect(result).toBe(true);
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.VERIFY_TOKEN, {
      token: 'valid-jwt-token',
    });
    expect(req.user).toEqual(payload);
  });

  it('throws UnauthorizedException when token verification fails', async () => {
    authClient.send.mockReturnValue(
      throwError(() => new Error('Invalid or expired token')),
    );

    const ctx = createHttpContext({
      headers: { authorization: 'Bearer expired-token' },
    });
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });
});
