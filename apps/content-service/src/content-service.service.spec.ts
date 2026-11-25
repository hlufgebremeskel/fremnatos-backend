import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Comment } from './entities/comment.entity';
import { Event } from './entities/event.entity';
import { Post } from './entities/post.entity';
import { ContentServiceService } from './content-service.service';

describe('ContentServiceService', () => {
  let service: ContentServiceService;
  let postRepo: { count: jest.Mock; createQueryBuilder: jest.Mock };
  let eventRepo: { count: jest.Mock };
  let commentRepo: { count: jest.Mock };

  beforeEach(async () => {
    postRepo = {
      count: jest.fn().mockResolvedValue(5),
      createQueryBuilder: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        getRawOne: jest
          .fn()
          .mockResolvedValue({ totalViews: '340', totalLikes: '42' }),
      }),
    };
    eventRepo = { count: jest.fn().mockResolvedValue(3) };
    commentRepo = { count: jest.fn().mockResolvedValue(11) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContentServiceService,
        { provide: getRepositoryToken(Post), useValue: postRepo },
        { provide: getRepositoryToken(Event), useValue: eventRepo },
        { provide: getRepositoryToken(Comment), useValue: commentRepo },
      ],
    }).compile();

    service = module.get<ContentServiceService>(ContentServiceService);
  });

  it('aggregates post, event, comment, view, and like totals', async () => {
    await expect(service.getStats()).resolves.toEqual({
      totalPosts: 5,
      totalEvents: 3,
      totalComments: 11,
      totalViews: 340,
      totalLikes: 42,
    });
  });
});
