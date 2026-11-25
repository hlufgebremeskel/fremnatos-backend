import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { AUTH_SERVICE, AUTH_PATTERNS } from '@app/common';

interface GatewayRequest {
  headers?: {
    authorization?: string;
  };
  user?: unknown;
}

/**
 * Attaches `request.user` when a valid Bearer token is present,
 * while allowing unauthenticated requests to proceed publicly.
 */
@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(OptionalJwtAuthGuard.name);

  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authClient: ClientProxy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<GatewayRequest>();
    const authHeader = request.headers?.authorization;
    if (!authHeader) {
      return true;
    }

    const [type, token] = authHeader.split(' ');
    if (type !== 'Bearer' || !token) {
      return true;
    }

    try {
      const payload = await firstValueFrom(
        this.authClient.send<unknown, { token: string }>(
          AUTH_PATTERNS.VERIFY_TOKEN,
          { token },
        ),
      );
      request.user = payload;
    } catch (error) {
      this.logger.debug(
        `[OptionalJwtAuthGuard] Ignoring invalid optional token: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return true;
  }
}
