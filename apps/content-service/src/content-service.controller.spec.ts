import { Test, TestingModule } from '@nestjs/testing';
import { ContentServiceController } from './content-service.controller';
import { ContentServiceService } from './content-service.service';

describe('ContentServiceController', () => {
  let controller: ContentServiceController;
  let contentService: { getStats: jest.Mock };

  beforeEach(async () => {
    contentService = {
      getStats: jest.fn().mockResolvedValue({
        totalPosts: 4,
        totalEvents: 2,
        totalComments: 9,
        totalViews: 120,
        totalLikes: 35,
      }),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [ContentServiceController],
      providers: [{ provide: ContentServiceService, useValue: contentService }],
    }).compile();

    controller = app.get<ContentServiceController>(ContentServiceController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns aggregated content statistics via CONTENT_GET_STATS', async () => {
    await expect(controller.getStats()).resolves.toEqual({
      totalPosts: 4,
      totalEvents: 2,
      totalComments: 9,
      totalViews: 120,
      totalLikes: 35,
    });
  });
});
