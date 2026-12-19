import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  sendSegmentedNotificationSchema,
  type NotificationChannelName,
  type NotificationPurposeName,
  type NotificationSegmentFilter,
  type SendSegmentedNotificationInput,
  type SendSegmentedNotificationResponse,
} from '@optimed/shared';
import { Roles } from '../auth/roles.guard';
import { Audited } from '../common/request.types';
import { NotificationsService } from './notifications.service';

export class SendSegmentedNotificationDto implements SendSegmentedNotificationInput {
  static readonly schema = sendSegmentedNotificationSchema;
  channel!: NotificationChannelName;
  purpose!: NotificationPurposeName;
  type!: string;
  title!: string;
  body!: string;
  segment!: NotificationSegmentFilter;
  scheduledAt?: string;
}

@ApiTags('admin/notifications')
@ApiBearerAuth()
@Roles('admin')
@Controller({ path: 'admin/notifications', version: '1' })
export class AdminNotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Audited({ action: 'admin.notification.send_segment', resourceType: 'notification' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Segment bazlı (şube, kurum, dil, push token, pazarlama rızası) bildirim gönderir (Admin)',
  })
  @Post('send-segment')
  sendSegment(
    @Body() body: SendSegmentedNotificationDto,
  ): Promise<SendSegmentedNotificationResponse> {
    return this.notifications.sendSegmented(body);
  }
}
