import { Test, TestingModule } from '@nestjs/testing';
import { MembershipController } from './membership.controller';
import { MembershipService } from './membership.service';

describe('MembershipController (user-service)', () => {
  let controller: MembershipController;
  let membershipService: {
    applyForMembership: jest.Mock;
    getMembershipByUserId: jest.Mock;
    getAllApplications: jest.Mock;
    reviewApplication: jest.Mock;
    getMembershipStats: jest.Mock;
  };

  beforeEach(async () => {
    membershipService = {
      applyForMembership: jest.fn(),
      getMembershipByUserId: jest.fn(),
      getAllApplications: jest.fn(),
      reviewApplication: jest.fn(),
      getMembershipStats: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MembershipController],
      providers: [
        { provide: MembershipService, useValue: membershipService },
      ],
    }).compile();

    controller = module.get<MembershipController>(MembershipController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates membership patterns to MembershipService', async () => {
    membershipService.getMembershipStats.mockResolvedValue({ total: 3 });
    await expect(controller.getMembershipStats()).resolves.toEqual({ total: 3 });
  });
});
