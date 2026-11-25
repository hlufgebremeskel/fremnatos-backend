import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController (user-service)', () => {
  let controller: UsersController;
  let usersService: {
    createProfile: jest.Mock;
    getProfile: jest.Mock;
    updateProfile: jest.Mock;
    updateProfilePhoto: jest.Mock;
    updateStatus: jest.Mock;
    getAllMembers: jest.Mock;
    getStats: jest.Mock;
  };

  beforeEach(async () => {
    usersService = {
      createProfile: jest.fn(),
      getProfile: jest.fn(),
      updateProfile: jest.fn(),
      updateProfilePhoto: jest.fn(),
      updateStatus: jest.fn(),
      getAllMembers: jest.fn(),
      getStats: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates user message patterns to UsersService', async () => {
    usersService.getProfile.mockResolvedValue({ id: 'u1' });
    usersService.getStats.mockResolvedValue({ total: 1 });

    await expect(controller.getProfile({ userId: 'u1' })).resolves.toEqual({
      id: 'u1',
    });
    await expect(controller.getStats()).resolves.toEqual({ total: 1 });
  });
});
