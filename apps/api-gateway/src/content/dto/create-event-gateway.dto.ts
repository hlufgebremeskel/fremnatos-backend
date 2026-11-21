import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsInt,
  MaxLength,
} from 'class-validator';

export class CreateEventGatewayDto {
  @ApiProperty({ example: 'Fremnatos Great Run 2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({ example: 'fremnatos-great-run-2026' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  slug?: string;

  @ApiProperty({ example: 'Annual community solidarity run in Mekelle' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Mekelle Stadium, Tigray' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  location: string;

  @ApiPropertyOptional({ example: '2026-05-10T06:00:00Z' })
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-05-10T12:00:00Z' })
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({ example: '/event-banner.jpg' })
  @IsString()
  @IsOptional()
  image?: string;

  @ApiPropertyOptional({ example: 'Community Event' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ example: 'Fremnatos Sports Desk' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  organizer?: string;

  @ApiPropertyOptional({ example: 5000 })
  @IsInt()
  @IsOptional()
  capacity?: number;

  @ApiPropertyOptional({ example: true, default: true })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}
