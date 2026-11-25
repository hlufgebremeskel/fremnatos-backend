import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { EmailService } from './email.service';

describe('EmailService', () => {
  let service: EmailService;
  let mailerService: { sendMail: jest.Mock };

  beforeEach(async () => {
    mailerService = {
      sendMail: jest.fn().mockResolvedValue(undefined),
    };
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'APP_URL') return 'https://fremnatos.org';
        if (key === 'API_URL') return 'https://api.fremnatos.org';
        return undefined;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        { provide: MailerService, useValue: mailerService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<EmailService>(EmailService);
  });

  it('sends welcome email with verification URL', async () => {
    await service.sendWelcomeEmail({
      email: 'hanna@fremnatos.org',
      firstName: 'Hanna',
      role: 'member',
      verificationToken: 'ver-tok-1',
    });

    expect(mailerService.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'hanna@fremnatos.org',
        template: 'welcome',
        context: expect.objectContaining({
          verificationUrl:
            'https://api.fremnatos.org/api/auth/verify-email/ver-tok-1',
          role: 'Community Member',
        }),
      }),
    );
  });

  it('sends request-status-updated email with formatted status and referenceId', async () => {
    await service.sendRequestStatusUpdateEmail({
      email: 'partner@org.org',
      fullName: 'Daniel',
      requestType: 'partnership',
      status: 'approved',
      adminNotes: 'Welcome aboard!',
      referenceId: '12345678-aaaa-bbbb',
    });

    expect(mailerService.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'partner@org.org',
        template: 'request-status-updated',
        subject: 'Update on your Partnership Proposal: Approved — Freminatos',
        context: expect.objectContaining({
          isApproved: true,
          referenceId: '12345678',
          adminNotes: 'Welcome aboard!',
        }),
      }),
    );
  });

  it('swallows mailer errors gracefully so background event handlers do not throw', async () => {
    mailerService.sendMail.mockRejectedValue(new Error('SMTP down'));
    await expect(
      service.sendRequestReceivedEmail({
        email: 'user@example.com',
        fullName: 'Test User',
        requestType: 'contact',
        referenceId: 'ref-12345678',
      }),
    ).resolves.toBeUndefined();
  });
});
