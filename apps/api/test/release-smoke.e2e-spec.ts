import type { INestApplication } from '@nestjs/common';
import type {
  AppointmentItem,
  DeleteAccountResponse,
  DepartmentItem,
  DigitalTriageResponse,
  DoctorItem,
  HospitalItem,
  InitiatePaymentResponse,
  OrderDetail,
  Paginated,
  ResultExplanationResponse,
  ResultSummary,
  SlotsResponse,
  TokenResponse,
} from '@optimed/shared';
import request from 'supertest';
import type { PaymentOutcomeResponse } from '../src/payments/payments.controller';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, FIXED_OTP, grantHealthConsents, resetDatabase } from './helpers';

function nextWeekdayIsoDate(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 3);
  if (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

describe('Release smoke test (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await app.close();
  });

  const http = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  it('runs the full critical patient journey through account deletion', async () => {
    // 1. Health check & public catalog
    await request(http()).get('/v1/health').expect(200);
    const hospitalsRes = await request(http()).get('/v1/hospitals').expect(200);
    const hospital = (hospitalsRes.body as Paginated<HospitalItem>).items[0]!;
    const departmentsRes = await request(http())
      .get('/v1/departments')
      .query({ hospitalId: hospital.id })
      .expect(200);
    const department = (departmentsRes.body as Paginated<DepartmentItem>).items[0]!;
    const doctorsRes = await request(http())
      .get('/v1/doctors')
      .query({ hospitalId: hospital.id, departmentId: department.id })
      .expect(200);
    const doctor = (doctorsRes.body as Paginated<DoctorItem>).items[0]!;

    // 2. OTP sign-in & refresh rotation
    const phone = '05008887766';
    await request(http()).post('/v1/auth/otp/request').send({ phone }).expect(200);
    const loginRes = await request(http())
      .post('/v1/auth/otp/verify')
      .send({ phone, code: FIXED_OTP })
      .expect(200);
    const loginTokens = loginRes.body as TokenResponse;

    const refreshRes = await request(http())
      .post('/v1/auth/refresh')
      .send({ refreshToken: loginTokens.refreshToken })
      .expect(200);
    const session = refreshRes.body as TokenResponse;
    const auth = { Authorization: `Bearer ${session.accessToken}` };

    // 3. Consent gate blocks health endpoints until both required consents are granted
    const blockedRes = await request(http()).get('/v1/results').set(auth).expect(403);
    expect((blockedRes.body as { error: { code: string } }).error.code).toBe('consent_required');

    await grantHealthConsents(app, {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      userId: session.user.id,
    });

    // 4. Profile upsert
    await request(http())
      .put('/v1/patients/me')
      .set(auth)
      .send({ firstName: 'Duman', lastName: 'Testi', email: 'smoke@example.com', gender: 'unspecified' })
      .expect(200);

    // 5. Appointment booking + digital triage -> HBYS doctor note
    const date = nextWeekdayIsoDate();
    const slotsRes = await request(http())
      .get('/v1/appointments/slots')
      .set(auth)
      .query({ doctorId: doctor.id, date })
      .expect(200);
    const freeSlot = (slotsRes.body as SlotsResponse).slots.find((slot) => slot.available)!;

    const apptRes = await request(http())
      .post('/v1/appointments')
      .set(auth)
      .send({
        hospitalId: hospital.id,
        departmentId: department.id,
        doctorId: doctor.id,
        startsAt: freeSlot.startsAt,
      })
      .expect(201);
    const appointment = apptRes.body as AppointmentItem;

    const triageRes = await request(http())
      .post('/v1/ai/triage')
      .set(auth)
      .send({
        appointmentId: appointment.id,
        locale: 'tr',
        chiefComplaint: 'Genel kontrol öncesi not',
        severity: 'mild',
      })
      .expect(201);
    const triage = triageRes.body as DigitalTriageResponse;
    expect(triage.sentToHbys).toBe(true);
    expect(triage.hbysNoteId).toMatch(/^HBYS-NOT-/);

    // 6. Results list + AI explanation + prescriptions list
    const resultsRes = await request(http()).get('/v1/results').set(auth).expect(200);
    const lab = (resultsRes.body as Paginated<ResultSummary>).items.find(
      (item) => item.type === 'laboratory' && item.status === 'ready',
    )!;
    const explainRes = await request(http())
      .post('/v1/ai/results/explain')
      .set(auth)
      .send({ resultId: lab.id, locale: 'tr' })
      .expect(201);
    expect((explainRes.body as ResultExplanationResponse).highlights.length).toBeGreaterThan(0);
    await request(http()).get('/v1/prescriptions').set(auth).expect(200);

    // 7. Order -> payment initiation -> mock 3DS -> verify
    const orderRes = await request(http())
      .post('/v1/orders')
      .set(auth)
      .set('Idempotency-Key', 'smoke-order-0001')
      .send({
        channel: 'mobile_app',
        items: [{ serviceCode: 'CHECKUP-STD', title: 'Standart Check-Up', unitPrice: 1000, quantity: 1 }],
      })
      .expect(201);
    const order = orderRes.body as OrderDetail;

    const initRes = await request(http())
      .post('/v1/payments/initiate')
      .set(auth)
      .set('Idempotency-Key', 'smoke-pay-0001')
      .send({ orderId: order.id })
      .expect(201);
    const initiated = initRes.body as InitiatePaymentResponse;

    const callbackRes = await request(http())
      .post(`/v1/payments/${initiated.payment.id}/3ds-callback`)
      .set(auth)
      .send({ outcome: 'authenticated', threeDSecureToken: initiated.threeDSecureToken })
      .expect(200);
    expect((callbackRes.body as PaymentOutcomeResponse).order.status).toBe('paid');

    // 8. Account deletion revokes access immediately, scrubs patient PII, and blocks re-login
    const deleteRes = await request(http())
      .delete('/v1/auth/account')
      .set(auth)
      .send({ reason: 'Smoke test tamamlandı.' })
      .expect(200);
    const deleted = deleteRes.body as DeleteAccountResponse;
    expect(deleted.retainedForLegalAudit).toBe(true);
    expect(deleted.deletedAt).toBeTruthy();

    // Old access token & refresh token are rejected immediately
    await request(http()).get('/v1/patients/me').set(auth).expect(401);
    await request(http())
      .post('/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken })
      .expect(401);

    // Re-login attempt is rejected as disabled
    await request(http()).post('/v1/auth/otp/request').send({ phone }).expect(200);
    const reloginRes = await request(http())
      .post('/v1/auth/otp/verify')
      .send({ phone, code: FIXED_OTP })
      .expect(403);
    expect((reloginRes.body as { error: { code: string } }).error.code).toBe('account_disabled');

    // Patient direct identifiers are scrubbed in the database
    const scrubbedPatient = await prisma.patient.findFirstOrThrow({
      where: { userId: session.user.id },
    });
    expect(scrubbedPatient.deletedAt).not.toBeNull();
    expect(scrubbedPatient.email).toBeNull();
    expect(scrubbedPatient.firstName).toBe('Silinmiş');
    expect(scrubbedPatient.lastName).toBe('Kullanıcı');
  });
});
