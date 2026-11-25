import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NOTIFICATION_EVENTS } from '@app/common';
import { Membership } from '../entities/membership.entity';
import { User } from '../entities/user.entity';
import { MembershipService } from './membership.service';

describe('MembershipService', () => {
  let service: MembershipService;
  let membershipRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    remove: jest.Mock;
    count: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let usersRepo: { findOne: jest.Mock; update: jest.Mock };
  let notificationClient: { emit: jest.Mock };

  beforeEach(async () => {
    membershipRepo = {
      findOne: jest.fn(),
      create: jest.fn((dto) => ({ id: 'mem-1', ...dto })),
      save: jest.fn(async (entity) => entity),
      remove: jest.fn(async () => undefined),
      count: jest.fn().mockResolvedValue(2),
      createQueryBuilder: jest.fn(),
    };
    usersRepo = {
      findOne: jest.fn(),
      update: jest.fn(async () => ({ affected: 1 })),
    };
    notificationClient = { emit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembershipService,
        { provide: getRepositoryToken(Membership), useValue: membershipRepo },
        { provide: getRepositoryToken(User), useValue: usersRepo },
        { provide: 'NOTIFICATION_SERVICE', useValue: notificationClient },
      ],
    }).compile();

    service = module.get<MembershipService>(MembershipService);
  });

  it('links userId on application, saves pending record, and emits notification', async () => {
    membershipRepo.findOne.mockResolvedValue(null);
    usersRepo.findOne.mockResolvedValue({ id: 'u1' });

    const dto = {
      fullName: 'Dawit Haile',
      email: 'dawit@example.com',
      primaryExpertise: 'Healthcare',
      yearsOfExperience: 6,
      currentRole: 'Doctor',
      availabilityHoursPerWeek: 8,
      contributionNote:
        'Provide medical consultancy and volunteer supervision for elder care.',
      userId: 'u1',
    };

    const saved = await service.applyForMembership(dto);

    expect(saved.userId).toBe('u1');
    expect(saved.status).toBe('pending');
    expect(notificationClient.emit).toHaveBeenCalledWith(
      NOTIFICATION_EVENTS.MEMBERSHIP_RECEIVED,
      expect.objectContaining({ email: 'dawit@example.com' }),
    );
  });

  it('rejects duplicate active membership application', async () => {
    membershipRepo.findOne.mockResolvedValue({
      id: 'mem-existing',
      status: 'pending',
    });

    await expect(
      service.applyForMembership({
        fullName: 'Dawit',
        email: 'dawit@example.com',
        primaryExpertise: 'Healthcare',
        yearsOfExperience: 5,
        currentRole: 'Doctor',
        availabilityHoursPerWeek: 5,
        contributionNote:
          'Provide medical consultancy and volunteer supervision.',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('allows re-applying when previous application was rejected', async () => {
    const oldRejected = { id: 'mem-old', status: 'rejected' };
    membershipRepo.findOne.mockResolvedValue(oldRejected);

    const saved = await service.applyForMembership({
      fullName: 'Dawit',
      email: 'dawit@example.com',
      primaryExpertise: 'Healthcare',
      yearsOfExperience: 5,
      currentRole: 'Doctor',
      availabilityHoursPerWeek: 5,
      contributionNote:
        'Re-applying with updated availability schedule for Fremnatos.',
    });

    expect(membershipRepo.remove).toHaveBeenCalledWith(oldRejected);
    expect(saved.status).toBe('pending');
  });

  it('generates membershipNumber and sets user.isMember on approval', async () => {
    membershipRepo.findOne.mockResolvedValue({
      id: 'mem-1',
      email: 'dawit@example.com',
      fullName: 'Dawit',
      primaryExpertise: 'Healthcare',
      userId: 'u1',
      status: 'pending',
    });

    const updated = await service.reviewApplication('mem-1', {
      status: 'approved',
      adminNotes: 'Verified credentials',
      reviewedBy: 'admin-1',
    });

    const year = new Date().getFullYear();
    expect(updated.membershipNumber).toBe(`FRM-EXP-${year}-0003`);
    expect(usersRepo.update).toHaveBeenCalledWith(
      { id: 'u1' },
      { isMember: true },
    );
    expect(notificationClient.emit).toHaveBeenCalledWith(
      NOTIFICATION_EVENTS.MEMBERSHIP_STATUS_UPDATED,
      expect.objectContaining({
        status: 'approved',
        membershipNumber: `FRM-EXP-${year}-0003`,
      }),
    );
  });

  it('throws NotFoundException when getMembershipByUserId finds none', async () => {
    membershipRepo.findOne.mockResolvedValue(null);
    await expect(service.getMembershipByUserId('u-none')).rejects.toThrow(
      NotFoundException,
    );
  });
});
