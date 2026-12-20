import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  trackAttributionSchema,
  type AttributionEvent,
  type CmsSyncResponse,
  type MarketingSummaryResponse,
  type TrackAttributionInput,
  type TrackAttributionResponse,
  type UtmAttribution,
} from '@optimed/shared';
import { Roles } from '../auth/roles.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { MarketingService } from './marketing.service';

class TrackAttributionDto implements TrackAttributionInput {
  static readonly schema = trackAttributionSchema;
  eventName!: AttributionEvent;
  utm!: UtmAttribution;
  campaignId?: string;
}

@ApiTags('marketing')
@ApiBearerAuth()
@Controller({ path: 'marketing', version: '1' })
export class MarketingController {
  constructor(private readonly marketing: MarketingService) {}

  @Post('attribution')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Pazarlama rızası varsa UTM/reklam ilişkilendirme olayını kaydeder',
  })
  track(
    @CurrentUser() user: AuthUser,
    @Body() body: TrackAttributionDto,
    @Req() req: AuthedRequest,
  ): Promise<TrackAttributionResponse> {
    return this.marketing.trackAttribution(user.id, body, req.ip);
  }
}

@ApiTags('admin-marketing')
@ApiBearerAuth()
@Roles('admin')
@Controller({ path: 'admin/marketing', version: '1' })
export class AdminMarketingController {
  constructor(private readonly marketing: MarketingService) {}

  @Get('summary')
  @Audited({ action: 'admin.marketing.summary', resourceType: 'marketing_attribution' })
  @ApiOperation({ summary: 'Kanal ve kampanya bazlı toplu attribution özetini döner' })
  getSummary(): Promise<MarketingSummaryResponse> {
    return this.marketing.getSummary();
  }

  @Post('cms-sync')
  @Audited({ action: 'admin.marketing.cms_sync', resourceType: 'content_post' })
  @ApiOperation({ summary: 'optimed.com.tr CMS makalelerini taslak içerik olarak içe aktarır' })
  syncCms(): Promise<CmsSyncResponse> {
    return this.marketing.syncFromCms();
  }
}
