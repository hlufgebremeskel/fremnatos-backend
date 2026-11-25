import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ServiceTokenGuard } from './service-token.guard';

describe('ServiceTokenGuard', () => {
  const createRpcContext = (data: unknown): ExecutionContext =>
    ({
      switchToRpc: () => ({
        getData: () => data,
      }),
    }) as unknown as ExecutionContext;

  const createGuard = (env: Record<string, string | undefined>) => {
    const configService = {
      get: jest.fn((key: string) => env[key]),
    } as unknown as ConfigService;
    return new ServiceTokenGuard(configService);
  };

  it('allows request when SERVICE_AUTH_TOKEN is not configured', () => {
    const guard = createGuard({ NODE_ENV: 'production' });
    expect(guard.canActivate(createRpcContext({}))).toBe(true);
  });

  it('allows request when __serviceToken matches SERVICE_AUTH_TOKEN in production', () => {
    const guard = createGuard({
      SERVICE_AUTH_TOKEN: 'secret-token',
      NODE_ENV: 'production',
    });
    expect(
      guard.canActivate(createRpcContext({ __serviceToken: 'secret-token' })),
    ).toBe(true);
  });

  it('throws UnauthorizedException in production when token is missing', () => {
    const guard = createGuard({
      SERVICE_AUTH_TOKEN: 'secret-token',
      NODE_ENV: 'production',
    });
    expect(() => guard.canActivate(createRpcContext({}))).toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException in production when token is invalid', () => {
    const guard = createGuard({
      SERVICE_AUTH_TOKEN: 'secret-token',
      NODE_ENV: 'production',
    });
    expect(() =>
      guard.canActivate(createRpcContext({ __serviceToken: 'wrong-token' })),
    ).toThrow(UnauthorizedException);
  });

  it('allows request gracefully in development when token is missing', () => {
    const guard = createGuard({
      SERVICE_AUTH_TOKEN: 'secret-token',
      NODE_ENV: 'development',
    });
    expect(guard.canActivate(createRpcContext({}))).toBe(true);
  });
});
