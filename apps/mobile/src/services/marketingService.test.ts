import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ApiClient } from './apiClient';
import { dispatchAttributionWithClient, parseUtmFromUrl } from './marketingGate';

test('parseUtmFromUrl maps Google Ads, Meta, and generic UTM parameters', () => {
  const google = parseUtmFromUrl(
    'https://optimed.com.tr/randevu?utm_source=google&utm_medium=cpc&utm_campaign=corlu-kardiyo&gclid=abc123',
  );
  assert.deepEqual(google, {
    channel: 'google_ads',
    source: 'google',
    medium: 'cpc',
    campaign: 'corlu-kardiyo',
    clickId: 'abc123',
  });

  const meta = parseUtmFromUrl('https://optimed.com.tr/?fbclid=meta999');
  assert.equal(meta?.channel, 'meta');
  assert.equal(meta?.clickId, 'meta999');

  assert.equal(parseUtmFromUrl('https://optimed.com.tr/'), null);
});

test('dispatchAttributionWithClient never posts without active marketing consent', async () => {
  let called = false;
  const stubClient: Pick<ApiClient, 'post'> = {
    post: () => {
      called = true;
      return Promise.reject(new Error('should not be called'));
    },
  };
  const result = await dispatchAttributionWithClient(stubClient, [], {
    eventName: 'campaign_click',
    utm: { channel: 'meta', source: 'instagram' },
  });
  assert.equal(called, false);
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'consent_missing');
});
