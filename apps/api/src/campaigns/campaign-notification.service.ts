import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type QueueCampaignNotificationInput,
  type QueueCampaignNotificationResponse,
} from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CampaignNotificationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Enqueues targeted campaign notifications into `notifications`.
   * KVKK compliance (SKILL.md §8): strictly restricts recipients to active users who hold
   * a currently granted, non-revoked `marketing` consent.
   */
  async enqueueForCampaign(
    campaignId: string,
    input: QueueCampaignNotificationInput,
  ): Promise<QueueCampaignNotificationResponse> {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: campaignId, deletedAt: null },
    });
    if (!campaign) {
      throw new NotFoundException({
        code: ERROR_CODES.CAMPAIGN_NOT_FOUND,
        message: 'Kampanya bulunamadı.',
      });
    }

    const effectiveOrgId = input.organizationId ?? campaign.organizationId ?? undefined;
    const effectiveHospitalId = input.hospitalId ?? campaign.hospitalId ?? undefined;

    const userWhere: Prisma.UserWhereInput = {
      deletedAt: null,
      consents: {
        some: {
          type: 'marketing',
          granted: true,
          revokedAt: null,
        },
      },
      ...(effectiveOrgId
        ? {
            organizationMemberships: {
              some: { organizationId: effectiveOrgId, status: 'verified' },
            },
          }
        : {}),
      ...(input.onlyWithCompletedAppointments || effectiveHospitalId
        ? {
            patient: {
              deletedAt: null,
              ...(input.onlyWithCompletedAppointments
                ? {
                    appointments: {
                      some: {
                        status: 'completed',
                        deletedAt: null,
                        ...(effectiveHospitalId ? { hospitalId: effectiveHospitalId } : {}),
                      },
                    },
                  }
                : {}),
            },
          }
        : {}),
    };

    const recipients = await this.prisma.user.findMany({
      where: userWhere,
      select: { id: true },
    });

    if (recipients.length === 0) {
      return { campaignId: campaign.id, enqueuedCount: 0 };
    }

    const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : new Date();
    const title = input.title ?? campaign.title;
    const body =
      input.body ??
      campaign.description ??
      `${campaign.title} kampanyamız başladı. Detaylar için uygulamayı inceleyin.`;

    const created = await this.prisma.notification.createMany({
      data: recipients.map((user) => ({
        userId: user.id,
        channel: input.channel,
        type: 'campaign',
        title,
        body,
        data: { campaignId: campaign.id, slug: campaign.slug },
        scheduledAt,
        sentAt: null,
      })),
    });

    return { campaignId: campaign.id, enqueuedCount: created.count };
  }

  /** Processes due queued notifications (`sent_at IS NULL AND scheduled_at <= now`). */
  async dispatchDue(limit = 100): Promise<{ dispatchedCount: number }> {
    const now = new Date();
    const due = await this.prisma.notification.findMany({
      where: {
        sentAt: null,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
      },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    if (due.length === 0) {
      return { dispatchedCount: 0 };
    }

    const updated = await this.prisma.notification.updateMany({
      where: { id: { in: due.map((row) => row.id) }, sentAt: null },
      data: { sentAt: now },
    });
    return { dispatchedCount: updated.count };
  }
}
