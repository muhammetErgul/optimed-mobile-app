import type { INestApplication } from '@nestjs/common';
import type {
  ImportOrganizationCsvResponse,
  OrganizationAggregateReport,
  OrganizationItem,
  QuoteResponse,
  VerifiedOrganizationMembership,
} from '@optimed/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDatabase } from './helpers';

describe('Contracted Organization Portal & Aggregate Reports (e2e)', () => {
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

  async function createRoleSession(phone: string, role: 'admin' | 'organization_admin') {
    const first = await login(app, phone);
    await prisma.user.update({ where: { id: first.userId }, data: { role } });
    const session = await login(app, phone);
    return { ...session, auth: { Authorization: `Bearer ${session.accessToken}` } };
  }

  it('imports CSV as hashes, verifies single-use employee code, auto-applies discount, and serves PII-free aggregate report', async () => {
    const admin = await createRoleSession('05009110001', 'admin');
    const alice = await login(app, '05002221111');
    const aliceAuth = { Authorization: `Bearer ${alice.accessToken}` };
    const aliceProfileRes = await request(http())
      .put('/v1/patients/me')
      .set(aliceAuth)
      .send({ firstName: 'Ornek', lastName: 'Calisan', gender: 'unspecified' })
      .expect(200);
    const alicePatientId = (aliceProfileRes.body as { id: string }).id;

    const bob = await login(app, '05003332222');

    // 1. Admin creates contracted organization with 20% automatic corporate discount.
    const createOrgRes = await request(http())
      .post('/v1/admin/organizations')
      .set(admin.auth)
      .send({
        code: 'trakya-sanayi',
        name: 'Trakya Örnek Sanayi A.Ş.',
        defaultDiscountPercent: 20,
      })
      .expect(201);
    const org = createOrgRes.body as OrganizationItem;
    expect(org.code).toBe('TRAKYA-SANAYI');

    // 2. Admin imports employee CSV.
    const importRes = await request(http())
      .post(`/v1/admin/organizations/${org.id}/members/import-csv`)
      .set(admin.auth)
      .send({ csvText: 'employee_ref\nSICIL-501\nSICIL-502\n' })
      .expect(200);
    const imported = importRes.body as ImportOrganizationCsvResponse;
    expect(imported.importedCount).toBe(2);
    const aliceCode = imported.issuedCodes.find((c) => c.employeeRef === 'SICIL-501')!;
    expect(aliceCode).toBeDefined();

    // Verify DB stores ONLY hashes, never plain employeeRef or plain verificationCode.
    const rawMembers = await prisma.organizationMember.findMany({
      where: { organizationId: org.id },
    });
    const rawMembersJson = JSON.stringify(rawMembers);
    expect(rawMembersJson).not.toContain('SICIL-501');
    expect(rawMembersJson).not.toContain(aliceCode.verificationCode.replace('-', ''));

    // 3. Before verification, Alice gets 0 discount on a 2000 TRY service quote.
    const quoteBefore = await request(http())
      .post('/v1/campaigns/quote')
      .set(aliceAuth)
      .send({
        channel: 'mobile_app',
        items: [
          { serviceCode: 'MUAYENE-1', title: 'Uzman Muayenesi', unitPrice: 2000, quantity: 1 },
        ],
      })
      .expect(200);
    expect((quoteBefore.body as QuoteResponse).discountTotal).toBe(0);

    // 4. Alice verifies with one-time code.
    const verifyRes = await request(http())
      .post('/v1/organizations/verify')
      .set(aliceAuth)
      .send({
        organizationCode: 'trakya-sanayi',
        employeeRef: 'SICIL-501',
        verificationCode: aliceCode.verificationCode,
      })
      .expect(200);
    const membership = verifyRes.body as VerifiedOrganizationMembership;
    expect(membership.organization.id).toBe(org.id);
    expect(membership.campaigns).toHaveLength(1);

    // 5. One-time code cannot be reused by Bob.
    await request(http())
      .post('/v1/organizations/verify')
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({
        organizationCode: 'TRAKYA-SANAYI',
        employeeRef: 'SICIL-501',
        verificationCode: aliceCode.verificationCode,
      })
      .expect(401);

    // 6. After verification, Alice's quote AUTOMATICALLY applies the 20% corporate discount (-400 TRY).
    const quoteAfterRes = await request(http())
      .post('/v1/campaigns/quote')
      .set(aliceAuth)
      .send({
        channel: 'mobile_app',
        items: [
          { serviceCode: 'MUAYENE-1', title: 'Uzman Muayenesi', unitPrice: 2000, quantity: 1 },
        ],
      })
      .expect(200);
    const quoteAfter = quoteAfterRes.body as QuoteResponse;
    expect(quoteAfter.discountTotal).toBe(400);
    expect(quoteAfter.total).toBe(1600);

    // 7. Record a paid order for Alice under the organization and verify aggregate report contains ZERO PII.
    await prisma.order.create({
      data: {
        userId: alice.userId,
        patientId: alicePatientId,
        organizationId: org.id,
        status: 'paid',
        subtotal: 2000,
        discountTotal: 400,
        total: 1600,
        items: quoteAfter.items,
        appliedDiscounts: quoteAfter.appliedDiscounts,
      },
    });

    const reportRes = await request(http())
      .get(`/v1/admin/organizations/${org.id}/reports`)
      .set(admin.auth)
      .expect(200);
    const report = reportRes.body as OrganizationAggregateReport;
    expect(report.members).toEqual({
      totalImported: 2,
      verifiedCount: 1,
      pendingCount: 1,
      revokedCount: 0,
    });
    expect(report.usage).toEqual({
      currency: 'TRY',
      paidOrdersCount: 1,
      uniqueBeneficiariesCount: 1,
      grossSubtotal: 2000,
      totalDiscountAmount: 400,
      netPaidTotal: 1600,
    });
    expect(report.byCampaign[0]?.totalDiscountAmount).toBe(400);

    const serializedReport = JSON.stringify(report);
    expect(serializedReport).not.toContain(alice.userId);
    expect(serializedReport).not.toContain(alicePatientId);
    expect(serializedReport).not.toContain('05002221111');
    expect(serializedReport).not.toContain('Calisan');
    expect(serializedReport).not.toContain('SICIL-501');

    // 8. An organization_admin who is NOT a member of this organization gets 403.
    const foreignOrgAdmin = await createRoleSession('05009220002', 'organization_admin');
    await request(http())
      .get(`/v1/admin/organizations/${org.id}/reports`)
      .set(foreignOrgAdmin.auth)
      .expect(403);
  });
});
