import { Inject, Injectable } from '@nestjs/common';
import {
  cmsSyncResponseSchema,
  marketingSummaryResponseSchema,
  trackAttributionResponseSchema,
  type CmsSyncResponse,
  type MarketingSummaryResponse,
  type TrackAttributionInput,
  type TrackAttributionResponse,
} from '@optimed/shared';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AD_ATTRIBUTION_PROVIDER,
  type AdAttributionProvider,
} from './ad-attribution.provider';
import { CMS_CONTENT_ADAPTER, type CmsContentAdapter } from './cms-content.adapter';

const ATTRIBUTION_ACTION = 'marketing.attribution';

@Injectable()
export class MarketingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(AD_ATTRIBUTION_PROVIDER) private readonly adProvider: AdAttributionProvider,
    @Inject(CMS_CONTENT_ADAPTER) private readonly cmsAdapter: CmsContentAdapter,
  ) {}

  async trackAttribution(
    userId: string,
    input: TrackAttributionInput,
    ip?: string,
  ): Promise<TrackAttributionResponse> {
    const activeConsent = await this.prisma.consent.findFirst({
      where: { userId, type: 'marketing', granted: true, revokedAt: null },
      select: { id: true },
    });

    if (!activeConsent) {
      return trackAttributionResponseSchema.parse({
        accepted: false,
        reason: 'consent_missing',
        forwardedToProvider: false,
        provider: this.adProvider.name,
      });
    }

    const occurredAt = new Date().toISOString();
    await this.audit.record({
      actorUserId: userId,
      action: ATTRIBUTION_ACTION,
      resourceType: 'marketing_attribution',
      ip,
      metadata: {
        eventName: input.eventName,
        channel: input.utm.channel,
        source: input.utm.source,
        campaign: input.utm.campaign ?? 'untagged',
        ...(input.campaignId ? { campaignId: input.campaignId } : {}),
      },
    });

    const forwarded = await this.adProvider.forward({
      eventName: input.eventName,
      channel: input.utm.channel,
      source: input.utm.source,
      campaign: input.utm.campaign,
      campaignId: input.campaignId,
      occurredAt,
    });

    return trackAttributionResponseSchema.parse({
      accepted: true,
      reason: 'recorded',
      forwardedToProvider: forwarded.forwarded,
      provider: this.adProvider.name,
    });
  }

  async getSummary(): Promise<MarketingSummaryResponse> {
    const rows = await this.prisma.auditLog.findMany({
      where: { action: ATTRIBUTION_ACTION },
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: { metadata: true },
    });

    const byChannel: Record<string, number> = {};
    const campaignCounts = new Map<string, number>();
    for (const row of rows) {
      const meta = row.metadata as Record<string, unknown> | null;
      const channel = typeof meta?.channel === 'string' ? meta.channel : 'direct';
      const campaign = typeof meta?.campaign === 'string' ? meta.campaign : 'untagged';
      byChannel[channel] = (byChannel[channel] ?? 0) + 1;
      campaignCounts.set(campaign, (campaignCounts.get(campaign) ?? 0) + 1);
    }

    const byCampaign = [...campaignCounts.entries()]
      .map(([campaign, count]) => ({ campaign, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return marketingSummaryResponseSchema.parse({
      totalEvents: rows.length,
      byChannel,
      byCampaign,
    });
  }

  async syncFromCms(): Promise<CmsSyncResponse> {
    const articles = await this.cmsAdapter.fetchPublishedArticles();
    let importedCount = 0;
    let skippedCount = 0;

    for (const article of articles) {
      const existing = await this.prisma.contentPost.findFirst({
        where: { title: article.title, deletedAt: null },
        select: { id: true },
      });
      if (existing) {
        skippedCount += 1;
        continue;
      }
      await this.prisma.contentPost.create({
        data: {
          title: article.title,
          body: article.body,
          category: article.category,
          imageUrl: article.imageUrl,
          // Always import as draft so medical/editorial reviewers approve before publishing.
          status: 'draft',
        },
      });
      importedCount += 1;
    }

    return cmsSyncResponseSchema.parse({
      source: 'optimed_cms',
      driver: this.cmsAdapter.name,
      importedCount,
      skippedCount,
      syncedAt: new Date().toISOString(),
      isMock: this.cmsAdapter.isMock,
    });
  }
}
