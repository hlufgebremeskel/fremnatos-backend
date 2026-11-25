import { Test, TestingModule } from '@nestjs/testing';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';

describe('CommentsController', () => {
  let controller: CommentsController;
  let commentsService: {
    create: jest.Mock;
    findByPost: jest.Mock;
    getPending: jest.Mock;
    approve: jest.Mock;
    delete: jest.Mock;
  };

  beforeEach(async () => {
    commentsService = {
      create: jest.fn(),
      findByPost: jest.fn(),
      getPending: jest.fn(),
      approve: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CommentsController],
      providers: [{ provide: CommentsService, useValue: commentsService }],
    }).compile();

    controller = module.get<CommentsController>(CommentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates comment RPC methods to CommentsService', async () => {
    commentsService.getPending.mockResolvedValue([]);
    await expect(controller.getPending()).resolves.toEqual([]);
  });
});
