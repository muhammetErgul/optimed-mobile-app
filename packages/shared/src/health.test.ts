import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { HEALTH_STATUS, healthResponseSchema } from './health';

test('healthResponseSchema accepts a valid payload', () => {
  const parsed = healthResponseSchema.safeParse({
    status: HEALTH_STATUS.OK,
    database: HEALTH_STATUS.OK,
    timestamp: new Date().toISOString(),
  });
  assert.equal(parsed.success, true);
});

test('healthResponseSchema rejects an unknown status', () => {
  const parsed = healthResponseSchema.safeParse({
    status: 'up',
    database: HEALTH_STATUS.OK,
    timestamp: new Date().toISOString(),
  });
  assert.equal(parsed.success, false);
});
