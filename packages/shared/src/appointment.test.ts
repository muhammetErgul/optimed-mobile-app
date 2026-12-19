import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  paginationQuerySchema,
  slotsQuerySchema,
} from './index';

const SAMPLE_UUID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

test('paginationQuerySchema applies defaults and coerces strings', () => {
  assert.deepEqual(paginationQuerySchema.parse({}), { page: 1, pageSize: 20 });
  assert.deepEqual(paginationQuerySchema.parse({ page: '2', pageSize: '15' }), {
    page: 2,
    pageSize: 15,
  });
  assert.equal(paginationQuerySchema.safeParse({ page: '0' }).success, false);
});

test('slotsQuerySchema validates UUID doctorId and YYYY-MM-DD date', () => {
  assert.equal(
    slotsQuerySchema.safeParse({ doctorId: SAMPLE_UUID, date: '2026-12-15' }).success,
    true,
  );
  assert.equal(
    slotsQuerySchema.safeParse({ doctorId: SAMPLE_UUID, date: '15-12-2026' }).success,
    false,
  );
});

test('createAppointmentSchema validates ISO datetime and optional idempotencyKey', () => {
  const ok = createAppointmentSchema.safeParse({
    hospitalId: SAMPLE_UUID,
    departmentId: SAMPLE_UUID,
    doctorId: SAMPLE_UUID,
    startsAt: '2026-12-15T09:00:00.000Z',
    idempotencyKey: 'idem-12345678',
  });
  assert.equal(ok.success, true);
  assert.equal(
    createAppointmentSchema.safeParse({
      hospitalId: SAMPLE_UUID,
      departmentId: SAMPLE_UUID,
      doctorId: SAMPLE_UUID,
      startsAt: 'not-a-date',
    }).success,
    false,
  );
});

test('listAppointmentsQuerySchema retains an optional patient ID', () => {
  assert.deepEqual(listAppointmentsQuerySchema.parse({ patientId: SAMPLE_UUID }), {
    patientId: SAMPLE_UUID,
    page: 1,
    pageSize: 20,
  });
  assert.equal(listAppointmentsQuerySchema.safeParse({ patientId: 'invalid' }).success, false);
});
