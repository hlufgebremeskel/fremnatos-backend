import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RequestStatus } from '@app/common';
import { PartnershipRequest } from '../entities/partnership-request.entity';
import { PartnershipService } from './partnership.service';

describe('PartnershipService', () => {
  let service: PartnershipService;
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    count: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn((dto) => ({ id: 'p-1', ...dto })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn(),
      count: jest.fn().mockResolvedValue(2),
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
        PartnershipService,
        { provide: getRepositoryToken(PartnershipRequest), useValue: repo },
      ],
    }).compile();

    service = module.get<PartnershipService>(PartnershipService);
  });

  it('creates and updates partnership request status', async () => {
    const created = await service.create({ organizationName: 'AidOrg' } as any);
    expect(created.id).toBe('p-1');

    repo.findOne.mockResolvedValue({
      id: 'p-1',
      status: RequestStatus.PENDING,
    });
    const updated = await service.updateStatus('p-1', {
      status: RequestStatus.UNDER_REVIEW,
    });
    expect(updated.status).toBe(RequestStatus.UNDER_REVIEW);
  });

  it('throws NotFoundException when missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findById('none')).rejects.toThrow(NotFoundException);
  });
});
