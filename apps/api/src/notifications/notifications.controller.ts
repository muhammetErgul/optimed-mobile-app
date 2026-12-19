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
  listNotificationsQuerySchema,
  registerPushTokenSchema,
  unregisterPushTokenSchema,
  type ListNotificationsQuery,
  type NotificationItem,
  type Paginated,
  type PushPlatformName,
  type PushTokenRecord,
  type RegisterPushTokenInput,
  type UnreadCountResponse,
  type UnregisterPushTokenInput,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthUser } from '../common/request.types';
import { NotificationsService } from './notifications.service';

export class ListNotificationsQueryDto implements ListNotificationsQuery {
  static readonly schema = listNotificationsQuerySchema;
  page!: number;
  pageSize!: number;
  unreadOnly!: boolean;
}

export class RegisterPushTokenDto implements RegisterPushTokenInput {
  static readonly schema = registerPushTokenSchema;
  token!: string;
  platform!: PushPlatformName;
}

export class UnregisterPushTokenDto implements UnregisterPushTokenInput {
  static readonly schema = unregisterPushTokenSchema;
  token!: string;
}

@ApiTags('notifications')
@ApiBearerAuth()
@Controller({ path: 'notifications', version: '1' })
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Audited({ action: 'notification.list', resourceType: 'notification' })
  @ApiOperation({ summary: 'Oturum sahibinin bildirimlerini sayfalı listeler' })
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListNotificationsQueryDto,
  ): Promise<Paginated<NotificationItem>> {
    return this.notifications.listMine(user.id, query);
  }

  @ApiOperation({ summary: 'Okunmamış bildirim sayısını döner' })
  @Get('unread-count')
  unreadCount(@CurrentUser() user: AuthUser): Promise<UnreadCountResponse> {
    return this.notifications.getUnreadCount(user.id);
  }

  @Audited({ action: 'notification.read', resourceType: 'notification' })
  @ApiOperation({ summary: 'Tekil bildirimi okundu olarak işaretler' })
  @Patch(':id/read')
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<NotificationItem> {
    return this.notifications.markRead(user.id, id);
  }

  @Audited({ action: 'notification.read_all', resourceType: 'notification' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Tüm okunmamış bildirimleri okundu işaretler' })
  @Post('read-all')
  markAllRead(@CurrentUser() user: AuthUser): Promise<UnreadCountResponse> {
    return this.notifications.markAllRead(user.id);
  }

  @Audited({ action: 'notification.push_token.register', resourceType: 'push_token' })
  @ApiOperation({ summary: 'expo-notifications cihaz push jetonunu kaydeder veya günceller' })
  @Post('push-token')
  registerPushToken(
    @CurrentUser() user: AuthUser,
    @Body() body: RegisterPushTokenDto,
  ): Promise<PushTokenRecord> {
    return this.notifications.registerPushToken(user.id, body);
  }

  @Audited({ action: 'notification.push_token.unregister', resourceType: 'push_token' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kayıtlı cihaz push jetonunu pasife alır' })
  @Delete('push-token')
  unregisterPushToken(
    @CurrentUser() user: AuthUser,
    @Body() body: UnregisterPushTokenDto,
  ): Promise<void> {
    return this.notifications.unregisterPushToken(user.id, body);
  }
}
