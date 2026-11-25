import { Test, TestingModule } from '@nestjs/testing';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';

describe('EmailController (notification-service)', () => {
  let controller: EmailController;
  let emailService: {
    sendWelcomeEmail: jest.Mock;
    sendMembershipReceivedEmail: jest.Mock;
    sendMembershipStatusUpdateEmail: jest.Mock;
    sendRequestReceivedEmail: jest.Mock;
    sendRequestStatusUpdateEmail: jest.Mock;
  };

  beforeEach(async () => {
    emailService = {
      sendWelcomeEmail: jest.fn(),
      sendMembershipReceivedEmail: jest.fn(),
      sendMembershipStatusUpdateEmail: jest.fn(),
      sendRequestReceivedEmail: jest.fn(),
      sendRequestStatusUpdateEmail: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmailController],
      providers: [{ provide: EmailService, useValue: emailService }],
    }).compile();

    controller = module.get<EmailController>(EmailController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('routes REQUEST_STATUS_UPDATED and WELCOME events to EmailService', async () => {
    await controller.handleWelcome({
      email: 'a@b.com',
      firstName: 'A',
      role: 'member',
      verificationToken: 'tok',
    });
    expect(emailService.sendWelcomeEmail).toHaveBeenCalledTimes(1);

    await controller.handleRequestStatusUpdated({
      email: 'a@b.com',
      fullName: 'A',
      requestType: 'contact',
      status: 'approved',
      referenceId: 'ref-1234',
    });
    expect(emailService.sendRequestStatusUpdateEmail).toHaveBeenCalledTimes(1);
  });
});
