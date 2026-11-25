import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import {
  AUTH_SERVICE,
  REQUESTS_PATTERNS,
  REQUESTS_SERVICE,
  RequestStatus,
  Role,
} from '@app/common';
import { RequestsController } from './requests.controller';

describe('RequestsController (Gateway)', () => {
  let controller: RequestsController;
  let requestsClient: { send: jest.Mock };
  let authClient: { send: jest.Mock };

  beforeEach(async () => {
    requestsClient = { send: jest.fn().mockReturnValue(of({ ok: true })) };
    authClient = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [RequestsController],
      providers: [
        { provide: REQUESTS_SERVICE, useValue: requestsClient },
        { provide: AUTH_SERVICE, useValue: authClient },
      ],
    }).compile();

    controller = module.get<RequestsController>(RequestsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('routes all public request submission endpoints to requests-service', async () => {
    const contactDto = {
      fullName: 'Meron',
      email: 'meron@example.com',
      subject: 'Hello',
      message: 'This is a valid inquiry message over 20 chars.',
    };
    await controller.submitContact(contactDto);
    expect(requestsClient.send).toHaveBeenCalledWith(
      REQUESTS_PATTERNS.SUBMIT_CONTACT,
      contactDto,
    );

    const volunteerDto = {
      fullName: 'Hanna',
      email: 'hanna@example.com',
      phone: '+251911000000',
      city: 'Mekelle',
      skills: ['Teaching'],
      availability: 'Weekends',
      motivation: 'Ready to support youth programs across campuses.',
    };
    await controller.submitVolunteer(volunteerDto as any);
    expect(requestsClient.send).toHaveBeenCalledWith(
      REQUESTS_PATTERNS.SUBMIT_VOLUNTEER,
      volunteerDto,
    );
  });

  it('forwards admin status review with reviewer admin sub ID', async () => {
    await controller.updateStatus(
      'contact',
      'req-123',
      { status: RequestStatus.APPROVED, adminNotes: 'Approved by board' },
      { sub: 'admin-99', email: 'admin@fremnatos.org', role: Role.ADMIN },
    );

    expect(requestsClient.send).toHaveBeenCalledWith(
      REQUESTS_PATTERNS.UPDATE_STATUS,
      {
        type: 'contact',
        id: 'req-123',
        updateDto: {
          status: RequestStatus.APPROVED,
          adminNotes: 'Approved by board',
          reviewedBy: 'admin-99',
        },
      },
    );
  });

  it('fetches aggregated stats via GET_STATS pattern', async () => {
    await controller.getStats();
    expect(requestsClient.send).toHaveBeenCalledWith(
      REQUESTS_PATTERNS.GET_STATS,
      {},
    );
  });
});
