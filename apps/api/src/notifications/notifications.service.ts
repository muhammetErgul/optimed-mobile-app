import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Notification, Prisma, PushToken } from '@prisma/client';
import {
  ERROR_CODES,
  type ListNotificationsQuery,
  type NotificationItem,
  type Paginated,
  type PushTokenRecord,
  type RegisterPushTokenInput,
  type SendSegmentedNotificationInput,
  type SendSegmentedNotificationResponse,
  type UnreadCountResponse,
  type UnregisterPushTokenInput,
} from '@optimed/shared';
import { z } from 'zod';
import { WHATSAPP_CLIENT, type WhatsappClient } from '../integrations/whatsapp/whatsapp.client';
import { PrismaService } from '../prisma/prisma.service';

const notificationDataSchema = z
  .object({
    resultId: z.string().uuid().optional(),
  })
  .passthrough();

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(WHATSAPP_CLIENT) private readonly whatsapp: WhatsappClient,
  ) {}

  async listMine(
    userId: string,
    query: ListNotificationsQuery,
  ): Promise<Paginated<NotificationItem>> {
    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(query.unreadOnly ? { readAt: null } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      items: rows.map((row) => this.toItem(row)),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async getUnreadCount(userId: string): Promise<UnreadCountResponse> {
    const unreadCount = await this.prisma.notification.count({
      where: { userId, readAt: null },
    });
    return { unreadCount };
  }

  async markRead(userId: string, notificationId: string): Promise<NotificationItem> {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Bildirim bulunamadı.',
      });
    }

    if (existing.readAt) {
      return this.toItem(existing);
    }

    const updated = await this.prisma.notification.update({
      where: { id: existing.id },
      data: { readAt: new Date() },
    });
    return this.toItem(updated);
  }

  async markAllRead(userId: string): Promise<UnreadCountResponse> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { unreadCount: 0 };
  }

  /**
   * Registers or refreshes an `expo-notifications` device push token for the signed-in user.
   * Never echoes or logs the raw token string.
   */
  async registerPushToken(userId: string, input: RegisterPushTokenInput): Promise<PushTokenRecord> {
    const now = new Date();
    const row = await this.prisma.pushToken.upsert({
      where: { token: input.token },
      update: {
        userId,
        platform: input.platform,
        isActive: true,
        lastSeenAt: now,
      },
      create: {
        userId,
        token: input.token,
        platform: input.platform,
        isActive: true,
        lastSeenAt: now,
      },
    });
    return this.toPushTokenRecord(row);
  }

  async unregisterPushToken(userId: string, input: UnregisterPushTokenInput): Promise<void> {
    await this.prisma.pushToken.updateMany({
      where: { userId, token: input.token },
      data: { isActive: false },
    });
  }

  /**
   * Enqueues and dispatches segment-based notifications.
   * KVKK rule: when `purpose === 'marketing'`, strictly restricts recipients to active users
   * holding a currently granted, non-revoked `marketing` consent.
   */
  async sendSegmented(
    input: SendSegmentedNotificationInput,
  ): Promise<SendSegmentedNotificationResponse> {
    const { segment } = input;
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(input.purpose === 'marketing'
        ? {
            consents: {
              some: {
                type: 'marketing',
                granted: true,
                revokedAt: null,
              },
            },
          }
        : {}),
      ...(segment.locale ? { locale: segment.locale } : {}),
      ...(segment.onlyWithPushToken ? { pushTokens: { some: { isActive: true } } } : {}),
      ...(segment.organizationId
        ? {
            organizationMemberships: {
              some: { organizationId: segment.organizationId, status: 'verified' },
            },
          }
        : {}),
      ...(segment.onlyWithCompletedAppointments || segment.hospitalId
        ? {
            patient: {
              deletedAt: null,
              appointments: {
                some: {
                  deletedAt: null,
                  ...(segment.onlyWithCompletedAppointments ? { status: 'completed' } : {}),
                  ...(segment.hospitalId ? { hospitalId: segment.hospitalId } : {}),
                },
              },
            },
          }
        : {}),
    };

    const recipients = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        phone: true,
        locale: true,
        pushTokens: {
          where: { isActive: true },
          select: { id: true },
        },
      },
    });

    if (recipients.length === 0) {
      return {
        enqueuedCount: 0,
        pushDeliveredCount: 0,
        whatsappDeliveredCount: 0,
      };
    }

    const now = new Date();
    const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : now;
    const dispatchImmediately = scheduledAt.getTime() <= now.getTime();

    const created = await this.prisma.notification.createMany({
      data: recipients.map((recipient) => ({
        userId: recipient.id,
        channel: input.channel,
        type: input.type,
        title: input.title,
        body: input.body,
        data: { purpose: input.purpose, segment },
        scheduledAt,
        sentAt: dispatchImmediately ? now : null,
      })),
    });

    let pushDeliveredCount = 0;
    let whatsappDeliveredCount = 0;

    if (dispatchImmediately) {
      if (input.channel === 'push') {
        pushDeliveredCount = recipients.reduce((acc, r) => acc + r.pushTokens.length, 0);
      } else if (input.channel === 'whatsapp') {
        for (const recipient of recipients) {
          await this.whatsapp.sendTemplateMessage({
            recipientPhone: recipient.phone,
            templateName: input.type,
            locale: recipient.locale,
            parameters: [input.title],
          });
          whatsappDeliveredCount += 1;
        }
      }
    }

    return {
      enqueuedCount: created.count,
      pushDeliveredCount,
      whatsappDeliveredCount,
    };
  }

  private toPushTokenRecord(row: PushToken): PushTokenRecord {
    return {
      id: row.id,
      platform: row.platform,
      isActive: row.isActive,
      lastSeenAt: row.lastSeenAt.toISOString(),
    };
  }

  private toItem(row: Notification): NotificationItem {
    const parsedData = notificationDataSchema.safeParse(row.data ?? {});
    const resultId = parsedData.success ? (parsedData.data.resultId ?? null) : null;

    return {
      id: row.id,
      channel: row.channel,
      type: row.type,
      title: row.title,
      body: row.body,
      resultId,
      createdAt: row.createdAt.toISOString(),
      readAt: row.readAt ? row.readAt.toISOString() : null,
    };
  }
}
