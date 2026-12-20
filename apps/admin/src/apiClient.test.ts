import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { AdminApiClient } from './apiClient';

test('AdminApiClient attaches in-memory Bearer token and calls admin/org/marketing endpoints', async () => {
  const calls: Array<{ url: string; auth: string | undefined }> = [];
  const client = new AdminApiClient('http://api.local:3000', (url, init) => {
    const headers = init?.headers as Record<string, string> | undefined;
    calls.push({ url, auth: headers?.Authorization });
    if (url.endsWith('/v1/auth/otp/verify')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            accessToken: 'admin-jwt',
            refreshToken: 'refresh-12345678901234567890',
            tokenType: 'Bearer',
            expiresInSeconds: 900,
            user: { id: '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10', isNewUser: false },
          }),
          { status: 200 },
        ),
      );
    }
    return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
  });

  await client.verifyOtp('05001112233', '123456');
  assert.equal(client.getAccessToken(), 'admin-jwt');

  await client.listCampaigns();
  await client.importOrganizationCsv('org-1', 'employee_ref\nEMP-001');
  await client.getOrganizationReport('org-1');
  await client.syncCms();
  await client.getMarketingSummary();

  assert.equal(calls.length, 6);
  assert.equal(calls[0]?.auth, undefined);
  assert.equal(calls[1]?.auth, 'Bearer admin-jwt');
  assert.equal(calls[2]?.url, 'http://api.local:3000/v1/admin/organizations/org-1/members/import-csv');
  assert.equal(calls[3]?.url, 'http://api.local:3000/v1/admin/organizations/org-1/reports');
  assert.equal(calls[4]?.url, 'http://api.local:3000/v1/admin/marketing/cms-sync');
  assert.equal(calls[5]?.url, 'http://api.local:3000/v1/admin/marketing/summary');
});
