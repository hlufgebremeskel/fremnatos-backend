import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AdminController } from './admin.controller';
import {
  AUTH_SERVICE,
  USER_SERVICE,
  REQUESTS_SERVICE,
  CONTENT_SERVICE,
} from '@app/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: AUTH_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('AUTH_SERVICE_HOST', 'localhost'),
            port: Number(configService.get('AUTH_SERVICE_PORT', 3001)),
          },
        }),
      },
      {
        name: USER_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('USER_SERVICE_HOST', 'localhost'),
            port: Number(configService.get('USER_SERVICE_PORT', 3002)),
          },
        }),
      },
      {
        name: REQUESTS_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>(
              'REQUESTS_SERVICE_HOST',
              'localhost',
            ),
            port: Number(configService.get('REQUESTS_SERVICE_PORT', 3004)),
          },
        }),
      },
      {
        name: CONTENT_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('CONTENT_SERVICE_HOST', 'localhost'),
            port: Number(configService.get('CONTENT_SERVICE_PORT', 3003)),
          },
        }),
      },
    ]),
  ],
  controllers: [AdminController],
  providers: [JwtAuthGuard, RolesGuard],
  exports: [ClientsModule],
})
export class AdminModule {}
