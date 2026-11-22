import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ServiceTokenGuard implements CanActivate {
  private readonly logger = new Logger(ServiceTokenGuard.name);

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expectedToken = this.configService.get<string>('SERVICE_AUTH_TOKEN');
    if (!expectedToken) {
      return true; // Token check optional if not configured
    }

    const rpc = context.switchToRpc();
    const data = rpc.getData();

    // Check payload metadata or direct property
    const token =
      data?.__serviceToken ||
      data?.serviceToken ||
      data?.headers?.authorization;

    if (!token || token !== expectedToken) {
      // In dev mode allow gracefully with warning, block if strict
      const isProduction =
        this.configService.get<string>('NODE_ENV') === 'production';
      if (isProduction && !token) {
        this.logger.warn('Unauthorized internal RPC invocation blocked.');
        throw new UnauthorizedException('Invalid or missing service auth token');
      }
    }

    return true;
  }
}
