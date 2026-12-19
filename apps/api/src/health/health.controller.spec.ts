import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { PrismaService } from '../prisma/prisma.service';
import { healthResponseSchema } from '@optimed/shared';

async function createApp(queryRaw: jest.Mock): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    controllers: [HealthController],
    providers: [HealthService, { provide: PrismaService, useValue: { $queryRaw: queryRaw } }],
  }).compile();
  const app = moduleRef.createNestApplication();
  app.enableVersioning({ type: VersioningType.URI });
  await app.init();
  return app;
}

describe('GET /v1/health', () => {
  let app: INestApplication;

  afterEach(async () => {
    await app.close();
  });

  it('returns 200 when the database responds', async () => {
    app = await createApp(jest.fn().mockResolvedValue([{ '?column?': 1 }]));
    const res = await request(app.getHttpServer()).get('/v1/health').expect(200);
    expect(healthResponseSchema.parse(res.body)).toMatchObject({ status: 'ok', database: 'ok' });
  });

  it('returns 503 when the database is unreachable', async () => {
    app = await createApp(jest.fn().mockRejectedValue(new Error('connection refused')));
    const res = await request(app.getHttpServer()).get('/v1/health').expect(503);
    expect(healthResponseSchema.parse(res.body)).toMatchObject({
      status: 'error',
      database: 'error',
    });
  });
});
