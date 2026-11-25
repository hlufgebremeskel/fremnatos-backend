import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import {
  AUTH_SERVICE,
  CONTENT_PATTERNS,
  CONTENT_SERVICE,
} from '@app/common';
import { ContentController } from './content.controller';

describe('ContentController (Gateway)', () => {
  let controller: ContentController;
  let contentClient: { send: jest.Mock };
  let authClient: { send: jest.Mock };

  beforeEach(async () => {
    contentClient = { send: jest.fn().mockReturnValue(of({ ok: true })) };
    authClient = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContentController],
      providers: [
        { provide: CONTENT_SERVICE, useValue: contentClient },
        { provide: AUTH_SERVICE, useValue: authClient },
      ],
    }).compile();

    controller = module.get<ContentController>(ContentController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('forwards post queries, slug lookups, view increments, and likes', async () => {
    await controller.getPosts(2, 12, 'Campus Expansion', 'Mekelle');
    expect(contentClient.send).toHaveBeenCalledWith(
      CONTENT_PATTERNS.POSTS_FIND_ALL,
      { page: 2, limit: 12, category: 'Campus Expansion', search: 'Mekelle' },
    );

    await controller.getPostBySlug('new-building-project');
    expect(contentClient.send).toHaveBeenCalledWith(
      CONTENT_PATTERNS.POSTS_FIND_BY_SLUG,
      { slug: 'new-building-project' },
    );

    await controller.incrementPostViews('post-1');
    expect(contentClient.send).toHaveBeenCalledWith(
      CONTENT_PATTERNS.POSTS_INCREMENT_VIEWS,
      { id: 'post-1' },
    );

    await controller.likePost('post-1');
    expect(contentClient.send).toHaveBeenCalledWith('posts.like', {
      id: 'post-1',
    });
  });

  it('routes comment creation and admin moderation calls', async () => {
    const commentDto = {
      postId: 'post-1',
      authorName: 'Abeba',
      authorEmail: 'abeba@example.com',
      content: 'Inspiring progress on the campus!',
    };
    await controller.createComment(commentDto as any);
    expect(contentClient.send).toHaveBeenCalledWith(
      CONTENT_PATTERNS.COMMENTS_CREATE,
      commentDto,
    );

    await controller.approveComment('cmt-7');
    expect(contentClient.send).toHaveBeenCalledWith(
      CONTENT_PATTERNS.COMMENTS_APPROVE,
      { id: 'cmt-7' },
    );
  });
});
