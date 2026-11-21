import { Module } from '@nestjs/common';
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
    ClientsModule.register([
      {
        name: AUTH_SERVICE,
        transport: Transport.TCP,
        options: { host: 'localhost', port: 3001 },
      },
      {
        name: USER_SERVICE,
        transport: Transport.TCP,
        options: { host: 'localhost', port: 3002 },
      },
      {
        name: REQUESTS_SERVICE,
        transport: Transport.TCP,
        options: { host: 'localhost', port: 3004 },
      },
      {
        name: CONTENT_SERVICE,
        transport: Transport.TCP,
        options: { host: 'localhost', port: 3003 },
      },
    ]),
  ],
  controllers: [AdminController],
  providers: [JwtAuthGuard, RolesGuard],
  exports: [ClientsModule],
})
export class AdminModule {}
