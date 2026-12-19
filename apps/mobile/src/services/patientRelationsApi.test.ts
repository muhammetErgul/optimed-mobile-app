import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPatientRelationsApi } from './patientRelationsApi';
import { createApiClient, type FetchFn, type TokenStore } from './apiClient';

const BASE_URL = 'http://api.test';
const RELATION_ID = '00000000-0000-4000-8000-000000000001';

function createTestApi(fetchFn: FetchFn) {
  const tokens: TokenStore = {
    getAccessToken: () => 'test-token',
    getRefreshToken: () => Promise.resolve(null),
    setTokens: () => Promise.resolve(),
    clear: () => Promise.resolve(),
  };
  return createApiClient({
    baseUrl: BASE_URL,
    tokens,
    onSessionExpired: () => assert.fail('session should not expire'),
    fetchFn,
  });
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('createRelativeInvitation posts scopes and validates the one-time response', async () => {
  const expected = {
    relationId: RELATION_ID,
    code: 'a'.repeat(43),
    codeExpiresAt: '2026-12-17T12:00:00.000Z',
    accessExpiresAt: '2027-03-16T12:00:00.000Z',
  };
  let requestUrl = '';
  let requestBody: unknown;
  const api = createTestApi((url, init) => {
    requestUrl = url;
    requestBody = JSON.parse(String(init.body)) as unknown;
    return Promise.resolve(jsonResponse(expected));
  });

  const result = await createPatientRelationsApi(api).createRelativeInvitation({
    relationType: 'spouse',
    scopes: ['appointments', 'results'],
    expiresInDays: 90,
  });

  assert.equal(requestUrl, `${BASE_URL}/v1/patients/relatives/invitations`);
  assert.deepEqual(requestBody, {
    relationType: 'spouse',
    scopes: ['appointments', 'results'],
    expiresInDays: 90,
  });
  assert.deepEqual(result, expected);
});

test('claimRelativeInvitation posts the code to the claim endpoint', async () => {
  let requestUrl = '';
  let requestBody: unknown;
  const api = createTestApi((url, init) => {
    requestUrl = url;
    requestBody = JSON.parse(String(init.body)) as unknown;
    return Promise.resolve(jsonResponse({ status: 'pending' }));
  });

  const result = await createPatientRelationsApi(api).claimRelativeInvitation('a'.repeat(43));

  assert.equal(requestUrl, `${BASE_URL}/v1/patients/relatives/claim`);
  assert.deepEqual(requestBody, { code: 'a'.repeat(43) });
  assert.deepEqual(result, { status: 'pending' });
});

test('fetchRelativeRelations returns validated owner-visible relation details', async () => {
  const expected = {
    items: [
      {
        id: RELATION_ID,
        relationType: 'spouse',
        scopes: ['appointments'],
        status: 'active',
        expiresAt: '2027-03-16T12:00:00.000Z',
        relativeName: 'Örnek Yakın',
      },
    ],
  };
  let requestUrl = '';
  const api = createTestApi((url) => {
    requestUrl = url;
    return Promise.resolve(jsonResponse(expected));
  });

  assert.deepEqual(await createPatientRelationsApi(api).fetchRelativeRelations(), expected);
  assert.equal(requestUrl, `${BASE_URL}/v1/patients/relatives`);
});
