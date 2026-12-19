import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  buildPrivacySafeReminderCopy,
  computeChartGeometry,
  parseDoseTimes,
} from './medicationReminders';

test('parseDoseTimes validates, deduplicates and sorts HH:mm strings', () => {
  const res = parseDoseTimes(['20:30', '08:30', '20:30', 'invalid', '25:00']);
  assert.deepEqual(res, [
    { label: '08:30', hour: 8, minute: 30 },
    { label: '20:30', hour: 20, minute: 30 },
  ]);
});

test('buildPrivacySafeReminderCopy never embeds drug or diagnosis names', () => {
  const copy = buildPrivacySafeReminderCopy('09:00');
  assert.ok(copy.body.includes('09:00'));
  assert.equal(copy.body.includes('Tablet'), false);
});

test('computeChartGeometry scales points within plot bounds and computes reference band', () => {
  const geom = computeChartGeometry(
    [
      {
        resultId: '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10',
        performedAt: '2026-10-01T08:00:00.000Z',
        value: 90,
        flag: 'normal',
      },
      {
        resultId: '3b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10',
        performedAt: '2026-12-01T08:00:00.000Z',
        value: 110,
        flag: 'high',
      },
    ],
    70,
    100,
    300,
    160,
  );
  assert.equal(geom.coords.length, 2);
  assert.ok(geom.coords[0]!.x < geom.coords[1]!.x);
  assert.ok(geom.coords[1]!.y < geom.coords[0]!.y); // higher value -> smaller SVG y
  assert.notEqual(geom.refBand, null);
});
