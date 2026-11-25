import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RequestStatus } from '@app/common';
import { FundraiseRequest } from '../entities/fundraise-request.entity';
import { FundraiseService } from './fundraise.service';

describe('FundraiseService', () => {
  let service: FundraiseService;
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    count: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn((dto) => ({ id: 'f-1', ...dto })),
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
        FundraiseService,
        { provide: getRepositoryToken(FundraiseRequest), useValue: repo },
      ],
    }).compile();

    service = module.get<FundraiseService>(FundraiseService);
  });

  it('creates fundraise request and updates status', async () => {
    const created = await service.create({ campaignTitle: 'Build Wing' } as any);
    expect(created.id).toBe('f-1');

    repo.findOne.mockResolvedValue({
      id: 'f-1',
      status: RequestStatus.PENDING,
    });
    const updated = await service.updateStatus('f-1', {
      status: RequestStatus.APPROVED,
    });
    expect(updated.status).toBe(RequestStatus.APPROVED);
  });

  it('throws NotFoundException when missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findById('none')).rejects.toThrow(NotFoundException);
  });
});
