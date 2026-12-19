import type { INestApplication } from '@nestjs/common';
import type {
  ContentPostItem,
  Paginated,
  PushTokenRecord,
  SendSegmentedNotificationResponse,
  ToggleReactionResponse,
  TrackAnalyticsEventResponse,
  WhatsappDirectoryResponse,
} from '@optimed/shared';
import request from 'supertest';
import { MockWhatsappClient } from '../src/integrations/whatsapp/mock-whatsapp.client';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDatabase } from './helpers';

describe('Content Feed, Push Segmentation, WhatsApp & Consent-Gated Analytics (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await app.close();
  });

  const http = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  async function createAdminSession(phone = '05009110001') {
    const initial = await login(app, phone);
    await prisma.user.update({ where: { id: initial.userId }, data: { role: 'admin' } });
    const admin = await login(app, phone);
    return { ...admin, auth: { Authorization: `Bearer ${admin.accessToken}` } };
  }

  async function getConsentVersion(type: 'analytics' | 'marketing'): Promise<string> {
    const docsRes = await request(http()).get('/v1/consents/documents').expect(200);
    const doc = (docsRes.body as { type: string; version: string }[]).find((d) => d.type === type);
    if (!doc) throw new Error(`Missing consent document for ${type}`);
    return doc.version;
  }

  it('blocks non-admin users from /v1/admin/content/posts and /v1/admin/notifications/send-segment', async () => {
    const patient = await login(app, '05001110011');
    const auth = { Authorization: `Bearer ${patient.accessToken}` };

    await request(http()).get('/v1/admin/content/posts').set(auth).expect(403);
    await request(http())
      .post('/v1/admin/notifications/send-segment')
      .set(auth)
      .send({ title: 'Yetkisiz', body: 'Deneme' })
      .expect(403);
  });

  it('supports admin content lifecycle and patient vertical feed, category filter, like & bookmark toggles', async () => {
    const admin = await createAdminSession();
    const patient = await login(app, '05002220022');
    const patientAuth = { Authorization: `Bearer ${patient.accessToken}` };

    const cerkezkoy = await prisma.hospital.upsert({
      where: { code: 'cerkezkoy' },
      update: {},
      create: { code: 'cerkezkoy', name: 'Optimed Çerkezköy', district: 'Çerkezköy' },
    });

    // 1. Admin creates one draft post and one published post.
    const draftRes = await request(http())
      .post('/v1/admin/content/posts')
      .set(admin.auth)
      .send({
        category: 'beslenme',
        title: 'Taslak Beslenme Rehberi',
        body: 'Henüz yayınlanmadı.',
        status: 'draft',
      })
      .expect(201);
    const draftPost = draftRes.body as ContentPostItem;
    expect(draftPost.publishedAt).toBeNull();

    const pubRes = await request(http())
      .post('/v1/admin/content/posts')
      .set(admin.auth)
      .send({
        hospitalId: cerkezkoy.id,
        category: 'kardiyoloji',
        title: 'Kalp Sağlığı İçin Yürüyüş Önerileri',
        body: 'Haftada en az 150 dakika tempolu yürüyüş önerilir.',
        status: 'published',
      })
      .expect(201);
    const publishedPost = pubRes.body as ContentPostItem;
    expect(publishedPost.publishedAt).not.toBeNull();
    expect(publishedPost.hospitalCode).toBe('cerkezkoy');

    // 2. Patient sees ONLY the published post.
    const feedRes1 = await request(http()).get('/v1/content/posts').set(patientAuth).expect(200);
    const feed1 = feedRes1.body as Paginated<ContentPostItem>;
    expect(feed1.total).toBe(1);
    expect(feed1.items[0]?.id).toBe(publishedPost.id);

    // 3. Admin publishes the draft -> patient now sees 2 posts and can filter by category.
    await request(http())
      .patch(`/v1/admin/content/posts/${draftPost.id}`)
      .set(admin.auth)
      .send({ status: 'published' })
      .expect(200);

    const cardioFeedRes = await request(http())
      .get('/v1/content/posts?category=kardiyoloji')
      .set(patientAuth)
      .expect(200);
    const cardioFeed = cardioFeedRes.body as Paginated<ContentPostItem>;
    expect(cardioFeed.total).toBe(1);
    expect(cardioFeed.items[0]?.category).toBe('kardiyoloji');

    // 4. Like & bookmark toggles (idempotent).
    const likeRes = await request(http())
      .post(`/v1/content/posts/${publishedPost.id}/like`)
      .set(patientAuth)
      .expect(200);
    expect(likeRes.body as ToggleReactionResponse).toEqual({
      postId: publishedPost.id,
      active: true,
      count: 1,
    });

    const bookmarkRes = await request(http())
      .post(`/v1/content/posts/${publishedPost.id}/bookmark`)
      .set(patientAuth)
      .expect(200);
    expect(bookmarkRes.body as ToggleReactionResponse).toEqual({
      postId: publishedPost.id,
      active: true,
      count: 1,
    });

    // Saved-only filter returns the bookmarked post with viewer flags populated.
    const savedFeedRes = await request(http())
      .get('/v1/content/posts?savedOnly=true')
      .set(patientAuth)
      .expect(200);
    const savedFeed = savedFeedRes.body as Paginated<ContentPostItem>;
    expect(savedFeed.total).toBe(1);
    expect(savedFeed.items[0]?.likedByMe).toBe(true);
    expect(savedFeed.items[0]?.bookmarkedByMe).toBe(true);
    expect(savedFeed.items[0]?.likesCount).toBe(1);
    expect(savedFeed.items[0]?.bookmarksCount).toBe(1);

    // Unlike & unbookmark.
    const unlikeRes = await request(http())
      .delete(`/v1/content/posts/${publishedPost.id}/like`)
      .set(patientAuth)
      .expect(200);
    expect((unlikeRes.body as ToggleReactionResponse).count).toBe(0);

    await request(http())
      .delete(`/v1/content/posts/${publishedPost.id}/bookmark`)
      .set(patientAuth)
      .expect(200);

    // 5. Admin soft-deletes the post.
    await request(http())
      .delete(`/v1/admin/content/posts/${publishedPost.id}`)
      .set(admin.auth)
      .expect(204);

    await request(http()).get(`/v1/content/posts/${publishedPost.id}`).set(patientAuth).expect(404);
  });

  it('registers push tokens safely and enforces marketing consent on segmented push & WhatsApp broadcasts', async () => {
    const admin = await createAdminSession();
    const consentedUser = await login(app, '05003330033');
    const unconsentedUser = await login(app, '05004440044');

    const marketingVersion = await getConsentVersion('marketing');
    await request(http())
      .post('/v1/consents')
      .set('Authorization', `Bearer ${consentedUser.accessToken}`)
      .send({ type: 'marketing', version: marketingVersion, granted: true })
      .expect(201);

    // Both users register push tokens; raw token MUST NOT be echoed back.
    const rawToken1 = 'ExponentPushToken[consented_device_token_001]';
    const regRes = await request(http())
      .post('/v1/notifications/push-token')
      .set('Authorization', `Bearer ${consentedUser.accessToken}`)
      .send({ token: rawToken1, platform: 'ios' })
      .expect(201);

    const tokenRecord = regRes.body as PushTokenRecord & Record<string, unknown>;
    expect(tokenRecord.isActive).toBe(true);
    expect(tokenRecord.platform).toBe('ios');
    expect(tokenRecord.token).toBeUndefined();

    await request(http())
      .post('/v1/notifications/push-token')
      .set('Authorization', `Bearer ${unconsentedUser.accessToken}`)
      .send({ token: 'ExponentPushToken[unconsented_device_token_002]', platform: 'android' })
      .expect(201);

    // Segmented marketing push broadcast -> ONLY consentedUser receives it!
    const pushSegRes = await request(http())
      .post('/v1/admin/notifications/send-segment')
      .set(admin.auth)
      .send({
        channel: 'push',
        purpose: 'marketing',
        type: 'health_feed_digest',
        title: 'Yeni Sağlık Köşesi Yazıları',
        body: 'Kardiyoloji ve beslenme rehberlerimizi inceleyin.',
        segment: { onlyWithPushToken: true, locale: 'tr' },
      })
      .expect(200);

    expect(pushSegRes.body as SendSegmentedNotificationResponse).toEqual({
      enqueuedCount: 1,
      pushDeliveredCount: 1,
      whatsappDeliveredCount: 0,
    });

    const unconsentedList = await request(http())
      .get('/v1/notifications')
      .set('Authorization', `Bearer ${unconsentedUser.accessToken}`)
      .expect(200);
    expect((unconsentedList.body as Paginated<unknown>).total).toBe(0);

    // Segmented WhatsApp marketing broadcast -> triggers MockWhatsappClient without logging phones.
    const waClient = app.get(MockWhatsappClient);
    const beforeCount = waClient.getRedactedHistory().length;

    const waSegRes = await request(http())
      .post('/v1/admin/notifications/send-segment')
      .set(admin.auth)
      .send({
        channel: 'whatsapp',
        purpose: 'marketing',
        type: 'checkup_whatsapp_v1',
        title: 'Check-Up Bilgilendirme',
        body: 'Size özel check-up bilgilendirmesi.',
        segment: { locale: 'tr' },
      })
      .expect(200);

    expect(waSegRes.body as SendSegmentedNotificationResponse).toEqual({
      enqueuedCount: 1,
      pushDeliveredCount: 0,
      whatsappDeliveredCount: 1,
    });
    expect(waClient.getRedactedHistory().length).toBe(beforeCount + 1);

    // Unregister push token -> subsequent onlyWithPushToken broadcast delivers 0.
    await request(http())
      .delete('/v1/notifications/push-token')
      .set('Authorization', `Bearer ${consentedUser.accessToken}`)
      .send({ token: rawToken1 })
      .expect(204);

    const afterUnregRes = await request(http())
      .post('/v1/admin/notifications/send-segment')
      .set(admin.auth)
      .send({
        channel: 'push',
        purpose: 'marketing',
        title: 'İkinci Gönderim',
        body: 'Aktif push cihazı kalmadı.',
        segment: { onlyWithPushToken: true },
      })
      .expect(200);
    expect((afterUnregRes.body as SendSegmentedNotificationResponse).enqueuedCount).toBe(0);
  });

  it('serves WhatsApp unit routing wa.me links and enforces KVKK consent on analytics/marketing events', async () => {
    // Public WhatsApp directory endpoint
    const waDirRes = await request(http()).get('/v1/whatsapp/units?hospitalCode=corlu').expect(200);
    const waDir = waDirRes.body as WhatsappDirectoryResponse;
    expect(waDir.hospitalCode).toBe('corlu');
    expect(waDir.units).toHaveLength(6);
    expect(waDir.units[0]?.waMeUrl).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);

    const patient = await login(app, '05005550055');
    const auth = { Authorization: `Bearer ${patient.accessToken}` };

    // 1. Without analytics consent -> event is rejected cleanly (`accepted: false`).
    const blockedRes = await request(http())
      .post('/v1/analytics/events')
      .set(auth)
      .send({
        name: 'whatsapp_unit_open',
        properties: { unit: 'appointment', hospitalCode: 'corlu' },
      })
      .expect(200);
    expect(blockedRes.body as TrackAnalyticsEventResponse).toEqual({
      accepted: false,
      requiredConsent: 'analytics',
      reason: 'consent_missing',
    });

    // 2. Grant analytics consent -> event is recorded (`accepted: true`).
    const analyticsVersion = await getConsentVersion('analytics');
    await request(http())
      .post('/v1/consents')
      .set(auth)
      .send({ type: 'analytics', version: analyticsVersion, granted: true })
      .expect(201);

    const acceptedRes = await request(http())
      .post('/v1/analytics/events')
      .set(auth)
      .send({
        name: 'whatsapp_unit_open',
        properties: { unit: 'appointment', hospitalCode: 'corlu' },
      })
      .expect(200);
    expect(acceptedRes.body as TrackAnalyticsEventResponse).toEqual({
      accepted: true,
      requiredConsent: 'analytics',
      reason: 'recorded',
    });

    // Marketing event is STILL blocked because only `analytics` was granted, not `marketing`.
    const mktBlocked = await request(http())
      .post('/v1/analytics/events')
      .set(auth)
      .send({
        name: 'campaign_view',
        properties: { slug: 'ornek-check-up' },
      })
      .expect(200);
    expect((mktBlocked.body as TrackAnalyticsEventResponse).accepted).toBe(false);

    // 3. Withdraw analytics consent -> event is blocked again!
    await request(http())
      .post('/v1/consents')
      .set(auth)
      .send({ type: 'analytics', version: analyticsVersion, granted: false })
      .expect(201);

    const revokedRes = await request(http())
      .post('/v1/analytics/events')
      .set(auth)
      .send({
        name: 'content_like',
        properties: { category: 'kardiyoloji' },
      })
      .expect(200);
    expect((revokedRes.body as TrackAnalyticsEventResponse).accepted).toBe(false);

    // 4. PII in properties is rejected by validation pipe (400).
    await request(http())
      .post('/v1/analytics/events')
      .set(auth)
      .send({
        name: 'content_view',
        properties: { phone: '05005550055' },
      })
      .expect(400);
  });
});
