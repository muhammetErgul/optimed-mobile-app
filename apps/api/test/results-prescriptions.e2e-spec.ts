import type { INestApplication } from '@nestjs/common';
import type {
  AccessiblePatientsResponse,
  MetricHistoryResponse,
  Paginated,
  PrescriptionDetail,
  PrescriptionSummary,
  ResultDetail,
  ResultDocumentResponse,
  ResultSummary,
} from '@optimed/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, loginConsented, resetDatabase } from './helpers';

describe('Results, Prescriptions & Relative Access (e2e)', () => {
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

  async function loginWithProfile(phone: string, firstName: string, lastName: string) {
    const session = await loginConsented(app, phone);
    const auth = { Authorization: `Bearer ${session.accessToken}` };
    const profileRes = await request(http())
      .put('/v1/patients/me')
      .set(auth)
      .send({ firstName, lastName, gender: 'unspecified' })
      .expect(200);
    const patientId = (profileRes.body as { id: string }).id;
    return { ...session, patientId, auth };
  }

  it('lists own results, trend history, valid PDF document, and prescriptions', async () => {
    const alice = await loginWithProfile('05001110011', 'Ornek', 'Bir');

    const listRes = await request(http()).get('/v1/results').set(alice.auth).expect(200);
    const page = listRes.body as Paginated<ResultSummary>;
    expect(page.total).toBeGreaterThanOrEqual(4);

    const labSummary = page.items.find((r) => r.type === 'laboratory' && r.status === 'ready')!;
    expect(labSummary).toBeDefined();
    expect(labSummary.hasDocument).toBe(true);

    const pendingSummary = page.items.find((r) => r.status === 'pending')!;
    expect(pendingSummary).toBeDefined();
    expect(pendingSummary.estimatedReadyAt).not.toBeNull();

    const detailRes = await request(http())
      .get(`/v1/results/${labSummary.id}`)
      .set(alice.auth)
      .expect(200);
    const detail = detailRes.body as ResultDetail;
    expect(detail.metrics.some((m) => m.code === 'GLU')).toBe(true);

    const historyRes = await request(http())
      .get('/v1/results/history')
      .set(alice.auth)
      .query({ metricCode: 'GLU' })
      .expect(200);
    const history = historyRes.body as MetricHistoryResponse;
    expect(history.points.length).toBe(3);
    expect(history.refMin).toBe(70);
    expect(history.refMax).toBe(100);

    const docRes = await request(http())
      .get(`/v1/results/${labSummary.id}/document`)
      .set(alice.auth)
      .expect(200);
    const doc = docRes.body as ResultDocumentResponse;
    expect(doc.mimeType).toBe('application/pdf');
    const pdfBuffer = Buffer.from(doc.contentBase64, 'base64');
    expect(pdfBuffer.subarray(0, 8).toString('ascii')).toBe('%PDF-1.4');

    const rxListRes = await request(http()).get('/v1/prescriptions').set(alice.auth).expect(200);
    const rxPage = rxListRes.body as Paginated<PrescriptionSummary>;
    expect(rxPage.total).toBeGreaterThanOrEqual(2);

    const rxDetailRes = await request(http())
      .get(`/v1/prescriptions/${rxPage.items[0]!.id}`)
      .set(alice.auth)
      .expect(200);
    const rxDetail = rxDetailRes.body as PrescriptionDetail;
    expect(rxDetail.medications.length).toBeGreaterThan(0);
    expect(rxDetail.medications[0]!.suggestedTimes[0]).toMatch(/^\d{2}:\d{2}$/);

    // Verify result_ready notifications were emitted automatically without leaking lab values.
    const unreadRes = await request(http())
      .get('/v1/notifications/unread-count')
      .set(alice.auth)
      .expect(200);
    expect((unreadRes.body as { unreadCount: number }).unreadCount).toBeGreaterThanOrEqual(4);

    const notifListRes = await request(http()).get('/v1/notifications').set(alice.auth).expect(200);
    const notifs = notifListRes.body as Paginated<{
      id: string;
      type: string;
      title: string;
      body: string;
      resultId: string | null;
      readAt: string | null;
    }>;
    expect(notifs.items.some((n) => n.type === 'result_ready' && n.resultId !== null)).toBe(true);
    expect(JSON.stringify(notifs.items)).not.toContain('Glukoz');

    await request(http())
      .patch(`/v1/notifications/${notifs.items[0]!.id}/read`)
      .set(alice.auth)
      .expect(200);
    await request(http()).post('/v1/notifications/read-all').set(alice.auth).expect(200);

    const afterReadAll = await request(http())
      .get('/v1/notifications/unread-count')
      .set(alice.auth)
      .expect(200);
    expect((afterReadAll.body as { unreadCount: number }).unreadCount).toBe(0);
  });

  it('enforces scoped relative authorization, blocks strangers (IDOR), and writes audit logs', async () => {
    const patientOwner = await loginWithProfile('05002220022', 'Ornek', 'Hasta');
    const relative = await loginWithProfile('05003330033', 'Ornek', 'Yakin');
    const stranger = await loginWithProfile('05004440044', 'Ornek', 'Yabanci');

    // Grant relative ONLY 'results' scope (not 'prescriptions').
    const relation = await prisma.patientRelation.create({
      data: {
        patientId: patientOwner.patientId,
        relativeUserId: relative.userId,
        relationType: 'spouse',
        scopes: ['results'],
        status: 'active',
        consentedAt: new Date(),
      },
    });

    const accessibleRes = await request(http())
      .get('/v1/patients/accessible')
      .set(relative.auth)
      .expect(200);
    const accessible = accessibleRes.body as AccessiblePatientsResponse;
    expect(accessible.relatives).toHaveLength(1);
    expect(accessible.relatives[0]?.patientId).toBe(patientOwner.patientId);

    // Authorized relative can view patientOwner's results and PDF.
    const relResultsRes = await request(http())
      .get('/v1/results')
      .set(relative.auth)
      .query({ patientId: patientOwner.patientId })
      .expect(200);
    const ownerResults = (relResultsRes.body as Paginated<ResultSummary>).items;
    expect(ownerResults.length).toBeGreaterThan(0);
    const targetResultId = ownerResults.find((r) => r.hasDocument)!.id;

    await request(http())
      .get(`/v1/results/${targetResultId}/document`)
      .set(relative.auth)
      .expect(200);

    // Relative does NOT have 'prescriptions' scope -> 403 relative_access_denied.
    const deniedRx = await request(http())
      .get('/v1/prescriptions')
      .set(relative.auth)
      .query({ patientId: patientOwner.patientId })
      .expect(403);
    expect((deniedRx.body as { error: { code: string } }).error.code).toBe(
      'relative_access_denied',
    );

    // Unrelated stranger cannot read patientOwner's result -> 404.
    await request(http()).get(`/v1/results/${targetResultId}`).set(stranger.auth).expect(404);

    // Once revoked, relative immediately loses 'results' access too -> 403.
    await prisma.patientRelation.update({
      where: { id: relation.id },
      data: { status: 'revoked', revokedAt: new Date() },
    });
    await request(http())
      .get('/v1/results')
      .set(relative.auth)
      .query({ patientId: patientOwner.patientId })
      .expect(403);

    // Verify audit logs recorded actorUserId = relative.userId and patientId = patientOwner.patientId, with zero PII/values.
    const relativeAudits = await prisma.auditLog.findMany({
      where: { actorUserId: relative.userId, patientId: patientOwner.patientId },
    });
    expect(relativeAudits.length).toBeGreaterThanOrEqual(3);
    const serialized = JSON.stringify(relativeAudits, (_k, v: unknown) =>
      typeof v === 'bigint' ? v.toString() : v,
    );
    expect(serialized).not.toContain('Glukoz');
    expect(serialized).not.toContain('05002220022');
  });

  it('blocks health-data endpoints until the required consents are granted', async () => {
    const session = await login(app, '05009998877');
    const auth = { Authorization: `Bearer ${session.accessToken}` };

    for (const path of ['/v1/results', '/v1/prescriptions', '/v1/appointments', '/v1/orders']) {
      const res = await request(http()).get(path).set(auth).expect(403);
      expect((res.body as { error: { code: string } }).error.code).toBe('consent_required');
    }
  });

  it('returns signed PACS viewer links only for authorized radiology results', async () => {
    const owner = await loginConsented(app, '05009997711');
    const stranger = await loginConsented(app, '05009997722');
    const ownerAuth = { Authorization: `Bearer ${owner.accessToken}` };
    const strangerAuth = { Authorization: `Bearer ${stranger.accessToken}` };

    await request(http())
      .put('/v1/patients/me')
      .set(ownerAuth)
      .send({ firstName: 'Radyoloji', lastName: 'Hasta', gender: 'unspecified' })
      .expect(200);
    await request(http())
      .put('/v1/patients/me')
      .set(strangerAuth)
      .send({ firstName: 'Yabanci', lastName: 'Hasta', gender: 'unspecified' })
      .expect(200);

    const listRes = await request(http()).get('/v1/results').set(ownerAuth).expect(200);
    const items = (listRes.body as Paginated<ResultSummary>).items;
    const radiology = items.find((item) => item.type === 'radiology')!;
    const lab = items.find((item) => item.type === 'laboratory' && item.status === 'ready')!;
    expect(radiology).toBeDefined();

    const pacsRes = await request(http())
      .get(`/v1/results/${radiology.id}/pacs-viewer`)
      .set(ownerAuth)
      .expect(200);
    expect((pacsRes.body as { viewerUrl: string; isMock: boolean }).viewerUrl).toContain('pacs-mock');
    expect((pacsRes.body as { isMock: boolean }).isMock).toBe(true);

    // Laboratory results do not have PACS links
    await request(http()).get(`/v1/results/${lab.id}/pacs-viewer`).set(ownerAuth).expect(404);
    // IDOR prevention
    await request(http())
      .get(`/v1/results/${radiology.id}/pacs-viewer`)
      .set(strangerAuth)
      .expect(404);
  });
});
