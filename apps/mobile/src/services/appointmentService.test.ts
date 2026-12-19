import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAppointmentApi } from './appointmentServiceApi';
import { createApiClient, type FetchFn, type TokenStore } from './apiClient';

const BASE_URL = 'http://api.test';
const PATIENT_ID = '00000000-0000-4000-8000-000000000001';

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

function pageResponse(): Response {
  return new Response(JSON.stringify({ items: [], page: 1, pageSize: 50, total: 0 }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('fetchMyAppointments includes patientId only when another patient is selected', async () => {
  const requests: string[] = [];
  const api = createTestApi((url) => {
    requests.push(url);
    return Promise.resolve(pageResponse());
  });
  const appointments = createAppointmentApi(api);

  await appointments.fetchMyAppointments();
  await appointments.fetchMyAppointments(PATIENT_ID);

  assert.equal(requests[0], `${BASE_URL}/v1/appointments?page=1&pageSize=50`);
  assert.equal(
    requests[1],
    `${BASE_URL}/v1/appointments?page=1&pageSize=50&patientId=${PATIENT_ID}`,
  );
});
