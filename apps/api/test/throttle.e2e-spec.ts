import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PrismaService as PrismaServiceType } from '../src/prisma/prisma.service';

describe('Rate limiting (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaServiceType;
  let reset: (prisma: PrismaServiceType) => Promise<void>;

  beforeAll(async () => {
    // ConfigModule validates env when AppModule is first imported, so enable throttling
    // BEFORE importing anything that pulls in AppModule.
    process.env.THROTTLE_ENABLED = 'true';
    const helpers = await import('./helpers');
    const { PrismaService } = await import('../src/prisma/prisma.service');
    reset = helpers.resetDatabase;
    app = await helpers.createTestApp();
    prisma = app.get(PrismaService);
    await reset(prisma);
  });

  afterAll(async () => {
    await reset(prisma);
    await app.close();
  });

  it('limits OTP requests per minute', async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < 3; i += 1) {
      await request(server).post('/v1/auth/otp/request').send({ phone: '05001234567' }).expect(200);
    }
    const res = await request(server)
      .post('/v1/auth/otp/request')
      .send({ phone: '05001234567' })
      .expect(429);
    expect((res.body as { error: { code: string } }).error.code).toBe('too_many_requests');
  });
});
