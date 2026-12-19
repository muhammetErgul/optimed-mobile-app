import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  buildUpcomingClinicDays,
  createIdempotencyKey,
  formatAppointmentDateTimeTr,
  formatSlotTimeTr,
} from './dateSlots';

test('buildUpcomingClinicDays skips Sundays and returns requested count', () => {
  // 2026-12-13 is a Sunday.
  const days = buildUpcomingClinicDays(new Date('2026-12-13T08:00:00.000Z'), 6);
  assert.equal(days.length, 6);
  assert.equal(days[0]?.isoDate, '2026-12-14');
  assert.equal(
    days.some((d) => d.isoDate === '2026-12-13'),
    false,
  );
});

test('formatSlotTimeTr and formatAppointmentDateTimeTr use Turkey UTC+3', () => {
  assert.equal(formatSlotTimeTr('2026-12-15T06:20:00.000Z'), '09:20');
  assert.equal(formatAppointmentDateTimeTr('2026-12-15T06:20:00.000Z'), '15 Ara 2026 • 09:20');
});

test('createIdempotencyKey returns at least 8 characters and unique values', () => {
  const first = createIdempotencyKey();
  const second = createIdempotencyKey();
  assert.ok(first.length >= 8);
  assert.notEqual(first, second);
});
