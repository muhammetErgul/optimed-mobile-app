import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  medicationItemSchema,
  metricHistoryResponseSchema,
  pacsViewerResponseSchema,
  resultDetailSchema,
} from './index';

const SAMPLE_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

test('resultDetailSchema validates laboratory metrics and flags', () => {
  const parsed = resultDetailSchema.safeParse({
    id: SAMPLE_ID,
    patientId: SAMPLE_ID,
    type: 'laboratory',
    title: 'Biyokimya Paneli',
    hospitalName: 'Optimed Çerkezköy',
    performedAt: '2026-12-01T08:00:00.000Z',
    publishedAt: '2026-12-01T10:00:00.000Z',
    hasAbnormal: true,
    hasDocument: true,
    reportText: null,
    metrics: [
      {
        code: 'GLU',
        name: 'Glukoz (Açlık)',
        value: 112,
        unit: 'mg/dL',
        refMin: 70,
        refMax: 100,
        flag: 'high',
      },
    ],
  });
  assert.equal(parsed.success, true);
});

test('medicationItemSchema enforces HH:mm reminder times', () => {
  assert.equal(
    medicationItemSchema.safeParse({
      code: 'MED-1',
      name: 'Örnek Tablet 500 mg',
      dosage: '1 Tablet',
      frequency: 'Günde 2 kez',
      durationDays: 7,
      instructions: 'Tok karnına',
      suggestedTimes: ['08:00', '20:00'],
    }).success,
    true,
  );
  assert.equal(
    medicationItemSchema.safeParse({
      code: 'MED-1',
      name: 'Örnek Tablet',
      dosage: '1',
      frequency: '1',
      durationDays: 7,
      instructions: '',
      suggestedTimes: ['25:00'],
    }).success,
    false,
  );
});

test('metricHistoryResponseSchema validates historical trend series', () => {
  assert.equal(
    metricHistoryResponseSchema.safeParse({
      metricCode: 'GLU',
      metricName: 'Glukoz (Açlık)',
      unit: 'mg/dL',
      refMin: 70,
      refMax: 100,
      points: [
        {
          resultId: SAMPLE_ID,
          performedAt: '2026-10-01T08:00:00.000Z',
          value: 94,
          flag: 'normal',
        },
      ],
    }).success,
    true,
  );
});

test('pacsViewerResponseSchema validates signed mock viewer URLs and rejects invalid URLs', () => {
  assert.equal(
    pacsViewerResponseSchema.safeParse({
      resultId: SAMPLE_ID,
      viewerUrl: 'https://pacs-mock.optimed.example.invalid/viewer?study=1.2.3&token=abc',
      expiresAt: '2026-12-19T22:00:00.000Z',
      studyInstanceUid: '1.2.826.0.1.3680043.8.498.123456',
      modality: 'XR',
      isMock: true,
    }).success,
    true,
  );
  assert.equal(
    pacsViewerResponseSchema.safeParse({
      resultId: SAMPLE_ID,
      viewerUrl: 'not-a-url',
      expiresAt: '2026-12-19T22:00:00.000Z',
      studyInstanceUid: '1.2.3',
      modality: 'XR',
      isMock: true,
    }).success,
    false,
  );
});
