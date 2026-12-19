import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildWaMeUrl,
  createContentPostSchema,
  hasActiveOptionalConsent,
  listContentPostsQuerySchema,
  registerPushTokenSchema,
  requiredConsentForEvent,
  sanitizeWhatsappPhoneDigits,
  sendSegmentedNotificationSchema,
  trackAnalyticsEventSchema,
  updateContentPostSchema,
} from './index';

describe('Prompt 11 shared engagement schemas', () => {
  it('validates content post creation, update, and list query coercion', () => {
    const created = createContentPostSchema.parse({
      category: 'kardiyoloji',
      title: '  Kalp Sağlığı İçin 5 Günlük Alışkanlık  ',
      body: 'Düzenli yürüyüş ve tuz kontrolü kalp-damar sağlığını destekler.',
    });
    assert.equal(created.status, 'draft');
    assert.equal(created.title, 'Kalp Sağlığı İçin 5 Günlük Alışkanlık');

    assert.equal(updateContentPostSchema.safeParse({}).success, false);

    const query = listContentPostsQuerySchema.parse({
      page: '2',
      pageSize: '10',
      category: 'beslenme',
      savedOnly: 'true',
    });
    assert.equal(query.page, 2);
    assert.equal(query.pageSize, 10);
    assert.equal(query.savedOnly, true);
  });

  it('normalizes WhatsApp contact numbers and builds official wa.me links', () => {
    assert.equal(sanitizeWhatsappPhoneDigits('+90 (850) 000 08 99'), '908500000899');
    assert.equal(sanitizeWhatsappPhoneDigits('0532 000 11 22'), '905320001122');
    assert.throws(() => sanitizeWhatsappPhoneDigits('12345'));

    const url = buildWaMeUrl(
      '+90 850 000 08 99',
      'Merhaba, randevu birimi ile görüşmek istiyorum.',
    );
    assert.equal(
      url,
      'https://wa.me/908500000899?text=Merhaba%2C%20randevu%20birimi%20ile%20g%C3%B6r%C3%BC%C5%9Fmek%20istiyorum.',
    );
  });

  it('validates push token registration and segmented broadcast payloads', () => {
    const token = registerPushTokenSchema.parse({
      token: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]',
      platform: 'ios',
    });
    assert.equal(token.platform, 'ios');

    const broadcast = sendSegmentedNotificationSchema.parse({
      title: 'Check-Up Haftası Başladı',
      body: 'Çerkezköy ve Çorlu şubelerimizde check-up bilgilendirmesi.',
      segment: { locale: 'tr', onlyWithPushToken: true },
    });
    assert.equal(broadcast.purpose, 'marketing');
    assert.equal(broadcast.channel, 'push');
    assert.equal(broadcast.segment.onlyWithPushToken, true);
  });

  it('maps analytics/marketing events to KVKK consent and rejects PII keys/values', () => {
    assert.equal(requiredConsentForEvent('content_like'), 'analytics');
    assert.equal(requiredConsentForEvent('whatsapp_unit_open'), 'analytics');
    assert.equal(requiredConsentForEvent('campaign_view'), 'marketing');

    const activeConsents = [
      { type: 'analytics' as const, granted: true, revokedAt: null },
      { type: 'marketing' as const, granted: true, revokedAt: '2026-12-01T00:00:00.000Z' },
    ];
    assert.equal(hasActiveOptionalConsent(activeConsents, 'analytics'), true);
    assert.equal(hasActiveOptionalConsent(activeConsents, 'marketing'), false);

    const validEvent = trackAnalyticsEventSchema.safeParse({
      name: 'whatsapp_unit_open',
      properties: { unit: 'appointment', hospitalCode: 'cerkezkoy' },
    });
    assert.equal(validEvent.success, true);

    const piiKeyEvent = trackAnalyticsEventSchema.safeParse({
      name: 'content_view',
      properties: { phone: 'merhaba' },
    });
    assert.equal(piiKeyEvent.success, false);

    const piiDigitsEvent = trackAnalyticsEventSchema.safeParse({
      name: 'content_view',
      properties: { note: '12345678901' },
    });
    assert.equal(piiDigitsEvent.success, false);
  });
});
