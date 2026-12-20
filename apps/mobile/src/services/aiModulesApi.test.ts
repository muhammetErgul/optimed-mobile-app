import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  DigitalTriageResponse,
  FoodCalorieResponse,
  RecommendationResponse,
  ResultExplanationResponse,
} from '@optimed/shared';
import { createApiClient, type FetchFn, type TokenStore } from './apiClient';
import { createAiModulesApi } from './aiModulesApi';

const BASE_URL = 'http://api.test';
const SESSION_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const APPOINTMENT_ID = '3b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const RESULT_ID = '4b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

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

test('aiModulesApi calls all 4 module endpoints and validates responses', async () => {
  const calls: string[] = [];
  const triageResp: DigitalTriageResponse = {
    sessionId: SESSION_ID,
    summary: 'Ön görüşme özeti.',
    emergencyFlag: false,
    sentToHbys: true,
    hbysNoteId: 'HBYS-NOT-1',
    disclaimer: 'Bilgilendirme amaçlıdır.',
  };
  const explainResp: ResultExplanationResponse = {
    sessionId: SESSION_ID,
    explanation: 'Açıklama.',
    highlights: [{ code: 'GLU', name: 'Glukoz', status: 'normal', note: 'Normal.' }],
    emergencyFlag: false,
    disclaimer: 'Bilgilendirme amaçlıdır.',
  };
  const calorieResp: FoodCalorieResponse = {
    sessionId: SESSION_ID,
    summary: 'Yaklaşık aralık.',
    estimatedKcalMin: 400,
    estimatedKcalMax: 550,
    macros: { proteinGrams: 26, carbsGrams: 55, fatGrams: 16 },
    confidence: 'low',
    emergencyFlag: false,
    disclaimer: 'Bilgilendirme amaçlıdır.',
  };
  const recResp: RecommendationResponse = {
    sessionId: SESSION_ID,
    summary: 'Öneriler.',
    items: [
      {
        category: 'checkup',
        title: 'Yıllık kontrol',
        description: 'Planlanabilir.',
        suggestedDepartmentSlug: 'dahiliye',
        suggestedService: null,
      },
    ],
    emergencyFlag: false,
    disclaimer: 'Bilgilendirme amaçlıdır.',
  };

  const api = createTestApi((url) => {
    calls.push(url);
    if (url.endsWith('/v1/ai/triage')) return Promise.resolve(jsonResponse(triageResp));
    if (url.endsWith('/v1/ai/results/explain')) return Promise.resolve(jsonResponse(explainResp));
    if (url.endsWith('/v1/ai/nutrition/estimate')) return Promise.resolve(jsonResponse(calorieResp));
    return Promise.resolve(jsonResponse(recResp));
  });

  const client = createAiModulesApi(api);
  assert.deepEqual(
    await client.submitDigitalTriage({
      appointmentId: APPOINTMENT_ID,
      locale: 'tr',
      chiefComplaint: 'Hafif baş ağrısı',
      severity: 'mild',
    }),
    triageResp,
  );
  assert.deepEqual(await client.explainResult({ resultId: RESULT_ID, locale: 'tr' }), explainResp);
  assert.deepEqual(
    await client.estimateFoodCalories({
      locale: 'tr',
      mealType: 'lunch',
      mimeType: 'image/png',
      imageBase64: PNG_BASE64,
    }),
    calorieResp,
  );
  assert.deepEqual(await client.getRecommendations({ locale: 'tr' }), recResp);

  assert.deepEqual(calls, [
    `${BASE_URL}/v1/ai/triage`,
    `${BASE_URL}/v1/ai/results/explain`,
    `${BASE_URL}/v1/ai/nutrition/estimate`,
    `${BASE_URL}/v1/ai/recommendations`,
  ]);
});

test('aiModulesApi rejects malformed responses', async () => {
  const api = createTestApi(() => Promise.resolve(jsonResponse({ sessionId: 'bad' })));
  await assert.rejects(() =>
    createAiModulesApi(api).getRecommendations({ locale: 'tr' }),
  );
});
