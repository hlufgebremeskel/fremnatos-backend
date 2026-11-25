import { Test, TestingModule } from '@nestjs/testing';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

describe('PostsController', () => {
  let controller: PostsController;
  let postsService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findById: jest.Mock;
    findBySlug: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    incrementViews: jest.Mock;
    likePost: jest.Mock;
  };

  beforeEach(async () => {
    postsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      findBySlug: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      incrementViews: jest.fn(),
      likePost: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PostsController],
      providers: [{ provide: PostsService, useValue: postsService }],
    }).compile();

    controller = module.get<PostsController>(PostsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates post commands to PostsService', async () => {
    postsService.findAll.mockResolvedValue({ items: [], total: 0 });
    postsService.likePost.mockResolvedValue({ likes: 3 });

    await expect(controller.findAll({ page: 1 })).resolves.toEqual({
      items: [],
      total: 0,
    });
    await expect(controller.likePost({ id: 'p1' })).resolves.toEqual({
      likes: 3,
    });
  });
});
