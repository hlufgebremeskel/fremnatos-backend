import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateCommentDto {
  @IsUUID()
  @IsNotEmpty()
  postId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  authorName: string;

  @IsEmail()
  @IsOptional()
  authorEmail?: string;

  @IsString()
  @IsNotEmpty()
  content: string;
}
