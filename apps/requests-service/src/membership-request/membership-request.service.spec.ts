import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RequestStatus } from '@app/common';
import { MembershipRequest } from '../entities/membership-request.entity';
import { MembershipRequestService } from './membership-request.service';

describe('MembershipRequestService', () => {
  let service: MembershipRequestService;
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    count: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn((dto) => ({ id: 'mr-1', ...dto })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn(),
      count: jest.fn().mockResolvedValue(1),
      createQueryBuilder: jest.fn().mockReturnValue({
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembershipRequestService,
        { provide: getRepositoryToken(MembershipRequest), useValue: repo },
      ],
    }).compile();

    service = module.get<MembershipRequestService>(MembershipRequestService);
  });

  it('creates membership inquiry and updates status', async () => {
    const created = await service.create({ fullName: 'Selam' } as any);
    expect(created.id).toBe('mr-1');

    repo.findOne.mockResolvedValue({
      id: 'mr-1',
      status: RequestStatus.PENDING,
    });
    const updated = await service.updateStatus('mr-1', {
      status: RequestStatus.REJECTED,
    });
    expect(updated.status).toBe(RequestStatus.REJECTED);
  });

  it('throws NotFoundException when missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findById('none')).rejects.toThrow(NotFoundException);
  });
});
