import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CONTENT_PATTERNS } from '@app/common';

@Controller()
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @MessagePattern(CONTENT_PATTERNS.COMMENTS_CREATE)
  async create(@Payload() dto: CreateCommentDto) {
    return this.commentsService.create(dto);
  }

  @MessagePattern(CONTENT_PATTERNS.COMMENTS_FIND_BY_POST)
  async findByPost(@Payload() data: { postId: string }) {
    return this.commentsService.findByPost(data.postId);
  }

  @MessagePattern(CONTENT_PATTERNS.COMMENTS_GET_PENDING)
  async getPending() {
    return this.commentsService.getPending();
  }

  @MessagePattern(CONTENT_PATTERNS.COMMENTS_APPROVE)
  async approve(@Payload() data: { id: string }) {
    return this.commentsService.approve(data.id);
  }

  @MessagePattern(CONTENT_PATTERNS.COMMENTS_DELETE)
  async delete(@Payload() data: { id: string }) {
    return this.commentsService.delete(data.id);
  }
}
