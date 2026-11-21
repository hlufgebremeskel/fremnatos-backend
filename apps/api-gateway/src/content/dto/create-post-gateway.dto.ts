import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  MaxLength,
} from 'class-validator';

export class CreatePostGatewayDto {
  @ApiProperty({ example: 'New Building Mobilization Enters Public Support Phase' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({ example: 'new-building-mobilization' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  slug?: string;

  @ApiPropertyOptional({ example: 'Program Update' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ example: '/hero-bg-2.jpg' })
  @IsString()
  @IsOptional()
  image?: string;

  @ApiPropertyOptional({ example: 'After months of preparation, the New Building project has entered a public fundraising phase.' })
  @IsString()
  @IsOptional()
  excerpt?: string;

  @ApiProperty({ example: 'Detailed article content here...' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ example: 'Fremnatos Communications Team' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  author?: string;

  @ApiPropertyOptional({ example: '4 min read' })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  readTime?: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}
