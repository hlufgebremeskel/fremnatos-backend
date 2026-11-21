import { PartialType } from '@nestjs/swagger';
import { CreatePostGatewayDto } from './create-post-gateway.dto';

export class UpdatePostGatewayDto extends PartialType(CreatePostGatewayDto) {}
