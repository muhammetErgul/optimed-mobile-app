import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { TrackAnalyticsEventResponse } from '@optimed/shared';
import { canDispatchAnalyticsEvent, dispatchAnalyticsEventWithClient } from './analyticsGate';

test('canDispatchAnalyticsEvent blocks tracking without explicit unrevoked consent', () => {
  assert.equal(canDispatchAnalyticsEvent(null, 'content_view'), false);
  assert.equal(canDispatchAnalyticsEvent([], 'content_view'), false);

  const requiredOnly = [
    { type: 'privacy_notice' as const, granted: true, revokedAt: null },
    { type: 'explicit_consent' as const, granted: true, revokedAt: null },
  ];
  assert.equal(canDispatchAnalyticsEvent(requiredOnly, 'content_view'), false);
  assert.equal(canDispatchAnalyticsEvent(requiredOnly, 'campaign_view'), false);

  const partial = [
    ...requiredOnly,
    { type: 'analytics' as const, granted: true, revokedAt: null },
    { type: 'marketing' as const, granted: true, revokedAt: '2026-12-10T00:00:00.000Z' },
  ];
  assert.equal(canDispatchAnalyticsEvent(partial, 'whatsapp_unit_open'), true);
  assert.equal(canDispatchAnalyticsEvent(partial, 'campaign_view'), false);
});

test('dispatchAnalyticsEventWithClient makes zero HTTP calls when consent is missing or payload has PII', async () => {
  let networkCalls = 0;
  const fakeClient = {
    post: async <T>(): Promise<T> => {
      networkCalls += 1;
      const res: TrackAnalyticsEventResponse = {
        accepted: true,
        requiredConsent: 'analytics',
        reason: 'recorded',
      };
      return res as unknown as T;
    },
  };

  const noConsentResult = await dispatchAnalyticsEventWithClient(
    fakeClient,
    [],
    'whatsapp_unit_open',
    { unit: 'appointment' },
  );
  assert.equal(noConsentResult.accepted, false);
  assert.equal(networkCalls, 0);

  const withAnalytics = [{ type: 'analytics' as const, granted: true, revokedAt: null }];

  const piiBlocked = await dispatchAnalyticsEventWithClient(
    fakeClient,
    withAnalytics,
    'content_view',
    { phone: '05001112233' },
  );
  assert.equal(piiBlocked.accepted, false);
  assert.equal(networkCalls, 0);

  const cleanAllowed = await dispatchAnalyticsEventWithClient(
    fakeClient,
    withAnalytics,
    'whatsapp_unit_open',
    { unit: 'results', hospitalCode: 'cerkezkoy' },
  );
  assert.equal(cleanAllowed.accepted, true);
  assert.equal(networkCalls, 1);
});
