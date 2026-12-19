import type { INestApplication } from '@nestjs/common';
import {
  ERROR_CODES,
  type ImportOrganizationCsvResponse,
  type InitiatePaymentResponse,
  type OrderDetail,
  type OrganizationAggregateReport,
  type OrganizationItem,
} from '@optimed/shared';
import request from 'supertest';
import { MockPaymentProvider } from '../src/integrations/payment/mock-payment.provider';
import { HbysPaymentQueueService } from '../src/payments/hbys-payment-queue.service';
import type { PaymentOutcomeResponse } from '../src/payments/payments.controller';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, loginConsented, resetDatabase } from './helpers';

describe('Orders, Hosted 3D Secure Payments & HBYS Post-Payment Queue (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let hbysQueue: HbysPaymentQueueService;
  let mockProvider: MockPaymentProvider;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    hbysQueue = app.get(HbysPaymentQueueService);
    mockProvider = app.get(MockPaymentProvider);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await hbysQueue.waitForIdle();
    await resetDatabase(prisma);
    await app.close();
  });

  const http = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  async function createPatientSession(phone: string) {
    const session = await loginConsented(app, phone);
    const auth = { Authorization: `Bearer ${session.accessToken}` };
    const profileRes = await request(http())
      .put('/v1/patients/me')
      .set(auth)
      .send({ firstName: 'Ornek', lastName: 'Hasta', gender: 'unspecified' })
      .expect(200);
    return { ...session, auth, patientId: (profileRes.body as { id: string }).id };
  }

  async function createAdminSession(phone: string) {
    const first = await loginConsented(app, phone);
    await prisma.user.update({ where: { id: first.userId }, data: { role: 'admin' } });
    const session = await loginConsented(app, phone);
    return { ...session, auth: { Authorization: `Bearer ${session.accessToken}` } };
  }

  it('rejects any raw card/PAN/CVV fields on order creation and payment initiation (PCI strict guard)', async () => {
    const alice = await createPatientSession('05004440001');

    const orderRes = await request(http())
      .post('/v1/orders')
      .set(alice.auth)
      .send({
        channel: 'mobile_app',
        items: [
          { serviceCode: 'CHECKUP-1', title: 'Check-up Paketi', unitPrice: 3000, quantity: 1 },
        ],
      })
      .expect(201);
    const order = orderRes.body as OrderDetail;

    const badPayRes = await request(http())
      .post('/v1/payments/initiate')
      .set(alice.auth)
      .send({
        orderId: order.id,
        cardNumber: '4111111111111111',
        cvv: '123',
      })
      .expect(400);

    expect(badPayRes.body.error.code).toBe(ERROR_CODES.VALIDATION_FAILED);

    const paymentCount = await prisma.payment.count({ where: { orderId: order.id } });
    expect(paymentCount).toBe(0);
  });

  it('runs full idempotent order -> 3DS payment -> HBYS postPayment queue -> corporate report -> refund flow', async () => {
    const admin = await createAdminSession('05009110099');
    const alice = await createPatientSession('05004440002');
    const bob = await createPatientSession('05004440003');

    // 1. Setup a contracted organization with 15% discount and verify Alice.
    const orgRes = await request(http())
      .post('/v1/admin/organizations')
      .set(admin.auth)
      .send({
        code: 'cerkezkoy-teknopark',
        name: 'Çerkezköy Örnek Teknopark A.Ş.',
        defaultDiscountPercent: 15,
      })
      .expect(201);
    const org = orgRes.body as OrganizationItem;

    const importRes = await request(http())
      .post(`/v1/admin/organizations/${org.id}/members/import-csv`)
      .set(admin.auth)
      .send({ csvText: 'employee_ref\nEMP-9001\n' })
      .expect(200);
    const code = (importRes.body as ImportOrganizationCsvResponse).issuedCodes[0]!;

    await request(http())
      .post('/v1/organizations/verify')
      .set(alice.auth)
      .send({
        organizationCode: org.code,
        employeeRef: 'EMP-9001',
        verificationCode: code.verificationCode,
      })
      .expect(200);

    // 2. Create order idempotently (2000 TRY - 15% = 1700 TRY).
    const orderPayload = {
      channel: 'mobile_app',
      items: [
        { serviceCode: 'CHECKUP-STD', title: 'Standart Check-Up', unitPrice: 2000, quantity: 1 },
      ],
    };

    const firstOrderRes = await request(http())
      .post('/v1/orders')
      .set(alice.auth)
      .set('Idempotency-Key', 'order-idem-key-0001')
      .send(orderPayload)
      .expect(201);
    const order = firstOrderRes.body as OrderDetail;
    expect(order.subtotal).toBe(2000);
    expect(order.discountTotal).toBe(300);
    expect(order.total).toBe(1700);
    expect(order.organizationId).toBe(org.id);

    const replayOrderRes = await request(http())
      .post('/v1/orders')
      .set(alice.auth)
      .set('Idempotency-Key', 'order-idem-key-0001')
      .send(orderPayload)
      .expect(200);
    expect((replayOrderRes.body as OrderDetail).id).toBe(order.id);

    // IDOR prevention: Bob cannot read or pay Alice's order.
    await request(http()).get(`/v1/orders/${order.id}`).set(bob.auth).expect(404);
    await request(http())
      .post('/v1/payments/initiate')
      .set(bob.auth)
      .send({ orderId: order.id })
      .expect(404);

    // 3. Initiate payment idempotently.
    const initRes = await request(http())
      .post('/v1/payments/initiate')
      .set(alice.auth)
      .set('Idempotency-Key', 'payment-idem-key-0001')
      .send({ orderId: order.id })
      .expect(201);
    const initiated = initRes.body as InitiatePaymentResponse;
    expect(initiated.payment.status).toBe('requires_action');
    expect(initiated.payment.provider).toBe('mock');
    expect(initiated.payment.providerReference).toMatch(/^mock_pay_/);
    expect(initiated.threeDSecureToken).toMatch(/^mock_3ds_/);
    expect(initiated.threeDSecureUrl).toContain('mock-3ds.optimed.local');

    const replayInitRes = await request(http())
      .post('/v1/payments/initiate')
      .set(alice.auth)
      .set('Idempotency-Key', 'payment-idem-key-0001')
      .send({ orderId: order.id })
      .expect(200);
    expect((replayInitRes.body as InitiatePaymentResponse).payment.id).toBe(initiated.payment.id);

    // 4. Complete 3D Secure authentication -> marks Order paid, increments discount rule usage, enqueues HBYS postPayment.
    const callbackRes = await request(http())
      .post(`/v1/payments/${initiated.payment.id}/3ds-callback`)
      .set(alice.auth)
      .send({
        outcome: 'authenticated',
        threeDSecureToken: initiated.threeDSecureToken,
      })
      .expect(200);
    const completed = callbackRes.body as PaymentOutcomeResponse;
    expect(completed.payment.status).toBe('succeeded');
    expect(completed.payment.paidAt).not.toBeNull();
    expect(completed.order.status).toBe('paid');

    await hbysQueue.waitForIdle();
    const hbysJob = hbysQueue.getJob(initiated.payment.id);
    expect(hbysJob).not.toBeNull();
    expect(hbysJob?.status).toBe('succeeded');
    expect(hbysJob?.hbysReceiptId).toMatch(/^HBYS-TAH-/);

    // Corporate aggregate report reflects the paid order without exposing any PII.
    const reportRes = await request(http())
      .get(`/v1/admin/organizations/${org.id}/reports`)
      .set(admin.auth)
      .expect(200);
    const report = reportRes.body as OrganizationAggregateReport;
    expect(report.usage.paidOrdersCount).toBe(1);
    expect(report.usage.totalDiscountAmount).toBe(300);
    expect(report.usage.netPaidTotal).toBe(1700);

    // Double-paying a paid order is blocked with 409 ORDER_ALREADY_PAID.
    const doublePay = await request(http())
      .post('/v1/payments/initiate')
      .set(alice.auth)
      .send({ orderId: order.id })
      .expect(409);
    expect(doublePay.body.error.code).toBe(ERROR_CODES.ORDER_ALREADY_PAID);

    // 5. Refund the succeeded payment.
    const refundRes = await request(http())
      .post(`/v1/payments/${initiated.payment.id}/refund`)
      .set(alice.auth)
      .send({ reason: 'Randevu değişikliği nedeniyle iade talebi' })
      .expect(200);
    const refunded = refundRes.body as PaymentOutcomeResponse;
    expect(refunded.payment.status).toBe('refunded');
    expect(refunded.payment.refundedAt).not.toBeNull();
    expect(refunded.order.status).toBe('refunded');
  });

  it('validates HMAC webhook signatures and reconciles payment status via signed webhook', async () => {
    const alice = await createPatientSession('05004440004');

    const orderRes = await request(http())
      .post('/v1/orders')
      .set(alice.auth)
      .send({
        channel: 'mobile_app',
        items: [{ serviceCode: 'LAB-101', title: 'Vitamin Paneli', unitPrice: 950, quantity: 1 }],
      })
      .expect(201);
    const order = orderRes.body as OrderDetail;

    const initRes = await request(http())
      .post('/v1/payments/initiate')
      .set(alice.auth)
      .send({ orderId: order.id })
      .expect(201);
    const initiated = initRes.body as InitiatePaymentResponse;

    const webhookPayload = {
      eventId: 'evt_mock_10001',
      eventType: 'payment.succeeded' as const,
      providerReference: initiated.payment.providerReference!,
    };
    const canonicalJson = JSON.stringify(webhookPayload);

    // Invalid signature -> 401 WEBHOOK_SIGNATURE_INVALID
    const unsignedRes = await request(http())
      .post('/v1/payments/webhooks/mock')
      .set('x-payment-signature', '0'.repeat(64))
      .send(webhookPayload)
      .expect(401);
    expect(unsignedRes.body.error.code).toBe(ERROR_CODES.WEBHOOK_SIGNATURE_INVALID);

    // Valid HMAC signature -> 200 & reconciles order to paid + enqueues HBYS postPayment
    const validSignature = mockProvider.signWebhookPayload(canonicalJson);
    await request(http())
      .post('/v1/payments/webhooks/mock')
      .set('x-payment-signature', validSignature)
      .send(webhookPayload)
      .expect(200);

    await hbysQueue.waitForIdle();
    expect(hbysQueue.getJob(initiated.payment.id)?.status).toBe('succeeded');

    const fetchedOrderRes = await request(http())
      .get(`/v1/orders/${order.id}`)
      .set(alice.auth)
      .expect(200);
    expect((fetchedOrderRes.body as OrderDetail).status).toBe('paid');
  });
});
