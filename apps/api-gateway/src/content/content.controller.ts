import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import {
  CONTENT_SERVICE,
  CONTENT_PATTERNS,
  Roles,
  Role,
} from '@app/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreatePostGatewayDto } from './dto/create-post-gateway.dto';
import { UpdatePostGatewayDto } from './dto/update-post-gateway.dto';
import { CreateEventGatewayDto } from './dto/create-event-gateway.dto';
import { UpdateEventGatewayDto } from './dto/update-event-gateway.dto';
import { CreateCommentGatewayDto } from './dto/create-comment-gateway.dto';

@ApiTags('Content')
@Controller('api/content')
export class ContentController {
  constructor(
    @Inject(CONTENT_SERVICE)
    private readonly contentClient: ClientProxy,
  ) {}

  // ─────────────────────────────────────────────────────────
  // POSTS (News & Articles)
  // ─────────────────────────────────────────────────────────

  @Post('posts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new post / article — Admin only' })
  @ApiResponse({ status: 201, description: 'Post created' })
  async createPost(@Body() dto: CreatePostGatewayDto) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.POSTS_CREATE, dto),
    );
  }

  @Get('posts')
  @ApiOperation({ summary: 'Get all published posts with pagination & filters — Public' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async getPosts(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.POSTS_FIND_ALL, {
        page: Number(page),
        limit: Number(limit),
        category,
        search,
      }),
    );
  }

  @Get('posts/slug/:slug')
  @ApiOperation({ summary: 'Get post by slug with comments — Public' })
  @ApiParam({ name: 'slug', example: 'new-building-mobilization' })
  async getPostBySlug(@Param('slug') slug: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.POSTS_FIND_BY_SLUG, { slug }),
    );
  }

  @Get('posts/:id')
  @ApiOperation({ summary: 'Get post by ID — Public' })
  @ApiParam({ name: 'id', example: 'b5a7a281-9988-4444-a111-c99988877766' })
  async getPostById(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.POSTS_FIND_BY_ID, { id }),
    );
  }

  @Patch('posts/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a post — Admin only' })
  async updatePost(
    @Param('id') id: string,
    @Body() dto: UpdatePostGatewayDto,
  ) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.POSTS_UPDATE, { id, dto }),
    );
  }

  @Delete('posts/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a post — Admin only' })
  async deletePost(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.POSTS_DELETE, { id }),
    );
  }

  @Post('posts/:id/view')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Increment post views — Public' })
  async incrementPostViews(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.POSTS_INCREMENT_VIEWS, { id }),
    );
  }

  @Post('posts/:id/like')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Like a post — Public' })
  async likePost(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send('posts.like', { id }),
    );
  }

  // ─────────────────────────────────────────────────────────
  // EVENTS
  // ─────────────────────────────────────────────────────────

  @Post('events')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new event — Admin only' })
  async createEvent(@Body() dto: CreateEventGatewayDto) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.EVENTS_CREATE, dto),
    );
  }

  @Get('events')
  @ApiOperation({ summary: 'Get all published events — Public' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'category', required: false, type: String })
  async getEvents(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('category') category?: string,
  ) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.EVENTS_FIND_ALL, {
        page: Number(page),
        limit: Number(limit),
        category,
      }),
    );
  }

  @Get('events/:id')
  @ApiOperation({ summary: 'Get event by ID — Public' })
  async getEventById(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.EVENTS_FIND_BY_ID, { id }),
    );
  }

  @Patch('events/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an event — Admin only' })
  async updateEvent(
    @Param('id') id: string,
    @Body() dto: UpdateEventGatewayDto,
  ) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.EVENTS_UPDATE, { id, dto }),
    );
  }

  @Delete('events/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete an event — Admin only' })
  async deleteEvent(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.EVENTS_DELETE, { id }),
    );
  }

  // ─────────────────────────────────────────────────────────
  // COMMENTS
  // ─────────────────────────────────────────────────────────

  @Post('comments')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a comment on a post — Public' })
  @ApiResponse({ status: 201, description: 'Comment created' })
  async createComment(@Body() dto: CreateCommentGatewayDto) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.COMMENTS_CREATE, dto),
    );
  }

  @Get('comments/post/:postId')
  @ApiOperation({ summary: 'Get all approved comments for a post — Public' })
  async getCommentsByPost(@Param('postId') postId: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.COMMENTS_FIND_BY_POST, { postId }),
    );
  }

  @Get('comments/pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get pending comments for moderation — Admin only' })
  async getPendingComments() {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.COMMENTS_GET_PENDING, {}),
    );
  }

  @Patch('comments/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve a comment — Admin only' })
  async approveComment(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.COMMENTS_APPROVE, { id }),
    );
  }

  @Delete('comments/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a comment — Admin only' })
  async deleteComment(@Param('id') id: string) {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.COMMENTS_DELETE, { id }),
    );
  }

  // ─────────────────────────────────────────────────────────
  // CONTENT STATS
  // ─────────────────────────────────────────────────────────

  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get overall content statistics — Admin only' })
  async getContentStats() {
    return firstValueFrom(
      this.contentClient.send(CONTENT_PATTERNS.CONTENT_GET_STATS, {}),
    );
  }
}
