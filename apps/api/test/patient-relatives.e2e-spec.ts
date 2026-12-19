import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDatabase } from './helpers';

describe('Patient relative access (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => resetDatabase(prisma));

  afterAll(async () => {
    await resetDatabase(prisma);
    await app.close();
  });

  const http = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  async function loginWithProfile(phone: string) {
    const session = await login(app, phone);
    const auth = { Authorization: `Bearer ${session.accessToken}` };
    await request(http())
      .put('/v1/patients/me')
      .set(auth)
      .send({ firstName: 'Hasta', lastName: 'Ornek' })
      .expect(200);
    return { ...session, auth };
  }

  it('keeps a claimed invitation pending until approval, then supports revocation', async () => {
    const owner = await loginWithProfile('05001112233');
    const relative = await loginWithProfile('05004445566');
    const ownerPatient = await prisma.patient.findUniqueOrThrow({
      where: { userId: owner.userId },
    });

    const invitationResponse = await request(http())
      .post('/v1/patients/relatives/invitations')
      .set(owner.auth)
      .send({
        relationType: 'spouse',
        scopes: ['appointments', 'results'],
        expiresInDays: 90,
      })
      .expect(201);
    const invitation = invitationResponse.body as { relationId: string; code: string };
    const stored = await prisma.patientRelation.findUniqueOrThrow({
      where: { id: invitation.relationId },
    });
    expect(stored.inviteCodeHash).not.toBe(invitation.code);

    await request(http())
      .post('/v1/patients/relatives/claim')
      .set(relative.auth)
      .send({ code: invitation.code })
      .expect(201);
    await request(http())
      .post('/v1/patients/relatives/claim')
      .set(relative.auth)
      .send({ code: invitation.code })
      .expect(400);
    expect(
      (
        (await request(http()).get('/v1/patients/accessible').set(relative.auth).expect(200))
          .body as { relatives: unknown[] }
      ).relatives,
    ).toHaveLength(0);

    const pending = await request(http())
      .get('/v1/patients/relatives/pending')
      .set(owner.auth)
      .expect(200);
    const requestId = (pending.body as { items: { id: string }[] }).items[0]?.id;
    expect(requestId).toBe(invitation.relationId);
    await request(http())
      .post(`/v1/patients/relatives/${requestId}/approve`)
      .set(owner.auth)
      .expect(201);
    const accessible = await request(http())
      .get('/v1/patients/accessible')
      .set(relative.auth)
      .expect(200);
    expect(
      (accessible.body as { relatives: { patientId: string }[] }).relatives[0]?.patientId,
    ).toBe(ownerPatient.id);

    await request(http()).delete(`/v1/patients/relatives/${requestId}`).set(owner.auth).expect(200);
    const afterRevoke = await request(http())
      .get('/v1/patients/accessible')
      .set(relative.auth)
      .expect(200);
    expect((afterRevoke.body as { relatives: unknown[] }).relatives).toHaveLength(0);

    const auditRows = await prisma.auditLog.findMany();
    expect(auditRows.map((row) => row.action)).toEqual(
      expect.arrayContaining([
        'patient.relative.invitation.create',
        'patient.relative.invitation.claim',
        'patient.relative.approve',
        'patient.relative.revoke',
      ]),
    );
    const auditJson = JSON.stringify(auditRows, (_key, value: unknown) =>
      typeof value === 'bigint' ? value.toString() : value,
    );
    expect(auditJson).not.toContain(invitation.code);
  });

  it('creates guardian access for minors and rejects an adult dependent', async () => {
    const guardian = await login(app, '05007778899');
    const now = new Date();
    const childBirthDate = `${now.getUTCFullYear() - 10}-01-01`;
    const child = await request(http())
      .post('/v1/patients/dependents')
      .set({ Authorization: `Bearer ${guardian.accessToken}` })
      .send({
        firstName: 'Cocuk',
        lastName: 'Ornek',
        birthDate: childBirthDate,
        gender: 'unspecified',
        scopes: ['appointments', 'results'],
      })
      .expect(201);
    const childId = (child.body as { id: string }).id;
    const relation = await prisma.patientRelation.findFirstOrThrow({
      where: { patientId: childId, relativeUserId: guardian.userId, isGuardian: true },
    });
    expect(relation.status).toBe('active');
    expect(relation.expiresAt?.toISOString()).toBe(
      `${now.getUTCFullYear() + 8}-01-01T00:00:00.000Z`,
    );

    await request(http())
      .post('/v1/patients/dependents')
      .set({ Authorization: `Bearer ${guardian.accessToken}` })
      .send({
        firstName: 'Yetiskin',
        lastName: 'Ornek',
        birthDate: `${now.getUTCFullYear() - 20}-01-01`,
        scopes: ['appointments'],
      })
      .expect(400);
  });

  it('rejects invitation codes after their 24-hour claim window', async () => {
    const owner = await loginWithProfile('05001112233');
    const relative = await login(app, '05004445566');
    const invitationResponse = await request(http())
      .post('/v1/patients/relatives/invitations')
      .set(owner.auth)
      .send({ relationType: 'spouse', scopes: ['appointments'], expiresInDays: 90 })
      .expect(201);
    const invitation = invitationResponse.body as { relationId: string; code: string };
    await prisma.patientRelation.update({
      where: { id: invitation.relationId },
      data: { createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
    });

    await request(http())
      .post('/v1/patients/relatives/claim')
      .set({ Authorization: `Bearer ${relative.accessToken}` })
      .send({ code: invitation.code })
      .expect(400);
  });

  it('lets the patient reject a pending access request', async () => {
    const owner = await loginWithProfile('05001112233');
    const relative = await login(app, '05004445566');
    const invitationResponse = await request(http())
      .post('/v1/patients/relatives/invitations')
      .set(owner.auth)
      .send({ relationType: 'sibling', scopes: ['results'], expiresInDays: 30 })
      .expect(201);
    const invitation = invitationResponse.body as { relationId: string; code: string };

    await request(http())
      .post('/v1/patients/relatives/claim')
      .set({ Authorization: `Bearer ${relative.accessToken}` })
      .send({ code: invitation.code })
      .expect(201);
    await request(http())
      .post(`/v1/patients/relatives/${invitation.relationId}/reject`)
      .set(owner.auth)
      .expect(201);
    const accessible = await request(http())
      .get('/v1/patients/accessible')
      .set({ Authorization: `Bearer ${relative.accessToken}` })
      .expect(200);
    expect((accessible.body as { relatives: unknown[] }).relatives).toHaveLength(0);
  });
});
