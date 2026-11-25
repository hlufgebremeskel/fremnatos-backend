import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RequestStatus } from '@app/common';
import { VolunteerRequest } from '../entities/volunteer-request.entity';
import { VolunteerService } from './volunteer.service';

describe('VolunteerService', () => {
  let service: VolunteerService;
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    count: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn((dto) => ({ id: 'v-1', ...dto })),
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
        VolunteerService,
        { provide: getRepositoryToken(VolunteerRequest), useValue: repo },
      ],
    }).compile();

    service = module.get<VolunteerService>(VolunteerService);
  });

  it('creates volunteer request and updates status', async () => {
    const created = await service.create({ fullName: 'Hanna' } as any);
    expect(created.id).toBe('v-1');

    repo.findOne.mockResolvedValue({
      id: 'v-1',
      status: RequestStatus.PENDING,
    });
    const updated = await service.updateStatus('v-1', {
      status: RequestStatus.APPROVED,
    });
    expect(updated.status).toBe(RequestStatus.APPROVED);
  });

  it('throws NotFoundException when missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findById('none')).rejects.toThrow(NotFoundException);
  });
});
