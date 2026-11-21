import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateCommentGatewayDto {
  @ApiProperty({ example: 'b5a7a281-9988-4444-a111-c99988877766' })
  @IsUUID()
  @IsNotEmpty()
  postId: string;

  @ApiProperty({ example: 'Meklit A.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  authorName: string;

  @ApiPropertyOptional({ example: 'meklit@example.com' })
  @IsEmail()
  @IsOptional()
  authorEmail?: string;

  @ApiProperty({ example: 'I visited last month and saw how much this initiative is changing daily life for families.' })
  @IsString()
  @IsNotEmpty()
  content: string;
}
