import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import {
  AUTH_PATTERNS,
  AUTH_SERVICE,
  Role,
  USER_PATTERNS,
  USER_SERVICE,
} from '@app/common';
import { UsersController } from './users.controller';

describe('UsersController (Gateway)', () => {
  let controller: UsersController;
  let userClient: { send: jest.Mock };
  let authClient: { send: jest.Mock };

  beforeEach(async () => {
    userClient = { send: jest.fn() };
    authClient = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: USER_SERVICE, useValue: userClient },
        { provide: AUTH_SERVICE, useValue: authClient },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('links authenticated userId when applying for membership', async () => {
    const dto = {
      fullName: 'Dawit Haile',
      email: 'dawit@example.com',
      primaryExpertise: 'Software Engineering',
      yearsOfExperience: 5,
      currentRole: 'Engineer',
      availabilityHoursPerWeek: 10,
      contributionNote:
        'I can help develop and maintain systems for FremnatosCharity initiatives.',
    };
    userClient.send.mockReturnValue(of({ id: 'app-1', userId: 'user-42' }));

    await controller.applyForMembership(dto, {
      sub: 'user-42',
      email: 'dawit@example.com',
      role: Role.MEMBER,
    });

    expect(userClient.send).toHaveBeenCalledWith(
      USER_PATTERNS.APPLY_MEMBERSHIP,
      { ...dto, userId: 'user-42' },
    );
  });

  it('syncs role update with auth-service when updateMemberStatus sets a Role', async () => {
    userClient.send.mockReturnValue(of({ id: 'u1', role: Role.ADMIN }));
    authClient.send.mockReturnValue(of({ message: 'Role updated' }));

    const result = await controller.updateMemberStatus('u1', {
      status: Role.ADMIN,
    });

    expect(userClient.send).toHaveBeenCalledWith(USER_PATTERNS.UPDATE_STATUS, {
      userId: 'u1',
      status: Role.ADMIN,
    });
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.UPDATE_ROLE, {
      userId: 'u1',
      role: Role.ADMIN,
    });
    expect(result).toEqual({ id: 'u1', role: Role.ADMIN });
  });

  it('does not call auth-service when updateMemberStatus sets lifecycle status', async () => {
    userClient.send.mockReturnValue(of({ id: 'u1', status: 'suspended' }));

    await controller.updateMemberStatus('u1', { status: 'suspended' });

    expect(userClient.send).toHaveBeenCalledWith(USER_PATTERNS.UPDATE_STATUS, {
      userId: 'u1',
      status: 'suspended',
    });
    expect(authClient.send).not.toHaveBeenCalled();
  });

  it('handles non-fatal auth-service role sync error gracefully', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    userClient.send.mockReturnValue(of({ id: 'u1', role: Role.ADMIN }));
    authClient.send.mockReturnValue(throwError(() => new Error('RPC timeout')));

    await expect(
      controller.updateMemberStatus('u1', { status: Role.ADMIN }),
    ).resolves.toEqual({ id: 'u1', role: Role.ADMIN });
    warnSpy.mockRestore();
  });
});
