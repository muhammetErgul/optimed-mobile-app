import type { INestApplication } from '@nestjs/common';
import type {
  CampaignItem,
  Paginated,
  QueueCampaignNotificationResponse,
  QuoteResponse,
} from '@optimed/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDatabase } from './helpers';

describe('Campaigns, Discount Quote & Notification Queue (e2e)', () => {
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

  async function createAdminSession(phone = '05009000001') {
    const initial = await login(app, phone);
    await prisma.user.update({ where: { id: initial.userId }, data: { role: 'admin' } });
    // Re-login so the issued JWT carries `role: 'admin'`.
    const admin = await login(app, phone);
    return { ...admin, auth: { Authorization: `Bearer ${admin.accessToken}` } };
  }

  it('blocks non-admin users from /v1/admin/campaigns', async () => {
    const patient = await login(app, '05001112233');
    await request(http())
      .get('/v1/admin/campaigns')
      .set('Authorization', `Bearer ${patient.accessToken}`)
      .expect(403);
  });

  it('manages admin campaigns, computes cart quote, and enqueues notifications ONLY for marketing-consented users', async () => {
    const admin = await createAdminSession();
    const optedInPatient = await login(app, '05002223344');
    const optedOutPatient = await login(app, '05003334455');

    // Grant marketing consent ONLY to optedInPatient.
    const docsRes = await request(http()).get('/v1/consents/documents').expect(200);
    const marketingDoc = (docsRes.body as { type: string; version: string }[]).find(
      (d) => d.type === 'marketing',
    )!;
    await request(http())
      .post('/v1/consents')
      .set('Authorization', `Bearer ${optedInPatient.accessToken}`)
      .send({ type: 'marketing', version: marketingDoc.version, granted: true })
      .expect(201);

    // Admin creates two combinable campaigns: 15% mobile check-up + 100 TRY first-visit bonus.
    const checkupRes = await request(http())
      .post('/v1/admin/campaigns')
      .set(admin.auth)
      .send({
        slug: 'mobil-checkup-15',
        title: 'Mobil Uygulama Check-Up İndirimi',
        description: 'Mobil uygulamaya özel %15 indirim.',
        isActive: true,
        rules: [
          {
            effectType: 'percent',
            effectValue: 15,
            priority: 10,
            combinable: true,
            conditions: {
              requiresMobileApp: true,
              serviceCodes: ['CHK-STD'],
            },
          },
        ],
      })
      .expect(201);
    const checkupCampaign = checkupRes.body as CampaignItem;

    await request(http())
      .post('/v1/admin/campaigns')
      .set(admin.auth)
      .send({
        slug: 'ilk-randevu-100',
        title: 'İlk İşlem 100 TL Destek',
        isActive: true,
        rules: [
          {
            effectType: 'amount',
            effectValue: 100,
            priority: 5,
            combinable: true,
            conditions: { maxCompletedAppointments: 0 },
          },
        ],
      })
      .expect(201);

    // Patient lists visible active campaigns.
    const listRes = await request(http())
      .get('/v1/campaigns')
      .set('Authorization', `Bearer ${optedInPatient.accessToken}`)
      .expect(200);
    expect((listRes.body as Paginated<CampaignItem>).total).toBe(2);

    // Patient requests cart quote: 2000 TRY Check-Up -> 15% (-300 => 1700) + 100 TRY (-100 => 1600).
    const quoteRes = await request(http())
      .post('/v1/campaigns/quote')
      .set('Authorization', `Bearer ${optedInPatient.accessToken}`)
      .send({
        channel: 'mobile_app',
        items: [
          {
            serviceCode: 'CHK-STD',
            title: 'Standart Check-Up Paketi',
            departmentSlug: 'dahiliye',
            unitPrice: 2000,
            quantity: 1,
          },
        ],
      })
      .expect(200);
    const quote = quoteRes.body as QuoteResponse;
    expect(quote.subtotal).toBe(2000);
    expect(quote.discountTotal).toBe(400);
    expect(quote.total).toBe(1600);
    expect(quote.appliedDiscounts).toHaveLength(2);

    // Admin enqueues targeted campaign notifications -> ONLY optedInPatient (not optedOutPatient or admin) is enqueued!
    const notifyRes = await request(http())
      .post(`/v1/admin/campaigns/${checkupCampaign.id}/notify`)
      .set(admin.auth)
      .send({ channel: 'push' })
      .expect(200);
    expect((notifyRes.body as QueueCampaignNotificationResponse).enqueuedCount).toBe(1);

    const queuedRows = await prisma.notification.findMany();
    expect(queuedRows).toHaveLength(1);
    expect(queuedRows[0]?.userId).toBe(optedInPatient.userId);
    expect(queuedRows[0]?.userId).not.toBe(optedOutPatient.userId);
    expect(queuedRows[0]?.sentAt).toBeNull();

    // Dispatch queue marks due notifications as sent.
    const dispatchRes = await request(http())
      .post('/v1/admin/campaigns/notifications/dispatch')
      .set(admin.auth)
      .expect(200);
    expect((dispatchRes.body as { dispatchedCount: number }).dispatchedCount).toBe(1);

    const afterDispatch = await prisma.notification.findFirstOrThrow({
      where: { id: queuedRows[0]!.id },
    });
    expect(afterDispatch.sentAt).not.toBeNull();
  });
});
