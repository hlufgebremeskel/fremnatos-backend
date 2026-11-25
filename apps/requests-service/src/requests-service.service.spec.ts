import { Test, TestingModule } from '@nestjs/testing';
import {
  NOTIFICATION_EVENTS,
  NOTIFICATION_SERVICE,
  RequestStatus,
} from '@app/common';
import { ContactService } from './contact/contact.service';
import { FundraiseService } from './fundraise/fundraise.service';
import { MembershipRequestService } from './membership-request/membership-request.service';
import { PartnershipService } from './partnership/partnership.service';
import { VolunteerService } from './volunteer/volunteer.service';
import { RequestsService } from './requests-service.service';

describe('RequestsService', () => {
  let service: RequestsService;
  let contactService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findById: jest.Mock;
    updateStatus: jest.Mock;
    getStats: jest.Mock;
  };
  let partnershipService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findById: jest.Mock;
    updateStatus: jest.Mock;
    getStats: jest.Mock;
  };
  let volunteerService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findById: jest.Mock;
    updateStatus: jest.Mock;
    getStats: jest.Mock;
  };
  let fundraiseService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findById: jest.Mock;
    updateStatus: jest.Mock;
    getStats: jest.Mock;
  };
  let membershipRequestService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findById: jest.Mock;
    updateStatus: jest.Mock;
    getStats: jest.Mock;
  };
  let notificationClient: { emit: jest.Mock };

  const makeSubService = () => ({
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    updateStatus: jest.fn(),
    getStats: jest.fn().mockResolvedValue({ total: 2, pending: 1, approved: 1 }),
  });

  beforeEach(async () => {
    contactService = makeSubService();
    partnershipService = makeSubService();
    volunteerService = makeSubService();
    fundraiseService = makeSubService();
    membershipRequestService = makeSubService();
    notificationClient = { emit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestsService,
        { provide: ContactService, useValue: contactService },
        { provide: PartnershipService, useValue: partnershipService },
        { provide: VolunteerService, useValue: volunteerService },
        { provide: FundraiseService, useValue: fundraiseService },
        {
          provide: MembershipRequestService,
          useValue: membershipRequestService,
        },
        { provide: NOTIFICATION_SERVICE, useValue: notificationClient },
      ],
    }).compile();

    service = module.get<RequestsService>(RequestsService);
  });

  it('emits REQUEST_RECEIVED after saving contact inquiry', async () => {
    contactService.create.mockResolvedValue({ id: 'contact-1' });

    const dto = {
      fullName: 'Meron',
      email: 'meron@example.com',
      subject: 'Hello',
      message: 'Message content over twenty chars.',
    };
    const res = await service.submitContact(dto as any);

    expect(res).toEqual({ id: 'contact-1' });
    expect(notificationClient.emit).toHaveBeenCalledWith(
      NOTIFICATION_EVENTS.REQUEST_RECEIVED,
      {
        email: 'meron@example.com',
        fullName: 'Meron',
        requestType: 'contact',
        referenceId: 'contact-1',
      },
    );
  });

  it('emits REQUEST_STATUS_UPDATED when status changes to approved/rejected/under_review', async () => {
    partnershipService.updateStatus.mockResolvedValue({
      id: 'part-1',
      contactEmail: 'org@partner.org',
      contactPersonName: 'Yonas',
      status: RequestStatus.APPROVED,
    });

    await service.updateStatus('partnership', 'part-1', {
      status: RequestStatus.APPROVED,
      adminNotes: 'Approved!',
    });

    expect(notificationClient.emit).toHaveBeenCalledWith(
      NOTIFICATION_EVENTS.REQUEST_STATUS_UPDATED,
      {
        email: 'org@partner.org',
        fullName: 'Yonas',
        requestType: 'partnership',
        status: RequestStatus.APPROVED,
        adminNotes: 'Approved!',
        referenceId: 'part-1',
      },
    );
  });

  it('rejects unknown request types in getAll and getStats aggregates counts', async () => {
    await expect(service.getAll('unknown-type')).rejects.toThrow(
      'Unknown request type: unknown-type',
    );

    const stats = await service.getStats();
    expect(stats.total).toBe(10);
    expect(stats.pending).toBe(5);
  });
});
