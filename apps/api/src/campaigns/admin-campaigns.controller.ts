import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createCampaignSchema,
  paginationQuerySchema,
  queueCampaignNotificationSchema,
  updateCampaignSchema,
  type CampaignItem,
  type CreateCampaignInput,
  type CreateDiscountRuleInput,
  type Paginated,
  type PaginationQuery,
  type QueueCampaignNotificationInput,
  type QueueCampaignNotificationResponse,
  type TranslationsMap,
  type UpdateCampaignInput,
} from '@optimed/shared';
import { Roles } from '../auth/roles.guard';
import { Audited } from '../common/request.types';
import { CampaignNotificationService } from './campaign-notification.service';
import { CampaignsService } from './campaigns.service';

export class AdminCampaignsPageDto implements PaginationQuery {
  static readonly schema = paginationQuerySchema;
  page!: number;
  pageSize!: number;
}

export class CreateCampaignDto implements CreateCampaignInput {
  static readonly schema = createCampaignSchema;
  slug!: string;
  title!: string;
  description?: string | null;
  translations?: TranslationsMap | null;
  imageUrl?: string | null;
  hospitalId?: string | null;
  organizationId?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive!: boolean;
  rules!: CreateDiscountRuleInput[];
}

export class UpdateCampaignDto implements UpdateCampaignInput {
  static readonly schema = updateCampaignSchema;
  title?: string;
  description?: string | null;
  translations?: TranslationsMap | null;
  imageUrl?: string | null;
  hospitalId?: string | null;
  organizationId?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive?: boolean;
  rules?: CreateDiscountRuleInput[];
}

export class QueueCampaignNotificationDto implements QueueCampaignNotificationInput {
  static readonly schema = queueCampaignNotificationSchema;
  channel!: 'push' | 'in_app' | 'sms';
  title?: string;
  body?: string;
  organizationId?: string;
  hospitalId?: string;
  onlyWithCompletedAppointments!: boolean;
  scheduledAt?: string;
}

@ApiTags('admin/campaigns')
@ApiBearerAuth()
@Roles('admin')
@Controller({ path: 'admin/campaigns', version: '1' })
export class AdminCampaignsController {
  constructor(
    private readonly campaigns: CampaignsService,
    private readonly notifications: CampaignNotificationService,
  ) {}

  @ApiOperation({ summary: 'Tüm kampanyaları ve indirim kurallarını listeler (Admin)' })
  @Get()
  list(@Query() query: AdminCampaignsPageDto): Promise<Paginated<CampaignItem>> {
    return this.campaigns.listAdmin(query);
  }

  @Audited({ action: 'admin.campaign.create', resourceType: 'campaign' })
  @ApiOperation({ summary: 'Yeni kampanya ve indirim kuralları oluşturur (Admin)' })
  @Post()
  create(@Body() body: CreateCampaignDto): Promise<CampaignItem> {
    return this.campaigns.createAdmin(body);
  }

  @Audited({ action: 'admin.campaign.notifications.dispatch', resourceType: 'notification' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Zamanı gelmiş bekleyen kampanya bildirim kuyruğunu işler (Admin)' })
  @Post('notifications/dispatch')
  dispatchQueue(): Promise<{ dispatchedCount: number }> {
    return this.notifications.dispatchDue();
  }

  @Audited({ action: 'admin.campaign.update', resourceType: 'campaign' })
  @ApiOperation({ summary: 'Kampanya ve indirim kurallarını günceller (Admin)' })
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateCampaignDto,
  ): Promise<CampaignItem> {
    return this.campaigns.updateAdmin(id, body);
  }

  @Audited({ action: 'admin.campaign.delete', resourceType: 'campaign' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kampanyayı pasife alır / soft-delete uygular (Admin)' })
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.campaigns.removeAdmin(id);
  }

  @Audited({ action: 'admin.campaign.notify', resourceType: 'notification' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Pazarlama rızası olan hedef kullanıcılar için notifications kuyruğuna kayıt ekler (Admin)',
  })
  @Post(':id/notify')
  enqueueNotifications(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: QueueCampaignNotificationDto,
  ): Promise<QueueCampaignNotificationResponse> {
    return this.notifications.enqueueForCampaign(id, body);
  }
}
