import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { CONTENT_PATTERNS } from '@app/common';

@Controller()
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @MessagePattern(CONTENT_PATTERNS.POSTS_CREATE)
  async create(@Payload() dto: CreatePostDto) {
    return this.postsService.create(dto);
  }

  @MessagePattern(CONTENT_PATTERNS.POSTS_FIND_ALL)
  async findAll(
    @Payload()
    data: {
      page?: number;
      limit?: number;
      category?: string;
      search?: string;
    },
  ) {
    return this.postsService.findAll(data);
  }

  @MessagePattern(CONTENT_PATTERNS.POSTS_FIND_BY_ID)
  async findById(@Payload() data: { id: string }) {
    return this.postsService.findById(data.id);
  }

  @MessagePattern(CONTENT_PATTERNS.POSTS_FIND_BY_SLUG)
  async findBySlug(@Payload() data: { slug: string }) {
    return this.postsService.findBySlug(data.slug);
  }

  @MessagePattern(CONTENT_PATTERNS.POSTS_UPDATE)
  async update(@Payload() data: { id: string; dto: UpdatePostDto }) {
    return this.postsService.update(data.id, data.dto);
  }

  @MessagePattern(CONTENT_PATTERNS.POSTS_DELETE)
  async delete(@Payload() data: { id: string }) {
    return this.postsService.delete(data.id);
  }

  @MessagePattern(CONTENT_PATTERNS.POSTS_INCREMENT_VIEWS)
  async incrementViews(@Payload() data: { id: string }) {
    return this.postsService.incrementViews(data.id);
  }

  @MessagePattern('posts.like')
  async likePost(@Payload() data: { id: string }) {
    return this.postsService.likePost(data.id);
  }
}
