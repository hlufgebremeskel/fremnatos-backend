import { Test, TestingModule } from '@nestjs/testing';
import { RequestStatus } from '@app/common';
import { RequestsController } from './requests-service.controller';
import { RequestsService } from './requests-service.service';

describe('RequestsController (requests-service)', () => {
  let controller: RequestsController;
  let requestsService: {
    submitContact: jest.Mock;
    submitPartnership: jest.Mock;
    submitVolunteer: jest.Mock;
    submitFundraise: jest.Mock;
    submitMembershipRequest: jest.Mock;
    getAll: jest.Mock;
    getById: jest.Mock;
    updateStatus: jest.Mock;
    getStats: jest.Mock;
  };

  beforeEach(async () => {
    requestsService = {
      submitContact: jest.fn(),
      submitPartnership: jest.fn(),
      submitVolunteer: jest.fn(),
      submitFundraise: jest.fn(),
      submitMembershipRequest: jest.fn(),
      getAll: jest.fn(),
      getById: jest.fn(),
      updateStatus: jest.fn(),
      getStats: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [RequestsController],
      providers: [{ provide: RequestsService, useValue: requestsService }],
    }).compile();

    controller = module.get<RequestsController>(RequestsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates request submissions, listing, status updates, and stats to RequestsService', async () => {
    requestsService.submitContact.mockResolvedValue({ id: 'c1' });
    requestsService.getAll.mockResolvedValue({ data: [], total: 0 });
    requestsService.updateStatus.mockResolvedValue({
      id: 'c1',
      status: RequestStatus.APPROVED,
    });
    requestsService.getStats.mockResolvedValue({ total: 1, pending: 1 });

    await expect(controller.submitContact({} as any)).resolves.toEqual({
      id: 'c1',
    });
    await expect(
      controller.getAll({ type: 'contact', page: 1, limit: 10 }),
    ).resolves.toEqual({ data: [], total: 0 });
    await expect(
      controller.updateStatus({
        type: 'contact',
        id: 'c1',
        updateDto: { status: RequestStatus.APPROVED },
      }),
    ).resolves.toEqual({ id: 'c1', status: RequestStatus.APPROVED });
    await expect(controller.getStats()).resolves.toEqual({
      total: 1,
      pending: 1,
    });
  });
});
