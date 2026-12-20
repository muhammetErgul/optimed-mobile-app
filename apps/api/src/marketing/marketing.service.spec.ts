import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { MockAdAttributionProvider } from './ad-attribution.provider';
import { MockCmsContentAdapter } from './cms-content.adapter';
import { MarketingService } from './marketing.service';

const USER_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

describe('MarketingService', () => {
  it('blocks attribution recording and forwarding when marketing consent is missing', async () => {
    const prisma = {
      consent: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const audit = { record: jest.fn() };
    const adProvider = new MockAdAttributionProvider();
    const forwardSpy = jest.spyOn(adProvider, 'forward');
    const service = new MarketingService(
      prisma as unknown as PrismaService,
      audit as unknown as AuditService,
      adProvider,
      new MockCmsContentAdapter(),
    );

    const res = await service.trackAttribution(USER_ID, {
      eventName: 'campaign_click',
      utm: { channel: 'meta', source: 'instagram', campaign: 'checkup' },
    });

    expect(res).toEqual({
      accepted: false,
      reason: 'consent_missing',
      forwardedToProvider: false,
      provider: 'mock',
    });
    expect(audit.record).not.toHaveBeenCalled();
    expect(forwardSpy).not.toHaveBeenCalled();
  });

  it('aggregates channel/campaign summaries and imports CMS drafts idempotently', async () => {
    const existingTitles = new Set<string>();
    const prisma = {
      consent: { findFirst: jest.fn().mockResolvedValue({ id: 'c1' }) },
      auditLog: {
        findMany: jest.fn().mockResolvedValue([
          { metadata: { channel: 'google_ads', campaign: 'kardiyoloji' } },
          { metadata: { channel: 'google_ads', campaign: 'kardiyoloji' } },
          { metadata: { channel: 'meta', campaign: 'checkup' } },
        ]),
      },
      contentPost: {
        findFirst: jest.fn().mockImplementation(({ where }: { where: { title: string } }) =>
          Promise.resolve(existingTitles.has(where.title) ? { id: 'p1' } : null),
        ),
        create: jest.fn().mockImplementation(({ data }: { data: { title: string; status: string } }) => {
          existingTitles.add(data.title);
          expect(data.status).toBe('draft');
          return Promise.resolve({ id: 'new-post' });
        }),
      },
    };
    const audit = { record: jest.fn().mockResolvedValue(undefined) };
    const service = new MarketingService(
      prisma as unknown as PrismaService,
      audit as unknown as AuditService,
      new MockAdAttributionProvider(),
      new MockCmsContentAdapter(),
    );

    const summary = await service.getSummary();
    expect(summary.totalEvents).toBe(3);
    expect(summary.byChannel).toEqual({ google_ads: 2, meta: 1 });
    expect(summary.byCampaign[0]).toEqual({ campaign: 'kardiyoloji', count: 2 });

    const firstSync = await service.syncFromCms();
    expect(firstSync.importedCount).toBe(2);
    expect(firstSync.skippedCount).toBe(0);

    const secondSync = await service.syncFromCms();
    expect(secondSync.importedCount).toBe(0);
    expect(secondSync.skippedCount).toBe(2);
  });
});
