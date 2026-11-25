import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Role } from '@app/common';
import { User } from '../entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let usersRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    findAndCount: jest.Mock;
    count: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  beforeEach(async () => {
    const queryBuilder = {
      where: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(4),
    };
    usersRepo = {
      findOne: jest.fn(),
      create: jest.fn((dto) => dto),
      save: jest.fn(async (entity) => entity),
      findAndCount: jest.fn(),
      count: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: usersRepo },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('creates profile with separated role and active account status', async () => {
    usersRepo.findOne.mockResolvedValue(null);

    const user = await service.createProfile({
      id: 'u1',
      email: 'abel@fremnatos.org',
      firstName: 'Abel',
      lastName: 'Tesfaye',
    });

    expect(user).toEqual(
      expect.objectContaining({
        id: 'u1',
        role: Role.MEMBER,
        status: 'active',
      }),
    );
  });

  it('throws ConflictException when email already exists', async () => {
    usersRepo.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'u-other' });

    await expect(
      service.createProfile({
        id: 'u2',
        email: 'taken@fremnatos.org',
        firstName: 'A',
        lastName: 'B',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('updates role without overwriting account status, and vice versa', async () => {
    const existing = {
      id: 'u1',
      email: 'abel@fremnatos.org',
      role: Role.MEMBER,
      status: 'active',
    };
    usersRepo.findOne.mockResolvedValue(existing);

    const afterRole = await service.updateStatus('u1', Role.ADMIN);
    expect(afterRole.role).toBe(Role.ADMIN);
    expect(afterRole.status).toBe('active');

    const afterSuspend = await service.updateStatus('u1', 'suspended');
    expect(afterSuspend.status).toBe('suspended');
    expect(afterSuspend.role).toBe(Role.ADMIN);
  });

  it('throws BadRequestException when updateStatus receives an invalid value', async () => {
    usersRepo.findOne.mockResolvedValue({
      id: 'u1',
      role: Role.MEMBER,
      status: 'active',
    });
    await expect(service.updateStatus('u1', 'root_god')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when user profile is missing', async () => {
    usersRepo.findOne.mockResolvedValue(null);
    await expect(service.getProfile('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('computes user role breakdown stats independently of status', async () => {
    usersRepo.count
      .mockResolvedValueOnce(20)
      .mockResolvedValueOnce(16)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(1);

    const stats = await service.getStats();
    expect(stats).toEqual({
      total: 20,
      member: 16,
      admin: 3,
      superAdmin: 1,
      newThisMonth: 4,
    });
    expect(usersRepo.count).toHaveBeenCalledWith({
      where: { role: Role.MEMBER },
    });
  });
});
