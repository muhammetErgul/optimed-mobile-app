import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppointmentAssistantResponse } from '@optimed/shared';
import { createApiClient, type FetchFn, type TokenStore } from './apiClient';
import { createAppointmentAssistantApi } from './aiAppointmentAssistantApi';

const BASE_URL = 'http://api.test';
const SESSION_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const HOSPITAL_ID = '3b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const DEPARTMENT_ID = '4b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const DOCTOR_ID = '5b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('sendMessage posts the shared request and validates the assistant response', async () => {
  const expected: AppointmentAssistantResponse = {
    sessionId: SESSION_ID,
    reply: 'Uygun saatler aşağıda.',
    emergencyFlag: false,
    slots: [
      {
        hospitalId: HOSPITAL_ID,
        hospitalName: 'Çorlu',
        departmentId: DEPARTMENT_ID,
        departmentName: 'Kardiyoloji',
        doctorId: DOCTOR_ID,
        doctorName: 'Dr. Örnek',
        startsAt: '2026-12-17T09:00:00.000Z',
        endsAt: '2026-12-17T09:20:00.000Z',
      },
    ],
    suggestedDepartments: [],
    suggestedDoctors: [],
    followUpQuestions: [],
  };
  const requestBody = {
    message: 'Randevu seçeneklerini göster',
    locale: 'tr' as const,
    preferences: {
      hospitalId: HOSPITAL_ID,
      departmentId: DEPARTMENT_ID,
      doctorId: DOCTOR_ID,
      date: '2026-12-17',
    },
  };
  let requestUrl = '';
  let sentBody: unknown;
  const api = createTestApi((url, init) => {
    requestUrl = url;
    sentBody = JSON.parse(String(init.body)) as unknown;
    return Promise.resolve(jsonResponse(expected));
  });

  const result = await createAppointmentAssistantApi(api).sendMessage(requestBody);

  assert.equal(requestUrl, `${BASE_URL}/v1/ai/appointments/chat`);
  assert.deepEqual(sentBody, requestBody);
  assert.deepEqual(result, expected);
});

test('sendMessage rejects malformed API responses', async () => {
  const api = createTestApi(() =>
    Promise.resolve(
      jsonResponse({ sessionId: 'invalid', reply: '', emergencyFlag: 'no', slots: [] }),
    ),
  );

  await assert.rejects(() =>
    createAppointmentAssistantApi(api).sendMessage({ message: 'Randevu', locale: 'tr' }),
  );
});
