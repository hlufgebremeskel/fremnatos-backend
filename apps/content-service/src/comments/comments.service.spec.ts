import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Comment } from '../entities/comment.entity';
import { Post } from '../entities/post.entity';
import { CommentsService } from './comments.service';

describe('CommentsService', () => {
  let service: CommentsService;
  let commentRepo: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
  };
  let postRepo: { findOne: jest.Mock };

  beforeEach(async () => {
    commentRepo = {
      create: jest.fn((data) => ({ id: 'cmt-1', ...data })),
      save: jest.fn(async (entity) => entity),
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
      remove: jest.fn(async () => undefined),
    };
    postRepo = { findOne: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: getRepositoryToken(Comment), useValue: commentRepo },
        { provide: getRepositoryToken(Post), useValue: postRepo },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
  });

  it('verifies post exists before creating comment', async () => {
    postRepo.findOne.mockResolvedValue(null);
    await expect(
      service.create({
        postId: 'missing',
        authorName: 'A',
        authorEmail: 'a@b.com',
        content: 'Nice',
      } as any),
    ).rejects.toThrow(NotFoundException);

    postRepo.findOne.mockResolvedValue({ id: 'post-1' });
    const created = await service.create({
      postId: 'post-1',
      authorName: 'Abeba',
      authorEmail: 'abeba@example.com',
      content: 'Great news!',
    } as any);
    expect(created.isApproved).toBe(true);
  });

  it('approves existing comment and throws NotFoundException when absent', async () => {
    commentRepo.findOne.mockResolvedValueOnce(null);
    await expect(service.approve('none')).rejects.toThrow(NotFoundException);

    commentRepo.findOne.mockResolvedValueOnce({
      id: 'cmt-1',
      isApproved: false,
    });
    const approved = await service.approve('cmt-1');
    expect(approved.isApproved).toBe(true);
  });
});
