import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  requiredConsentForEvent,
  type TrackAnalyticsEventInput,
  type TrackAnalyticsEventResponse,
} from '@optimed/shared';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Records anonymized product/marketing engagement events ONLY when the user currently holds
   * a valid, non-revoked consent for the event's category (`analytics` or `marketing`).
   */
  async trackEvent(
    userId: string,
    input: TrackAnalyticsEventInput,
    ip?: string,
  ): Promise<TrackAnalyticsEventResponse> {
    const requiredConsent = requiredConsentForEvent(input.name);

    const activeConsent = await this.prisma.consent.findFirst({
      where: {
        userId,
        type: requiredConsent,
        granted: true,
        revokedAt: null,
      },
      select: { id: true },
    });

    if (!activeConsent) {
      return {
        accepted: false,
        requiredConsent,
        reason: 'consent_missing',
      };
    }

    await this.audit.record({
      actorUserId: userId,
      action: `analytics.${input.name}`,
      resourceType: 'analytics_event',
      ip,
      metadata: input.properties as Prisma.InputJsonObject,
    });

    return {
      accepted: true,
      requiredConsent,
      reason: 'recorded',
    };
  }
}
