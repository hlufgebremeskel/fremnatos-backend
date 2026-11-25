import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  AUTH_PATTERNS,
  AUTH_SERVICE,
  CONTENT_PATTERNS,
  CONTENT_SERVICE,
  REQUESTS_PATTERNS,
  REQUESTS_SERVICE,
  RequestStatus,
  Role,
  USER_PATTERNS,
  USER_SERVICE,
} from '@app/common';
import { AppModule } from './../src/app.module';
import { AllExceptionsFilter } from './../src/common/filters/all-exceptions.filter';

describe('API Gateway Integration & E2E Flow', () => {
  let app: INestApplication<App>;

  // Simulated stateful microservice store for cross-endpoint integration
  const usersDb = new Map<
    string,
    { id: string; email: string; role: Role; verified: boolean }
  >();
  const requestsDb = new Map<string, Record<string, unknown>>();
  const membershipsDb = new Map<string, Record<string, unknown>>();

  const mockAuthClient = {
    send: jest.fn((pattern: string, payload: Record<string, unknown>) => {
      if (pattern === AUTH_PATTERNS.REGISTER) {
        const user = {
          id: 'user-member-1',
          email: payload.email as string,
          role: Role.MEMBER,
          isEmailVerified: false,
          firstName: payload.firstName,
          lastName: payload.lastName,
        };
        usersDb.set(user.id, {
          id: user.id,
          email: user.email,
          role: user.role,
          verified: false,
        });
        return of({
          accessToken: 'token-member',
          refreshToken: 'refresh-member',
          user,
        });
      }
      if (pattern === AUTH_PATTERNS.VERIFY_EMAIL) {
        const u = usersDb.get('user-member-1');
        if (u) u.verified = true;
        return of({ message: 'Email verified successfully' });
      }
      if (pattern === AUTH_PATTERNS.LOGIN) {
        return of({
          accessToken:
            payload.email === 'admin@fremnatos.org'
              ? 'token-admin'
              : 'token-member',
          refreshToken: 'refresh-member',
          user: {
            id:
              payload.email === 'admin@fremnatos.org'
                ? 'admin-1'
                : 'user-member-1',
            email: payload.email,
            role:
              payload.email === 'admin@fremnatos.org'
                ? Role.ADMIN
                : Role.MEMBER,
          },
        });
      }
      if (pattern === AUTH_PATTERNS.VERIFY_TOKEN) {
        if (payload.token === 'token-member') {
          return of({
            sub: 'user-member-1',
            email: 'member@fremnatos.org',
            role: Role.MEMBER,
          });
        }
        if (payload.token === 'token-admin') {
          return of({
            sub: 'admin-1',
            email: 'admin@fremnatos.org',
            role: Role.ADMIN,
          });
        }
        return throwError(() => new Error('Invalid token'));
      }
      return of({ ok: true });
    }),
  };

  const mockUserClient = {
    send: jest.fn((pattern: string, payload: Record<string, unknown>) => {
      if (pattern === USER_PATTERNS.CREATE_PROFILE) {
        return of({ ...payload, status: 'active', role: Role.MEMBER });
      }
      if (pattern === USER_PATTERNS.GET_PROFILE) {
        return of({
          id: payload.userId,
          email: 'member@fremnatos.org',
          role: Role.MEMBER,
          status: 'active',
        });
      }
      if (pattern === USER_PATTERNS.APPLY_MEMBERSHIP) {
        const record = { id: 'mem-app-1', ...payload, status: 'pending' };
        membershipsDb.set('mem-app-1', record);
        return of(record);
      }
      if (pattern === USER_PATTERNS.GET_MEMBERSHIP) {
        const found = Array.from(membershipsDb.values()).find(
          (m) => m.userId === payload.userId,
        );
        if (!found) {
          return throwError(() => ({
            statusCode: 404,
            message: 'No membership application found for this user',
          }));
        }
        return of(found);
      }
      if (pattern === USER_PATTERNS.GET_STATS) {
        return of({ total: 12, member: 10, admin: 2, superAdmin: 0 });
      }
      if (pattern === USER_PATTERNS.GET_MEMBERSHIP_STATS) {
        return of({ total: membershipsDb.size, approved: 1, pending: 1 });
      }
      return of({});
    }),
  };

  const mockRequestsClient = {
    send: jest.fn((pattern: string, payload: Record<string, unknown>) => {
      if (pattern === REQUESTS_PATTERNS.SUBMIT_CONTACT) {
        if (payload.fullName === 'TRIGGER_DOWN') {
          return throwError(() => ({ code: 'ECONNREFUSED' }));
        }
        const reqRecord = {
          id: 'contact-1',
          ...payload,
          status: RequestStatus.PENDING,
        };
        requestsDb.set('contact-1', reqRecord);
        return of(reqRecord);
      }
      if (pattern === REQUESTS_PATTERNS.UPDATE_STATUS) {
        const existing = requestsDb.get(payload.id as string);
        const updated = {
          ...existing,
          ...(payload.updateDto as Record<string, unknown>),
        };
        requestsDb.set(payload.id as string, updated);
        return of(updated);
      }
      if (pattern === REQUESTS_PATTERNS.GET_STATS) {
        return of({
          total: requestsDb.size,
          pending: requestsDb.size,
          breakdown: { contact: { total: requestsDb.size } },
        });
      }
      return of({ data: [], total: 0 });
    }),
  };

  const mockContentClient = {
    send: jest.fn((pattern: string) => {
      if (pattern === CONTENT_PATTERNS.POSTS_FIND_ALL) {
        return of({ items: [], total: 0, page: 1, limit: 10, totalPages: 0 });
      }
      if (pattern === CONTENT_PATTERNS.CONTENT_GET_STATS) {
        return of({
          totalPosts: 6,
          totalEvents: 2,
          totalComments: 15,
          totalViews: 420,
          totalLikes: 64,
        });
      }
      return of({});
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AUTH_SERVICE)
      .useValue(mockAuthClient)
      .overrideProvider(USER_SERVICE)
      .useValue(mockUserClient)
      .overrideProvider(REQUESTS_SERVICE)
      .useValue(mockRequestsClient)
      .overrideProvider(CONTENT_SERVICE)
      .useValue(mockContentClient)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('exposes /api/health liveness endpoint', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);
    expect((res.body as { status: string; service: string }).status).toBe('ok');
    expect((res.body as { status: string; service: string }).service).toBe(
      'api-gateway',
    );
  });

  it('rejects invalid DTO payloads with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'not-an-email',
        password: 'weak',
        firstName: 'A',
        lastName: 'B',
        unexpectedField: true,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/requests/contact')
      .send({
        fullName: 'Meron',
        email: 'meron@example.com',
        subject: 'Question',
        message: 'Too short',
      })
      .expect(400);
  });

  it('completes E2E journey: register -> verify email -> login -> apply membership -> submit inquiry -> admin review & stats', async () => {
    // 1. Register
    const regRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'member@fremnatos.org',
        password: 'Password123',
        firstName: 'Hanna',
        lastName: 'Gebre',
      })
      .expect(201);

    const regBody = regRes.body as {
      user: { id: string; verificationToken?: string };
    };
    expect(regBody.user.id).toBe('user-member-1');
    expect(regBody.user.verificationToken).toBeUndefined();

    // 2. Verify Email
    await request(app.getHttpServer())
      .get('/api/auth/verify-email/sample-token')
      .expect(200);
    expect(usersDb.get('user-member-1')?.verified).toBe(true);

    // 3. Login
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'member@fremnatos.org', password: 'Password123' })
      .expect(200);
    const memberToken = (loginRes.body as { accessToken: string }).accessToken;

    // 4. Protected route requires auth
    await request(app.getHttpServer()).get('/api/users/profile').expect(401);
    await request(app.getHttpServer())
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);

    // 5. Logged-in user applies for expert membership (OptionalJwtAuthGuard links userId)
    const memRes = await request(app.getHttpServer())
      .post('/api/users/membership/apply')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        fullName: 'Hanna Gebre',
        email: 'member@fremnatos.org',
        primaryExpertise: 'Social Work',
        yearsOfExperience: 4,
        currentRole: 'Program Coordinator',
        availabilityHoursPerWeek: 8,
        contributionNote:
          'I can mentor outreach volunteers and structure family reunification assessments.',
      })
      .expect(201);
    expect((memRes.body as { userId: string }).userId).toBe('user-member-1');

    // Member can retrieve their linked membership application
    await request(app.getHttpServer())
      .get('/api/users/membership/my-application')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);

    // 6. Submit Contact Inquiry
    const contactRes = await request(app.getHttpServer())
      .post('/api/requests/contact')
      .send({
        fullName: 'Meron Tesfaye',
        email: 'meron@example.com',
        subject: 'Campus Visit',
        message:
          'I would like to arrange a guided visit to your Mekelle campus next week.',
      })
      .expect(201);
    expect((contactRes.body as { status: string }).status).toBe(
      RequestStatus.PENDING,
    );

    // 7. RBAC: Member cannot update request status or view admin dashboard
    await request(app.getHttpServer())
      .patch('/api/requests/contact/contact-1/status')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: RequestStatus.APPROVED })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    // 8. Admin Login -> Update Status -> Check Route Precedence (/stats/all) -> Admin Dashboard
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@fremnatos.org', password: 'Password123' })
      .expect(200);
    const adminToken = (adminLogin.body as { accessToken: string }).accessToken;

    const reviewRes = await request(app.getHttpServer())
      .patch('/api/requests/contact/contact-1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: RequestStatus.APPROVED,
        adminNotes: 'Visit scheduled for Tuesday.',
      })
      .expect(200);
    const reviewBody = reviewRes.body as { status: string; reviewedBy: string };
    expect(reviewBody.status).toBe(RequestStatus.APPROVED);
    expect(reviewBody.reviewedBy).toBe('admin-1');

    // Verify route precedence fix (@Get('stats/all') comes before @Get(':type/:id'))
    await request(app.getHttpServer())
      .get('/api/requests/stats/all')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(mockRequestsClient.send).toHaveBeenCalledWith(
      REQUESTS_PATTERNS.GET_STATS,
      {},
    );

    const dashRes = await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const dashBody = dashRes.body as {
      overview: { activeMembers: number; totalArticles: number };
    };
    expect(dashBody.overview.activeMembers).toBe(12);
    expect(dashBody.overview.totalArticles).toBe(6);
  });

  it('returns 503 Service Unavailable via AllExceptionsFilter when downstream service refuses connection', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/requests/contact')
      .send({
        fullName: 'TRIGGER_DOWN',
        email: 'meron@example.com',
        subject: 'Test Failure',
        message:
          'Testing microservice connection refusal handling in exception filter.',
      })
      .expect(503);

    expect((res.body as { message: string }).message).toContain(
      'Dependent service is unavailable',
    );
  });
});
