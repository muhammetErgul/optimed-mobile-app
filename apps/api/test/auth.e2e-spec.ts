import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  FIXED_OTP,
  TEST_PHONE,
  TEST_PHONE_E164,
  createTestApp,
  login,
  resetDatabase,
} from './helpers';

interface ErrorBody {
  statusCode: number;
  error: { code: string; message: string; details?: { path: string; message: string }[] };
}

describe('Auth, patients, consents (e2e)', () => {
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

  describe('OTP', () => {
    it('sends a code and never returns it in the response', async () => {
      const res = await request(http())
        .post('/v1/auth/otp/request')
        .send({ phone: TEST_PHONE })
        .expect(200);
      expect(res.body).toEqual({ expiresInSeconds: 300 });
      expect(JSON.stringify(res.body)).not.toContain(FIXED_OTP);
      const stored = await prisma.otpCode.findMany();
      expect(stored).toHaveLength(1);
      // Only hashes are stored.
      expect(JSON.stringify(stored)).not.toContain(FIXED_OTP);
      expect(JSON.stringify(stored)).not.toContain(TEST_PHONE_E164);
    });

    it('verifies a correct code, creates the user and returns tokens', async () => {
      await request(http()).post('/v1/auth/otp/request').send({ phone: TEST_PHONE }).expect(200);
      const res = await request(http())
        .post('/v1/auth/otp/verify')
        .send({ phone: '0500 123 45 67', code: FIXED_OTP })
        .expect(200);
      const body = res.body as {
        accessToken: string;
        refreshToken: string;
        user: { isNewUser: boolean };
      };
      expect(body.accessToken).toBeTruthy();
      expect(body.refreshToken).toBeTruthy();
      expect(body.user.isNewUser).toBe(true);

      const user = await prisma.user.findUnique({ where: { phone: TEST_PHONE_E164 } });
      expect(user?.phoneVerifiedAt).not.toBeNull();

      const second = await login(app);
      expect(second.userId).toBe(user?.id);
    });

    it('rejects a wrong code with 401 otp_invalid', async () => {
      await request(http()).post('/v1/auth/otp/request').send({ phone: TEST_PHONE }).expect(200);
      const res = await request(http())
        .post('/v1/auth/otp/verify')
        .send({ phone: TEST_PHONE, code: '000000' })
        .expect(401);
      expect((res.body as ErrorBody).error.code).toBe('otp_invalid');
    });

    it('rejects verification when no code was requested', async () => {
      const res = await request(http())
        .post('/v1/auth/otp/verify')
        .send({ phone: TEST_PHONE, code: FIXED_OTP })
        .expect(401);
      expect((res.body as ErrorBody).error.code).toBe('otp_invalid');
    });

    it('rejects an expired code with otp_expired', async () => {
      await request(http()).post('/v1/auth/otp/request').send({ phone: TEST_PHONE }).expect(200);
      await prisma.otpCode.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      const res = await request(http())
        .post('/v1/auth/otp/verify')
        .send({ phone: TEST_PHONE, code: FIXED_OTP })
        .expect(401);
      expect((res.body as ErrorBody).error.code).toBe('otp_expired');
    });

    it('locks the code after too many wrong attempts, even with the right code', async () => {
      await request(http()).post('/v1/auth/otp/request').send({ phone: TEST_PHONE }).expect(200);
      for (let i = 0; i < 3; i += 1) {
        await request(http())
          .post('/v1/auth/otp/verify')
          .send({ phone: TEST_PHONE, code: '000000' })
          .expect(401);
      }
      const res = await request(http())
        .post('/v1/auth/otp/verify')
        .send({ phone: TEST_PHONE, code: FIXED_OTP })
        .expect(429);
      expect((res.body as ErrorBody).error.code).toBe('otp_attempts_exceeded');
    });

    it('does not allow a code to be used twice', async () => {
      await login(app);
      await request(http())
        .post('/v1/auth/otp/verify')
        .send({ phone: TEST_PHONE, code: FIXED_OTP })
        .expect(401);
    });

    it('returns a validation error without echoing the submitted value', async () => {
      const res = await request(http())
        .post('/v1/auth/otp/request')
        .send({ phone: '12345' })
        .expect(400);
      const body = res.body as ErrorBody;
      expect(body.error.code).toBe('validation_failed');
      expect(body.error.details?.[0]?.path).toBe('phone');
      expect(JSON.stringify(body)).not.toContain('12345');
    });
  });

  describe('Authorization', () => {
    it('rejects protected endpoints without a token', async () => {
      const res = await request(http()).get('/v1/patients/me').expect(401);
      expect((res.body as ErrorBody).error.code).toBe('unauthorized');
      await request(http()).get('/v1/consents').expect(401);
    });

    it('rejects a malformed or tampered token', async () => {
      await request(http())
        .get('/v1/patients/me')
        .set('Authorization', 'Bearer not.a.jwt')
        .expect(401);
      const { accessToken } = await login(app);
      await request(http())
        .get('/v1/patients/me')
        .set('Authorization', `Bearer ${accessToken}x`)
        .expect(401);
    });

    it('keeps /v1/health public', async () => {
      await request(http()).get('/v1/health').expect(200);
    });
  });

  describe('Refresh tokens', () => {
    it('rotates the refresh token and detects reuse of the old one', async () => {
      const session = await login(app);
      const first = await request(http())
        .post('/v1/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(200);
      const rotated = (first.body as { refreshToken: string; accessToken: string }).refreshToken;
      expect(rotated).not.toBe(session.refreshToken);

      const reuse = await request(http())
        .post('/v1/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(401);
      expect((reuse.body as ErrorBody).error.code).toBe('refresh_token_reused');

      // The whole family is revoked, including the freshly rotated token.
      await request(http()).post('/v1/auth/refresh').send({ refreshToken: rotated }).expect(401);
    });

    it('rejects an unknown refresh token', async () => {
      const res = await request(http())
        .post('/v1/auth/refresh')
        .send({ refreshToken: 'x'.repeat(64) })
        .expect(401);
      expect((res.body as ErrorBody).error.code).toBe('invalid_refresh_token');
    });

    it('logout revokes the session', async () => {
      const session = await login(app);
      await request(http())
        .post('/v1/auth/logout')
        .send({ refreshToken: session.refreshToken })
        .expect(204);
      await request(http())
        .post('/v1/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(401);
    });

    it('stores only a hash of the refresh token', async () => {
      const session = await login(app);
      const rows = await prisma.refreshToken.findMany();
      expect(JSON.stringify(rows)).not.toContain(session.refreshToken);
    });
  });

  describe('Patient profile + audit log', () => {
    it('returns 404 profile_not_found before the profile exists', async () => {
      const { accessToken } = await login(app);
      const res = await request(http())
        .get('/v1/patients/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
      expect((res.body as ErrorBody).error.code).toBe('profile_not_found');
    });

    it('creates the profile and writes audit entries without personal data', async () => {
      const { accessToken, userId } = await login(app);
      const auth = { Authorization: `Bearer ${accessToken}` };

      const put = await request(http())
        .put('/v1/patients/me')
        .set(auth)
        .send({
          firstName: 'Test',
          lastName: 'Kullanici',
          birthDate: '1990-05-20',
          gender: 'female',
        })
        .expect(200);
      expect(put.body).toMatchObject({
        firstName: 'Test',
        birthDate: '1990-05-20',
        gender: 'female',
      });
      await request(http()).get('/v1/patients/me').set(auth).expect(200);

      const logs = await prisma.auditLog.findMany({ orderBy: { id: 'asc' } });
      expect(logs.map((l) => l.action)).toEqual(['patient.profile.write', 'patient.profile.read']);
      expect(logs.every((l) => l.actorUserId === userId && l.patientId)).toBe(true);
      const serialized = JSON.stringify(logs, (_k, v: unknown) =>
        typeof v === 'bigint' ? v.toString() : v,
      );
      expect(serialized).not.toContain('Kullanici');
      expect(serialized).not.toContain(TEST_PHONE_E164);
    });

    it('audits failed access attempts too', async () => {
      const { accessToken } = await login(app);
      await request(http())
        .get('/v1/patients/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
      const logs = await prisma.auditLog.findMany();
      expect(logs).toHaveLength(1);
      expect(logs[0]?.metadata).toMatchObject({ outcome: 'failure', statusCode: 404 });
    });

    it('validates profile input', async () => {
      const { accessToken } = await login(app);
      const res = await request(http())
        .put('/v1/patients/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ firstName: '', lastName: 'X', birthDate: '20-05-1990' })
        .expect(400);
      const paths = (res.body as ErrorBody).error.details?.map((d) => d.path) ?? [];
      expect(paths).toEqual(expect.arrayContaining(['firstName', 'birthDate']));
    });
  });

  describe('Consents', () => {
    it('lists the current documents publicly', async () => {
      const res = await request(http()).get('/v1/consents/documents').expect(200);
      const types = (res.body as { type: string }[]).map((d) => d.type);
      expect(types).toEqual(
        expect.arrayContaining(['privacy_notice', 'explicit_consent', 'marketing', 'analytics']),
      );
    });

    it('records a versioned grant and a later withdrawal', async () => {
      const { accessToken } = await login(app);
      const auth = { Authorization: `Bearer ${accessToken}` };
      const docs = (await request(http()).get('/v1/consents/documents')).body as {
        type: string;
        version: string;
      }[];
      const marketing = docs.find((d) => d.type === 'marketing');
      expect(marketing).toBeDefined();

      await request(http())
        .post('/v1/consents')
        .set(auth)
        .send({ type: 'marketing', version: marketing?.version, granted: true })
        .expect(201);
      await request(http())
        .post('/v1/consents')
        .set(auth)
        .send({ type: 'marketing', version: marketing?.version, granted: false })
        .expect(201);

      const list = await request(http()).get('/v1/consents').set(auth).expect(200);
      expect(list.body).toHaveLength(1);
      expect((list.body as { granted: boolean }[])[0]?.granted).toBe(false);

      const all = await prisma.consent.findMany({ orderBy: { createdAt: 'asc' } });
      expect(all).toHaveLength(2);
      expect(all[0]?.revokedAt).not.toBeNull();
    });

    it('rejects an outdated consent version', async () => {
      const { accessToken } = await login(app);
      const res = await request(http())
        .post('/v1/consents')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ type: 'privacy_notice', version: 'old-version', granted: true })
        .expect(400);
      expect((res.body as ErrorBody).error.code).toBe('consent_version_mismatch');
    });
  });
});
