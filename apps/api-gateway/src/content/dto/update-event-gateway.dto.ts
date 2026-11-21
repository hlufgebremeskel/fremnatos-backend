import { PartialType } from '@nestjs/swagger';
import { CreateEventGatewayDto } from './create-event-gateway.dto';

export class UpdateEventGatewayDto extends PartialType(CreateEventGatewayDto) {}
