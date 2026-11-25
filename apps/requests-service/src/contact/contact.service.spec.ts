import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RequestStatus } from '@app/common';
import { ContactRequest } from '../entities/contact-request.entity';
import { ContactService } from './contact.service';

describe('ContactService', () => {
  let service: ContactService;
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    count: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  beforeEach(async () => {
    const qb = {
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    };
    repo = {
      create: jest.fn((dto) => ({ id: 'c-1', ...dto })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn(),
      count: jest.fn().mockResolvedValue(1),
      createQueryBuilder: jest.fn().mockReturnValue(qb),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactService,
        { provide: getRepositoryToken(ContactRequest), useValue: repo },
      ],
    }).compile();

    service = module.get<ContactService>(ContactService);
  });

  it('creates and saves a contact request', async () => {
    const saved = await service.create({
      fullName: 'Meron',
      email: 'meron@example.com',
      subject: 'Hello',
      message: 'Valid twenty character inquiry.',
    } as any);
    expect(saved.id).toBe('c-1');
  });

  it('throws NotFoundException when contact request ID is missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findById('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('updates status, reviewer, and reviewedAt timestamp', async () => {
    repo.findOne.mockResolvedValue({
      id: 'c-1',
      status: RequestStatus.PENDING,
    });
    const updated = await service.updateStatus('c-1', {
      status: RequestStatus.APPROVED,
      reviewedBy: 'admin-1',
    });
    expect(updated.status).toBe(RequestStatus.APPROVED);
    expect(updated.reviewedBy).toBe('admin-1');
    expect(updated.reviewedAt).toBeInstanceOf(Date);
  });
});
