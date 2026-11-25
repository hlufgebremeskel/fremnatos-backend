import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import {
  AUTH_SERVICE,
  CONTENT_PATTERNS,
  CONTENT_SERVICE,
  REQUESTS_PATTERNS,
  REQUESTS_SERVICE,
  USER_PATTERNS,
  USER_SERVICE,
} from '@app/common';
import { AdminController } from './admin.controller';

describe('AdminController (Gateway)', () => {
  let controller: AdminController;
  let requestsClient: { send: jest.Mock };
  let userClient: { send: jest.Mock };
  let contentClient: { send: jest.Mock };
  let authClient: { send: jest.Mock };

  beforeEach(async () => {
    requestsClient = { send: jest.fn() };
    userClient = { send: jest.fn() };
    contentClient = { send: jest.fn() };
    authClient = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        { provide: REQUESTS_SERVICE, useValue: requestsClient },
        { provide: USER_SERVICE, useValue: userClient },
        { provide: CONTENT_SERVICE, useValue: contentClient },
        { provide: AUTH_SERVICE, useValue: authClient },
      ],
    }).compile();

    controller = module.get<AdminController>(AdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('aggregates metrics across requests, users, membership, and content services', async () => {
    requestsClient.send.mockImplementation((pattern) => {
      if (pattern === REQUESTS_PATTERNS.GET_STATS) {
        return of({ total: 14, pending: 5, breakdown: { contact: { total: 6 } } });
      }
      return of({});
    });
    userClient.send.mockImplementation((pattern) => {
      if (pattern === USER_PATTERNS.GET_STATS) {
        return of({ total: 42, member: 38, admin: 3, superAdmin: 1 });
      }
      if (pattern === USER_PATTERNS.GET_MEMBERSHIP_STATS) {
        return of({ total: 9, approved: 4, pending: 3 });
      }
      return of({});
    });
    contentClient.send.mockImplementation((pattern) => {
      if (pattern === CONTENT_PATTERNS.CONTENT_GET_STATS) {
        return of({
          totalPosts: 8,
          totalEvents: 3,
          totalComments: 12,
          totalViews: 500,
          totalLikes: 88,
        });
      }
      return of({});
    });

    const dashboard = await controller.getDashboard();

    expect(dashboard.overview).toEqual({
      totalIncomingRequests: 14,
      pendingIncomingRequests: 5,
      membershipApplications: 9,
      activeMembers: 42,
      totalArticles: 8,
      totalEvents: 3,
      communityEngagement: {
        views: 500,
        likes: 88,
        comments: 12,
      },
    });
  });

  it('degrades gracefully when one or more downstream services fail', async () => {
    requestsClient.send.mockReturnValue(throwError(() => new Error('down')));
    userClient.send.mockReturnValue(throwError(() => new Error('down')));
    contentClient.send.mockReturnValue(throwError(() => new Error('down')));

    const dashboard = await controller.getDashboard();

    expect(dashboard.overview).toEqual({
      totalIncomingRequests: 0,
      pendingIncomingRequests: 0,
      membershipApplications: 0,
      activeMembers: 0,
      totalArticles: 0,
      totalEvents: 0,
      communityEngagement: {
        views: 0,
        likes: 0,
        comments: 0,
      },
    });
  });
});
