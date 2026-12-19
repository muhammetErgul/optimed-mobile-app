import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  trackAnalyticsEventSchema,
  type AnalyticsEventName,
  type TrackAnalyticsEventInput,
  type TrackAnalyticsEventResponse,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthedRequest, AuthUser } from '../common/request.types';
import { AnalyticsService } from './analytics.service';

export class TrackAnalyticsEventDto implements TrackAnalyticsEventInput {
  static readonly schema = trackAnalyticsEventSchema;
  name!: AnalyticsEventName;
  properties!: Record<string, string | number | boolean | null>;
}

@ApiTags('analytics')
@ApiBearerAuth()
@Controller({ path: 'analytics', version: '1' })
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'KVKK rızası (analytics/marketing) aktifse anonim etkileşim olayını kaydeder; rıza yoksa reddeder',
  })
  @Post('events')
  track(
    @CurrentUser() user: AuthUser,
    @Body() body: TrackAnalyticsEventDto,
    @Req() req: AuthedRequest,
  ): Promise<TrackAnalyticsEventResponse> {
    return this.analytics.trackEvent(user.id, body, req.ip);
  }
}
