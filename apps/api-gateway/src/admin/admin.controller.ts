import {
  Controller,
  Get,
  Inject,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import {
  REQUESTS_SERVICE,
  USER_SERVICE,
  CONTENT_SERVICE,
  REQUESTS_PATTERNS,
  USER_PATTERNS,
  CONTENT_PATTERNS,
  Roles,
  Role,
} from '@app/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Admin')
@Controller('api/admin')
export class AdminController {
  constructor(
    @Inject(REQUESTS_SERVICE)
    private readonly requestsClient: ClientProxy,

    @Inject(USER_SERVICE)
    private readonly userClient: ClientProxy,

    @Inject(CONTENT_SERVICE)
    private readonly contentClient: ClientProxy,
  ) {}

  @Get('dashboard')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get consolidated admin dashboard metrics across all services',
  })
  @ApiResponse({ status: 200, description: 'Dashboard metrics returned' })
  async getDashboard() {
    const [requestsStats, userStats, membershipStats, contentStats] =
      await Promise.all([
        firstValueFrom(
          this.requestsClient
            .send(REQUESTS_PATTERNS.GET_STATS, {})
            .pipe(catchError(() => of({ total: 0, pending: 0, breakdown: {} }))),
        ),
        firstValueFrom(
          this.userClient
            .send(USER_PATTERNS.GET_STATS, {})
            .pipe(catchError(() => of({ total: 0 }))),
        ),
        firstValueFrom(
          this.userClient
            .send(USER_PATTERNS.GET_MEMBERSHIP_STATS, {})
            .pipe(catchError(() => of({ total: 0, approved: 0, pending: 0 }))),
        ),
        firstValueFrom(
          this.contentClient
            .send(CONTENT_PATTERNS.CONTENT_GET_STATS, {})
            .pipe(
              catchError(() =>
                of({
                  totalPosts: 0,
                  totalEvents: 0,
                  totalComments: 0,
                  totalViews: 0,
                  totalLikes: 0,
                }),
              ),
            ),
        ),
      ]);

    return {
      overview: {
        totalIncomingRequests: requestsStats?.total ?? 0,
        pendingIncomingRequests: requestsStats?.pending ?? 0,
        membershipApplications: membershipStats?.total ?? 0,
        activeMembers:
          userStats?.total ??
          membershipStats?.active ??
          membershipStats?.approved ??
          0,
        totalArticles: contentStats?.totalPosts ?? 0,
        totalEvents: contentStats?.totalEvents ?? 0,
        communityEngagement: {
          views: contentStats?.totalViews ?? 0,
          likes: contentStats?.totalLikes ?? 0,
          comments: contentStats?.totalComments ?? 0,
        },
      },
      requestsBreakdown: requestsStats?.breakdown ?? {},
      membershipBreakdown: membershipStats ?? {},
      contentBreakdown: contentStats ?? {},
    };
  }
}
