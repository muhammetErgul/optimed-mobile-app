import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  cmsSyncResponseSchema,
  marketingSummaryResponseSchema,
  trackAttributionSchema,
} from './marketing';

test('marketing schemas validate UTM attribution, summary, and CMS sync responses', () => {
  assert.equal(
    trackAttributionSchema.safeParse({
      eventName: 'appointment_booked',
      utm: {
        channel: 'google_ads',
        source: 'google',
        medium: 'cpc',
        campaign: 'kardiyoloji-corlu',
      },
    }).success,
    true,
  );
  assert.equal(
    trackAttributionSchema.safeParse({
      eventName: 'appointment_booked',
      utm: { channel: 'tiktok', source: 'x' },
    }).success,
    false,
  );
  assert.equal(
    marketingSummaryResponseSchema.safeParse({
      totalEvents: 4,
      byChannel: { google_ads: 3, meta: 1 },
      byCampaign: [{ campaign: 'checkup-2026', count: 2 }],
    }).success,
    true,
  );
  assert.equal(
    cmsSyncResponseSchema.safeParse({
      source: 'optimed_cms',
      driver: 'mock',
      importedCount: 2,
      skippedCount: 0,
      syncedAt: '2026-12-19T22:00:00.000Z',
      isMock: true,
    }).success,
    true,
  );
});
