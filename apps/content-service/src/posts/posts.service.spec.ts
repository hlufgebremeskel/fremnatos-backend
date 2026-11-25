import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Post } from '../entities/post.entity';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  let service: PostsService;
  let postRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    findAndCount: jest.Mock;
    remove: jest.Mock;
    increment: jest.Mock;
  };

  beforeEach(async () => {
    postRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ id: 'post-1', ...data })),
      save: jest.fn(async (entity) => entity),
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
      remove: jest.fn(async () => undefined),
      increment: jest.fn(async () => undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: getRepositoryToken(Post), useValue: postRepo },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
  });

  it('slugifies title and deduplicates existing slugs on create', async () => {
    postRepo.findOne.mockResolvedValue({ id: 'old-post', slug: 'new-campus' });

    const created = await service.create({
      title: 'New Campus!',
      excerpt: 'Summary',
      content: 'Details',
    } as any);

    expect(created.slug).toMatch(/^new-campus-\d{4}$/);
  });

  it('ignores category="All" when querying published posts', async () => {
    await service.findAll({ page: 1, limit: 10, category: 'All' });
    expect(postRepo.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isPublished: true },
      }),
    );
  });

  it('increments views and likes accurately', async () => {
    postRepo.findOne.mockResolvedValueOnce({ views: 15 });
    await expect(service.incrementViews('post-1')).resolves.toEqual({
      views: 15,
    });
    expect(postRepo.increment).toHaveBeenCalledWith(
      { id: 'post-1' },
      'views',
      1,
    );

    postRepo.findOne.mockResolvedValueOnce({ likes: 7 });
    await expect(service.likePost('post-1')).resolves.toEqual({ likes: 7 });
  });

  it('throws NotFoundException for unknown post ID or slug', async () => {
    postRepo.findOne.mockResolvedValue(null);
    await expect(service.findById('none')).rejects.toThrow(NotFoundException);
    await expect(service.findBySlug('none')).rejects.toThrow(NotFoundException);
  });
});
