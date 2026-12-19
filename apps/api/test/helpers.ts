import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { CONSENT_DOCUMENTS } from '@optimed/shared';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

export const TEST_PHONE = '05001234567';
export const TEST_PHONE_E164 = '+905001234567';
export const FIXED_OTP = '123456';

export interface Session {
  accessToken: string;
  refreshToken: string;
  userId: string;
}

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.auditLog.deleteMany();
  await prisma.contentPostLike.deleteMany();
  await prisma.contentPostBookmark.deleteMany();
  await prisma.contentPost.deleteMany();
  await prisma.pushToken.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.discountRule.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.result.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.aiSession.deleteMany();
  await prisma.patientRelation.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.consent.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();
  await prisma.otpCode.deleteMany();
}

export async function login(app: INestApplication, phone = TEST_PHONE): Promise<Session> {
  const server = app.getHttpServer();
  await request(server).post('/v1/auth/otp/request').send({ phone }).expect(200);
  const res = await request(server)
    .post('/v1/auth/otp/verify')
    .send({ phone, code: FIXED_OTP })
    .expect(200);
  const body = res.body as { accessToken: string; refreshToken: string; user: { id: string } };
  return { accessToken: body.accessToken, refreshToken: body.refreshToken, userId: body.user.id };
}

export async function grantHealthConsents(app: INestApplication, session: Session): Promise<void> {
  const server = app.getHttpServer();
  for (const type of ['privacy_notice', 'explicit_consent'] as const) {
    await request(server)
      .post('/v1/consents')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ type, version: CONSENT_DOCUMENTS[type].version, granted: true })
      .expect(201);
  }
}

/** Logs in and grants the consents required for health-data endpoints. */
export async function loginConsented(app: INestApplication, phone = TEST_PHONE): Promise<Session> {
  const session = await login(app, phone);
  await grantHealthConsents(app, session);
  return session;
}
