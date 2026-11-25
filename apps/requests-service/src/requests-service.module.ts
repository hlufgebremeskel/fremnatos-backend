import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RequestsController } from './requests-service.controller';
import { RequestsService } from './requests-service.service';
import { ContactModule } from './contact/contact.module';
import { PartnershipModule } from './partnership/partnership.module';
import { VolunteerModule } from './volunteer/volunteer.module';
import { FundraiseModule } from './fundraise/fundraise.module';
import { MembershipRequestModule } from './membership-request/membership-request.module';
import { NOTIFICATION_SERVICE } from '@app/common';

@Module({
  imports: [
    // Sub-modules
    ContactModule,
    PartnershipModule,
    VolunteerModule,
    FundraiseModule,
    MembershipRequestModule,

    // Notification client
    ClientsModule.registerAsync([
      {
        name: NOTIFICATION_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>(
              'NOTIFICATION_SERVICE_HOST',
              'localhost',
            ),
            port: Number(
              configService.get('NOTIFICATION_SERVICE_PORT', 3006),
            ),
          },
        }),
      },
    ]),
  ],
  controllers: [RequestsController],
  providers: [RequestsService],
})
export class RequestsModule {}
